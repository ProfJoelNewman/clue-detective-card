import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Eraser,
  HelpCircle,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import type {
  Card,
  CardCategory,
  CellStatus,
  EnvelopeAnalysis,
  Player,
  ResolvedCell,
  ResolvedGrid,
} from '../types/clue';
import { getGridOrderedPlayers } from '../data/decks';

interface DetectiveGridProps {
  cards: Card[];
  players: Player[];
  grid: ResolvedGrid;
  envelope: EnvelopeAnalysis;
  quickTapCycle: boolean;
  onUpdateCell: (cardId: string, playerId: string, status: CellStatus) => void;
}

const SECTION_META: Array<{ category: CardCategory; label: string }> = [
  { category: 'suspect', label: 'Suspects' },
  { category: 'weapon', label: 'Weapons' },
  { category: 'room', label: 'Rooms' },
];

const NEXT_CYCLE_STATUS: Record<CellStatus, CellStatus> = {
  unknown: 'no',
  no: 'yes',
  yes: 'maybe',
  maybe: 'unknown',
};

export const DetectiveGrid: React.FC<DetectiveGridProps> = ({
  cards,
  players,
  grid,
  envelope,
  quickTapCycle,
  onUpdateCell,
}) => {
  const orderedPlayers = useMemo(() => getGridOrderedPlayers(players), [players]);

  const [collapsed, setCollapsed] = useState<Record<CardCategory, boolean>>({
    suspect: false,
    weapon: false,
    room: false,
  });

  const [activeCell, setActiveCell] = useState<{
    card: Card;
    player: Player;
  } | null>(null);

  const toggleSection = (cat: CardCategory) => {
    setCollapsed((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const handleCellTap = (card: Card, player: Player) => {
    if (quickTapCycle) {
      const current = grid[card.id]?.[player.id]?.status ?? 'unknown';
      onUpdateCell(card.id, player.id, NEXT_CYCLE_STATUS[current]);
    } else {
      setActiveCell({ card, player });
    }
  };

  // Precompute known 'yes' counts per player for header sub-badges
  const ownedCountByPlayer = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of orderedPlayers) {
      counts[p.id] = cards.filter((c) => grid[c.id]?.[p.id]?.status === 'yes').length;
    }
    return counts;
  }, [cards, grid, orderedPlayers]);

  const activeResolvedCell: ResolvedCell | null =
    activeCell ? (grid[activeCell.card.id]?.[activeCell.player.id] ?? null) : null;

  return (
    <>
      <div className="flex-1 overflow-auto noir-scroll relative bg-[#111318]">
        <div className="max-w-4xl mx-auto">
          <table className="w-full border-separate border-spacing-0">
            {/* Sticky Player Column Headers */}
            <thead>
              <tr>
                <th
                  scope="col"
                  className="sticky top-0 left-0 z-30 bg-[#151821] border-b border-r border-[#2B303E] px-3 py-2 text-left w-[138px] min-w-[132px] max-w-[168px]"
                >
                  <div className="font-cinzel text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4AF37]">
                    Case Card
                  </div>
                  <div className="text-[10px] font-normal text-[#949BA8]">
                    {quickTapCycle ? '1-Tap Cycle' : 'Tap cell to mark'}
                  </div>
                </th>

                {orderedPlayers.map((player) => {
                  const ownedCount = ownedCountByPlayer[player.id] ?? 0;
                  const countText =
                    typeof player.cardCount === 'number'
                      ? `${ownedCount}/${player.cardCount}`
                      : `${ownedCount}✓`;

                  return (
                    <th
                      key={player.id}
                      scope="col"
                      className="sticky top-0 z-20 bg-[#151821] border-b border-r border-[#2B303E]/70 px-1 py-1.5 text-center min-w-[48px]"
                    >
                      <div className="flex flex-col items-center justify-center gap-0.5">
                        <div className="flex items-center gap-1">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: player.color }}
                          />
                          <span
                            className={`font-mono-grid text-xs font-bold tracking-tight ${
                              player.isMe ? 'text-[#D4AF37]' : 'text-[#F3EFE6]'
                            }`}
                          >
                            {player.initials}
                          </span>
                        </div>
                        <span className="text-[10px] text-[#949BA8] max-w-[54px] truncate leading-none">
                          {player.name}
                        </span>
                        <span className="font-mono-grid text-[9px] text-[#7D8594] leading-none mt-0.5">
                          {countText}
                        </span>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              {SECTION_META.map(({ category, label }) => {
                const sectionCards = cards.filter((c) => c.category === category);
                const isCollapsed = collapsed[category];
                const catEnvelope = envelope[category];
                const remainingCount = catEnvelope.candidateCardIds.length;

                return (
                  <React.Fragment key={category}>
                    {/* Collapsible Category Section Row */}
                    <tr className="bg-[#1A1D24]">
                      <td
                        colSpan={orderedPlayers.length + 1}
                        className="p-0 border-b border-[#2B303E]"
                      >
                        <button
                          type="button"
                          onClick={() => toggleSection(category)}
                          className="w-full min-h-[44px] px-3 py-2 flex items-center justify-between text-left bg-gradient-to-r from-[#1D212B] to-[#171A22] hover:from-[#232834] transition"
                        >
                          <div className="sticky left-3 flex items-center gap-2">
                            {isCollapsed ? (
                              <ChevronRight className="w-4 h-4 text-[#D4AF37]" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-[#D4AF37]" />
                            )}
                            <span className="font-serif-editorial text-sm sm:text-base font-bold text-[#F7F3E8] tracking-wide">
                              {label}
                            </span>
                            <span
                              className={`font-mono-grid text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                                catEnvelope.isReadyToAccuse
                                  ? 'bg-[#10B981]/20 border-[#10B981]/50 text-[#10B981]'
                                  : 'bg-[#111318] border-[#2B303E] text-[#D4AF37]'
                              }`}
                            >
                              {catEnvelope.isReadyToAccuse
                                ? '1 SOLVED'
                                : `${remainingCount} LEFT`}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono-grid uppercase text-[#7D8594]">
                            {isCollapsed ? 'Expand' : 'Hide'}
                          </span>
                        </button>
                      </td>
                    </tr>

                    {/* Card Rows */}
                    {!isCollapsed &&
                      sectionCards.map((card) => {
                        const rowCells = grid[card.id] ?? {};
                        const owner = orderedPlayers.find(
                          (p) => rowCells[p.id]?.status === 'yes',
                        );
                        const isConfirmedEnvelope =
                          catEnvelope.confirmedCardId === card.id;

                        return (
                          <tr
                            key={card.id}
                            className={`transition-colors ${
                              isConfirmedEnvelope
                                ? 'bg-[#10B981]/10'
                                : owner
                                  ? 'bg-[#111318]/90'
                                  : 'bg-[#14171F] hover:bg-[#191D27]'
                            }`}
                          >
                            {/* Sticky Left Card Label */}
                            <th
                              scope="row"
                              className={`sticky left-0 z-10 border-b border-r border-[#2B303E] px-3 py-2 text-left align-middle w-[138px] min-w-[132px] max-w-[168px] ${
                                isConfirmedEnvelope
                                  ? 'bg-[#132520]'
                                  : owner
                                    ? 'bg-[#12141A]'
                                    : 'bg-[#151821]'
                              }`}
                            >
                              <div className="flex flex-col justify-center min-h-[34px]">
                                <span
                                  className={`text-xs sm:text-sm font-medium leading-tight truncate ${
                                    isConfirmedEnvelope
                                      ? 'text-[#10B981] font-bold'
                                      : owner
                                        ? 'line-through text-[#666E7E]'
                                        : 'text-[#F3EFE6]'
                                  }`}
                                >
                                  {card.name}
                                </span>

                                {isConfirmedEnvelope && (
                                  <span className="mt-0.5 inline-flex items-center gap-1 text-[9px] font-mono-grid font-bold uppercase tracking-wider text-[#D4AF37]">
                                    <Star className="w-2.5 h-2.5 fill-[#D4AF37]" />
                                    Envelope
                                  </span>
                                )}

                                {!isConfirmedEnvelope && owner && (
                                  <span className="mt-0.5 text-[9px] font-mono-grid uppercase tracking-wider text-[#666E7E] truncate">
                                    • {owner.isMe ? 'Yours' : owner.name}
                                  </span>
                                )}
                              </div>
                            </th>

                            {/* Interactive Player Grid Cells */}
                            {orderedPlayers.map((player) => {
                              const cell = rowCells[player.id];
                              const status = cell?.status ?? 'unknown';
                              const isAuto = cell?.isAuto ?? false;
                              const clueTurns = cell?.activeConstraintTurns ?? [];

                              return (
                                <td
                                  key={player.id}
                                  className="p-0.5 border-b border-r border-[#2B303E]/55 align-middle text-center"
                                >
                                  <button
                                    type="button"
                                    onClick={() => handleCellTap(card, player)}
                                    aria-label={`${card.name} for ${player.name}: ${status}`}
                                    className="w-full min-h-[48px] min-w-[46px] rounded-lg flex items-center justify-center relative active:scale-95 transition"
                                  >
                                    {status === 'yes' && (
                                      <span
                                        className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
                                          isAuto
                                            ? 'bg-[#10B981]/25 border-[#D4AF37] text-[#10B981] shadow-[0_0_10px_rgba(212,175,55,0.28)]'
                                            : 'bg-[#10B981]/20 border-[#10B981]/60 text-[#10B981]'
                                        }`}
                                      >
                                        <Check className="w-4 h-4 stroke-[3]" />
                                        {isAuto && (
                                          <Sparkles className="w-2.5 h-2.5 text-[#D4AF37] absolute top-1 right-1" />
                                        )}
                                      </span>
                                    )}

                                    {status === 'no' && (
                                      <span
                                        className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
                                          isAuto
                                            ? 'bg-[#B91C1C]/8 border-[#B91C1C]/20 text-[#F87171]/45'
                                            : 'bg-[#B91C1C]/20 border-[#B91C1C]/50 text-[#F87171]'
                                        }`}
                                      >
                                        <X className="w-4 h-4 stroke-[2.6]" />
                                      </span>
                                    )}

                                    {status === 'maybe' && (
                                      <span className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#D4AF37]/18 border border-[#D4AF37]/55 text-[#D4AF37]">
                                        <HelpCircle className="w-4 h-4 stroke-[2.5]" />
                                      </span>
                                    )}

                                    {status === 'unknown' && clueTurns.length > 0 && (
                                      <span
                                        title={`Part of 3-card show on Turn #${clueTurns.join(', #')}`}
                                        className="px-1.5 py-0.5 rounded-md bg-[#D4AF37]/12 border border-dashed border-[#D4AF37]/45 font-mono-grid text-[10px] font-semibold text-[#D4AF37]"
                                      >
                                        ?{clueTurns[0]}
                                      </span>
                                    )}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>

          {/* Bottom Grid Legend */}
          <div className="px-4 py-4 text-[11px] text-[#7D8594] flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
            <span className="inline-flex items-center gap-1">
              <span className="w-3.5 h-3.5 rounded bg-[#B91C1C]/25 border border-[#B91C1C]/60 text-[#F87171] inline-flex items-center justify-center text-[9px] font-bold">
                ✕
              </span>
              Passed / No
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-3.5 h-3.5 rounded bg-[#10B981]/25 border border-[#10B981]/60 text-[#10B981] inline-flex items-center justify-center text-[9px] font-bold">
                ✓
              </span>
              Has Card
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-3.5 h-3.5 rounded bg-[#D4AF37]/20 border border-[#D4AF37]/60 text-[#D4AF37] inline-flex items-center justify-center text-[9px] font-bold">
                ?
              </span>
              Maybe / Clue
            </span>
          </div>
        </div>
      </div>

      {/* Crisp Thumb-Friendly Cell Quick-Picker Sheet */}
      {activeCell && activeResolvedCell && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end justify-center"
          onClick={() => setActiveCell(null)}
        >
          <div
            className="w-full max-w-md bg-[#1A1D24] border-t border-[#D4AF37]/40 rounded-t-3xl p-4 space-y-4 safe-pb shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#949BA8]">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: activeCell.player.color }}
                  />
                  <span className="font-semibold text-[#F3EFE6]">
                    {activeCell.player.name}
                  </span>
                  <span>•</span>
                  <span className="uppercase tracking-wider text-[10px] text-[#D4AF37]">
                    {activeCell.card.category}
                  </span>
                </div>
                <h3 className="font-serif-editorial text-xl font-bold text-[#F7F3E8] mt-0.5">
                  {activeCell.card.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveCell(null)}
                aria-label="Close cell picker"
                className="w-11 h-11 rounded-xl bg-[#111318] border border-[#2B303E] flex items-center justify-center text-[#949BA8]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Provenance or Active 3-Card Clue Info */}
            {(activeResolvedCell.reason ||
              activeResolvedCell.activeConstraintTurns.length > 0) && (
              <div className="rounded-xl bg-[#111318] border border-[#2B303E] px-3 py-2.5 space-y-1 text-xs">
                {activeResolvedCell.reason && (
                  <div className="text-[#C8C2B4] flex items-center gap-1.5">
                    {activeResolvedCell.isAuto && (
                      <Sparkles className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    )}
                    <span>{activeResolvedCell.reason}</span>
                  </div>
                )}
                {activeResolvedCell.activeConstraintTurns.length > 0 && (
                  <div className="text-[#D4AF37]">
                    Active 3-card clue from Turn #
                    {activeResolvedCell.activeConstraintTurns.join(', #')}
                  </div>
                )}
              </div>
            )}

            {/* 4 Large Thumb Targets (>=52px) */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onUpdateCell(activeCell.card.id, activeCell.player.id, 'no');
                  setActiveCell(null);
                }}
                className={`min-h-[54px] rounded-xl border font-semibold text-sm flex items-center justify-center gap-2 transition ${
                  activeResolvedCell.status === 'no' && !activeResolvedCell.isAuto
                    ? 'bg-[#B91C1C] border-[#F87171] text-white'
                    : 'bg-[#B91C1C]/18 border-[#B91C1C]/60 text-[#FCA5A5] hover:bg-[#B91C1C]/30'
                }`}
              >
                <X className="w-4 h-4 stroke-[2.8]" />
                Does Not Have
              </button>

              <button
                type="button"
                onClick={() => {
                  onUpdateCell(activeCell.card.id, activeCell.player.id, 'yes');
                  setActiveCell(null);
                }}
                className={`min-h-[54px] rounded-xl border font-semibold text-sm flex items-center justify-center gap-2 transition ${
                  activeResolvedCell.status === 'yes' && !activeResolvedCell.isAuto
                    ? 'bg-[#10B981] border-[#6EE7B7] text-[#111318]'
                    : 'bg-[#10B981]/18 border-[#10B981]/60 text-[#6EE7B7] hover:bg-[#10B981]/30'
                }`}
              >
                <Check className="w-4 h-4 stroke-[3]" />
                Has Card
              </button>

              <button
                type="button"
                onClick={() => {
                  onUpdateCell(activeCell.card.id, activeCell.player.id, 'maybe');
                  setActiveCell(null);
                }}
                className={`min-h-[54px] rounded-xl border font-semibold text-sm flex items-center justify-center gap-2 transition ${
                  activeResolvedCell.status === 'maybe'
                    ? 'bg-[#D4AF37] border-[#F3D97D] text-[#111318]'
                    : 'bg-[#D4AF37]/15 border-[#D4AF37]/55 text-[#F3D97D] hover:bg-[#D4AF37]/25'
                }`}
              >
                <HelpCircle className="w-4 h-4 stroke-[2.5]" />
                Maybe / Flag
              </button>

              <button
                type="button"
                onClick={() => {
                  onUpdateCell(activeCell.card.id, activeCell.player.id, 'unknown');
                  setActiveCell(null);
                }}
                className="min-h-[54px] rounded-xl bg-[#111318] border border-[#2B303E] text-[#C8C2B4] font-semibold text-sm flex items-center justify-center gap-2 hover:border-[#3E4558] transition"
              >
                <Eraser className="w-4 h-4" />
                Clear (Blank)
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
