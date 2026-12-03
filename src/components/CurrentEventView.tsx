import React, { useMemo, useState } from 'react';
import { Bell, Bookmark, Check, ChevronRight, Copy, Shuffle } from 'lucide-react';
import { ALL_EVENTS, getEventsForDate, getNearbyDateEvents } from '../data/events';
import { CATEGORY_LABELS, PERIOD_MAP } from '../data/periods';
import { AppSettings, HistoricalEvent } from '../types/history';

interface CurrentEventViewProps {
  event: HistoricalEvent;
  isFavorite: boolean;
  settings: AppSettings;
  cycleNumber: number;
  seenInCycle: number;
  poolSize: number;
  totalUniqueViewed: number;
  secondsUntilNext: number;
  inScheduleNow: boolean;
  onNextRandom: () => void;
  onToggleFavorite: (id: number) => void;
  onTriggerNotification: () => void;
  onOpenEvent: (event: HistoricalEvent) => void;
  onGoToSettings: () => void;
}

function formatCountdown(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hrs > 0) {
    return `${hrs}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

export const CurrentEventView: React.FC<CurrentEventViewProps> = ({
  event,
  isFavorite,
  settings,
  cycleNumber,
  seenInCycle,
  poolSize,
  totalUniqueViewed,
  secondsUntilNext,
  inScheduleNow,
  onNextRandom,
  onToggleFavorite,
  onTriggerNotification,
  onOpenEvent,
  onGoToSettings,
}) => {
  const [copied, setCopied] = useState(false);

  const period = PERIOD_MAP[event.periodId];

  const todayInfo = useMemo(() => {
    const now = new Date();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const exact = getEventsForDate(month, day);
    const items = exact.length > 0 ? exact.slice(0, 3) : getNearbyDateEvents(month, day, 3);
    return {
      label: `${day} ${MONTHS_GENITIVE[month - 1]}`,
      isExact: exact.length > 0,
      items,
    };
  }, []);

  const cyclePercent = poolSize > 0 ? Math.min(100, Math.round((seenInCycle / poolSize) * 100)) : 0;

  const handleCopy = async () => {
    const text = `${event.title} (${event.dateDisplay})\n\n${event.shortDescription}\n\n${event.details}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore if clipboard blocked
    }
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      {/* Primary Dominant Focal Anchor: Current Historical Event Monograph */}
      <article className="rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-8 dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]">
        {/* Unboxed Editorial Metadata Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1C1917]/10 pb-4 dark:border-[#F3EFE8]/10">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
            <span>{period?.name}</span>
            <span aria-hidden="true">·</span>
            <span>{CATEGORY_LABELS[event.category]}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">№ {event.id}</span>
          </div>

          <button
            type="button"
            onClick={() => onToggleFavorite(event.id)}
            aria-label={isFavorite ? 'Убрать из избранного' : 'Добавить в избранное'}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              isFavorite
                ? 'text-[#8B2635] dark:text-[#D98894]'
                : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F3EFE8]'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
            <span>{isFavorite ? 'Сохранено' : 'Сохранить'}</span>
          </button>
        </div>

        {/* Year & Date Anchor */}
        <div className="mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="font-display text-5xl font-bold leading-none tracking-tight text-[#8B2635] sm:text-6xl dark:text-[#D98894]">
            {event.year}
          </span>
          <span className="font-mono-tabular text-sm text-[#57534E] dark:text-[#A8A29E]">
            {event.dateDisplay}
          </span>
        </div>

        {/* Event Headline */}
        <h1 className="mt-4 font-display text-3xl font-bold leading-[1.15] text-[#1C1917] [text-wrap:balance] sm:text-4xl dark:text-[#F3EFE8]">
          {event.title}
        </h1>

        {/* Core Summary */}
        <p className="mt-5 text-base font-medium leading-relaxed text-[#292524] sm:text-[17px] dark:text-[#E7E3DC]">
          {event.shortDescription}
        </p>

        {/* Detailed Commentary with Drop Cap */}
        <div className="mt-5 border-t border-[#1C1917]/8 pt-5 dark:border-[#F3EFE8]/8">
          <p className="editorial-drop-cap text-[15px] leading-[1.72] text-[#44403C] dark:text-[#CFCBC4]">
            {event.details}
          </p>
        </div>

        {/* Historical Context Metadata (Clean Unboxed Grid) */}
        <dl className="mt-7 grid grid-cols-1 gap-4 border-t border-[#1C1917]/10 pt-5 text-sm sm:grid-cols-2 dark:border-[#F3EFE8]/10">
          <div>
            <dt className="text-xs text-[#57534E] dark:text-[#A8A29E]">Место</dt>
            <dd className="mt-1 font-medium text-[#1C1917] dark:text-[#F3EFE8]">{event.location}</dd>
          </div>
          <div>
            <dt className="text-xs text-[#57534E] dark:text-[#A8A29E]">Исторические деятели</dt>
            <dd className="mt-1 font-medium text-[#1C1917] dark:text-[#F3EFE8]">
              {event.keyFigures.join(', ')}
            </dd>
          </div>
        </dl>

        {/* Primary Action Bar */}
        <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[#1C1917]/10 pt-6 dark:border-[#F3EFE8]/10">
          <button
            type="button"
            onClick={onNextRandom}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#162C49] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F] sm:flex-none whitespace-nowrap shrink-0 dark:bg-[#93B4DC] dark:text-[#141311] dark:hover:bg-[#A9C5E6]"
          >
            <Shuffle className="h-4 w-4" aria-hidden="true" />
            <span>Следующее событие</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#1C1917]/15 px-4 py-2.5 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#1C1917]/5 whitespace-nowrap shrink-0 dark:border-[#F3EFE8]/15 dark:text-[#F3EFE8] dark:hover:bg-[#F3EFE8]/10"
          >
            {copied ? (
              <Check className="h-4 w-4 text-[#1E3A5F] dark:text-[#93B4DC]" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{copied ? 'Скопировано' : 'Копировать текст'}</span>
          </button>
        </div>
      </article>

      {/* Secondary Sidebar Column: Schedule Timer, Cycle Progress, On This Day */}
      <aside className="space-y-6 lg:col-span-4">
        {/* 30-Minute Notification & Cycle Panel */}
        <section className="rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] p-6 dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F3EFE8]">
              Расписание показа
            </h2>
            <button
              type="button"
              onClick={onGoToSettings}
              className="text-xs font-medium text-[#1E3A5F] underline-offset-4 hover:underline whitespace-nowrap shrink-0 dark:text-[#93B4DC]"
            >
              Настроить
            </button>
          </div>

          <div className="mt-4 flex items-baseline justify-between gap-4">
            <div>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                {settings.notificationsEnabled
                  ? inScheduleNow
                    ? 'До следующего события'
                    : `Пауза до ${settings.startTime}`
                  : 'Уведомления отключены'}
              </p>
              <p className="font-mono-tabular mt-1 text-3xl font-medium tracking-tight text-[#1C1917] dark:text-[#F3EFE8]">
                {settings.notificationsEnabled ? formatCountdown(secondsUntilNext) : '—:—'}
              </p>
            </div>
            <div className="text-right text-xs text-[#57534E] dark:text-[#A8A29E]">
              <p className="font-mono-tabular">Каждые {settings.intervalMinutes} мин</p>
              <p className="font-mono-tabular mt-0.5">
                {settings.startTime}–{settings.endTime}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onTriggerNotification}
            className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#1C1917]/15 px-4 py-2 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#1C1917]/5 whitespace-nowrap dark:border-[#F3EFE8]/15 dark:text-[#F3EFE8] dark:hover:bg-[#F3EFE8]/10"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            <span>Прислать уведомление сейчас</span>
          </button>

          {/* Cycle Progress Divider Section (No Nested Cards) */}
          <div className="mt-6 border-t border-[#1C1917]/10 pt-5 dark:border-[#F3EFE8]/10">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="text-[#57534E] dark:text-[#A8A29E]">
                Цикл {cycleNumber} · без повторов
              </span>
              <span className="font-mono-tabular font-medium text-[#1C1917] dark:text-[#F3EFE8]">
                {seenInCycle} / {poolSize}
              </span>
            </div>
            <div
              className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1C1917]/10 dark:bg-[#F3EFE8]/12"
              role="progressbar"
              aria-valuenow={cyclePercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Прогресс изучения текущего цикла событий"
            >
              <div
                className="h-full rounded-full bg-[#1E3A5F] transition-all duration-300 dark:bg-[#93B4DC]"
                style={{ width: `${cyclePercent}%` }}
              />
            </div>
            <p className="font-mono-tabular mt-2.5 text-xs text-[#57534E] dark:text-[#A8A29E]">
              Всего изучено: {totalUniqueViewed} из {ALL_EVENTS.length} событий базы
            </p>
          </div>
        </section>

        {/* On This Day in Russian History */}
        <section className="rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] p-6 dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F3EFE8]">
              {todayInfo.isExact ? 'В этот день' : 'Близкие даты'}
            </h2>
            <span className="font-mono-tabular text-xs text-[#57534E] dark:text-[#A8A29E]">
              {todayInfo.label}
            </span>
          </div>

          <ul className="mt-4 divide-y divide-[#1C1917]/10 dark:divide-[#F3EFE8]/10">
            {todayInfo.items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onOpenEvent(item)}
                  className="group flex min-h-[56px] w-full items-start justify-between gap-3 py-3 text-left transition-colors hover:text-[#1E3A5F] dark:hover:text-[#93B4DC]"
                >
                  <div className="min-w-0">
                    <p className="font-mono-tabular text-xs font-medium text-[#8B2635] dark:text-[#D98894]">
                      {item.year} · {item.dateDisplay}
                    </p>
                    <p className="mt-1 line-clamp-2 text-sm font-medium leading-snug text-[#1C1917] group-hover:text-[#1E3A5F] dark:text-[#F3EFE8] dark:group-hover:text-[#93B4DC]">
                      {item.title}
                    </p>
                  </div>
                  <ChevronRight
                    className="mt-1 h-4 w-4 shrink-0 text-[#57534E] transition-transform group-hover:translate-x-0.5 dark:text-[#A8A29E]"
                    aria-hidden="true"
                  />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  );
};
