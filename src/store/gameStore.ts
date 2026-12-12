import type {
  BaseGridMarks,
  BaseMarkSource,
  CellStatus,
  DeductionEvent,
  DeductionResult,
  GameConfig,
  GameSnapshot,
  PersistedAppState,
  ShowConstraint,
  TurnLogEntry,
} from '../types/clue';
import { buildDeckForEdition, createDefaultPlayers } from '../data/decks';
import { createInitialSnapshot, evaluateDeductions } from '../engine/deduction';

export const STORAGE_KEY = 'clue-detective-card-state-v1';
const MAX_HISTORY = 100;

export interface LogSuggestionInput {
  suggesterId: string;
  suspectId: string;
  weaponId: string;
  roomId: string;
  passedPlayerIds: string[];
  showerId: string | null;
  /** Non-null if shown to Me (or card identity is known); null if shown privately to another player */
  shownCardId: string | null;
}

export function createDefaultAppState(): PersistedAppState {
  const config: GameConfig = {
    edition: 'classic',
    cards: buildDeckForEdition('classic'),
    players: createDefaultPlayers(),
    startingHandIds: [],
    completeStartingHand: true,
  };

  return {
    version: 1,
    phase: 'setup',
    config,
    present: createInitialSnapshot(config),
    past: [],
    future: [],
    quickTapCycle: false,
  };
}

export function cloneMarks(marks: BaseGridMarks): BaseGridMarks {
  const copy: BaseGridMarks = {};
  for (const [cardId, row] of Object.entries(marks)) {
    copy[cardId] = {};
    for (const [playerId, cell] of Object.entries(row)) {
      copy[cardId][playerId] = { ...cell };
    }
  }
  return copy;
}

export function cloneSnapshot(snap: GameSnapshot): GameSnapshot {
  return {
    marks: cloneMarks(snap.marks),
    constraints: snap.constraints.map((c) => ({ ...c, cards: [...c.cards] as [string, string, string] })),
    turns: snap.turns.map((t) => ({
      ...t,
      passedPlayerIds: t.passedPlayerIds ? [...t.passedPlayerIds] : undefined,
      deductionMessages: [...t.deductionMessages],
    })),
    nextTurnNumber: snap.nextTurnNumber,
    lastSuggesterId: snap.lastSuggesterId,
  };
}

function pushUndo(state: PersistedAppState, nextPresent: GameSnapshot): PersistedAppState {
  const past = [...state.past, cloneSnapshot(state.present)].slice(-MAX_HISTORY);
  return {
    ...state,
    present: nextPresent,
    past,
    future: [],
  };
}

/**
 * Computes newly triggered DeductionEvents comparing `before` and `after` results.
 */
export function diffNewDeductions(
  before: DeductionResult,
  after: DeductionResult,
): DeductionEvent[] {
  const beforeIds = new Set(before.deductions.map((d) => d.id));
  return after.deductions.filter((d) => !beforeIds.has(d.id));
}

export function startNewGame(
  prevState: PersistedAppState,
  config: GameConfig,
): PersistedAppState {
  const normalizedConfig: GameConfig = {
    ...config,
    cards: config.cards.map((c) => ({ ...c })),
    players: config.players.map((p) => ({ ...p })),
    startingHandIds: [...config.startingHandIds],
  };

  return {
    ...prevState,
    phase: 'playing',
    config: normalizedConfig,
    present: createInitialSnapshot(normalizedConfig),
    past: [],
    future: [],
  };
}

export function resetKeepPlayers(prevState: PersistedAppState): PersistedAppState {
  const keptConfig: GameConfig = {
    ...prevState.config,
    startingHandIds: [],
  };
  return {
    ...prevState,
    phase: 'setup',
    config: keptConfig,
    present: createInitialSnapshot(keptConfig),
    past: [],
    future: [],
  };
}

export function fullResetState(): PersistedAppState {
  return createDefaultAppState();
}

export function applyCellMark(
  state: PersistedAppState,
  cardId: string,
  playerId: string,
  status: CellStatus,
  source: BaseMarkSource = 'manual',
  reason?: string,
): { nextState: PersistedAppState; newDeductions: DeductionEvent[] } {
  const beforeResult = evaluateDeductions(
    state.config.cards,
    state.config.players,
    state.present.marks,
    state.present.constraints,
  );

  const nextSnap = cloneSnapshot(state.present);
  if (!nextSnap.marks[cardId]) {
    nextSnap.marks[cardId] = {};
  }

  if (status === 'unknown') {
    delete nextSnap.marks[cardId][playerId];
  } else {
    // If setting 'yes' for this player on a card, clear any conflicting manual 'yes' on other players for the same card
    if (status === 'yes') {
      for (const p of state.config.players) {
        if (p.id !== playerId && nextSnap.marks[cardId]?.[p.id]?.status === 'yes') {
          delete nextSnap.marks[cardId][p.id];
        }
      }
    }
    nextSnap.marks[cardId][playerId] = {
      status,
      source,
      reason: reason ?? 'Marked manually',
    };
  }

  const afterResult = evaluateDeductions(
    state.config.cards,
    state.config.players,
    nextSnap.marks,
    nextSnap.constraints,
  );
  const newDeductions = diffNewDeductions(beforeResult, afterResult);

  return {
    nextState: pushUndo(state, nextSnap),
    newDeductions,
  };
}

