export type CardCategory = 'suspect' | 'weapon' | 'room';

export type EditionType = 'classic' | 'modern' | 'custom';

export interface Card {
  id: string;
  category: CardCategory;
  name: string;
}

export interface TokenColorOption {
  id: string;
  label: string;
  hex: string;
}

export interface Player {
  id: string;
  name: string;
  initials: string;
  isMe: boolean;
  color: string;
  /** Optional number of cards dealt to this player at setup */
  cardCount?: number;
}

export type CellStatus = 'unknown' | 'no' | 'yes' | 'maybe';

export type BaseMarkSource = 'setup' | 'manual' | 'turn-pass' | 'turn-shown';

export type CellSource =
  | BaseMarkSource
  | 'auto-row'
  | 'auto-constraint'
  | 'auto-count'
  | 'auto-envelope';

export interface BaseCellMark {
  status: CellStatus;
  source: BaseMarkSource;
  reason?: string;
  turnNumber?: number;
}

/** Map of cardId -> playerId -> BaseCellMark */
export type BaseGridMarks = Record<string, Record<string, BaseCellMark>>;

export interface ResolvedCell {
  status: CellStatus;
  source: CellSource | 'default';
  isAuto: boolean;
  reason?: string;
  turnNumber?: number;
  /** Turn numbers of unresolved 3-card constraints involving this (player, card) */
  activeConstraintTurns: number[];
}

export type ResolvedGrid = Record<string, Record<string, ResolvedCell>>;

export interface ShowConstraint {
  id: string;
  turnNumber: number;
  suggesterId: string;
  showerId: string;
  cards: [string, string, string]; // [suspectId, weaponId, roomId]
  createdAt: number;
}

export interface EvaluatedConstraint extends ShowConstraint {
  status: 'unresolved' | 'satisfied' | 'deduced' | 'contradiction';
  remainingCardIds: string[];
  resolvedCardId?: string;
}

export interface DeductionEvent {
  id: string;
  kind: 'player-has-card' | 'player-no-card' | 'envelope-solved';
  cardId: string;
  playerId?: string;
  category?: CardCategory;
  title: string;
  explanation: string;
}

export interface CategoryEnvelopeSummary {
  category: CardCategory;
  totalCount: number;
  ownedCardIds: string[];
  candidateCardIds: string[];
  /** Non-null when narrowed down to 1 candidate OR all players are confirmed 'no' on a card */
  confirmedCardId: string | null;
  isReadyToAccuse: boolean;
}

export interface EnvelopeAnalysis {
  suspect: CategoryEnvelopeSummary;
  weapon: CategoryEnvelopeSummary;
  room: CategoryEnvelopeSummary;
  isCaseSolved: boolean;
}

export interface DeductionResult {
  grid: ResolvedGrid;
  evaluatedConstraints: EvaluatedConstraint[];
  envelope: EnvelopeAnalysis;
  deductions: DeductionEvent[];
  contradictions: string[];
}

export interface TurnLogEntry {
  id: string;
  turnNumber: number;
  type: 'suggestion' | 'manual';
  timestamp: number;
  suggesterId?: string;
  suspectId?: string;
  weaponId?: string;
  roomId?: string;
  passedPlayerIds?: string[];
  showerId?: string | null;
  shownCardId?: string | null;
  summary: string;
  deductionMessages: string[];
}

export interface GameSnapshot {
  marks: BaseGridMarks;
  constraints: ShowConstraint[];
  turns: TurnLogEntry[];
  nextTurnNumber: number;
  lastSuggesterId: string | null;
}

export interface GameConfig {
  edition: EditionType;
  cards: Card[];
  /** Players stored in clockwise seating / turn order */
  players: Player[];
  startingHandIds: string[];
  completeStartingHand: boolean;
}

export interface PersistedAppState {
  version: number;
  phase: 'setup' | 'playing';
  config: GameConfig;
  present: GameSnapshot;
  past: GameSnapshot[];
  future: GameSnapshot[];
  quickTapCycle: boolean;
}
