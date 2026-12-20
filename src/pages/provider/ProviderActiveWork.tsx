import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  History,
  IndianRupee,
  Lock,
  RotateCcw,
  Star,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ReviewModal } from '../../components/modals/ReviewModal';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import {
  AnimatedProgressBar,
  PageTransition,
  STUDIO_EASE,
} from '../../components/ui/MotionPrimitives';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import {
  fetchSquadMembersForSquad,
  fetchSubmissionBySquadMember,
  hasSubmittedStatus,
  markSquadMemberPaid,
  reviewSquadMemberDeliverable,
  subscribeProviderSquads,
  type FSSquad,
  type FSSquadMember,
  type FSSubmission,
} from '../../services/squadService';
import type { ActiveWorkRecord } from '../../types/gigst';
import { getApplicationStatusMeta } from '../../utils/status';

export function ProviderActiveWork() {
  const { user } = useAuth();
  const {
    activeWork,
    applications,
    reviews,
    requestRevision,
    approveSubmission,
    markSubmissionPaid,
    pushToast,
  } = useApp();

  const [activeSquads, setActiveSquads] = useState<FSSquad[]>([]);
  const [squadMembersMap, setSquadMembersMap] = useState<Record<string, FSSquadMember[]>>({});
  const [squadSubmissionsMap, setSquadSubmissionsMap] = useState<Record<string, FSSubmission | null>>({});
  const [squadBusyId, setSquadBusyId] = useState<string | null>(null);
  const [squadRevTarget, setSquadRevTarget] = useState<{ squad: FSSquad; member: FSSquadMember } | null>(null);
  const [squadRevNote, setSquadRevNote] = useState('');

  const loadSquadDetails = useCallback(async (list: FSSquad[]) => {
    const memberEntries = await Promise.all(
      list.map(async (sq) => [sq.id, await fetchSquadMembersForSquad(sq)] as const),
    );
    const nextMembers: Record<string, FSSquadMember[]> = {};
    const subLookups: Array<Promise<readonly [string, FSSubmission | null]>> = [];
    for (const [id, members] of memberEntries) {
      nextMembers[id] = members;
      for (const m of members) {
        subLookups.push(
          fetchSubmissionBySquadMember(id, m.uid).then((sub) => [m.id, sub] as const),
        );
      }
    }
    const subEntries = await Promise.all(subLookups);
    const nextSubs: Record<string, FSSubmission | null> = {};
    for (const [mId, sub] of subEntries) nextSubs[mId] = sub;
    setSquadMembersMap(nextMembers);
    setSquadSubmissionsMap(nextSubs);
  }, []);

  useEffect(() => {
    if (!user) return;
    return subscribeProviderSquads(user.uid, (list) => {
      const relevant = list.filter((s) =>
        ['selected', 'in_progress', 'completed'].includes(s.status),
      );
      setActiveSquads(relevant);
      void loadSquadDetails(relevant);
    });
  }, [loadSquadDetails, user]);

  const handleApproveSquadMember = async (sq: FSSquad, member: FSSquadMember) => {
    const allMembers = squadMembersMap[sq.id] || [];
    setSquadBusyId(member.id);
    try {
      const res = await reviewSquadMemberDeliverable({
        squad: sq,
        allMembers,
        targetMember: member,
        decision: 'Approved',
      });
      await loadSquadDetails(activeSquads);
      pushToast('Deliverable approved', res.reason, 'teal');
    } catch (err) {
      pushToast('Cannot approve yet', err instanceof Error ? err.message : 'Try again.', 'brand');
    } finally {
      setSquadBusyId(null);
    }
  };

  const handleSquadRevisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!squadRevTarget || squadRevNote.trim().length < 8) {
      pushToast('Add clearer notes', 'Write at least 8 characters explaining the revision.', 'brand');
      return;
    }
    const allMembers = squadMembersMap[squadRevTarget.squad.id] || [];
    setSquadBusyId(squadRevTarget.member.id);
    try {
      const res = await reviewSquadMemberDeliverable({
        squad: squadRevTarget.squad,
        allMembers,
        targetMember: squadRevTarget.member,
        decision: 'Revision requested',
        revisionNote: squadRevNote.trim(),
      });
      await loadSquadDetails(activeSquads);
      pushToast('Revision requested', res.reason, 'teal');
      setSquadRevTarget(null);
      setSquadRevNote('');
    } catch (err) {
      pushToast('Failed', err instanceof Error ? err.message : 'Try again.', 'brand');
    } finally {
      setSquadBusyId(null);
    }
  };

  const handleMarkMemberPaid = async (sq: FSSquad, member: FSSquadMember) => {
    setSquadBusyId(`pay-${member.id}`);
    try {
      await markSquadMemberPaid(sq, member);
      await loadSquadDetails(activeSquads);
      pushToast(
        `₹${member.shareAmount} marked Paid (simulated)`,
        `${member.name}'s independent share has been recorded as Paid.`,
        'teal',
      );
    } catch (err) {
      pushToast('Cannot mark paid', err instanceof Error ? err.message : 'Try again.', 'brand');
    } finally {
      setSquadBusyId(null);
    }
  };

  const [filter, setFilter] = useState<'all' | 'review' | 'completed'>('all');
  const [inspectTarget, setInspectTarget] = useState<ActiveWorkRecord | null>(null);
  const [revisionTarget, setRevisionTarget] = useState<ActiveWorkRecord | null>(null);
  const [revisionNote, setRevisionNote] = useState('');
  const [revisionError, setRevisionError] = useState('');
  const [reviewTarget, setReviewTarget] = useState<ActiveWorkRecord | null>(null);

  const visibleWork = activeWork.filter((w) => {
    if (filter === 'review') return w.status === 'Submitted';
    if (filter === 'completed')
      return w.status === 'Approved' || w.status === 'Paid' || w.status === 'Completed';
    return true;
  });

  const handleRevisionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revisionTarget) return;
    setRevisionError('');
    const result = requestRevision(revisionTarget.applicationId, revisionNote);
    if (!result.ok) {
      setRevisionError(result.reason || 'Could not request revision.');
      return;
    }
    setRevisionTarget(null);
    setRevisionNote('');
  };

  const inspectedApp = inspectTarget
    ? applications.find((a) => a.id === inspectTarget.applicationId)
    : undefined;

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F6F5F2]">
            Active Work
          </h1>
          <p className="text-sm text-[#A5A8B0] mt-1">
            Review submitted deliverables, request revisions, approve work, and mark simulated payouts.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-[#191B20] border border-[#F6F5F2]/8 p-1 self-start">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'review', label: 'Awaiting review' },
              { id: 'completed', label: 'Completed' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                filter === t.id
                  ? 'bg-[#22252B] text-[#F6F5F2]'
                  : 'text-[#A5A8B0] hover:text-[#F6F5F2]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Active Squads (Joint Submission Gate + Independent Payouts) */}
      {activeSquads.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#48CBB4]" />
            <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
              Active squads ({activeSquads.length})
            </h2>
          </div>
          <div className="grid xl:grid-cols-2 gap-4">
            {activeSquads.map((sq) => {
              const members = squadMembersMap[sq.id] || [];
              const bothSubmitted =
                members.length >= 2 && members.every((m) => hasSubmittedStatus(m.submissionStatus));
              return (
                <article
                  key={sq.id}
                  className="rounded-2xl bg-[#191B20] border border-[#48CBB4]/25 p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-bold text-[#F6F5F2]">
                          {sq.name}
                        </h3>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#22252B] border border-[#F6F5F2]/12 text-[11px] text-[#D6D8DF]">
                          <Lock className="h-3 w-3 text-[#F5B441]" />
                          Split locked
                        </span>
                      </div>
                      <p className="text-xs text-[#A5A8B0] mt-0.5">
                        {sq.gigTitle} · Due {sq.deadlineLabel}
                      </p>
                    </div>
                    <span className="font-display font-tabular text-base font-bold text-[#F6F5F2]">
                      ₹{sq.totalBudget.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div
                    className={`rounded-xl border p-3 text-xs flex items-start gap-2 ${
                      bothSubmitted
                        ? 'bg-[#48C78E]/10 border-[#48C78E]/30 text-[#48C78E]'
                        : 'bg-[#F5B441]/10 border-[#F5B441]/30 text-[#F5B441]'
                    }`}
                  >
                    {bothSubmitted ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    )}
                    <span>
                      {bothSubmitted
                        ? 'Both partners submitted. Approve or request revisions independently per member.'
                        : 'Joint gate active: Approve stays locked until BOTH partners submit their deliverables.'}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {members.map((m) => {
                      const sub = squadSubmissionsMap[m.id];
                      const canReview = m.submissionStatus === 'Submitted' || m.submissionStatus === 'Resubmitted';
                      return (
                        <div
                          key={m.id}
                          className="rounded-xl bg-[#101114] border border-[#F6F5F2]/8 p-3.5 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Avatar src={m.avatarUrl} alt={m.name} initials={m.initials} size="sm" tone="teal" />
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-[#F6F5F2] truncate">
                                  {m.name} · <span className="text-[#48CBB4]">{m.roleTitle}</span>
                                </div>
                                <div className="text-[11px] text-[#A5A8B0]">
                                  Work: <span className="text-[#F6F5F2]">{m.submissionStatus}</span> · Payout:{' '}
                                  <span
                                    className={
                                      m.paymentStatus === 'Paid' || m.paymentStatus === 'Payable'
                                        ? 'text-[#48C78E] font-medium'
                                        : 'text-[#F5B441]'
                                    }
                                  >
                                    {m.paymentStatus}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <span className="font-mono text-xs font-bold text-[#F6F5F2] shrink-0">
                              ₹{m.shareAmount.toLocaleString('en-IN')}
                            </span>
                          </div>

                          {sub && (
                            <div className="text-xs text-[#C9CBD1] bg-[#16181D] border border-[#F6F5F2]/8 rounded-lg p-2.5 space-y-1">
                              <div className="font-medium text-[#F6F5F2]">
                                {sub.title} (v{sub.version})
                              </div>
                              {sub.notes && <p className="text-[11px] text-[#A5A8B0]">{sub.notes}</p>}
                              <div className="flex flex-wrap gap-3 pt-1">
                                {sub.linkUrl && (
                                  <a
                                    href={sub.linkUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[11px] text-[#48CBB4] hover:underline inline-flex items-center gap-1"
                                  >
                                    <span>Open link</span>
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                                {sub.attachmentUrl && (
                                  <a
                                    href={sub.attachmentUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[11px] text-[#D6FF69] hover:underline inline-flex items-center gap-1"
                                  >
                                    <FileText className="h-3 w-3" />
                                    <span>{sub.attachmentName || 'Attachment'}</span>
                                  </a>
                                )}
                              </div>
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {canReview && (
                              <>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  disabled={squadBusyId === m.id}
                                  onClick={() => {
                                    setSquadRevTarget({ squad: sq, member: m });
                                    setSquadRevNote('');
                                  }}
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  <span>Request revision</span>
                                </Button>
                                <Button
                                  size="sm"
                                  variant="primary"
                                  className="ml-auto"
                                  disabled={!bothSubmitted || squadBusyId === m.id}
                                  title={
                                    !bothSubmitted
                                      ? 'Both squad members must submit before approving payout'
                                      : undefined
                                  }
                                  onClick={() => handleApproveSquadMember(sq, m)}
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Approve</span>
                                </Button>
                              </>
                            )}
                            {m.paymentStatus === 'Payable' && (
                              <Button
                                size="sm"
                                variant="primary"
                                className="ml-auto"
                                disabled={squadBusyId === `pay-${m.id}`}
                                onClick={() => handleMarkMemberPaid(sq, m)}
                              >
                                <IndianRupee className="h-3.5 w-3.5" />
                                <span>Mark paid (simulated)</span>
                              </Button>
                            )}
                            {m.paymentStatus === 'Paid' && (
                              <span className="ml-auto text-xs font-medium text-[#48C78E] inline-flex items-center gap-1">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Paid (simulated)
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {visibleWork.length === 0 ? (
        <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-10 text-center text-sm text-[#A5A8B0]">
          No active work items in this filter yet. Select an applicant to start tracking delivery.
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          {visibleWork.map((work) => {
            const app = applications.find((a) => a.id === work.applicationId);
            const submission = app?.submission;
            const revisionsUsed = submission?.revisions.length ?? work.revisionsUsed;
            const revisionCapReached = revisionsUsed >= work.allowedRevisions;
            const isCompleted =
              work.status === 'Approved' || work.status === 'Paid' || work.status === 'Completed';
            const alreadyReviewed = reviews.some(
              (r) => r.applicationId === work.applicationId && r.direction === 'provider_to_student',
            );
            const statusMeta = app
              ? getApplicationStatusMeta(app.status, { context: 'provider' })
              : null;

            return (
              <article
                key={work.id}
                className={`rounded-2xl bg-[#191B20] border p-5 flex flex-col justify-between gap-4 transition-colors ${
                  work.status === 'Submitted'
                    ? 'border-[#F5B441]/35'
                    : 'border-[#F6F5F2]/8'
                }`}
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        src={work.studentAvatarUrl}
                        alt={work.studentName}
                        initials={work.studentInitials}
                        size="md"
                        tone="brand"
                      />
                      <div className="min-w-0">
                        <h2 className="font-display text-base font-semibold text-[#F6F5F2] truncate">
                          {work.gigTitle}
                        </h2>
                        <p className="text-xs text-[#A5A8B0] truncate">
                          {work.studentName} · Due {work.deadlineLabel}
                        </p>
                      </div>
                    </div>
                    <span className="font-display font-tabular text-base font-bold text-[#F6F5F2] shrink-0">
                      ₹{work.payment.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${
                        statusMeta
                          ? statusMeta.pillClass
                          : 'bg-[#22252B] border-[#F6F5F2]/12 text-[#D6D8DF]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          statusMeta ? statusMeta.dotClass : 'bg-[#737781]'
                        }`}
                      />
                      {statusMeta ? statusMeta.label : work.status}
                    </span>
                    <span className="text-[#A5A8B0]">
                      Revisions {revisionsUsed}/{work.allowedRevisions}
                    </span>
                  </div>

                  <AnimatedProgressBar
                    value={work.progressPercent}
                    tone={
                      work.status === 'Revision Requested'
                        ? 'brand'
                        : isCompleted
                          ? 'success'
                          : 'teal'
                    }
                  />

                  {submission ? (
                    <p className="text-xs text-[#A5A8B0] truncate">
                      Latest: <span className="text-[#F6F5F2]">{submission.title}</span> (v{submission.version})
                    </p>
                  ) : (
                    <p className="text-xs text-[#737781]">
                      Waiting for student submission.
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#F6F5F2]/8">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setInspectTarget(work)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{submission ? 'View submission' : 'Brief details'}</span>
                  </Button>

                  {work.status === 'Submitted' && submission && (
                    <>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={revisionCapReached}
                        onClick={() => {
                          setRevisionTarget(work);
                          setRevisionNote('');
                          setRevisionError('');
                        }}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{revisionCapReached ? 'Limit hit' : 'Revision'}</span>
                      </Button>

                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        className="ml-auto"
                        onClick={() => approveSubmission(work.applicationId)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Approve</span>
                      </Button>
                    </>
                  )}

                  {work.status === 'Approved' && (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      className="ml-auto"
                      onClick={() => markSubmissionPaid(work.applicationId)}
                    >
                      <IndianRupee className="h-3.5 w-3.5" />
                      <span>Mark paid (simulated)</span>
                    </Button>
                  )}

                  {isCompleted && !alreadyReviewed && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setReviewTarget(work)}
                    >
                      <Star className="h-3.5 w-3.5" />
                      <span>Review</span>
                    </Button>
                  )}

                  {alreadyReviewed && (
                    <span className="ml-auto text-xs text-[#48C78E] inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Reviewed
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Inspect submission modal */}
      <AnimatePresence>
        {inspectTarget && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setInspectTarget(null)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: STUDIO_EASE }}
              className="relative z-10 w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-2xl bg-[#191B20] border border-[#F6F5F2]/12 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#F6F5F2]/8">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
                    Submission details
                  </h2>
                  <p className="text-xs text-[#A5A8B0] mt-0.5">
                    {inspectTarget.gigTitle} · {inspectTarget.studentName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectTarget(null)}
                  className="h-9 w-9 rounded-lg inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {inspectTarget.deliverables.length > 0 && (
                <div className="rounded-xl bg-[#101114] border border-[#F6F5F2]/8 p-3.5 space-y-1.5">
                  <div className="text-[11px] font-medium text-[#737781]">Expected deliverables</div>
                  <ul className="space-y-1 text-xs text-[#C9CBD1]">
                    {inspectTarget.deliverables.map((d, i) => (
                      <li key={i}>• {d}</li>
                    ))}
                  </ul>
                </div>
              )}

              {inspectedApp?.submission ? (
                <div className="space-y-4">
                  <div className="rounded-xl bg-[#101114] border border-[#F6F5F2]/8 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F6F5F2] truncate">
                        {inspectedApp.submission.title}
                      </span>
                      <span className="font-mono text-[11px] text-[#48CBB4] shrink-0">
                        v{inspectedApp.submission.version}
                      </span>
                    </div>
                    <div className="text-xs text-[#6E727D]">Submitted deliverable link</div>
                    {inspectedApp.submission.linkUrl ? (
                      <a
                        href={inspectedApp.submission.linkUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm text-[#48CBB4] hover:underline break-all"
                      >
                        <span>{inspectedApp.submission.linkUrl}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    ) : (
                      <p className="text-xs text-[#A5A8B0]">No link attached yet.</p>
                    )}

                    {inspectedApp.submission.fileName && (
                      <div className="flex items-center gap-2 text-xs text-[#F6F5F2] pt-2 border-t border-[#F6F5F2]/6">
                        <FileText className="h-3.5 w-3.5 text-[#D6FF69]" />
                        <span>{inspectedApp.submission.fileName}</span>
                        {inspectedApp.submission.fileSize && (
                          <span className="text-[#6E727D]">({inspectedApp.submission.fileSize})</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="text-xs font-medium text-[#F6F5F2]">Completion notes</div>
                    <p className="text-sm text-[#A5A8B0] leading-relaxed">
                      {inspectedApp.submission.notes || 'No notes provided.'}
                    </p>
                  </div>

                  {inspectedApp.submission.history.length > 1 && (
                    <div className="space-y-2 pt-3 border-t border-[#F6F5F2]/8">
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F6F5F2]">
                        <History className="h-3.5 w-3.5 text-[#48CBB4]" />
                        <span>
                          Version history ({inspectedApp.submission.history.length} preserved)
                        </span>
                      </div>
                      {inspectedApp.submission.history.map((ver) => (
                        <div
                          key={`hist-${ver.version}`}
                          className="rounded-xl bg-[#101114] border border-[#F6F5F2]/8 p-3 text-xs space-y-1"
                        >
                          <div className="flex justify-between text-[#F6F5F2] font-medium">
                            <span>v{ver.version} · {ver.title}</span>
                            <span className="text-[#6E727D] font-normal">{ver.submittedAt}</span>
                          </div>
                          {ver.notes && <p className="text-[#A5A8B0]">{ver.notes}</p>}
                          {ver.linkUrl && (
                            <a
                              href={ver.linkUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#48CBB4] hover:underline inline-flex items-center gap-1"
                            >
                              <span>Open v{ver.version} link</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {inspectedApp.submission.revisions.length > 0 && (
                    <div className="space-y-2 pt-3 border-t border-[#F6F5F2]/8">
                      <div className="text-xs font-medium text-[#F6F5F2]">
                        Revision history ({inspectedApp.submission.revisions.length}/{inspectTarget.allowedRevisions})
                      </div>
                      {inspectedApp.submission.revisions.map((rev) => (
                        <div
                          key={rev.id}
                          className="rounded-xl bg-[#101114] border border-[#F04452]/25 p-3 text-xs space-y-1"
                        >
                          <div className="flex justify-between text-[#6E727D]">
                            <span>{rev.author}</span>
                            <span>{rev.date}</span>
                          </div>
                          <p className="text-[#F6F5F2]">{rev.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-[#A5A8B0] py-4">
                  No submission uploaded yet. Once {inspectTarget.studentName} submits in Student My Work, it appears here instantly.
                </p>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Request Revision Modal */}
      <AnimatePresence>
        {revisionTarget && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setRevisionTarget(null)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleRevisionSubmit}
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: STUDIO_EASE }}
              className="relative z-10 w-full max-w-md rounded-2xl bg-[#191B20] border border-[#F6F5F2]/12 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
                    Request revision
                  </h2>
                  <p className="text-xs text-[#A5A8B0] mt-0.5">
                    {revisionTarget.gigTitle} · Allowed cap: {revisionTarget.allowedRevisions}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRevisionTarget(null)}
                  className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="rev-note" className="block text-xs font-medium text-[#F6F5F2]">
                  Written revision explanation (required)
                </label>
                <textarea
                  id="rev-note"
                  rows={4}
                  required
                  value={revisionNote}
                  onChange={(e) => setRevisionNote(e.target.value)}
                  placeholder="Be specific about what needs adjusting within the original brief (at least 10 characters)..."
                  className="w-full rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3.5 py-2.5 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] resize-none"
                />
              </div>

              {revisionError && (
                <p className="text-xs text-[#F48A93] bg-[#F04452]/10 border border-[#F04452]/25 rounded-lg px-3 py-2">
                  {revisionError}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={() => setRevisionTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Send revision request
                </Button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Squad Member Revision Modal */}
      <AnimatePresence>
        {squadRevTarget && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSquadRevTarget(null)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleSquadRevisionSubmit}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="relative z-10 w-full max-w-md rounded-2xl bg-[#191B20] border border-[#F6F5F2]/12 p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-[#F6F5F2]">
                Request revision — {squadRevTarget.member.name}
              </h2>
              <p className="text-xs text-[#A5A8B0]">
                {squadRevTarget.member.name}’s ₹{squadRevTarget.member.shareAmount} share stays On
                hold until they resubmit and you approve. Your partner’s approved share is not
                blocked.
              </p>
              <textarea
                required
                rows={4}
                value={squadRevNote}
                onChange={(e) => setSquadRevNote(e.target.value)}
                placeholder="Explain what needs adjusting in this member's deliverable..."
                className="w-full rounded-xl bg-[#101114] border border-[#F6F5F2]/10 p-3 text-sm text-[#F6F5F2] resize-none"
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={() => setSquadRevTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={squadBusyId === squadRevTarget.member.id}>
                  Send revision request
                </Button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Provider -> Student Review Modal */}
      {reviewTarget && (
        <ReviewModal
          open={Boolean(reviewTarget)}
          onClose={() => setReviewTarget(null)}
          direction="provider_to_student"
          applicationId={reviewTarget.applicationId}
          gigTitle={reviewTarget.gigTitle}
          targetName={reviewTarget.studentName}
          payout={reviewTarget.payment}
        />
      )}
    </PageTransition>
  );
}
