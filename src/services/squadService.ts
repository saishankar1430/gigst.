import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { createNotificationDoc, makeSafeId, type FSStudentProfile } from './firestoreService';

export type SquadStatus =
  | 'forming'
  | 'pending_confirmation'
  | 'ready_to_apply'
  | 'applied'
  | 'selected'
  | 'in_progress'
  | 'completed'
  | 'rejected'
  | 'cancelled';

export type SquadSubmissionStatus =
  | 'Not submitted'
  | 'Submitted'
  | 'Revision requested'
  | 'Resubmitted'
  | 'Approved';

export type SquadPaymentStatus = 'On hold' | 'Payable' | 'Paid';

export interface FSSquad {
  id: string;
  name: string;
  description: string;
  creatorUid: string;
  memberUids: string[];
  maxMembers: number;
  gigId: string;
  gigTitle: string;
  providerId: string;
  totalBudget: number;
  deadlineLabel: string;
  status: SquadStatus;
  splitLocked: boolean;
  applicationId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FSSquadInvitation {
  id: string;
  squadId: string;
  squadName: string;
  gigId: string;
  gigTitle: string;
  fromUid: string;
  fromName: string;
  toUid: string;
  toName: string;
  proposedRole: string;
  proposedResponsibility: string;
  proposedShare: number;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FSSquadMember {
  id: string; // deterministic: `${squadId}_${uid}`
  squadId: string;
  uid: string;
  providerId: string;
  name: string;
  initials: string;
  avatarUrl?: string;
  roleTitle: string;
  responsibility: string;
  shareAmount: number;
  confirmed: boolean;
  submissionStatus: SquadSubmissionStatus;
  paymentStatus: SquadPaymentStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FSSubmission {
  id: string;
  applicationId: string;
  gigId: string;
  providerId: string;
  studentUid: string;
  squadId?: string;
  title: string;
  version: number;
  linkUrl?: string;
  attachmentUrl?: string;
  attachmentPath?: string;
  attachmentName?: string;
  notes?: string;
  reviewStatus: 'Submitted' | 'Revision requested' | 'Resubmitted' | 'Approved';
  revisionNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export function squadMemberDocId(squadId: string, uid: string): string {
  return `${squadId}_${uid}`;
}

export function hasSubmittedStatus(status: SquadSubmissionStatus): boolean {
  return status === 'Submitted' || status === 'Resubmitted' || status === 'Approved';
}

export function subscribeUserSquads(uid: string, onData: (squads: FSSquad[]) => void): Unsubscribe {
  const path = 'squads';
  const q = query(
    collection(db, path),
    where('memberUids', 'array-contains', uid),
    limit(30),
  );
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => d.data() as FSSquad)),
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export function subscribeProviderSquads(providerId: string, onData: (squads: FSSquad[]) => void): Unsubscribe {
  const path = 'squads';
  const q = query(collection(db, path), where('providerId', '==', providerId), limit(50));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => d.data() as FSSquad)),
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export function subscribeIncomingInvitations(
  uid: string,
  onData: (items: FSSquadInvitation[]) => void,
): Unsubscribe {
  const path = 'squadInvitations';
  const q = query(collection(db, path), where('toUid', '==', uid), limit(30));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => d.data() as FSSquadInvitation)),
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export function subscribeSentInvitations(
  uid: string,
  onData: (items: FSSquadInvitation[]) => void,
): Unsubscribe {
  const path = 'squadInvitations';
  const q = query(collection(db, path), where('fromUid', '==', uid), limit(30));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => d.data() as FSSquadInvitation)),
    (err) => handleFirestoreError(err, OperationType.LIST, path),
  );
}

export async function fetchSquadMembersForSquad(squad: FSSquad): Promise<FSSquadMember[]> {
  const results: FSSquadMember[] = [];
  for (const memberUid of squad.memberUids) {
    const id = squadMemberDocId(squad.id, memberUid);
    try {
      const snap = await getDoc(doc(db, 'squadMembers', id));
      if (snap.exists()) results.push(snap.data() as FSSquadMember);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `squadMembers/${id}`);
    }
  }
  return results;
}

