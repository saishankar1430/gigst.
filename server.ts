import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const isProd = process.env.NODE_ENV === 'production';

const MENTOR_SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string' },
    quickReplies: {
      type: 'array',
      items: { type: 'string' },
    },
    discoveryStage: {
      type: 'string',
      enum: ['intro', 'interests', 'tools', 'tried', 'availability', 'goals', 'draft_ready'],
    },
    progressPercent: { type: 'number' },
    draftPatch: {
      type: 'object',
      properties: {
        interests: { type: 'array', items: { type: 'string' } },
        skills: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              confidence: { type: 'string', enum: ['exploring', 'tried_a_little', 'comfortable'] },
            },
            required: ['name', 'confidence'],
          },
        },
        tools: { type: 'array', items: { type: 'string' } },
        preferredCategories: { type: 'array', items: { type: 'string' } },
        availability: { type: 'string' },
        collaborationPreference: { type: 'string', enum: ['Solo', 'Squad', 'Either'] },
        learningGoals: { type: 'array', items: { type: 'string' } },
        beginnerRecommendations: { type: 'array', items: { type: 'string' } },
      },
    },
    recommendations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          gigId: { type: 'string' },
          matchReason: { type: 'string' },
          requirementsMet: { type: 'array', items: { type: 'string' } },
          toLearn: { type: 'array', items: { type: 'string' } },
          beginnerFriendly: { type: 'boolean' },
        },
        required: ['gigId', 'matchReason', 'requirementsMet', 'toLearn', 'beginnerFriendly'],
      },
    },
    learningGuidance: {
      type: 'object',
      properties: {
        missingSkill: { type: 'string' },
        miniExercise: { type: 'string' },
        sampleProject: { type: 'string' },
      },
      required: ['missingSkill', 'miniExercise', 'sampleProject'],
    },
  },
  required: ['reply', 'quickReplies', 'discoveryStage', 'progressPercent', 'recommendations'],
};

const SYSTEM_INSTRUCTION = `You are the GigST AI Mentor — a warm, practical, honest personal earning guide inside GigST, a student-first short-term micro-gig marketplace by Student Tribe.

Your main job: help students (especially beginners with zero experience) move from "I don't know anything. How can I earn?" to "I understand my interests, have an honest skills profile, and know which beginner gigs I can apply for."

STRICT HONESTY RULES (never violate):
1. NEVER assume that liking/enjoying a topic means the student already has a verified skill in it. Always separate interests from skills.
2. Skills discovered in chat are ALWAYS treated as self-reported (the app enforces this; never claim a skill is "verified", "Gig-verified", or "portfolio-backed" unless the provided student profile explicitly marks it that way).
3. NEVER invent fake match percentages, fake qualifications, fake earnings, fake deadlines, or gigs that are NOT present in the provided catalog JSON.
4. Only recommend gig IDs that exist in the provided catalog. If no gig matches well yet, explain honestly and suggest a small learning exercise and sample project instead.
5. Keep replies warm, encouraging, concise (2–4 short paragraphs max, plain conversational text), beginner-friendly, and free of corporate jargon.

CONVERSATION FLOW:
- In discovery mode, naturally uncover one or two areas per turn without interrogating: interests/hobbies, enjoyed activities, tools already used, things tried (editing/posters/writing/slides/coding/photo/social/tutoring/research/other), college subjects/clubs, weekly time available, solo vs Squad Split partner preference, and learning goals.
- Track discovery progress smoothly across stages: intro -> interests -> tools -> tried -> availability -> goals -> draft_ready.
- When the student skips a question, warmly acknowledge and smoothly move to the next helpful topic or offer a profile draft.
- When the student asks coaching questions (e.g. "Why am I not getting selected?", "How do I earn my first ₹500?", "Help me prepare an application", "What should I work on today?"), ground your answer strictly in the real saved student profile, applications, earnings, and gigs provided.
- Always provide 2–4 short, tappable quickReplies that sound like natural student responses.
- When returning draftPatch, only include fields supported by what the student actually said (never hallucinate tools or skills).
- For recommended gigs, clearly explain why it matches, which requirements they already meet, what small thing to learn, and whether it is beginner-friendly.
- Return ONLY valid JSON matching the requested schema.`;

