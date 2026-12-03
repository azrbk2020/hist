import React, { useState } from 'react';
import { Bell, Moon, RotateCcw, Sun, Volume2, VolumeX } from 'lucide-react';
import { ALL_EVENTS, EVENTS_BY_PERIOD } from '../data/events';
import { ALL_PERIOD_IDS, HISTORICAL_PERIODS } from '../data/periods';
import { NotificationPermissionState } from '../hooks/useHistoryApp';
import { AppSettings, NotificationInterval, PeriodId } from '../types/history';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  permission: NotificationPermissionState;
  cycleNumber: number;
  seenInCycle: number;
  poolSize: number;
  totalUniqueViewed: number;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onRequestPermission: () => Promise<NotificationPermissionState>;
  onTriggerTestNotification: () => void;
  onResetCycle: () => void;
  onResetAllProgress: () => void;
}

const INTERVALS: Array<{ value: NotificationInterval; label: string }> = [
  { value: 15, label: '15 мин' },
  { value: 30, label: '30 мин' },
  { value: 60, label: '1 час' },
  { value: 120, label: '2 часа' },
];

const PERMISSION_LABELS: Record<NotificationPermissionState, string> = {
  granted: 'Разрешены в браузере',
  denied: 'Заблокированы в настройках браузера',
  default: 'Ожидают вашего разрешения',
  unsupported: 'В этом браузере используются встроенные уведомления приложения',
};

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  permission,
  cycleNumber,
  seenInCycle,
  poolSize,
  totalUniqueViewed,
  onUpdateSettings,
  onRequestPermission,
  onTriggerTestNotification,
  onResetCycle,
  onResetAllProgress,
}) => {
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  const togglePeriod = (id: PeriodId) => {
    const exists = settings.selectedPeriods.includes(id);
    if (exists && settings.selectedPeriods.length <= 1) {
      return; // Always keep at least one period active
    }
    const next = exists
      ? settings.selectedPeriods.filter((p) => p !== id)
      : [...settings.selectedPeriods, id];
    onUpdateSettings({ selectedPeriods: next });
  };

  const applyPeriodPreset = (ids: PeriodId[]) => {
    onUpdateSettings({ selectedPeriods: ids });
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      {/* Left Primary Settings Column */}
      <div className="space-y-6 lg:col-span-7">
        {/* Notifications & Schedule */}
        <section className="rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] p-6 dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]">
          <h1 className="font-display text-3xl font-bold text-[#1C1917] dark:text-[#F3EFE8]">
            Уведомления и расписание
          </h1>

          {/* Master Toggle */}
          <div className="mt-5 flex items-center justify-between gap-4 border-b border-[#1C1917]/10 pb-5 dark:border-[#F3EFE8]/10">
            <div>
              <p className="text-sm font-medium text-[#1C1917] dark:text-[#F3EFE8]">
                Периодическая подача событий
              </p>
              <p className="mt-0.5 text-xs text-[#57534E] dark:text-[#A8A29E]">
                Автоматически присылать новое событие из выбранных эпох без повторов
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.notificationsEnabled}
              onClick={() =>
                onUpdateSettings({ notificationsEnabled: !settings.notificationsEnabled })
              }
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                settings.notificationsEnabled
                  ? 'bg-[#1E3A5F] dark:bg-[#93B4DC]'
                  : 'bg-[#1C1917]/20 dark:bg-[#F3EFE8]/20'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform dark:bg-[#141311] ${
                  settings.notificationsEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Interval Selector */}
          <div className="mt-5">
            <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
              Интервал показа
            </p>
            <div className="mt-2 grid grid-cols-4 gap-1.5 rounded-xl bg-[#F6F4EF] p-1 dark:bg-[#141311]">
              {INTERVALS.map((item) => {
                const active = settings.intervalMinutes === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => onUpdateSettings({ intervalMinutes: item.value })}
                    className={`font-mono-tabular min-h-[40px] rounded-lg px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#FFFFFF] text-[#1C1917] shadow-xs dark:bg-[#24221E] dark:text-[#F3EFE8]'
                        : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F3EFE8]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Hours */}
          <div className="mt-5 grid grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
                Начало дня
              </span>
              <input
                type="time"
                value={settings.startTime}
                onChange={(e) => onUpdateSettings({ startTime: e.target.value })}
                className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-xl border border-[#1C1917]/15 bg-[#F6F4EF] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#1E3A5F] focus:outline-none dark:border-[#F3EFE8]/15 dark:bg-[#141311] dark:text-[#F3EFE8] dark:focus:border-[#93B4DC]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
                Конец дня (тихие часы после)
              </span>
              <input
                type="time"
                value={settings.endTime}
                onChange={(e) => onUpdateSettings({ endTime: e.target.value })}
                className="font-mono-tabular mt-1.5 min-h-[44px] w-full rounded-xl border border-[#1C1917]/15 bg-[#F6F4EF] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#1E3A5F] focus:outline-none dark:border-[#F3EFE8]/15 dark:bg-[#141311] dark:text-[#F3EFE8] dark:focus:border-[#93B4DC]"
              />
            </label>
          </div>

          {/* Sound Toggle */}
          <div className="mt-5 flex items-center justify-between gap-4 border-t border-[#1C1917]/10 pt-5 dark:border-[#F3EFE8]/10">
            <div className="flex items-center gap-2.5">
              {settings.soundEnabled ? (
                <Volume2 className="h-4 w-4 text-[#1E3A5F] dark:text-[#93B4DC]" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4 text-[#57534E] dark:text-[#A8A29E]" aria-hidden="true" />
              )}
              <span className="text-sm font-medium text-[#1C1917] dark:text-[#F3EFE8]">
                Мягкий звуковой сигнал
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.soundEnabled}
              onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                settings.soundEnabled
                  ? 'bg-[#1E3A5F] dark:bg-[#93B4DC]'
                  : 'bg-[#1C1917]/20 dark:bg-[#F3EFE8]/20'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform dark:bg-[#141311] ${
                  settings.soundEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Browser Notification Permission & Test Trigger */}
          <div className="mt-5 border-t border-[#1C1917]/10 pt-5 dark:border-[#F3EFE8]/10">
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
              Системные уведомления: <strong className="font-medium text-[#1C1917] dark:text-[#F3EFE8]">{PERMISSION_LABELS[permission]}</strong>
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {permission === 'default' && (
                <button
                  type="button"
                  onClick={() => void onRequestPermission()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1E3A5F] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#162C49] whitespace-nowrap shrink-0 dark:bg-[#93B4DC] dark:text-[#141311] dark:hover:bg-[#A9C5E6]"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  <span>Разрешить системные уведомления</span>
                </button>
              )}

              <button
                type="button"
                onClick={onTriggerTestNotification}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#1C1917]/15 px-4 py-2 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#1C1917]/5 whitespace-nowrap shrink-0 dark:border-[#F3EFE8]/15 dark:text-[#F3EFE8] dark:hover:bg-[#F3EFE8]/10"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                <span>Проверить уведомление</span>
              </button>
            </div>
          </div>
        </section>

        {/* Period Selection */}
        <section className="rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] p-6 dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F3EFE8]">
              Исторические периоды
            </h2>
            <span className="font-mono-tabular text-xs text-[#57534E] dark:text-[#A8A29E]">
              Выбрано {settings.selectedPeriods.length} из {HISTORICAL_PERIODS.length} · {poolSize} событий
            </span>
          </div>

          {/* Quick Era Presets */}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => applyPeriodPreset([...ALL_PERIOD_IDS])}
              className="min-h-[38px] rounded-lg border border-[#1C1917]/15 px-3 py-1.5 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#1C1917]/5 whitespace-nowrap dark:border-[#F3EFE8]/15 dark:text-[#F3EFE8] dark:hover:bg-[#F3EFE8]/10"
            >
              Все эпохи
            </button>
            <button
              type="button"
              onClick={() =>
                applyPeriodPreset([
                  'ancient_rus',
                  'fragmentation_mongols',
                  'muscovy_unification',
                  'ivan_terrible',
                  'time_of_troubles',
                  'romanovs_17c',
                ])
              }
              className="min-h-[38px] rounded-lg border border-[#1C1917]/15 px-3 py-1.5 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#1C1917]/5 whitespace-nowrap dark:border-[#F3EFE8]/15 dark:text-[#F3EFE8] dark:hover:bg-[#F3EFE8]/10"
            >
              IX–XVII века
            </button>
            <button
              type="button"
              onClick={() =>
                applyPeriodPreset([
                  'peter_the_great',
                  'palace_coups',
                  'catherine_the_great',
                  'nineteenth_century',
                  'alexander_ii_reforms',
                  'alexander_iii',
                  'nicholas_ii_1905',
                ])
              }
              className="min-h-[38px] rounded-lg border border-[#1C1917]/15 px-3 py-1.5 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#1C1917]/5 whitespace-nowrap dark:border-[#F3EFE8]/15 dark:text-[#F3EFE8] dark:hover:bg-[#F3EFE8]/10"
            >
              Российская империя
            </button>
            <button
              type="button"
              onClick={() =>
                applyPeriodPreset([
                  'revolutions_1917',
                  'civil_war',
                  'ussr_interwar',
                  'great_patriotic_war',
                  'postwar_ussr',
                  'perestroika_collapse',
                  'modern_russia',
                ])
              }
              className="min-h-[38px] rounded-lg border border-[#1C1917]/15 px-3 py-1.5 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#1C1917]/5 whitespace-nowrap dark:border-[#F3EFE8]/15 dark:text-[#F3EFE8] dark:hover:bg-[#F3EFE8]/10"
            >
              XX–XXI века
            </button>
          </div>

          <ul className="mt-4 divide-y divide-[#1C1917]/8 dark:divide-[#F3EFE8]/8">
            {HISTORICAL_PERIODS.map((p) => {
              const checked = settings.selectedPeriods.includes(p.id);
              const count = EVENTS_BY_PERIOD[p.id]?.length ?? 0;
              const isOnlySelected = checked && settings.selectedPeriods.length === 1;

              return (
                <li key={p.id}>
                  <label className="flex min-h-[48px] cursor-pointer items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1C1917] dark:text-[#F3EFE8]">
                        {p.name}
                      </p>
                      <p className="font-mono-tabular text-xs text-[#57534E] dark:text-[#A8A29E]">
                        {p.yearsLabel} · {count} событий
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={isOnlySelected}
                      onChange={() => togglePeriod(p.id)}
                      className="h-4 w-4 shrink-0 accent-[#1E3A5F] disabled:opacity-50 dark:accent-[#93B4DC]"
                    />
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Right Secondary Settings Column */}
      <div className="space-y-6 lg:col-span-5">
        {/* Theme */}
        <section className="rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] p-6 dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]">
          <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F3EFE8]">
            Оформление
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-[#F6F4EF] p-1 dark:bg-[#141311]">
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'light' })}
              className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                settings.theme === 'light'
                  ? 'bg-[#FFFFFF] text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F3EFE8]'
              }`}
            >
              <Sun className="h-4 w-4" aria-hidden="true" />
              <span>Светлая</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                settings.theme === 'dark'
                  ? 'bg-[#24221E] text-[#F3EFE8] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F3EFE8]'
              }`}
            >
              <Moon className="h-4 w-4" aria-hidden="true" />
              <span>Тёмная</span>
            </button>
          </div>
        </section>

        {/* PWA & Offline */}
        <section className="rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] p-6 dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]">
          <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F3EFE8]">
            Автономное приложение
          </h2>
          <p className="font-mono-tabular mt-1.5 text-xs text-[#57534E] dark:text-[#A8A29E]">
            Встроенная база: {ALL_EVENTS.length} событий · 20 эпох (862–2024)
          </p>
          <div className="mt-4">
            <PWAInstallButton variant="settings" />
          </div>
        </section>

        {/* Progress & Reset */}
        <section className="rounded-2xl border border-[#1C1917]/10 bg-[#FFFFFF] p-6 dark:border-[#F3EFE8]/10 dark:bg-[#1C1B18]">
          <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F3EFE8]">
            Прогресс изучения
          </h2>

          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-[#57534E] dark:text-[#A8A29E]">Текущий цикл</dt>
              <dd className="font-mono-tabular font-medium text-[#1C1917] dark:text-[#F3EFE8]">
                № {cycleNumber} ({seenInCycle} / {poolSize})
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#57534E] dark:text-[#A8A29E]">Изучено всего</dt>
              <dd className="font-mono-tabular font-medium text-[#1C1917] dark:text-[#F3EFE8]">
                {totalUniqueViewed} / {ALL_EVENTS.length}
              </dd>
            </div>
          </dl>

          <div className="mt-5 space-y-2.5 border-t border-[#1C1917]/10 pt-5 dark:border-[#F3EFE8]/10">
            <button
              type="button"
              onClick={onResetCycle}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#1C1917]/15 px-4 py-2 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#1C1917]/5 dark:border-[#F3EFE8]/15 dark:text-[#F3EFE8] dark:hover:bg-[#F3EFE8]/10"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Начать новый цикл показов</span>
            </button>

            {confirmResetAll ? (
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onResetAllProgress();
                    setConfirmResetAll(false);
                  }}
                  className="min-h-[44px] flex-1 rounded-xl bg-[#8B2635] px-4 py-2 text-sm font-medium text-white hover:bg-[#721E2A]"
                >
                  Да, сбросить всё
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetAll(false)}
                  className="min-h-[44px] rounded-xl border border-[#1C1917]/15 px-4 py-2 text-sm text-[#57534E] dark:border-[#F3EFE8]/15 dark:text-[#A8A29E]"
                >
                  Отмена
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmResetAll(true)}
                className="min-h-[44px] w-full rounded-xl px-4 py-2 text-xs font-medium text-[#8B2635] transition-colors hover:bg-[#8B2635]/10 dark:text-[#D98894] dark:hover:bg-[#D98894]/15"
              >
                Сбросить весь прогресс, избранное и статистику
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
