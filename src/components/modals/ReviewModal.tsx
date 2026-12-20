import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Star, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import type { ReviewDimensions, SharedReview } from '../../types/gigst';
import { Button } from '../ui/Button';
import { STUDIO_EASE } from '../ui/MotionPrimitives';

interface ReviewModalProps {
  open: boolean;
  onClose: () => void;
  direction: SharedReview['direction'];
  applicationId: string;
  gigTitle: string;
  targetName: string;
  payout: number;
}

const DIMENSION_LABELS: Record<
  keyof ReviewDimensions,
  { label: string; providerPrompt: string; studentPrompt: string }
> = {
  workQuality: {
    label: 'Work quality',
    providerPrompt: 'Accuracy, polish, and brief adherence of the final deliverable.',
    studentPrompt: 'Clarity of the brief, deliverables, and feedback.',
  },
  deadlineAdherence: {
    label: 'Deadline adherence',
    providerPrompt: 'Delivered within the agreed timeline.',
    studentPrompt: 'Timely review, approvals, and simulated payout speed.',
  },
  communication: {
    label: 'Communication',
    providerPrompt: 'Responsiveness and clarity on revisions or questions.',
    studentPrompt: 'Prompt replies and constructive revision notes.',
  },
  professionalism: {
    label: 'Professionalism',
    providerPrompt: 'Handoff quality, respect for scope, and readiness.',
    studentPrompt: 'Fair scope, respect for revision limits, and transparency.',
  },
};

export function ReviewModal({
  open,
  onClose,
  direction,
  applicationId,
  gigTitle,
  targetName,
  payout,
}: ReviewModalProps) {
  const { submitReview } = useApp();
  const [dimensions, setDimensions] = useState<ReviewDimensions>({
    workQuality: 5,
    deadlineAdherence: 5,
    communication: 5,
    professionalism: 5,
  });
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setDimensions({
        workQuality: 5,
        deadlineAdherence: 5,
        communication: 5,
        professionalism: 5,
      });
      setComment('');
      setError('');
    }
  }, [open, applicationId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const overall = (
    (dimensions.workQuality +
      dimensions.deadlineAdherence +
      dimensions.communication +
      dimensions.professionalism) /
    4
  ).toFixed(1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const result = submitReview({
      direction,
      applicationId,
      dimensions,
      comment,
    });
    if (!result.ok) {
      setError(result.reason || 'Could not submit review.');
      return;
    }
    onClose();
  };

  const isProviderToStudent = direction === 'provider_to_student';

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: STUDIO_EASE }}
            className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#191B20] border border-[#F6F5F2]/12 shadow-2xl p-6"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#F6F5F2]/8">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#48CBB4] mb-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Completed gig · Verified feedback</span>
                </div>
                <h2
                  id="review-modal-title"
                  className="font-display text-lg font-semibold text-[#F6F5F2]"
                >
                  {isProviderToStudent
                    ? `Review ${targetName}`
                    : `Rate ${targetName}`}
                </h2>
                <p className="text-xs text-[#A5A8B0] mt-1 truncate">
                  {gigTitle} · ₹{payout.toLocaleString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close review modal"
                className="h-9 w-9 rounded-lg inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] hover:bg-[#22252B] cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="py-5 space-y-5">
              {(Object.keys(DIMENSION_LABELS) as Array<keyof ReviewDimensions>).map(
                (key) => {
                  const meta = DIMENSION_LABELS[key];
                  const val = dimensions[key];
                  return (
                    <div key={key} className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-medium text-[#F6F5F2]">
                            {meta.label}
                          </div>
                          <div className="text-[11px] text-[#6E727D]">
                            {isProviderToStudent
                              ? meta.providerPrompt
                              : meta.studentPrompt}
                          </div>
                        </div>
                        <span className="font-mono font-tabular text-sm font-semibold text-[#D6FF69] shrink-0">
                          {val}.0
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-2">
                        {[1, 2, 3, 4, 5].map((score) => {
                          const active = score <= val;
                          return (
                            <button
                              key={score}
                              type="button"
                              onClick={() =>
                                setDimensions((prev) => ({ ...prev, [key]: score }))
                              }
                              aria-label={`${meta.label}: ${score} out of 5`}
                              className={`h-10 rounded-lg border flex items-center justify-center gap-1 text-xs font-mono font-semibold transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#D6FF69]/14 border-[#D6FF69]/45 text-[#D6FF69]'
                                  : 'bg-[#101114] border-[#F6F5F2]/8 text-[#6E727D] hover:text-[#F6F5F2] hover:border-[#F6F5F2]/18'
                              }`}
                            >
                              <Star
                                className={`h-3.5 w-3.5 ${
                                  active ? 'fill-[#D6FF69] text-[#D6FF69]' : ''
                                }`}
                              />
                              <span>{score}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                },
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="review-comment"
                  className="block text-sm font-medium text-[#F6F5F2]"
                >
                  Written comment{' '}
                  <span className="text-xs font-normal text-[#6E727D]">(optional)</span>
                </label>
                <textarea
                  id="review-comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={3}
                  placeholder={
                    isProviderToStudent
                      ? 'Highlight strengths in deliverable quality, timing, or collaboration...'
                      : 'Share how clear the brief, feedback, and payout experience felt...'
                  }
                  className="w-full rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3.5 py-2.5 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:outline-none focus:border-[#48CBB4]/60 resize-none"
                />
              </div>

              {error && (
                <p className="text-xs text-[#F48A93] bg-[#F04452]/10 border border-[#F04452]/25 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-[#F6F5F2]/8 flex items-center justify-between gap-4">
              <div>
                <div className="text-[11px] text-[#6E727D]">Overall average</div>
                <div className="font-mono font-tabular text-xl font-bold text-[#F6F5F2]">
                  {overall} <span className="text-xs font-normal text-[#A5A8B0]">/ 5.0</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" variant="teal" size="sm">
                  Submit review
                </Button>
              </div>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}
