import type {
  BaseGridMarks,
  Card,
  CardCategory,
  CategoryEnvelopeSummary,
  CellSource,
  DeductionEvent,
  DeductionResult,
  EnvelopeAnalysis,
  EvaluatedConstraint,
  GameConfig,
  GameSnapshot,
  Player,
  ResolvedGrid,
  ShowConstraint,
} from '../types/clue';

const CATEGORIES: CardCategory[] = ['suspect', 'weapon', 'room'];

const CATEGORY_LABELS: Record<CardCategory, string> = {
  suspect: 'Suspect',
  weapon: 'Weapon',
  room: 'Room',
};

/**
 * Creates the initial BaseGridMarks from the setup configuration (starting hand).
 */
export function createInitialMarksFromConfig(config: GameConfig): BaseGridMarks {
  const marks: BaseGridMarks = {};
  const mePlayer = config.players.find((p) => p.isMe);
  if (!mePlayer) return marks;

  const startingSet = new Set(config.startingHandIds);
  if (startingSet.size === 0) {
    return marks;
  }

  for (const card of config.cards) {
    marks[card.id] = {};
    if (startingSet.has(card.id)) {
      marks[card.id][mePlayer.id] = {
        status: 'yes',
        source: 'setup',
        reason: 'In your starting hand',
      };
    } else if (config.completeStartingHand) {
      marks[card.id][mePlayer.id] = {
        status: 'no',
        source: 'setup',
        reason: 'Not in your starting hand',
      };
    }
  }

  return marks;
}

export function createInitialSnapshot(config: GameConfig): GameSnapshot {
  return {
    marks: createInitialMarksFromConfig(config),
    constraints: [],
    turns: [],
    nextTurnNumber: 1,
    lastSuggesterId: null,
  };
}

/**
 * Pure, deterministic fixed-point Clue deduction engine.
 * Evaluates base marks, 3-card show constraints, card uniqueness, envelope rules,
 * and optional player dealt-hand sizes until convergence.
 */
