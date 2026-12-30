import Hls from 'hls.js';
import type {RadioStation, ToneMode} from '../data/stations';

export type PlaybackStatus = 'off' | 'tuning' | 'playing' | 'error';

interface EngineCallbacks {
  onStatusChange: (status: PlaybackStatus, message?: string) => void;
  onEqActiveChange?: (active: boolean) => void;
  onQualityChange?: (qualityLabel: string | null) => void;
}

/**
 * Bộ máy phát Radio chất lượng cao:
 * - Tự động khóa luồng âm thanh bitrate cao nhất (224–256 kbps AAC) trong playlist HLS.
 * - Bộ đệm chống giật lag (30–60s) và tự động kết nối lại / chuyển máy chủ dự phòng khi mạng yếu.
 * - Bộ lọc âm sắc Web Audio API:
 *   + High-pass 65 Hz loại bỏ tiếng ù nền.
 *   + Low-shelf 220 Hz, Peaking 1500 Hz, High-shelf 4200 Hz tối ưu giọng nói ấm và rõ chữ.
 *   + DynamicsCompressor giữ âm lượng đồng đều giữa nhạc và lời đọc.
 * - Fallback tự động sang thẻ <audio> thuần không qua CORS để không bao giờ bị câm tiếng.
 */
export class RadioEngine {
  private audio: HTMLAudioElement;
  private hls: Hls | null = null;
  private audioCtx: AudioContext | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private highPass: BiquadFilterNode | null = null;
  private lowShelf: BiquadFilterNode | null = null;
  private midPeak: BiquadFilterNode | null = null;
  private highShelf: BiquadFilterNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private eqConnected = false;
  private eqBypassedForStream = false;
  private toneMode: ToneMode = 'warm';
  private volume = 0.75;
  private currentStation: RadioStation | null = null;
  private triedFallback = false;
  private triedNoCors = false;
  private networkRetries = 0;
  private tuneToken = 0;
  private staticTimer: number | null = null;
  private callbacks: EngineCallbacks;

  constructor(callbacks: EngineCallbacks) {
    this.callbacks = callbacks;
    this.audio = this.createAudioElement(true);
  }

  private createAudioElement(withCors: boolean): HTMLAudioElement {
    const el = document.createElement('audio');
    el.preload = 'auto';
    el.setAttribute('playsinline', '');
    el.setAttribute('webkit-playsinline', '');
    if (withCors) {
      el.crossOrigin = 'anonymous';
    }
    el.volume = this.volume;
    el.addEventListener('playing', this.handlePlaying);
    el.addEventListener('waiting', this.handleWaiting);
    el.addEventListener('error', this.handleAudioError);
    return el;
  }

  private detachAudioListeners(el: HTMLAudioElement) {
    el.removeEventListener('playing', this.handlePlaying);
    el.removeEventListener('waiting', this.handleWaiting);
    el.removeEventListener('error', this.handleAudioError);
  }

  private handlePlaying = () => {
    if (this.currentStation) {
      this.networkRetries = 0;
      this.callbacks.onStatusChange('playing');
    }
  };

  private handleWaiting = () => {
    if (this.currentStation) {
      this.callbacks.onStatusChange('tuning', 'Đang ổn định tín hiệu...');
    }
  };

