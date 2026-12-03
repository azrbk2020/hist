import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ALL_EVENTS, EVENT_MAP } from '../data/events';
import { ALL_PERIOD_IDS, PERIOD_MAP } from '../data/periods';
import { AppSettings, HistoricalEvent, HistoryEntry, UserProgress } from '../types/history';
import { playNotificationChime } from '../utils/sound';

const SETTINGS_KEY = 'rus_history_30m_settings_v1';
const PROGRESS_KEY = 'rus_history_30m_progress_v1';

export type NotificationPermissionState = NotificationPermission | 'unsupported';

const DEFAULT_SETTINGS: AppSettings = {
  notificationsEnabled: true,
  intervalMinutes: 30,
  startTime: '09:00',
  endTime: '22:00',
  selectedPeriods: [...ALL_PERIOD_IDS],
  soundEnabled: true,
  theme: 'light',
};

const DEFAULT_PROGRESS: UserProgress = {
  cycleNumber: 1,
  seenInCurrentCycle: [],
  totalViewedIds: [],
  lastEventId: null,
  lastNotificationAt: null,
  favorites: [],
  history: [],
  quizStats: {
    answered: 0,
    correct: 0,
    bestStreak: 0,
  },
};

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((v) => Number(v));
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function isWithinScheduleWindow(startTime: string, endTime: string, now = new Date()): boolean {
  const current = now.getHours() * 60 + now.getMinutes();
  const start = parseMinutes(startTime);
  const end = parseMinutes(endTime);

  if (start === end) return true;
  if (start < end) {
    return current >= start && current <= end;
  }
  // Overnight window (e.g. 22:00 - 06:00)
  return current >= start || current <= end;
}

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const validPeriods = Array.isArray(parsed.selectedPeriods)
      ? parsed.selectedPeriods.filter((id) => ALL_PERIOD_IDS.includes(id))
      : ALL_PERIOD_IDS;

    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      selectedPeriods: validPeriods.length > 0 ? validPeriods : [...ALL_PERIOD_IDS],
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      seenInCurrentCycle: Array.isArray(parsed.seenInCurrentCycle) ? parsed.seenInCurrentCycle : [],
      totalViewedIds: Array.isArray(parsed.totalViewedIds) ? parsed.totalViewedIds : [],
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      quizStats: {
        ...DEFAULT_PROGRESS.quizStats,
        ...(parsed.quizStats ?? {}),
      },
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

async function dispatchSystemNotification(event: HistoricalEvent): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const periodName = PERIOD_MAP[event.periodId]?.shortName ?? 'История России';
  const title = `${event.year} · ${event.title}`;
  const body = `${periodName}. ${event.shortDescription}`;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: `rus-history-${event.id}`,
          data: { eventId: event.id },
        });
        return;
      }
    }
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      tag: `rus-history-${event.id}`,
    });
  } catch {
    // Fallback handled by in-app toast banner
  }
}

