import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ApplicationRecord,
  Gig,
  GigCategoryValue,
  SkillEntry,
  SkillEvidenceLevel,
  StudentRecord,
} from '../types/gigst';

export type DiscoveryStage =
  | 'intro'
  | 'interests'
  | 'tools'
  | 'tried'
  | 'availability'
  | 'goals'
  | 'draft_ready';

export interface MentorMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  quickReplies?: string[];
}

export interface DraftSkillItem {
  name: string;
  confidence: 'exploring' | 'tried_a_little' | 'comfortable';
  evidence: SkillEvidenceLevel; // ALWAYS self-reported unless preserved from portfolio-backed/verified
}

export interface MentorProfileDraft {
  interests: string[];
  skills: DraftSkillItem[];
  tools: string[];
  preferredCategories: string[];
  availability: string;
  collaborationPreference: 'Solo' | 'Squad' | 'Either';
  learningGoals: string[];
  beginnerRecommendations: string[];
}

export interface MentorRecommendation {
  gigId: string;
  matchReason: string;
  requirementsMet: string[];
  toLearn: string[];
  beginnerFriendly: boolean;
}

export interface LearningGuidance {
  missingSkill: string;
  miniExercise: string;
  sampleProject: string;
}

export interface MentorSessionRecord {
  uid: string;
  messages: MentorMessage[];
  draft: MentorProfileDraft;
  discoveryStage: DiscoveryStage;
  progressPercent: number;
  skippedQuestions: string[];
  recommendations: MentorRecommendation[];
  learningGuidance: LearningGuidance | null;
  existsInFirestore?: boolean;
}

export interface MentorApiResponse {
  reply: string;
  quickReplies: string[];
  discoveryStage: DiscoveryStage;
  progressPercent: number;
  draftPatch: Partial<{
    interests: string[];
    skills: Array<{ name: string; confidence: 'exploring' | 'tried_a_little' | 'comfortable' }>;
    tools: string[];
    preferredCategories: string[];
    availability: string;
    collaborationPreference: 'Solo' | 'Squad' | 'Either';
    learningGoals: string[];
    beginnerRecommendations: string[];
  }> | null;
  recommendations: MentorRecommendation[];
  learningGuidance: LearningGuidance | null;
}

export const MENTOR_WELCOME_TEXT =
  "Hey! I'm your GigST Mentor. You don't need experience to get started. Let's figure out what you enjoy, what you can already do, and how you can earn your first ₹500.";

export const DISCOVERY_STARTERS: string[] = [
  "I don't know anything yet. How can I earn?",
  'I enjoy design & making posters',
  'I like editing short videos & reels',
  'I want to find beginner gigs for this week',
];

export const COACH_QUICK_PROMPTS: string[] = [
  'What gigs can I do?',
  'How do I improve my profile?',
  'Why am I not getting selected?',
  'What should I learn next?',
  'Help me prepare an application.',
  'How can I earn my first ₹500?',
  'What should I work on today?',
];

export const DISCOVERY_STAGE_LABELS: Record<DiscoveryStage, string> = {
  intro: 'Getting started',
  interests: 'Interests & hobbies',
  tools: 'Tools you know',
  tried: 'Things you have tried',
  availability: 'Time & collaboration',
  goals: 'Learning goals',
  draft_ready: 'Profile draft ready',
};

const VALID_CATEGORIES = new Set<GigCategoryValue>([
  'Design',
  'Video editing',
  'Content writing',
  'Development',
  'Marketing',
  'Photography',
  'Research',
  'Other',
]);

