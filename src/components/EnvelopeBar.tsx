import React, { useState } from 'react';
import { AlertTriangle, Award, CheckCircle2, FileLock2, Sparkles, X } from 'lucide-react';
import type {
  Card,
  CardCategory,
  CategoryEnvelopeSummary,
  EnvelopeAnalysis,
} from '../types/clue';

interface EnvelopeBarProps {
  cards: Card[];
  envelope: EnvelopeAnalysis;
  contradictions: string[];
  canUndo: boolean;
  onUndo: () => void;
}

const LABELS: Record<CardCategory, { singular: string; plural: string }> = {
  suspect: { singular: 'Suspect', plural: 'Suspects' },
  weapon: { singular: 'Weapon', plural: 'Weapons' },
  room: { singular: 'Room', plural: 'Rooms' },
};

export const EnvelopeBar: React.FC<EnvelopeBarProps> = ({
  cards,
  envelope,
  contradictions,
  canUndo,
  onUndo,
}) => {
  const [inspectCategory, setInspectCategory] = useState<CardCategory | null>(null);

  const getCardName = (id: string | null) =>
    id ? (cards.find((c) => c.id === id)?.name ?? 'Unknown') : '';

  const categories: CategoryEnvelopeSummary[] = [
    envelope.suspect,
    envelope.weapon,
    envelope.room,
  ];

  const inspectedSummary = inspectCategory ? envelope[inspectCategory] : null;
  const inspectedCandidates = inspectedSummary
    ? cards.filter((c) => inspectedSummary.candidateCardIds.includes(c.id))
    : [];

  return (
    <section
      aria-label="Confidential Envelope Summary"
      className="shrink-0 bg-[#2A3245] border-b border-[#44506B] px-2.5 py-2"
    >
      <div className="max-w-4xl mx-auto space-y-2">
        {/* Full Case Solved Banner */}
        {envelope.isCaseSolved && (
          <div className="ready-accuse-glow rounded-xl bg-gradient-to-r from-[#10B981]/25 via-[#EAC14D]/25 to-[#10B981]/25 border border-[#EAC14D] px-3 py-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-mono-grid font-bold uppercase tracking-widest text-[#FDE68A]">
                <Award className="w-3.5 h-3.5 shrink-0" />
                Confidential Envelope Solved • Ready to Accuse
              </div>
              <div className="text-xs sm:text-sm font-bold text-[#FCFBF7] truncate">
                {getCardName(envelope.suspect.confirmedCardId)} •{' '}
                {getCardName(envelope.weapon.confirmedCardId)} •{' '}
                {getCardName(envelope.room.confirmedCardId)}
              </div>
            </div>
            <Sparkles className="w-5 h-5 text-[#EAC14D] shrink-0" />
          </div>
        )}

        {/* 3-Column Confidential Envelope Strip */}
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
          {categories.map((summary) => {
            const count = summary.candidateCardIds.length;
            const solved = summary.isReadyToAccuse;
            const solvedName = getCardName(summary.confirmedCardId);

            return (
              <button
                key={summary.category}
                type="button"
                onClick={() =>
                  setInspectCategory((cur) =>
                    cur === summary.category ? null : summary.category,
                  )
                }
                className={`min-h-[60px] rounded-xl px-2.5 py-1.5 text-left border transition flex flex-col justify-between ${
                  solved
                    ? 'ready-accuse-glow bg-gradient-to-br from-[#233D36] via-[#273838] to-[#3B3322] border-[#EAC14D]'
                    : 'bg-[#323B50] border-[#4A5775] hover:border-[#607094]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-[#DCE2EE] flex items-center gap-1 truncate">
                    <FileLock2 className="hidden sm:inline w-3 h-3 text-[#EAC14D] shrink-0" />
                    {LABELS[summary.category].singular}
                  </span>
                  <span
                    className={`font-mono-grid text-[11px] font-bold px-1.5 py-0.5 rounded ${
                      solved
                        ? 'bg-[#10B981]/30 text-[#A7F3D0]'
                        : 'bg-[#222836] text-[#E6ECF5]'
                    }`}
                  >
                    {count}/{summary.totalCount}
                  </span>
                </div>

                {solved ? (
                  <div className="mt-0.5 space-y-0.5 w-full">
                    <div className="text-xs font-bold text-[#6EE7B7] truncate flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#34D399]" />
                      <span className="truncate">{solvedName}</span>
                    </div>
                    <div className="inline-block px-1.5 py-[1px] rounded bg-[#EAC14D] text-[#171C26] font-mono-grid text-[9px] font-extrabold tracking-wider uppercase leading-tight">
                      READY TO ACCUSE
                    </div>
                  </div>
                ) : (
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="font-mono-grid text-xs font-bold text-[#FCFBF7]">
                      {count} left
                    </span>
                    <span className="text-[11px] font-medium text-[#CBD3E3]">Tap</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Contradiction Alert Bar */}
        {contradictions.length > 0 && (
          <div className="rounded-xl bg-[#DC2626]/25 border border-[#F87171] px-3 py-2 flex items-center justify-between gap-2 text-xs text-[#FEE2E2]">
            <div className="flex items-start gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-[#FCA5A5] shrink-0 mt-0.5" />
              <span className="leading-snug font-medium">{contradictions[0]}</span>
            </div>
            {canUndo && (
              <button
                type="button"
                onClick={onUndo}
                className="shrink-0 min-h-[36px] px-3 rounded-lg bg-[#DC2626] text-white font-bold text-xs"
              >
                Undo
              </button>
            )}
          </div>
        )}

        {/* Expandable Candidate Inspector */}
        {inspectCategory && inspectedSummary && (
          <div className="rounded-xl bg-[#222836] border border-[#EAC14D]/60 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#EAC14D] uppercase tracking-wider">
                Remaining {LABELS[inspectCategory].plural} ({inspectedCandidates.length})
              </span>
              <button
                type="button"
                onClick={() => setInspectCategory(null)}
                aria-label="Close envelope candidates"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#CBD3E3] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {inspectedCandidates.map((c) => {
                const isConfirmed = inspectedSummary.confirmedCardId === c.id;
                return (
                  <span
                    key={c.id}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                      isConfirmed
                        ? 'bg-[#10B981]/25 border-[#34D399] text-[#ECFDF5] font-bold'
                        : 'bg-[#2E374B] border-[#4A5775] text-[#FCFBF7]'
                    }`}
                  >
                    {isConfirmed ? `★ ${c.name}` : c.name}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