export async function createStudentSquad(params: {
  name: string;
  description: string;
  creator: FSStudentProfile;
  gig: { id: string; title: string; providerId: string; payment: number; deadlineLabel: string };
  creatorRole: string;
  creatorResponsibility: string;
  creatorShare: number;
  partner: FSStudentProfile;
  partnerRole: string;
  partnerResponsibility: string;
  partnerShare: number;
}): Promise<{ squadId: string; invitationId: string }> {
  const {
    name,
    description,
    creator,
    gig,
    creatorRole,
    creatorResponsibility,
    creatorShare,
    partner,
    partnerRole,
    partnerResponsibility,
    partnerShare,
  } = params;

  if (partner.uid === creator.uid) {
    throw new Error('You cannot invite yourself to a squad.');
  }
  if (Math.round(creatorShare + partnerShare) !== Math.round(gig.payment)) {
    throw new Error(
      `Payment shares (₹${creatorShare} + ₹${partnerShare} = ₹${creatorShare + partnerShare}) must equal the gig budget (₹${gig.payment}).`,
    );
  }
  if (creatorShare <= 0 || partnerShare <= 0) {
    throw new Error('Both members must have a share greater than ₹0.');
  }

  // Prevent duplicate pending invitation from this creator to the same partner for this gig
  const dupQ = query(
    collection(db, 'squadInvitations'),
    where('fromUid', '==', creator.uid),
    limit(40),
  );
  const dupSnap = await getDocs(dupQ);
  const hasDuplicate = dupSnap.docs.some((d) => {
    const inv = d.data() as FSSquadInvitation;
    return inv.toUid === partner.uid && inv.gigId === gig.id && inv.status === 'pending';
  });
  if (hasDuplicate) {
    throw new Error(`You already have a pending invitation to ${partner.name} for this gig.`);
  }

  const squadId = makeSafeId('squad');
  const memberId = squadMemberDocId(squadId, creator.uid);
  const invitationId = makeSafeId('inv');

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'squads', squadId), {
      id: squadId,
      name: name.trim().slice(0, 80),
      description: description.trim().slice(0, 400),
      creatorUid: creator.uid,
      memberUids: [creator.uid],
      maxMembers: 2,
      gigId: gig.id,
      gigTitle: gig.title.slice(0, 140),
      providerId: gig.providerId,
      totalBudget: gig.payment,
      deadlineLabel: gig.deadlineLabel.slice(0, 40),
      status: 'forming',
      splitLocked: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'squadMembers', memberId), {
      id: memberId,
      squadId,
      uid: creator.uid,
      providerId: gig.providerId,
      name: creator.name,
      initials: creator.initials,
      avatarUrl: creator.avatarUrl || '',
      roleTitle: creatorRole.trim().slice(0, 80),
      responsibility: creatorResponsibility.trim().slice(0, 400),
      shareAmount: creatorShare,
      confirmed: false,
      submissionStatus: 'Not submitted',
      paymentStatus: 'On hold',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'squadInvitations', invitationId), {
      id: invitationId,
      squadId,
      squadName: name.trim().slice(0, 80),
      gigId: gig.id,
      gigTitle: gig.title.slice(0, 140),
      fromUid: creator.uid,
      fromName: creator.name,
      toUid: partner.uid,
      toName: partner.name,
      proposedRole: partnerRole.trim().slice(0, 80),
      proposedResponsibility: partnerResponsibility.trim().slice(0, 300),
      proposedShare: partnerShare,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    await createNotificationDoc({
      recipientUid: partner.uid,
      senderUid: creator.uid,
      title: `Squad invite: ${name}`,
      detail: `${creator.name} invited you for "${gig.title}" with a proposed ₹${partnerShare} share.`,
      route: '/student/squad',
    });

    return { squadId, invitationId };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `squads/${squadId}`);
  }
}

