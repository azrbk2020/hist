/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Bell,
  Bookmark,
  BookOpen,
  Compass,
  HelpCircle,
  Settings,
  Shuffle,
  WifiOff,
  X,
} from 'lucide-react';
import { CurrentEventView } from './components/CurrentEventView';
import { EventDetailModal } from './components/EventDetailModal';
import { FavoritesView } from './components/FavoritesView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QuizView } from './components/QuizView';
import { SettingsView } from './components/SettingsView';
import { TimelineView } from './components/TimelineView';
import { useHistoryApp } from './hooks/useHistoryApp';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import { HistoricalEvent } from './types/history';

type TabId = 'today' | 'timeline' | 'favorites' | 'quiz' | 'settings';

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'today', label: 'Событие', icon: BookOpen },
  { id: 'timeline', label: 'Лента', icon: Compass },
  { id: 'favorites', label: 'Избранное', icon: Bookmark },
  { id: 'quiz', label: 'Викторина', icon: HelpCircle },
  { id: 'settings', label: 'Настройки', icon: Settings },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [modalEvent, setModalEvent] = useState<HistoricalEvent | null>(null);

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS } = usePWAInstall();
  const showHeaderInstall = !isInstalled && (isInstallable || isIOS);

  const {
    settings,
    progress,
    currentEvent,
    activePool,
    seenInActivePoolCount,
    secondsUntilNext,
    inScheduleNow,
    permission,
    inAppToast,
    dismissToast,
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
  } = useHistoryApp();

  const handleOpenModal = (event: HistoricalEvent) => {
    setModalEvent(event);
  };

  const handleMakeCurrent = (eventId: number) => {
    selectEvent(eventId, 'browse');
    setActiveTab('today');
  };

  return (
    <div className="min-h-screen bg-[#F6F4EF] text-[#1C1917] transition-colors duration-200 dark:bg-[#141311] dark:text-[#F3EFE8]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#1C1917]/10 bg-[#F6F4EF]/92 backdrop-blur-md dark:border-[#F3EFE8]/10 dark:bg-[#141311]/92">
        <div className="mx-auto flex h-13 max-w-6xl items-center justify-between gap-8 px-4 sm:h-16 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="font-display text-xl font-bold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 sm:text-2xl dark:text-[#F3EFE8]"
          >
            История России
          </button>

          {/* Zone 2: Clean Single-Line Text Navigation (Desktop) */}
          <nav
            className="hidden items-center gap-6 md:flex"
            aria-label="Основная навигация"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#1E3A5F] dark:text-[#93B4DC]'
                      : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F3EFE8]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-[#1E3A5F] dark:bg-[#93B4DC]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            {showHeaderInstall ? (
              <PWAInstallButton variant="header" />
            ) : (
              <button
                type="button"
                onClick={() => {
                  showNextRandomEvent();
                  setActiveTab('today');
                }}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[#1E3A5F] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#162C49] whitespace-nowrap shrink-0 dark:bg-[#93B4DC] dark:text-[#141311] dark:hover:bg-[#A9C5E6]"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Новое событие</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Offline Notice (shown only when offline) */}
      {!isOnline && (
        <div className="border-b border-[#8B2635]/20 bg-[#8B2635]/10 px-4 py-2 text-center text-xs font-medium text-[#8B2635] dark:border-[#D98894]/20 dark:bg-[#D98894]/15 dark:text-[#F4C2C9]">
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Автономный режим — вся база из 520 событий доступна без интернета</span>
          </span>
        </div>
      )}

      {/* In-App Scheduled Notification Banner */}
      {inAppToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 top-16 z-40 w-[calc(100vw-2rem)] max-w-md rounded-2xl border border-[#1E3A5F]/25 bg-[#FFFFFF] p-4 shadow-xl sm:top-20 dark:border-[#93B4DC]/30 dark:bg-[#1C1B18]"
        >
          <div className="flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveTab('today');
                dismissToast();
              }}
              className="flex min-w-0 flex-1 items-start gap-3 text-left"
            >
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1E3A5F]/10 text-[#1E3A5F] dark:bg-[#93B4DC]/15 dark:text-[#93B4DC]">
                <Bell className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="font-mono-tabular text-xs font-medium text-[#8B2635] dark:text-[#D98894]">
                  Новое событие · {inAppToast.year}
                </p>
                <p className="mt-0.5 line-clamp-2 font-display text-lg font-semibold leading-snug text-[#1C1917] dark:text-[#F3EFE8]">
                  {inAppToast.title}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={dismissToast}
              aria-label="Скрыть уведомление"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#57534E] hover:bg-[#1C1917]/5 hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:bg-[#F3EFE8]/10 dark:hover:text-[#F3EFE8]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Workspace */}
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 sm:pb-12 sm:pt-8 lg:px-8">
        {activeTab === 'today' && (
          <CurrentEventView
            event={currentEvent}
            isFavorite={progress.favorites.includes(currentEvent.id)}
            settings={settings}
            cycleNumber={progress.cycleNumber}
            seenInCycle={seenInActivePoolCount}
            poolSize={activePool.length}
            totalUniqueViewed={progress.totalViewedIds.length}
            secondsUntilNext={secondsUntilNext}
            inScheduleNow={inScheduleNow}
            onNextRandom={showNextRandomEvent}
            onToggleFavorite={toggleFavorite}
            onTriggerNotification={triggerTestNotification}
            onOpenEvent={handleOpenModal}
            onGoToSettings={() => setActiveTab('settings')}
          />
        )}

        {activeTab === 'timeline' && (
          <TimelineView
            favorites={progress.favorites}
            viewedIds={progress.totalViewedIds}
            onOpenEvent={handleOpenModal}
            onToggleFavorite={toggleFavorite}
          />
        )}

        {activeTab === 'favorites' && (
          <FavoritesView
            favorites={progress.favorites}
            history={progress.history}
            onOpenEvent={handleOpenModal}
            onToggleFavorite={toggleFavorite}
            onClearHistory={clearHistory}
            onGoToTimeline={() => setActiveTab('timeline')}
          />
        )}

        {activeTab === 'quiz' && (
          <QuizView
            activePool={activePool}
            stats={progress.quizStats}
            onAnswer={recordQuizAnswer}
            onOpenEvent={handleOpenModal}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            permission={permission}
            cycleNumber={progress.cycleNumber}
            seenInCycle={seenInActivePoolCount}
            poolSize={activePool.length}
            totalUniqueViewed={progress.totalViewedIds.length}
            onUpdateSettings={updateSettings}
            onRequestPermission={requestNotificationPermission}
            onTriggerTestNotification={triggerTestNotification}
            onResetCycle={resetCycle}
            onResetAllProgress={resetAllProgress}
          />
        )}
      </main>

      {/* Quiet Editorial Footer (Desktop) */}
      <footer className="hidden border-t border-[#1C1917]/8 py-6 text-center text-xs text-[#57534E] md:block dark:border-[#F3EFE8]/8 dark:text-[#A8A29E]">
        <p className="font-mono-tabular">
          История России: 30 минут · 520 исторических событий (862–2024) · автономная работа
        </p>
      </footer>

      {/* Mobile Thumb-Zone Bottom Tab Bar */}
      <nav
        className="pb-safe fixed bottom-0 left-0 right-0 z-30 border-t border-[#1C1917]/10 bg-[#F6F4EF]/95 backdrop-blur-md md:hidden dark:border-[#F3EFE8]/10 dark:bg-[#141311]/95"
        aria-label="Нижняя навигация"
      >
        <div className="grid h-15 grid-cols-5 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 px-1 transition-colors ${
                  isActive
                    ? 'text-[#1E3A5F] dark:text-[#93B4DC]'
                    : 'text-[#57534E] dark:text-[#A8A29E]'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Detailed Archival Event Monograph Modal */}
      <EventDetailModal
        event={modalEvent}
        isFavorite={modalEvent ? progress.favorites.includes(modalEvent.id) : false}
        onClose={() => setModalEvent(null)}
        onToggleFavorite={toggleFavorite}
        onMakeCurrent={activeTab !== 'today' ? handleMakeCurrent : undefined}
      />
    </div>
  );
}
