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
  stickyTopOffset?: number;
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
  stickyTopOffset = 0,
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
      <div className="w-full bg-[#222836]">
        <div className="max-w-4xl mx-auto">
          <table className="w-full table-fixed border-separate border-spacing-0">
            {/* Sticky Player Column Headers — sticks directly to native window scroll */}
            <thead>
              <tr>
                <th
                  scope="col"
                  style={{ top: `${stickyTopOffset}px` }}
                  className="sticky z-20 bg-[#2B3347] border-b-2 border-r border-[#4A5775] px-2.5 py-2 text-left w-[34%] sm:w-[180px]"
                >
                  <div className="font-cinzel text-[11px] sm:text-xs font-bold uppercase tracking-[0.1em] text-[#EAC14D]">
                    Case Card
                  </div>
                  <div className="text-[10px] sm:text-[11px] font-medium text-[#CBD3E3] truncate">
                    {quickTapCycle ? '1-Tap Cycle' : 'Tap to mark'}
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
                      style={{ top: `${stickyTopOffset}px` }}
                      className="sticky z-20 bg-[#2B3347] border-b-2 border-r border-[#4A5775]/80 px-0.5 py-1.5 text-center"
                    >
                      <div className="flex flex-col items-center justify-center gap-0.5 min-w-0">
                        <div className="flex items-center justify-center gap-1">
                          <span
                            className="w-2 h-2 rounded-full ring-1 ring-white/30 shrink-0"
                            style={{ backgroundColor: player.color }}
                          />
                          <span
                            className={`font-mono-grid text-xs font-extrabold tracking-tight ${
                              player.isMe ? 'text-[#F5D36C]' : 'text-[#FCFBF7]'
                            }`}
                          >
                            {player.initials}
                          </span>
                        </div>
                        <span className="text-[10px] font-medium text-[#DCE2EE] w-full px-0.5 truncate leading-tight">
                          {player.name}
                        </span>
                        <span className="font-mono-grid text-[10px] font-semibold text-[#BAC4D8] leading-none">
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
                    <tr className="bg-[#313A4F]">
                      <td
                        colSpan={orderedPlayers.length + 1}
                        className="p-0 border-b border-[#4A5775]"
                      >
                        <button
                          type="button"
                          onClick={() => toggleSection(category)}
                          className="w-full min-h-[46px] px-3 py-2 flex items-center justify-between text-left bg-gradient-to-r from-[#343E54] to-[#2B3447] active:from-[#3D4963]"
                        >
                          <div className="flex items-center gap-2">
                            {isCollapsed ? (
                              <ChevronRight className="w-4 h-4 text-[#EAC14D]" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-[#EAC14D]" />
                            )}
                            <span className="font-serif-editorial text-base font-bold text-[#FCFBF7] tracking-wide">
                              {label}
                            </span>
                            <span
                              className={`font-mono-grid text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                                catEnvelope.isReadyToAccuse
                                  ? 'bg-[#10B981]/25 border-[#34D399]/70 text-[#A7F3D0]'
                                  : 'bg-[#222836] border-[#4A5775] text-[#F5D36C]'
                              }`}
                            >
                              {catEnvelope.isReadyToAccuse
                                ? '1 SOLVED'
                                : `${remainingCount} LEFT`}
                            </span>
                          </div>
                          <span className="text-[11px] font-mono-grid font-semibold uppercase text-[#CBD3E3]">
                            {isCollapsed ? 'Expand' : 'Hide'}
                          </span>
                        </button>
                      </td>
                    </tr>

                    {/* Card Rows */}
                    {!isCollapsed &&
                      sectionCards.map((card, rowIdx) => {
                        const rowCells = grid[card.id] ?? {};
                        const owner = orderedPlayers.find(
                          (p) => rowCells[p.id]?.status === 'yes',
                        );
                        const isConfirmedEnvelope =
                          catEnvelope.confirmedCardId === card.id;
                        const zebraBg =
                          rowIdx % 2 === 0 ? 'bg-[#262E40]' : 'bg-[#2A3346]';
                        const leftColBg =
                          rowIdx % 2 === 0 ? 'bg-[#2A3246]' : 'bg-[#2E374C]';

                        return (
                          <tr
                            key={card.id}
                            className={
                              isConfirmedEnvelope
                                ? 'bg-[#10B981]/18'
                                : owner
                                  ? 'bg-[#1F2534]'
                                  : zebraBg
                            }
                          >
                            {/* Left Card Label */}
                            <th
                              scope="row"
                              className={`border-b border-r border-[#44506B] px-2.5 py-2 text-left align-middle ${
                                isConfirmedEnvelope
                                  ? 'bg-[#1E3B35]'
                                  : owner
                                    ? 'bg-[#212736]'
                                    : leftColBg
                              }`}
                            >
                              <div className="flex flex-col justify-center min-h-[38px]">
                                <span
                                  className={`text-[13px] sm:text-sm leading-snug break-words ${
                                    isConfirmedEnvelope
                                      ? 'text-[#6EE7B7] font-bold'
                                      : owner
                                        ? 'line-through text-[#94A0B8] font-medium'
                                        : 'text-[#FCFBF7] font-semibold'
                                  }`}
                                >
                                  {card.name}
                                </span>

                                {isConfirmedEnvelope && (
                                  <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-mono-grid font-bold uppercase tracking-wider text-[#F5D36C]">
                                    <Star className="w-2.5 h-2.5 fill-[#F5D36C]" />
                                    Envelope
                                  </span>
                                )}

                                {!isConfirmedEnvelope && owner && (
                                  <span className="mt-0.5 text-[10px] font-mono-grid font-semibold uppercase tracking-wider text-[#9BA7BF] truncate">
                                    • {owner.isMe ? 'Yours' : owner.name}
                                  </span>
                                )}
                              </div>
                            </th>

                            {/* Interactive Player Grid Cells (Zero CSS transform jank during touch scrolling!) */}
                            {orderedPlayers.map((player) => {
                              const cell = rowCells[player.id];
                              const status = cell?.status ?? 'unknown';
                              const isAuto = cell?.isAuto ?? false;
                              const clueTurns = cell?.activeConstraintTurns ?? [];

                              return (
                                <td
                                  key={player.id}
                                  className="p-0.5 sm:p-1 border-b border-r border-[#44506B]/75 align-middle text-center"
                                >
                                  <button
                                    type="button"
                                    onClick={() => handleCellTap(card, player)}
                                    aria-label={`${card.name} for ${player.name}: ${status}`}
                                    className={`w-full min-h-[46px] rounded-lg flex items-center justify-center relative ${
                                      status === 'unknown'
                                        ? 'bg-[#202636]/55 active:bg-[#38435C] border border-[#3B465F]/60'
                                        : 'active:bg-[#38435C]/50'
                                    }`}
                                  >
                                    {status === 'yes' && (
                                      <span
                                        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center border ${
                                          isAuto
                                            ? 'bg-[#10B981]/30 border-[#EAC14D] text-[#6EE7B7] shadow-[0_0_10px_rgba(234,193,77,0.32)]'
                                            : 'bg-[#10B981]/28 border-[#34D399]/85 text-[#6EE7B7]'
                                        }`}
                                      >
                                        <Check className="w-4 h-4 stroke-[3]" />
                                        {isAuto && (
                                          <Sparkles className="w-2.5 h-2.5 text-[#F5D36C] absolute top-0.5 right-0.5" />
                                        )}
                                      </span>
                                    )}

                                    {status === 'no' && (
                                      <span
                                        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center border ${
                                          isAuto
                                            ? 'bg-[#EF4444]/14 border-[#F87171]/35 text-[#FCA5A5]/75'
                                            : 'bg-[#EF4444]/28 border-[#F87171]/80 text-[#FECACA]'
                                        }`}
                                      >
                                        <X className="w-4 h-4 stroke-[2.8]" />
                                      </span>
                                    )}

                                    {status === 'maybe' && (
                                      <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center bg-[#EAC14D]/25 border border-[#F5D36C]/85 text-[#FEF08A]">
                                        <HelpCircle className="w-4 h-4 stroke-[2.6]" />
                                      </span>
                                    )}

                                    {status === 'unknown' && clueTurns.length > 0 && (
                                      <span
                                        title={`Part of 3-card show on Turn #${clueTurns.join(', #')}`}
                                        className="px-1.5 py-0.5 rounded-md bg-[#EAC14D]/20 border border-[#F5D36C]/70 font-mono-grid text-[10px] sm:text-[11px] font-bold text-[#FDE68A]"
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
          <div className="px-4 py-4 text-xs font-medium text-[#CBD3E3] flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded bg-[#EF4444]/30 border border-[#F87171]/80 text-[#FECACA] inline-flex items-center justify-center text-[10px] font-bold">
                ✕
              </span>
              Passed / No
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded bg-[#10B981]/30 border border-[#34D399]/80 text-[#6EE7B7] inline-flex items-center justify-center text-[10px] font-bold">
                ✓
              </span>
              Has Card
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-4 rounded bg-[#EAC14D]/25 border border-[#F5D36C]/80 text-[#FEF08A] inline-flex items-center justify-center text-[10px] font-bold">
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
            className="w-full max-w-md bg-[#2C3447] border-t border-[#EAC14D]/60 rounded-t-3xl p-4 space-y-4 safe-pb shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#CBD3E3]">
                  <span
                    className="w-2.5 h-2.5 rounded-full ring-1 ring-white/30"
                    style={{ backgroundColor: activeCell.player.color }}
                  />
                  <span className="font-bold text-[#FCFBF7]">
                    {activeCell.player.name}
                  </span>
                  <span>•</span>
                  <span className="uppercase tracking-wider text-[11px] font-bold text-[#EAC14D]">
                    {activeCell.card.category}
                  </span>
                </div>
                <h3 className="font-serif-editorial text-xl font-bold text-[#FCFBF7] mt-0.5">
                  {activeCell.card.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveCell(null)}
                aria-label="Close cell picker"
                className="w-11 h-11 rounded-xl bg-[#222836] border border-[#44506B] flex items-center justify-center text-[#CBD3E3]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(activeResolvedCell.reason ||
              activeResolvedCell.activeConstraintTurns.length > 0) && (
              <div className="rounded-xl bg-[#222836] border border-[#44506B] px-3 py-2.5 space-y-1 text-xs">
                {activeResolvedCell.reason && (
                  <div className="text-[#E6ECF5] flex items-center gap-1.5 font-medium">
                    {activeResolvedCell.isAuto && (
                      <Sparkles className="w-3.5 h-3.5 text-[#EAC14D] shrink-0" />
                    )}
                    <span>{activeResolvedCell.reason}</span>
                  </div>
                )}
                {activeResolvedCell.activeConstraintTurns.length > 0 && (
                  <div className="text-[#F5D36C] font-semibold">
                    Active 3-card clue from Turn #
                    {activeResolvedCell.activeConstraintTurns.join(', #')}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onUpdateCell(activeCell.card.id, activeCell.player.id, 'no');
                  setActiveCell(null);
                }}
                className={`min-h-[54px] rounded-xl border font-bold text-sm flex items-center justify-center gap-2 ${
                  activeResolvedCell.status === 'no' && !activeResolvedCell.isAuto
                    ? 'bg-[#DC2626] border-[#FCA5A5] text-white'
                    : 'bg-[#EF4444]/25 border-[#F87171]/75 text-[#FEE2E2]'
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
                className={`min-h-[54px] rounded-xl border font-bold text-sm flex items-center justify-center gap-2 ${
                  activeResolvedCell.status === 'yes' && !activeResolvedCell.isAuto
                    ? 'bg-[#10B981] border-[#A7F3D0] text-[#111827]'
                    : 'bg-[#10B981]/25 border-[#34D399]/80 text-[#A7F3D0]'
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
                className={`min-h-[54px] rounded-xl border font-bold text-sm flex items-center justify-center gap-2 ${
                  activeResolvedCell.status === 'maybe'
                    ? 'bg-[#EAC14D] border-[#FEF08A] text-[#171C26]'
                    : 'bg-[#EAC14D]/22 border-[#F5D36C]/80 text-[#FEF08A]'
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
                className="min-h-[54px] rounded-xl bg-[#222836] border border-[#4A5775] text-[#E6ECF5] font-semibold text-sm flex items-center justify-center gap-2"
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
