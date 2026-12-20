import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { MediaUpload } from '../../components/ui/MediaUpload';
import { PageTransition, STUDIO_EASE } from '../../components/ui/MotionPrimitives';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import {
  searchStudentProfiles,
  type FSStudentProfile,
} from '../../services/firestoreService';
import {
  cancelSquadInvitation,
  confirmSquadMemberAgreement,
  createStudentSquad,
  fetchSquadMembersForSquad,
  hasSubmittedStatus,
  respondToSquadInvitation,
  submitCombinedSquadApplication,
  submitSquadMemberDeliverable,
  subscribeIncomingInvitations,
  subscribeSentInvitations,
  subscribeUserSquads,
  updateMemberProposal,
  type FSSquad,
  type FSSquadInvitation,
  type FSSquadMember,
} from '../../services/squadService';
import type { UploadResult } from '../../services/storageService';
import { getInitials } from '../../utils/matching';

function statusBadgeStyle(status: string): string {
  switch (status) {
    case 'ready_to_apply':
    case 'Approved':
    case 'Payable':
    case 'Paid':
    case 'completed':
      return 'bg-[#48C78E]/12 border-[#48C78E]/30 text-[#48C78E]';
    case 'selected':
    case 'in_progress':
    case 'applied':
    case 'Submitted':
    case 'Resubmitted':
      return 'bg-[#48CBB4]/12 border-[#48CBB4]/30 text-[#48CBB4]';
    case 'pending_confirmation':
    case 'forming':
    case 'On hold':
      return 'bg-[#F5B441]/12 border-[#F5B441]/30 text-[#F5B441]';
    case 'Revision requested':
    case 'rejected':
    case 'cancelled':
      return 'bg-[#F04452]/12 border-[#F04452]/30 text-[#F48A93]';
    default:
      return 'bg-[#22252B] border-[#F6F5F2]/12 text-[#A5A8B0]';
  }
}

