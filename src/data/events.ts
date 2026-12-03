import { HistoricalEvent, PeriodId } from '../types/history';
import { EVENTS_PART_1 } from './eventsPart1';
import { EVENTS_PART_2 } from './eventsPart2';
import { EVENTS_PART_3 } from './eventsPart3';
import { EVENTS_PART_4 } from './eventsPart4';
import { EVENTS_PART_5 } from './eventsPart5';

export const ALL_EVENTS: HistoricalEvent[] = [
  ...EVENTS_PART_1,
  ...EVENTS_PART_2,
  ...EVENTS_PART_3,
  ...EVENTS_PART_4,
  ...EVENTS_PART_5,
];

export const EVENT_MAP: Map<number, HistoricalEvent> = new Map(
  ALL_EVENTS.map((ev) => [ev.id, ev]),
);

export const EVENTS_BY_PERIOD: Record<PeriodId, HistoricalEvent[]> = ALL_EVENTS.reduce(
  (acc, ev) => {
    if (!acc[ev.periodId]) {
      acc[ev.periodId] = [];
    }
    acc[ev.periodId].push(ev);
    return acc;
  },
  {} as Record<PeriodId, HistoricalEvent[]>,
);

export function getEventsForDate(month: number, day: number): HistoricalEvent[] {
  return ALL_EVENTS.filter((ev) => ev.month === month && ev.day === day);
}

export function getNearbyDateEvents(month: number, day: number, limit = 3): HistoricalEvent[] {
  const exact = getEventsForDate(month, day);
  if (exact.length >= limit) {
    return exact.slice(0, limit);
  }
  const sameMonth = ALL_EVENTS.filter(
    (ev) => ev.month === month && ev.day !== null && ev.day !== day,
  ).sort((a, b) => Math.abs((a.day ?? 15) - day) - Math.abs((b.day ?? 15) - day));

  return [...exact, ...sameMonth].slice(0, limit);
}
