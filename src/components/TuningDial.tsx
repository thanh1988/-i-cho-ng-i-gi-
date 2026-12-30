import React from 'react';
import {RotateCw} from 'lucide-react';
import {
  BAND_RANGE,
  formatFrequency,
  getDialPercent,
  type Band,
  type RadioStation,
  type ToneMode,
} from '../data/stations';
import type {PlaybackStatus} from '../audio/radioEngine';

interface TuningDialProps {
  isPoweredOn: boolean;
  band: Band;
  station: RadioStation;
  stationIndex: number;
  totalStations: number;
  status: PlaybackStatus;
  statusMessage?: string;
  toneMode: ToneMode;
  volume: number;
  qualityLabel?: string | null;
  clockText: string;
  dateText: string;
  onRetry: () => void;
}

export const TuningDial: React.FC<TuningDialProps> = ({
  isPoweredOn,
  band,
  station,
  stationIndex,
  totalStations,
  status,
  statusMessage,
  toneMode,
  volume,
  qualityLabel,
  clockText,
  dateText,
  onRetry,
}) => {
  const dialConfig = BAND_RANGE[band];
  const needlePercent = getDialPercent(station);

  const dialSurfaceClass = isPoweredOn
    ? 'bg-gradient-to-b from-[#3d260b] via-[#5c360c] to-[#3a2208] shadow-[inset_0_0_48px_rgba(255,190,74,0.34),inset_0_4px_14px_rgba(0,0,0,0.62)] border-[#c9963a]/80'
    : 'bg-gradient-to-b from-[#17110d] via-[#1f1610] to-[#140e0a] shadow-[inset_0_4px_16px_rgba(0,0,0,0.92)] border-[#473322]';

  const statusLine = () => {
    if (!isPoweredOn) {
      return 'Đài đang tắt — Bấm nút BẬT ĐÀI hoặc chọn 1 kênh bên dưới để nghe';
    }
    if (status === 'playing') {
      return `Đang phát trực tiếp · ${station.region} · ${station.coverage}`;
    }
    if (status === 'tuning') {
      return statusMessage || `Đang dò sóng ${station.name}...`;
    }
    if (status === 'error') {
      return statusMessage || 'Sóng đài tạm gián đoạn. Vui lòng thử lại.';
    }
    return `Sẵn sàng · ${station.region}`;
  };

  return (
    <div
      className={`relative overflow-hidden rounded-xl border-2 p-4 sm:p-5 transition-all duration-300 ${dialSurfaceClass}`}
      aria-live="polite"
    >
      {/* Subtle diagonal glass sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-black/25"
      />

      {/* Top row: Band/Channel Counter + Live Bedside Clock */}
      <div className="relative flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#ffcf70]/20">
        <div
          className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm sm:text-base font-semibold ${
            isPoweredOn ? 'text-[#ffe4a3]' : 'text-[#8c7862]'
          }`}
        >
          <span>Băng tần {band}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            Kênh {stationIndex + 1}/{totalStations}
          </span>
          <span aria-hidden="true">·</span>
          <span>{station.category}</span>
        </div>

        {/* Live Clock & Date */}
        <div className="flex items-baseline gap-2.5">
          <span
            className={`text-sm sm:text-base font-semibold ${
              isPoweredOn ? 'text-[#ffdf94]' : 'text-[#736150]'
            }`}
          >
            {dateText}
          </span>
          <span
            className={`font-mono text-lg sm:text-2xl font-bold tabular-nums ${
              isPoweredOn ? 'text-[#fff4d1]' : 'text-[#85725f]'
            }`}
          >
            {clockText}
          </span>
        </div>
      </div>

      {/* Main Frequency & Full Station Information */}
      <div className="relative mt-3 sm:mt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <span
              className={`font-mono text-[clamp(2.5rem,6.5vw,3.75rem)] font-bold leading-none tracking-tight tabular-nums transition-colors duration-300 ${
                isPoweredOn
                  ? 'text-[#fff3cc] [text-shadow:0_0_22px_rgba(255,196,77,0.75)]'
                  : 'text-[#6a5948]'
              }`}
            >
              {formatFrequency(station)}
            </span>
            <span
              className={`font-mono text-xl sm:text-2xl font-bold transition-colors duration-300 ${
                isPoweredOn ? 'text-[#ffd275]' : 'text-[#5c4c3d]'
              }`}
            >
              {station.unit}
            </span>
          </div>

          <h1
            className={`mt-1.5 text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight transition-colors duration-300 ${
              isPoweredOn ? 'text-[#ffffff]' : 'text-[#8c7864]'
            }`}
            style={
              isPoweredOn
                ? {textShadow: '0 2px 10px rgba(0, 0, 0, 0.55)'}
                : undefined
            }
          >
            {station.name}
          </h1>

          <p
            className={`mt-1 text-base sm:text-lg font-medium leading-snug transition-colors duration-300 ${
              isPoweredOn ? 'text-[#ffebb8]' : 'text-[#6e5d4d]'
            }`}
          >
            {station.subtitle}
          </p>
        </div>

        {/* Clean Unboxed Audio Readout on the Right */}
        <div
          className={`shrink-0 flex sm:flex-col items-center sm:items-end gap-x-3 gap-y-1 text-sm sm:text-base font-semibold ${
            isPoweredOn ? 'text-[#ffe199]' : 'text-[#6e5d4d]'
          }`}
        >
          <span className="font-mono tabular-nums whitespace-nowrap">
            Âm lượng: {volume}%
          </span>
          <span className="whitespace-nowrap">
            Âm sắc: {toneMode === 'warm' ? 'Ấm (Radio Cổ)' : 'Rõ (Tin tức)'}
          </span>
          {isPoweredOn && qualityLabel && (
            <span className="font-mono text-xs sm:text-sm text-[#ffd87d] tabular-nums whitespace-nowrap">
              {qualityLabel}
            </span>
          )}
        </div>
      </div>

      {/* Playback Status Row */}
      <div className="relative mt-3 flex min-h-[32px] flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {isPoweredOn && status === 'playing' && (
            <span
              className="inline-flex h-4 items-end gap-[3px]"
              aria-hidden="true"
            >
              <span className="sound-bar-1 h-3 w-1 rounded-sm bg-[#ffd56b]" />
              <span className="sound-bar-2 h-4 w-1 rounded-sm bg-[#ffd56b]" />
              <span className="sound-bar-3 h-2.5 w-1 rounded-sm bg-[#ffd56b]" />
            </span>
          )}
          <span
            className={`text-sm sm:text-base font-semibold ${
              !isPoweredOn
                ? 'text-[#877562]'
                : status === 'error'
                  ? 'text-[#ff9c8a]'
                  : 'text-[#ffe6a8]'
            }`}
          >
            {statusLine()}
          </span>
        </div>

        {isPoweredOn && status === 'error' && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#f5dba0] px-4 py-1.5 text-sm sm:text-base font-bold text-[#2b1a10] hover:bg-[#fff0c9] cursor-pointer whitespace-nowrap"
          >
            <RotateCw className="h-4 w-4" />
            <span>Thử lại</span>
          </button>
        )}
      </div>

      {/* Analog Sliding Scale Bar */}
      <div className="relative mt-4 pt-3 pb-1 border-t border-[#ffcf70]/25">
        <div className="relative h-7 w-full">
          <div className="absolute inset-x-0 top-1.5 flex justify-between px-0.5">
            {Array.from({length: 25}).map((_, idx) => {
              const isMajor = idx % 4 === 0;
              return (
                <span
                  key={idx}
                  className={`block w-[2px] rounded-full transition-colors ${
                    isMajor ? 'h-4' : 'h-2.5 mt-1.5'
                  } ${
                    isPoweredOn
                      ? isMajor
                        ? 'bg-[#ffe49e]'
                        : 'bg-[#ffd375]/55'
                      : isMajor
                        ? 'bg-[#635345]'
                        : 'bg-[#40342a]'
                  }`}
                />
              );
            })}
          </div>

          <div
            className="pointer-events-none absolute inset-y-0 left-0 right-0 transition-transform duration-300 ease-out"
            style={{transform: `translateX(${needlePercent}%)`}}
            aria-hidden="true"
          >
            <div
              className={`-ml-[2.5px] h-7 w-[5px] rounded-full transition-colors ${
                isPoweredOn
                  ? 'bg-[#ff4b36] shadow-[0_0_12px_rgba(255,75,54,0.95)]'
                  : 'bg-[#7d372e]'
              }`}
            />
          </div>
        </div>

        <div className="mt-1 flex justify-between font-mono text-xs sm:text-sm font-semibold tabular-nums">
          {dialConfig.ticks.map((tick) => (
            <span
              key={tick}
              className={isPoweredOn ? 'text-[#ffe094]' : 'text-[#5e4f40]'}
            >
              {tick}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
