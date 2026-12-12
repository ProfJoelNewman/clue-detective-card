import React from 'react';
import { EyeOff, Redo2, Settings, Undo2 } from 'lucide-react';

interface TopBarProps {
  turnCount: number;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onActivatePeekGuard: () => void;
  onOpenSettings: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  turnCount,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onActivatePeekGuard,
  onOpenSettings,
}) => {
  return (
    <header className="shrink-0 bg-[#14171F] border-b border-[#2B303E] px-3 safe-pt">
      <div className="h-[52px] flex items-center justify-between gap-2 max-w-4xl mx-auto">
        {/* Title & Turn Counter */}
        <div className="min-w-0 flex items-center gap-2">
          <div className="w-2 h-6 rounded-full bg-gradient-to-b from-[#E5C453] to-[#9A7B1C] shrink-0" />
          <div className="min-w-0">
            <h1 className="font-serif-editorial text-base sm:text-lg font-bold leading-tight text-[#F7F3E8] truncate">
              Clue Detective
            </h1>
            <div className="font-mono-grid text-[10px] text-[#949BA8] tracking-wider uppercase">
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
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#F3EFE6] hover:bg-[#222631] disabled:opacity-30 transition"
          >
            <Undo2 className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo action"
            title="Redo"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#F3EFE6] hover:bg-[#222631] disabled:opacity-30 transition"
          >
            <Redo2 className="w-5 h-5" />
          </button>

          {/* Privacy Screen ("Peek Guard") */}
          <button
            type="button"
            onClick={onActivatePeekGuard}
            aria-label="Activate Peek Guard privacy screen"
            title="Peek Guard (Hide Screen)"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#1A1D24] border border-[#D4AF37]/35 flex items-center justify-center text-[#D4AF37] hover:bg-[#D4AF37]/15 active:scale-95 transition"
          >
            <EyeOff className="w-5 h-5" />
          </button>

          {/* Settings & Reset Drawer */}
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Game options and reset menu"
            title="Options & Reset"
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[#C8C2B4] hover:bg-[#222631] transition"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};
