import type {
  ApplicationRecord,
  EarningsPoint,
  EarningsTransaction,
  Gig,
  StudentRecord,
} from '../types/gigst';

const CATEGORY_INTEREST_MAP: Record<string, string[]> = {
  Design: ['graphic design', 'design', 'poster', 'presentation'],
  'Video editing': ['video editing', 'reels', 'video'],
  'Content writing': ['content writing', 'writing', 'captions', 'social media'],
  Development: ['web development', 'development', 'react', 'website'],
  Marketing: ['marketing', 'social media', 'outreach'],
  Photography: ['photography', 'event management', 'photo'],
  Research: ['research', 'data entry'],
  Other: ['event management', 'project', 'other'],
};

export interface GigMatchResult {
  score: number;
  reason: string;
}

export function computeGigMatch(gig: Gig, student: StudentRecord): GigMatchResult {
  let score = gig.beginnerFriendly ? 18 : 8;
  const reasons: string[] = [];

  const lowerSkills = student.skills.map((s) => s.name.toLowerCase());
  const lowerTools = student.tools.map((t) => t.toLowerCase());
  const lowerInterests = student.interests.map((i) => i.toLowerCase());
  const preferredCats = student.availability.preferredCategories;

  const matchedSkills = gig.requiredSkills.filter((req) =>
    lowerSkills.some((s) => s.includes(req.toLowerCase()) || req.toLowerCase().includes(s)),
  );
  if (matchedSkills.length > 0) {
    score += matchedSkills.length * 25;
    reasons.push(`Matches your ${matchedSkills[0]} skill`);
  }

  const matchedTools = gig.requiredSkills.filter((req) =>
    lowerTools.some((t) => req.toLowerCase().includes(t)),
  );
  if (matchedTools.length > 0 && reasons.length === 0) {
    score += 18;
    reasons.push(`Uses ${matchedTools[0]} from your toolkit`);
  }

  const categoryKeywords = CATEGORY_INTEREST_MAP[gig.category] || [];
  const matchesInterest = lowerInterests.some((i) =>
    categoryKeywords.some((kw) => i.includes(kw) || kw.includes(i)),
  );
  if (matchesInterest) {
    score += 20;
    if (reasons.length === 0) {
      reasons.push(`Aligned with your ${gig.category.toLowerCase()} interest`);
    }
  }

  if (preferredCats.includes(gig.category)) {
    score += 15;
  }

  if (
    student.availability.workMode === 'Both' ||
    student.availability.workMode === gig.workMode
  ) {
    score += 10;
    if (reasons.length === 0) {
      reasons.push(`Fits your ${gig.workMode.toLowerCase()} work preference`);
    }
  }

  if (reasons.length === 0) {
    if (gig.beginnerFriendly) {
      reasons.push('Beginner-friendly scope ideal for building verified proof');
    } else {
      reasons.push(`Short ${gig.turnaround} turnaround fits student schedules`);
    }
  }

  return { score, reason: reasons[0] };
}

/**
 * Phase 6 Quick Gig readiness: ranks available students for an urgent one-time gig
 * using existing skill, tool, and work-mode availability signals.
 */
export function matchStudentsForQuickGig(
  gig: Gig,
  students: StudentRecord[],
): Array<{ student: StudentRecord; score: number; reason: string }> {
  return students
    .map((student) => {
      const match = computeGigMatch(gig, student);
      return { student, score: match.score, reason: match.reason };
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * Builds a live cumulative earnings series strictly from approved/paid student transactions.
 */
export function deriveEarningsSeries(transactions: EarningsTransaction[]): EarningsPoint[] {
  const earned = transactions
    .filter((tx) => tx.status === 'Approved' || tx.status === 'Paid')
    .slice()
    .reverse();

  if (earned.length === 0) {
    return [{ label: 'Start', amount: 0 }];
  }

  let running = 0;
  const points: EarningsPoint[] = [{ label: 'Start', amount: 0 }];
  for (const tx of earned) {
    running += tx.amount;
    const shortLabel = tx.dateLabel.split(',')[0] || tx.gigTitle.slice(0, 8);
    points.push({ label: shortLabel, amount: running });
  }
  return points;
}

export function computeProfileCompletion(student: StudentRecord): {
  percent: number;
  missingItems: string[];
} {
  const checks: Array<{ done: boolean; label: string }> = [
    { done: Boolean(student.name.trim() && student.college.trim()), label: 'Add your name and college' },
    { done: Boolean(student.course.trim() && student.year.trim()), label: 'Set your course and year' },
    { done: Boolean(student.bio.trim().length >= 20), label: 'Write a short bio' },
    { done: student.interests.length > 0, label: 'Select at least one interest' },
    { done: student.tools.length > 0, label: 'Add the tools you use' },
    { done: student.skills.length > 0, label: 'List at least one skill' },
    { done: Boolean(student.availability.hoursPerWeek), label: 'Set weekly availability' },
    { done: student.portfolioLinks.length > 0, label: 'Attach a portfolio or sample link' },
    { done: student.onboardingCompleted, label: 'Complete onboarding confirmation' },
  ];

  const completed = checks.filter((c) => c.done).length;
  const percent = Math.round((completed / checks.length) * 100);
  const missingItems = checks.filter((c) => !c.done).map((c) => c.label);
  return { percent, missingItems };
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function getGigApplicantCount(
  gig: Gig,
  applications: ApplicationRecord[],
  seedApplicationIds: Set<string>,
): number {
  const newlyApplied = applications.filter(
    (app) => app.gigId === gig.id && !seedApplicationIds.has(app.id),
  ).length;
  return gig.baseApplicantsCount + newlyApplied;
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
