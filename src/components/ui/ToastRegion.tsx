import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STUDIO_EASE } from './MotionPrimitives';

export function ToastRegion() {
  const { toasts, dismissToast } = useApp();

  return (
    <div
      className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-[130] flex flex-col gap-2.5 pointer-events-none max-w-sm w-[calc(100%-2rem)] sm:w-auto"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const accentText =
            toast.tone === 'lime'
              ? 'text-[#D6FF69]'
              : toast.tone === 'teal'
                ? 'text-[#48CBB4]'
                : toast.tone === 'brand'
                  ? 'text-[#F04452]'
                  : 'text-[#F6F5F2]';

          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.22, ease: STUDIO_EASE }}
              className="pointer-events-auto flex items-start gap-3 rounded-xl bg-[#22252B] border border-[#F6F5F2]/14 px-4 py-3 shadow-xl"
            >
              {toast.tone === 'neutral' ? (
                <Info className={`h-4 w-4 shrink-0 mt-0.5 ${accentText}`} />
              ) : (
                <CheckCircle2 className={`h-4 w-4 shrink-0 mt-0.5 ${accentText}`} />
              )}
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-[#F6F5F2] leading-snug">
                  {toast.title}
                </div>
                {toast.detail && (
                  <div className="text-xs text-[#A5A8B0] mt-0.5 truncate">{toast.detail}</div>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="text-[#A5A8B0] hover:text-[#F6F5F2] p-0.5 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