export function createInitialDraft(student?: Partial<StudentRecord>): MentorProfileDraft {
  const existingSkills: DraftSkillItem[] = (student?.skills || []).slice(0, 15).map((s) => ({
    name: s.name,
    confidence: s.evidence === 'verified' || s.evidence === 'portfolio-backed' ? 'comfortable' : 'tried_a_little',
    evidence: s.evidence,
  }));

  return {
    interests: [...(student?.interests || [])].slice(0, 12),
    skills: existingSkills,
    tools: [...(student?.tools || [])].slice(0, 15),
    preferredCategories: [...(student?.availability?.preferredCategories || [])].slice(0, 8),
    availability: student?.availability?.hoursPerWeek || '',
    collaborationPreference: 'Either',
    learningGoals: [],
    beginnerRecommendations: [],
  };
}

export function createInitialSession(uid: string, student?: Partial<StudentRecord>): MentorSessionRecord {
  return {
    uid,
    messages: [
      {
        id: 'mentor-welcome',
        role: 'assistant',
        text: MENTOR_WELCOME_TEXT,
        createdAt: new Date().toISOString(),
        quickReplies: DISCOVERY_STARTERS,
      },
    ],
    draft: createInitialDraft(student),
    discoveryStage: 'intro',
    progressPercent: 10,
    skippedQuestions: [],
    recommendations: [],
    learningGuidance: null,
    existsInFirestore: false,
  };
}

function dedupeStrings(existing: string[], incoming: string[] | undefined, max: number): string[] {
  if (!Array.isArray(incoming) || incoming.length === 0) return existing;
  const seen = new Set(existing.map((s) => s.toLowerCase()));
  const out = [...existing];
  for (const raw of incoming) {
    const clean = typeof raw === 'string' ? raw.trim().slice(0, 80) : '';
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= max) break;
  }
  return out;
}

/**
 * Merges an AI-suggested draft patch into the student's editable draft.
 * Strictly NEVER upgrades any skill to 'verified' or 'portfolio-backed'.
 * Existing portfolio-backed / verified evidence from saved profile is preserved.
 */
export function mergeDraftPatch(
  current: MentorProfileDraft,
  patch: MentorApiResponse['draftPatch'],
  savedSkills: SkillEntry[],
): MentorProfileDraft {
  if (!patch) return current;

  const savedEvidenceMap = new Map<string, SkillEvidenceLevel>();
  for (const s of savedSkills) {
    savedEvidenceMap.set(s.name.toLowerCase(), s.evidence);
  }

  const skillMap = new Map<string, DraftSkillItem>();
  for (const item of current.skills) {
    skillMap.set(item.name.toLowerCase(), item);
  }

  if (Array.isArray(patch.skills)) {
    for (const incoming of patch.skills) {
      const cleanName = typeof incoming?.name === 'string' ? incoming.name.trim().slice(0, 60) : '';
      if (!cleanName) continue;
      const key = cleanName.toLowerCase();
      const prev = skillMap.get(key);
      const savedEvidence = savedEvidenceMap.get(key);
      const safeEvidence: SkillEvidenceLevel =
        savedEvidence === 'verified' || savedEvidence === 'portfolio-backed'
          ? savedEvidence
          : prev?.evidence === 'verified' || prev?.evidence === 'portfolio-backed'
            ? prev.evidence
            : 'self-reported';

      skillMap.set(key, {
        name: prev?.name || cleanName,
        confidence:
          incoming.confidence === 'comfortable' || incoming.confidence === 'tried_a_little'
            ? incoming.confidence
            : 'exploring',
        evidence: safeEvidence,
      });
    }
  }

  return {
    interests: dedupeStrings(current.interests, patch.interests, 15),
    skills: Array.from(skillMap.values()).slice(0, 20),
    tools: dedupeStrings(current.tools, patch.tools, 20),
    preferredCategories: dedupeStrings(current.preferredCategories, patch.preferredCategories, 8),
    availability:
      typeof patch.availability === 'string' && patch.availability.trim()
        ? patch.availability.trim().slice(0, 60)
        : current.availability,
    collaborationPreference:
      patch.collaborationPreference === 'Solo' ||
      patch.collaborationPreference === 'Squad' ||
      patch.collaborationPreference === 'Either'
        ? patch.collaborationPreference
        : current.collaborationPreference,
    learningGoals: dedupeStrings(current.learningGoals, patch.learningGoals, 10),
    beginnerRecommendations: dedupeStrings(
      current.beginnerRecommendations,
      patch.beginnerRecommendations,
      8,
    ),
  };
}

