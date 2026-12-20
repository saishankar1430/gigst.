export type UserRole = 'student' | 'provider';

export type GigCategory =
  | 'All'
  | 'Design'
  | 'Video editing'
  | 'Content writing'
  | 'Development'
  | 'Marketing'
  | 'Photography'
  | 'Research'
  | 'Other';

export type GigCategoryValue = Exclude<GigCategory, 'All'>;

export type WorkMode = 'Remote' | 'Onsite' | 'Both';
export type GigWorkMode = 'Remote' | 'Onsite' | 'Hybrid';

export type ExperienceRequirement =
  | 'No experience needed'
  | 'Beginner friendly'
  | 'Some experience';

export type SkillEvidenceLevel =
  | 'self-reported'
  | 'portfolio-backed'
  | 'verified';

export type ApplicationStatus =
  | 'Applied'
  | 'Selected'
  | 'In Progress'
  | 'Submitted'
  | 'Revision Requested'
  | 'Approved'
  | 'Paid'
  | 'Rejected';

export type ApplicationStage = ApplicationStatus;

export type GigStatus =
  | 'draft'
  | 'published'
  | 'closed'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type ProviderType =
  | 'Brand'
  | 'Startup'
  | 'Small business'
  | 'Individual'
  | 'Content creator'
  | 'Campus organisation';

export type ProviderVerificationStatus =
  | 'Demo provider'
  | 'Unverified'
  | 'Verified partner';

export interface SkillEntry {
  id: string;
  name: string;
  evidence: SkillEvidenceLevel;
  source?: string;
}

export interface PortfolioLink {
  id: string;
  label: string;
  url: string;
  relatedSkill?: string;
}

export interface TriedExperience {
  id: string;
  prompt: string;
  answer: 'yes' | 'a_little' | 'no' | 'skipped';
  note?: string;
}

export interface StudentAvailability {
  hoursPerWeek: string;
  workMode: WorkMode;
  preferredCategories: GigCategoryValue[];
}

export interface StudentRecord {
  id: string;
  name: string;
  initials: string;
  avatarUrl: string;
  college: string;
  course: string;
  year: string;
  city: string;
  bio: string;
  onboardingCompleted: boolean;
  onboardingSkipped: boolean;
  interests: string[];
  triedExperiences: TriedExperience[];
  customExamples: string[];
  tools: string[];
  availability: StudentAvailability;
  portfolioLinks: PortfolioLink[];
  skills: SkillEntry[];
  completedGigsCount: number;
  rating: number | null;
  reviewsCount: number;
  onTimeRate: string;
}

export interface ProviderRecord {
  id: string;
  name: string; // contact person name
  brandName: string; // organisation / provider display name
  type: string;
  providerType: ProviderType;
  email: string;
  websiteUrl: string;
  description: string;
  avatarUrl?: string;
  initials: string;
  verified: boolean;
  verificationStatus: ProviderVerificationStatus;
  city: string;
  onboardingCompleted: boolean;
  rating: number | null;
  reviewsCount: number;
  completedGigsCount: number;
  responseTime: string;
  trustNote: string;
}

export interface ScreeningQuestion {
  id: string;
  prompt: string;
  required: boolean;
  placeholder?: string;
}

// Phase 6 readiness: optional Quick Gig structured metadata
export interface QuickGigMeta {
  urgent: boolean;
  expiresAt?: string; // ISO timestamp
  availabilityStatus: 'Available now' | 'Expiring soon' | 'Expired';
  minHoursNeeded?: number;
}

// Phase 6 readiness: optional Squad Split structured metadata
export interface SquadRoleShare {
  id: string;
  roleTitle: string;
  responsibility: string;
  shareAmount: number;
  assignedStudentId?: string;
  completionStatus: 'Open' | 'In Progress' | 'Submitted' | 'Completed';
  paymentStatus: 'Pending' | 'Approved' | 'Paid';
}

export interface SquadSplitMeta {
  enabled: boolean;
  maxParticipants: number;
  totalPool: number;
  roles: SquadRoleShare[];
}

export interface Gig {
  id: string;
  title: string;
  category: GigCategoryValue;
  providerId: string;
  provider: ProviderRecord;
  status: GigStatus;
  payment: number;
  budgetLabel: string;
  deadlineDate: string; // ISO YYYY-MM-DD
  deadlineLabel: string;
  postedAt: string;
  postedAgo: string;
  turnaround: string;
  workMode: GigWorkMode;
  location: string;
  experienceLevel: ExperienceRequirement;
  beginnerFriendly: boolean;
  requiredSkills: string[];
  summary: string;
  description: string;
  deliverables: string[];
  deliverablesCount: number;
  submissionFormat: string;
  additionalInstructions: string;
  studentsRequired: number;
  hiringType: 'Individual' | 'Team';
  portfolioRequired: boolean;
  selectionMethod: string;
  applicationInstructions: string;
  allowedRevisions: number;
  expectedReviewTime: string;
  revisionConditions: string;
  revisionPolicy: string;
  trustSafetyNote: string;
  screeningQuestions: ScreeningQuestion[];
  baseApplicantsCount: number;
  spotsLeft: number;
  featured?: boolean;
  isQuick?: boolean;
  estimatedMinutes?: string;
  quickGigMeta?: QuickGigMeta;
  squadSplitMeta?: SquadSplitMeta;
  squadAllowed?: boolean;
  mediaUrl?: string;
  mediaAlt?: string;
  accentTone?: 'brand' | 'lime' | 'teal';
}

