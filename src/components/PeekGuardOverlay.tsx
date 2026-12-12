import React from 'react';
import { Eye, LockKeyhole } from 'lucide-react';

interface PeekGuardOverlayProps {
  onUnlock: () => void;
}

export const PeekGuardOverlay: React.FC<PeekGuardOverlayProps> = ({ onUnlock }) => {
  return (
    <div className="fixed inset-0 z-[60] bg-[#111318]/96 backdrop-blur-2xl flex flex-col items-center justify-between px-6 py-12 text-center safe-pt safe-pb">
      <div className="text-[11px] font-mono-grid uppercase tracking-[0.25em] text-[#D4AF37]/80 pt-4">
        Tudor Mansion • Peek Guard Active
      </div>

      <div className="max-w-xs space-y-4">
        <div className="w-20 h-20 rounded-3xl bg-[#1A1D24] border-2 border-[#D4AF37]/60 shadow-[0_0_32px_rgba(212,175,55,0.22)] flex items-center justify-center mx-auto">
          <LockKeyhole className="w-9 h-9 text-[#D4AF37]" />
        </div>
        <h2 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#F7F3E8]">
          Confidential Case File
        </h2>
        <p className="text-xs sm:text-sm text-[#949BA8] leading-relaxed">
          Your detective grid and Confidential Envelope deductions are hidden from
          curious eyes at the table.
        </p>
      </div>

      <div className="w-full max-w-xs">
        <button
          type="button"
          onClick={onUnlock}
          className="w-full min-h-[56px] rounded-2xl bg-gradient-to-r from-[#C89E2B] via-[#D4AF37] to-[#E5C453] text-[#111318] font-bold text-base flex items-center justify-center gap-2 shadow-[0_6px_26px_rgba(212,175,55,0.3)] active:scale-95 transition"
        >
          <Eye className="w-5 h-5" />
          Tap to Reveal Notebook
        </button>
      </div>
    </div>
  );
};
