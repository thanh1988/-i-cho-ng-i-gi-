import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Minus,
  Pin,
  Plus,
  Power,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import {RadioEngine, type PlaybackStatus} from './audio/radioEngine';
import {PWAInstallButton} from './components/PWAInstallButton';
import {ThanhLeEmblem} from './components/ThanhLeEmblem';
import {TuningDial} from './components/TuningDial';
import {
  formatFrequency,
  getStationsByBand,
  RADIO_STATIONS,
  type Band,
  type RadioStation,
  type ToneMode,
} from './data/stations';
import {useOnlineStatus} from './hooks/useOnlineStatus';

const WOOD_TEXTURE_URL = '/src/assets/images/walnut_wood_grain_1798616262395.jpg';
const GRILLE_TEXTURE_URL = '/src/assets/images/speaker_grille_cloth_1798616262707.jpg';

declare global {
  interface Window {
    RadioNative?: {
      updatePlayback: (isPlaying: boolean, title: string, subtitle: string) => void;
    };
    __onNativeStopRadio?: () => void;
  }
}

const STORAGE_KEYS = {
  band: 'thanhle_radio_band',
  stationId: 'thanhle_radio_station_id',
  volume: 'thanhle_radio_volume',
  tone: 'thanhle_radio_tone',
  pinned: 'thanhle_radio_pinned_ids',
};

const DEFAULT_PINNED_IDS = [
  'fm-vov1',
  'fm-vov2',
  'fm-vov3',
  'fm-vovgthn',
  'fm-vovgthcm',
  'fm-vovgtmekong',
  'fm-vovgtduyenhai',
  'fm-hungyen',
  'am-vov4',
  'fm-vov5',
];

type SleepOption = 0 | 30 | 60;
type ChannelFilter = 'FM' | 'AM' | 'ALL';

const WEEKDAYS_VI = [
  'Chủ Nhật',
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
];

function formatVietnameseClock(date: Date): {clockText: string; dateText: string} {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const dayName = WEEKDAYS_VI[date.getDay()];
  const dd = String(date.getDate()).padStart(2, '0');
  const mo = String(date.getMonth() + 1).padStart(2, '0');
  return {
    clockText: `${hh}:${mm}`,
    dateText: `${dayName}, ${dd}/${mo}`,
  };
}

function readInitialBand(): Band {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.band);
    return saved === 'AM' ? 'AM' : 'FM';
  } catch {
    return 'FM';
  }
}

function readInitialStationId(band: Band): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.stationId);
    if (saved && RADIO_STATIONS.some((s) => s.id === saved && s.band === band)) {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return getStationsByBand(band)[0].id;
}

function readInitialVolume(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.volume);
    const parsed = raw !== null ? Number(raw) : 75;
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 100) {
      return Math.round(parsed);
    }
  } catch {
    // ignore storage errors
  }
  return 75;
}

function readInitialTone(): ToneMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.tone);
    return saved === 'clear' ? 'clear' : 'warm';
  } catch {
    return 'warm';
  }
}

function readInitialPinned(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.pinned);
    if (!raw) return DEFAULT_PINNED_IDS;
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const validIds = new Set(RADIO_STATIONS.map((s) => s.id));
      const filtered = parsed.filter(
        (id): id is string => typeof id === 'string' && validIds.has(id),
      );
      return filtered.length > 0 ? filtered : DEFAULT_PINNED_IDS;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_PINNED_IDS;
}

