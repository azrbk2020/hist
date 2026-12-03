export type PeriodId =
  | 'ancient_rus'
  | 'fragmentation_mongols'
  | 'muscovy_unification'
  | 'ivan_terrible'
  | 'time_of_troubles'
  | 'romanovs_17c'
  | 'peter_the_great'
  | 'palace_coups'
  | 'catherine_the_great'
  | 'nineteenth_century'
  | 'alexander_ii_reforms'
  | 'alexander_iii'
  | 'nicholas_ii_1905'
  | 'revolutions_1917'
  | 'civil_war'
  | 'ussr_interwar'
  | 'great_patriotic_war'
  | 'postwar_ussr'
  | 'perestroika_collapse'
  | 'modern_russia';

export type EventCategory = 'politics' | 'military' | 'social' | 'economy' | 'culture';

export interface HistoricalPeriod {
  id: PeriodId;
  name: string;
  shortName: string;
  yearsLabel: string;
  startYear: number;
  endYear: number;
}

export interface HistoricalEvent {
  id: number;
  periodId: PeriodId;
  category: EventCategory;
  year: number;
  month: number | null;
  day: number | null;
  dateDisplay: string;
  isApproximate: boolean;
  title: string;
  shortDescription: string;
  details: string;
  location: string;
  keyFigures: string[];
}

export type NotificationInterval = 15 | 30 | 60 | 120;

export interface AppSettings {
  notificationsEnabled: boolean;
  intervalMinutes: NotificationInterval;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  selectedPeriods: PeriodId[];
  soundEnabled: boolean;
  theme: 'light' | 'dark';
}

export interface HistoryEntry {
  eventId: number;
  viewedAt: number; // epoch ms
  source: 'notification' | 'random' | 'browse';
}

export interface UserProgress {
  cycleNumber: number;
  seenInCurrentCycle: number[];
  totalViewedIds: number[];
  lastEventId: number | null;
  lastNotificationAt: number | null;
  favorites: number[];
  history: HistoryEntry[];
  quizStats: {
    answered: number;
    correct: number;
    bestStreak: number;
  };
}

export function makeEvent(
  id: number,
  periodId: PeriodId,
  category: EventCategory,
  year: number,
  month: number | null,
  day: number | null,
  dateDisplay: string,
  isApproximate: boolean,
  title: string,
  shortDescription: string,
  details: string,
  location: string,
  keyFigures: string[],
): HistoricalEvent {
  return {
    id,
    periodId,
    category,
    year,
    month,
    day,
    dateDisplay,
    isApproximate,
    title,
    shortDescription,
    details,
    location,
    keyFigures,
  };
}
