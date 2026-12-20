import {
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
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { GigCategoryValue, GigWorkMode, ProviderType, UserRole } from '../types/gigst';

export interface FSUserAccount {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  onboardingCompleted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FSStudentProfile {
  uid: string;
  username: string;
  name: string;
  initials: string;
  avatarUrl?: string;
  avatarStoragePath?: string;
  college?: string;
  course?: string;
  year?: string;
  city?: string;
  bio?: string;
  onboardingCompleted: boolean;
  onboardingSkipped?: boolean;
  interests?: string[];
  tools?: string[];
  skills?: Array<{ id: string; name: string; evidence: 'self-reported' | 'portfolio-backed' | 'verified'; source?: string }>;
  portfolioLinks?: Array<{
    id: string;
    label: string;
    url: string;
    imageUrl?: string;
    imageStoragePath?: string;
    relatedSkill?: string;
    sourceType?: 'self-uploaded' | 'gigst-verified';
  }>;
  availability?: { hoursPerWeek: string; workMode: 'Remote' | 'Onsite' | 'Both'; preferredCategories: GigCategoryValue[] };
  completedGigsCount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FSProviderProfile {
  uid: string;
  name: string;
  brandName: string;
  providerType: ProviderType;
  websiteUrl?: string;
  description?: string;
  avatarUrl?: string;
  avatarStoragePath?: string;
  initials?: string;
  city?: string;
  verified: boolean;
  verificationStatus: 'Unverified' | 'Verified partner' | 'Demo provider';
  onboardingCompleted: boolean;
  responseTime?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FSGig {
  id: string;
  providerId: string;
  providerBrandName?: string;
  providerVerificationStatus?: 'Unverified' | 'Verified partner' | 'Demo provider';
  title: string;
  category: GigCategoryValue;
  status: 'draft' | 'published' | 'closed' | 'in_progress' | 'completed' | 'cancelled';
  payment: number;
  deadlineDate: string;
  workMode: GigWorkMode;
  location?: string;
  experienceLevel?: 'No experience needed' | 'Beginner friendly' | 'Some experience';
  beginnerFriendly?: boolean;
  hiringType?: 'Individual' | 'Team';
  studentsRequired?: number;
  summary: string;
  description?: string;
  deliverables?: string[];
  requiredSkills?: string[];
  submissionFormat?: string;
  portfolioRequired?: boolean;
  allowedRevisions?: number;
  expectedReviewTime?: string;
  revisionConditions?: string;
  mediaUrl?: string;
  mediaStoragePath?: string;
  isQuick?: boolean;
  squadAllowed?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FSNotification {
  id: string;
  recipientUid: string;
  senderUid?: string;
  title: string;
  detail: string;
  route?: string;
  category?: string;
  dedupKey?: string;
  read: boolean;
  createdAt?: unknown;
}

export interface FSEarning {
  id: string;
  studentUid: string;
  providerId: string;
  gigId: string;
  applicationId: string;
  squadId?: string;
  gigTitle?: string;
  providerName?: string;
  amount: number;
  status: 'On hold' | 'Payable' | 'Paid';
  note?: string;
  prototypeSimulated: true;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ReportReason =
  | 'Unpaid or fake gig'
  | 'Application fee requested'
  | 'Misleading scope'
  | 'Harassment or unsafe request'
  | 'Other';

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function normalizeUsername(raw: string): string {
  const cleaned = raw.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 28);
  return cleaned.length >= 3 ? cleaned : `user_${cleaned || 'st'}${Math.floor(Math.random() * 900 + 100)}`.slice(0, 28);
}

export async function fetchUserAccount(uid: string): Promise<FSUserAccount | null> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as FSUserAccount) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }
}

export async function fetchStudentProfile(uid: string): Promise<FSStudentProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'studentProfiles', uid));
    return snap.exists() ? (snap.data() as FSStudentProfile) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `studentProfiles/${uid}`);
  }
}

export async function fetchProviderProfile(uid: string): Promise<FSProviderProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'providerProfiles', uid));
    return snap.exists() ? (snap.data() as FSProviderProfile) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `providerProfiles/${uid}`);
  }
}

