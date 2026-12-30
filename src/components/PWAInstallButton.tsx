import React, {useState} from 'react';
import {Download, Smartphone, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#d6a249]/55 bg-[#2a1c12]/90 px-3.5 py-2 text-sm font-semibold text-[#f5dba0] transition-colors hover:bg-[#3a2618] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
      >
        {isInstallable ? (
          <Download className="h-4 w-4 shrink-0 text-[#f2c057]" />
        ) : (
          <Smartphone className="h-4 w-4 shrink-0 text-[#f2c057]" />
        )}
        <span>Cài vào máy</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#d6a249]/40 bg-[#241810] p-6 text-[#f7ecd6] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="install-guide-title" className="text-xl font-bold text-[#f5dba0]">
                  Đưa Đài Radio ra màn hình chính
                </h2>
                <p className="mt-1 text-sm text-[#cbb692]">
                  Cài nhanh để ông/bà mở 1 chạm là nghe, không cần trình duyệt.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Đóng hướng dẫn"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#d6a249]/25 text-[#f5dba0] hover:bg-[#342317] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-5 space-y-3 text-base leading-relaxed text-[#f7ecd6]">
                <li>
                  <strong className="text-[#f2c057]">Bước 1:</strong> Bấm nút{' '}
                  <strong>Chia sẻ</strong> (hình vuông có mũi tên hướng lên) ở thanh dưới cùng Safari.
                </li>
                <li>
                  <strong className="text-[#f2c057]">Bước 2:</strong> Cuộn xuống và chọn{' '}
                  <strong>Thêm vào MH chính</strong>.
                </li>
                <li>
                  <strong className="text-[#f2c057]">Bước 3:</strong> Bấm <strong>Thêm</strong> ở góc trên bên phải.
                </li>
              </ol>
            ) : (
              <ol className="mt-5 space-y-3 text-base leading-relaxed text-[#f7ecd6]">
                <li>
                  <strong className="text-[#f2c057]">Bước 1:</strong> Mở trang này bằng trình duyệt{' '}
                  <strong>Chrome</strong> trên điện thoại Android.
                </li>
                <li>
                  <strong className="text-[#f2c057]">Bước 2:</strong> Bấm dấu <strong>3 chấm (⋮)</strong> ở góc trên bên phải màn hình.
                </li>
                <li>
                  <strong className="text-[#f2c057]">Bước 3:</strong> Chọn{' '}
                  <strong>Cài đặt ứng dụng</strong> hoặc <strong>Thêm vào màn hình chính</strong>.
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="bakelite-btn mt-6 min-h-[50px] w-full rounded-xl text-base font-bold cursor-pointer"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </>
  );
};
