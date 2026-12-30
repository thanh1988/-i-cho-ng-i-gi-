import React from 'react';

interface ThanhLeEmblemProps {
  variant?: 'header' | 'grille';
}

export const ThanhLeEmblem: React.FC<ThanhLeEmblemProps> = ({variant = 'header'}) => {
  if (variant === 'grille') {
    return (
      <div
        className="brass-plate relative inline-flex items-center gap-2.5 rounded-md border border-[#5e3d12] px-5 py-2.5 select-none"
        aria-label="Biểu tượng Thành Lê"
      >
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-full bg-[#4a2f0c] shadow-[inset_0_1px_1px_rgba(255,235,176,0.5)]"
        />
        <svg
          className="h-5 w-5 shrink-0 text-[#2b1a07]"
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M14 14m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0"
            fill="currentColor"
          />
          <path
            d="M9.2 18.8a6.8 6.8 0 0 1 0-9.6M18.8 9.2a6.8 6.8 0 0 1 0 9.6"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d="M5.4 22.6a12.2 12.2 0 0 1 0-17.2M22.6 5.4a12.2 12.2 0 0 1 0 17.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.78"
          />
        </svg>
        <span
          className="font-display text-lg font-extrabold tracking-[0.14em] text-[#231405] whitespace-nowrap"
          style={{textShadow: '0 1px 0 rgba(255, 244, 206, 0.55)'}}
        >
          THÀNH LÊ
        </span>
        <span
          aria-hidden="true"
          className="h-2 w-2 rounded-full bg-[#4a2f0c] shadow-[inset_0_1px_1px_rgba(255,235,176,0.5)]"
        />
      </div>
    );
  }

  return (
    <div className="brass-plate relative inline-flex items-center gap-3 rounded-lg border border-[#5e3d12] px-4 py-2 sm:px-5 sm:py-2.5 select-none">
      <span
        aria-hidden="true"
        className="h-2 w-2 shrink-0 rounded-full bg-[#4a2f0c] shadow-[inset_0_1px_1px_rgba(255,235,176,0.55)]"
      />
      <div className="flex items-center gap-2.5">
        <svg
          className="h-7 w-7 shrink-0 text-[#261606]"
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="16" cy="16" r="3" fill="currentColor" />
          <path
            d="M10.8 21.2a7.4 7.4 0 0 1 0-10.4M21.2 10.8a7.4 7.4 0 0 1 0 10.4"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M6.4 25.6a13.6 13.6 0 0 1 0-19.2M25.6 6.4a13.6 13.6 0 0 1 0 19.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.75"
          />
        </svg>
        <div className="flex flex-col leading-none">
          <span
            className="font-display text-xl sm:text-2xl font-extrabold tracking-[0.12em] text-[#221304] whitespace-nowrap"
            style={{textShadow: '0 1px 0 rgba(255, 244, 206, 0.58)'}}
          >
            THÀNH LÊ
          </span>
          <span className="mt-1 text-[11px] font-bold tracking-[0.1em] text-[#3d2509] whitespace-nowrap">
            Đài Radio Việt Nam
          </span>
        </div>
      </div>
      <span
        aria-hidden="true"
        className="h-2 w-2 shrink-0 rounded-full bg-[#4a2f0c] shadow-[inset_0_1px_1px_rgba(255,235,176,0.55)]"
      />
    </div>
  );
};
