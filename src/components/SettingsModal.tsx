import React, { useState } from 'react';
import {
  AlertTriangle,
  MousePointerClick,
  RefreshCw,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';

interface SettingsModalProps {
  quickTapCycle: boolean;
  onToggleQuickTapCycle: () => void;
  onOpenSetupEditor: () => void;
  onNewGameKeepPlayers: () => void;
  onFullReset: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  quickTapCycle,
  onToggleQuickTapCycle,
  onOpenSetupEditor,
  onNewGameKeepPlayers,
  onFullReset,
  onClose,
}) => {
  const [confirmAction, setConfirmAction] = useState<'keep-players' | 'full-reset' | null>(
    null,
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#1A1D24] border-t sm:border border-[#D4AF37]/40 rounded-t-3xl sm:rounded-3xl p-4 space-y-4 safe-pb shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif-editorial text-xl font-bold text-[#F7F3E8]">
              Table Options &amp; Reset
            </h2>
            <p className="text-xs text-[#949BA8]">
              All progress auto-saves locally on your device
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close options"
            className="w-11 h-11 rounded-xl bg-[#111318] border border-[#2B303E] flex items-center justify-center text-[#949BA8]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cell Interaction Mode */}
        <button
          type="button"
          onClick={onToggleQuickTapCycle}
          className="w-full min-h-[56px] p-3 rounded-2xl bg-[#111318] border border-[#2B303E] flex items-center justify-between gap-3 text-left hover:border-[#D4AF37]/40 transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center text-[#D4AF37] shrink-0">
              <MousePointerClick className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#F3EFE6]">
                1-Tap Cell Cycle Mode
              </div>
              <div className="text-[11px] text-[#949BA8] truncate">
                {quickTapCycle
                  ? 'Active: Tapping cycles ❌ → ✅ → ❓ → Blank'
                  : 'Off: Tapping opens quick-picker drawer'}
              </div>
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full font-mono-grid text-[10px] font-bold ${
              quickTapCycle
                ? 'bg-[#10B981]/20 text-[#10B981]'
                : 'bg-[#1A1D24] text-[#949BA8]'
            }`}
          >
            {quickTapCycle ? 'ON' : 'OFF'}
          </span>
        </button>

        {/* Setup / Deck View */}
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenSetupEditor();
          }}
          className="w-full min-h-[52px] px-3.5 py-2.5 rounded-2xl bg-[#111318] border border-[#2B303E] flex items-center gap-3 text-left hover:border-[#D4AF37]/40 transition"
        >
          <SlidersHorizontal className="w-5 h-5 text-[#D4AF37] shrink-0" />
          <div>
            <div className="text-sm font-semibold text-[#F3EFE6]">
              Game Setup &amp; Custom Deck
            </div>
            <div className="text-[11px] text-[#949BA8]">
              Review players, edition (Classic / Modern), or deal new hand
            </div>
          </div>
        </button>

        {/* Add to Home Screen PWA Tip */}
        <div className="rounded-2xl bg-[#111318] border border-[#2B303E] p-3 flex items-start gap-3">
          <Smartphone className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
          <div className="text-xs text-[#949BA8] space-y-0.5">
            <div className="font-semibold text-[#F3EFE6]">Install Full-Screen App</div>
            <p className="leading-relaxed">
              On iPhone Safari tap <strong>Share → Add to Home Screen</strong>. On
              Android Chrome tap <strong>⋮ → Add to Home screen / Install app</strong>.
            </p>
          </div>
        </div>

        {/* Reset Controls Tucked Behind Explicit Confirmation */}
        {confirmAction === null ? (
          <div className="pt-1 border-t border-[#2B303E] grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmAction('keep-players')}
              className="min-h-[48px] px-3 rounded-xl bg-[#111318] border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#D4AF37]/10 transition"
            >
              <RefreshCw className="w-4 h-4" />
              New Game (Keep Players)
            </button>

            <button
              type="button"
              onClick={() => setConfirmAction('full-reset')}
              className="min-h-[48px] px-3 rounded-xl bg-[#B91C1C]/15 border border-[#B91C1C]/50 text-[#FCA5A5] text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#B91C1C]/25 transition"
            >
              <Trash2 className="w-4 h-4" />
              Full Reset
            </button>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#B91C1C]/18 border border-[#F87171] p-3.5 space-y-3">
            <div className="flex items-start gap-2.5 text-xs text-[#FECACA]">
              <AlertTriangle className="w-5 h-5 text-[#F87171] shrink-0" />
              <div>
                <div className="font-bold text-sm text-white">
                  {confirmAction === 'keep-players'
                    ? 'Start New Game with Same Players?'
                    : 'Erase All Players & Game Data?'}
                </div>
                <p className="mt-0.5">
                  {confirmAction === 'keep-players'
                    ? 'Clears the current grid, clues, and turn log while keeping your player roster and edition ready for the next round.'
                    : 'Resets players, custom card names, grid marks, and turn history back to factory defaults.'}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="min-h-[44px] rounded-xl bg-[#111318] border border-[#2B303E] text-xs font-semibold text-[#F3EFE6]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmAction === 'keep-players') {
                    onNewGameKeepPlayers();
                  } else {
                    onFullReset();
                  }
                  onClose();
                }}
                className="min-h-[44px] rounded-xl bg-[#B91C1C] text-white text-xs font-bold"
              >
                {confirmAction === 'keep-players' ? 'Yes, New Round' : 'Yes, Full Reset'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