export interface RevisionNote {
  id: string;
  date: string;
  message: string;
  author: string;
  submissionVersion?: number;
}

export interface SubmissionVersion {
  version: number;
  title: string;
  linkUrl: string;
  fileName?: string;
  fileSize?: string;
  notes: string;
  submittedAt: string;
}

export interface SubmissionRecord {
  id: string;
  applicationId: string;
  title: string;
  version: number;
  linkUrl: string;
  fileName?: string;
  fileSize?: string;
  notes: string;
  submittedAt: string;
  reviewStatus: 'Pending review' | 'Revision requested' | 'Approved';
  revisions: RevisionNote[];
  history: SubmissionVersion[];
}

export interface ApplicationRecord {
  id: string;
  gigId: string;
  studentId: string;
  studentSnapshot?: {
    name: string;
    initials: string;
    avatarUrl?: string;
    college: string;
    course: string;
    year: string;
    availabilityLabel: string;
    completedGigsCount: number;
    rating: number | null;
    reviewsCount: number;
    skills: SkillEntry[];
    portfolioLinks: PortfolioLink[];
  };
  gigTitle: string;
  providerName: string;
  category: GigCategoryValue;
  payment: number;
  deadlineLabel: string;
  status: ApplicationStatus;
  shortlisted?: boolean;
  appliedAt: string;
  appliedDateLabel: string;
  updatedAt: string;
  intro: string;
  selectedSkills: string[];
  suitability: string;
  portfolioLink?: string;
  answers: Record<string, string>;
  nextAction: string;
  statusNote: string;
  submission?: SubmissionRecord;
}

export interface SquadParticipantProgress {
  studentId: string;
  studentName: string;
  roleTitle: string;
  responsibility: string;
  agreedShare: number;
  completionStatus: 'Selected' | 'In Progress' | 'Submitted' | 'Completed';
  paymentStatus: 'Pending' | 'Approved' | 'Paid';
}

export interface ActiveWorkRecord {
  id: string;
  gigId: string;
  applicationId: string;
  studentId: string;
  studentName: string;
  studentInitials: string;
  studentAvatarUrl?: string;
  providerId: string;
  gigTitle: string;
  category: GigCategoryValue;
  deliverables: string[];
  payment: number;
  deadlineLabel: string;
  progressPercent: number;
  status:
    | 'Selected'
    | 'In Progress'
    | 'Submitted'
    | 'Revision Requested'
    | 'Approved'
    | 'Paid'
    | 'Completed';
  allowedRevisions: number;
  revisionsUsed: number;
  submissionVersion?: number;
  squadParticipants?: SquadParticipantProgress[];
  createdAt: string;
  updatedAt: string;
}

export type EarningsTxStatus = 'Pending approval' | 'Approved' | 'Paid';

export interface EarningsTransaction {
  id: string;
  applicationId: string;
  studentId?: string;
  gigId?: string;
  assignmentId?: string;
  gigTitle: string;
  providerName: string;
  amount: number;
  status: EarningsTxStatus;
  dateLabel: string;
  method: string;
  prototypeSimulated: true;
}

export interface ReviewDimensions {
  workQuality: number;
  deadlineAdherence: number;
  communication: number;
  professionalism: number;
}

export interface SharedReview {
  id: string;
  direction: 'provider_to_student' | 'student_to_provider';
  applicationId: string;
  gigId: string;
  gigTitle: string;
  payout: number;
  authorName: string;
  authorRoleLabel: string;
  authorInitials: string;
  authorAvatarUrl?: string;
  targetId: string;
  targetName: string;
  dimensions: ReviewDimensions;
  overall: number;
  comment: string;
  dateLabel: string;
  verifiedCompletedGig: true;
}

export interface EarningsPoint {
  label: string;
  amount: number;
}

export interface ActivityEntry {
  id: string;
  title: string;
  context: string;
  timestamp: string;
  outcome?: string;
  tone: 'neutral' | 'brand' | 'lime' | 'teal';
  actorInitials?: string;
  role?: UserRole | 'both';
}

export interface SquadMember {
  name: string;
  role: string;
  initials: string;
  avatarUrl?: string;
}

export interface SquadRecord {
  id: string;
  name: string;
  specialty: string;
  campus: string;
  activeGig: string;
  poolValue: number;
  splitSummary: string;
  completedGigs: number;
  openSlot?: string;
  members: SquadMember[];
}

export interface NotificationEntry {
  id: string;
  dedupKey?: string;
  title: string;
  detail: string;
  timeAgo: string;
  read: boolean;
  role: UserRole | 'both';
}

export interface ToastEntry {
  id: string;
  title: string;
  detail?: string;
  tone: 'brand' | 'lime' | 'teal' | 'neutral';
}

export interface GigSTStoreState {
  version: number;
  activeRole: UserRole;
  activeProviderId: string;
  student: StudentRecord;
  peerStudents: StudentRecord[];
  providers: ProviderRecord[];
  gigs: Gig[];
  applications: ApplicationRecord[];
  activeWork: ActiveWorkRecord[];
  transactions: EarningsTransaction[];
  reviews: SharedReview[];
  activityFeed: ActivityEntry[];
  savedGigIds: string[];
  notifications: NotificationEntry[];
}