export async function respondToSquadInvitation(
  invitation: FSSquadInvitation,
  student: FSStudentProfile,
  decision: 'accepted' | 'rejected',
): Promise<void> {
  const path = `squadInvitations/${invitation.id}`;
  try {
    if (decision === 'rejected') {
      await updateDoc(doc(db, 'squadInvitations', invitation.id), {
        status: 'rejected',
        updatedAt: serverTimestamp(),
      });
      await createNotificationDoc({
        recipientUid: invitation.fromUid,
        senderUid: student.uid,
        title: `Invitation declined`,
        detail: `${student.name} declined the invite for squad "${invitation.squadName}".`,
        route: '/student/squad',
      });
      return;
    }

    const squadSnap = await getDoc(doc(db, 'squads', invitation.squadId));
    if (!squadSnap.exists()) throw new Error('Squad no longer exists.');
    const squad = squadSnap.data() as FSSquad;
    if (squad.splitLocked) throw new Error('This squad arrangement is already locked.');

    const batch = writeBatch(db);
    batch.update(doc(db, 'squadInvitations', invitation.id), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'squads', invitation.squadId), {
      memberUids: arrayUnion(student.uid),
      status: 'pending_confirmation',
      updatedAt: serverTimestamp(),
    });

    const memberId = squadMemberDocId(invitation.squadId, student.uid);
    batch.set(doc(db, 'squadMembers', memberId), {
      id: memberId,
      squadId: invitation.squadId,
      uid: student.uid,
      providerId: squad.providerId,
      name: student.name,
      initials: student.initials,
      avatarUrl: student.avatarUrl || '',
      roleTitle: invitation.proposedRole || 'Squad Partner',
      responsibility: invitation.proposedResponsibility || 'Deliver assigned section',
      shareAmount: invitation.proposedShare,
      confirmed: false,
      submissionStatus: 'Not submitted',
      paymentStatus: 'On hold',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    await createNotificationDoc({
      recipientUid: invitation.fromUid,
      senderUid: student.uid,
      title: `${student.name} joined ${invitation.squadName}`,
      detail: 'Both members now need to confirm responsibilities & payment shares before applying.',
      route: '/student/squad',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function cancelSquadInvitation(invitation: FSSquadInvitation): Promise<void> {
  try {
    await updateDoc(doc(db, 'squadInvitations', invitation.id), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `squadInvitations/${invitation.id}`);
  }
}

export async function confirmSquadMemberAgreement(
  squad: FSSquad,
  allMembers: FSSquadMember[],
  myUid: string,
): Promise<{ readyToApply: boolean }> {
  if (allMembers.length < 2) {
    throw new Error('Invite and wait for your partner to accept before confirming.');
  }
  const sum = allMembers.reduce((acc, m) => acc + Number(m.shareAmount || 0), 0);
  if (Math.round(sum) !== Math.round(squad.totalBudget)) {
    throw new Error(
      `Total member shares (₹${sum}) must equal the gig budget (₹${squad.totalBudget}).`,
    );
  }

  const myMemberId = squadMemberDocId(squad.id, myUid);
  const bothConfirmed = allMembers.every((m) => (m.uid === myUid ? true : m.confirmed));

  try {
    await updateDoc(doc(db, 'squadMembers', myMemberId), {
      confirmed: true,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'squads', squad.id), {
      status: bothConfirmed ? 'ready_to_apply' : 'pending_confirmation',
      updatedAt: serverTimestamp(),
    });

    const partner = allMembers.find((m) => m.uid !== myUid);
    if (partner) {
      await createNotificationDoc({
        recipientUid: partner.uid,
        senderUid: myUid,
        title: bothConfirmed ? `Squad ready to apply!` : `Partner confirmed split`,
        detail: bothConfirmed
          ? `Both members confirmed "${squad.name}". You can now submit one combined squad application.`
          : `Your partner confirmed the split for "${squad.name}". Review and confirm your share.`,
        route: '/student/squad',
      });
    }
    return { readyToApply: bothConfirmed };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `squadMembers/${myMemberId}`);
  }
}

export async function updateMemberProposal(params: {
  squad: FSSquad;
  targetMember: FSSquadMember;
  roleTitle: string;
  responsibility: string;
  shareAmount: number;
}): Promise<void> {
  if (params.squad.splitLocked) {
    throw new Error('The agreed payment split is locked after provider selection.');
  }
  const memberId = squadMemberDocId(params.squad.id, params.targetMember.uid);
  try {
    await updateDoc(doc(db, 'squadMembers', memberId), {
      roleTitle: params.roleTitle.trim().slice(0, 80),
      responsibility: params.responsibility.trim().slice(0, 400),
      shareAmount: Math.max(0, Math.round(params.shareAmount)),
      confirmed: false,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'squads', params.squad.id), {
      status: 'pending_confirmation',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `squadMembers/${memberId}`);
  }
}

export async function submitCombinedSquadApplication(params: {
  squad: FSSquad;
  members: FSSquadMember[];
  applicantUid: string;
  providerName: string;
  category: string;
  intro: string;
}): Promise<string> {
  const { squad, members, applicantUid, providerName, category, intro } = params;
  if (members.length < 2) {
    throw new Error('Both squad members must join before submitting.');
  }
  const sum = members.reduce((acc, m) => acc + Number(m.shareAmount || 0), 0);
  if (Math.round(sum) !== Math.round(squad.totalBudget)) {
    throw new Error(`Shares must equal ₹${squad.totalBudget} (currently ₹${sum}).`);
  }
  if (!members.every((m) => m.confirmed)) {
    throw new Error('Both members must confirm responsibilities and payment shares first.');
  }

  const appId = makeSafeId('app-sq');
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'applications', appId), {
      id: appId,
      gigId: squad.gigId,
      providerId: squad.providerId,
      applicantUid,
      memberUids: squad.memberUids,
      isSquad: true,
      squadId: squad.id,
      squadName: squad.name,
      gigTitle: squad.gigTitle,
      providerName,
      category,
      payment: squad.totalBudget,
      deadlineLabel: squad.deadlineLabel,
      status: 'Applied',
      shortlisted: false,
      intro: intro.trim().slice(0, 1500),
      suitability: members.map((m) => `${m.name} (${m.roleTitle}): ${m.responsibility} — ₹${m.shareAmount}`).join(' | ').slice(0, 1000),
      selectedSkills: members.map((m) => m.roleTitle).slice(0, 10),
      nextAction: 'Wait for provider review',
      statusNote: `Combined squad application submitted by "${squad.name}".`,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'squads', squad.id), {
      status: 'applied',
      applicationId: appId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    await createNotificationDoc({
      recipientUid: squad.providerId,
      senderUid: applicantUid,
      title: `Squad applied: ${squad.name}`,
      detail: `${members.map((m) => m.name).join(' & ')} applied together for "${squad.gigTitle}" (₹${squad.totalBudget}).`,
      route: '/provider/applicants',
    });

    return appId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `applications/${appId}`);
  }
}

export async function providerSelectSquad(params: {
  squad: FSSquad;
  members: FSSquadMember[];
  providerName: string;
}): Promise<void> {
  const { squad, members, providerName } = params;
  if (!squad.applicationId) {
    throw new Error('No squad application linked.');
  }
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'squads', squad.id), {
      status: 'selected',
      splitLocked: true, // CRITICAL: Lock agreed payment shares upon selection!
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'applications', squad.applicationId), {
      status: 'Selected',
      shortlisted: false,
      nextAction: 'Each member submits their assigned deliverable',
      statusNote: `Selected by ${providerName}! Payment split is locked; both members must submit before either share becomes payable.`,
      updatedAt: serverTimestamp(),
    });

    // Initialize independent simulated earning rows (both ON HOLD!)
    for (const member of members) {
      const earningId = `earn-${squad.id}-${member.uid}`.replace(/[^a-zA-Z0-9_-]/g, '');
      batch.set(doc(db, 'earnings', earningId), {
        id: earningId,
        studentUid: member.uid,
        providerId: squad.providerId,
        gigId: squad.gigId,
        applicationId: squad.applicationId,
        squadId: squad.id,
        gigTitle: squad.gigTitle,
        providerName,
        amount: member.shareAmount,
        status: 'On hold',
        note: 'On hold until both squad members submit and your deliverable is approved.',
        prototypeSimulated: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();

    for (const member of members) {
      await createNotificationDoc({
        recipientUid: member.uid,
        senderUid: squad.providerId,
        title: `Squad selected: ${squad.gigTitle}`,
        detail: `${providerName} selected "${squad.name}". Your locked share is ₹${member.shareAmount}.`,
        route: '/student/squad',
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `squads/${squad.id}`);
  }
}

export async function providerRejectSquad(squad: FSSquad, members: FSSquadMember[]): Promise<void> {
  if (!squad.applicationId) return;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'squads', squad.id), {
      status: 'rejected',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'applications', squad.applicationId), {
      status: 'Rejected',
      shortlisted: false,
      statusNote: 'Provider declined this squad application.',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    for (const m of members) {
      await createNotificationDoc({
        recipientUid: m.uid,
        senderUid: squad.providerId,
        title: `Squad application update`,
        detail: `The provider declined "${squad.name}" for ${squad.gigTitle}.`,
        route: '/student/squad',
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `squads/${squad.id}`);
  }
}

export async function submitSquadMemberDeliverable(params: {
  squad: FSSquad;
  member: FSSquadMember;
  title: string;
  linkUrl?: string;
  attachmentUrl?: string;
  attachmentPath?: string;
  attachmentName?: string;
  notes?: string;
}): Promise<void> {
  const { squad, member, title, linkUrl, attachmentUrl, attachmentPath, attachmentName, notes } = params;
  if (!squad.applicationId) throw new Error('Squad application not found.');

  const isResubmit = member.submissionStatus === 'Revision requested' || member.submissionStatus === 'Resubmitted';
  const nextStatus: SquadSubmissionStatus = isResubmit ? 'Resubmitted' : 'Submitted';
  const subId = `sub-${squad.id}-${member.uid}`.replace(/[^a-zA-Z0-9_-]/g, '');

  try {
    const existingSub = await getDoc(doc(db, 'submissions', subId));
    const nextVersion = existingSub.exists()
      ? ((existingSub.data() as FSSubmission).version || 1) + 1
      : 1;

    const batch = writeBatch(db);
    if (existingSub.exists()) {
      batch.update(doc(db, 'submissions', subId), {
        title: title.trim().slice(0, 140),
        version: nextVersion,
        linkUrl: (linkUrl || '').slice(0, 1024),
        attachmentUrl: (attachmentUrl || '').slice(0, 1024),
        attachmentPath: (attachmentPath || '').slice(0, 300),
        attachmentName: (attachmentName || '').slice(0, 200),
        notes: (notes || '').slice(0, 1500),
        reviewStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(doc(db, 'submissions', subId), {
        id: subId,
        applicationId: squad.applicationId,
        gigId: squad.gigId,
        providerId: squad.providerId,
        studentUid: member.uid,
        squadId: squad.id,
        title: title.trim().slice(0, 140),
        version: 1,
        linkUrl: (linkUrl || '').slice(0, 1024),
        attachmentUrl: (attachmentUrl || '').slice(0, 1024),
        attachmentPath: (attachmentPath || '').slice(0, 300),
        attachmentName: (attachmentName || '').slice(0, 200),
        notes: (notes || '').slice(0, 1500),
        reviewStatus: 'Submitted',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // Update member submission status ONLY — paymentStatus stays untouched (On hold)!
    batch.update(doc(db, 'squadMembers', squadMemberDocId(squad.id, member.uid)), {
      submissionStatus: nextStatus,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    await createNotificationDoc({
      recipientUid: squad.providerId,
      senderUid: member.uid,
      title: isResubmit ? `Squad resubmission: ${member.name}` : `Squad deliverable submitted`,
      detail: `${member.name} submitted "${title}" for "${squad.name}". Both partners must submit before payout eligibility unlocks.`,
      route: '/provider/active-work',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `submissions/${subId}`);
  }
}

export async function reviewSquadMemberDeliverable(params: {
  squad: FSSquad;
  allMembers: FSSquadMember[];
  targetMember: FSSquadMember;
  decision: 'Approved' | 'Revision requested';
  revisionNote?: string;
}): Promise<{ paymentEligible: boolean; reason: string }> {
  const { squad, allMembers, targetMember, decision, revisionNote } = params;

  // CRITICAL JOINT SUBMISSION CONDITION:
  // Neither partner's share becomes eligible/payable until BOTH partners have submitted!
  const allSubmitted = allMembers.length >= 2 && allMembers.every((m) => hasSubmittedStatus(m.submissionStatus));
  const subId = `sub-${squad.id}-${targetMember.uid}`.replace(/[^a-zA-Z0-9_-]/g, '');
  const earningId = `earn-${squad.id}-${targetMember.uid}`.replace(/[^a-zA-Z0-9_-]/g, '');

  if (decision === 'Approved' && !allSubmitted) {
    throw new Error('Both squad partners must submit their deliverables before either share can be approved as payable.');
  }

  const nextPaymentStatus: SquadPaymentStatus =
    decision === 'Approved' && allSubmitted ? 'Payable' : 'On hold';

  try {
    const batch = writeBatch(db);
    const subSnap = await getDoc(doc(db, 'submissions', subId));
    if (subSnap.exists()) {
      batch.update(doc(db, 'submissions', subId), {
        reviewStatus: decision,
        revisionNote: (revisionNote || '').slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'squadMembers', squadMemberDocId(squad.id, targetMember.uid)), {
      submissionStatus: decision,
      paymentStatus: nextPaymentStatus,
      updatedAt: serverTimestamp(),
    });

    const earnSnap = await getDoc(doc(db, 'earnings', earningId));
    if (earnSnap.exists()) {
      batch.update(doc(db, 'earnings', earningId), {
        status: nextPaymentStatus,
        note:
          decision === 'Approved'
            ? `Approved! ₹${targetMember.shareAmount} is now eligible for simulated payout.`
            : `Revision requested — ₹${targetMember.shareAmount} stays on hold until approved.`,
        updatedAt: serverTimestamp(),
      });
    }

    // If all members are now Approved, mark squad completed
    const allApprovedAfter = allMembers.every((m) =>
      m.uid === targetMember.uid ? decision === 'Approved' : m.submissionStatus === 'Approved',
    );
    if (allApprovedAfter) {
      batch.update(doc(db, 'squads', squad.id), {
        status: 'completed',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();

    await createNotificationDoc({
      recipientUid: targetMember.uid,
      senderUid: squad.providerId,
      title: decision === 'Approved' ? `Deliverable approved — ₹${targetMember.shareAmount} payable` : `Revision requested`,
      detail:
        decision === 'Approved'
          ? `Both squad deliverables are in and yours is approved. ₹${targetMember.shareAmount} is now Payable.`
          : `${revisionNote || 'Check feedback and upload a revised version.'} Payout stays on hold.`,
      route: '/student/squad',
    });

    return {
      paymentEligible: nextPaymentStatus === 'Payable',
      reason:
        nextPaymentStatus === 'Payable'
          ? `${targetMember.name}'s ₹${targetMember.shareAmount} share is now Payable.`
          : `${targetMember.name}'s ₹${targetMember.shareAmount} share remains On hold.`,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `squadMembers/${squad.id}_${targetMember.uid}`);
  }
}

export async function markSquadMemberPaid(squad: FSSquad, member: FSSquadMember): Promise<void> {
  if (member.paymentStatus !== 'Payable') {
    throw new Error('Only Payable shares (approved after joint submission) can be marked Paid.');
  }
  const earningId = `earn-${squad.id}-${member.uid}`.replace(/[^a-zA-Z0-9_-]/g, '');
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'squadMembers', squadMemberDocId(squad.id, member.uid)), {
      paymentStatus: 'Paid',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'earnings', earningId), {
      status: 'Paid',
      note: `Simulated payout recorded for ${member.name}.`,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    await createNotificationDoc({
      recipientUid: member.uid,
      senderUid: squad.providerId,
      title: `₹${member.shareAmount} marked Paid (simulated)`,
      detail: `Your squad share for "${squad.gigTitle}" has been recorded as Paid.`,
      route: '/student/earnings',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `earnings/${earningId}`);
  }
}

export async function fetchSubmissionBySquadMember(
  squadId: string,
  studentUid: string,
): Promise<FSSubmission | null> {
  const subId = `sub-${squadId}-${studentUid}`.replace(/[^a-zA-Z0-9_-]/g, '');
  try {
    const snap = await getDoc(doc(db, 'submissions', subId));
    return snap.exists() ? (snap.data() as FSSubmission) : null;
  } catch {
    return null;
  }
}
