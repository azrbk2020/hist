import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'settings';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'settings') {
      return (
        <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
          Приложение уже установлено на устройство и готово к полностью автономной работе.
        </p>
      );
    }
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  if (!isInstallable && !isIOS) {
    if (variant === 'settings') {
      return (
        <p className="text-sm text-[#57534E] dark:text-[#A8A29E]">
          Чтобы установить приложение на рабочий стол или экран смартфона, откройте меню браузера и
          выберите «Установить приложение» или «Добавить на главный экран». Все 520 событий уже
          кэшируются для работы без интернета.
        </p>
      );
    }
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className={
          variant === 'header'
            ? 'inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#162C49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F] whitespace-nowrap shrink-0 dark:bg-[#93B4DC] dark:text-[#141311] dark:hover:bg-[#A9C5E6]'
            : 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#162C49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F] whitespace-nowrap shrink-0 dark:bg-[#93B4DC] dark:text-[#141311] dark:hover:bg-[#A9C5E6]'
        }
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{isIOS ? 'Установить на iPhone' : 'Установить'}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] p-6 shadow-xl dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h3
                id="ios-install-title"
                className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F3EFE8]"
              >
                Установка на iPhone и iPad
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Закрыть инструкцию"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-[#57534E] transition-colors hover:bg-[#1C1917]/5 hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:bg-[#F3EFE8]/10 dark:hover:text-[#F3EFE8]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[#44403C] dark:text-[#D6D3CD]">
              <li className="flex items-start gap-2.5">
                <span className="font-mono-tabular font-medium text-[#1E3A5F] dark:text-[#93B4DC]">
                  1.
                </span>
                <span>
                  Нажмите кнопку{' '}
                  <span className="inline-flex items-center gap-1 font-semibold text-[#1C1917] dark:text-[#F3EFE8]">
                    «Поделиться» <Share className="inline h-3.5 w-3.5" aria-hidden="true" />
                  </span>{' '}
                  в нижней панели Safari.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono-tabular font-medium text-[#1E3A5F] dark:text-[#93B4DC]">
                  2.
                </span>
                <span>
                  Пролистайте меню вниз и выберите{' '}
                  <strong className="font-semibold text-[#1C1917] dark:text-[#F3EFE8]">
                    «На экран „Домой“»
                  </strong>
                  .
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono-tabular font-medium text-[#1E3A5F] dark:text-[#93B4DC]">
                  3.
                </span>
                <span>
                  Нажмите{' '}
                  <strong className="font-semibold text-[#1C1917] dark:text-[#F3EFE8]">
                    «Добавить»
                  </strong>{' '}
                  — приложение заработает как автономная программа.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-6 min-h-[44px] w-full rounded-xl bg-[#1E3A5F] py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#162C49] dark:bg-[#93B4DC] dark:text-[#141311] dark:hover:bg-[#A9C5E6]"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </>
  );
};
