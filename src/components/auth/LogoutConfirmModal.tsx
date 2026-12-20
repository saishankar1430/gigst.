import { AnimatePresence, motion } from 'framer-motion';
import { LogOut, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { STUDIO_EASE } from '../ui/MotionPrimitives';

interface LogoutConfirmModalProps {
  open: boolean;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function LogoutConfirmModal({
  open,
  busy = false,
  onCancel,
  onConfirm,
}: LogoutConfirmModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={busy ? undefined : onCancel}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.18, ease: STUDIO_EASE }}
            className="relative z-10 w-full max-w-md rounded-2xl bg-[#16181D] border border-[#F6F5F2]/14 p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-xl bg-[#F04452]/15 border border-[#F04452]/35 flex items-center justify-center text-[#F04452]">
                  <LogOut className="h-5 w-5" />
                </span>
                <div>
                  <h2
                    id="logout-modal-title"
                    className="font-display text-lg font-bold text-[#F6F5F2]"
                  >
                    Log out of GigST?
                  </h2>
                  <p className="text-xs text-[#A5A8B0]">You will be signed out of this device.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCancel}
                disabled={busy}
                aria-label="Cancel logout"
                className="h-8 w-8 rounded-full inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm text-[#D6D8DF] leading-relaxed">
              Your saved profile, applications, squads, and earnings remain safe in your
              GigST account. Signing out clears temporary session data and locks protected
              pages until you log back in.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button variant="ghost" size="sm" onClick={onCancel} disabled={busy}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={onConfirm} disabled={busy}>
                <LogOut className="h-3.5 w-3.5" />
                <span>{busy ? 'Signing out…' : 'Confirm Log Out'}</span>
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
