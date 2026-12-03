import React, { useMemo, useState } from 'react';
import { ArrowDownUp, Bookmark, Search, X } from 'lucide-react';
import { ALL_EVENTS } from '../data/events';
import { CATEGORY_LABELS, HISTORICAL_PERIODS, PERIOD_MAP } from '../data/periods';
import { EventCategory, HistoricalEvent, PeriodId } from '../types/history';

interface TimelineViewProps {
  favorites: number[];
  viewedIds: number[];
  onOpenEvent: (event: HistoricalEvent) => void;
  onToggleFavorite: (id: number) => void;
}

const CATEGORIES: Array<{ id: EventCategory | 'all'; label: string }> = [
  { id: 'all', label: 'Все темы' },
  { id: 'politics', label: 'Политика' },
  { id: 'military', label: 'Военная история' },
  { id: 'social', label: 'Общество' },
  { id: 'economy', label: 'Экономика' },
  { id: 'culture', label: 'Культура' },
];

export const TimelineView: React.FC<TimelineViewProps> = ({
  favorites,
  viewedIds,
  onOpenEvent,
  onToggleFavorite,
}) => {
  const [query, setQuery] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodId | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<EventCategory | 'all'>('all');
  const [ascending, setAscending] = useState(true);
  const [visibleLimit, setVisibleLimit] = useState(80);

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);
  const viewedSet = useMemo(() => new Set(viewedIds), [viewedIds]);

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = ALL_EVENTS.filter((ev) => {
      if (selectedPeriod !== 'all' && ev.periodId !== selectedPeriod) return false;
      if (selectedCategory !== 'all' && ev.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.shortDescription.toLowerCase().includes(q) ||
        ev.details.toLowerCase().includes(q) ||
        ev.location.toLowerCase().includes(q) ||
        ev.dateDisplay.toLowerCase().includes(q) ||
        String(ev.year).includes(q) ||
        ev.keyFigures.some((fig) => fig.toLowerCase().includes(q))
      );
    });

    const sorted = [...list].sort((a, b) => {
      const diff = a.year - b.year || (a.month ?? 0) - (b.month ?? 0) || (a.day ?? 0) - (b.day ?? 0) || a.id - b.id;
      return ascending ? diff : -diff;
    });
    return sorted;
  }, [query, selectedPeriod, selectedCategory, ascending]);

  const visibleEvents = useMemo(
    () => filteredEvents.slice(0, visibleLimit),
    [filteredEvents, visibleLimit],
  );

  const hasActiveFilters = query.trim() !== '' || selectedPeriod !== 'all' || selectedCategory !== 'all';

  const resetFilters = () => {
    setQuery('');
    setSelectedPeriod('all');
    setSelectedCategory('all');
    setVisibleLimit(80);
  };

  return (
    <div className="space-y-6">
      {/* Header & Search Controls */}
      <section className="rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] p-5 sm:p-6 dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="font-display text-3xl font-bold text-[#1C1917] dark:text-[#F3EFE8]">
            Историческая лента
          </h1>
          <p className="font-mono-tabular text-xs text-[#57534E] dark:text-[#A8A29E]">
            Показано {filteredEvents.length} из {ALL_EVENTS.length} событий
          </p>
        </div>

        {/* Search + Period Select + Sort */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#57534E] dark:text-[#A8A29E]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleLimit(80);
              }}
              placeholder="Поиск по году, событию, городу или личности..."
              aria-label="Поиск по базе событий"
              className="min-h-[44px] w-full rounded-xl border border-[#1C1917]/15 bg-[#F6F4EF] py-2.5 pl-10 pr-9 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-[#1E3A5F] focus:outline-none dark:border-[#F3EFE8]/15 dark:bg-[#141311] dark:text-[#F3EFE8] dark:placeholder:text-[#78716C] dark:focus:border-[#93B4DC]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Очистить поиск"
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F3EFE8]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="md:col-span-4">
            <select
              value={selectedPeriod}
              onChange={(e) => {
                setSelectedPeriod(e.target.value as PeriodId | 'all');
                setVisibleLimit(80);
              }}
              aria-label="Фильтр по историческому периоду"
              className="min-h-[44px] w-full rounded-xl border border-[#1C1917]/15 bg-[#F6F4EF] px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#1E3A5F] focus:outline-none dark:border-[#F3EFE8]/15 dark:bg-[#141311] dark:text-[#F3EFE8] dark:focus:border-[#93B4DC]"
            >
              <option value="all">Все 20 эпох (862–2024)</option>
              {HISTORICAL_PERIODS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.yearsLabel} · {p.shortName}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              onClick={() => setAscending((prev) => !prev)}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#1C1917]/15 bg-[#F6F4EF] px-3.5 py-2 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#1C1917]/5 whitespace-nowrap dark:border-[#F3EFE8]/15 dark:bg-[#141311] dark:text-[#F3EFE8] dark:hover:bg-[#F3EFE8]/10"
            >
              <ArrowDownUp className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="font-mono-tabular">{ascending ? '862→2024' : '2024→862'}</span>
            </button>
          </div>
        </div>

        {/* Interactive Category Segmented Filter Bar */}
        <div
          className="mt-4 flex items-center gap-1 overflow-x-auto rounded-xl bg-[#F6F4EF] p-1 dark:bg-[#141311]"
          role="tablist"
          aria-label="Фильтр по тематике"
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setVisibleLimit(80);
                }}
                className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#FFFFFF] text-[#1C1917] shadow-xs dark:bg-[#24221E] dark:text-[#F3EFE8]'
                    : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F3EFE8]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Chronological Archive List */}
      {filteredEvents.length === 0 ? (
        <div className="rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] px-6 py-14 text-center dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]">
          <p className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F3EFE8]">
            События не найдены
          </p>
          <p className="mt-2 text-sm text-[#57534E] dark:text-[#A8A29E]">
            Попробуйте изменить поисковый запрос или выбрать другой исторический период.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 min-h-[44px] rounded-xl bg-[#1E3A5F] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#162C49] dark:bg-[#93B4DC] dark:text-[#141311] dark:hover:bg-[#A9C5E6]"
            >
              Сбросить фильтры
            </button>
          )}
        </div>
      ) : (
        <section className="rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]">
          <ul className="divide-y divide-[#1C1917]/10 dark:divide-[#F3EFE8]/10">
            {visibleEvents.map((ev) => {
              const isFav = favoriteSet.has(ev.id);
              const isSeen = viewedSet.has(ev.id);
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
                    <div className="shrink-0 sm:w-20">
                      <span className="font-mono-tabular text-base font-medium text-[#8B2635] dark:text-[#D98894]">
                        {ev.year}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#57534E] dark:text-[#A8A29E]">
                        <span>{period?.shortName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{CATEGORY_LABELS[ev.category]}</span>
                        {isSeen && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#1E3A5F] dark:text-[#93B4DC]">Прочитано</span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-1 font-display text-xl font-semibold leading-snug text-[#1C1917] dark:text-[#F3EFE8]">
                        {ev.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                        {ev.shortDescription}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(ev.id)}
                    aria-label={isFav ? 'Убрать из избранного' : 'Добавить в избранное'}
                    className={`flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl transition-colors ${
                      isFav
                        ? 'text-[#8B2635] hover:bg-[#8B2635]/10 dark:text-[#D98894] dark:hover:bg-[#D98894]/15'
                        : 'text-[#78716C] hover:bg-[#1C1917]/5 hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:bg-[#F3EFE8]/10 dark:hover:text-[#F3EFE8]'
                    }`}
                  >
                    <Bookmark className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                </li>
              );
            })}
          </ul>

          {visibleLimit < filteredEvents.length && (
            <div className="border-t border-[#1C1917]/10 p-5 text-center dark:border-[#F3EFE8]/10">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + 100)}
                className="min-h-[44px] rounded-xl border border-[#1C1917]/15 px-6 py-2.5 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#1C1917]/5 dark:border-[#F3EFE8]/15 dark:text-[#F3EFE8] dark:hover:bg-[#F3EFE8]/10"
              >
                Показать ещё ({filteredEvents.length - visibleLimit} осталось)
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
