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
                ? 'ready-accuse-glow bg-[#223A34]/96 border-[#EAC14D]'
                : 'bg-[#2C3447]/96 border-[#34D399]'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                  isEnvelope
                    ? 'bg-[#EAC14D]/25 text-[#F5D36C]'
                    : 'bg-[#10B981]/25 text-[#6EE7B7]'
                }`}
              >
                {isEnvelope ? (
                  <Award className="w-4 h-4" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-[#FCFBF7]">
                  {toast.title}
                </div>
                <div className="text-xs text-[#E6ECF5] leading-snug">
                  {toast.explanation}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss deduction notification"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#CBD3E3] hover:text-white shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
