import React, { useState } from 'react';
import { Bookmark, Clock, Trash2 } from 'lucide-react';
import { EVENT_MAP } from '../data/events';
import { CATEGORY_LABELS, PERIOD_MAP } from '../data/periods';
import { HistoricalEvent, HistoryEntry } from '../types/history';

interface FavoritesViewProps {
  favorites: number[];
  history: HistoryEntry[];
  onOpenEvent: (event: HistoricalEvent) => void;
  onToggleFavorite: (id: number) => void;
  onClearHistory: () => void;
  onGoToTimeline: () => void;
}

const SOURCE_LABELS: Record<HistoryEntry['source'], string> = {
  notification: 'Уведомление',
  random: 'Случайный выбор',
  browse: 'Лента',
};

function formatViewedAt(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const isSameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  if (isSameDay) {
    return `Сегодня, ${hh}:${mm}`;
  }
  const dd = String(date.getDate()).padStart(2, '0');
  const mo = String(date.getMonth() + 1).padStart(2, '0');
  return `${dd}.${mo}.${date.getFullYear()}, ${hh}:${mm}`;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  favorites,
  history,
  onOpenEvent,
  onToggleFavorite,
  onClearHistory,
  onGoToTimeline,
}) => {
  const [section, setSection] = useState<'favorites' | 'history'>('favorites');
  const [confirmClear, setConfirmClear] = useState(false);

  const favoriteEvents = favorites
    .map((id) => EVENT_MAP.get(id))
    .filter((ev): ev is HistoricalEvent => Boolean(ev));

  const historyItems = history
    .map((entry) => ({
      entry,
      event: EVENT_MAP.get(entry.eventId),
    }))
    .filter((item): item is { entry: HistoryEntry; event: HistoricalEvent } => Boolean(item.event));

  return (
    <div className="space-y-6">
      {/* Header & Section Switch */}
      <section className="rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] p-5 sm:p-6 dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-[#1C1917] dark:text-[#F3EFE8]">
              {section === 'favorites' ? 'Избранные события' : 'История показов'}
            </h1>
            <p className="font-mono-tabular mt-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
              {section === 'favorites'
                ? `Сохранено: ${favoriteEvents.length}`
                : `Записей в журнале: ${historyItems.length}`}
            </p>
          </div>

          <div
            className="flex items-center gap-1 rounded-xl bg-[#F6F4EF] p-1 dark:bg-[#141311]"
            role="tablist"
            aria-label="Переключение между избранным и историей"
          >
            <button
              type="button"
              role="tab"
              aria-selected={section === 'favorites'}
              onClick={() => {
                setSection('favorites');
                setConfirmClear(false);
              }}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                section === 'favorites'
                  ? 'bg-[#FFFFFF] text-[#1C1917] shadow-xs dark:bg-[#24221E] dark:text-[#F3EFE8]'
                  : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F3EFE8]'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Избранное</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={section === 'history'}
              onClick={() => {
                setSection('history');
                setConfirmClear(false);
              }}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                section === 'history'
                  ? 'bg-[#FFFFFF] text-[#1C1917] shadow-xs dark:bg-[#24221E] dark:text-[#F3EFE8]'
                  : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F3EFE8]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>История</span>
            </button>
          </div>
        </div>
      </section>

      {/* Favorites List */}
      {section === 'favorites' &&
        (favoriteEvents.length === 0 ? (
          <div className="rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] px-6 py-14 text-center dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]">
            <p className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F3EFE8]">
              Пока нет сохранённых событий
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#57534E] dark:text-[#A8A29E]">
              Отмечайте закладкой важные даты на главном экране или в исторической ленте, чтобы
              быстро возвращаться к ним при повторении.
            </p>
            <button
              type="button"
              onClick={onGoToTimeline}
              className="mt-5 min-h-[44px] rounded-xl bg-[#1E3A5F] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#162C49] dark:bg-[#93B4DC] dark:text-[#141311] dark:hover:bg-[#A9C5E6]"
            >
              Открыть историческую ленту
            </button>
          </div>
        ) : (
          <section className="rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]">
            <ul className="divide-y divide-[#1C1917]/10 dark:divide-[#F3EFE8]/10">
              {favoriteEvents.map((ev) => {
                const period = PERIOD_MAP[ev.periodId];
                return (
                  <li
                    key={ev.id}
                    className="flex items-start justify-between gap-3 px-5 py-4 transition-colors hover:bg-[#F6F4EF]/70 sm:px-6 dark:hover:bg-[#24221E]/60"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenEvent(ev)}
                      className="flex min-w-0 flex-1 flex-col gap-1 text-left sm:flex-row sm:items-baseline sm:gap-6"
                    >
                      <span className="font-mono-tabular shrink-0 text-base font-medium text-[#8B2635] sm:w-20 dark:text-[#D98894]">
                        {ev.year}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#57534E] dark:text-[#A8A29E]">
                          <span>{period?.shortName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{CATEGORY_LABELS[ev.category]}</span>
                        </div>
                        <h3 className="mt-1 font-display text-xl font-semibold leading-snug text-[#1C1917] dark:text-[#F3EFE8]">
                          {ev.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-sm text-[#57534E] dark:text-[#A8A29E]">
                          {ev.shortDescription}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(ev.id)}
                      aria-label="Убрать из избранного"
                      className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#8B2635] transition-colors hover:bg-[#8B2635]/10 dark:text-[#D98894] dark:hover:bg-[#D98894]/15"
                    >
                      <Bookmark className="h-4 w-4 fill-current" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

      {/* History Log */}
      {section === 'history' &&
        (historyItems.length === 0 ? (
          <div className="rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] px-6 py-14 text-center dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]">
            <p className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F3EFE8]">
              История показов пуста
            </p>
            <p className="mt-2 text-sm text-[#57534E] dark:text-[#A8A29E]">
              Здесь будут отображаться события, полученные по расписанию и открытые вручную.
            </p>
          </div>
        ) : (
          <section className="rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]">
            <div className="flex items-center justify-between gap-4 border-b border-[#1C1917]/10 px-5 py-3.5 sm:px-6 dark:border-[#F3EFE8]/10">
              <span className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                Последние {historyItems.length} просмотров
              </span>
              {confirmClear ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearHistory();
                      setConfirmClear(false);
                    }}
                    className="rounded-lg bg-[#8B2635] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#721E2A] whitespace-nowrap"
                  >
                    Подтвердить очистку
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-lg px-2.5 py-1.5 text-xs text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F3EFE8]"
                  >
                    Отмена
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] transition-colors hover:text-[#8B2635] dark:text-[#A8A29E] dark:hover:text-[#D98894]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Очистить историю</span>
                </button>
              )}
            </div>

            <ul className="divide-y divide-[#1C1917]/10 dark:divide-[#F3EFE8]/10">
              {historyItems.map(({ entry, event }, idx) => (
                <li key={`${entry.eventId}-${entry.viewedAt}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => onOpenEvent(event)}
                    className="flex w-full flex-col gap-1 px-5 py-4 text-left transition-colors hover:bg-[#F6F4EF]/70 sm:flex-row sm:items-baseline sm:gap-6 sm:px-6 dark:hover:bg-[#24221E]/60"
                  >
                    <span className="font-mono-tabular shrink-0 text-base font-medium text-[#8B2635] sm:w-20 dark:text-[#D98894]">
                      {event.year}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#57534E] dark:text-[#A8A29E]">
                        <span className="font-mono-tabular">{formatViewedAt(entry.viewedAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{SOURCE_LABELS[entry.source]}</span>
                      </div>
                      <p className="mt-1 font-display text-xl font-semibold leading-snug text-[#1C1917] dark:text-[#F3EFE8]">
                        {event.title}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
    </div>
  );
};
