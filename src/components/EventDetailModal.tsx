import React, { useEffect, useState } from 'react';
import { Bookmark, Check, Copy, X } from 'lucide-react';
import { CATEGORY_LABELS, PERIOD_MAP } from '../data/periods';
import { HistoricalEvent } from '../types/history';

interface EventDetailModalProps {
  event: HistoricalEvent | null;
  isFavorite: boolean;
  onClose: () => void;
  onToggleFavorite: (id: number) => void;
  onMakeCurrent?: (id: number) => void;
}

export const EventDetailModal: React.FC<EventDetailModalProps> = ({
  event,
  isFavorite,
  onClose,
  onToggleFavorite,
  onMakeCurrent,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!event) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [event, onClose]);

  useEffect(() => {
    setCopied(false);
  }, [event?.id]);

  if (!event) return null;

  const period = PERIOD_MAP[event.periodId];

  const handleCopy = async () => {
    const text = `${event.title} (${event.dateDisplay})\n\n${event.shortDescription}\n\n${event.details}\n\nМесто: ${event.location}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-[#1C1917]/12 bg-[#F6F4EF] shadow-2xl sm:rounded-2xl dark:border-[#F3EFE8]/12 dark:bg-[#1C1B18]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="flex justify-center pt-3 sm:hidden">
          <div className="h-1.5 w-10 rounded-full bg-[#1C1917]/15 dark:bg-[#F3EFE8]/20" />
        </div>

        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#1C1917]/10 px-6 pb-4 pt-4 sm:pt-6 dark:border-[#F3EFE8]/10">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
              <span className="font-mono-tabular font-medium text-[#8B2635] dark:text-[#D98894]">
                {event.dateDisplay}
              </span>
              <span aria-hidden="true">·</span>
              <span>{period?.shortName}</span>
              <span aria-hidden="true">·</span>
              <span>{CATEGORY_LABELS[event.category]}</span>
            </div>
            <h2
              id="event-modal-title"
              className="mt-2 font-display text-2xl font-bold leading-tight text-[#1C1917] [text-wrap:balance] sm:text-3xl dark:text-[#F3EFE8]"
            >
              {event.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть карточку события"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#57534E] transition-colors hover:bg-[#1C1917]/5 hover:text-[#1C1917] focus-visible:outline-2 focus-visible:outline-[#1E3A5F] dark:text-[#A8A29E] dark:hover:bg-[#F3EFE8]/10 dark:hover:text-[#F3EFE8]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Editorial Body */}
        <div className="overflow-y-auto px-6 py-6">
          <p className="text-base font-medium leading-relaxed text-[#1C1917] dark:text-[#F3EFE8]">
            {event.shortDescription}
          </p>

          <p className="editorial-drop-cap mt-5 text-[15px] leading-[1.7] text-[#3F3B37] dark:text-[#D6D3CD]">
            {event.details}
          </p>

          <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-[#1C1917]/10 pt-5 text-sm sm:grid-cols-2 dark:border-[#F3EFE8]/10">
            <div>
              <dt className="text-xs text-[#57534E] dark:text-[#A8A29E]">Место события</dt>
              <dd className="mt-1 font-medium text-[#1C1917] dark:text-[#F3EFE8]">
                {event.location}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#57534E] dark:text-[#A8A29E]">Ключевые личности</dt>
              <dd className="mt-1 font-medium text-[#1C1917] dark:text-[#F3EFE8]">
                {event.keyFigures.join(', ')}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#57534E] dark:text-[#A8A29E]">Исторический период</dt>
              <dd className="mt-1 font-medium text-[#1C1917] dark:text-[#F3EFE8]">
                {period?.name} ({period?.yearsLabel})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#57534E] dark:text-[#A8A29E]">Архивный номер</dt>
              <dd className="font-mono-tabular mt-1 font-medium text-[#1C1917] dark:text-[#F3EFE8]">
                № {event.id} из 520{event.isApproximate ? ' · датировка приблизительна' : ''}
              </dd>
            </div>
          </dl>
        </div>

        {/* Sticky Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1C1917]/10 bg-[#FFFFFF]/80 px-6 py-4 dark:border-[#F3EFE8]/10 dark:bg-[#141311]/70">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleFavorite(event.id)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                isFavorite
                  ? 'border-[#8B2635]/30 bg-[#8B2635]/10 text-[#8B2635] dark:border-[#D98894]/30 dark:bg-[#D98894]/15 dark:text-[#D98894]'
                  : 'border-[#1C1917]/15 bg-transparent text-[#1C1917] hover:bg-[#1C1917]/5 dark:border-[#F3EFE8]/15 dark:text-[#F3EFE8] dark:hover:bg-[#F3EFE8]/10'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
              <span>{isFavorite ? 'В избранном' : 'В избранное'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#1C1917]/15 px-4 py-2 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#1C1917]/5 whitespace-nowrap shrink-0 dark:border-[#F3EFE8]/15 dark:text-[#F3EFE8] dark:hover:bg-[#F3EFE8]/10"
            >
              {copied ? <Check className="h-4 w-4 text-[#1E3A5F] dark:text-[#93B4DC]" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Скопировано' : 'Копировать'}</span>
            </button>
          </div>

          {onMakeCurrent && (
            <button
              type="button"
              onClick={() => {
                onMakeCurrent(event.id);
                onClose();
              }}
              className="min-h-[44px] rounded-xl bg-[#1E3A5F] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#162C49] whitespace-nowrap shrink-0 dark:bg-[#93B4DC] dark:text-[#141311] dark:hover:bg-[#A9C5E6]"
            >
              Открыть на главной
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
