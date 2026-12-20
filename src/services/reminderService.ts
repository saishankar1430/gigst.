import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { ApplicationRecord, Gig, StudentRecord } from '../types/gigst';
import { createNotificationDoc } from './firestoreService';

export type ReminderFrequency = 'daily' | 'weekdays' | 'twice_weekly';

export interface ReminderCategories {
  nextStep: boolean;
  deadlines: boolean;
  revisions: boolean;
  savedGigs: boolean;
  profileTips: boolean;
}

export interface ReminderPreferences {
  uid: string;
  enabled: boolean;
  preferredTime: string; // HH:mm
  categories: ReminderCategories;
  paused: boolean;
  quietHoursStart: string; // HH:mm
  quietHoursEnd: string; // HH:mm
  frequency: ReminderFrequency;
  lastSimulatedCheckDate?: string;
  existsInFirestore?: boolean;
}

export interface NextStepRecommendation {
  key: string;
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaTo: string;
  tone: 'brand' | 'teal' | 'amber' | 'lime';
  progressLabel?: string;
}

export interface SmartReminderCandidate {
  idSuffix: string;
  dedupKey: string;
  category: keyof ReminderCategories;
  title: string;
  detail: string;
  route: string;
}

export function createDefaultReminderPreferences(uid: string): ReminderPreferences {
  return {
    uid,
    enabled: true,
    preferredTime: '18:00',
    categories: {
      nextStep: true,
      deadlines: true,
      revisions: true,
      savedGigs: true,
      profileTips: true,
    },
    paused: false,
    quietHoursStart: '22:00',
    quietHoursEnd: '08:00',
    frequency: 'daily',
    lastSimulatedCheckDate: '',
    existsInFirestore: false,
  };
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function isInsideQuietHours(now: Date, start: string, end: string): boolean {
  const current = now.getHours() * 60 + now.getMinutes();
  const s = parseMinutes(start);
  const e = parseMinutes(end);
  if (s === e) return false;
  if (s < e) return current >= s && current < e;
  // Overnight range, e.g. 22:00 -> 08:00
  return current >= s || current < e;
}

export function shouldRunForFrequency(frequency: ReminderFrequency, date: Date): boolean {
  const day = date.getDay(); // 0=Sun, 6=Sat
  if (frequency === 'weekdays') return day >= 1 && day <= 5;
  if (frequency === 'twice_weekly') return day === 1 || day === 4; // Mon & Thu
  return true;
}

export function todayIsoKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysUntilDeadline(deadlineDate?: string): number | null {
  if (!deadlineDate) return null;
  const target = new Date(`${deadlineDate}T23:59:59`);
  if (Number.isNaN(target.getTime())) return null;
  const diffMs = target.getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Computes ONE clear, contextual next step strictly from real student state.
 */
export function computeNextStep(params: {
  student: StudentRecord;
  applications: ApplicationRecord[];
  gigs: Gig[];
  earningsTotal: number;
  mentorProgressPercent?: number;
}): NextStepRecommendation {
  const { student, applications, gigs, earningsTotal, mentorProgressPercent = 0 } = params;
  const studentApps = applications.filter((a) => a.studentId === student.id);

  // 1. Revision requested takes top priority
  const revisionApp = studentApps.find((a) => a.status === 'Revision Requested');
  if (revisionApp) {
    return {
      key: 'revision',
      eyebrow: 'Action needed',
      title: `Revise "${revisionApp.gigTitle}"`,
      description: `${revisionApp.providerName} shared feedback on your deliverable. Resubmit to unlock approval.`,
      ctaLabel: 'Open My Work',
      ctaTo: '/student/work',
      tone: 'amber',
    };
  }

  // 2. Selected but not started
  const selectedApp = studentApps.find((a) => a.status === 'Selected');
  if (selectedApp) {
    return {
      key: 'selected',
      eyebrow: 'Selected gig',
      title: `Start "${selectedApp.gigTitle}"`,
      description: `You were selected by ${selectedApp.providerName} (₹${selectedApp.payment}). Kick off the work inside My Work.`,
      ctaLabel: 'Start assigned work',
      ctaTo: '/student/work',
      tone: 'teal',
    };
  }

  // 3. Active gig in progress
  const activeApp = studentApps.find((a) => a.status === 'In Progress');
  if (activeApp) {
    return {
      key: 'in-progress',
      eyebrow: 'Active gig',
      title: `Finish "${activeApp.gigTitle}"`,
      description: `${activeApp.deadlineLabel} · Upload your next deliverable when you're ready for review.`,
      ctaLabel: 'Submit deliverable',
      ctaTo: '/student/work',
      tone: 'teal',
    };
  }

  // 4. Beginner / unfinished AI Mentor discovery
  const hasAnySkills = student.skills.length > 0;
  const hasPortfolio = student.portfolioLinks.length > 0;
  if (!hasAnySkills || (mentorProgressPercent > 0 && mentorProgressPercent < 70 && studentApps.length === 0)) {
    return {
      key: 'mentor-discovery',
      eyebrow: 'Start here',
      title: 'Discover gigs that fit you',
      description: 'Chat with your GigST AI Mentor for 2 minutes to build an honest beginner profile.',
      ctaLabel: 'Talk to AI Mentor',
      ctaTo: '/student/mentor',
      tone: 'brand',
    };
  }

  // 5. Missing first portfolio sample
  if (!hasPortfolio) {
    return {
      key: 'add-portfolio',
      eyebrow: 'Build trust',
      title: 'Add your first sample work',
      description: 'Even a class project, poster, or short edit helps providers pick you over blank profiles.',
      ctaLabel: 'Update profile',
      ctaTo: '/student/profile',
      tone: 'lime',
    };
  }

  // 6. No applications yet
  if (studentApps.length === 0) {
    const beginnerCount = gigs.filter((g) => g.beginnerFriendly).length;
    return {
      key: 'first-gig',
      eyebrow: 'First ₹500 step',
      title: 'Apply to a beginner gig',
      description:
        beginnerCount > 0
          ? `${beginnerCount} beginner-friendly ${beginnerCount === 1 ? 'gig is' : 'gigs are'} open right now. Start small to build momentum.`
          : 'Browse open short-term gigs and send a short, honest intro.',
      ctaLabel: 'Explore beginner gigs',
      ctaTo: '/student/gigs',
      tone: 'brand',
    };
  }

  // 7. Waiting on applied gig
  const waitingApp = studentApps.find((a) => a.status === 'Applied' || a.status === 'Submitted');
  if (waitingApp) {
    return {
      key: 'check-status',
      eyebrow: waitingApp.status === 'Submitted' ? 'Under review' : 'Application sent',
      title: `Track "${waitingApp.gigTitle}"`,
      description:
        waitingApp.status === 'Submitted'
          ? `${waitingApp.providerName} is reviewing your deliverable.`
          : `Waiting on ${waitingApp.providerName}. You can also prep another sample meanwhile.`,
      ctaLabel: 'Check status',
      ctaTo: '/student/work',
      tone: 'teal',
    };
  }

  // 8. Completed gig -> explore next gig
  return {
    key: 'next-gig',
    eyebrow: earningsTotal >= 500 ? 'Keep building' : 'Almost at ₹500',
    title: 'Explore your next gig',
    description: 'Build on your completed work with a fresh scoped project or team up in a Squad.',
    ctaLabel: 'Browse gigs',
    ctaTo: '/student/gigs',
    tone: 'brand',
  };
}

/**
 * Generates personalized, non-generic reminders strictly from real student activity.
 */
export function generateSmartReminders(params: {
  student: StudentRecord;
  applications: ApplicationRecord[];
  savedGigIds: string[];
  gigs: Gig[];
  earningsTotal: number;
  mentorProgressPercent?: number;
  now?: Date;
}): SmartReminderCandidate[] {
  const {
    student,
    applications,
    savedGigIds,
    gigs,
    earningsTotal,
    mentorProgressPercent = 0,
    now = new Date(),
  } = params;
  const dateKey = todayIsoKey(now);
  const items: SmartReminderCandidate[] = [];
  const studentApps = applications.filter((a) => a.studentId === student.id);

  // Revision requested reminders
  for (const app of studentApps.filter((a) => a.status === 'Revision Requested').slice(0, 2)) {
    items.push({
      idSuffix: `rev-${app.id}-${dateKey}`,
      dedupKey: `smart-rev-${app.id}-${dateKey}`,
      category: 'revisions',
      title: `Revision waiting: ${app.gigTitle}`,
      detail: `${app.providerName} requested changes. Open My Work to submit your updated version.`,
      route: '/student/work',
    });
  }

  // Active gig deadlines closing within 3 days
  for (const app of studentApps.filter((a) => a.status === 'Selected' || a.status === 'In Progress').slice(0, 2)) {
    const gig = gigs.find((g) => g.id === app.gigId);
    const days = daysUntilDeadline(gig?.deadlineDate);
    if (days !== null && days >= 0 && days <= 3) {
      items.push({
        idSuffix: `dl-${app.id}-${dateKey}`,
        dedupKey: `smart-dl-${app.id}-${dateKey}`,
        category: 'deadlines',
        title: days === 0 ? `Due today: ${app.gigTitle}` : `Due in ${days}d: ${app.gigTitle}`,
        detail: `${app.providerName} · ₹${app.payment}. Upload your deliverable in My Work before the deadline.`,
        route: '/student/work',
      });
    }
  }

  // Saved gigs closing soon (<= 3 days) that student hasn't applied to yet
  const appliedIds = new Set(studentApps.map((a) => a.gigId));
  for (const gigId of savedGigIds.slice(0, 8)) {
    if (appliedIds.has(gigId)) continue;
    const gig = gigs.find((g) => g.id === gigId && g.status === 'published');
    if (!gig) continue;
    const days = daysUntilDeadline(gig.deadlineDate);
    if (days !== null && days >= 0 && days <= 3) {
      items.push({
        idSuffix: `sav-${gig.id}-${dateKey}`,
        dedupKey: `smart-sav-${gig.id}-${dateKey}`,
        category: 'savedGigs',
        title: `Saved gig closing soon: ${gig.title}`,
        detail: `₹${gig.payment} · ${gig.deadlineLabel}. Apply before spots close.`,
        route: `/student/gigs/${gig.id}`,
      });
    }
  }

  // Unfinished profile / portfolio / AI mentor
  if (student.portfolioLinks.length === 0) {
    items.push({
      idSuffix: `pf-${dateKey}`,
      dedupKey: `smart-pf-${dateKey}`,
      category: 'profileTips',
      title: 'Add 1 proof-of-work sample',
      detail: 'Students with even one class poster, slide deck, or short edit stand out to providers.',
      route: '/student/profile',
    });
  } else if (mentorProgressPercent > 0 && mentorProgressPercent < 80) {
    items.push({
      idSuffix: `mnt-${dateKey}`,
      dedupKey: `smart-mnt-${dateKey}`,
      category: 'profileTips',
      title: 'Finish your AI Mentor draft',
      detail: `You are ${mentorProgressPercent}% through skill discovery. Resume anytime to unlock gig picks.`,
      route: '/student/mentor',
    });
  }

  // First ₹500 next step nudge (if nothing urgent already queued)
  if (items.length < 2 && earningsTotal < 500) {
    const remaining = 500 - earningsTotal;
    items.push({
      idSuffix: `500-${dateKey}`,
      dedupKey: `smart-500-${dateKey}`,
      category: 'nextStep',
      title: `₹${remaining} to your first ₹500 milestone`,
      detail: 'Ask AI Mentor for a beginner gig plan or apply to one short-term task today.',
      route: '/student/mentor?prompt=How%20can%20I%20earn%20my%20first%20%E2%82%B9500%3F',
    });
  }

  return items.slice(0, 3);
}

export async function loadReminderPreferences(uid: string): Promise<ReminderPreferences | null> {
  const path = `reminderPreferences/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'reminderPreferences', uid));
    if (!snap.exists()) return null;
    const raw = snap.data() as ReminderPreferences;
    return {
      ...createDefaultReminderPreferences(uid),
      ...raw,
      categories: {
        ...createDefaultReminderPreferences(uid).categories,
        ...(raw.categories || {}),
      },
      existsInFirestore: true,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveReminderPreferences(
  prefs: ReminderPreferences,
  isNew: boolean,
): Promise<void> {
  const path = `reminderPreferences/${prefs.uid}`;
  const payload = {
    enabled: Boolean(prefs.enabled),
    preferredTime: prefs.preferredTime,
    categories: {
      nextStep: Boolean(prefs.categories.nextStep),
      deadlines: Boolean(prefs.categories.deadlines),
      revisions: Boolean(prefs.categories.revisions),
      savedGigs: Boolean(prefs.categories.savedGigs),
      profileTips: Boolean(prefs.categories.profileTips),
    },
    paused: Boolean(prefs.paused),
    quietHoursStart: prefs.quietHoursStart,
    quietHoursEnd: prefs.quietHoursEnd,
    frequency: prefs.frequency,
    lastSimulatedCheckDate: (prefs.lastSimulatedCheckDate || '').slice(0, 30),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'reminderPreferences', prefs.uid), {
        uid: prefs.uid,
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'reminderPreferences', prefs.uid), payload);
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

/**
 * In-app simulated daily scheduler check.
 * Honest scope: writes duplicate-prevented in-app Firestore notifications only.
 * Does NOT send background push notifications or emails.
 */
export async function syncSimulatedDailyReminders(params: {
  uid: string;
  prefs: ReminderPreferences;
  student: StudentRecord;
  applications: ApplicationRecord[];
  savedGigIds: string[];
  gigs: Gig[];
  earningsTotal: number;
  mentorProgressPercent?: number;
  force?: boolean;
}): Promise<{ created: number; skippedReason?: string }> {
  const { uid, prefs, force = false } = params;
  const now = new Date();
  const dateKey = todayIsoKey(now);

  if (!force) {
    if (!prefs.enabled) return { created: 0, skippedReason: 'Reminders are disabled.' };
    if (prefs.paused) return { created: 0, skippedReason: 'Reminders are currently paused.' };
    if (isInsideQuietHours(now, prefs.quietHoursStart, prefs.quietHoursEnd)) {
      return { created: 0, skippedReason: 'Inside quiet hours.' };
    }
    if (!shouldRunForFrequency(prefs.frequency, now)) {
      return { created: 0, skippedReason: 'Not scheduled for today.' };
    }
    if (prefs.lastSimulatedCheckDate === dateKey) {
      return { created: 0, skippedReason: 'Already checked today.' };
    }
  }

  const candidates = generateSmartReminders({
    student: params.student,
    applications: params.applications,
    savedGigIds: params.savedGigIds,
    gigs: params.gigs,
    earningsTotal: params.earningsTotal,
    mentorProgressPercent: params.mentorProgressPercent,
    now,
  }).filter((c) => prefs.categories[c.category]);

  let created = 0;
  for (const item of candidates) {
    const docId = `rem-${uid.slice(0, 8)}-${item.idSuffix}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
    const didWrite = await createNotificationDoc({
      id: docId,
      recipientUid: uid,
      senderUid: 'gigst-scheduler',
      title: item.title,
      detail: item.detail,
      route: item.route,
      category: item.category,
      dedupKey: item.dedupKey,
    });
    if (didWrite) created += 1;
  }

  await saveReminderPreferences(
    { ...prefs, lastSimulatedCheckDate: dateKey },
    !prefs.existsInFirestore,
  );

  return { created };
}
