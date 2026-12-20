import { motion } from 'framer-motion';
import { ArrowUpRight, CheckCircle2, Play, Star, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { ApplicationRecord, ApplicationStatus } from '../../types/gigst';
import { formatINR } from '../../utils/matching';
import { getApplicationStatusMeta } from '../../utils/status';
import { Button } from '../ui/Button';
import { STUDIO_EASE } from '../ui/MotionPrimitives';

const ACTIVE_STEPS: { status: ApplicationStatus; label: string }[] = [
  { status: 'Selected', label: 'Selected' },
  { status: 'In Progress', label: 'Working' },
  { status: 'Submitted', label: 'In review' },
  { status: 'Approved', label: 'Approved' },
];

function getActiveStepIndex(status: ApplicationStatus): number {
  if (status === 'Selected') return 0;
  if (status === 'In Progress' || status === 'Revision Requested') return 1;
  if (status === 'Submitted') return 2;
  if (status === 'Approved' || status === 'Paid') return 3;
  return -1;
}

interface ApplicationStatusCardProps {
  application: ApplicationRecord;
  onOpenDetails: (application: ApplicationRecord) => void;
  onOpenSubmission: (application: ApplicationRecord) => void;
  onRateProvider?: (application: ApplicationRecord) => void;
  alreadyReviewed?: boolean;
}

export function ApplicationStatusCard({
  application,
  onOpenDetails,
  onOpenSubmission,
  onRateProvider,
  alreadyReviewed = false,
}: ApplicationStatusCardProps) {
  const { startWork } = useApp();
  const meta = getApplicationStatusMeta(application.status, { context: 'student' });
  const stepIndex = getActiveStepIndex(application.status);
  const showActiveSteps =
    application.status === 'Selected' ||
    application.status === 'In Progress' ||
    application.status === 'Revision Requested' ||
    application.status === 'Submitted';

  const canSubmit =
    application.status === 'Selected' ||
    application.status === 'In Progress' ||
    application.status === 'Revision Requested';

  return (
    <motion.article
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18, ease: STUDIO_EASE }}
      className={`rounded-2xl bg-[#191B20] border p-5 sm:p-6 transition-colors ${
        application.status === 'Revision Requested'
          ? 'border-[#F5B441]/35 hover:border-[#F5B441]/55'
          : 'border-[#F6F5F2]/8 hover:border-[#F6F5F2]/18'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${meta.pillClass}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
            {meta.label}
          </span>

          <h3 className="mt-2.5 font-display text-lg font-semibold text-[#F6F5F2] leading-snug">
            {application.gigTitle}
          </h3>
          <p className="text-xs text-[#A5A8B0] mt-1">
            {application.providerName} · Due {application.deadlineLabel}
          </p>
        </div>

        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2.5 shrink-0">
          <div className="font-mono font-tabular text-xl font-semibold text-[#F6F5F2]">
            {formatINR(application.payment)}
          </div>
          <div className="flex items-center gap-2">
            {application.status === 'Selected' && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => startWork(application.id)}
              >
                <Play className="h-3.5 w-3.5" />
                <span>Start</span>
              </Button>
            )}
            {canSubmit && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => onOpenSubmission(application)}
              >
                <Upload className="h-3.5 w-3.5" />
                <span>
                  {application.status === 'Revision Requested' ? 'Resubmit' : 'Submit work'}
                </span>
              </Button>
            )}
            {(application.status === 'Approved' || application.status === 'Paid') &&
              onRateProvider &&
              (alreadyReviewed ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#48C78E] px-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Rated</span>
                </span>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onRateProvider(application)}
                >
                  <Star className="h-3.5 w-3.5" />
                  <span>Rate</span>
                </Button>
              ))}
            <button
              type="button"
              onClick={() =>
                application.submission ? onOpenSubmission(application) : onOpenDetails(application)
              }
              className="inline-flex items-center gap-1 text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2] transition-colors cursor-pointer px-1.5 py-1"
            >
              <span>{application.submission ? 'Submission' : 'Details'}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {showActiveSteps && (
        <div
          className="mt-4 grid grid-cols-4 gap-2"
          aria-label={`Progress: ${meta.label}`}
        >
          {ACTIVE_STEPS.map((step, index) => {
            const reached = index <= stepIndex;
            const current = index === stepIndex;
            const barClass =
              application.status === 'Revision Requested' && current
                ? 'bg-[#F5B441]'
                : reached
                  ? 'bg-[#48C78E]'
                  : 'bg-[#22252B]';

            return (
              <div key={step.status} className="space-y-1">
                <div className={`h-1 rounded-full ${barClass}`} />
                <span
                  className={`block text-[10px] truncate ${
                    current ? 'text-[#F6F5F2] font-medium' : 'text-[#737781]'
                  }`}
                >
                  {current && application.status === 'Revision Requested'
                    ? 'Revision'
                    : step.label}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-[#F6F5F2]/6 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs">
        <span className="text-[#A5A8B0] line-clamp-1">{application.statusNote}</span>
        <span
          className={`font-medium whitespace-nowrap shrink-0 ${
            meta.needsStudentAction ? 'text-[#F5B441]' : 'text-[#D6D8DF]'
          }`}
        >
          Next: {application.nextAction}
        </span>
      </div>
    </motion.article>
  );
}

