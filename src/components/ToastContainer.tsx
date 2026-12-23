import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, ExternalLink, Info, Sparkles, X, XCircle } from 'lucide-react';
import { useNanoSwap } from '../context/NanoSwapContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast, explorerTxUrl } = useNanoSwap();

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 w-full max-w-sm px-4 sm:px-0 pointer-events-none">
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => {
          const palette = {
            success: {
              border: 'border-[#00F5D4]/45',
              icon: <CheckCircle2 className="w-5 h-5 text-[#00F5D4] shrink-0" />,
              glow: 'shadow-[0_0_24px_-6px_rgba(0,245,212,0.45)]',
            },
            whale: {
              border: 'border-[#FFBE0B]/70',
              icon: <Sparkles className="w-5 h-5 text-[#FFBE0B] shrink-0" />,
              glow: 'shadow-[0_0_28px_-4px_rgba(255,190,11,0.55)]',
            },
            info: {
              border: 'border-sky-400/40',
              icon: <Info className="w-5 h-5 text-sky-400 shrink-0" />,
              glow: 'shadow-[0_0_24px_-6px_rgba(56,189,248,0.35)]',
            },
            warning: {
              border: 'border-[#FFBE0B]/45',
              icon: <AlertTriangle className="w-5 h-5 text-[#FFBE0B] shrink-0" />,
              glow: 'shadow-[0_0_24px_-6px_rgba(255,190,11,0.35)]',
            },
            error: {
              border: 'border-rose-500/45',
              icon: <XCircle className="w-5 h-5 text-rose-400 shrink-0" />,
              glow: 'shadow-[0_0_24px_-6px_rgba(244,63,94,0.4)]',
            },
          }[toast.variant];

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 40, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.94 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className={`pointer-events-auto rounded-2xl bg-[#070C15]/95 backdrop-blur-xl border ${palette.border} ${palette.glow} p-4`}
            >
              <div className="flex items-start gap-3">
                {palette.icon}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white leading-snug">{toast.title}</p>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">{toast.description}</p>
                  {toast.txHash && (
                    <a
                      href={explorerTxUrl(toast.txHash)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-mono-num text-[#00F5D4] hover:underline mt-2"
                    >
                      View on BscScan ({toast.txHash.slice(0, 10)}...)
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <button
                  onClick={() => dismissToast(toast.id)}
                  className="text-slate-400 hover:text-white transition-colors p-0.5"
                  aria-label="Dismiss notification"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