  private handleAudioError = () => {
    if (!this.currentStation) return;
    this.attemptRecovery();
  };

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.audioCtx) {
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume().catch(() => {
        // ignore autoplay suspension until next interaction
      });
    }
    return this.audioCtx;
  }

  private disconnectEqGraph() {
    if (this.sourceNode) {
      try {
        this.sourceNode.disconnect();
      } catch {
        // ignore
      }
      this.sourceNode = null;
    }
    this.eqConnected = false;
  }

  private ensureEqGraph(): boolean {
    if (this.eqBypassedForStream) return false;
    const ctx = this.ensureAudioContext();
    if (!ctx) return false;
    if (this.eqConnected) {
      this.applyToneParams();
      return true;
    }

    try {
      this.sourceNode = ctx.createMediaElementSource(this.audio);

      // Lọc bỏ tiếng ù trầm dưới 65 Hz để giọng đọc sạch hơn
      this.highPass = ctx.createBiquadFilter();
      this.highPass.type = 'highpass';
      this.highPass.frequency.value = 65;
      this.highPass.Q.value = 0.7;

      this.lowShelf = ctx.createBiquadFilter();
      this.lowShelf.type = 'lowshelf';
      this.lowShelf.frequency.value = 220;

      this.midPeak = ctx.createBiquadFilter();
      this.midPeak.type = 'peaking';
      this.midPeak.frequency.value = 1500;
      this.midPeak.Q.value = 1.0;

      this.highShelf = ctx.createBiquadFilter();
      this.highShelf.type = 'highshelf';
      this.highShelf.frequency.value = 4200;

      this.compressor = ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -22;
      this.compressor.knee.value = 24;
      this.compressor.ratio.value = 2.8;
      this.compressor.attack.value = 0.012;
      this.compressor.release.value = 0.25;

      this.sourceNode.connect(this.highPass);
      this.highPass.connect(this.lowShelf);
      this.lowShelf.connect(this.midPeak);
      this.midPeak.connect(this.highShelf);
      this.highShelf.connect(this.compressor);
      this.compressor.connect(ctx.destination);

      this.eqConnected = true;
      this.applyToneParams();
      this.callbacks.onEqActiveChange?.(true);
      return true;
    } catch {
      this.eqConnected = false;
      this.callbacks.onEqActiveChange?.(false);
      return false;
    }
  }

  private applyToneParams() {
    if (!this.audioCtx || !this.lowShelf || !this.midPeak || !this.highShelf) return;
    const now = this.audioCtx.currentTime;

    if (this.toneMode === 'warm') {
      // Giọng dày, ấm áp, giữ rõ phụ âm tiếng Việt và giảm tiếng xì chói
      this.lowShelf.gain.setTargetAtTime(5.5, now, 0.06);
      this.midPeak.gain.setTargetAtTime(0.8, now, 0.06);
      this.highShelf.gain.setTargetAtTime(-4.5, now, 0.06);
    } else {
      // Rõ ràng, làm nổi dải trung cho tin tức thời sự
      this.lowShelf.gain.setTargetAtTime(0, now, 0.06);
      this.midPeak.gain.setTargetAtTime(2.8, now, 0.06);
      this.highShelf.gain.setTargetAtTime(0.8, now, 0.06);
    }
  }

  public setToneMode(mode: ToneMode) {
    this.toneMode = mode;
    if (this.eqConnected) {
      this.applyToneParams();
    }
  }

  public setVolume(value: number) {
    this.volume = Math.max(0, Math.min(1, value));
    this.audio.volume = this.volume;
  }

  /**
   * Tiếng dò sóng tĩnh nhẹ kiểu radio analog
   */
  public playTuningStatic(durationMs = 220) {
    const ctx = this.ensureAudioContext();
    if (!ctx || this.volume <= 0.01) return;

    try {
      const sampleRate = ctx.sampleRate;
      const frameCount = Math.floor((sampleRate * durationMs) / 1000);
      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);

      for (let i = 0; i < frameCount; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 920;
      bandpass.Q.value = 0.7;

      const gain = ctx.createGain();
      const peakGain = Math.min(0.08, this.volume * 0.095);
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);

      noise.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(ctx.destination);

      noise.start(now);
      noise.stop(now + durationMs / 1000 + 0.02);
    } catch {
      // ignore if audio context blocked
    }
  }

  private destroyHls() {
    if (this.hls) {
      this.hls.destroy();
      this.hls = null;
    }
  }

  private clearStaticTimer() {
    if (this.staticTimer !== null) {
      window.clearTimeout(this.staticTimer);
      this.staticTimer = null;
    }
  }

  public tune(station: RadioStation, withStatic = true) {
    this.tuneToken += 1;
    const token = this.tuneToken;
    this.currentStation = station;
    this.triedFallback = false;
    this.triedNoCors = false;
    this.networkRetries = 0;
    this.eqBypassedForStream = false;
    this.clearStaticTimer();

    this.callbacks.onQualityChange?.(null);
    this.callbacks.onStatusChange('tuning', `Đang dò sóng ${station.name}...`);

    if (withStatic) {
      this.playTuningStatic(220);
    }

    // Nếu trước đó phải bypass CORS, tạo lại audio element mới có CORS để EQ hoạt động lại
    if (!this.audio.crossOrigin) {
      this.detachAudioListeners(this.audio);
      this.audio.pause();
      this.audio = this.createAudioElement(true);
    }

    this.ensureEqGraph();

    const startLoad = () => {
      if (token !== this.tuneToken || !this.currentStation) return;
      this.loadUrl(station.streamUrl);
    };

    if (withStatic) {
      this.staticTimer = window.setTimeout(startLoad, 140);
    } else {
      startLoad();
    }
  }

  private reportBestQuality(hls: Hls) {
    const levels = hls.levels;
    if (!levels || levels.length === 0) return;

    // Ưu tiên mức bitrate cao nhất để đảm bảo chất lượng âm thanh tốt nhất
    let bestIndex = 0;
    let bestBitrate = 0;
    for (let i = 0; i < levels.length; i++) {
      const bw = levels[i].bitrate || 0;
      if (bw >= bestBitrate) {
        bestBitrate = bw;
        bestIndex = i;
      }
    }

    hls.currentLevel = bestIndex;
    hls.nextLevel = bestIndex;

    if (bestBitrate > 0) {
      const kbps = Math.round(bestBitrate / 1000);
      const isAudioOnly = !levels[bestIndex].height;
      this.callbacks.onQualityChange?.(
        isAudioOnly ? `AAC · ${kbps} kbps` : `Âm thanh gốc · ${kbps} kbps`,
      );
    } else {
      this.callbacks.onQualityChange?.('AAC · Cao nhất');
    }
  }

  private loadUrl(url: string) {
    this.destroyHls();
    this.audio.pause();
    this.audio.volume = this.volume;

    if (Hls.isSupported() && url.includes('.m3u8')) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        abrEwmaDefaultEstimate: 2_000_000,
        maxBufferLength: 30,
        maxMaxBufferLength: 60,
        backBufferLength: 10,
        liveSyncDurationCount: 4,
        liveMaxLatencyDurationCount: 10,
        manifestLoadingMaxRetry: 4,
        manifestLoadingRetryDelay: 800,
        levelLoadingMaxRetry: 4,
        fragLoadingMaxRetry: 6,
        fragLoadingRetryDelay: 800,
      });
      this.hls = hls;

      hls.loadSource(url);
      hls.attachMedia(this.audio);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        this.reportBestQuality(hls);
        void this.audio.play().catch(() => {
          this.callbacks.onStatusChange(
            'error',
            'Không tự phát được âm thanh. Vui lòng bấm nút BẬT ĐÀI lại.',
          );
        });
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;

        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          if (this.networkRetries < 2) {
            this.networkRetries += 1;
            this.callbacks.onStatusChange('tuning', 'Tín hiệu yếu, đang tự bắt lại sóng...');
            window.setTimeout(() => {
              if (this.hls === hls) {
                hls.startLoad();
              }
            }, 900);
            return;
          }
          this.attemptRecovery();
        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          hls.recoverMediaError();
        } else {
          this.attemptRecovery();
        }
      });
      return;
    }

    // Native HLS trên Safari / iOS
    this.callbacks.onQualityChange?.('HLS · Gốc');
    this.audio.src = url;
    this.audio.load();
    void this.audio.play().catch(() => {
      this.attemptRecovery();
    });
  }

  private attemptRecovery() {
    const station = this.currentStation;
    if (!station) return;

    if (station.fallbackUrl && !this.triedFallback) {
      this.triedFallback = true;
      this.networkRetries = 0;
      this.callbacks.onStatusChange('tuning', 'Đang chuyển sang đường truyền dự phòng...');
      this.loadUrl(station.fallbackUrl);
      return;
    }

    if (!this.triedNoCors) {
      this.triedNoCors = true;
      this.networkRetries = 0;
      this.eqBypassedForStream = true;
      this.disconnectEqGraph();
      this.callbacks.onEqActiveChange?.(false);

      this.destroyHls();
      this.detachAudioListeners(this.audio);
      this.audio.pause();
      this.audio = this.createAudioElement(false);

      this.callbacks.onStatusChange('tuning', 'Đang bắt sóng trực tiếp...');
      this.loadUrl(station.fallbackUrl || station.streamUrl);
      return;
    }

    this.callbacks.onQualityChange?.(null);
    this.callbacks.onStatusChange(
      'error',
      'Sóng đài này tạm gián đoạn. Bấm Thử lại hoặc chọn đài khác.',
    );
  }

  public stop() {
    this.tuneToken += 1;
    this.clearStaticTimer();
    this.currentStation = null;
    this.destroyHls();
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
    this.callbacks.onQualityChange?.(null);
    this.callbacks.onStatusChange('off');
  }

  public dispose() {
    this.stop();
    this.detachAudioListeners(this.audio);
    this.disconnectEqGraph();
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
  }
}