export function useHistoryApp() {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [progress, setProgress] = useState<UserProgress>(loadProgress);
  const [inAppToast, setInAppToast] = useState<HistoricalEvent | null>(null);
  const [permission, setPermission] = useState<NotificationPermissionState>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  });

  const [nextNotificationAt, setNextNotificationAt] = useState<number>(() => {
    const initialProgress = loadProgress();
    const initialSettings = loadSettings();
    const intervalMs = initialSettings.intervalMinutes * 60 * 1000;
    const base = initialProgress.lastNotificationAt ?? Date.now();
    const target = base + intervalMs;
    return target > Date.now() ? target : Date.now() + intervalMs;
  });

  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const nextAtRef = useRef(nextNotificationAt);
  nextAtRef.current = nextNotificationAt;

  // Persist settings
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota issues
    }
  }, [settings]);

  // Persist progress
  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage quota issues
    }
  }, [progress]);

  // Apply light/dark theme to documentElement & theme-color meta tag
  useEffect(() => {
    const root = document.documentElement;
    const isDark = settings.theme === 'dark';
    root.classList.toggle('dark', isDark);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', isDark ? '#141311' : '#1E3A5F');
    }
  }, [settings.theme]);

  const activePool = useMemo(() => {
    const selectedSet = new Set(settings.selectedPeriods);
    const filtered = ALL_EVENTS.filter((ev) => selectedSet.has(ev.periodId));
    return filtered.length > 0 ? filtered : ALL_EVENTS;
  }, [settings.selectedPeriods]);

  const pickNextEvent = useCallback(
    (source: HistoryEntry['source'], notifySystem = false): HistoricalEvent => {
      const currentSettings = settingsRef.current;
      const currentProgress = progressRef.current;
      const selectedSet = new Set(currentSettings.selectedPeriods);
      const pool = ALL_EVENTS.filter((ev) => selectedSet.has(ev.periodId));
      const effectivePool = pool.length > 0 ? pool : ALL_EVENTS;

      const seenSet = new Set(currentProgress.seenInCurrentCycle);
      let unseen = effectivePool.filter((ev) => !seenSet.has(ev.id));
      let nextCycleNumber = currentProgress.cycleNumber;
      let nextSeen = [...currentProgress.seenInCurrentCycle];

      if (unseen.length === 0) {
        nextCycleNumber += 1;
        nextSeen = [];
        unseen = effectivePool.filter((ev) => ev.id !== currentProgress.lastEventId);
        if (unseen.length === 0) {
          unseen = effectivePool;
        }
      }

      const chosen = unseen[Math.floor(Math.random() * unseen.length)];
      const now = Date.now();

      const nextTotalViewed = currentProgress.totalViewedIds.includes(chosen.id)
        ? currentProgress.totalViewedIds
        : [...currentProgress.totalViewedIds, chosen.id];

      const newEntry: HistoryEntry = {
        eventId: chosen.id,
        viewedAt: now,
        source,
      };

      const nextHistory = [newEntry, ...currentProgress.history].slice(0, 120);

      setProgress({
        ...currentProgress,
        cycleNumber: nextCycleNumber,
        seenInCurrentCycle: [...nextSeen, chosen.id],
        totalViewedIds: nextTotalViewed,
        lastEventId: chosen.id,
        lastNotificationAt: source === 'notification' ? now : currentProgress.lastNotificationAt,
        history: nextHistory,
      });

      if (notifySystem) {
        if (currentSettings.soundEnabled) {
          playNotificationChime();
        }
        setInAppToast(chosen);
        void dispatchSystemNotification(chosen);
      }

      return chosen;
    },
    [],
  );

  // Initialize first event on very first launch
  useEffect(() => {
    if (progress.lastEventId === null || !EVENT_MAP.has(progress.lastEventId)) {
      pickNextEvent('random', false);
    }
  }, [progress.lastEventId, pickNextEvent]);

  // Recalculate timer when interval changes
  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (patch.intervalMinutes !== undefined && patch.intervalMinutes !== prev.intervalMinutes) {
        setNextNotificationAt(Date.now() + patch.intervalMinutes * 60 * 1000);
      }
      return next;
    });
  }, []);

  // 1-second timer tick + scheduled delivery check
  useEffect(() => {
    const checkSchedule = () => {
      const now = Date.now();
      setNowMs(now);

      const curSettings = settingsRef.current;
      if (!curSettings.notificationsEnabled) return;

      if (now >= nextAtRef.current) {
        const intervalMs = curSettings.intervalMinutes * 60 * 1000;
        const newTarget = now + intervalMs;
        nextAtRef.current = newTarget;
        setNextNotificationAt(newTarget);

        if (isWithinScheduleWindow(curSettings.startTime, curSettings.endTime, new Date(now))) {
          pickNextEvent('notification', true);
        }
      }
    };

    const timer = window.setInterval(checkSchedule, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkSchedule();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [pickNextEvent]);

  // Auto-dismiss in-app toast after 12 seconds
  useEffect(() => {
    if (!inAppToast) return;
    const t = window.setTimeout(() => setInAppToast(null), 12000);
    return () => window.clearTimeout(t);
  }, [inAppToast]);

  const currentEvent = useMemo<HistoricalEvent>(() => {
    if (progress.lastEventId !== null) {
      const found = EVENT_MAP.get(progress.lastEventId);
      if (found) return found;
    }
    return ALL_EVENTS[0];
  }, [progress.lastEventId]);

  const selectEvent = useCallback((eventId: number, source: HistoryEntry['source'] = 'browse') => {
    const found = EVENT_MAP.get(eventId);
    if (!found) return;
    const now = Date.now();
    setProgress((prev) => {
      const nextTotalViewed = prev.totalViewedIds.includes(eventId)
        ? prev.totalViewedIds
        : [...prev.totalViewedIds, eventId];
      const nextSeen = prev.seenInCurrentCycle.includes(eventId)
        ? prev.seenInCurrentCycle
        : [...prev.seenInCurrentCycle, eventId];
      const entry: HistoryEntry = { eventId, viewedAt: now, source };
      return {
        ...prev,
        lastEventId: eventId,
        totalViewedIds: nextTotalViewed,
        seenInCurrentCycle: nextSeen,
        history: [entry, ...prev.history].slice(0, 120),
      };
    });
  }, []);

  const showNextRandomEvent = useCallback(() => {
    return pickNextEvent('random', false);
  }, [pickNextEvent]);

  const triggerTestNotification = useCallback(() => {
    const intervalMs = settingsRef.current.intervalMinutes * 60 * 1000;
    const target = Date.now() + intervalMs;
    nextAtRef.current = target;
    setNextNotificationAt(target);
    return pickNextEvent('notification', true);
  }, [pickNextEvent]);

  const requestNotificationPermission = useCallback(async (): Promise<NotificationPermissionState> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return 'unsupported';
    }
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      return result;
    } catch {
      return Notification.permission;
    }
  }, []);

  const toggleFavorite = useCallback((eventId: number) => {
    setProgress((prev) => {
      const exists = prev.favorites.includes(eventId);
      return {
        ...prev,
        favorites: exists
          ? prev.favorites.filter((id) => id !== eventId)
          : [eventId, ...prev.favorites],
      };
    });
  }, []);

  const recordQuizAnswer = useCallback((isCorrect: boolean, newStreak: number) => {
    setProgress((prev) => ({
      ...prev,
      quizStats: {
        answered: prev.quizStats.answered + 1,
        correct: prev.quizStats.correct + (isCorrect ? 1 : 0),
        bestStreak: Math.max(prev.quizStats.bestStreak, newStreak),
      },
    }));
  }, []);

  const resetCycle = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      cycleNumber: prev.cycleNumber + 1,
      seenInCurrentCycle: [],
    }));
  }, []);

  const clearHistory = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      history: [],
    }));
  }, []);

  const resetAllProgress = useCallback(() => {
    setProgress({
      ...DEFAULT_PROGRESS,
      lastEventId: currentEvent.id,
    });
  }, [currentEvent.id]);

  const activePoolIds = useMemo(() => new Set(activePool.map((ev) => ev.id)), [activePool]);
  const seenInActivePoolCount = useMemo(
    () => progress.seenInCurrentCycle.filter((id) => activePoolIds.has(id)).length,
    [progress.seenInCurrentCycle, activePoolIds],
  );

  const secondsUntilNext = Math.max(0, Math.ceil((nextNotificationAt - nowMs) / 1000));
  const inScheduleNow = isWithinScheduleWindow(settings.startTime, settings.endTime, new Date(nowMs));

  return {
    settings,
    progress,
    currentEvent,
    activePool,
    seenInActivePoolCount,
    secondsUntilNext,
    inScheduleNow,
    permission,
    inAppToast,
    dismissToast: () => setInAppToast(null),
    updateSettings,
    selectEvent,
    showNextRandomEvent,
    triggerTestNotification,
    requestNotificationPermission,
    toggleFavorite,
    recordQuizAnswer,
    resetCycle,
    clearHistory,
    resetAllProgress,
  };
}
