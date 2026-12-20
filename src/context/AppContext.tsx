import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { MEDIA_ASSETS } from '../data/seedData';
import type {
  ActiveWorkRecord,
  ActivityEntry,
  ApplicationRecord,
  ApplicationStatus,
  EarningsTransaction,
  ExperienceRequirement,
  Gig,
  GigCategoryValue,
  GigSTStoreState,
  GigStatus,
  GigWorkMode,
  NotificationEntry,
  ProviderRecord,
  ProviderType,
  ReviewDimensions,
  ScreeningQuestion,
  SharedReview,
  SkillEntry,
  StudentRecord,
  ToastEntry,
  UserRole,
} from '../types/gigst';
import { getInitials } from '../utils/matching';
import { loadGigSTStore, resetGigSTStore, saveGigSTStore } from '../utils/storage';
import { canTransitionApplicationStatus, isValidHttpUrl } from '../utils/validation';

interface SubmitApplicationPayload {
  gig: Gig;
  intro: string;
  selectedSkills: string[];
  suitability: string;
  portfolioLink?: string;
  answers: Record<string, string>;
}

interface SubmitWorkPayload {
  applicationId: string;
  title: string;
  linkUrl: string;
  fileName?: string;
  fileSize?: string;
  notes: string;
}

export interface SaveGigInput {
  id?: string;
  title: string;
  category: GigCategoryValue;
  summary: string;
  description: string;
  deliverables: string[];
  deliverablesCount: number;
  submissionFormat: string;
  additionalInstructions: string;
  requiredSkills: string[];
  experienceLevel: ExperienceRequirement;
  beginnerFriendly: boolean;
  studentsRequired: number;
  hiringType: 'Individual' | 'Team';
  payment: number;
  deadlineDate: string;
  workMode: GigWorkMode;
  location: string;
  screeningQuestions: ScreeningQuestion[];
  portfolioRequired: boolean;
  selectionMethod: string;
  allowedRevisions: number;
  expectedReviewTime: string;
  revisionConditions: string;
  status: 'draft' | 'published';
}

export interface ProviderProfileInput {
  brandName: string;
  providerType: ProviderType;
  name: string;
  email: string;
  websiteUrl: string;
  description: string;
  city: string;
}

interface AppContextValue {
  // Core shared state
  role: UserRole;
  setRole: (role: UserRole) => void;
  student: StudentRecord;
  peerStudents: StudentRecord[];
  activeProvider: ProviderRecord;
  providers: ProviderRecord[];
  gigs: Gig[]; // All gigs (draft/published/closed/etc.)
  publishedGigs: Gig[]; // Student-discoverable gigs
  applications: ApplicationRecord[];
  activeWork: ActiveWorkRecord[];
  transactions: EarningsTransaction[];
  reviews: SharedReview[];
  activityFeed: ActivityEntry[];
  savedGigIds: string[];
  appliedGigIds: string[];
  notifications: NotificationEntry[];
  unreadCount: number;

  // Derived helpers
  getApplicantsCount: (gig: Gig) => number;
  getApplicationByGigId: (gigId: string) => ApplicationRecord | undefined;
  getStudentById: (studentId: string) => StudentRecord | undefined;
  getProviderById: (providerId: string) => ProviderRecord | undefined;
  getSelectedCountForGig: (gigId: string) => number;
  getProviderReliability: (providerId: string) => { label: string; count: number } | null;
  earningsTotals: {
    totalEarned: number;
    pendingApproval: number;
    approvedAmount: number;
    paidAmount: number;
    completedGigsCount: number;
  };
  studentTransactions: EarningsTransaction[];
  providerStats: {
    activeGigs: number;
    totalApplications: number;
    studentsSelected: number;
    awaitingReview: number;
    completedGigs: number;
    totalPrototypeSpending: number;
  };

  // Student mutations
  updateStudent: (updater: (prev: StudentRecord) => StudentRecord) => void;
  completeOnboarding: (draft: Partial<StudentRecord>) => void;
  skipOnboarding: () => void;
  toggleSaveGig: (gigId: string, title?: string) => void;
  submitApplication: (payload: SubmitApplicationPayload) => ApplicationRecord | null;
  startWork: (applicationId: string) => { ok: boolean; reason?: string };
  submitWork: (payload: SubmitWorkPayload) => { ok: boolean; reason?: string };
  simulateApplicationStatus: (applicationId: string, nextStatus: ApplicationStatus) => void;

  // Provider mutations
  saveProviderProfile: (input: ProviderProfileInput, completeOnboarding?: boolean) => void;
  saveOrPublishGig: (input: SaveGigInput) => Gig;
  updateGigStatus: (gigId: string, status: GigStatus) => void;
  toggleShortlistApplicant: (applicationId: string) => void;
  rejectApplicant: (applicationId: string) => void;
  selectApplicant: (applicationId: string) => { ok: boolean; reason?: string };
  requestRevision: (applicationId: string, message: string) => { ok: boolean; reason?: string };
  approveSubmission: (applicationId: string) => void;
  markSubmissionPaid: (applicationId: string) => void;

  // Shared review mutation (both directions)
  submitReview: (params: {
    direction: SharedReview['direction'];
    applicationId: string;
    dimensions: ReviewDimensions;
    comment: string;
  }) => { ok: boolean; reason?: string };

  resetDemoData: () => void;