export function applyLogSuggestion(
  state: PersistedAppState,
  input: LogSuggestionInput,
): { nextState: PersistedAppState; newDeductions: DeductionEvent[] } {
  const beforeResult = evaluateDeductions(
    state.config.cards,
    state.config.players,
    state.present.marks,
    state.present.constraints,
  );

  const nextSnap = cloneSnapshot(state.present);
  const turnNum = nextSnap.nextTurnNumber;
  const suggestedCardIds: [string, string, string] = [
    input.suspectId,
    input.weaponId,
    input.roomId,
  ];

  const cardName = (id: string) =>
    state.config.cards.find((c) => c.id === id)?.name ?? id;
  const playerName = (id: string) =>
    state.config.players.find((p) => p.id === id)?.name ?? id;

  // 1. Mark all 3 suggested cards as 'no' for every player who passed
  for (const passerId of input.passedPlayerIds) {
    for (const cid of suggestedCardIds) {
      if (!nextSnap.marks[cid]) nextSnap.marks[cid] = {};
      const existing = nextSnap.marks[cid][passerId];
      // Do not overwrite an already confirmed 'yes', otherwise mark confirmed 'no'
      if (existing?.status !== 'yes') {
        nextSnap.marks[cid][passerId] = {
          status: 'no',
          source: 'turn-pass',
          turnNumber: turnNum,
          reason: `Passed on Turn #${turnNum}`,
        };
      }
    }
  }

  // 2. Record who showed a card (either exact shown card or 3-card constraint)
  if (input.showerId) {
    if (input.shownCardId) {
      if (!nextSnap.marks[input.shownCardId]) {
        nextSnap.marks[input.shownCardId] = {};
      }
      nextSnap.marks[input.shownCardId][input.showerId] = {
        status: 'yes',
        source: 'turn-shown',
        turnNumber: turnNum,
        reason: `Shown by ${playerName(input.showerId)} on Turn #${turnNum}`,
      };
    } else {
      const constraint: ShowConstraint = {
        id: `con-t${turnNum}-${Date.now()}`,
        turnNumber: turnNum,
        suggesterId: input.suggesterId,
        showerId: input.showerId,
        cards: suggestedCardIds,
        createdAt: Date.now(),
      };
      nextSnap.constraints.push(constraint);
    }
  }

  const afterResult = evaluateDeductions(
    state.config.cards,
    state.config.players,
    nextSnap.marks,
    nextSnap.constraints,
  );
  const newDeductions = diffNewDeductions(beforeResult, afterResult);

  // Build crisp human-readable summary
  const suggesterLabel = playerName(input.suggesterId);
  const trioLabel = `${cardName(input.suspectId)}, ${cardName(input.weaponId)}, ${cardName(input.roomId)}`;
  let outcomeLabel = 'No one could show';
  if (input.showerId) {
    const showerLabel = playerName(input.showerId);
    outcomeLabel = input.shownCardId
      ? `${showerLabel} showed ${cardName(input.shownCardId)}`
      : `${showerLabel} showed a card privately`;
  }

  const entry: TurnLogEntry = {
    id: `turn-${turnNum}-${Date.now()}`,
    turnNumber: turnNum,
    type: 'suggestion',
    timestamp: Date.now(),
    suggesterId: input.suggesterId,
    suspectId: input.suspectId,
    weaponId: input.weaponId,
    roomId: input.roomId,
    passedPlayerIds: [...input.passedPlayerIds],
    showerId: input.showerId,
    shownCardId: input.shownCardId,
    summary: `${suggesterLabel} suggested ${trioLabel} — ${outcomeLabel}.`,
    deductionMessages: newDeductions.map((d) => d.title),
  };

  nextSnap.turns = [entry, ...nextSnap.turns];
  nextSnap.nextTurnNumber = turnNum + 1;
  nextSnap.lastSuggesterId = input.suggesterId;

  return {
    nextState: pushUndo(state, nextSnap),
    newDeductions,
  };
}

export function applyDeleteConstraint(
  state: PersistedAppState,
  constraintId: string,
): PersistedAppState {
  const nextSnap = cloneSnapshot(state.present);
  nextSnap.constraints = nextSnap.constraints.filter((c) => c.id !== constraintId);
  return pushUndo(state, nextSnap);
}

export function applyUndo(state: PersistedAppState): PersistedAppState {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1];
  const nextPast = state.past.slice(0, -1);
  const nextFuture = [cloneSnapshot(state.present), ...state.future].slice(0, MAX_HISTORY);
  return {
    ...state,
    present: previous,
    past: nextPast,
    future: nextFuture,
  };
}

export function applyRedo(state: PersistedAppState): PersistedAppState {
  if (state.future.length === 0) return state;
  const next = state.future[0];
  const nextFuture = state.future.slice(1);
  const nextPast = [...state.past, cloneSnapshot(state.present)].slice(-MAX_HISTORY);
  return {
    ...state,
    present: next,
    past: nextPast,
    future: nextFuture,
  };
}

export function loadPersistedState(): PersistedAppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultAppState();
    const parsed = JSON.parse(raw) as PersistedAppState;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.config ||
      !Array.isArray(parsed.config.cards) ||
      !Array.isArray(parsed.config.players) ||
      !parsed.present
    ) {
      return createDefaultAppState();
    }
    return parsed;
  } catch {
    return createDefaultAppState();
  }
}

export function savePersistedState(state: PersistedAppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in private mode
  }
}
