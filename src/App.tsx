import React, { useState } from 'react';
import { Lightbulb, MessageSquarePlus } from 'lucide-react';
import { useClueGame } from './store/useClueGame';
import { SetupScreen } from './components/SetupScreen';
import { TopBar } from './components/TopBar';
import { EnvelopeBar } from './components/EnvelopeBar';
import { DetectiveGrid } from './components/DetectiveGrid';
import { SuggestionModal } from './components/SuggestionModal';
import { HistoryDrawer } from './components/HistoryDrawer';
import { PeekGuardOverlay } from './components/PeekGuardOverlay';
import { SettingsModal } from './components/SettingsModal';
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

  const [showSuggestionModal, setShowSuggestionModal] = useState(false);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const hasActiveGameProgress =
    state.present.turns.length > 0 || state.past.length > 0;

  if (state.phase === 'setup') {
    return (
      <SetupScreen
        initialConfig={state.config}
        hasActiveGame={hasActiveGameProgress}
        onStartGame={beginGame}
        onResumeGame={hasActiveGameProgress ? resumeGame : undefined}
      />
    );
  }

  const unresolvedCluesCount = deduction.evaluatedConstraints.filter(
    (c) => c.status === 'unresolved',
  ).length;

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col noir-ambient-bg text-[#F3EFE6]">
      {/* 1. Compact Mansion Header */}
      <TopBar
        turnCount={state.present.turns.length}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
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
        className="shrink-0 bg-[#14171F]/95 backdrop-blur-md border-t border-[#D4AF37]/25 px-3 pt-2 safe-pb"
      >
        <div className="max-w-4xl mx-auto flex items-center gap-2.5">
          {/* Clues & History Drawer Trigger */}
          <button
            type="button"
            onClick={() => setShowHistoryDrawer(true)}
            className="min-h-[50px] px-3.5 rounded-2xl bg-[#1A1D24] border border-[#2B303E] text-[#F3EFE6] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 hover:border-[#D4AF37]/45 active:scale-95 transition shrink-0"
          >
            <Lightbulb className="w-4 h-4 text-[#D4AF37]" />
            <span>Clues &amp; Log</span>
            {unresolvedCluesCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#D4AF37] text-[#111318] font-mono-grid text-[10px] font-extrabold">
                {unresolvedCluesCount}
              </span>
            )}
          </button>

          {/* Primary Floating-Style Log Suggestion CTA */}
          <button
            type="button"
            onClick={() => setShowSuggestionModal(true)}
            className="flex-1 min-h-[50px] px-4 rounded-2xl bg-gradient-to-r from-[#C89E2B] via-[#D4AF37] to-[#E5C453] text-[#111318] font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(212,175,55,0.3)] active:scale-[0.99] transition"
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
          onNewGameKeepPlayers={newGameKeepPlayers}
          onFullReset={fullReset}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {peekGuard && <PeekGuardOverlay onUnlock={() => setPeekGuard(false)} />}
    </div>
  );
};

export default App;
