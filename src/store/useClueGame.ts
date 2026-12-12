import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  CellStatus,
  DeductionEvent,
  GameConfig,
  PersistedAppState,
} from '../types/clue';
import { evaluateDeductions } from '../engine/deduction';
import {
  applyCellMark,
  applyDeleteConstraint,
  applyLogSuggestion,
  applyRedo,
  applyUndo,
  fullResetState,
  loadPersistedState,
  type LogSuggestionInput,
  resetKeepPlayers,
  savePersistedState,
  startNewGame,
} from './gameStore';

export interface ToastNotice {
  id: string;
  title: string;
  explanation: string;
  kind: DeductionEvent['kind'];
}

export function useClueGame() {
  const [state, setState] = useState<PersistedAppState>(() => loadPersistedState());
  const [peekGuard, setPeekGuard] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  const deduction = useMemo(
    () =>
      evaluateDeductions(
        state.config.cards,
        state.config.players,
        state.present.marks,
        state.present.constraints,
      ),
    [
      state.config.cards,
      state.config.players,
      state.present.marks,
      state.present.constraints,
    ],
  );

  const enqueueDeductionToasts = useCallback((events: DeductionEvent[]) => {
    if (events.length === 0) return;
    const batch: ToastNotice[] = events.map((ev) => ({
      id: `${ev.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: ev.title,
      explanation: ev.explanation,
      kind: ev.kind,
    }));
    setToasts((prev) => [...batch, ...prev].slice(0, 4));
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Auto-dismiss toasts after 5.5s
  useEffect(() => {
    if (toasts.length === 0) return;
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.slice(0, -1));
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [toasts]);

  const beginGame = useCallback((config: GameConfig) => {
    setToasts([]);
    setState((prev) => startNewGame(prev, config));
  }, []);

  const updateCell = useCallback(
    (cardId: string, playerId: string, status: CellStatus) => {
      setState((prev) => {
        const { nextState, newDeductions } = applyCellMark(
          prev,
          cardId,
          playerId,
          status,
        );
        if (newDeductions.length > 0) {
          setTimeout(() => enqueueDeductionToasts(newDeductions), 0);
        }
        return nextState;
      });
    },
    [enqueueDeductionToasts],
  );

  const recordSuggestion = useCallback(
    (input: LogSuggestionInput) => {
      setState((prev) => {
        const { nextState, newDeductions } = applyLogSuggestion(prev, input);
        if (newDeductions.length > 0) {
          setTimeout(() => enqueueDeductionToasts(newDeductions), 0);
        }
        return nextState;
      });
    },
    [enqueueDeductionToasts],
  );

  const removeConstraint = useCallback((constraintId: string) => {
    setState((prev) => applyDeleteConstraint(prev, constraintId));
  }, []);

  const undo = useCallback(() => {
    setToasts([]);
    setState((prev) => applyUndo(prev));
  }, []);

  const redo = useCallback(() => {
    setToasts([]);
    setState((prev) => applyRedo(prev));
  }, []);

  const newGameKeepPlayers = useCallback(() => {
    setToasts([]);
    setPeekGuard(false);
    setState((prev) => resetKeepPlayers(prev));
  }, []);

  const fullReset = useCallback(() => {
    setToasts([]);
    setPeekGuard(false);
    setState(fullResetState());
  }, []);

  const toggleQuickTapCycle = useCallback(() => {
    setState((prev) => ({
      ...prev,
      quickTapCycle: !prev.quickTapCycle,
    }));
  }, []);

  const editSetupMidGame = useCallback(() => {
    setState((prev) => ({
      ...prev,
      phase: 'setup',
    }));
  }, []);

  const resumeGame = useCallback(() => {
    setState((prev) => ({
      ...prev,
      phase: 'playing',
    }));
  }, []);

  return {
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
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    newGameKeepPlayers,
    fullReset,
    toggleQuickTapCycle,
    editSetupMidGame,
    resumeGame,
  };
}
