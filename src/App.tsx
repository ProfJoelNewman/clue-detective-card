import React, { useState } from 'react';
import { Lightbulb, MessageSquarePlus } from 'lucide-react';
import { useClueGame } from './store/useClueGame';
import { usePwaInstall } from './store/usePwaInstall';
import { SetupScreen } from './components/SetupScreen';
import { TopBar } from './components/TopBar';
import { EnvelopeBar } from './components/EnvelopeBar';
import { DetectiveGrid } from './components/DetectiveGrid';
import { SuggestionModal } from './components/SuggestionModal';
import { HistoryDrawer } from './components/HistoryDrawer';
import { PeekGuardOverlay } from './components/PeekGuardOverlay';
import { SettingsModal } from './components/SettingsModal';
import { ShareInstallModal } from './components/ShareInstallModal';
import { DeductionToastStack } from './components/DeductionToastStack';

export const App: React.FC = () => {
  const {
    state,
    deduction,
    peekGuard,
    setPeekGuard,
    toasts,
    dismissToast,
    beginGame,
    updateCell,
    recordSuggestion,
    removeConstraint,
    undo,
    redo,
    canUndo,
    canRedo,
    newGameKeepPlayers,
    fullReset,
    toggleQuickTapCycle,
    editSetupMidGame,
    resumeGame,
  } = useClueGame();

  const { canNativeInstall, isInstalled, promptInstall } = usePwaInstall();

  const [showSuggestionModal, setShowSuggestionModal] = useState(false);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showShareInstallModal, setShowShareInstallModal] = useState(false);

  const hasActiveGameProgress =
    state.present.turns.length > 0 || state.past.length > 0;

  if (state.phase === 'setup') {
    return (
      <>
        <SetupScreen
          initialConfig={state.config}
          hasActiveGame={hasActiveGameProgress}
          canNativeInstall={canNativeInstall}
          isInstalled={isInstalled}
          onOpenShareInstall={() => setShowShareInstallModal(true)}
          onStartGame={beginGame}
          onResumeGame={hasActiveGameProgress ? resumeGame : undefined}
        />
        {showShareInstallModal && (
          <ShareInstallModal
            canNativeInstall={canNativeInstall}
            isInstalled={isInstalled}
            onPromptInstall={promptInstall}
            onClose={() => setShowShareInstallModal(false)}
          />
        )}
      </>
    );
  }

  const unresolvedCluesCount = deduction.evaluatedConstraints.filter(
    (c) => c.status === 'unresolved',
  ).length;

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col noir-ambient-bg text-[#FCFBF7]">
      {/* 1. Compact Mansion Header */}
      <TopBar
        turnCount={state.present.turns.length}
        canUndo={canUndo}
        canRedo={canRedo}
        canNativeInstall={canNativeInstall}
        isInstalled={isInstalled}
        onUndo={undo}
        onRedo={redo}
        onOpenShareInstall={() => setShowShareInstallModal(true)}
        onActivatePeekGuard={() => setPeekGuard(true)}
        onOpenSettings={() => setShowSettingsModal(true)}
      />

      {/* 2. Sticky Top Confidential Envelope Summary */}
      <EnvelopeBar
        cards={state.config.cards}
        envelope={deduction.envelope}
        contradictions={deduction.contradictions}
        canUndo={canUndo}
        onUndo={undo}
      />

      {/* 3. Main Sticky 2D Detective Grid */}
      <DetectiveGrid
        cards={state.config.cards}
        players={state.config.players}
        grid={deduction.grid}
        envelope={deduction.envelope}
        quickTapCycle={state.quickTapCycle}
        onUpdateCell={updateCell}
      />

      {/* 4. Auto-Deduction Toast Banner */}
      <DeductionToastStack toasts={toasts} onDismiss={dismissToast} />

      {/* 5. Thumb-Zone Bottom Action Bar */}
      <nav
        aria-label="Primary Game Actions"
        className="shrink-0 bg-[#272F41]/95 backdrop-blur-md border-t border-[#44506B] px-3 pt-2 safe-pb"
      >
        <div className="max-w-4xl mx-auto flex items-center gap-2.5">
          {/* Clues & History Drawer Trigger */}
          <button
            type="button"
            onClick={() => setShowHistoryDrawer(true)}
            className="min-h-[50px] px-3.5 rounded-2xl bg-[#323B50] border border-[#4A5775] text-[#FCFBF7] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 hover:border-[#EAC14D]/65 active:scale-95 transition shrink-0"
          >
            <Lightbulb className="w-4 h-4 text-[#EAC14D]" />
            <span>Clues &amp; Log</span>
            {unresolvedCluesCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#EAC14D] text-[#171C26] font-mono-grid text-[10px] font-extrabold">
                {unresolvedCluesCount}
              </span>
            )}
          </button>

          {/* Primary Floating-Style Log Suggestion CTA */}
          <button
            type="button"
            onClick={() => setShowSuggestionModal(true)}
            className="flex-1 min-h-[50px] px-4 rounded-2xl bg-gradient-to-r from-[#D4A734] via-[#EAC14D] to-[#F5D36C] text-[#171C26] font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(234,193,77,0.34)] active:scale-[0.99] transition"
          >
            <MessageSquarePlus className="w-5 h-5" />
            Log Suggestion
          </button>
        </div>
      </nav>

      {/* Modals & Overlays */}
      {showSuggestionModal && (
        <SuggestionModal
          turnNumber={state.present.nextTurnNumber}
          cards={state.config.cards}
          players={state.config.players}
          grid={deduction.grid}
          lastSuggesterId={state.present.lastSuggesterId}
          onClose={() => setShowSuggestionModal(false)}
          onSubmit={recordSuggestion}
        />
      )}

      {showHistoryDrawer && (
        <HistoryDrawer
          cards={state.config.cards}
          players={state.config.players}
          grid={deduction.grid}
          evaluatedConstraints={deduction.evaluatedConstraints}
          turns={state.present.turns}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={undo}
          onRedo={redo}
          onDeleteConstraint={removeConstraint}
          onClose={() => setShowHistoryDrawer(false)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          quickTapCycle={state.quickTapCycle}
          onToggleQuickTapCycle={toggleQuickTapCycle}
          onOpenSetupEditor={editSetupMidGame}
          onOpenShareInstall={() => setShowShareInstallModal(true)}
          onNewGameKeepPlayers={newGameKeepPlayers}
          onFullReset={fullReset}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {showShareInstallModal && (
        <ShareInstallModal
          canNativeInstall={canNativeInstall}
          isInstalled={isInstalled}
          onPromptInstall={promptInstall}
          onClose={() => setShowShareInstallModal(false)}
        />
      )}

      {peekGuard && <PeekGuardOverlay onUnlock={() => setPeekGuard(false)} />}
    </div>
  );
};

export default App;