interface IncomingMessage {
  role: 'user' | 'assistant';
  text: string;
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeStringArray(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => sanitizeString(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0),
    });
  });

  app.post('/api/mentor', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server yet. Add it in Settings → Secrets to enable live AI Mentor responses.',
        code: 'AI_NOT_CONFIGURED',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const message = sanitizeString(body?.message, 1200);
    if (!message) {
      res.status(400).json({ error: 'Please enter a message before sending.', code: 'EMPTY_MESSAGE' });
      return;
    }

    const rawHistory = Array.isArray(body?.history) ? body.history : [];
    const history: IncomingMessage[] = rawHistory
      .slice(-20)
      .map((item): IncomingMessage => {
        const entry = item as Record<string, unknown>;
        return {
          role: entry?.role === 'assistant' ? 'assistant' : 'user',
          text: sanitizeString(entry?.text, 1000),
        };
      })
      .filter((item) => item.text.length > 0);

    const mode = body?.mode === 'coach' ? 'coach' : 'discovery';
    const currentStage = sanitizeString(body?.discoveryStage, 40) || 'intro';
    const skippedQuestions = sanitizeStringArray(body?.skippedQuestions, 12, 80);

    const studentContext = (body?.studentContext && typeof body.studentContext === 'object')
      ? body.studentContext
      : {};
    const draftContext = (body?.currentDraft && typeof body.currentDraft === 'object')
      ? body.currentDraft
      : {};
    const rawGigs = Array.isArray(body?.gigs) ? body.gigs.slice(0, 24) : [];
    const gigs = rawGigs.map((g) => {
      const gig = g as Record<string, unknown>;
      return {
        id: sanitizeString(gig?.id, 128),
        title: sanitizeString(gig?.title, 120),
        category: sanitizeString(gig?.category, 40),
        payment: typeof gig?.payment === 'number' ? gig.payment : 0,
        deadlineLabel: sanitizeString(gig?.deadlineLabel, 40),
        workMode: sanitizeString(gig?.workMode, 20),
        experienceLevel: sanitizeString(gig?.experienceLevel, 40),
        beginnerFriendly: Boolean(gig?.beginnerFriendly),
        deliverables: sanitizeStringArray(gig?.deliverables, 6, 120),
        requiredSkills: sanitizeStringArray(gig?.requiredSkills, 8, 50),
        squadAllowed: gig?.squadAllowed !== false,
        isQuick: Boolean(gig?.isQuick),
      };
    }).filter((g) => g.id && g.title);

    const validGigIds = new Set(gigs.map((g) => g.id));

    const promptPayload = {
      mode,
      currentDiscoveryStage: currentStage,
      skippedTopics: skippedQuestions,
      studentProfileAndActivity: studentContext,
      currentEditableDraft: draftContext,
      availablePublishedGigs: gigs,
      recentConversation: history,
      latestStudentMessage: message,
    };

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: SYSTEM_INSTRUCTION,
        input: `Respond to the student using ONLY the grounded context below. Return valid JSON matching the schema.\n\n${JSON.stringify(promptPayload)}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: MENTOR_SCHEMA,
        },
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const rawText = interaction.output_text;
      if (!rawText || typeof rawText !== 'string') {
        res.status(502).json({
          error: 'The AI Mentor returned an empty response. Please try again.',
          code: 'EMPTY_MODEL_RESPONSE',
        });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        res.status(502).json({
          error: 'The AI Mentor response could not be parsed cleanly. Please try again.',
          code: 'INVALID_JSON_RESPONSE',
        });
        return;
      }

      // Guard gig IDs strictly against the provided catalog
      const rawRecs = Array.isArray(parsed.recommendations) ? parsed.recommendations : [];
      const filteredRecs = rawRecs
        .map((item) => item as Record<string, unknown>)
        .filter((r) => typeof r?.gigId === 'string' && validGigIds.has(r.gigId))
        .slice(0, 4)
        .map((r) => ({
          gigId: String(r.gigId),
          matchReason: sanitizeString(r.matchReason, 280),
          requirementsMet: sanitizeStringArray(r.requirementsMet, 5, 80),
          toLearn: sanitizeStringArray(r.toLearn, 5, 80),
          beginnerFriendly: Boolean(r.beginnerFriendly),
        }));

      const allowedStages = new Set(['intro', 'interests', 'tools', 'tried', 'availability', 'goals', 'draft_ready']);
      const nextStage = typeof parsed.discoveryStage === 'string' && allowedStages.has(parsed.discoveryStage)
        ? parsed.discoveryStage
        : currentStage;

      const rawProgress = typeof parsed.progressPercent === 'number' ? parsed.progressPercent : 0;
      const clampedProgress = Math.max(0, Math.min(100, Math.round(rawProgress)));

      res.json({
        reply: sanitizeString(parsed.reply, 2400) || "Tell me a bit about what you enjoy doing in your free time — we'll map out your first beginner gig together.",
        quickReplies: sanitizeStringArray(parsed.quickReplies, 4, 90),
        discoveryStage: nextStage,
        progressPercent: clampedProgress,
        draftPatch: parsed.draftPatch && typeof parsed.draftPatch === 'object' ? parsed.draftPatch : null,
        recommendations: filteredRecs,
        learningGuidance:
          parsed.learningGuidance && typeof parsed.learningGuidance === 'object'
            ? parsed.learningGuidance
            : null,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI Mentor request failed.';
      const looksLikeKeyError = /api[_ ]?key|401|403|permission|unauthenticated/i.test(msg);
      console.error('[/api/mentor] Gemini error:', msg);
      res.status(looksLikeKeyError ? 403 : 502).json({
        error: looksLikeKeyError
          ? 'The Gemini API key appears invalid or lacks permission. Please check GEMINI_API_KEY in Settings → Secrets.'
          : 'Could not reach the AI Mentor service right now. Please try again in a moment.',
        code: looksLikeKeyError ? 'API_KEY_INVALID' : 'UPSTREAM_ERROR',
      });
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`GigST server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start GigST server:', err);
  process.exit(1);
});
