import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Flag, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { submitGigReport, type ReportReason } from '../../services/firestoreService';
import { Button } from '../ui/Button';
import { STUDIO_EASE } from '../ui/MotionPrimitives';

const REPORT_REASONS: ReportReason[] = [
  'Unpaid or fake gig',
  'Application fee requested',
  'Misleading scope',
  'Harassment or unsafe request',
  'Other',
];

interface ReportGigModalProps {
  open: boolean;
  gigId: string;
  gigTitle: string;
  providerId: string;
  onClose: () => void;
}

export function ReportGigModal({
  open,
  gigId,
  gigTitle,
  providerId,
  onClose,
}: ReportGigModalProps) {
  const { user } = useAuth();
  const [reason, setReason] = useState<ReportReason>('Misleading scope');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      setError('Please sign in to submit a safety report.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await submitGigReport({
        gigId,
        gigTitle,
        providerId,
        reporterUid: user.uid,
        reason,
        details,
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit report.');
    } finally {
      setBusy(false);
    }
  };

  const resetAndClose = () => {
    setDone(false);
    setDetails('');
    setError('');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[125] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-gig-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={resetAndClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.18, ease: STUDIO_EASE }}
            className="relative z-10 w-full max-w-md rounded-2xl bg-[#16181D] border border-[#F6F5F2]/14 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Flag className="h-5 w-5 text-[#F04452]" />
                <h2 id="report-gig-title" className="font-display text-lg font-bold text-[#F6F5F2]">
                  Report suspicious gig
                </h2>
              </div>
              <button
                type="button"
                onClick={resetAndClose}
                aria-label="Close report modal"
                className="h-8 w-8 rounded-full inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {done ? (
              <div className="space-y-4 py-2">
                <div className="flex items-start gap-2.5 rounded-xl bg-[#48C78E]/12 border border-[#48C78E]/35 p-3.5 text-xs text-[#48C78E]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    Report logged for <strong>{gigTitle}</strong>. Thank you for keeping GigST
                    safe for students. Never pay any application fee or send free trial work.
                  </span>
                </div>
                <Button variant="outline" size="sm" className="w-full" onClick={resetAndClose}>
                  Close
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <p className="text-xs text-[#A5A8B0]">
                  Reporting: <span className="text-[#F6F5F2] font-medium">{gigTitle}</span>
                </p>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#D6D8DF]" htmlFor="report-reason">
                    Reason
                  </label>
                  <select
                    id="report-reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value as ReportReason)}
                    className="w-full h-11 px-3 rounded-xl bg-[#101114] border border-[#F6F5F2]/12 text-sm text-[#F6F5F2] focus:border-[#F04452] focus:outline-none"
                  >
                    {REPORT_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#D6D8DF]" htmlFor="report-details">
                    Details (optional)
                  </label>
                  <textarea
                    id="report-details"
                    rows={3}
                    maxLength={1000}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Share what looked suspicious or unsafe…"
                    className="w-full p-3 rounded-xl bg-[#101114] border border-[#F6F5F2]/12 text-sm text-[#F6F5F2] focus:border-[#F04452] focus:outline-none"
                  />
                </div>

                {error && (
                  <div className="flex items-start gap-2 text-xs text-[#F48A93]">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2">
                  <Button type="button" variant="ghost" size="sm" onClick={resetAndClose}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="sm" disabled={busy}>
                    {busy ? 'Submitting…' : 'Submit report'}
                  </Button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