  // Quick preview modal & notifications/toasts
  selectedGig: Gig | null;
  openGigModal: (gig: Gig) => void;
  closeGigModal: () => void;
  sendDemoInterest: (gig: Gig) => void;
  markAllNotificationsRead: () => void;
  markNotificationRead: (id: string) => void;
  toasts: ToastEntry[];
  pushToast: (title: string, detail?: string, tone?: ToastEntry['tone']) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function todayShortLabel(): string {
  return new Date().toLocaleDateString('en-IN', { month: 'short', day: '2-digit' });
}

function nowTimeLabel(): string {
  return new Date().toLocaleDateString('en-IN', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDeadlineLabel(isoDate: string): string {
  if (!isoDate) return 'TBD';
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return `Due ${d.toLocaleDateString('en-IN', { month: 'short', day: '2-digit' })}`;
}

function averageDimensions(d: ReviewDimensions): number {
  const avg = (d.workQuality + d.deadlineAdherence + d.communication + d.professionalism) / 4;
  return Math.round(avg * 10) / 10;
}

function appendUniqueNotifications(
  existing: NotificationEntry[],
  incoming: NotificationEntry[],
): NotificationEntry[] {
  const seenKeys = new Set(existing.map((n) => n.dedupKey).filter(Boolean) as string[]);
  const fresh: NotificationEntry[] = [];
  for (const item of incoming) {
    if (item.dedupKey) {
      if (seenKeys.has(item.dedupKey)) continue;
      seenKeys.add(item.dedupKey);
    }
    fresh.push(item);
  }
  return [...fresh, ...existing];
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<GigSTStoreState>(() => loadGigSTStore());
  const [selectedGig, setSelectedGig] = useState<Gig | null>(null);
  const [toasts, setToasts] = useState<ToastEntry[]>([]);

  useEffect(() => {
    saveGigSTStore(store);
  }, [store]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, detail?: string, tone: ToastEntry['tone'] = 'neutral') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, detail, tone }]);
      window.setTimeout(() => dismissToast(id), 3600);
    },
    [dismissToast],
  );

  const setRole = useCallback((nextRole: UserRole) => {
    setStore((prev) => (prev.activeRole === nextRole ? prev : { ...prev, activeRole: nextRole }));
  }, []);

  const activeProvider = useMemo(
    () =>
      store.providers.find((p) => p.id === store.activeProviderId) || store.providers[0],
    [store.providers, store.activeProviderId],
  );

  const getStudentById = useCallback(
    (studentId: string) => {
      if (store.student.id === studentId) return store.student;
      return store.peerStudents.find((s) => s.id === studentId);
    },
    [store.student, store.peerStudents],
  );

  const getProviderById = useCallback(
    (providerId: string) => store.providers.find((p) => p.id === providerId),
    [store.providers],
  );

  const getApplicantsCount = useCallback(
    (gig: Gig) => store.applications.filter((app) => app.gigId === gig.id).length,
    [store.applications],
  );

  const getApplicationByGigId = useCallback(
    (gigId: string) =>
      store.applications.find(
        (app) => app.gigId === gigId && app.studentId === store.student.id,
      ),
    [store.applications, store.student.id],
  );

  const getSelectedCountForGig = useCallback(
    (gigId: string) =>
      store.applications.filter(
        (app) =>
          app.gigId === gigId &&
          ['Selected', 'In Progress', 'Submitted', 'Revision Requested', 'Approved', 'Paid'].includes(
            app.status,
          ),
      ).length,
    [store.applications],
  );

  // Payment reliability shown ONLY when backed by recorded completed transactions
  const getProviderReliability = useCallback(
    (providerId: string) => {
      const providerGigIds = new Set(
        store.gigs.filter((g) => g.providerId === providerId).map((g) => g.id),
      );
      const completedApps = store.applications.filter(
        (a) => providerGigIds.has(a.gigId) && (a.status === 'Approved' || a.status === 'Paid'),
      );
      if (completedApps.length === 0) return null;
      const paidApps = completedApps.filter((a) => a.status === 'Paid').length;
      const ratio = Math.round((paidApps / completedApps.length) * 100);
      return {
        label: `${ratio}% paid on recorded completions`,
        count: completedApps.length,
      };
    },
    [store.gigs, store.applications],
  );

  const publishedGigs = useMemo(
    () =>
      store.gigs.filter(
        (g) => g.status === 'published' || g.status === 'in_progress',
      ),
    [store.gigs],
  );

  // Student mutations
  const updateStudent = useCallback((updater: (prev: StudentRecord) => StudentRecord) => {
    setStore((prev) => {
      const updated = updater(prev.student);
      return {
        ...prev,
        student: {
          ...updated,
          initials: getInitials(updated.name || prev.student.name),
        },
      };
    });
  }, []);

  const completeOnboarding = useCallback(
    (draft: Partial<StudentRecord>) => {
      setStore((prev) => {
        const nextName = (draft.name ?? prev.student.name).trim() || prev.student.name;
        const nextSkills: SkillEntry[] = draft.skills ?? prev.student.skills;
        return {
          ...prev,
          student: {
            ...prev.student,
            ...draft,
            name: nextName,
            initials: getInitials(nextName),
            skills: nextSkills,
            onboardingCompleted: true,
            onboardingSkipped: false,
          },
          notifications: [
            {
              id: `n-onboard-${Date.now()}`,
              title: 'Student profile saved',
              detail: 'Recommendations on Home now match your interests, tools, and availability.',
              timeAgo: 'Just now',
              read: false,
              role: 'student',
            },
            ...prev.notifications,
          ],
        };
      });
      pushToast('Profile confirmed', 'Your GigST student home is ready.', 'teal');
    },
    [pushToast],
  );

  const skipOnboarding = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      student: { ...prev.student, onboardingSkipped: true },
    }));
    pushToast(
      'Skipped onboarding for now',
      'You can complete or edit it anytime from your Profile page.',
      'neutral',
    );
  }, [pushToast]);

  const toggleSaveGig = useCallback(
    (gigId: string, title?: string) => {
      setStore((prev) => {
        const exists = prev.savedGigIds.includes(gigId);
        const savedGigIds = exists
          ? prev.savedGigIds.filter((id) => id !== gigId)
          : [...prev.savedGigIds, gigId];
        pushToast(
          exists ? 'Removed from saved gigs' : 'Saved gig for later',
          title,
          exists ? 'neutral' : 'lime',
        );
        return { ...prev, savedGigIds };
      });
    },
    [pushToast],
  );

  const submitApplication = useCallback(
    (payload: SubmitApplicationPayload): ApplicationRecord | null => {
      const { gig, intro, selectedSkills, suitability, portfolioLink, answers } = payload;

      // Guard gig status & capacity
      if (gig.status === 'draft' || gig.status === 'closed' || gig.status === 'completed' || gig.status === 'cancelled') {
        pushToast('Applications closed', `This gig is currently ${gig.status.replace('_', ' ')}.`, 'brand');
        return null;
      }
      if (getSelectedCountForGig(gig.id) >= gig.studentsRequired) {
        pushToast('All spots filled', 'This gig already reached its student limit.', 'brand');
        return null;
      }

      const alreadyApplied = store.applications.some(
        (app) => app.gigId === gig.id && app.studentId === store.student.id,
      );
      if (alreadyApplied) {
        pushToast('Already applied', 'Duplicate applications are prevented for this gig.', 'brand');
        return null;
      }

      if (gig.portfolioRequired && !portfolioLink?.trim()) {
        pushToast('Portfolio link required', 'Attach a valid link to apply for this gig.', 'brand');
        return null;
      }
      if (portfolioLink?.trim() && !isValidHttpUrl(portfolioLink)) {
        pushToast('Invalid link', 'Use a valid https:// or http:// portfolio URL.', 'brand');
        return null;
      }

      const now = todayShortLabel();
      const student = store.student;
      const appId = `app-${Date.now()}`;
      const newApp: ApplicationRecord = {
        id: appId,
        gigId: gig.id,
        studentId: student.id,
        studentSnapshot: {
          name: student.name,
          initials: student.initials,
          avatarUrl: student.avatarUrl,
          college: student.college,
          course: student.course,
          year: student.year,
          availabilityLabel: `${student.availability.hoursPerWeek} / week · ${student.availability.workMode}`,
          completedGigsCount: student.completedGigsCount,
          rating: student.rating,
          reviewsCount: student.reviewsCount,
          skills: student.skills,
          portfolioLinks: student.portfolioLinks,
        },
        gigTitle: gig.title,
        providerName: gig.provider.brandName,
        category: gig.category,
        payment: gig.payment,
        deadlineLabel: gig.deadlineLabel,
        status: 'Applied',
        appliedAt: new Date().toISOString().slice(0, 10),
        appliedDateLabel: now,
        updatedAt: new Date().toISOString(),
        intro: intro.trim(),
        selectedSkills,
        suitability: suitability.trim(),
        portfolioLink: portfolioLink?.trim() || undefined,
        answers,
        nextAction: 'Wait for provider review',
        statusNote: `Application submitted on ${now}. ${gig.provider.responseTime}.`,
      };

      setStore((prev) => ({
        ...prev,
        applications: [newApp, ...prev.applications],
        activityFeed: [
          {
            id: `act-${Date.now()}`,
            title: `${student.name} applied to ${gig.title}`,
            context: `${gig.provider.brandName} · ₹${gig.payment}`,
            timestamp: 'Just now',
            outcome: 'Applied',
            tone: 'brand',
            actorInitials: student.initials,
            role: 'both',
          },
          ...prev.activityFeed,
        ],
        notifications: appendUniqueNotifications(prev.notifications, [
          {
            id: `n-apply-s-${Date.now()}`,
            dedupKey: `apply-student-${student.id}-${gig.id}`,
            title: `Applied to ${gig.title}`,
            detail: `${gig.provider.brandName} · ₹${gig.payment} · Status: Applied`,
            timeAgo: 'Just now',
            read: false,
            role: 'student',
          },
          {
            id: `n-apply-p-${Date.now() + 1}`,
            dedupKey: `apply-provider-${student.id}-${gig.id}`,
            title: 'New student application received',
            detail: `${student.name} applied to ${gig.title} (₹${gig.payment}).`,
            timeAgo: 'Just now',
            read: false,
            role: 'provider',
          },
        ]),
      }));

      pushToast('Application submitted', 'Visible immediately in Provider Applicants & My Work.', 'teal');
      return newApp;
    },
    [getSelectedCountForGig, pushToast, store.applications, store.student],
  );

  const startWork = useCallback(
    (applicationId: string): { ok: boolean; reason?: string } => {
      const target = store.applications.find((a) => a.id === applicationId);
      if (!target) return { ok: false, reason: 'Application not found.' };
      if (!canTransitionApplicationStatus(target.status, 'In Progress')) {
        return { ok: false, reason: `Cannot start work from status "${target.status}".` };
      }
      const gig = store.gigs.find((g) => g.id === target.gigId);
      if (gig?.status === 'cancelled') {
        return { ok: false, reason: 'This gig has been cancelled by the provider.' };
      }

      const now = nowTimeLabel();
      setStore((prev) => ({
        ...prev,
        applications: prev.applications.map((app) =>
          app.id === applicationId
            ? {
                ...app,
                status: 'In Progress',
                updatedAt: new Date().toISOString(),
                nextAction: 'Complete and submit your work',
                statusNote: `Work started on ${now}. Submit your deliverable when ready.`,
              }
            : app,
        ),
        activeWork: prev.activeWork.map((w) =>
          w.applicationId === applicationId
            ? { ...w, status: 'In Progress', progressPercent: 45, updatedAt: now }
            : w,
        ),
        activityFeed: [
          {
            id: `act-start-${Date.now()}`,
            title: `Started work on ${target.gigTitle}`,
            context: `${target.studentSnapshot?.name || prev.student.name} · In Progress`,
            timestamp: 'Just now',
            outcome: 'In Progress',
            tone: 'teal',
            actorInitials: target.studentSnapshot?.initials || prev.student.initials,
            role: 'both',
          },
          ...prev.activityFeed,
        ],
      }));
      pushToast('Work started', 'Status updated to In Progress across both roles.', 'teal');
      return { ok: true };
    },
    [pushToast, store.applications, store.gigs],
  );

  const submitWork = useCallback(
    (payload: SubmitWorkPayload): { ok: boolean; reason?: string } => {
      const { applicationId, title, linkUrl, fileName, fileSize, notes } = payload;
      const cleanTitle = title.trim();
      const cleanLink = linkUrl.trim();
      const cleanNotes = notes.trim();

      const targetApp = store.applications.find((a) => a.id === applicationId);
      if (!targetApp) return { ok: false, reason: 'Assignment not found.' };
      if (!canTransitionApplicationStatus(targetApp.status, 'Submitted')) {
        return { ok: false, reason: `Cannot submit work from status "${targetApp.status}".` };
      }

      const gig = store.gigs.find((g) => g.id === targetApp.gigId);
      if (gig?.status === 'cancelled') {
        return { ok: false, reason: 'This gig has been cancelled and no longer accepts submissions.' };
      }

      if (cleanTitle.length < 3) {
        return { ok: false, reason: 'Provide a clear submission title (at least 3 characters).' };
      }
      if (!cleanLink || !isValidHttpUrl(cleanLink)) {
        return { ok: false, reason: 'Enter a valid external work URL starting with https:// or http://.' };
      }

      const submittedAt = nowTimeLabel();
      const isRevisionResubmission = targetApp.status === 'Revision Requested' || Boolean(targetApp.submission?.history.length);

      setStore((prev) => {
        const target = prev.applications.find((a) => a.id === applicationId);
        if (!target) return prev;

        const existingRevisions = target.submission?.revisions || [];
        const existingHistory = target.submission?.history || [];
        const nextVersion = existingHistory.length > 0
          ? Math.max(...existingHistory.map((h) => h.version)) + 1
          : 1;

        const newVersionEntry = {
          version: nextVersion,
          title: cleanTitle,
          linkUrl: cleanLink,
          fileName,
          fileSize,
          notes: cleanNotes,
          submittedAt,
        };

        const updatedApps: ApplicationRecord[] = prev.applications.map((app) => {
          if (app.id !== applicationId) return app;
          return {
            ...app,
            status: 'Submitted',
            updatedAt: new Date().toISOString(),
            nextAction: 'Provider reviewing deliverable',
            statusNote: isRevisionResubmission
              ? `Revised version (v${nextVersion}) submitted on ${submittedAt}.`
              : `Work (v${nextVersion}) submitted on ${submittedAt}.`,
            submission: {
              id: app.submission?.id || `sub-${Date.now()}`,
              applicationId: app.id,
              title: cleanTitle,
              version: nextVersion,
              linkUrl: cleanLink,
              fileName,
              fileSize,
              notes: cleanNotes,
              submittedAt,
              reviewStatus: 'Pending review',
              revisions: existingRevisions,
              history: [newVersionEntry, ...existingHistory],
            },
          };
        });

        const gigRec = prev.gigs.find((g) => g.id === target.gigId);
        const existingWork = prev.activeWork.find((w) => w.applicationId === applicationId);
        const assignmentId = existingWork?.id || `aw-${Date.now()}`;
        const updatedActiveWork: ActiveWorkRecord[] = existingWork
          ? prev.activeWork.map((w) =>
              w.applicationId === applicationId
                ? {
                    ...w,
                    status: 'Submitted',
                    progressPercent: 100,
                    submissionVersion: nextVersion,
                    updatedAt: submittedAt,
                  }
                : w,
            )
          : [
              {
                id: assignmentId,
                gigId: target.gigId,
                applicationId: target.id,
                studentId: target.studentId,
                studentName: target.studentSnapshot?.name || prev.student.name,
                studentInitials: target.studentSnapshot?.initials || prev.student.initials,
                studentAvatarUrl: target.studentSnapshot?.avatarUrl || prev.student.avatarUrl,
                providerId: gigRec?.providerId || prev.activeProviderId,
                gigTitle: target.gigTitle,
                category: target.category,
                deliverables: gigRec?.deliverables || [],
                payment: target.payment,
                deadlineLabel: target.deadlineLabel,
                progressPercent: 100,
                status: 'Submitted',
                allowedRevisions: gigRec?.allowedRevisions ?? 1,
                revisionsUsed: existingRevisions.length,
                submissionVersion: nextVersion,
                createdAt: todayShortLabel(),
                updatedAt: submittedAt,
              },
              ...prev.activeWork,
            ];

        const existingTx = prev.transactions.find((t) => t.applicationId === applicationId);
        const updatedTx: EarningsTransaction[] = existingTx
          ? prev.transactions.map((t) =>
              t.applicationId === applicationId && t.status === 'Pending approval'
                ? {
                    ...t,
                    studentId: target.studentId,
                    gigId: target.gigId,
                    assignmentId,
                    dateLabel: `${todayShortLabel()}, 2026`,
                    method: isRevisionResubmission ? `Revised v${nextVersion} awaiting review` : 'Awaiting review',
                  }
                : t,
            )
          : [
              {
                id: `tx-${applicationId}`,
                applicationId,
                studentId: target.studentId,
                gigId: target.gigId,
                assignmentId,
                gigTitle: target.gigTitle,
                providerName: target.providerName,
                amount: target.payment,
                status: 'Pending approval',
                dateLabel: `${todayShortLabel()}, 2026`,
                method: 'Awaiting review',
                prototypeSimulated: true,
              },
              ...prev.transactions,
            ];

        return {
          ...prev,
          applications: updatedApps,
          activeWork: updatedActiveWork,
          transactions: updatedTx,
          activityFeed: [
            {
              id: `act-sub-${Date.now()}`,
              title: isRevisionResubmission
                ? `Revised submission (v${nextVersion}): ${cleanTitle}`
                : `Deliverable submitted (v${nextVersion}): ${cleanTitle}`,
              context: `${target.gigTitle} · ${target.providerName}`,
              timestamp: 'Just now',
              outcome: isRevisionResubmission ? 'Resubmitted' : 'Submitted',
              tone: 'lime',
              actorInitials: target.studentSnapshot?.initials || prev.student.initials,
              role: 'both',
            },
            ...prev.activityFeed,
          ],
          notifications: appendUniqueNotifications(prev.notifications, [
            {
              id: `n-sub-p-${Date.now()}`,
              dedupKey: `submit-p-${applicationId}-v${nextVersion}`,
              title: isRevisionResubmission
                ? `Revised submission received (v${nextVersion})`
                : 'Submission awaiting review',
              detail: `${target.studentSnapshot?.name || prev.student.name} submitted "${cleanTitle}" for ${target.gigTitle}.`,
              timeAgo: 'Just now',
              read: false,
              role: 'provider',
            },
            {
              id: `n-sub-s-${Date.now() + 1}`,
              dedupKey: `submit-s-${applicationId}-v${nextVersion}`,
              title: isRevisionResubmission
                ? `Revised work submitted (v${nextVersion})`
                : 'Work submitted for review',
              detail: `${target.gigTitle} · Awaiting provider review.`,
              timeAgo: 'Just now',
              read: false,
              role: 'student',
            },
          ]),
        };
      });

      pushToast(
        isRevisionResubmission ? 'Revised version submitted' : 'Work submitted for review',
        'Previous versions are preserved in submission history.',
        'lime',
      );
      return { ok: true };
    },
    [pushToast, store.applications, store.gigs],
  );

  // Provider mutations
  const saveProviderProfile = useCallback(
    (input: ProviderProfileInput, complete = false) => {
      setStore((prev) => {
        const updatedProviders = prev.providers.map((p) => {
          if (p.id !== prev.activeProviderId) return p;
          return {
            ...p,
            brandName: input.brandName.trim() || p.brandName,
            providerType: input.providerType,
            type: input.providerType,
            name: input.name.trim() || p.name,
            email: input.email.trim(),
            websiteUrl: input.websiteUrl.trim(),
            description: input.description.trim(),
            city: input.city.trim(),
            initials: getInitials(input.name || input.brandName || p.name),
            onboardingCompleted: complete ? true : p.onboardingCompleted,
            // Never fabricate verification for newly created or edited providers
            verified: false,
            verificationStatus: p.verificationStatus === 'Verified partner' ? 'Demo provider' : p.verificationStatus,
          };
        });
        const updatedMap = new Map(updatedProviders.map((p) => [p.id, p]));
        return {
          ...prev,
          providers: updatedProviders,
          gigs: prev.gigs.map((g) => ({
            ...g,
            provider: updatedMap.get(g.providerId) || g.provider,
          })),
        };
      });
      pushToast(
        complete ? 'Provider profile saved' : 'Provider details updated',
        'Verification status remains honest until verified.',
        'teal',
      );
    },
    [pushToast],
  );

  const saveOrPublishGig = useCallback(
    (input: SaveGigInput): Gig => {
      const provider =
        store.providers.find((p) => p.id === store.activeProviderId) || store.providers[0];
      const existing = input.id ? store.gigs.find((g) => g.id === input.id) : undefined;
      const gigId = existing?.id || `gig-${Date.now()}`;
      const deadlineLabel = formatDeadlineLabel(input.deadlineDate);
      const revisionPolicy = `Up to ${input.allowedRevisions} ${
        input.allowedRevisions === 1 ? 'revision' : 'revisions'
      } · Review within ${input.expectedReviewTime}. ${input.revisionConditions}`.trim();

      const nextGig: Gig = {
        id: gigId,
        title: input.title.trim(),
        category: input.category,
        providerId: provider.id,
        provider,
        status: input.status,
        payment: Number(input.payment),
        budgetLabel: `₹${Number(input.payment).toLocaleString('en-IN')}`,
        deadlineDate: input.deadlineDate,
        deadlineLabel,
        postedAt: existing?.postedAt || new Date().toISOString(),
        postedAgo: input.status === 'draft' ? 'Draft' : 'Just now',
        turnaround: input.expectedReviewTime || '48 hrs',
        workMode: input.workMode,
        location: input.workMode === 'Remote' ? 'Remote' : input.location.trim() || 'Onsite',
        experienceLevel: input.experienceLevel,
        beginnerFriendly: input.beginnerFriendly,
        requiredSkills: input.requiredSkills,
        summary: input.summary.trim(),
        description: input.description.trim() || input.summary.trim(),
        deliverables: input.deliverables.filter(Boolean),
        deliverablesCount: input.deliverablesCount,
        submissionFormat: input.submissionFormat.trim() || 'Link or file export',
        additionalInstructions: input.additionalInstructions.trim(),
        studentsRequired: Math.max(1, input.studentsRequired),
        hiringType: input.hiringType,
        portfolioRequired: input.portfolioRequired,
        selectionMethod: input.selectionMethod.trim() || 'Sample & suitability review',
        applicationInstructions: input.portfolioRequired
          ? 'Include a relevant portfolio or sample link in your application.'
          : 'Share a brief intro and why you fit this gig.',
        allowedRevisions: input.allowedRevisions,
        expectedReviewTime: input.expectedReviewTime,
        revisionConditions: input.revisionConditions,
        revisionPolicy,
        trustSafetyNote:
          'Created in GigST prototype mode. Keep deliverables and revision feedback logged inside the app.',
        screeningQuestions: input.screeningQuestions.filter((q) => q.prompt.trim()),
        baseApplicantsCount: existing?.baseApplicantsCount ?? 0,
        spotsLeft: Math.max(1, input.studentsRequired),
        isQuick: Number(input.payment) <= 400,
        accentTone: input.status === 'draft' ? undefined : 'teal',
        mediaUrl: existing?.mediaUrl || (input.category === 'Video editing' ? MEDIA_ASSETS.reelEditing : input.category === 'Design' ? MEDIA_ASSETS.posterDesign : input.category === 'Photography' ? MEDIA_ASSETS.campusPhoto : undefined),
        mediaAlt: existing?.mediaAlt || input.title,
      };

      setStore((prev) => ({
        ...prev,
        gigs: existing
          ? prev.gigs.map((g) => (g.id === gigId ? nextGig : g))
          : [nextGig, ...prev.gigs],
        activityFeed: [
          {
            id: `act-${Date.now()}`,
            title:
              input.status === 'published'
                ? `Published gig: ${nextGig.title}`
                : `Saved draft: ${nextGig.title}`,
            context: `${provider.brandName} · ${nextGig.budgetLabel}`,
            timestamp: 'Just now',
            outcome: input.status === 'published' ? 'Live' : 'Draft',
            tone: input.status === 'published' ? 'teal' : 'neutral',
            actorInitials: provider.initials,
            role: 'both',
          },
          ...prev.activityFeed,
        ],
        notifications:
          input.status === 'published'
            ? [
                {
                  id: `n-gig-${Date.now()}`,
                  title: 'New gig published',
                  detail: `${nextGig.title} · ${nextGig.budgetLabel} is now live in Explore Gigs.`,
                  timeAgo: 'Just now',
                  read: false,
                  role: 'both',
                },
                ...prev.notifications,
              ]
            : prev.notifications,
      }));

      pushToast(
        input.status === 'published' ? 'Gig published' : 'Draft saved',
        input.status === 'published'
          ? 'Students can now discover and apply in Explore Gigs.'
          : 'Find it anytime inside My Gigs → Drafts.',
        input.status === 'published' ? 'teal' : 'neutral',
      );
      return nextGig;
    },
    [pushToast, store.activeProviderId, store.gigs, store.providers],
  );

  const updateGigStatus = useCallback(
    (gigId: string, status: GigStatus) => {
      setStore((prev) => {
        const gig = prev.gigs.find((g) => g.id === gigId);
        if (!gig) return prev;
        if (gig.status === 'completed' && status === 'cancelled') {
          return prev;
        }
        const affectedApps = prev.applications.filter(
          (a) => a.gigId === gigId && a.status !== 'Rejected' && a.status !== 'Paid',
        );
        const notifItems: NotificationEntry[] = [];
        if (status === 'cancelled' || status === 'closed') {
          if (affectedApps.length > 0) {
            notifItems.push({
              id: `n-gig-upd-${Date.now()}`,
              dedupKey: `gig-status-${gigId}-${status}`,
              title: status === 'cancelled' ? `Gig cancelled: ${gig.title}` : `Applications closed: ${gig.title}`,
              detail:
                status === 'cancelled'
                  ? `${gig.provider.brandName} cancelled this gig. Active work is paused.`
                  : `${gig.provider.brandName} closed new applications for this gig.`,
              timeAgo: 'Just now',
              read: false,
              role: 'student',
            });
          }
        }
        return {
          ...prev,
          gigs: prev.gigs.map((g) => (g.id === gigId ? { ...g, status } : g)),
          notifications: notifItems.length
            ? appendUniqueNotifications(prev.notifications, notifItems)
            : prev.notifications,
          activityFeed: [
            {
              id: `act-${Date.now()}`,
              title: `Gig marked ${status.replace('_', ' ')}`,
              context: gig.title,
              timestamp: 'Just now',
              outcome: status,
              tone: status === 'cancelled' ? 'brand' : 'neutral',
              actorInitials: gig.provider.initials,
              role: 'both',
            },
            ...prev.activityFeed,
          ],
        };
      });
      pushToast(`Gig updated to ${status.replace('_', ' ')}`, undefined, status === 'cancelled' ? 'brand' : 'neutral');
    },
    [pushToast],
  );

  const toggleShortlistApplicant = useCallback(
    (applicationId: string) => {
      setStore((prev) => ({
        ...prev,
        applications: prev.applications.map((app) =>
          app.id === applicationId ? { ...app, shortlisted: !app.shortlisted } : app,
        ),
      }));
      pushToast('Updated shortlist', undefined, 'lime');
    },
    [pushToast],
  );

  const rejectApplicant = useCallback(
    (applicationId: string) => {
      const target = store.applications.find((a) => a.id === applicationId);
      if (!target) return;
      if (!canTransitionApplicationStatus(target.status, 'Rejected')) {
        pushToast('Cannot reject', `Application is already "${target.status}".`, 'brand');
        return;
      }
      setStore((prev) => ({
        ...prev,
        applications: prev.applications.map((app) =>
          app.id === applicationId
            ? {
                ...app,
                status: 'Rejected',
                shortlisted: false,
                updatedAt: new Date().toISOString(),
                nextAction: 'Explore similar gigs',
                statusNote: 'Provider decided not to move forward with this application.',
              }
            : app,
        ),
        notifications: appendUniqueNotifications(prev.notifications, [
          {
            id: `n-rej-${Date.now()}`,
            dedupKey: `reject-${applicationId}`,
            title: 'Application update',
            detail: `${target.providerName} closed your application for ${target.gigTitle}.`,
            timeAgo: 'Just now',
            read: false,
            role: 'student',
          },
        ]),
      }));
      pushToast('Applicant rejected', 'Student application status updated.', 'neutral');
    },
    [pushToast, store.applications],
  );

  const selectApplicant = useCallback(
    (applicationId: string): { ok: boolean; reason?: string } => {
      const target = store.applications.find((a) => a.id === applicationId);
      if (!target) return { ok: false, reason: 'Application not found.' };

      if (!canTransitionApplicationStatus(target.status, 'Selected')) {
        const reason = `Cannot select an applicant with status "${target.status}".`;
        pushToast('Selection unavailable', reason, 'brand');
        return { ok: false, reason };
      }

      const gig = store.gigs.find((g) => g.id === target.gigId);
      if (!gig) return { ok: false, reason: 'Gig not found.' };
      if (gig.status === 'cancelled' || gig.status === 'draft' || gig.status === 'completed') {
        const reason = `Cannot select applicants while gig is "${gig.status}".`;
        pushToast('Gig unavailable', reason, 'brand');
        return { ok: false, reason };
      }

      const currentSelected = getSelectedCountForGig(gig.id);
      if (currentSelected >= gig.studentsRequired) {
        const reason = `This gig only allows ${gig.studentsRequired} ${
          gig.studentsRequired === 1 ? 'selected student' : 'selected students'
        }.`;
        pushToast('Selection limit reached', reason, 'brand');
        return { ok: false, reason };
      }

      const studentRecord =
        target.studentId === store.student.id
          ? store.student
          : store.peerStudents.find((s) => s.id === target.studentId);

      const newActiveWork: ActiveWorkRecord = {
        id: `aw-${Date.now()}`,
        gigId: gig.id,
        applicationId: target.id,
        studentId: target.studentId,
        studentName: target.studentSnapshot?.name || studentRecord?.name || 'Student',
        studentInitials: target.studentSnapshot?.initials || studentRecord?.initials || 'ST',
        studentAvatarUrl: target.studentSnapshot?.avatarUrl || studentRecord?.avatarUrl,
        providerId: gig.providerId,
        gigTitle: gig.title,
        category: gig.category,
        deliverables: gig.deliverables,
        payment: gig.payment,
        deadlineLabel: gig.deadlineLabel,
        progressPercent: 15,
        status: 'Selected',
        allowedRevisions: gig.allowedRevisions,
        revisionsUsed: 0,
        createdAt: todayShortLabel(),
        updatedAt: nowTimeLabel(),
      };

      const remainingAfterSelect = Math.max(0, gig.studentsRequired - (currentSelected + 1));

      setStore((prev) => ({
        ...prev,
        gigs: prev.gigs.map((g) =>
          g.id === gig.id
            ? {
                ...g,
                spotsLeft: remainingAfterSelect,
                status: remainingAfterSelect === 0 ? 'in_progress' : g.status,
              }
            : g,
        ),
        applications: prev.applications.map((app) =>
          app.id === applicationId
            ? {
                ...app,
                status: 'Selected',
                shortlisted: false,
                updatedAt: new Date().toISOString(),
                nextAction: 'Submit your deliverable',
                statusNote: `Selected by ${gig.provider.brandName}! You can now submit your work in My Work.`,
              }
            : app,
        ),
        activeWork: [
          newActiveWork,
          ...prev.activeWork.filter((w) => w.applicationId !== applicationId),
        ],
        activityFeed: [
          {
            id: `act-${Date.now()}`,
            title: `Selected ${newActiveWork.studentName}`,
            context: `${gig.title} · ₹${gig.payment}`,
            timestamp: 'Just now',
            outcome: 'Selected',
            tone: 'teal',
            actorInitials: newActiveWork.studentInitials,
            role: 'both',
          },
          ...prev.activityFeed,
        ],
        notifications: appendUniqueNotifications(prev.notifications, [
          {
            id: `n-sel-s-${Date.now()}`,
            dedupKey: `selected-${applicationId}`,
            title: `Selected for ${gig.title}`,
            detail: `${gig.provider.brandName} selected you (₹${gig.payment}). Open My Work to start and submit deliverables.`,
            timeAgo: 'Just now',
            read: false,
            role: 'student',
          },
        ]),
      }));

      pushToast(
        `${newActiveWork.studentName} selected`,
        'Active Work record created & Student My Work updated.',
        'teal',
      );
      return { ok: true };
    },
    [getSelectedCountForGig, pushToast, store.applications, store.gigs, store.peerStudents, store.student],
  );

  const requestRevision = useCallback(
    (applicationId: string, message: string): { ok: boolean; reason?: string } => {
      const trimmed = message.trim();
      if (trimmed.length < 10) {
        return { ok: false, reason: 'Provide a clear explanation (at least 10 characters).' };
      }

      const target = store.applications.find((a) => a.id === applicationId);
      if (!target) return { ok: false, reason: 'Application not found.' };
      if (!canTransitionApplicationStatus(target.status, 'Revision Requested')) {
        return { ok: false, reason: `Revisions can only be requested on submitted work (current: ${target.status}).` };
      }
      const gig = store.gigs.find((g) => g.id === target.gigId);
      if (gig?.status === 'cancelled') {
        return { ok: false, reason: 'Cannot request revision on a cancelled gig.' };
      }
      const limit = gig?.allowedRevisions ?? 1;
      const used = target.submission?.revisions.length ?? 0;

      if (used >= limit) {
        const reason = `Revision limit reached (${used}/${limit} allowed for this gig).`;
        pushToast('Revision limit reached', reason, 'brand');
        return { ok: false, reason };
      }

      const provider = gig?.provider || activeProvider;
      const noteEntry = {
        id: `rev-${Date.now()}`,
        date: nowTimeLabel(),
        author: `${provider.name} · ${provider.brandName}`,
        message: trimmed,
        submissionVersion: target.submission?.version ?? 1,
      };

      setStore((prev) => ({
        ...prev,
        applications: prev.applications.map((app) =>
          app.id === applicationId
            ? {
                ...app,
                status: 'Revision Requested',
                updatedAt: new Date().toISOString(),
                nextAction: 'Upload revised deliverable',
                statusNote: `Revision requested (${used + 1}/${limit} used). Check feedback inside Work Submission.`,
                submission: app.submission
                  ? {
                      ...app.submission,
                      reviewStatus: 'Revision requested',
                      revisions: [noteEntry, ...app.submission.revisions],
                    }
                  : {
                      id: `sub-${Date.now()}`,
                      applicationId: app.id,
                      title: `${app.gigTitle} — Deliverable`,
                      version: 1,
                      linkUrl: '',
                      notes: '',
                      submittedAt: 'Pending',
                      reviewStatus: 'Revision requested',
                      revisions: [noteEntry],
                      history: [],
                    },
              }
            : app,
        ),
        activeWork: prev.activeWork.map((w) =>
          w.applicationId === applicationId
            ? {
                ...w,
                status: 'Revision Requested',
                progressPercent: 70,
                revisionsUsed: used + 1,
                updatedAt: nowTimeLabel(),
              }
            : w,
        ),
        transactions: prev.transactions.map((tx) =>
          tx.applicationId === applicationId && tx.status === 'Pending approval'
            ? { ...tx, method: `Revision requested (${used + 1}/${limit})` }
            : tx,
        ),
        activityFeed: [
          {
            id: `act-${Date.now()}`,
            title: `Revision requested on ${target.gigTitle}`,
            context: `${used + 1} of ${limit} revisions used`,
            timestamp: 'Just now',
            outcome: 'Revision',
            tone: 'brand',
            actorInitials: provider.initials,
            role: 'both',
          },
          ...prev.activityFeed,
        ],
        notifications: appendUniqueNotifications(prev.notifications, [
          {
            id: `n-rev-${Date.now()}`,
            dedupKey: `revision-${applicationId}-${used + 1}`,
            title: `Revision requested: ${target.gigTitle}`,
            detail: `${trimmed} (${used + 1}/${limit} revisions used)`,
            timeAgo: 'Just now',
            read: false,
            role: 'student',
          },
        ]),
      }));

      pushToast('Revision requested', `Student notified (${used + 1}/${limit} used).`, 'brand');
      return { ok: true };
    },
    [activeProvider, pushToast, store.applications, store.gigs],
  );

  const approveSubmission = useCallback(
    (applicationId: string) => {
      const currentApp = store.applications.find((a) => a.id === applicationId);
      if (!currentApp) return;
      if (!canTransitionApplicationStatus(currentApp.status, 'Approved')) {
        pushToast(
          'Cannot approve yet',
          `Only submitted work can be approved (current: ${currentApp.status}).`,
          'brand',
        );
        return;
      }

      setStore((prev) => {
        const target = prev.applications.find((a) => a.id === applicationId);
        if (!target) return prev;
        if (target.status === 'Approved' || target.status === 'Paid') return prev;
        const gig = prev.gigs.find((g) => g.id === target.gigId);
        const assignment = prev.activeWork.find((w) => w.applicationId === applicationId);

        const updatedApps = prev.applications.map((app) =>
          app.id === applicationId
            ? {
                ...app,
                status: 'Approved' as const,
                updatedAt: new Date().toISOString(),
                nextAction: 'Completed · Leave a review',
                statusNote: 'Deliverable approved! Earnings updated to Approved (awaiting simulated payout).',
                submission: app.submission
                  ? { ...app.submission, reviewStatus: 'Approved' as const }
                  : undefined,
              }
            : app,
        );

        const updatedActiveWork = prev.activeWork.map((w) =>
          w.applicationId === applicationId
            ? {
                ...w,
                status: 'Approved' as const,
                progressPercent: 100,
                updatedAt: nowTimeLabel(),
              }
            : w,
        );

        // Strictly deduplicated earnings transaction per applicationId
        const existingTx = prev.transactions.find((t) => t.applicationId === applicationId);
        const updatedTx: EarningsTransaction[] = existingTx
          ? prev.transactions.map((t) =>
              t.applicationId === applicationId
                ? {
                    ...t,
                    studentId: target.studentId,
                    gigId: target.gigId,
                    assignmentId: assignment?.id,
                    status: t.status === 'Paid' ? 'Paid' : 'Approved',
                    method: t.status === 'Paid' ? t.method : 'Approved — awaiting simulated payout',
                    dateLabel: `${todayShortLabel()}, 2026`,
                  }
                : t,
            )
          : [
              {
                id: `tx-${applicationId}`,
                applicationId,
                studentId: target.studentId,
                gigId: target.gigId,
                assignmentId: assignment?.id,
                gigTitle: target.gigTitle,
                providerName: target.providerName,
                amount: target.payment,
                status: 'Approved',
                dateLabel: `${todayShortLabel()}, 2026`,
                method: 'Approved — awaiting simulated payout',
                prototypeSimulated: true,
              },
              ...prev.transactions,
            ];

        // Unlock verified skill & increment completed count once for whichever student completed it
        let nextStudent = prev.student;
        let nextPeerStudents = prev.peerStudents;
        if (target.studentId === prev.student.id) {
          const skillName = gig?.requiredSkills[0];
          const updatedSkills = skillName
            ? prev.student.skills.map((sk) =>
                sk.name.toLowerCase() === skillName.toLowerCase()
                  ? {
                      ...sk,
                      evidence: 'verified' as const,
                      source: `Verified via ${target.gigTitle} · ${target.providerName}`,
                    }
                  : sk,
              )
            : prev.student.skills;
          nextStudent = {
            ...prev.student,
            completedGigsCount: prev.student.completedGigsCount + 1,
            skills: updatedSkills,
          };
        } else {
          nextPeerStudents = prev.peerStudents.map((ps) =>
            ps.id === target.studentId
              ? { ...ps, completedGigsCount: ps.completedGigsCount + 1 }
              : ps,
          );
        }

        const nextProviders = gig
          ? prev.providers.map((p) =>
              p.id === gig.providerId
                ? { ...p, completedGigsCount: p.completedGigsCount + 1 }
                : p,
            )
          : prev.providers;
        const providerMap = new Map(nextProviders.map((p) => [p.id, p]));

        const updatedGigs = prev.gigs.map((g) =>
          g.id === target.gigId
            ? { ...g, status: 'completed' as const, provider: providerMap.get(g.providerId) || g.provider }
            : { ...g, provider: providerMap.get(g.providerId) || g.provider },
        );

        return {
          ...prev,
          student: nextStudent,
          peerStudents: nextPeerStudents,
          providers: nextProviders,
          gigs: updatedGigs,
          applications: updatedApps,
          activeWork: updatedActiveWork,
          transactions: updatedTx,
          activityFeed: [
            {
              id: `act-app-${Date.now()}`,
              title: `Approved deliverable: ${target.gigTitle}`,
              context: `${target.providerName} · ₹${target.payment} (simulated)`,
              timestamp: 'Just now',
              outcome: 'Approved',
              tone: 'teal',
              actorInitials: target.studentSnapshot?.initials || prev.student.initials,
              role: 'both',
            },
            ...prev.activityFeed,
          ],
          notifications: appendUniqueNotifications(prev.notifications, [
            {
              id: `n-app-${Date.now()}`,
              dedupKey: `approved-${applicationId}`,
              title: `Work approved: ${target.gigTitle}`,
              detail: `₹${target.payment} added to Approved earnings (simulated). Reviews unlocked.`,
              timeAgo: 'Just now',
              read: false,
              role: 'student',
            },
          ]),
        };
      });

      pushToast(
        'Submission approved',
        'Gig completed, earnings updated once, and reviews unlocked.',
        'teal',
      );
    },
    [pushToast, store.applications],
  );

  const markSubmissionPaid = useCallback(
    (applicationId: string) => {
      const currentApp = store.applications.find((a) => a.id === applicationId);
      if (!currentApp) return;
      if (!canTransitionApplicationStatus(currentApp.status, 'Paid')) {
        pushToast('Cannot mark paid', 'Only Approved work can be marked as paid (simulated).', 'brand');
        return;
      }

      setStore((prev) => {
        const target = prev.applications.find((a) => a.id === applicationId);
        if (!target || target.status !== 'Approved') return prev;
        return {
          ...prev,
          applications: prev.applications.map((a) =>
            a.id === applicationId
              ? {
                  ...a,
                  status: 'Paid',
                  nextAction: 'Completed & paid (simulated)',
                  statusNote: 'Marked as paid (prototype simulation — no real money transferred).',
                }
              : a,
          ),
          activeWork: prev.activeWork.map((w) =>
            w.applicationId === applicationId
              ? { ...w, status: 'Paid', progressPercent: 100, updatedAt: nowTimeLabel() }
              : w,
          ),
          transactions: prev.transactions.map((tx) =>
            tx.applicationId === applicationId
              ? {
                  ...tx,
                  status: 'Paid',
                  method: 'Marked as paid (simulated)',
                  dateLabel: `${todayShortLabel()}, 2026`,
                }
              : tx,
          ),
          activityFeed: [
            {
              id: `act-paid-${Date.now()}`,
              title: `Marked as paid (simulated): ${target.gigTitle}`,
              context: `₹${target.payment} · Prototype simulation`,
              timestamp: 'Just now',
              outcome: 'Paid (sim)',
              tone: 'lime',
              actorInitials: target.studentSnapshot?.initials || prev.student.initials,
              role: 'both',
            },
            ...prev.activityFeed,
          ],
          notifications: appendUniqueNotifications(prev.notifications, [
            {
              id: `n-paid-${Date.now()}`,
              dedupKey: `paid-${applicationId}`,
              title: `Payment status updated: ${target.gigTitle}`,
              detail: `₹${target.payment} marked as paid (prototype simulation — no real transfer).`,
              timeAgo: 'Just now',
              read: false,
              role: 'student',
            },
          ]),
        };
      });
      pushToast('Marked as paid (simulated)', 'No real money transferred.', 'lime');
    },
    [pushToast, store.applications],
  );

  const simulateApplicationStatus = useCallback(
    (applicationId: string, nextStatus: ApplicationStatus) => {
      if (nextStatus === 'Selected') {
        selectApplicant(applicationId);
        return;
      }
      if (nextStatus === 'Revision Requested') {
        requestRevision(
          applicationId,
          'Prototype simulation: please sharpen headline contrast and re-upload.',
        );
        return;
      }
      if (nextStatus === 'Approved') {
        approveSubmission(applicationId);
        return;
      }
      if (nextStatus === 'Paid') {
        markSubmissionPaid(applicationId);
        return;
      }
      if (nextStatus === 'Rejected') {
        rejectApplicant(applicationId);
      }
    },
    [approveSubmission, markSubmissionPaid, rejectApplicant, requestRevision, selectApplicant],
  );

  const submitReview = useCallback(
    (params: {
      direction: SharedReview['direction'];
      applicationId: string;
      dimensions: ReviewDimensions;
      comment: string;
    }): { ok: boolean; reason?: string } => {
      const { direction, applicationId, dimensions, comment } = params;
      const app = store.applications.find((a) => a.id === applicationId);
      if (!app) return { ok: false, reason: 'Completed gig record not found.' };
      if (app.status !== 'Approved' && app.status !== 'Paid') {
        return { ok: false, reason: 'Reviews are unlocked only after a gig is approved.' };
      }

      const duplicate = store.reviews.some(
        (r) => r.applicationId === applicationId && r.direction === direction,
      );
      if (duplicate) {
        return { ok: false, reason: 'You already submitted a review for this completed gig.' };
      }

      const gig = store.gigs.find((g) => g.id === app.gigId);
      const overall = averageDimensions(dimensions);
      const studentObj =
        app.studentId === store.student.id
          ? store.student
          : store.peerStudents.find((s) => s.id === app.studentId);
      const providerObj = gig?.provider || activeProvider;

      const newReview: SharedReview = {
        id: `rev-${Date.now()}`,
        direction,
        applicationId,
        gigId: app.gigId,
        gigTitle: app.gigTitle,
        payout: app.payment,
        authorName:
          direction === 'provider_to_student'
            ? `${providerObj.name} · ${providerObj.brandName}`
            : studentObj?.name || 'Student',
        authorRoleLabel:
          direction === 'provider_to_student'
            ? 'Provider'
            : `Student · ${studentObj?.college || ''}`,
        authorInitials:
          direction === 'provider_to_student'
            ? providerObj.initials
            : studentObj?.initials || 'ST',
        authorAvatarUrl:
          direction === 'provider_to_student'
            ? providerObj.avatarUrl
            : studentObj?.avatarUrl,
        targetId:
          direction === 'provider_to_student' ? app.studentId : providerObj.id,
        targetName:
          direction === 'provider_to_student'
            ? studentObj?.name || 'Student'
            : providerObj.brandName,
        dimensions,
        overall,
        comment: comment.trim(),
        dateLabel: todayShortLabel(),
        verifiedCompletedGig: true,
      };

      setStore((prev) => {
        const nextReviews = [newReview, ...prev.reviews];

        // Recalculate rating strictly from real recorded reviews
        const studentReviews = nextReviews.filter(
          (r) => r.direction === 'provider_to_student' && r.targetId === prev.student.id,
        );
        const nextStudent: StudentRecord = {
          ...prev.student,
          rating:
            studentReviews.length > 0
              ? Math.round(
                  (studentReviews.reduce((s, r) => s + r.overall, 0) / studentReviews.length) *
                    10,
                ) / 10
              : null,
          reviewsCount: studentReviews.length,
        };

        const nextProviders = prev.providers.map((p) => {
          const provReviews = nextReviews.filter(
            (r) => r.direction === 'student_to_provider' && r.targetId === p.id,
          );
          if (provReviews.length === 0) return { ...p, rating: null, reviewsCount: 0 };
          return {
            ...p,
            rating:
              Math.round(
                (provReviews.reduce((s, r) => s + r.overall, 0) / provReviews.length) * 10,
              ) / 10,
            reviewsCount: provReviews.length,
          };
        });
        const pMap = new Map(nextProviders.map((p) => [p.id, p]));

        return {
          ...prev,
          reviews: nextReviews,
          student: nextStudent,
          providers: nextProviders,
          gigs: prev.gigs.map((g) => ({
            ...g,
            provider: pMap.get(g.providerId) || g.provider,
          })),
        };
      });

      pushToast('Review submitted', `Recorded ${overall.toFixed(1)} rating on completed gig.`, 'teal');
      return { ok: true };
    },
    [activeProvider, pushToast, store.applications, store.gigs, store.peerStudents, store.reviews, store.student],
  );

  const resetDemoData = useCallback(() => {
    const fresh = resetGigSTStore();
    setStore(fresh);
    pushToast('Demo data reset', 'Restored fresh Stage 3 sample records.', 'neutral');
  }, [pushToast]);

  const sendDemoInterest = useCallback(
    (gig: Gig) => {
      submitApplication({
        gig,
        intro: store.student.bio || 'Interested in delivering this brief.',
        selectedSkills: store.student.skills.slice(0, 2).map((s) => s.name),
        suitability: `Available ${store.student.availability.hoursPerWeek} per week.`,
        portfolioLink: store.student.portfolioLinks[0]?.url,
        answers: {},
      });
    },
    [store.student, submitApplication],
  );

  const openGigModal = useCallback((gig: Gig) => setSelectedGig(gig), []);
  const closeGigModal = useCallback(() => setSelectedGig(null), []);

  const markAllNotificationsRead = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      notifications: prev.notifications.map((item) =>
        item.role === 'both' || item.role === prev.activeRole
          ? { ...item, read: true }
          : item,
      ),
    }));
    pushToast('All notifications marked as read', undefined, 'neutral');
  }, [pushToast]);

  const markNotificationRead = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      notifications: prev.notifications.map((item) =>
        item.id === id ? { ...item, read: true } : item,
      ),
    }));
  }, []);

  const appliedGigIds = useMemo(
    () =>
      store.applications
        .filter((a) => a.studentId === store.student.id)
        .map((a) => a.gigId),
    [store.applications, store.student.id],
  );

  const studentTransactions = useMemo(() => {
    const appOwnerMap = new Map(store.applications.map((a) => [a.id, a.studentId]));
    const seen = new Set<string>();
    return store.transactions.filter((tx) => {
      const ownerId = tx.studentId || appOwnerMap.get(tx.applicationId) || store.student.id;
      if (ownerId !== store.student.id) return false;
      if (seen.has(tx.applicationId)) return false;
      seen.add(tx.applicationId);
      return true;
    });
  }, [store.applications, store.student.id, store.transactions]);

  const earningsTotals = useMemo(() => {
    let pendingApproval = 0;
    let approvedAmount = 0;
    let paidAmount = 0;
    for (const tx of studentTransactions) {
      if (tx.status === 'Pending approval') pendingApproval += tx.amount;
      else if (tx.status === 'Approved') approvedAmount += tx.amount;
      else if (tx.status === 'Paid') paidAmount += tx.amount;
    }
    const completedGigsCount = store.applications.filter(
      (a) => a.studentId === store.student.id && (a.status === 'Approved' || a.status === 'Paid'),
    ).length;

    return {
      totalEarned: paidAmount + approvedAmount,
      pendingApproval,
      approvedAmount,
      paidAmount,
      completedGigsCount,
    };
  }, [store.applications, store.student.id, studentTransactions]);

  const providerStats = useMemo(() => {
    const activeGigs = store.gigs.filter(
      (g) => g.status === 'published' || g.status === 'in_progress',
    ).length;
    const totalApplications = store.applications.length;
    const studentsSelected = store.activeWork.length;
    const awaitingReview = store.applications.filter((a) => a.status === 'Submitted').length;
    const completedGigs = store.applications.filter(
      (a) => a.status === 'Approved' || a.status === 'Paid',
    ).length;
    const totalPrototypeSpending = store.transactions
      .filter((tx) => tx.status === 'Approved' || tx.status === 'Paid')
      .reduce((sum, tx) => sum + tx.amount, 0);

    return {
      activeGigs,
      totalApplications,
      studentsSelected,
      awaitingReview,
      completedGigs,
      totalPrototypeSpending,
    };
  }, [store.activeWork.length, store.applications, store.gigs, store.transactions]);

  const unreadCount = useMemo(
    () =>
      store.notifications.filter(
        (item) => !item.read && (item.role === 'both' || item.role === store.activeRole),
      ).length,
    [store.notifications, store.activeRole],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      role: store.activeRole,
      setRole,
      student: store.student,
      peerStudents: store.peerStudents,
      activeProvider,
      providers: store.providers,
      gigs: store.gigs,
      publishedGigs,
      applications: store.applications,
      activeWork: store.activeWork,
      transactions: store.transactions,
      reviews: store.reviews,
      activityFeed: store.activityFeed,
      savedGigIds: store.savedGigIds,
      appliedGigIds,
      notifications: store.notifications,
      unreadCount,
      getApplicantsCount,
      getApplicationByGigId,
      getStudentById,
      getProviderById,
      getSelectedCountForGig,
      getProviderReliability,
      earningsTotals,
      studentTransactions,
      providerStats,
      updateStudent,
      completeOnboarding,
      skipOnboarding,
      toggleSaveGig,
      submitApplication,
      startWork,
      submitWork,
      simulateApplicationStatus,
      saveProviderProfile,
      saveOrPublishGig,
      updateGigStatus,
      toggleShortlistApplicant,
      rejectApplicant,
      selectApplicant,
      requestRevision,
      approveSubmission,
      markSubmissionPaid,
      submitReview,
      resetDemoData,
      selectedGig,
      openGigModal,
      closeGigModal,
      sendDemoInterest,
      markAllNotificationsRead,
      markNotificationRead,
      toasts,
      pushToast,
      dismissToast,
    }),
    [
      store,
      setRole,
      activeProvider,
      publishedGigs,
      appliedGigIds,
      unreadCount,
      getApplicantsCount,
      getApplicationByGigId,
      getStudentById,
      getProviderById,
      getSelectedCountForGig,
      getProviderReliability,
      earningsTotals,
      studentTransactions,
      providerStats,
      updateStudent,
      completeOnboarding,
      skipOnboarding,
      toggleSaveGig,
      submitApplication,
      startWork,
      submitWork,
      simulateApplicationStatus,
      saveProviderProfile,
      saveOrPublishGig,
      updateGigStatus,
      toggleShortlistApplicant,
      rejectApplicant,
      selectApplicant,
      requestRevision,
      approveSubmission,
      markSubmissionPaid,
      submitReview,
      resetDemoData,
      selectedGig,
      openGigModal,
      closeGigModal,
      sendDemoInterest,
      markAllNotificationsRead,
      markNotificationRead,
      toasts,
      pushToast,
      dismissToast,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