export function StudentSquad() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialGigId = searchParams.get('gig') || '';

  const { user, studentProfile } = useAuth();
  const { gigs, pushToast } = useApp();

  const [squads, setSquads] = useState<FSSquad[]>([]);
  const [membersBySquad, setMembersBySquad] = useState<Record<string, FSSquadMember[]>>({});
  const [incoming, setIncoming] = useState<FSSquadInvitation[]>([]);
  const [sent, setSent] = useState<FSSquadInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Create squad modal
  const [createOpen, setCreateOpen] = useState(Boolean(initialGigId));
  const [squadName, setSquadName] = useState('');
  const [squadDesc, setSquadDesc] = useState('');
  const [selectedGigId, setSelectedGigId] = useState(initialGigId);
  const [creatorRole, setCreatorRole] = useState('Lead Designer');
  const [creatorResp, setCreatorResp] = useState('');
  const [creatorShare, setCreatorShare] = useState<string>('500');
  const [partnerRole, setPartnerRole] = useState('Squad Partner');
  const [partnerResp, setPartnerResp] = useState('');
  const [partnerShare, setPartnerShare] = useState<string>('500');
  const [partnerQuery, setPartnerQuery] = useState('');
  const [partnerResults, setPartnerResults] = useState<FSStudentProfile[]>([]);
  const [searchingPartners, setSearchingPartners] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState<FSStudentProfile | null>(null);
  const [createError, setCreateError] = useState('');

  // Edit proposal modal (pre-lock)
  const [editTarget, setEditTarget] = useState<{ squad: FSSquad; member: FSSquadMember } | null>(null);
  const [editRole, setEditRole] = useState('');
  const [editResp, setEditResp] = useState('');
  const [editShare, setEditShare] = useState('');

  // Apply modal
  const [applyTarget, setApplyTarget] = useState<FSSquad | null>(null);
  const [applyIntro, setApplyIntro] = useState('');

  // Submit deliverable modal
  const [submitTarget, setSubmitTarget] = useState<{ squad: FSSquad; member: FSSquadMember } | null>(null);
  const [subTitle, setSubTitle] = useState('');
  const [subLink, setSubLink] = useState('');
  const [subNotes, setSubNotes] = useState('');
  const [subAttachment, setSubAttachment] = useState<UploadResult | null>(null);

  const squadGigs = useMemo(
    () =>
      gigs.filter(
        (g) => (g.status === 'published' || g.status === 'in_progress') && g.squadAllowed !== false,
      ),
    [gigs],
  );

  const selectedGig = useMemo(
    () => squadGigs.find((g) => g.id === selectedGigId) || squadGigs[0],
    [squadGigs, selectedGigId],
  );

  useEffect(() => {
    if (selectedGig && !selectedGigId) {
      setSelectedGigId(selectedGig.id);
    }
  }, [selectedGig, selectedGigId]);

  useEffect(() => {
    if (!selectedGig) return;
    const half = Math.floor(selectedGig.payment / 2);
    setCreatorShare(String(half));
    setPartnerShare(String(selectedGig.payment - half));
  }, [selectedGig?.id, selectedGig?.payment]);

  const reloadMembers = useCallback(async (list: FSSquad[]) => {
    const entries = await Promise.all(
      list.map(async (sq) => [sq.id, await fetchSquadMembersForSquad(sq)] as const),
    );
    const map: Record<string, FSSquadMember[]> = {};
    for (const [id, members] of entries) {
      map[id] = members;
    }
    setMembersBySquad(map);
  }, []);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubSquads = subscribeUserSquads(user.uid, (list) => {
      setSquads(list);
      void reloadMembers(list);
      setLoading(false);
    });
    const unsubIn = subscribeIncomingInvitations(user.uid, setIncoming);
    const unsubSent = subscribeSentInvitations(user.uid, setSent);

    return () => {
      unsubSquads();
      unsubIn();
      unsubSent();
    };
  }, [reloadMembers, user]);

  // Partner lookup
  useEffect(() => {
    if (!createOpen || !user) return;
    let active = true;
    setSearchingPartners(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await searchStudentProfiles(partnerQuery, user.uid);
        if (active) setPartnerResults(res);
      } catch {
        if (active) setPartnerResults([]);
      } finally {
        if (active) setSearchingPartners(false);
      }
    }, 220);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [createOpen, partnerQuery, user]);

  const effectiveStudent: FSStudentProfile | null = useMemo(() => {
    if (studentProfile) return studentProfile;
    if (!user) return null;
    const name = user.displayName || 'Student';
    return {
      uid: user.uid,
      username: (user.email || 'student').split('@')[0].replace(/[^a-z0-9_]/gi, '').toLowerCase(),
      name,
      initials: getInitials(name),
      avatarUrl: user.photoURL || '',
      onboardingCompleted: true,
    };
  }, [studentProfile, user]);

  const pendingIncoming = incoming.filter((i) => i.status === 'pending');
  const pendingSent = sent.filter((i) => i.status === 'pending');

  const creatorShareNum = Number(creatorShare) || 0;
  const partnerShareNum = Number(partnerShare) || 0;
  const totalSplit = creatorShareNum + partnerShareNum;
  const budgetMatch = selectedGig ? Math.round(totalSplit) === Math.round(selectedGig.payment) : false;

  const handleCreateSquad = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    if (!effectiveStudent) {
      setCreateError('Please sign in to create a squad.');
      return;
    }
    if (!selectedGig) {
      setCreateError('Select a squad-eligible gig first.');
      return;
    }
    if (!selectedPartner) {
      setCreateError('Search and select a student partner to invite.');
      return;
    }
    if (!squadName.trim()) {
      setCreateError('Give your squad a clear name.');
      return;
    }
    if (!budgetMatch || creatorShareNum <= 0 || partnerShareNum <= 0) {
      setCreateError(
        `Shares must be above ₹0 and equal the gig budget (₹${selectedGig.payment}).`,
      );
      return;
    }

    setBusyId('create');
    try {
      await createStudentSquad({
        name: squadName.trim(),
        description: squadDesc.trim() || `Two-student team applying for ${selectedGig.title}.`,
        creator: effectiveStudent,
        gig: {
          id: selectedGig.id,
          title: selectedGig.title,
          providerId: selectedGig.providerId || 'demo-provider',
          payment: selectedGig.payment,
          deadlineLabel: selectedGig.deadlineLabel || selectedGig.deadlineDate,
        },
        creatorRole: creatorRole.trim() || 'Lead Member',
        creatorResponsibility: creatorResp.trim() || 'Deliver primary assigned section',
        creatorShare: Math.round(creatorShareNum),
        partner: selectedPartner,
        partnerRole: partnerRole.trim() || 'Squad Partner',
        partnerResponsibility: partnerResp.trim() || 'Deliver secondary assigned section',
        partnerShare: Math.round(partnerShareNum),
      });
      pushToast(
        'Squad created & invite sent',
        `Waiting for ${selectedPartner.name} to accept your invitation.`,
        'teal',
      );
      setCreateOpen(false);
      setSquadName('');
      setSquadDesc('');
      setCreatorResp('');
      setPartnerResp('');
      setSelectedPartner(null);
      setPartnerQuery('');
      if (initialGigId) setSearchParams({});
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Could not create squad.');
    } finally {
      setBusyId(null);
    }
  };

  const handleInviteDecision = async (inv: FSSquadInvitation, decision: 'accepted' | 'rejected') => {
    if (!effectiveStudent) return;
    setBusyId(inv.id);
    try {
      await respondToSquadInvitation(inv, effectiveStudent, decision);
      pushToast(
        decision === 'accepted' ? `Joined ${inv.squadName}` : 'Invitation declined',
        decision === 'accepted'
          ? 'Review and confirm both payment shares before applying.'
          : `${inv.fromName} has been notified.`,
        'teal',
      );
    } catch (err) {
      pushToast('Action failed', err instanceof Error ? err.message : 'Could not update invite.', 'brand');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelInvite = async (inv: FSSquadInvitation) => {
    setBusyId(inv.id);
    try {
      await cancelSquadInvitation(inv);
      pushToast('Invitation cancelled', `Invite to ${inv.toName} was withdrawn.`, 'teal');
    } catch (err) {
      pushToast('Cancel failed', err instanceof Error ? err.message : 'Try again.', 'brand');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirm = async (squad: FSSquad, members: FSSquadMember[]) => {
    if (!user) return;
    setBusyId(`confirm-${squad.id}`);
    try {
      const res = await confirmSquadMemberAgreement(squad, members, user.uid);
      await reloadMembers(squads);
      pushToast(
        res.readyToApply ? 'Squad ready to apply!' : 'Your agreement is confirmed',
        res.readyToApply
          ? 'Both members confirmed. Submit one combined squad application now.'
          : 'Waiting for your partner to confirm their share.',
        'teal',
      );
    } catch (err) {
      pushToast('Cannot confirm yet', err instanceof Error ? err.message : 'Check shares.', 'brand');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setBusyId(`edit-${editTarget.member.id}`);
    try {
      await updateMemberProposal({
        squad: editTarget.squad,
        targetMember: editTarget.member,
        roleTitle: editRole,
        responsibility: editResp,
        shareAmount: Number(editShare) || 0,
      });
      await reloadMembers(squads);
      setEditTarget(null);
      pushToast(
        'Proposal updated',
        'Both members will need to confirm the revised split.',
        'teal',
      );
    } catch (err) {
      pushToast('Update failed', err instanceof Error ? err.message : 'Could not update.', 'brand');
    } finally {
      setBusyId(null);
    }
  };

  const handleApplyCombined = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyTarget || !user) return;
    const members = membersBySquad[applyTarget.id] || [];
    const gig = gigs.find((g) => g.id === applyTarget.gigId);
    setBusyId(`apply-${applyTarget.id}`);
    try {
      await submitCombinedSquadApplication({
        squad: applyTarget,
        members,
        applicantUid: user.uid,
        providerName: gig?.provider.brandName || 'Gig Provider',
        category: gig?.category || 'Design',
        intro:
          applyIntro.trim() ||
          `${applyTarget.name} is applying together with split responsibilities and agreed payout shares.`,
      });
      setApplyTarget(null);
      setApplyIntro('');
      pushToast(
        'Squad application submitted',
        'The provider can now review both profiles, roles, and shares.',
        'teal',
      );
    } catch (err) {
      pushToast('Application failed', err instanceof Error ? err.message : 'Try again.', 'brand');
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitDeliverable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitTarget) return;
    if (!subTitle.trim()) {
      pushToast('Title required', 'Name your deliverable before submitting.', 'brand');
      return;
    }
    if (!subLink.trim() && !subAttachment) {
      pushToast('Add a link or file', 'Provide a deliverable link or upload an attachment.', 'brand');
      return;
    }
    setBusyId(`sub-${submitTarget.squad.id}`);
    try {
      await submitSquadMemberDeliverable({
        squad: submitTarget.squad,
        member: submitTarget.member,
        title: subTitle.trim(),
        linkUrl: subLink.trim(),
        attachmentUrl: subAttachment?.url,
        attachmentPath: subAttachment?.path,
        attachmentName: subAttachment?.fileName,
        notes: subNotes.trim(),
      });
      await reloadMembers(squads);
      setSubmitTarget(null);
      setSubTitle('');
      setSubLink('');
      setSubNotes('');
      setSubAttachment(null);
      pushToast(
        'Deliverable submitted',
        'Payout unlocks only after both squad members submit and yours is approved.',
        'teal',
      );
    } catch (err) {
      pushToast('Submission failed', err instanceof Error ? err.message : 'Try again.', 'brand');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PageTransition className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#48CBB4] mb-1.5">Student-created teams</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F6F5F2]">
            Squad Split
          </h1>
          <p className="text-sm text-[#A5A8B0] mt-1 max-w-2xl">
            Invite a classmate, agree on clear roles and shares summing to the gig budget, apply
            once together, and submit individually. Payout unlocks only when both deliverables are
            in and yours is approved.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            setCreateError('');
            setCreateOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          <span>Create Squad</span>
        </Button>
      </div>

      {/* Joint rule callout */}
      <div className="rounded-2xl bg-[#16181D] border border-[#48CBB4]/25 p-4 flex items-start gap-3">
        <ShieldCheck className="h-5 w-5 text-[#48CBB4] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-[#C9CBD1] leading-relaxed">
          <span className="font-semibold text-[#F6F5F2]">Joint submission protection:</span>{' '}
          After provider selection, payment shares lock automatically. Neither partner’s share
          becomes <span className="text-[#48C78E] font-medium">Payable</span> until{' '}
          <span className="text-[#F6F5F2] font-medium">both members submit</span> and the provider
          approves your deliverable. Simulated payouts are tracked independently.
        </p>
      </div>

      {/* Incoming invitations */}
      {pendingIncoming.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
            Incoming invitations ({pendingIncoming.length})
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {pendingIncoming.map((inv) => (
              <div
                key={inv.id}
                className="rounded-2xl bg-[#191B20] border border-[#F5B441]/30 p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#F6F5F2]">
                      {inv.squadName}
                    </h3>
                    <p className="text-xs text-[#A5A8B0] mt-0.5">
                      Invited by {inv.fromName} · {inv.gigTitle}
                    </p>
                  </div>
                  <span className="font-display font-tabular text-base font-bold text-[#F5B441]">
                    ₹{inv.proposedShare.toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="text-xs text-[#D6D8DF] bg-[#101114] border border-[#F6F5F2]/8 rounded-xl p-3">
                  <span className="font-semibold text-[#F6F5F2]">{inv.proposedRole}:</span>{' '}
                  {inv.proposedResponsibility}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={busyId === inv.id}
                    onClick={() => handleInviteDecision(inv, 'accepted')}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Accept invite</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === inv.id}
                    onClick={() => handleInviteDecision(inv, 'rejected')}
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Decline</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sent invitations */}
      {pendingSent.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
            Sent invitations ({pendingSent.length})
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {pendingSent.map((inv) => (
              <div
                key={inv.id}
                className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/10 p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#F6F5F2] truncate">
                    {inv.squadName} → {inv.toName}
                  </p>
                  <p className="text-xs text-[#A5A8B0] truncate">
                    {inv.gigTitle} · Proposed ₹{inv.proposedShare.toLocaleString('en-IN')}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busyId === inv.id}
                  onClick={() => handleCancelInvite(inv)}
                >
                  <Trash2 className="h-3.5 w-3.5 text-[#F04452]" />
                  <span>Cancel</span>
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Active & forming squads */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
            Your squads ({squads.length})
          </h2>
        </div>

        {loading ? (
          <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-10 text-center text-sm text-[#A5A8B0]">
            Loading your squads...
          </div>
        ) : squads.length === 0 ? (
          <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/10 p-10 text-center space-y-3">
            <Users className="h-8 w-8 text-[#48CBB4] mx-auto" />
            <h3 className="font-display text-base font-semibold text-[#F6F5F2]">
              No squads yet
            </h3>
            <p className="text-xs sm:text-sm text-[#A5A8B0] max-w-md mx-auto">
              Create your first 2-person squad, pick a gig, invite a peer by username or name, and
              split the deliverables & payout clearly.
            </p>
            <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Create Squad</span>
            </Button>
          </div>
        ) : (
          <div className="grid xl:grid-cols-2 gap-5">
            {squads.map((squad) => {
              const members = membersBySquad[squad.id] || [];
              const me = members.find((m) => m.uid === user?.uid);
              const totalShares = members.reduce((sum, m) => sum + Number(m.shareAmount || 0), 0);
              const bothJoined = members.length >= 2;
              const bothConfirmed = bothJoined && members.every((m) => m.confirmed);
              const bothSubmitted = bothJoined && members.every((m) => hasSubmittedStatus(m.submissionStatus));
              const isSelectedOrLater = ['selected', 'in_progress', 'completed'].includes(squad.status);
              const canConfirm =
                !squad.splitLocked &&
                bothJoined &&
                Math.round(totalShares) === Math.round(squad.totalBudget) &&
                me &&
                !me.confirmed;
              const canApply =
                !squad.splitLocked &&
                bothConfirmed &&
                squad.status === 'ready_to_apply';

              return (
                <article
                  key={squad.id}
                  className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/10 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-4">
                    {/* Top row */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-lg font-bold text-[#F6F5F2] truncate">
                            {squad.name}
                          </h3>
                          <span
                            className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold capitalize ${statusBadgeStyle(
                              squad.status,
                            )}`}
                          >
                            {squad.status.replace(/_/g, ' ')}
                          </span>
                          {squad.splitLocked && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#22252B] border border-[#F6F5F2]/12 text-[11px] text-[#D6D8DF]">
                              <Lock className="h-3 w-3 text-[#F5B441]" />
                              Split locked
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#A5A8B0] mt-1">
                          {squad.gigTitle} · Due {squad.deadlineLabel}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-display font-tabular text-lg font-bold text-[#F6F5F2]">
                          ₹{squad.totalBudget.toLocaleString('en-IN')}
                        </div>
                        <div className="text-[11px] text-[#737781]">
                          Split total: ₹{totalShares.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>

                    {squad.description && (
                      <p className="text-xs text-[#A5A8B0] leading-relaxed">{squad.description}</p>
                    )}

                    {/* Members list */}
                    <div className="space-y-2.5">
                      {members.map((m) => (
                        <div
                          key={m.id}
                          className="rounded-xl bg-[#101114] border border-[#F6F5F2]/8 p-3.5 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Avatar
                                src={m.avatarUrl}
                                alt={m.name}
                                initials={m.initials}
                                size="sm"
                                tone="teal"
                              />
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-[#F6F5F2] truncate">
                                  {m.name} {m.uid === user?.uid ? '(You)' : ''}
                                </div>
                                <div className="text-[11px] text-[#48CBB4] truncate">
                                  {m.roleTitle}
                                </div>
                              </div>
                            </div>
                            <span className="font-display font-tabular text-sm font-bold text-[#F6F5F2] shrink-0">
                              ₹{m.shareAmount.toLocaleString('en-IN')}
                            </span>
                          </div>

                          <p className="text-xs text-[#A5A8B0]">{m.responsibility}</p>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#F6F5F2]/6 text-[11px]">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {!isSelectedOrLater ? (
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border ${
                                    m.confirmed
                                      ? 'bg-[#48C78E]/12 border-[#48C78E]/30 text-[#48C78E]'
                                      : 'bg-[#22252B] border-[#F6F5F2]/12 text-[#A5A8B0]'
                                  }`}
                                >
                                  {m.confirmed ? (
                                    <CheckCircle2 className="h-3 w-3" />
                                  ) : (
                                    <Clock className="h-3 w-3" />
                                  )}
                                  {m.confirmed ? 'Confirmed' : 'Pending confirmation'}
                                </span>
                              ) : (
                                <>
                                  <span
                                    className={`px-2 py-0.5 rounded-full border ${statusBadgeStyle(
                                      m.submissionStatus,
                                    )}`}
                                  >
                                    Work: {m.submissionStatus}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full border ${statusBadgeStyle(
                                      m.paymentStatus,
                                    )}`}
                                  >
                                    Payout: {m.paymentStatus}
                                  </span>
                                </>
                              )}
                            </div>

                            {!squad.splitLocked && m.uid === user?.uid && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditTarget({ squad, member: m });
                                  setEditRole(m.roleTitle);
                                  setEditResp(m.responsibility);
                                  setEditShare(String(m.shareAmount));
                                }}
                                className="text-[#48CBB4] hover:underline font-medium cursor-pointer"
                              >
                                Edit share
                              </button>
                            )}
                          </div>
                        </div>
                      ))}

                      {!bothJoined && (
                        <div className="rounded-xl border border-dashed border-[#F5B441]/30 bg-[#F5B441]/5 p-3 text-xs text-[#F5B441] flex items-center gap-2">
                          <Clock className="h-4 w-4 shrink-0" />
                          <span>Waiting for your invited partner to accept.</span>
                        </div>
                      )}
                    </div>

                    {/* Joint submission gate status once selected */}
                    {isSelectedOrLater && (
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
                            ? 'Both partners have submitted. Each member’s share becomes Payable independently as soon as the provider approves their deliverable.'
                            : 'Waiting for both squad members to submit. Neither share becomes Payable until both deliverables are submitted.'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Card action footer */}
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#F6F5F2]/8">
                    {canConfirm && (
                      <Button
                        size="sm"
                        variant="teal"
                        disabled={busyId === `confirm-${squad.id}`}
                        onClick={() => handleConfirm(squad, members)}
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Confirm my share</span>
                      </Button>
                    )}

                    {canApply && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          setApplyTarget(squad);
                          setApplyIntro('');
                        }}
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Submit squad application</span>
                      </Button>
                    )}

                    {isSelectedOrLater && me && me.submissionStatus !== 'Approved' && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          setSubmitTarget({ squad, member: me });
                          setSubTitle('');
                          setSubLink('');
                          setSubNotes('');
                          setSubAttachment(null);
                        }}
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>
                          {me.submissionStatus === 'Revision requested'
                            ? 'Resubmit deliverable'
                            : me.submissionStatus === 'Not submitted'
                              ? 'Submit my deliverable'
                              : 'Update submission'}
                        </span>
                      </Button>
                    )}

                    {!squad.splitLocked &&
                      bothJoined &&
                      Math.round(totalShares) !== Math.round(squad.totalBudget) && (
                        <span className="text-xs text-[#F48A93]">
                          Shares must sum to ₹{squad.totalBudget} (currently ₹{totalShares}).
                        </span>
                      )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Create Squad Modal */}
      <AnimatePresence>
        {createOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCreateOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleCreateSquad}
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: STUDIO_EASE }}
              className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#191B20] border border-[#F6F5F2]/12 shadow-2xl p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#F6F5F2]/8">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#F6F5F2]">
                    Create a 2-Person Squad
                  </h2>
                  <p className="text-xs text-[#A5A8B0] mt-0.5">
                    Propose responsibilities and payment shares summing exactly to the gig budget.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#F6F5F2]">Squad name</label>
                  <input
                    required
                    value={squadName}
                    onChange={(e) => setSquadName(e.target.value)}
                    placeholder="e.g. Pixel & Copy Duo"
                    className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3 text-sm text-[#F6F5F2]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#F6F5F2]">Target gig</label>
                  <select
                    value={selectedGig?.id || ''}
                    onChange={(e) => setSelectedGigId(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3 text-sm text-[#F6F5F2]"
                  >
                    {squadGigs.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title} — ₹{g.payment}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#F6F5F2]">
                  Short squad pitch (optional)
                </label>
                <input
                  value={squadDesc}
                  onChange={(e) => setSquadDesc(e.target.value)}
                  placeholder="How you two work well together on this brief"
                  className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3 text-sm text-[#F6F5F2]"
                />
              </div>

              {/* Partner search */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#F6F5F2]">
                  Invite student partner
                </label>
                <div className="relative">
                  <Search className="h-4 w-4 text-[#737781] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={partnerQuery}
                    onChange={(e) => setPartnerQuery(e.target.value)}
                    placeholder="Search by @username, name, college, or skill..."
                    className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 pl-9 pr-3 text-sm text-[#F6F5F2]"
                  />
                </div>
                {selectedPartner ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-[#48CBB4]/10 border border-[#48CBB4]/30 px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar
                        src={selectedPartner.avatarUrl}
                        alt={selectedPartner.name}
                        initials={selectedPartner.initials}
                        size="sm"
                        tone="teal"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#F6F5F2] truncate">
                          {selectedPartner.name}
                        </div>
                        <div className="text-[11px] text-[#48CBB4]">
                          @{selectedPartner.username}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedPartner(null)}
                      className="text-xs text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer"
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <div className="max-h-40 overflow-y-auto rounded-xl bg-[#101114] border border-[#F6F5F2]/8 divide-y divide-[#F6F5F2]/6">
                    {searchingPartners ? (
                      <div className="p-3 text-xs text-[#737781]">Searching registered students...</div>
                    ) : partnerResults.length === 0 ? (
                      <div className="p-3 text-xs text-[#737781]">
                        No other registered student profiles matched yet. Ask your partner to sign
                        up as a Student on GigST!
                      </div>
                    ) : (
                      partnerResults.map((p) => (
                        <button
                          key={p.uid}
                          type="button"
                          onClick={() => setSelectedPartner(p)}
                          className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#191B20] cursor-pointer transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar
                              src={p.avatarUrl}
                              alt={p.name}
                              initials={p.initials}
                              size="sm"
                              tone="brand"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#F6F5F2] truncate">
                                {p.name}
                              </div>
                              <div className="text-[11px] text-[#737781] truncate">
                                @{p.username} {p.college ? `· ${p.college}` : ''}
                              </div>
                            </div>
                          </div>
                          <span className="text-xs font-medium text-[#48CBB4] shrink-0">Select</span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Split editor */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="rounded-xl bg-[#101114] border border-[#F6F5F2]/8 p-3.5 space-y-2.5">
                  <div className="text-xs font-semibold text-[#F6F5F2]">Your role & share</div>
                  <input
                    value={creatorRole}
                    onChange={(e) => setCreatorRole(e.target.value)}
                    placeholder="Role title"
                    className="w-full h-9 rounded-lg bg-[#16181D] border border-[#F6F5F2]/10 px-2.5 text-xs text-[#F6F5F2]"
                  />
                  <input
                    value={creatorResp}
                    onChange={(e) => setCreatorResp(e.target.value)}
                    placeholder="Deliverable you own"
                    className="w-full h-9 rounded-lg bg-[#16181D] border border-[#F6F5F2]/10 px-2.5 text-xs text-[#F6F5F2]"
                  />
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[#737781]">₹</span>
                    <input
                      type="number"
                      min={1}
                      value={creatorShare}
                      onChange={(e) => setCreatorShare(e.target.value)}
                      className="w-full h-9 rounded-lg bg-[#16181D] border border-[#F6F5F2]/10 pl-6 pr-2.5 text-xs font-mono text-[#F6F5F2]"
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-[#101114] border border-[#F6F5F2]/8 p-3.5 space-y-2.5">
                  <div className="text-xs font-semibold text-[#F6F5F2]">Partner role & share</div>
                  <input
                    value={partnerRole}
                    onChange={(e) => setPartnerRole(e.target.value)}
                    placeholder="Role title"
                    className="w-full h-9 rounded-lg bg-[#16181D] border border-[#F6F5F2]/10 px-2.5 text-xs text-[#F6F5F2]"
                  />
                  <input
                    value={partnerResp}
                    onChange={(e) => setPartnerResp(e.target.value)}
                    placeholder="Deliverable partner owns"
                    className="w-full h-9 rounded-lg bg-[#16181D] border border-[#F6F5F2]/10 px-2.5 text-xs text-[#F6F5F2]"
                  />
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[#737781]">₹</span>
                    <input
                      type="number"
                      min={1}
                      value={partnerShare}
                      onChange={(e) => setPartnerShare(e.target.value)}
                      className="w-full h-9 rounded-lg bg-[#16181D] border border-[#F6F5F2]/10 pl-6 pr-2.5 text-xs font-mono text-[#F6F5F2]"
                    />
                  </div>
                </div>
              </div>

              {selectedGig && (
                <div
                  className={`rounded-xl px-3.5 py-2.5 text-xs flex items-center justify-between border ${
                    budgetMatch
                      ? 'bg-[#48C78E]/10 border-[#48C78E]/30 text-[#48C78E]'
                      : 'bg-[#F04452]/10 border-[#F04452]/30 text-[#F48A93]'
                  }`}
                >
                  <span>
                    Split sum: ₹{totalSplit.toLocaleString('en-IN')} / Gig budget: ₹
                    {selectedGig.payment.toLocaleString('en-IN')}
                  </span>
                  <span className="font-semibold">
                    {budgetMatch ? 'Exact match' : 'Adjust shares to match'}
                  </span>
                </div>
              )}

              {createError && (
                <p className="text-xs text-[#F48A93] bg-[#F04452]/10 border border-[#F04452]/25 rounded-xl px-3 py-2">
                  {createError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" size="sm" onClick={() => setCreateOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={busyId === 'create'}>
                  {busyId === 'create' ? 'Sending invite...' : 'Create & send invite'}
                </Button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Pre-Lock Share Modal */}
      <AnimatePresence>
        {editTarget && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditTarget(null)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleSaveProposal}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="relative z-10 w-full max-w-md rounded-2xl bg-[#191B20] border border-[#F6F5F2]/12 p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-[#F6F5F2]">
                Edit your proposal
              </h2>
              <p className="text-xs text-[#A5A8B0]">
                Changing your role or share resets confirmation so both members approve the final
                terms. Total shares must equal ₹{editTarget.squad.totalBudget}.
              </p>
              <input
                required
                value={editRole}
                onChange={(e) => setEditRole(e.target.value)}
                placeholder="Role title"
                className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3 text-sm text-[#F6F5F2]"
              />
              <textarea
                required
                rows={3}
                value={editResp}
                onChange={(e) => setEditResp(e.target.value)}
                placeholder="Deliverable responsibility"
                className="w-full rounded-xl bg-[#101114] border border-[#F6F5F2]/10 p-3 text-sm text-[#F6F5F2] resize-none"
              />
              <input
                type="number"
                required
                min={1}
                value={editShare}
                onChange={(e) => setEditShare(e.target.value)}
                className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3 text-sm font-mono text-[#F6F5F2]"
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={() => setEditTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={busyId === `edit-${editTarget.member.id}`}>
                  Save proposal
                </Button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Combined Squad Application Modal */}
      <AnimatePresence>
        {applyTarget && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setApplyTarget(null)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleApplyCombined}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="relative z-10 w-full max-w-md rounded-2xl bg-[#191B20] border border-[#F6F5F2]/12 p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-[#F6F5F2]">
                Submit combined squad application
              </h2>
              <p className="text-xs text-[#A5A8B0]">
                One shared application will be sent to the provider for{' '}
                <span className="text-[#F6F5F2] font-medium">{applyTarget.gigTitle}</span> with both
                agreed roles and shares.
              </p>
              <textarea
                rows={4}
                required
                value={applyIntro}
                onChange={(e) => setApplyIntro(e.target.value)}
                placeholder="Write a short pitch explaining how your squad will complete the brief cleanly..."
                className="w-full rounded-xl bg-[#101114] border border-[#F6F5F2]/10 p-3 text-sm text-[#F6F5F2] resize-none"
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={() => setApplyTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={busyId === `apply-${applyTarget.id}`}>
                  {busyId === `apply-${applyTarget.id}` ? 'Submitting...' : 'Submit application'}
                </Button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Submit Squad Member Deliverable Modal */}
      <AnimatePresence>
        {submitTarget && user && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSubmitTarget(null)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleSubmitDeliverable}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#191B20] border border-[#F6F5F2]/12 p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#F6F5F2]">
                    Submit your deliverable
                  </h2>
                  <p className="text-xs text-[#A5A8B0] mt-0.5">
                    {submitTarget.member.roleTitle} · Share: ₹
                    {submitTarget.member.shareAmount.toLocaleString('en-IN')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSubmitTarget(null)}
                  className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#F6F5F2]">Deliverable title</label>
                <input
                  required
                  value={subTitle}
                  onChange={(e) => setSubTitle(e.target.value)}
                  placeholder="e.g. Final event poster set (3 PNGs)"
                  className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3 text-sm text-[#F6F5F2]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#F6F5F2]">
                  Deliverable link (Drive / Figma / Canva / GitHub)
                </label>
                <input
                  type="url"
                  value={subLink}
                  onChange={(e) => setSubLink(e.target.value)}
                  placeholder="https://..."
                  className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3 text-sm text-[#F6F5F2]"
                />
              </div>

              <MediaUpload
                label="Optional file attachment"
                helper="Images, PDF, ZIP, DOCX (max 15 MB)"
                kind="attachment"
                storageFolder={`submissions/${submitTarget.squad.applicationId || submitTarget.squad.id}/${user.uid}`}
                currentUrl={subAttachment?.url}
                currentPath={subAttachment?.path}
                currentName={subAttachment?.fileName}
                onUploaded={(res) => setSubAttachment(res)}
                onRemoved={() => setSubAttachment(null)}
              />

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#F6F5F2]">Completion notes</label>
                <textarea
                  rows={3}
                  value={subNotes}
                  onChange={(e) => setSubNotes(e.target.value)}
                  placeholder="Briefly describe what you delivered..."
                  className="w-full rounded-xl bg-[#101114] border border-[#F6F5F2]/10 p-3 text-sm text-[#F6F5F2] resize-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={() => setSubmitTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={busyId === `sub-${submitTarget.squad.id}`}>
                  {busyId === `sub-${submitTarget.squad.id}` ? 'Submitting...' : 'Submit deliverable'}
                </Button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
