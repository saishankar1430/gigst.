import { createInitialStore } from '../data/seedData';
import type {
  ApplicationRecord,
  EarningsTransaction,
  GigSTStoreState,
  SubmissionRecord,
} from '../types/gigst';

const STORE_KEY = 'gigst_marketplace_store_v3';

function normalizeSubmission(
  sub: SubmissionRecord | undefined,
  appTitle: string,
): SubmissionRecord | undefined {
  if (!sub) return undefined;
  const title = (sub.title || '').trim() || `${appTitle} — Deliverable`;
  const version = typeof sub.version === 'number' && sub.version >= 1 ? sub.version : 1;
  const history =
    Array.isArray(sub.history) && sub.history.length > 0
      ? sub.history
      : sub.linkUrl || sub.fileName || sub.notes
        ? [
            {
              version,
              title,
              linkUrl: sub.linkUrl || '',
              fileName: sub.fileName,
              fileSize: sub.fileSize,
              notes: sub.notes || '',
              submittedAt: sub.submittedAt || 'Submitted',
            },
          ]
        : [];

  return {
    ...sub,
    title,
    version,
    revisions: Array.isArray(sub.revisions) ? sub.revisions : [],
    history,
  };
}

function deduplicateAndLinkTransactions(
  rawTx: EarningsTransaction[],
  apps: ApplicationRecord[],
  activeWorkIdsByApp: Map<string, string>,
  fallbackStudentId: string,
): EarningsTransaction[] {
  const appMap = new Map(apps.map((a) => [a.id, a]));
  const byAppId = new Map<string, EarningsTransaction>();
  const rank = { 'Pending approval': 1, Approved: 2, Paid: 3 } as const;

  for (const tx of rawTx) {
    if (!tx || !tx.applicationId) continue;
    const matchedApp = appMap.get(tx.applicationId);
    const enriched: EarningsTransaction = {
      ...tx,
      studentId: tx.studentId || matchedApp?.studentId || fallbackStudentId,
      gigId: tx.gigId || matchedApp?.gigId,
      assignmentId: tx.assignmentId || activeWorkIdsByApp.get(tx.applicationId),
      prototypeSimulated: true,
    };

    const existing = byAppId.get(tx.applicationId);
    if (!existing || rank[enriched.status] >= rank[existing.status]) {
      byAppId.set(tx.applicationId, enriched);
    }
  }

  return Array.from(byAppId.values());
}

export function loadGigSTStore(): GigSTStoreState {
  const fallback = createInitialStore();
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<GigSTStoreState>;
    if (parsed.version !== 3 || !parsed.student || !Array.isArray(parsed.gigs)) {
      return fallback;
    }

    const providers =
      Array.isArray(parsed.providers) && parsed.providers.length > 0
        ? parsed.providers
        : fallback.providers;

    const providerMap = new Map(providers.map((p) => [p.id, p]));

    const gigs = parsed.gigs.map((gig) => ({
      ...gig,
      provider: providerMap.get(gig.providerId) || gig.provider || providers[0],
    }));

    const student = {
      ...fallback.student,
      ...parsed.student,
      availability: {
        ...fallback.student.availability,
        ...(parsed.student.availability || {}),
      },
      skills: Array.isArray(parsed.student.skills)
        ? parsed.student.skills
        : fallback.student.skills,
      interests: Array.isArray(parsed.student.interests)
        ? parsed.student.interests
        : fallback.student.interests,
      tools: Array.isArray(parsed.student.tools)
        ? parsed.student.tools
        : fallback.student.tools,
      portfolioLinks: Array.isArray(parsed.student.portfolioLinks)
        ? parsed.student.portfolioLinks
        : fallback.student.portfolioLinks,
      triedExperiences: Array.isArray(parsed.student.triedExperiences)
        ? parsed.student.triedExperiences
        : fallback.student.triedExperiences,
      customExamples: Array.isArray(parsed.student.customExamples)
        ? parsed.student.customExamples
        : fallback.student.customExamples,
    };

    const rawApps = Array.isArray(parsed.applications)
      ? parsed.applications
      : fallback.applications;

    // Deduplicate applications by (studentId, gigId) to guarantee data integrity
    const seenStudentGig = new Set<string>();
    const applications: ApplicationRecord[] = [];
    for (const app of rawApps) {
      if (!app || !app.id || !app.gigId || !app.studentId) continue;
      const key = `${app.studentId}::${app.gigId}`;
      if (seenStudentGig.has(key)) continue;
      seenStudentGig.add(key);
      applications.push({
        ...app,
        submission: normalizeSubmission(app.submission, app.gigTitle),
      });
    }

    const activeWork = Array.isArray(parsed.activeWork)
      ? parsed.activeWork
      : fallback.activeWork;

    const activeWorkIdsByApp = new Map(activeWork.map((w) => [w.applicationId, w.id]));

    const rawTransactions = Array.isArray(parsed.transactions)
      ? parsed.transactions
      : fallback.transactions;

    const transactions = deduplicateAndLinkTransactions(
      rawTransactions,
      applications,
      activeWorkIdsByApp,
      student.id,
    );

    // Deduplicate notifications by dedupKey when present
    const rawNotifs = Array.isArray(parsed.notifications)
      ? parsed.notifications
      : fallback.notifications;
    const seenDedup = new Set<string>();
    const notifications = rawNotifs.filter((n) => {
      if (!n) return false;
      if (!n.dedupKey) return true;
      if (seenDedup.has(n.dedupKey)) return false;
      seenDedup.add(n.dedupKey);
      return true;
    });

    return {
      version: 3,
      activeRole: parsed.activeRole === 'provider' ? 'provider' : 'student',
      activeProviderId:
        parsed.activeProviderId && providerMap.has(parsed.activeProviderId)
          ? parsed.activeProviderId
          : providers[0].id,
      student,
      peerStudents: Array.isArray(parsed.peerStudents)
        ? parsed.peerStudents
        : fallback.peerStudents,
      providers,
      gigs,
      applications,
      activeWork,
      transactions,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : fallback.reviews,
      activityFeed: Array.isArray(parsed.activityFeed)
        ? parsed.activityFeed
        : fallback.activityFeed,
      savedGigIds: Array.isArray(parsed.savedGigIds)
        ? Array.from(new Set(parsed.savedGigIds))
        : fallback.savedGigIds,
      notifications,
    };
  } catch {
    return fallback;
  }
}

export function saveGigSTStore(state: GigSTStoreState): void {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    // Graceful noop if storage is unavailable or full
  }
}

export function resetGigSTStore(): GigSTStoreState {
  const fresh = createInitialStore();
  saveGigSTStore(fresh);
  return fresh;
}