export function evaluateDeductions(
  cards: Card[],
  players: Player[],
  marks: BaseGridMarks,
  constraints: ShowConstraint[],
): DeductionResult {
  const cardById = new Map<string, Card>(cards.map((c) => [c.id, c]));
  const playerById = new Map<string, Player>(players.map((p) => [p.id, p]));

  const grid: ResolvedGrid = {};
  for (const card of cards) {
    grid[card.id] = {};
    const cardMarks = marks[card.id] ?? {};
    for (const player of players) {
      const base = cardMarks[player.id];
      if (base && base.status !== 'unknown') {
        grid[card.id][player.id] = {
          status: base.status,
          source: base.source,
          isAuto: false,
          reason: base.reason,
          turnNumber: base.turnNumber,
          activeConstraintTurns: [],
        };
      } else {
        grid[card.id][player.id] = {
          status: 'unknown',
          source: 'default',
          isAuto: false,
          activeConstraintTurns: [],
        };
      }
    }
  }

  const deductions: DeductionEvent[] = [];
  const emittedEventIds = new Set<string>();
  const contradictionSet = new Set<string>();

  const confirmedEnvelopeByCategory: Record<CardCategory, string | null> = {
    suspect: null,
    weapon: null,
    room: null,
  };

  const addContradiction = (msg: string) => {
    contradictionSet.add(msg);
  };

  const setAutoMark = (
    cardId: string,
    playerId: string,
    status: 'yes' | 'no',
    source: CellSource,
    reason: string,
    emitDeductionEvent: boolean,
  ): boolean => {
    const cell = grid[cardId]?.[playerId];
    if (!cell) return false;
    if (cell.status === 'yes' || cell.status === 'no') {
      return false;
    }
    cell.status = status;
    cell.source = source;
    cell.isAuto = true;
    cell.reason = reason;

    if (emitDeductionEvent) {
      const card = cardById.get(cardId);
      const player = playerById.get(playerId);
      const eventId = `${status}:${cardId}:${playerId}`;
      if (card && player && !emittedEventIds.has(eventId)) {
        emittedEventIds.add(eventId);
        deductions.push({
          id: eventId,
          kind: status === 'yes' ? 'player-has-card' : 'player-no-card',
          cardId,
          playerId,
          title:
            status === 'yes'
              ? `Deduced: ${player.name} has ${card.name}`
              : `Deduced: ${player.name} does not have ${card.name}`,
          explanation: reason,
        });
      }
    }
    return true;
  };

  let changed = true;
  let guard = 0;

  while (changed && guard < 120) {
    changed = false;
    guard++;

    // 1. Row Uniqueness: if a player holds a card, no other player holds it.
    for (const card of cards) {
      const yesPlayers = players.filter((p) => grid[card.id][p.id].status === 'yes');
      if (yesPlayers.length > 1) {
        const names = yesPlayers.map((p) => p.name).join(' & ');
        addContradiction(`${card.name} is marked as owned by multiple players (${names}).`);
      } else if (yesPlayers.length === 1) {
        const owner = yesPlayers[0];
        for (const other of players) {
          if (other.id === owner.id) continue;
          if (
            setAutoMark(
              card.id,
              other.id,
              'no',
              'auto-row',
              `Owned by ${owner.name}`,
              false,
            )
          ) {
            changed = true;
          }
        }
      }
    }

    // 2. 3-Card Show Constraints: if 2 of 3 cards are 'no' for shower, the 3rd must be 'yes'.
    for (const con of constraints) {
      const shower = playerById.get(con.showerId);
      if (!shower) continue;

      const validCards = con.cards.filter((cid) => Boolean(grid[cid]?.[shower.id]));
      if (validCards.length === 0) continue;

      const alreadySatisfied = validCards.some((cid) => grid[cid][shower.id].status === 'yes');
      if (alreadySatisfied) continue;

      const possible = validCards.filter((cid) => grid[cid][shower.id].status !== 'no');
      if (possible.length === 0) {
        const cardNames = validCards
          .map((cid) => cardById.get(cid)?.name ?? cid)
          .join(', ');
        addContradiction(
          `Turn #${con.turnNumber}: ${shower.name} showed one of [${cardNames}], but all are marked ❌.`,
        );
      } else if (possible.length === 1) {
        const deducedCardId = possible[0];
        const eliminatedNames = validCards
          .filter((cid) => cid !== deducedCardId)
          .map((cid) => cardById.get(cid)?.name ?? cid)
          .join(' & ');
        const reason = `Turn #${con.turnNumber} clue: ${shower.name} showed a card, and ${eliminatedNames} are eliminated.`;
        if (
          setAutoMark(
            deducedCardId,
            shower.id,
            'yes',
            'auto-constraint',
            reason,
            true,
          )
        ) {
          changed = true;
        }
      }
    }

    // 3. Confidential Envelope Category Rules (both forward and reverse).
    if (players.length > 0) {
      for (const category of CATEGORIES) {
        const catCards = cards.filter((c) => c.category === category);
        if (catCards.length === 0) continue;

        const nobodyHasCards = catCards.filter((c) =>
          players.every((p) => grid[c.id][p.id].status === 'no'),
        );
        const ownedCards = catCards.filter((c) =>
          players.some((p) => grid[c.id][p.id].status === 'yes'),
        );
        const unownedCards = catCards.filter(
          (c) => !players.some((p) => grid[c.id][p.id].status === 'yes'),
        );

        if (nobodyHasCards.length > 1) {
          const names = nobodyHasCards.map((c) => c.name).join(', ');
          addContradiction(
            `Multiple ${CATEGORY_LABELS[category].toLowerCase()}s (${names}) are marked ❌ for every player.`,
          );
        }

        if (unownedCards.length === 0) {
          addContradiction(
            `All ${catCards.length} ${CATEGORY_LABELS[category].toLowerCase()}s are marked as owned — none left for the Envelope.`,
          );
        }

        if (nobodyHasCards.length === 1) {
          const envCard = nobodyHasCards[0];
          if (confirmedEnvelopeByCategory[category] !== envCard.id) {
            confirmedEnvelopeByCategory[category] = envCard.id;
            changed = true;
          }
        } else if (
          unownedCards.length === 1 &&
          ownedCards.length === catCards.length - 1
        ) {
          const envCard = unownedCards[0];
          if (confirmedEnvelopeByCategory[category] !== envCard.id) {
            confirmedEnvelopeByCategory[category] = envCard.id;
            changed = true;
          }
          for (const p of players) {
            if (
              setAutoMark(
                envCard.id,
                p.id,
                'no',
                'auto-envelope',
                `${envCard.name} is in the Confidential Envelope (all other ${CATEGORY_LABELS[category].toLowerCase()}s are owned).`,
                false,
              )
            ) {
              changed = true;
            }
          }
        }

        // Reverse Envelope Closure: once a category's Envelope card is known,
        // every OTHER card in that category MUST be held by one of the players!
        const confirmedEnvId = confirmedEnvelopeByCategory[category];
        if (confirmedEnvId && nobodyHasCards.length <= 1 && unownedCards.length >= 1) {
          const envName = cardById.get(confirmedEnvId)?.name ?? 'another card';
          for (const card of catCards) {
            if (card.id === confirmedEnvId) continue;
            const hasOwner = players.some((p) => grid[card.id][p.id].status === 'yes');
            if (hasOwner) continue;

            const possibleOwners = players.filter(
              (p) => grid[card.id][p.id].status !== 'no',
            );
            if (possibleOwners.length === 0) {
              addContradiction(
                `${card.name} has no possible owner, yet ${envName} is already in the Envelope.`,
              );
            } else if (possibleOwners.length === 1) {
              const soleOwner = possibleOwners[0];
              if (
                setAutoMark(
                  card.id,
                  soleOwner.id,
                  'yes',
                  'auto-envelope',
                  `${envName} is in the Envelope and every other player passed on ${card.name}.`,
                  true,
                )
              ) {
                changed = true;
              }
            }
          }
        }
      }
    }

    // 4. Optional Dealt Hand Size Deductions.
    for (const player of players) {
      if (typeof player.cardCount !== 'number' || player.cardCount < 0) continue;
      const target = player.cardCount;
      const yesCards = cards.filter((c) => grid[c.id][player.id].status === 'yes');
      const openCards = cards.filter((c) => {
        const st = grid[c.id][player.id].status;
        return st === 'unknown' || st === 'maybe';
      });

      if (yesCards.length > target) {
        addContradiction(
          `${player.name} is marked with ${yesCards.length} cards, exceeding their dealt count of ${target}.`,
        );
        continue;
      }

      if (yesCards.length + openCards.length < target) {
        addContradiction(
          `${player.name} has fewer possible cards (${yesCards.length + openCards.length}) than their dealt count of ${target}.`,
        );
        continue;
      }

      if (yesCards.length === target && openCards.length > 0) {
        for (const c of openCards) {
          if (
            setAutoMark(
              c.id,
              player.id,
              'no',
              'auto-count',
              `${player.name}'s hand of ${target} card${target === 1 ? '' : 's'} is already accounted for.`,
              false,
            )
          ) {
            changed = true;
          }
        }
      } else if (
        yesCards.length + openCards.length === target &&
        openCards.length > 0
      ) {
        for (const c of openCards) {
          if (
            setAutoMark(
              c.id,
              player.id,
              'yes',
              'auto-count',
              `Only ${openCards.length} possible card${openCards.length === 1 ? '' : 's'} remain to complete ${player.name}'s ${target}-card hand.`,
              true,
            )
          ) {
            changed = true;
          }
        }
      }
    }
  }

  // Evaluate constraints & attach active unresolved constraint badges to cells
  const evaluatedConstraints: EvaluatedConstraint[] = constraints.map((con) => {
    const shower = playerById.get(con.showerId);
    if (!shower) {
      return {
        ...con,
        status: 'unresolved',
        remainingCardIds: [...con.cards],
      };
    }

    const yesCardId = con.cards.find(
      (cid) => grid[cid]?.[shower.id]?.status === 'yes',
    );
    const remainingCardIds = con.cards.filter(
      (cid) => grid[cid]?.[shower.id]?.status !== 'no',
    );

    if (yesCardId) {
      const cellSource = grid[yesCardId][shower.id].source;
      return {
        ...con,
        status: cellSource === 'auto-constraint' ? 'deduced' : 'satisfied',
        remainingCardIds: [yesCardId],
        resolvedCardId: yesCardId,
      };
    }

    if (remainingCardIds.length === 0) {
      return {
        ...con,
        status: 'contradiction',
        remainingCardIds: [],
      };
    }

    for (const cid of remainingCardIds) {
      if (grid[cid]?.[shower.id]) {
        grid[cid][shower.id].activeConstraintTurns.push(con.turnNumber);
      }
    }

    return {
      ...con,
      status: 'unresolved',
      remainingCardIds,
    };
  });

  // Build Confidential Envelope summary
  const buildCategorySummary = (category: CardCategory): CategoryEnvelopeSummary => {
    const catCards = cards.filter((c) => c.category === category);
    const ownedCardIds = catCards
      .filter((c) => players.some((p) => grid[c.id][p.id].status === 'yes'))
      .map((c) => c.id);

    const confirmedId = confirmedEnvelopeByCategory[category];
    const unownedIds = catCards
      .filter((c) => !ownedCardIds.includes(c.id))
      .map((c) => c.id);

    const candidateCardIds = confirmedId ? [confirmedId] : unownedIds;
    const finalConfirmedId =
      confirmedId ?? (candidateCardIds.length === 1 ? candidateCardIds[0] : null);

    if (finalConfirmedId) {
      const envCard = cardById.get(finalConfirmedId);
      const envEventId = `envelope:${category}:${finalConfirmedId}`;
      if (envCard && !emittedEventIds.has(envEventId)) {
        emittedEventIds.add(envEventId);
        deductions.push({
          id: envEventId,
          kind: 'envelope-solved',
          cardId: finalConfirmedId,
          category,
          title: `${CATEGORY_LABELS[category]} Solved: ${envCard.name}!`,
          explanation: `${envCard.name} is the only remaining ${CATEGORY_LABELS[category].toLowerCase()} for the Confidential Envelope.`,
        });
      }
    }

    return {
      category,
      totalCount: catCards.length,
      ownedCardIds,
      candidateCardIds,
      confirmedCardId: finalConfirmedId,
      isReadyToAccuse: finalConfirmedId !== null,
    };
  };

  const suspect = buildCategorySummary('suspect');
  const weapon = buildCategorySummary('weapon');
  const room = buildCategorySummary('room');

  const envelope: EnvelopeAnalysis = {
    suspect,
    weapon,
    room,
    isCaseSolved:
      suspect.isReadyToAccuse && weapon.isReadyToAccuse && room.isReadyToAccuse,
  };

  return {
    grid,
    evaluatedConstraints,
    envelope,
    deductions,
    contradictions: Array.from(contradictionSet),
  };
}
