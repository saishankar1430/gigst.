import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileUp,
  History,
  Link2,
  Paperclip,
  Play,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import type { ApplicationRecord } from '../../types/gigst';
import { formatINR } from '../../utils/matching';
import { isValidHttpUrl } from '../../utils/validation';
import { Button } from '../ui/Button';
import { MediaUpload } from '../ui/MediaUpload';
import { STUDIO_EASE } from '../ui/MotionPrimitives';

interface WorkSubmissionDrawerProps {
  application: ApplicationRecord | null;
  onClose: () => void;
}

export function WorkSubmissionDrawer({ application, onClose }: WorkSubmissionDrawerProps) {
  const { user } = useAuth();
  const { gigs, startWork, submitWork, simulateApplicationStatus } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [fileName, setFileName] = useState<string | undefined>(undefined);
  const [fileSize, setFileSize] = useState<string | undefined>(undefined);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const linkedGig = application ? gigs.find((g) => g.id === application.gigId) : undefined;
  const revisionLimit = linkedGig?.allowedRevisions ?? 1;
  const revisionCount = application?.submission?.revisions.length ?? 0;
  const history = application?.submission?.history ?? [];
  const gigCancelled = linkedGig?.status === 'cancelled';

  useEffect(() => {
    if (application) {
      setTitle(
        application.submission?.title ||
          (application.status === 'Revision Requested' ? `${application.gigTitle} (Revised)` : ''),
      );
      setLinkUrl(application.submission?.linkUrl || '');
      setFileName(application.submission?.fileName);
      setFileSize(application.submission?.fileSize);
      setNotes(application.submission?.notes || '');
      setError('');
    }
  }, [application]);

  useEffect(() => {
    if (!application) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [application, onClose]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const kb = Math.max(1, Math.round(file.size / 1024));
    setFileSize(kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!application) return;
    setError('');

    if (gigCancelled) {
      setError('This gig has been cancelled and no longer accepts submissions.');
      return;
    }
    if (title.trim().length < 3) {
      setError('Add a submission title (at least 3 characters).');
      return;
    }
    if (!linkUrl.trim() || !isValidHttpUrl(linkUrl)) {
      setError('Enter a valid external work URL starting with https:// or http://.');
      return;
    }

    const res = submitWork({
      applicationId: application.id,
      title: title.trim(),
      linkUrl: linkUrl.trim(),
      fileName,
      fileSize,
      notes,
    });
    if (!res.ok) {
      setError(res.reason || 'Could not submit work.');
      return;
    }
    onClose();
  };

  const canEditSubmission =
    application &&
    !gigCancelled &&
    (application.status === 'Selected' ||
      application.status === 'In Progress' ||
      application.status === 'Revision Requested' ||
      application.status === 'Submitted');

  return (
    <AnimatePresence>
      {application && (
        <div
          className="fixed inset-0 z-[120] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submission-drawer-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: STUDIO_EASE }}
            className="relative z-10 w-full max-w-lg h-full bg-[#191B20] border-l border-[#F6F5F2]/12 overflow-y-auto p-6 sm:p-7 flex flex-col gap-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#48CBB4] mb-1">
                  Work submission · {application.status}
                </div>
                <h2
                  id="submission-drawer-title"
                  className="font-display text-xl font-bold text-[#F6F5F2] leading-snug"
                >
                  {application.gigTitle}
                </h2>
                <p className="text-xs text-[#A5A8B0] mt-1">
                  {application.providerName} · {formatINR(application.payment)} · {application.deadlineLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close submission panel"
                className="h-9 w-9 rounded-full bg-[#101114] border border-[#F6F5F2]/12 inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] shrink-0 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {gigCancelled && (
              <div className="rounded-xl bg-[#F04452]/10 border border-[#F04452]/30 p-3.5 text-xs text-[#F48A93]">
                This gig was cancelled by the provider. Submissions are paused.
              </div>
            )}

            {/* Existing review status & revision allowance */}
            <div className="rounded-xl bg-[#101114] border border-[#F6F5F2]/8 p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#A5A8B0]">Revisions used</span>
                <span className="font-mono font-tabular text-[#F6F5F2]">
                  {revisionCount} / {revisionLimit} allowed
                </span>
              </div>

              {application.submission && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#A5A8B0]">Review status</span>
                    <span
                      className={`font-semibold inline-flex items-center gap-1 ${
                        application.submission.reviewStatus === 'Approved'
                          ? 'text-[#48CBB4]'
                          : application.submission.reviewStatus === 'Revision requested'
                            ? 'text-[#F04452]'
                            : 'text-[#D6FF69]'
                      }`}
                    >
                      {application.submission.reviewStatus === 'Approved' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : application.submission.reviewStatus === 'Revision requested' ? (
                        <AlertCircle className="h-3.5 w-3.5" />
                      ) : null}
                      <span>{application.submission.reviewStatus}</span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#6E727D]">Latest version</span>
                    <span className="font-mono font-tabular text-[#F6F5F2]">
                      v{application.submission.version} · {application.submission.submittedAt}
                    </span>
                  </div>

                  {application.submission.revisions.length > 0 && (
                    <div className="pt-3 border-t border-[#F6F5F2]/8 space-y-2">
                      <div className="font-medium text-[#F04452]">Provider feedback</div>
                      {application.submission.revisions.map((rev) => (
                        <div
                          key={rev.id}
                          className="rounded-lg bg-[#191B20] border border-[#F04452]/25 p-3 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-[#A5A8B0]">
                            <span className="font-medium text-[#F6F5F2]">{rev.author}</span>
                            <span>{rev.date}</span>
                          </div>
                          <p className="text-xs text-[#D6D8DF] leading-relaxed">{rev.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Start Work prompt when status is Selected */}
            {application.status === 'Selected' && !gigCancelled && (
              <Button
                type="button"
                variant="teal"
                size="sm"
                onClick={() => startWork(application.id)}
              >
                <Play className="h-3.5 w-3.5" />
                <span>Mark work as In Progress</span>
              </Button>
            )}

            {/* Submission Form */}
            {canEditSubmission ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#F6F5F2]">Submission title</span>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Launch Reel Final Edit v2"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:border-[#D6FF69]/50 focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#F6F5F2]">External work link</span>
                  <div className="relative">
                    <Link2 className="h-4 w-4 text-[#6E727D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="url"
                      required
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      placeholder="https://drive.google.com/... or Figma / GitHub"
                      className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:border-[#D6FF69]/50 focus:outline-none"
                    />
                  </div>
                </label>

                <div className="space-y-1.5">
                  {user ? (
                    <MediaUpload
                      label="Deliverable file attachment (optional)"
                      helper="Images, PDF, ZIP, DOCX (max 15 MB)"
                      kind="attachment"
                      storageFolder={`submissions/${application.id}/${user.uid}`}
                      currentName={fileName}
                      onUploaded={(res) => {
                        setFileName(res.fileName);
                        setFileSize(res.sizeLabel);
                        if (!linkUrl.trim()) setLinkUrl(res.url);
                      }}
                      onRemoved={() => {
                        setFileName(undefined);
                        setFileSize(undefined);
                      }}
                    />
                  ) : (
                    <>
                      <span className="text-xs font-medium text-[#F6F5F2]">
                        File attachment <span className="text-[#6E727D]">(sign in for cloud upload)</span>
                      </span>
                      <input
                        ref={fileRef}
                        type="file"
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="w-full rounded-xl border border-dashed border-[#F6F5F2]/18 bg-[#101114] hover:border-[#D6FF69]/45 p-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <FileUp className="h-4 w-4 text-[#D6FF69] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-[#F6F5F2] truncate">
                              {fileName || 'Select a sample deliverable file'}
                            </div>
                            <div className="text-[11px] text-[#6E727D]">
                              {fileSize || 'MP4, PNG, PDF, ZIP (local metadata only)'}
                            </div>
                          </div>
                        </div>
                        <Paperclip className="h-4 w-4 text-[#A5A8B0] shrink-0" />
                      </button>
                      {fileName && (
                        <button
                          type="button"
                          onClick={() => {
                            setFileName(undefined);
                            setFileSize(undefined);
                          }}
                          className="text-[11px] text-[#A5A8B0] hover:text-[#F04452] cursor-pointer"
                        >
                          Remove attachment
                        </button>
                      )}
                    </>
                  )}
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#F6F5F2]">Completion notes</span>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Share anything the provider should check—timestamps, edits made, or font links."
                    className="w-full p-3.5 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:border-[#D6FF69]/50 focus:outline-none resize-none"
                  />
                </label>

                {error && (
                  <p className="text-xs text-[#F04452] font-medium" role="alert">
                    {error}
                  </p>
                )}

                <Button type="submit" variant="lime" size="md" className="w-full">
                  <Upload className="h-4 w-4" />
                  <span>
                    {application.status === 'Revision Requested' || history.length > 0
                      ? `Submit revised version (v${history.length + 1})`
                      : 'Submit for review'}
                  </span>
                </Button>
              </form>
            ) : (
              <div className="rounded-xl bg-[#101114] border border-[#F6F5F2]/8 p-4 text-xs text-[#A5A8B0]">
                {application.status === 'Approved' || application.status === 'Paid'
                  ? 'This deliverable has been approved.'
                  : gigCancelled
                    ? 'Submissions are disabled for cancelled gigs.'
                    : 'Work submission unlocks once the provider selects your application.'}
              </div>
            )}

            {/* Preserved Submission Version History */}
            {history.length > 0 && (
              <div className="space-y-2.5 pt-4 border-t border-[#F6F5F2]/8">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F6F5F2]">
                  <History className="h-3.5 w-3.5 text-[#48CBB4]" />
                  <span>Submission history ({history.length} saved)</span>
                </div>
                <div className="space-y-2">
                  {history.map((entry) => (
                    <div
                      key={`ver-${entry.version}`}
                      className="rounded-xl bg-[#101114] border border-[#F6F5F2]/8 p-3.5 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#F6F5F2] truncate">
                          v{entry.version} · {entry.title}
                        </span>
                        <span className="text-[11px] text-[#6E727D] whitespace-nowrap">
                          {entry.submittedAt}
                        </span>
                      </div>
                      {entry.notes && (
                        <p className="text-[#A5A8B0] leading-relaxed">{entry.notes}</p>
                      )}
                      {entry.linkUrl && (
                        <a
                          href={entry.linkUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#48CBB4] hover:underline break-all"
                        >
                          <span>Open link</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Discreet prototype state simulation controls */}
            <div className="mt-auto pt-5 border-t border-[#F6F5F2]/8 space-y-2.5">
              <div className="text-[11px] font-medium text-[#6E727D]">
                Prototype simulation controls (no backend connected)
              </div>
              <div className="flex flex-wrap gap-2">
                {application.status === 'Applied' && !gigCancelled && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => simulateApplicationStatus(application.id, 'Selected')}
                  >
                    Simulate Selected
                  </Button>
                )}
                {application.status === 'Submitted' && !gigCancelled && (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={revisionCount >= revisionLimit}
                      onClick={() =>
                        simulateApplicationStatus(application.id, 'Revision Requested')
                      }
                    >
                      Simulate Revision
                    </Button>
                    <Button
                      type="button"
                      variant="teal"
                      size="sm"
                      onClick={() => simulateApplicationStatus(application.id, 'Approved')}
                    >
                      Simulate Approved
                    </Button>
                  </>
                )}
                {application.status === 'Approved' && (
                  <Button
                    type="button"
                    variant="lime"
                    size="sm"
                    onClick={() => simulateApplicationStatus(application.id, 'Paid')}
                  >
                    Mark as paid (simulated)
                  </Button>
                )}
                {application.status === 'Paid' && (
                  <span className="text-xs text-[#48CBB4]">
                    Completed · verified skill unlocked on Profile
                  </span>
                )}
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
