import React from 'react';
import { Award, Sparkles, X } from 'lucide-react';
import type { ToastNotice } from '../store/useClueGame';

interface DeductionToastStackProps {
  toasts: ToastNotice[];
  onDismiss: (id: string) => void;
}

export const DeductionToastStack: React.FC<DeductionToastStackProps> = ({
  toasts,
  onDismiss,
}) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-[84px] inset-x-3 z-40 max-w-md mx-auto space-y-2 pointer-events-none"
    >
      {toasts.map((toast) => {
        const isEnvelope = toast.kind === 'envelope-solved';
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-2xl border px-3.5 py-2.5 shadow-2xl backdrop-blur-md flex items-start justify-between gap-2.5 ${
              isEnvelope
                ? 'ready-accuse-glow bg-[#16231F]/95 border-[#D4AF37]'
                : 'bg-[#1A1D24]/95 border-[#10B981]/70'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                  isEnvelope
                    ? 'bg-[#D4AF37]/20 text-[#D4AF37]'
                    : 'bg-[#10B981]/20 text-[#10B981]'
                }`}
              >
                {isEnvelope ? (
                  <Award className="w-4 h-4" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-[#F7F3E8]">
                  {toast.title}
                </div>
                <div className="text-[11px] text-[#C8C2B4] leading-snug">
                  {toast.explanation}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss deduction notification"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#949BA8] hover:text-white shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