export async function updateStudentProfileDoc(
  uid: string,
  patch: Partial<Omit<FSStudentProfile, 'uid' | 'createdAt' | 'completedGigsCount'>>,
): Promise<void> {
  const path = `studentProfiles/${uid}`;
  try {
    await updateDoc(doc(db, 'studentProfiles', uid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateProviderProfileDoc(
  uid: string,
  patch: Partial<Omit<FSProviderProfile, 'uid' | 'createdAt' | 'verified' | 'verificationStatus'>>,
): Promise<void> {
  const path = `providerProfiles/${uid}`;
  try {
    await updateDoc(doc(db, 'providerProfiles', uid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function searchStudentProfiles(searchTerm: string, excludeUid?: string): Promise<FSStudentProfile[]> {
  const path = 'studentProfiles';
  try {
    const q = query(collection(db, path), limit(40));
    const snap = await getDocs(q);
    const term = searchTerm.trim().toLowerCase().replace(/^@/, '');
    return snap.docs
      .map((d) => d.data() as FSStudentProfile)
      .filter((profile) => {
        if (excludeUid && profile.uid === excludeUid) return false;
        if (!term) return true;
        return (
          profile.username.toLowerCase().includes(term) ||
          profile.name.toLowerCase().includes(term) ||
          (profile.college || '').toLowerCase().includes(term) ||
          (profile.skills || []).some((s) => s.name.toLowerCase().includes(term))
        );
      });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveGigToFirestore(gig: Omit<FSGig, 'createdAt' | 'updatedAt'>, isNew: boolean): Promise<void> {
  const path = `gigs/${gig.id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'gigs', gig.id), {
        ...gig,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'gigs', gig.id), {
        title: gig.title,
        category: gig.category,
        status: gig.status,
        payment: gig.payment,
        deadlineDate: gig.deadlineDate,
        workMode: gig.workMode,
        location: gig.location || 'Remote',
        experienceLevel: gig.experienceLevel || 'No experience needed',
        beginnerFriendly: gig.beginnerFriendly ?? true,
        hiringType: gig.hiringType || 'Individual',
        studentsRequired: gig.studentsRequired || 1,
        summary: gig.summary,
        description: gig.description || gig.summary,
        deliverables: gig.deliverables || [],
        requiredSkills: gig.requiredSkills || [],
        submissionFormat: gig.submissionFormat || 'Link or file export',
        portfolioRequired: gig.portfolioRequired ?? false,
        allowedRevisions: gig.allowedRevisions ?? 1,
        expectedReviewTime: gig.expectedReviewTime || '48 hrs',
        revisionConditions: gig.revisionConditions || '',
        mediaUrl: gig.mediaUrl || '',
        mediaStoragePath: gig.mediaStoragePath || '',
        isQuick: gig.isQuick ?? false,
        squadAllowed: gig.squadAllowed ?? true,
        providerBrandName: gig.providerBrandName || '',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function createNotificationDoc(input: {
  id?: string;
  recipientUid: string;
  senderUid?: string;
  title: string;
  detail: string;
  route?: string;
  category?: string;
  dedupKey?: string;
}): Promise<boolean> {
  const safeId = (input.id ? input.id.replace(/[^a-zA-Z0-9_-]/g, '') : makeSafeId('notif')).slice(0, 128);
  try {
    const docRef = doc(db, 'notifications', safeId);
    if (input.id) {
      const existingSnap = await getDoc(docRef);
      if (existingSnap.exists()) return false;
    }
    const payload: Record<string, unknown> = {
      id: safeId,
      recipientUid: input.recipientUid,
      senderUid: input.senderUid || '',
      title: input.title.slice(0, 120),
      detail: input.detail.slice(0, 360),
      route: (input.route || '').slice(0, 160),
      read: false,
      createdAt: serverTimestamp(),
    };
    if (input.category) payload.category = input.category.slice(0, 40);
    if (input.dedupKey) payload.dedupKey = input.dedupKey.slice(0, 100);
    await setDoc(docRef, payload);
    return true;
  } catch (err) {
    console.warn('Could not send notification:', err);
    return false;
  }
}

export function subscribeNotifications(
  uid: string,
  onData: (items: FSNotification[]) => void,
): Unsubscribe {
  const path = 'notifications';
  const q = query(
    collection(db, path),
    where('recipientUid', '==', uid),
    limit(40),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as FSNotification));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    },
  );
}

export async function markNotificationReadDoc(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', id), { read: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${id}`);
  }
}

export function subscribePublishedGigs(onData: (items: FSGig[]) => void): Unsubscribe {
  const path = 'gigs';
  const q = query(collection(db, path), where('status', 'in', ['published', 'in_progress']), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as FSGig));
    },
    (err) => {
      console.warn('Published gigs listener warning:', err);
    },
  );
}

export function subscribeStudentEarnings(
  studentUid: string,
  onData: (items: FSEarning[]) => void,
): Unsubscribe {
  const path = 'earnings';
  const q = query(collection(db, path), where('studentUid', '==', studentUid), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as FSEarning));
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    },
  );
}

export async function submitGigReport(input: {
  gigId: string;
  gigTitle: string;
  providerId: string;
  reporterUid: string;
  reason: ReportReason;
  details: string;
}): Promise<string> {
  const id = makeSafeId('rep');
  try {
    await setDoc(doc(db, 'reports', id), {
      id,
      gigId: input.gigId,
      gigTitle: input.gigTitle.slice(0, 140),
      providerId: input.providerId,
      reporterUid: input.reporterUid,
      reason: input.reason,
      details: input.details.trim().slice(0, 1000),
      status: 'open',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `reports/${id}`);
  }
}
