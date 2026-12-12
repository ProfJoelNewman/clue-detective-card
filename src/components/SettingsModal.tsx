import React, { useState } from 'react';
import {
  AlertTriangle,
  MousePointerClick,
  QrCode,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';

interface SettingsModalProps {
  quickTapCycle: boolean;
  onToggleQuickTapCycle: () => void;
  onOpenSetupEditor: () => void;
  onOpenShareInstall: () => void;
  onNewGameKeepPlayers: () => void;
  onFullReset: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  quickTapCycle,
  onToggleQuickTapCycle,
  onOpenSetupEditor,
  onOpenShareInstall,
  onNewGameKeepPlayers,
  onFullReset,
  onClose,
}) => {
  const [confirmAction, setConfirmAction] = useState<'keep-players' | 'full-reset' | null>(
    null,
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#2C3447] border-t sm:border border-[#EAC14D]/60 rounded-t-3xl sm:rounded-3xl p-4 space-y-3.5 safe-pb shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif-editorial text-xl font-bold text-[#FCFBF7]">
              Table Options &amp; Reset
            </h2>
            <p className="text-xs text-[#CBD3E3]">
              All progress auto-saves locally and works offline
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close options"
            className="w-11 h-11 rounded-xl bg-[#222836] border border-[#44506B] flex items-center justify-center text-[#CBD3E3]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Share QR Code & Install PWA */}
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenShareInstall();
          }}
          className="w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl bg-[#222836] border border-[#EAC14D]/60 flex items-center gap-3 text-left hover:bg-[#272F41] transition"
        >
          <div className="w-10 h-10 rounded-xl bg-[#EAC14D]/22 border border-[#EAC14D]/60 flex items-center justify-center text-[#EAC14D] shrink-0">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-[#FCFBF7]">
              Share QR Code &amp; Install Phone App
            </div>
            <div className="text-xs text-[#CBD3E3]">
              Show scannable QR code, save QR image, or install full-screen PWA
            </div>
          </div>
        </button>

        {/* Cell Interaction Mode */}
        <button
          type="button"
          onClick={onToggleQuickTapCycle}
          className="w-full min-h-[54px] p-3 rounded-2xl bg-[#222836] border border-[#44506B] flex items-center justify-between gap-3 text-left hover:border-[#EAC14D]/55 transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#2C3447] border border-[#4A5775] flex items-center justify-center text-[#EAC14D] shrink-0">
              <MousePointerClick className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#FCFBF7]">
                1-Tap Cell Cycle Mode
              </div>
              <div className="text-xs text-[#CBD3E3] truncate">
                {quickTapCycle
                  ? 'Active: Tapping cycles ❌ → ✅ → ❓ → Blank'
                  : 'Off: Tapping opens quick-picker drawer'}
              </div>
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full font-mono-grid text-[11px] font-bold ${
              quickTapCycle
                ? 'bg-[#10B981]/25 text-[#6EE7B7]'
                : 'bg-[#2C3447] text-[#CBD3E3]'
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
          className="w-full min-h-[52px] px-3.5 py-2.5 rounded-2xl bg-[#222836] border border-[#44506B] flex items-center gap-3 text-left hover:border-[#EAC14D]/55 transition"
        >
          <SlidersHorizontal className="w-5 h-5 text-[#EAC14D] shrink-0" />
          <div>
            <div className="text-sm font-bold text-[#FCFBF7]">
              Game Setup &amp; Custom Deck
            </div>
            <div className="text-xs text-[#CBD3E3]">
              Review players, edition (Classic / Modern), or deal new hand
            </div>
          </div>
        </button>

        {/* Reset Controls Tucked Behind Explicit Confirmation */}
        {confirmAction === null ? (
          <div className="pt-2 border-t border-[#44506B] grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmAction('keep-players')}
              className="min-h-[48px] px-3 rounded-xl bg-[#222836] border border-[#EAC14D]/60 text-[#F5D36C] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#EAC14D]/15 transition"
            >
              <RefreshCw className="w-4 h-4" />
              New Game (Keep Players)
            </button>

            <button
              type="button"
              onClick={() => setConfirmAction('full-reset')}
              className="min-h-[48px] px-3 rounded-xl bg-[#DC2626]/22 border border-[#F87171]/70 text-[#FEE2E2] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#DC2626]/35 transition"
            >
              <Trash2 className="w-4 h-4" />
              Full Reset
            </button>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#DC2626]/25 border border-[#FCA5A5] p-3.5 space-y-3">
            <div className="flex items-start gap-2.5 text-xs text-[#FEE2E2]">
              <AlertTriangle className="w-5 h-5 text-[#FCA5A5] shrink-0" />
              <div>
                <div className="font-bold text-sm text-white">
                  {confirmAction === 'keep-players'
                    ? 'Start New Game with Same Players?'
                    : 'Erase All Players & Game Data?'}
                </div>
                <p className="mt-0.5 leading-relaxed">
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
                className="min-h-[44px] rounded-xl bg-[#222836] border border-[#44506B] text-xs font-bold text-[#FCFBF7]"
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
                className="min-h-[44px] rounded-xl bg-[#DC2626] text-white text-xs font-extrabold"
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
