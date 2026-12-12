import React from 'react';
import { Eye, LockKeyhole } from 'lucide-react';

interface PeekGuardOverlayProps {
  onUnlock: () => void;
}

export const PeekGuardOverlay: React.FC<PeekGuardOverlayProps> = ({ onUnlock }) => {
  return (
    <div className="fixed inset-0 z-[60] bg-[#1E2433]/96 backdrop-blur-2xl flex flex-col items-center justify-between px-6 py-12 text-center safe-pt safe-pb">
      <div className="text-xs font-mono-grid font-bold uppercase tracking-[0.22em] text-[#F5D36C] pt-4">
        Tudor Mansion • Peek Guard Active
      </div>

      <div className="max-w-xs space-y-4">
        <div className="w-20 h-20 rounded-3xl bg-[#2C3447] border-2 border-[#EAC14D] shadow-[0_0_32px_rgba(234,193,77,0.28)] flex items-center justify-center mx-auto">
          <LockKeyhole className="w-9 h-9 text-[#EAC14D]" />
        </div>
        <h2 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#FCFBF7]">
          Confidential Case File
        </h2>
        <p className="text-xs sm:text-sm text-[#DCE2EE] leading-relaxed">
          Your detective grid and Confidential Envelope deductions are hidden from
          curious eyes at the table.
        </p>
      </div>

      <div className="w-full max-w-xs">
        <button
          type="button"
          onClick={onUnlock}
          className="w-full min-h-[56px] rounded-2xl bg-gradient-to-r from-[#D4A734] via-[#EAC14D] to-[#F5D36C] text-[#171C26] font-extrabold text-base flex items-center justify-center gap-2 shadow-[0_6px_26px_rgba(234,193,77,0.34)] active:scale-95 transition"
        >
          <Eye className="w-5 h-5" />
          Tap to Reveal Notebook
        </button>
      </div>
    </div>
  );
};
