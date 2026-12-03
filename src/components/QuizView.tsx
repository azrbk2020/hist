import React, { useCallback, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, XCircle } from 'lucide-react';
import { ALL_EVENTS } from '../data/events';
import { HISTORICAL_PERIODS, PERIOD_MAP } from '../data/periods';
import { HistoricalEvent, UserProgress } from '../types/history';

type QuizMode = 'year' | 'period' | 'description';

interface QuizQuestion {
  mode: QuizMode;
  event: HistoricalEvent;
  promptLabel: string;
  promptText: string;
  options: Array<{ id: string; label: string; isCorrect: boolean }>;
}

interface QuizViewProps {
  activePool: HistoricalEvent[];
  stats: UserProgress['quizStats'];
  onAnswer: (isCorrect: boolean, newStreak: number) => void;
  onOpenEvent: (event: HistoricalEvent) => void;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuestion(mode: QuizMode, pool: HistoricalEvent[], excludeId?: number): QuizQuestion {
  const effectivePool = pool.length >= 4 ? pool : ALL_EVENTS;
  const candidates = effectivePool.filter((ev) => ev.id !== excludeId);
  const target = candidates[Math.floor(Math.random() * candidates.length)] ?? effectivePool[0];

  if (mode === 'year') {
    const usedYears = new Set<number>([target.year]);
    const distractorYears: number[] = [];

    // First pick real historical years reasonably close to target year for authentic difficulty
    const nearbyEvents = shuffleArray(
      ALL_EVENTS.filter(
        (ev) => ev.year !== target.year && Math.abs(ev.year - target.year) <= 65 && Math.abs(ev.year - target.year) >= 2,
      ),
    );

    for (const ev of nearbyEvents) {
      if (distractorYears.length >= 3) break;
      if (!usedYears.has(ev.year)) {
        usedYears.add(ev.year);
        distractorYears.push(ev.year);
      }
    }

    // Fallback offsets if not enough nearby real events
    let offset = 7;
    while (distractorYears.length < 3) {
      const candidateYear = Math.min(2024, Math.max(862, target.year + (distractorYears.length % 2 === 0 ? offset : -offset)));
      if (!usedYears.has(candidateYear)) {
        usedYears.add(candidateYear);
        distractorYears.push(candidateYear);
      }
      offset += 5;
    }

    const options = shuffleArray([
      { id: String(target.year), label: `${target.year} год`, isCorrect: true },
      ...distractorYears.map((y) => ({ id: String(y), label: `${y} год`, isCorrect: false })),
    ]);

    return {
      mode,
      event: target,
      promptLabel: 'В каком году произошло это событие?',
      promptText: target.title,
      options,
    };
  }

  if (mode === 'period') {
    const targetPeriod = PERIOD_MAP[target.periodId];
    const otherPeriods = shuffleArray(
      HISTORICAL_PERIODS.filter((p) => p.id !== target.periodId),
    ).slice(0, 3);

    const options = shuffleArray([
      {
        id: targetPeriod.id,
        label: `${targetPeriod.shortName} (${targetPeriod.yearsLabel})`,
        isCorrect: true,
      },
      ...otherPeriods.map((p) => ({
        id: p.id,
        label: `${p.shortName} (${p.yearsLabel})`,
        isCorrect: false,
      })),
    ]);

    return {
      mode,
      event: target,
      promptLabel: 'К какой исторической эпохе относится событие?',
      promptText: target.title,
      options,
    };
  }

  // mode === 'description'
  const otherEvents = shuffleArray(
    effectivePool.filter((ev) => ev.id !== target.id && ev.title !== target.title),
  ).slice(0, 3);

  const options = shuffleArray([
    { id: String(target.id), label: target.title, isCorrect: true },
    ...otherEvents.map((ev) => ({
      id: String(ev.id),
      label: ev.title,
      isCorrect: false,
    })),
  ]);

  return {
    mode,
    event: target,
    promptLabel: 'О каком событии идёт речь?',
    promptText: target.shortDescription,
    options,
  };
}

export const QuizView: React.FC<QuizViewProps> = ({
  activePool,
  stats,
  onAnswer,
  onOpenEvent,
}) => {
  const [mode, setMode] = useState<QuizMode>('year');
  const [useSelectedPeriodsOnly, setUseSelectedPeriodsOnly] = useState(false);
  const [sessionStreak, setSessionStreak] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);

