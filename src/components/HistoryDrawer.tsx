import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Lightbulb,
  Redo2,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import type {
  Card,
  EvaluatedConstraint,
  Player,
  ResolvedGrid,
  TurnLogEntry,
} from '../types/clue';

interface HistoryDrawerProps {
  cards: Card[];
  players: Player[];
  grid: ResolvedGrid;
  evaluatedConstraints: EvaluatedConstraint[];
  turns: TurnLogEntry[];
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onDeleteConstraint: (id: string) => void;
  onClose: () => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  cards,
  players,
  grid,
  evaluatedConstraints,
  turns,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onDeleteConstraint,
  onClose,
}) => {
  const [tab, setTab] = useState<'clues' | 'history'>('clues');

  const getCardName = (id: string) => cards.find((c) => c.id === id)?.name ?? id;
  const getPlayer = (id?: string | null) => players.find((p) => p.id === id);

  const unresolvedCount = evaluatedConstraints.filter(
    (c) => c.status === 'unresolved',
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[88dvh] bg-[#161922] border-t sm:border border-[#D4AF37]/40 rounded-t-3xl sm:rounded-3xl flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Header with Undo/Redo */}
        <div className="shrink-0 px-4 py-3 bg-[#1A1D24] border-b border-[#2B303E] flex items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-editorial text-lg font-bold text-[#F7F3E8]">
              Case Log &amp; Smart Clues
            </h2>
            <p className="text-[11px] text-[#949BA8]">
              Auto-evaluates 3-card constraints as ❌ cells are discovered
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              aria-label="Undo"
              className="w-11 h-11 rounded-xl bg-[#111318] border border-[#2B303E] flex items-center justify-center text-[#F3EFE6] disabled:opacity-30"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={onRedo}
              aria-label="Redo"
              className="w-11 h-11 rounded-xl bg-[#111318] border border-[#2B303E] flex items-center justify-center text-[#F3EFE6] disabled:opacity-30"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close case log"
              className="w-11 h-11 rounded-xl bg-[#111318] border border-[#2B303E] flex items-center justify-center text-[#949BA8]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Segmented Tab Bar */}
        <div className="shrink-0 p-2.5 bg-[#14171F] border-b border-[#2B303E] grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTab('clues')}
            className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition ${
              tab === 'clues'
                ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#F7F3E8]'
                : 'bg-[#1A1D24] border-[#2B303E] text-[#949BA8]'
            }`}
          >
            <Lightbulb className="w-4 h-4 text-[#D4AF37]" />
            3-Card Clues ({evaluatedConstraints.length})
            {unresolvedCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#D4AF37] text-[#111318] font-mono-grid text-[10px] font-bold">
                {unresolvedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTab('history')}
            className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition ${
              tab === 'history'
                ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#F7F3E8]'
                : 'bg-[#1A1D24] border-[#2B303E] text-[#949BA8]'
            }`}
          >
            <Clock className="w-4 h-4 text-[#D4AF37]" />
            Turn History ({turns.length})
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto noir-scroll p-4 space-y-3 safe-pb">
          {tab === 'clues' ? (
            evaluatedConstraints.length === 0 ? (
              <div className="text-center py-10 space-y-2 text-[#949BA8]">
                <Lightbulb className="w-8 h-8 text-[#D4AF37]/50 mx-auto" />
                <p className="text-sm font-medium text-[#C8C2B4]">
                  No 3-card constraints recorded yet
                </p>
                <p className="text-xs max-w-xs mx-auto">
                  Whenever one player shows a card privately to another player, log it
                  with <strong>+ Log Suggestion</strong> and the deduction engine tracks
                  it automatically.
                </p>
              </div>
            ) : (
              [...evaluatedConstraints].reverse().map((con) => {
                const shower = getPlayer(con.showerId);
                const suggester = getPlayer(con.suggesterId);

                return (
                  <div
                    key={con.id}
                    className={`rounded-2xl border p-3.5 space-y-2.5 ${
                      con.status === 'deduced'
                        ? 'bg-[#10B981]/10 border-[#10B981]/50'
                        : con.status === 'satisfied'
                          ? 'bg-[#1A1D24]/70 border-[#2B303E]'
                          : con.status === 'contradiction'
                            ? 'bg-[#B91C1C]/15 border-[#B91C1C]'
                            : 'bg-[#1A1D24] border-[#D4AF37]/35'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono-grid text-[10px] font-bold px-2 py-0.5 rounded bg-[#111318] border border-[#2B303E] text-[#D4AF37]">
                          TURN #{con.turnNumber}
                        </span>
                        <span className="text-xs font-semibold text-[#F3EFE6] truncate">
                          {shower?.name ?? 'Player'} showed {suggester?.name ?? 'Player'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {con.status === 'deduced' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#10B981]/20 text-[#10B981] font-mono-grid text-[10px] font-bold">
                            <Sparkles className="w-3 h-3" /> DEDUCED
                          </span>
                        )}
                        {con.status === 'satisfied' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#10B981]/15 text-[#6EE7B7] font-mono-grid text-[10px] font-semibold">
                            <CheckCircle2 className="w-3 h-3" /> KNOWN
                          </span>
                        )}
                        {con.status === 'unresolved' && (
                          <span className="px-2 py-0.5 rounded-full bg-[#D4AF37]/20 text-[#D4AF37] font-mono-grid text-[10px] font-bold">
                            {con.remainingCardIds.length} POSSIBLE
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteConstraint(con.id)}
                          aria-label="Delete clue"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#7D8594] hover:text-[#F87171]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      {con.cards.map((cid) => {
                        const cellStatus =
                          (shower && grid[cid]?.[shower.id]?.status) ?? 'unknown';
                        const isEliminated = cellStatus === 'no';
                        const isConfirmed = cellStatus === 'yes';

                        return (
                          <div
                            key={cid}
                            className={`px-2.5 py-2 rounded-xl border text-xs font-medium text-center truncate ${
                              isConfirmed
                                ? 'bg-[#10B981]/20 border-[#10B981] text-[#ECFDF5] font-bold'
                                : isEliminated
                                  ? 'bg-[#111318]/70 border-[#2B303E] text-[#666E7E] line-through'
                                  : 'bg-[#111318] border-[#D4AF37]/40 text-[#F3EFE6]'
                            }`}
                          >
                            {isConfirmed ? `✓ ${getCardName(cid)}` : getCardName(cid)}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )
          ) : turns.length === 0 ? (
            <div className="text-center py-10 space-y-2 text-[#949BA8]">
              <Clock className="w-8 h-8 text-[#D4AF37]/50 mx-auto" />
              <p className="text-sm font-medium text-[#C8C2B4]">No turns logged yet</p>
              <p className="text-xs max-w-xs mx-auto">
                Tap <strong>+ Log Suggestion</strong> at the bottom of the screen to
                record each player&apos;s turn.
              </p>
            </div>
          ) : (
            turns.map((turn) => {
              const passedNames = (turn.passedPlayerIds ?? [])
                .map((pid) => getPlayer(pid)?.name)
                .filter(Boolean);

              return (
                <div
                  key={turn.id}
                  className="rounded-2xl bg-[#1A1D24] border border-[#2B303E] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-grid text-[10px] font-bold px-2 py-0.5 rounded bg-[#111318] border border-[#2B303E] text-[#D4AF37]">
                      TURN #{turn.turnNumber}
                    </span>
                    <span className="text-[10px] text-[#7D8594]">
                      {new Date(turn.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-[#F3EFE6] leading-snug">
                    {turn.summary}
                  </p>

                  {passedNames.length > 0 && (
                    <div className="text-[11px] text-[#F87171]">
                      Passed (❌): {passedNames.join(', ')}
                    </div>
                  )}

                  {turn.deductionMessages.length > 0 && (
                    <div className="pt-1 space-y-1">
                      {turn.deductionMessages.map((msg, i) => (
                        <div
                          key={i}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/45 text-[11px] font-semibold text-[#F3D97D] mr-1"
                        >
                          <Sparkles className="w-3 h-3 text-[#D4AF37] shrink-0" />
                          {msg}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
