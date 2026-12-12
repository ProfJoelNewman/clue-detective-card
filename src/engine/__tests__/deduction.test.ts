import { describe, expect, it } from 'vitest';
import { buildDeckForEdition, getClockwiseResponders, getGridOrderedPlayers } from '../../data/decks';
import { evaluateDeductions } from '../deduction';
import {
  applyCellMark,
  applyLogSuggestion,
  applyRedo,
  applyUndo,
  createDefaultAppState,
  resetKeepPlayers,
  startNewGame,
} from '../../store/gameStore';
import type { GameConfig, Player } from '../../types/clue';

function makeFourPlayerConfig(startingHandIds: string[] = ['s1', 'w1', 'r1']): GameConfig {
  const players: Player[] = [
    { id: 'me', name: 'Me', initials: 'ME', isMe: true, color: '#D4AF37' },
    { id: 'mom', name: 'Mom', initials: 'MO', isMe: false, color: '#DC2626' },
    { id: 'dad', name: 'Dad', initials: 'DA', isMe: false, color: '#2563EB' },
    { id: 'sis', name: 'Sis', initials: 'SI', isMe: false, color: '#059669' },
  ];

  return {
    edition: 'classic',
    cards: buildDeckForEdition('classic'),
    players,
    startingHandIds,
    completeStartingHand: true,
  };
}

describe('Clue Deck & Seating Helpers', () => {
  it('builds Classic (Mrs. White) and Modern (Dr. Orchid) 21-card decks accurately', () => {
    const classic = buildDeckForEdition('classic');
    const modern = buildDeckForEdition('modern');

    expect(classic).toHaveLength(21);
    expect(classic.filter((c) => c.category === 'suspect')).toHaveLength(6);
    expect(classic.filter((c) => c.category === 'weapon')).toHaveLength(6);
    expect(classic.filter((c) => c.category === 'room')).toHaveLength(9);
    expect(classic.find((c) => c.id === 's3')?.name).toBe('Mrs. White');
    expect(modern.find((c) => c.id === 's3')?.name).toBe('Dr. Orchid');
  });

  it('orders grid columns starting with Me followed by clockwise table order', () => {
    const players: Player[] = [
      { id: 'mom', name: 'Mom', initials: 'MO', isMe: false, color: '#DC2626' },
      { id: 'dad', name: 'Dad', initials: 'DA', isMe: false, color: '#2563EB' },
      { id: 'me', name: 'Me', initials: 'ME', isMe: true, color: '#D4AF37' },
      { id: 'sis', name: 'Sis', initials: 'SI', isMe: false, color: '#059669' },
    ];
    const gridOrder = getGridOrderedPlayers(players);
    expect(gridOrder.map((p) => p.id)).toEqual(['me', 'sis', 'mom', 'dad']);

    const respondersAfterDad = getClockwiseResponders(players, 'dad');
    expect(respondersAfterDad.map((p) => p.id)).toEqual(['me', 'sis', 'mom']);
  });
});