  const quizPool = useMemo(
    () => (useSelectedPeriodsOnly && activePool.length >= 4 ? activePool : ALL_EVENTS),
    [useSelectedPeriodsOnly, activePool],
  );

  const [question, setQuestion] = useState<QuizQuestion>(() => buildQuestion('year', quizPool));

  const generateNext = useCallback(
    (nextMode: QuizMode, nextPool: HistoricalEvent[]) => {
      setSelectedOptionId(null);
      setQuestion((prev) => buildQuestion(nextMode, nextPool, prev.event.id));
    },
    [],
  );

  const handleModeChange = (nextMode: QuizMode) => {
    setMode(nextMode);
    generateNext(nextMode, quizPool);
  };

  const handleScopeToggle = () => {
    const nextOnly = !useSelectedPeriodsOnly;
    setUseSelectedPeriodsOnly(nextOnly);
    const nextPool = nextOnly && activePool.length >= 4 ? activePool : ALL_EVENTS;
    generateNext(mode, nextPool);
  };

  const handleSelectOption = (optionId: string) => {
    if (selectedOptionId !== null) return;
    setSelectedOptionId(optionId);
    const chosen = question.options.find((opt) => opt.id === optionId);
    const isCorrect = Boolean(chosen?.isCorrect);
    const nextStreak = isCorrect ? sessionStreak + 1 : 0;
    setSessionStreak(nextStreak);
    onAnswer(isCorrect, nextStreak);
  };

  const accuracy = stats.answered > 0 ? Math.round((stats.correct / stats.answered) * 100) : 0;
  const isAnswered = selectedOptionId !== null;
  const chosenOption = question.options.find((opt) => opt.id === selectedOptionId);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      {/* Main Quiz Stage */}
      <section className="rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-8 dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1C1917]/10 pb-5 dark:border-[#F3EFE8]/10">
          <h1 className="font-display text-3xl font-bold text-[#1C1917] dark:text-[#F3EFE8]">
            Историческая викторина
          </h1>