function formatCountdown(secondsLeft: number): string {
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function App() {
  const isOnline = useOnlineStatus();
  const [band, setBand] = useState<Band>(readInitialBand);
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>('ALL');
  const [stationId, setStationId] = useState<string>(() => readInitialStationId(readInitialBand()));
  const [pinnedIds, setPinnedIds] = useState<string[]>(readInitialPinned);
  const [isPoweredOn, setIsPoweredOn] = useState(false);
  const [status, setStatus] = useState<PlaybackStatus>('off');
  const [statusMessage, setStatusMessage] = useState<string | undefined>();
  const [qualityLabel, setQualityLabel] = useState<string | null>(null);
  const [volume, setVolume] = useState<number>(readInitialVolume);
  const [toneMode, setToneMode] = useState<ToneMode>(readInitialTone);
  const [sleepMinutes, setSleepMinutes] = useState<SleepOption>(0);
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number>(0);
  const [eqActive, setEqActive] = useState(true);
  const [now, setNow] = useState<Date>(() => new Date());

  const engineRef = useRef<RadioEngine | null>(null);

  const fmStations = useMemo(() => getStationsByBand('FM'), []);
  const amStations = useMemo(() => getStationsByBand('AM'), []);
  const bandStations = band === 'FM' ? fmStations : amStations;

  const pinnedStations = useMemo(() => {
    const byId = new Map(RADIO_STATIONS.map((s) => [s.id, s]));
    return pinnedIds
      .map((id) => byId.get(id))
      .filter((s): s is RadioStation => Boolean(s));
  }, [pinnedIds]);

  const pinnedSet = useMemo(() => new Set(pinnedIds), [pinnedIds]);

  const visibleStations = useMemo(() => {
    if (channelFilter === 'FM') return fmStations;
    if (channelFilter === 'AM') return amStations;
    return RADIO_STATIONS;
  }, [channelFilter, fmStations, amStations]);

  const currentIndex = useMemo(() => {
    const idx = bandStations.findIndex((s) => s.id === stationId);
    return idx >= 0 ? idx : 0;
  }, [bandStations, stationId]);

  const currentStation: RadioStation = bandStations[currentIndex] || bandStations[0];
  const {clockText, dateText} = useMemo(() => formatVietnameseClock(now), [now]);

  // Đồng hồ thực tế trên mặt đài
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  // Khởi tạo bộ máy phát chất lượng cao
  useEffect(() => {
    const engine = new RadioEngine({
      onStatusChange: (nextStatus, message) => {
        setStatus(nextStatus);
        setStatusMessage(message);
      },
      onEqActiveChange: (active) => {
        setEqActive(active);
      },
      onQualityChange: (label) => {
        setQualityLabel(label);
      },
    });
    engine.setVolume(readInitialVolume() / 100);
    engine.setToneMode(readInitialTone());
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Lưu lựa chọn gần nhất & danh sách ghim
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.band, band);
      localStorage.setItem(STORAGE_KEYS.stationId, currentStation.id);
      localStorage.setItem(STORAGE_KEYS.volume, String(volume));
      localStorage.setItem(STORAGE_KEYS.tone, toneMode);
      localStorage.setItem(STORAGE_KEYS.pinned, JSON.stringify(pinnedIds));
    } catch {
      // ignore storage errors
    }
  }, [band, currentStation.id, volume, toneMode, pinnedIds]);

  useEffect(() => {
    engineRef.current?.setVolume(volume / 100);
  }, [volume]);

  useEffect(() => {
    engineRef.current?.setToneMode(toneMode);
  }, [toneMode]);

  // Đồng hồ đếm ngược hẹn giờ tắt
  useEffect(() => {
    if (sleepSecondsLeft <= 0) return;

    const timer = window.setInterval(() => {
      setSleepSecondsLeft((prev) => {
        if (prev <= 1) {
          engineRef.current?.stop();
          setIsPoweredOn(false);
          setSleepMinutes(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [sleepSecondsLeft]);

  const tuneStation = useCallback(
    (station: RadioStation, shouldAutoPowerOn = true) => {
      if (station.band !== band) {
        setBand(station.band);
      }
      setStationId(station.id);

      if (isPoweredOn || shouldAutoPowerOn) {
        setIsPoweredOn(true);
        engineRef.current?.tune(station, true);
      }
    },
    [band, isPoweredOn],
  );

  const handleTogglePin = useCallback((id: string) => {
    setPinnedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }, []);

  const handleTogglePower = useCallback(() => {
    if (isPoweredOn) {
      setIsPoweredOn(false);
      setSleepMinutes(0);
      setSleepSecondsLeft(0);
      engineRef.current?.stop();
    } else {
      setIsPoweredOn(true);
      engineRef.current?.tune(currentStation, true);
    }
  }, [isPoweredOn, currentStation]);

  const handleBandSwitch = useCallback(
    (nextBand: Band) => {
      setChannelFilter(nextBand);
      if (nextBand === band) return;
      const list = getStationsByBand(nextBand);
      const nextStation = list[0];
      setBand(nextBand);
      setStationId(nextStation.id);
      if (isPoweredOn) {
        engineRef.current?.tune(nextStation, true);
      }
    },
    [band, isPoweredOn],
  );

  const handleStepStation = useCallback(
    (delta: number) => {
      const nextIndex = (currentIndex + delta + bandStations.length) % bandStations.length;
      const nextStation = bandStations[nextIndex];
      setStationId(nextStation.id);
      if (isPoweredOn) {
        engineRef.current?.tune(nextStation, true);
      }
    },
    [bandStations, currentIndex, isPoweredOn],
  );

  const handleVolumeChange = (nextVolume: number) => {
    setVolume(Math.max(0, Math.min(100, Math.round(nextVolume))));
  };

  const handleSleepOption = (option: SleepOption) => {
    setSleepMinutes(option);
    if (option === 0) {
      setSleepSecondsLeft(0);
      return;
    }
    setSleepSecondsLeft(option * 60);
    if (!isPoweredOn) {
      setIsPoweredOn(true);
      engineRef.current?.tune(currentStation, true);
    }
  };

  const handleRetry = useCallback(() => {
    setIsPoweredOn(true);
    engineRef.current?.tune(currentStation, true);
  }, [currentStation]);

  // Phím điều khiển màn hình khóa Android / MediaSession
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;

    const ms = navigator.mediaSession;
    ms.metadata = new MediaMetadata({
      title: `${currentStation.name} (${formatFrequency(currentStation)} ${currentStation.unit})`,
      artist: 'Đài Radio Thành Lê · Việt Nam',
      album: `Băng tần ${currentStation.band}`,
      artwork: [
        {src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png'},
        {src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png'},
      ],
    });
    ms.playbackState = isPoweredOn && status === 'playing' ? 'playing' : 'paused';

    try {
      ms.setActionHandler('play', () => {
        setIsPoweredOn(true);
        engineRef.current?.tune(currentStation, false);
      });
      ms.setActionHandler('pause', () => {
        setIsPoweredOn(false);
        engineRef.current?.stop();
      });
      ms.setActionHandler('previoustrack', () => handleStepStation(-1));
      ms.setActionHandler('nexttrack', () => handleStepStation(1));
    } catch {
      // ignore unsupported handlers
    }
  }, [currentStation, handleStepStation, isPoweredOn, status]);

  // Đồng bộ trạng thái phát sang Android ForegroundService để nghe tiếp khi tắt màn hình
  useEffect(() => {
    window.RadioNative?.updatePlayback(
      isPoweredOn,
      `${currentStation.name} (${formatFrequency(currentStation)} ${currentStation.unit})`,
      `Đài Radio Thành Lê · ${currentStation.category}`,
    );
  }, [isPoweredOn, currentStation]);

  useEffect(() => {
    window.__onNativeStopRadio = () => {
      setIsPoweredOn(false);
      setSleepMinutes(0);
      setSleepSecondsLeft(0);
      engineRef.current?.stop();
    };
    return () => {
      delete window.__onNativeStopRadio;
    };
  }, []);

  return (
    <div className="min-h-[100svh] w-full px-2.5 py-3 sm:px-6 sm:py-5 flex flex-col items-center justify-start">
      {/* Main Vintage Wooden Radio Cabinet */}
      <main
        className="relative w-full max-w-[1160px] rounded-[24px] border-2 border-[#6e4724] bg-[#362111] p-3 sm:p-5 shadow-[0_28px_70px_rgba(0,0,0,0.72),0_4px_14px_rgba(0,0,0,0.5),inset_0_2px_0_rgba(247,211,148,0.28)] overflow-hidden"
        aria-label="Đài Radio Cổ Điển Thành Lê"
      >
        {/* Walnut Wood Grain Background */}
        <img
          src={WOOD_TEXTURE_URL}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-85"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2c1a0d]/40 via-[#1f1208]/30 to-[#140b05]/65"
        />

        {/* Inner Brushed Brass Trim Frame */}
        <div className="relative z-10 rounded-[16px] border border-[#e0b354]/45 bg-[#1b120b]/90 p-3 sm:p-5 shadow-[inset_0_2px_18px_rgba(0,0,0,0.8)]">
          {/* Compact Top Faceplate */}
          <header className="flex flex-col md:flex-row md:items-center gap-3 pb-3.5 border-b border-[#d9a74a]/25">
            <div className="flex items-center justify-between gap-3 shrink-0">
              <ThanhLeEmblem variant="header" />
              <div className="md:hidden">
                <PWAInstallButton />
              </div>
            </div>

            {/* Compact Woven Speaker Strip */}
            <div
              className="relative h-[54px] md:h-[68px] flex-1 min-w-[160px] rounded-xl border-2 border-[#4d3520] bg-[#1a130e] overflow-hidden shadow-[inset_0_4px_14px_rgba(0,0,0,0.92)] flex items-center justify-center"
              aria-label="Loa phát thanh cổ điển Thành Lê"
            >
              <img
                src={GRILLE_TEXTURE_URL}
                alt="Lưới loa vải dệt cổ điển"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover opacity-90"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.12)_0%,rgba(0,0,0,0.52)_70%,rgba(0,0,0,0.82)_100%)]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-1.5 rounded-lg border border-[#d9a74a]/35"
              />
              <div
                aria-hidden="true"
                className="relative z-10 flex items-center gap-3 px-4"
              >
                <span className="h-[2px] w-10 sm:w-16 bg-gradient-to-r from-transparent to-[#e0b354]/80" />
                {isPoweredOn && status === 'playing' ? (
                  <span className="inline-flex h-5 items-end gap-[4px]">
                    <span className="sound-bar-1 h-3 w-1.5 rounded-sm bg-[#ffd56b]" />
                    <span className="sound-bar-2 h-5 w-1.5 rounded-sm bg-[#ffd56b]" />
                    <span className="sound-bar-3 h-3.5 w-1.5 rounded-sm bg-[#ffd56b]" />
                    <span className="sound-bar-2 h-4.5 w-1.5 rounded-sm bg-[#ffd56b]" />
                  </span>
                ) : (
                  <span className="h-2.5 w-2.5 rounded-full bg-[#e0b354]/75 shadow-[0_0_6px_rgba(0,0,0,0.8)]" />
                )}
                <span className="h-[2px] w-10 sm:w-16 bg-gradient-to-l from-transparent to-[#e0b354]/80" />
              </div>
            </div>

            <div className="hidden md:flex items-center gap-3 shrink-0">
              {sleepSecondsLeft > 0 && (
                <div className="font-mono text-base font-bold text-[#ffd275] tabular-nums whitespace-nowrap">
                  Tắt sau {formatCountdown(sleepSecondsLeft)}
                </div>
              )}
              <PWAInstallButton />
            </div>
          </header>

          {/* Upper Deck: Glowing Dial + Controls */}
          <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-7 flex flex-col">
              <TuningDial
                isPoweredOn={isPoweredOn}
                band={band}
                station={currentStation}
                stationIndex={currentIndex}
                totalStations={bandStations.length}
                status={status}
                statusMessage={statusMessage}
                toneMode={toneMode}
                volume={volume}
                qualityLabel={qualityLabel}
                clockText={clockText}
                dateText={dateText}
                onRetry={handleRetry}
              />
            </div>

            <div className="lg:col-span-5 flex flex-col gap-3">
              {/* Power Button + Real LED */}
              <div className="cabinet-recess rounded-2xl p-3 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleTogglePower}
                  aria-pressed={isPoweredOn}
                  className={`flex-1 min-h-[58px] rounded-xl px-4 py-2.5 flex items-center justify-center gap-2.5 text-lg sm:text-xl font-extrabold tracking-wide transition-all cursor-pointer active:scale-[0.98] ${
                    isPoweredOn
                      ? 'bg-gradient-to-b from-[#2f7d4d] to-[#1e5c36] text-[#f4fff7] border-2 border-[#75d497] shadow-[0_0_20px_rgba(68,194,116,0.35),inset_0_1px_0_rgba(255,255,255,0.35)]'
                      : 'bg-gradient-to-b from-[#9e3328] to-[#732018] text-[#fff2ee] border-2 border-[#e07a6c] shadow-[0_4px_10px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.22)]'
                  }`}
                >
                  <Power className="h-6 w-6 shrink-0" />
                  <span className="whitespace-nowrap">
                    {isPoweredOn ? 'TẮT ĐÀI' : 'BẬT ĐÀI'}
                  </span>
                </button>

                <div className="flex flex-col items-center justify-center min-w-[74px] gap-1">
                  <span
                    aria-hidden="true"
                    className={`h-5 w-5 rounded-full border-2 transition-all duration-300 ${
                      isPoweredOn
                        ? 'bg-[#3ee07a] border-[#c4ffda] shadow-[0_0_14px_rgba(62,224,122,0.9)]'
                        : 'bg-[#d94130] border-[#42140f] shadow-[inset_0_1px_3px_rgba(0,0,0,0.65)]'
                    }`}
                  />
                  <span
                    className={`text-xs font-extrabold tracking-wide whitespace-nowrap ${
                      isPoweredOn ? 'text-[#89f0b0]' : 'text-[#e39c94]'
                    }`}
                  >
                    {isPoweredOn ? 'ĐANG BẬT' : 'ĐANG TẮT'}
                  </span>
                </div>
              </div>

              {/* Previous / Next */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleStepStation(-1)}
                  className="bakelite-btn min-h-[52px] rounded-xl px-3 py-2 flex items-center justify-center gap-1.5 text-lg font-extrabold cursor-pointer whitespace-nowrap"
                >
                  <ChevronLeft className="h-6 w-6 shrink-0" />
                  <span>Đài trước</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStepStation(1)}
                  className="bakelite-btn min-h-[52px] rounded-xl px-3 py-2 flex items-center justify-center gap-1.5 text-lg font-extrabold cursor-pointer whitespace-nowrap"
                >
                  <span>Đài sau</span>
                  <ChevronRight className="h-6 w-6 shrink-0" />
                </button>
              </div>

              {/* Volume */}
              <div className="cabinet-recess rounded-2xl p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-base font-bold text-[#e5cfa8]">
                    {volume === 0 ? (
                      <VolumeX className="h-5 w-5 text-[#e39c94]" />
                    ) : (
                      <Volume2 className="h-5 w-5 text-[#f2c057]" />
                    )}
                    <span>Âm lượng</span>
                  </span>
                  <span className="font-mono text-xl font-bold text-[#ffe29e] tabular-nums">
                    {volume}%
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleVolumeChange(volume - 10)}
                    aria-label="Giảm âm lượng"
                    className="bakelite-btn flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-xl cursor-pointer"
                  >
                    <Minus className="h-6 w-6 stroke-[2.8]" />
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={volume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    aria-label="Thanh kéo âm lượng"
                    className="brass-slider flex-1 min-w-0"
                  />
                  <button
                    type="button"
                    onClick={() => handleVolumeChange(volume + 10)}
                    aria-label="Tăng âm lượng"
                    className="bakelite-btn flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-xl cursor-pointer"
                  >
                    <Plus className="h-6 w-6 stroke-[2.8]" />
                  </button>
                </div>
              </div>

              {/* Tone & Sleep Timer */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="cabinet-recess rounded-2xl p-2.5 flex flex-col gap-1.5">
                  <span className="text-xs sm:text-sm font-bold text-[#d8c19a]">
                    Âm sắc {!eqActive ? '(gốc)' : ''}
                  </span>
                  <div
                    className="grid grid-cols-2 gap-1 rounded-lg bg-[#120b07] p-1 border border-[#d9a74a]/20"
                    role="group"
                    aria-label="Chọn âm sắc giọng đọc"
                  >
                    <button
                      type="button"
                      onClick={() => setToneMode('warm')}
                      aria-pressed={toneMode === 'warm'}
                      className={`min-h-[44px] rounded-md px-1 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        toneMode === 'warm'
                          ? 'brass-plate text-[#221304]'
                          : 'text-[#bfa782] hover:bg-[#291b12] hover:text-[#f7ecd6]'
                      }`}
                    >
                      Ấm
                    </button>
                    <button
                      type="button"
                      onClick={() => setToneMode('clear')}
                      aria-pressed={toneMode === 'clear'}
                      className={`min-h-[44px] rounded-md px-1 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        toneMode === 'clear'
                          ? 'brass-plate text-[#221304]'
                          : 'text-[#bfa782] hover:bg-[#291b12] hover:text-[#f7ecd6]'
                      }`}
                    >
                      Rõ
                    </button>
                  </div>
                </div>

                <div className="cabinet-recess rounded-2xl p-2.5 flex flex-col gap-1.5">
                  <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-[#d8c19a] tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-[#f2c057] shrink-0" />
                    <span className="truncate">
                      {sleepSecondsLeft > 0 ? formatCountdown(sleepSecondsLeft) : 'Hẹn tắt'}
                    </span>
                  </span>
                  <div
                    className="grid grid-cols-3 gap-1 rounded-lg bg-[#120b07] p-1 border border-[#d9a74a]/20"
                    role="group"
                    aria-label="Hẹn giờ tắt đài"
                  >
                    {([0, 30, 60] as SleepOption[]).map((opt) => {
                      const active = sleepMinutes === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleSleepOption(opt)}
                          aria-pressed={active}
                          className={`min-h-[44px] rounded-md px-0.5 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'brass-plate text-[#221304]'
                              : 'text-[#bfa782] hover:bg-[#291b12] hover:text-[#f7ecd6]'
                          }`}
                        >
                          {opt === 0 ? 'Tắt' : `${opt}p`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* COMPACT PINNED CHANNELS BAR (Fits 5 per row on desktop, 2-4 on mobile/tablet) */}
          <section
            className="mt-4 pt-3.5 border-t border-[#d9a74a]/25"
            aria-label="Kênh đã ghim"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
              <h2 className="inline-flex items-center gap-2 text-base sm:text-lg font-extrabold text-[#f7e2b2]">
                <Pin className="h-4 w-4 text-[#f2c057]" />
                <span>Kênh đã ghim ({pinnedStations.length})</span>
              </h2>
              <span className="text-xs sm:text-sm text-[#cbb58f]">
                Bấm nút ghim ở danh sách bên dưới để thêm hoặc bớt kênh
              </span>
            </div>

            {pinnedStations.length === 0 ? (
              <p className="rounded-xl bg-[#160f0a] border border-dashed border-[#6e5032] px-4 py-3 text-sm text-[#bfa782]">
                Chưa có kênh nào được ghim. Bấm biểu tượng ghim ở bất kỳ kênh nào bên dưới để đưa lên đây.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                {pinnedStations.map((station, idx) => {
                  const isSelected = station.id === currentStation.id;
                  const isLiveHere = isSelected && isPoweredOn;

                  return (
                    <button
                      key={`pin-${station.id}`}
                      type="button"
                      onClick={() => tuneStation(station, true)}
                      aria-pressed={isSelected}
                      className={`min-h-[60px] rounded-xl px-2.5 py-2 text-left transition-all cursor-pointer active:scale-[0.98] flex items-center gap-2 ${
                        isLiveHere
                          ? 'bg-gradient-to-b from-[#6e4514] to-[#4a2c0a] border-2 border-[#ffcf70] text-[#fff8e6] shadow-[0_0_16px_rgba(255,196,77,0.28)]'
                          : isSelected
                            ? 'bg-[#362516] border-2 border-[#d49d3d] text-[#f7ecd6]'
                            : 'bg-[#261a11] border border-[#61462d] text-[#f0dec0] hover:bg-[#332317] hover:border-[#c9963a]'
                      }`}
                    >
                      <span
                        className={`font-mono flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-sm font-bold tabular-nums ${
                          isLiveHere
                            ? 'bg-[#ffcf70] text-[#261504]'
                            : 'bg-[#140d09] text-[#e0b86b] border border-[#6e5032]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="min-w-0 flex-1 flex flex-col leading-tight">
                        <span className="text-sm sm:text-base font-extrabold truncate">
                          {station.shortName}
                        </span>
                        <span className="font-mono text-[11px] sm:text-xs font-semibold text-[#e6c47f] tabular-nums whitespace-nowrap">
                          {formatFrequency(station)} {station.band}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* ALL CHANNELS GRID (Compact, dense, pin/unpin toggle on every channel) */}
          <section
            className="mt-4 pt-3.5 border-t border-[#d9a74a]/20"
            aria-label="Danh sách đầy đủ kênh radio Việt Nam"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-2.5">
              <h2 className="text-base sm:text-lg font-extrabold text-[#f2dca8]">
                Tất cả kênh Việt Nam ({visibleStations.length})
              </h2>

              <div
                className="grid grid-cols-3 gap-1 rounded-xl bg-[#120b07] p-1 border border-[#d9a74a]/25 shrink-0"
                role="group"
                aria-label="Lọc băng tần hiển thị"
              >
                <button
                  type="button"
                  onClick={() => setChannelFilter('ALL')}
                  aria-pressed={channelFilter === 'ALL'}
                  className={`min-h-[40px] rounded-lg px-3 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                    channelFilter === 'ALL'
                      ? 'brass-plate text-[#221304]'
                      : 'text-[#c9b18a] hover:bg-[#291b12] hover:text-[#f7ecd6]'
                  }`}
                >
                  Tất cả ({RADIO_STATIONS.length})
                </button>
                <button
                  type="button"
                  onClick={() => handleBandSwitch('FM')}
                  aria-pressed={channelFilter === 'FM'}
                  className={`min-h-[40px] rounded-lg px-3 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                    channelFilter === 'FM'
                      ? 'brass-plate text-[#221304]'
                      : 'text-[#c9b18a] hover:bg-[#291b12] hover:text-[#f7ecd6]'
                  }`}
                >
                  FM ({fmStations.length})
                </button>
                <button
                  type="button"
                  onClick={() => handleBandSwitch('AM')}
                  aria-pressed={channelFilter === 'AM'}
                  className={`min-h-[40px] rounded-lg px-3 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                    channelFilter === 'AM'
                      ? 'brass-plate text-[#221304]'
                      : 'text-[#c9b18a] hover:bg-[#291b12] hover:text-[#f7ecd6]'
                  }`}
                >
                  AM ({amStations.length})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
              {visibleStations.map((station) => {
                const isSelected = station.id === currentStation.id;
                const isLiveHere = isSelected && isPoweredOn;
                const isPinned = pinnedSet.has(station.id);

                return (
                  <div
                    key={station.id}
                    className={`flex items-stretch rounded-xl overflow-hidden transition-all ${
                      isLiveHere
                        ? 'bg-gradient-to-b from-[#6e4514] to-[#4a2c0a] border-2 border-[#ffcf70] text-[#fff8e6]'
                        : isSelected
                          ? 'bg-[#362516] border-2 border-[#d49d3d] text-[#f7ecd6]'
                          : 'bg-[#221710] border border-[#594028] text-[#f0dec0] hover:border-[#b5893e]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => tuneStation(station, true)}
                      aria-pressed={isSelected}
                      className="flex-1 min-w-0 min-h-[64px] px-3 py-2 text-left cursor-pointer hover:bg-white/5 transition-colors flex flex-col justify-center gap-0.5"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm sm:text-base font-extrabold leading-tight truncate">
                          {station.name}
                        </span>
                        <span className="font-mono text-xs sm:text-sm font-bold text-[#ffd57d] tabular-nums shrink-0">
                          {formatFrequency(station)}
                        </span>
                      </div>
                      <div className="text-xs text-[#cbb58f] truncate">
                        {station.band} · {station.category} · {station.region}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTogglePin(station.id)}
                      aria-label={isPinned ? `Bỏ ghim ${station.name}` : `Ghim ${station.name}`}
                      aria-pressed={isPinned}
                      title={isPinned ? 'Bỏ ghim' : 'Ghim lên trên'}
                      className={`flex w-11 shrink-0 items-center justify-center border-l transition-colors cursor-pointer ${
                        isPinned
                          ? 'border-[#ffcf70]/35 bg-[#d9a243]/20 text-[#ffd56b] hover:bg-[#d9a243]/30'
                          : 'border-[#d9a74a]/15 text-[#9c8462] hover:bg-white/5 hover:text-[#f5dba0]'
                      }`}
                    >
                      <Pin
                        className={`h-4 w-4 ${isPinned ? 'fill-current' : ''}`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="mt-3.5 w-full max-w-[1160px] px-2 flex flex-wrap items-center justify-between gap-2 text-sm text-[#bfa884]">
        <span>Đài Radio Thành Lê · 100% Kênh Phát Thanh Việt Nam</span>
        <span>Tự khóa luồng âm thanh bitrate cao nhất (224–256 kbps AAC)</span>
      </footer>

      {/* Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 z-50 flex items-center justify-center gap-2 rounded-xl border border-[#f2c057]/50 bg-[#7a3418] px-4 py-3 text-sm sm:text-base font-bold text-[#fff4de] shadow-xl"
        >
          <WifiOff className="h-5 w-5 shrink-0" />
          <span>Không có kết nối Internet — Vui lòng bật Wi-Fi hoặc 4G</span>
        </div>
      )}
    </div>
  );
}