/**
 * Converts editable draft skills into StudentRecord SkillEntry[] safely,
 * ensuring no unbacked skill can ever be saved as verified.
 */
export function draftSkillsToStudentSkills(
  draftSkills: DraftSkillItem[],
  existingSkills: SkillEntry[],
): SkillEntry[] {
  const existingMap = new Map(existingSkills.map((s) => [s.name.toLowerCase(), s]));
  return draftSkills.slice(0, 25).map((ds, idx) => {
    const prev = existingMap.get(ds.name.toLowerCase());
    if (prev && (prev.evidence === 'verified' || prev.evidence === 'portfolio-backed')) {
      return prev;
    }
    return {
      id: prev?.id || `sk-mentor-${Date.now()}-${idx}`,
      name: ds.name.trim(),
      evidence: 'self-reported',
      source: 'Confirmed in AI Mentor',
    };
  });
}

export function filterValidCategories(values: string[]): GigCategoryValue[] {
  return values.filter((v): v is GigCategoryValue => VALID_CATEGORIES.has(v as GigCategoryValue));
}

export async function checkMentorHealth(): Promise<{ ok: boolean; aiConfigured: boolean }> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return { ok: false, aiConfigured: false };
    const data = (await res.json()) as { ok?: boolean; aiConfigured?: boolean };
    return { ok: Boolean(data.ok), aiConfigured: Boolean(data.aiConfigured) };
  } catch {
    return { ok: false, aiConfigured: false };
  }
}

export async function askMentorAPI(params: {
  message: string;
  mode: 'discovery' | 'coach';
  history: MentorMessage[];
  discoveryStage: DiscoveryStage;
  skippedQuestions: string[];
  currentDraft: MentorProfileDraft;
  student: StudentRecord;
  applications: ApplicationRecord[];
  gigs: Gig[];
  earningsTotals: {
    totalEarned: number;
    pendingApproval: number;
    completedGigsCount: number;
  };
}): Promise<MentorApiResponse> {
  const studentContext = {
    name: params.student.name,
    college: params.student.college || '',
    course: params.student.course || '',
    year: params.student.year || '',
    interests: params.student.interests || [],
    tools: params.student.tools || [],
    skills: (params.student.skills || []).map((s) => ({
      name: s.name,
      evidence: s.evidence,
    })),
    portfolioCount: (params.student.portfolioLinks || []).length,
    availability: params.student.availability,
    completedGigsCount: params.earningsTotals.totalEarned > 0 ? params.earningsTotals.completedGigsCount : params.student.completedGigsCount,
    totalEarnedSimulatedINR: params.earningsTotals.totalEarned,
    pendingApprovalINR: params.earningsTotals.pendingApproval,
    applications: params.applications.slice(0, 12).map((a) => ({
      gigId: a.gigId,
      gigTitle: a.gigTitle,
      providerName: a.providerName,
      category: a.category,
      payment: a.payment,
      status: a.status,
      nextAction: a.nextAction,
      deadlineLabel: a.deadlineLabel,
    })),
  };

  const gigsSummary = params.gigs.slice(0, 24).map((g) => ({
    id: g.id,
    title: g.title,
    category: g.category,
    payment: g.payment,
    deadlineLabel: g.deadlineLabel,
    workMode: g.workMode,
    experienceLevel: g.experienceLevel,
    beginnerFriendly: g.beginnerFriendly,
    deliverables: g.deliverables.slice(0, 5),
    requiredSkills: g.requiredSkills.slice(0, 6),
    squadAllowed: g.squadAllowed !== false,
    isQuick: Boolean(g.isQuick),
  }));

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 28000);

  let res: Response;
  try {
    res = await fetch('/api/mentor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: params.message,
        mode: params.mode,
        discoveryStage: params.discoveryStage,
        skippedQuestions: params.skippedQuestions,
        history: params.history.slice(-16).map((m) => ({ role: m.role, text: m.text })),
        currentDraft: params.currentDraft,
        studentContext,
        gigs: gigsSummary,
      }),
      signal: controller.signal,
    });
  } catch (err) {
    window.clearTimeout(timeoutId);
    if (err instanceof DOMException && err.name === 'AbortError') {
      const error = new Error('AI Mentor took too long to respond. Please try again.') as Error & { code?: string };
      error.code = 'TIMEOUT';
      throw error;
    }
    const error = new Error('Could not reach the AI Mentor server. Check your connection and try again.') as Error & { code?: string };
    error.code = 'NETWORK_ERROR';
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    let fallbackMsg = 'AI Mentor could not respond right now. Please try again.';
    if (res.status === 404 || res.status === 405) {
      fallbackMsg =
        'The /api/mentor backend route is not live on this deployment yet. Redeploy with the latest /api folder and vercel.json, and ensure GEMINI_API_KEY is set in your host environment variables.';
    } else if (res.status === 504) {
      fallbackMsg = 'AI Mentor timed out on the server. Please retry in a moment.';
    } else if (res.status === 429) {
      fallbackMsg = 'AI Mentor is briefly rate-limited. Please wait a few seconds and retry.';
    } else if (res.status === 503) {
      fallbackMsg =
        'GEMINI_API_KEY is missing on the server. Add it in AI Studio Settings → Secrets or Vercel Environment Variables.';
    }

    const errMsg =
      typeof data.error === 'string' && data.error.trim() ? data.error : fallbackMsg;
    const error = new Error(errMsg) as Error & { code?: string };
    error.code = typeof data.code === 'string' ? data.code : `HTTP_${res.status}`;
    throw error;
  }

  return data as unknown as MentorApiResponse;
}

