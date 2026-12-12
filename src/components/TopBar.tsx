import React from 'react';
import { Download, EyeOff, QrCode, Redo2, Settings, Undo2 } from 'lucide-react';

interface TopBarProps {
  turnCount: number;
  canUndo: boolean;
  canRedo: boolean;
  canNativeInstall: boolean;
  isInstalled: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onOpenShareInstall: () => void;
  onActivatePeekGuard: () => void;
  onOpenSettings: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  turnCount,
  canUndo,
  canRedo,
  canNativeInstall,
  isInstalled,
  onUndo,
  onRedo,
  onOpenShareInstall,
  onActivatePeekGuard,
  onOpenSettings,
}) => {
  return (
    <header className="shrink-0 bg-[#272F41] border-b border-[#44506B] px-3 safe-pt">
      <div className="h-[54px] flex items-center justify-between gap-2 max-w-4xl mx-auto">
        {/* Title & Turn Counter */}
        <div className="min-w-0 flex items-center gap-2">
          <div className="w-2 h-6 rounded-full bg-gradient-to-b from-[#F5D36C] to-[#C89B28] shrink-0" />
          <div className="min-w-0">
            <h1 className="font-serif-editorial text-base sm:text-lg font-bold leading-tight text-[#FCFBF7] whitespace-nowrap">
              <span className="sm:hidden">Clue Card</span>
              <span className="hidden sm:inline">Clue Detective</span>
            </h1>
            <div className="font-mono-grid text-[11px] text-[#CBD3E3] tracking-wider uppercase">
              {turnCount === 0
                ? 'Case Ready'
                : `${turnCount} Turn${turnCount === 1 ? '' : 's'} Logged`}
            </div>
          </div>
        </div>

        {/* Ergonomic 44px Action Controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo last action"
            title="Undo"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#FCFBF7] hover:bg-[#343E54] disabled:opacity-35 transition"
          >
            <Undo2 className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo action"
            title="Redo"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#FCFBF7] hover:bg-[#343E54] disabled:opacity-35 transition"
          >
            <Redo2 className="w-5 h-5" />
          </button>

          {/* QR Share & PWA Install Button */}
          <button
            type="button"
            onClick={onOpenShareInstall}
            aria-label="Share QR code or install app"
            title="QR Code & Install App"
            className={`min-h-[44px] rounded-xl border flex items-center justify-center gap-1.5 px-2.5 active:scale-95 transition ${
              canNativeInstall && !isInstalled
                ? 'bg-[#EAC14D]/22 border-[#EAC14D] text-[#FDE68A]'
                : 'bg-[#2E374B] border-[#4A5775] text-[#FCFBF7] hover:border-[#EAC14D]/60'
            }`}
          >
            {canNativeInstall && !isInstalled ? (
              <>
                <Download className="w-4 h-4 text-[#EAC14D]" />
                <span className="hidden sm:inline text-xs font-bold text-[#EAC14D]">
                  Install
                </span>
              </>
            ) : (
              <QrCode className="w-5 h-5 text-[#EAC14D]" />
            )}
          </button>

          {/* Privacy Screen ("Peek Guard") */}
          <button
            type="button"
            onClick={onActivatePeekGuard}
            aria-label="Activate Peek Guard privacy screen"
            title="Peek Guard (Hide Screen)"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#2E374B] border border-[#EAC14D]/50 flex items-center justify-center text-[#EAC14D] hover:bg-[#EAC14D]/20 active:scale-95 transition"
          >
            <EyeOff className="w-5 h-5" />
          </button>

          {/* Settings & Reset Drawer */}
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Game options and reset menu"
            title="Options & Reset"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#DCE2EE] hover:bg-[#343E54] transition"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};