          {/* Mode Segmented Control */}
          <div
            className="flex items-center gap-1 rounded-xl bg-[#F6F4EF] p-1 dark:bg-[#141311]"
            role="tablist"
            aria-label="Режим викторины"
          >
            {(
              [
                { id: 'year', label: 'Угадай год' },
                { id: 'period', label: 'Угадай эпоху' },
                { id: 'description', label: 'По описанию' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={mode === tab.id}
                onClick={() => handleModeChange(tab.id)}
                className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mode === tab.id
                    ? 'bg-[#FFFFFF] text-[#1C1917] shadow-xs dark:bg-[#24221E] dark:text-[#F3EFE8]'
                    : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F3EFE8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Question Prompt */}
        <div className="mt-6">
          <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
            {question.promptLabel}
          </p>
          <p
            className={`mt-2.5 text-[#1C1917] dark:text-[#F3EFE8] ${
              mode === 'description'
                ? 'text-base leading-relaxed sm:text-[17px]'
                : 'font-display text-2xl font-bold leading-snug [text-wrap:balance] sm:text-3xl'
            }`}
          >
            {question.promptText}
          </p>
        </div>

        {/* Answer Options */}
        <div className="mt-6 grid grid-cols-1 gap-3">
          {question.options.map((opt, idx) => {
            const isSelected = selectedOptionId === opt.id;
            let stateClasses =
              'border-[#1C1917]/15 bg-[#F6F4EF]/50 text-[#1C1917] hover:border-[#1E3A5F]/50 hover:bg-[#F6F4EF] dark:border-[#F3EFE8]/15 dark:bg-[#141311]/60 dark:text-[#F3EFE8] dark:hover:border-[#93B4DC]/50 dark:hover:bg-[#24221E]';

            if (isAnswered) {
              if (opt.isCorrect) {
                stateClasses =
                  'border-[#1F6F4A] bg-[#1F6F4A]/10 text-[#145235] dark:border-[#5CC492] dark:bg-[#5CC492]/15 dark:text-[#B8F0D4]';
              } else if (isSelected && !opt.isCorrect) {
                stateClasses =
                  'border-[#8B2635] bg-[#8B2635]/10 text-[#721E2A] dark:border-[#D98894] dark:bg-[#D98894]/15 dark:text-[#F4C2C9]';
              } else {
                stateClasses =
                  'border-[#1C1917]/8 bg-transparent text-[#78716C] opacity-65 dark:border-[#F3EFE8]/8 dark:text-[#78716C]';
              }
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={isAnswered}
                onClick={() => handleSelectOption(opt.id)}
                className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${stateClasses}`}
              >
                <span className="flex items-baseline gap-3">
                  <span className="font-mono-tabular text-xs opacity-65">{idx + 1}.</span>
                  <span>{opt.label}</span>
                </span>

                {isAnswered && opt.isCorrect && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold shrink-0">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Верно</span>
                  </span>
                )}
                {isAnswered && isSelected && !opt.isCorrect && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold shrink-0">
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Неверно</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Post-Answer Feedback & Next Action */}
        {isAnswered && (
          <div className="mt-6 border-t border-[#1C1917]/10 pt-5 dark:border-[#F3EFE8]/10">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p
                className={`text-sm font-semibold ${
                  chosenOption?.isCorrect
                    ? 'text-[#145235] dark:text-[#7BD8AA]'
                    : 'text-[#8B2635] dark:text-[#D98894]'
                }`}
              >
                {chosenOption?.isCorrect
                  ? 'Правильный ответ'
                  : `Правильный ответ: ${question.options.find((o) => o.isCorrect)?.label}`}
              </p>
              <span className="font-mono-tabular text-xs text-[#57534E] dark:text-[#A8A29E]">
                {question.event.dateDisplay}
              </span>
            </div>

            <p className="mt-2 text-sm leading-relaxed text-[#44403C] dark:text-[#D6D3CD]">
              {question.event.shortDescription}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => generateNext(mode, quizPool)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1E3A5F] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#162C49] whitespace-nowrap shrink-0 dark:bg-[#93B4DC] dark:text-[#141311] dark:hover:bg-[#A9C5E6]"
              >
                <span>Следующий вопрос</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onOpenEvent(question.event)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#1C1917]/15 px-4 py-2.5 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#1C1917]/5 whitespace-nowrap shrink-0 dark:border-[#F3EFE8]/15 dark:text-[#F3EFE8] dark:hover:bg-[#F3EFE8]/10"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>Читать подробнее</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Quiz Stats Sidebar */}
      <aside className="rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] p-6 lg:col-span-4 dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]">
        <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F3EFE8]">
          Ваши результаты
        </h2>

        <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5">
          <div>
            <dt className="text-xs text-[#57534E] dark:text-[#A8A29E]">Точность</dt>
            <dd className="font-mono-tabular mt-1 text-2xl font-medium text-[#1C1917] dark:text-[#F3EFE8]">
              {accuracy}%
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#57534E] dark:text-[#A8A29E]">Ответов дано</dt>
            <dd className="font-mono-tabular mt-1 text-2xl font-medium text-[#1C1917] dark:text-[#F3EFE8]">
              {stats.answered}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#57534E] dark:text-[#A8A29E]">Текущая серия</dt>
            <dd className="font-mono-tabular mt-1 text-2xl font-medium text-[#1E3A5F] dark:text-[#93B4DC]">
              {sessionStreak}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#57534E] dark:text-[#A8A29E]">Лучшая серия</dt>
            <dd className="font-mono-tabular mt-1 text-2xl font-medium text-[#8B2635] dark:text-[#D98894]">
              {stats.bestStreak}
            </dd>
          </div>
        </dl>

        <div className="mt-6 border-t border-[#1C1917]/10 pt-5 dark:border-[#F3EFE8]/10">
          <label className="flex cursor-pointer items-start justify-between gap-3">
            <span className="text-sm leading-snug text-[#1C1917] dark:text-[#F3EFE8]">
              Только выбранные эпохи
              <span className="block text-xs text-[#57534E] dark:text-[#A8A29E]">
                Сейчас в выборке: {activePool.length} событий
              </span>
            </span>
            <input
              type="checkbox"
              checked={useSelectedPeriodsOnly}
              onChange={handleScopeToggle}
              disabled={activePool.length < 4}
              className="mt-1 h-4 w-4 accent-[#1E3A5F] dark:accent-[#93B4DC]"
            />
          </label>
        </div>
      </aside>
    </div>
  );
};