export async function loadMentorSession(uid: string): Promise<MentorSessionRecord | null> {
  const path = `mentorSessions/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'mentorSessions', uid));
    if (!snap.exists()) return null;
    const raw = snap.data() as Record<string, unknown>;
    return {
      uid,
      messages: Array.isArray(raw.messages) ? (raw.messages as MentorMessage[]) : [],
      draft: (raw.draft as MentorProfileDraft) || createInitialDraft(),
      discoveryStage: (raw.discoveryStage as DiscoveryStage) || 'intro',
      progressPercent: typeof raw.progressPercent === 'number' ? raw.progressPercent : 10,
      skippedQuestions: Array.isArray(raw.skippedQuestions) ? (raw.skippedQuestions as string[]) : [],
      recommendations: Array.isArray(raw.recommendations) ? (raw.recommendations as MentorRecommendation[]) : [],
      learningGuidance: (raw.learningGuidance as LearningGuidance) || null,
      existsInFirestore: true,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveMentorSession(
  session: MentorSessionRecord,
  isNew: boolean,
): Promise<void> {
  const path = `mentorSessions/${session.uid}`;
  const trimmedMessages = session.messages.slice(-50).map((m) => ({
    id: m.id,
    role: m.role,
    text: m.text.slice(0, 2400),
    createdAt: m.createdAt,
    quickReplies: (m.quickReplies || []).slice(0, 4),
  }));

  const payload = {
    messages: trimmedMessages,
    draft: session.draft,
    discoveryStage: session.discoveryStage,
    progressPercent: Math.max(0, Math.min(100, Math.round(session.progressPercent))),
    skippedQuestions: session.skippedQuestions.slice(0, 20),
    recommendations: session.recommendations.slice(0, 8),
    learningGuidance: session.learningGuidance || null,
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'mentorSessions', session.uid), {
        uid: session.uid,
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'mentorSessions', session.uid), payload);
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}