describe('Clue Smart Deduction Engine & Game Store', () => {
  it('marks starting hand as owned by Me and auto-eliminates other players in those rows', () => {
    const state = startNewGame(createDefaultAppState(), makeFourPlayerConfig(['s1', 'w2', 'r9']));
    const res = evaluateDeductions(
      state.config.cards,
      state.config.players,
      state.present.marks,
      state.present.constraints,
    );

    // Miss Scarlett (s1) owned by Me -> Mom, Dad, Sis auto-filled 'no'
    expect(res.grid['s1']['me'].status).toBe('yes');
    expect(res.grid['s1']['mom'].status).toBe('no');
    expect(res.grid['s1']['mom'].source).toBe('auto-row');
    expect(res.grid['s1']['dad'].status).toBe('no');
    expect(res.grid['s1']['sis'].status).toBe('no');

    // Non-starting cards marked 'no' for Me when completeStartingHand is true
    expect(res.grid['s2']['me'].status).toBe('no');
    expect(res.grid['s2']['mom'].status).toBe('unknown');

    // Envelope reflects 5 remaining suspects, 5 weapons, 8 rooms
    expect(res.envelope.suspect.candidateCardIds).toHaveLength(5);
    expect(res.envelope.suspect.candidateCardIds).not.toContain('s1');
    expect(res.envelope.weapon.candidateCardIds).toHaveLength(5);
    expect(res.envelope.room.candidateCardIds).toHaveLength(8);
  });

  it('resolves a 3-card show constraint automatically when 2 of the 3 cards become ❌', () => {
    let state = startNewGame(createDefaultAppState(), makeFourPlayerConfig(['s1', 'w1', 'r1']));

    // Turn 1: Mom suggests Colonel Mustard (s2) + Dagger (w2) + Ballroom (r2).
    // Dad passes (marks s2, w2, r2 as ❌ for Dad), Sis shows privately to Mom!
    const t1 = applyLogSuggestion(state, {
      suggesterId: 'mom',
      suspectId: 's2',
      weaponId: 'w2',
      roomId: 'r2',
      passedPlayerIds: ['dad'],
      showerId: 'sis',
      shownCardId: null,
    });
    state = t1.nextState;

    let res = evaluateDeductions(
      state.config.cards,
      state.config.players,
      state.present.marks,
      state.present.constraints,
    );
    expect(res.grid['s2']['dad'].status).toBe('no');
    expect(res.grid['w2']['dad'].status).toBe('no');
    expect(res.grid['r2']['dad'].status).toBe('no');
    expect(res.evaluatedConstraints[0].status).toBe('unresolved');
    expect(res.grid['s2']['sis'].activeConstraintTurns).toEqual([1]);

    // Turn 2: Me suggests Colonel Mustard (s2) + Rope (w5) + Study (r9).
    // Mom shows Me Colonel Mustard (s2) -> Mom has s2 -> auto-row marks Sis as ❌ on s2!
    const t2 = applyLogSuggestion(state, {
      suggesterId: 'me',
      suspectId: 's2',
      weaponId: 'w5',
      roomId: 'r9',
      passedPlayerIds: [],
      showerId: 'mom',
      shownCardId: 's2',
    });
    state = t2.nextState;

    // Turn 3: Dad suggests Mr. Green (s4) + Dagger (w2) + Hall (r8).
    // Sis passes! -> Sis does NOT have s4, w2, r8.
    // Now Sis is ❌ on s2 (owned by Mom) AND ❌ on w2 (just passed) -> Engine MUST deduce Sis has Ballroom (r2)!
    const t3 = applyLogSuggestion(state, {
      suggesterId: 'dad',
      suspectId: 's4',
      weaponId: 'w2',
      roomId: 'r8',
      passedPlayerIds: ['sis'],
      showerId: 'me',
      shownCardId: null,
    });
    state = t3.nextState;

    // Verify deduction toast event was emitted
    expect(
      t3.newDeductions.some(
        (d) => d.kind === 'player-has-card' && d.cardId === 'r2' && d.playerId === 'sis',
      ),
    ).toBe(true);

    res = evaluateDeductions(
      state.config.cards,
      state.config.players,
      state.present.marks,
      state.present.constraints,
    );
    expect(res.grid['r2']['sis'].status).toBe('yes');
    expect(res.grid['r2']['sis'].source).toBe('auto-constraint');
    // And auto-row cascaded ❌ on Ballroom (r2) to Mom as well!
    expect(res.grid['r2']['mom'].status).toBe('no');
    expect(res.evaluatedConstraints[0].status).toBe('deduced');
    expect(res.evaluatedConstraints[0].resolvedCardId).toBe('r2');
  });

  it('solves Confidential Envelope category both by eliminating N-1 cards and by all-players-pass', () => {
    let state = startNewGame(createDefaultAppState(), makeFourPlayerConfig(['s1']));

    // Case A: All 4 players have ❌ on Revolver (w4) -> w4 must be the Murder Weapon!
    // Me already has ❌ on w4 (not in starting hand). Mark Mom, Dad, Sis as ❌ on w4:
    state = applyCellMark(state, 'w4', 'mom', 'no').nextState;
    state = applyCellMark(state, 'w4', 'dad', 'no').nextState;
    const finalMark = applyCellMark(state, 'w4', 'sis', 'no');
    state = finalMark.nextState;

    let res = evaluateDeductions(
      state.config.cards,
      state.config.players,
      state.present.marks,
      state.present.constraints,
    );
    expect(res.envelope.weapon.isReadyToAccuse).toBe(true);
    expect(res.envelope.weapon.confirmedCardId).toBe('w4');
    expect(
      finalMark.newDeductions.some(
        (d) => d.kind === 'envelope-solved' && d.cardId === 'w4',
      ),
    ).toBe(true);

    // Reverse Envelope Closure: Since Revolver (w4) IS in the Envelope, Rope (w5) CANNOT be in the Envelope.
    // If Mom and Dad also pass on Rope (w5) (and Me already doesn't have w5), then Sis MUST hold Rope (w5)!
    state = applyCellMark(state, 'w5', 'mom', 'no').nextState;
    const reverseStep = applyCellMark(state, 'w5', 'dad', 'no');
    state = reverseStep.nextState;

    res = evaluateDeductions(
      state.config.cards,
      state.config.players,
      state.present.marks,
      state.present.constraints,
    );
    expect(res.grid['w5']['sis'].status).toBe('yes');
    expect(res.grid['w5']['sis'].source).toBe('auto-envelope');

    // Case B: 5 of 6 Suspects owned -> 6th Suspect (Professor Plum, s6) automatically Ready to Accuse
    state = applyCellMark(state, 's2', 'mom', 'yes').nextState;
    state = applyCellMark(state, 's3', 'dad', 'yes').nextState;
    state = applyCellMark(state, 's4', 'sis', 'yes').nextState;
    state = applyCellMark(state, 's5', 'mom', 'yes').nextState;

    res = evaluateDeductions(
      state.config.cards,
      state.config.players,
      state.present.marks,
      state.present.constraints,
    );
    expect(res.envelope.suspect.isReadyToAccuse).toBe(true);
    expect(res.envelope.suspect.confirmedCardId).toBe('s6');
    expect(res.grid['s6']['mom'].status).toBe('no');
    expect(res.grid['s6']['dad'].status).toBe('no');
    expect(res.grid['s6']['sis'].status).toBe('no');
  });

  it('uses optional dealt hand cardCount to auto-eliminate remaining cards and cascade constraints', () => {
    const cfg = makeFourPlayerConfig(['s1']);
    // Set Mom's dealt hand count to 2 cards
    cfg.players = cfg.players.map((p) => (p.id === 'mom' ? { ...p, cardCount: 2 } : p));

    let state = startNewGame(createDefaultAppState(), cfg);

    // Dad showed one of [s2, w2, r2] on Turn 1; Dad already passed on r2 earlier
    state = applyCellMark(state, 'r2', 'dad', 'no').nextState;
    state = applyLogSuggestion(state, {
      suggesterId: 'sis',
      suspectId: 's2',
      weaponId: 'w2',
      roomId: 'r2',
      passedPlayerIds: [],
      showerId: 'dad',
      shownCardId: null,
    }).nextState;

    // Now we discover Mom's 2 cards are s2 and w3!
    state = applyCellMark(state, 's2', 'mom', 'yes').nextState;
    state = applyCellMark(state, 'w3', 'mom', 'yes').nextState;

    const res = evaluateDeductions(
      state.config.cards,
      state.config.players,
      state.present.marks,
      state.present.constraints,
    );

    // Mom's hand of 2 is full -> all other 19 cards for Mom auto-marked 'no'
    expect(res.grid['r9']['mom'].status).toBe('no');
    expect(res.grid['r9']['mom'].source).toBe('auto-count');

    // AND because Mom holds s2, Dad doesn't have s2, and Dad already didn't have r2 -> Dad MUST hold w2!
    expect(res.grid['w2']['dad'].status).toBe('yes');
    expect(res.grid['w2']['dad'].source).toBe('auto-constraint');
  });

  it('supports multi-step Undo and Redo cleanly across cascading deductions and resets', () => {
    let state = startNewGame(createDefaultAppState(), makeFourPlayerConfig(['s1', 'w1', 'r1']));

    state = applyLogSuggestion(state, {
      suggesterId: 'mom',
      suspectId: 's2',
      weaponId: 'w2',
      roomId: 'r2',
      passedPlayerIds: ['dad'],
      showerId: 'sis',
      shownCardId: null,
    }).nextState;

    state = applyCellMark(state, 's2', 'sis', 'no').nextState;
    state = applyCellMark(state, 'w2', 'sis', 'no').nextState;

    // Verify Sis was deduced as holding r2
    let res = evaluateDeductions(
      state.config.cards,
      state.config.players,
      state.present.marks,
      state.present.constraints,
    );
    expect(res.grid['r2']['sis'].status).toBe('yes');

    // Undo the last mark (w2 -> no on Sis): cascade must immediately unwind!
    state = applyUndo(state);
    res = evaluateDeductions(
      state.config.cards,
      state.config.players,
      state.present.marks,
      state.present.constraints,
    );
    expect(res.grid['w2']['sis'].status).toBe('unknown');
    expect(res.grid['r2']['sis'].status).toBe('unknown');

    // Redo restores the deduction immediately!
    state = applyRedo(state);
    res = evaluateDeductions(
      state.config.cards,
      state.config.players,
      state.present.marks,
      state.present.constraints,
    );
    expect(res.grid['r2']['sis'].status).toBe('yes');

    // Reset (Keep Players) preserves player roster & clears turn log/starting hand
    const kept = resetKeepPlayers(state);
    expect(kept.phase).toBe('setup');
    expect(kept.config.players.map((p) => p.name)).toEqual(['Me', 'Mom', 'Dad', 'Sis']);
    expect(kept.present.turns).toHaveLength(0);
  });
});
