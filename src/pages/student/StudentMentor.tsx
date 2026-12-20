import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Lightbulb,
  Loader2,
  MessageSquare,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  SkipForward,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { PageTransition, STUDIO_EASE } from '../../components/ui/MotionPrimitives';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { updateStudentProfileDoc } from '../../services/firestoreService';
import {
  askMentorAPI,
  checkMentorHealth,
  COACH_QUICK_PROMPTS,
  createInitialSession,
  DISCOVERY_STAGE_LABELS,
  draftSkillsToStudentSkills,
  filterValidCategories,
  loadMentorSession,
  mergeDraftPatch,
  saveMentorSession,
  type MentorMessage,
  type MentorProfileDraft,
  type MentorSessionRecord,
} from '../../services/mentorService';
import type { SkillEvidenceLevel } from '../../types/gigst';
import { formatINR } from '../../utils/matching';

function evidenceBadgeMeta(level: SkillEvidenceLevel) {
  if (level === 'verified') {
    return {
      label: 'Gig-verified',
      cls: 'bg-[#48C78E]/12 border-[#48C78E]/35 text-[#48C78E]',
    };
  }
  if (level === 'portfolio-backed') {
    return {
      label: 'Portfolio-backed',
      cls: 'bg-[#48CBB4]/12 border-[#48CBB4]/35 text-[#48CBB4]',
    };
  }
  return {
    label: 'Self-reported',
    cls: 'bg-[#F5B441]/10 border-[#F5B441]/30 text-[#F5B441]',
  };
}

export function StudentMentor() {
  const {
    student,
    updateStudent,
    publishedGigs,
    applications,
    earningsTotals,
    pushToast,
  } = useApp();
  const { user, refreshProfile } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const uid = user?.uid || '';
  const [session, setSession] = useState<MentorSessionRecord>(() =>
    createInitialSession(uid || 'guest', student),
  );
  const [loadingSession, setLoadingSession] = useState(Boolean(uid));
  const [mode, setMode] = useState<'discovery' | 'coach'>('discovery');
  const [mobileTab, setMobileTab] = useState<'chat' | 'draft'>('chat');
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<{ text: string; mode: 'discovery' | 'coach' } | null>(null);
  const [aiHealth, setAiHealth] = useState<{ checked: boolean; ok: boolean; aiConfigured: boolean }>({
    checked: false,
    ok: true,
    aiConfigured: true,
  });

  // Inline draft editors
  const [newInterest, setNewInterest] = useState('');
  const [newTool, setNewTool] = useState('');
  const [newSkill, setNewSkill] = useState('');

  const bottomRef = useRef<HTMLDivElement>(null);
  const promptHandledRef = useRef(false);

  // Load persisted session + server AI status
  useEffect(() => {
    let active = true;
    checkMentorHealth().then((health) => {
      if (active) setAiHealth({ checked: true, ok: health.ok, aiConfigured: health.aiConfigured });
    });

    if (!uid) {
      setLoadingSession(false);
      return;
    }

    setLoadingSession(true);
    loadMentorSession(uid)
      .then((loaded) => {
        if (!active) return;
        if (loaded && loaded.messages.length > 0) {
          setSession(loaded);
        } else {
          setSession(createInitialSession(uid, student));
        }
      })
      .catch((err) => {
        console.warn('Could not load mentor session:', err);
        if (active) setSession(createInitialSession(uid, student));
      })
      .finally(() => {
        if (active) setLoadingSession(false);
      });

    return () => {
      active = false;
    };
  }, [uid]);

  // Smooth auto-scroll on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [session.messages.length, sending]);

  const persistSession = useCallback(
    async (next: MentorSessionRecord) => {
      if (!uid) return;
      try {
        await saveMentorSession(next, !next.existsInFirestore);
        setSession((prev) => ({ ...prev, existsInFirestore: true }));
      } catch (err) {
        console.warn('Could not persist mentor session:', err);
      }
    },
    [uid],
  );

  const sendMessage = useCallback(
    async (rawText: string, overrideMode?: 'discovery' | 'coach') => {
      const text = rawText.trim();
      if (!text || sending) return;

      const activeMode = overrideMode || mode;
      setErrorBanner(null);
      setLastFailedPrompt(null);
      setInputText('');

      const userMsg: MentorMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text,
        createdAt: new Date().toISOString(),
      };

      const optimisticSession: MentorSessionRecord = {
        ...session,
        messages: [...session.messages, userMsg],
      };
      setSession(optimisticSession);
      setSending(true);

      try {
        const res = await askMentorAPI({
          message: text,
          mode: activeMode,
          history: session.messages,
          discoveryStage: session.discoveryStage,
          skippedQuestions: session.skippedQuestions,
          currentDraft: session.draft,
          student,
          applications,
          gigs: publishedGigs,
          earningsTotals,
        });

        const mergedDraft = mergeDraftPatch(session.draft, res.draftPatch, student.skills);
        const assistantMsg: MentorMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          createdAt: new Date().toISOString(),
          quickReplies: res.quickReplies,
        };

        const updatedSession: MentorSessionRecord = {
          ...optimisticSession,
          messages: [...optimisticSession.messages, assistantMsg],
          draft: mergedDraft,
          discoveryStage: res.discoveryStage,
          progressPercent: Math.max(optimisticSession.progressPercent, res.progressPercent),
          recommendations:
            res.recommendations.length > 0 ? res.recommendations : optimisticSession.recommendations,
          learningGuidance: res.learningGuidance || optimisticSession.learningGuidance,
        };

        setSession(updatedSession);
        await persistSession(updatedSession);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to reach the AI Mentor right now.';
        setErrorBanner(message);
        setLastFailedPrompt({ text, mode: activeMode });
        // Keep user message visible so they can retry cleanly
      } finally {
        setSending(false);
      }
    },
    [applications, earningsTotals, mode, persistSession, publishedGigs, sending, session, student],
  );

  // Handle ?prompt=... entry point from other pages
  useEffect(() => {
    const queryPrompt = searchParams.get('prompt');
    if (!queryPrompt || loadingSession || promptHandledRef.current) return;
    if (!aiHealth.checked) return;

    promptHandledRef.current = true;
    const cleanPrompt = queryPrompt.trim().slice(0, 500);
    setMode('coach');
    setSearchParams({}, { replace: true });

    if (aiHealth.aiConfigured && cleanPrompt) {
      void sendMessage(cleanPrompt, 'coach');
    } else if (cleanPrompt) {
      setInputText(cleanPrompt);
    }
  }, [aiHealth, loadingSession, searchParams, sendMessage, setSearchParams]);

  const handleSkipQuestion = () => {
    if (sending) return;
    const topic = DISCOVERY_STAGE_LABELS[session.discoveryStage];
    const nextSkipped = session.skippedQuestions.includes(topic)
      ? session.skippedQuestions
      : [...session.skippedQuestions, topic];
    const nextSession = { ...session, skippedQuestions: nextSkipped };
    setSession(nextSession);
    void sendMessage(`Skip the "${topic}" question for now and move to the next helpful step.`);
  };

  const handleReset = async () => {
    const fresh = createInitialSession(uid || 'guest', student);
    fresh.existsInFirestore = session.existsInFirestore;
    setSession(fresh);
    setErrorBanner(null);
    if (uid) {
      await persistSession(fresh);
    }
    pushToast('Conversation restarted', 'Your saved GigST profile was not changed.', 'neutral');
  };

  const updateDraftField = (updater: (prev: MentorProfileDraft) => MentorProfileDraft) => {
    setSession((prev) => {
      const next = { ...prev, draft: updater(prev.draft) };
      void persistSession(next);
      return next;
    });
  };

  const handleConfirmSaveProfile = async () => {
    if (!uid) {
      pushToast('Sign in required', 'Sign in to save your profile draft.', 'brand');
      return;
    }
    setSavingDraft(true);
    try {
      const safeSkills = draftSkillsToStudentSkills(session.draft.skills, student.skills);
      const validCats = filterValidCategories(session.draft.preferredCategories);
      const nextAvailability = {
        hoursPerWeek: session.draft.availability || student.availability.hoursPerWeek || '4–6 hrs',
        workMode: student.availability.workMode || 'Remote',
        preferredCategories:
          validCats.length > 0 ? validCats : student.availability.preferredCategories,
      };

      await updateStudentProfileDoc(uid, {
        interests: session.draft.interests.slice(0, 20),
        tools: session.draft.tools.slice(0, 25),
        skills: safeSkills,
        availability: nextAvailability,
        onboardingCompleted: true,
        onboardingSkipped: false,
      });

      updateStudent((prev) => ({
        ...prev,
        interests: session.draft.interests.slice(0, 20),
        tools: session.draft.tools.slice(0, 25),
        skills: safeSkills,
        availability: nextAvailability,
        onboardingCompleted: true,
        onboardingSkipped: false,
      }));
      await refreshProfile();

      pushToast(
        'Profile draft saved',
        'New skills stay marked Self-reported until backed by work.',
        'teal',
      );
    } catch (err) {
      pushToast(
        'Could not save draft',
        err instanceof Error ? err.message : 'Please try again.',
        'brand',
      );
    } finally {
      setSavingDraft(false);
    }
  };

  const beginnerFallbackGigs = useMemo(
    () => publishedGigs.filter((g) => g.beginnerFriendly).slice(0, 3),
    [publishedGigs],
  );

  const recommendedGigsDetailed = useMemo(() => {
    return session.recommendations
      .map((rec) => {
        const gig = publishedGigs.find((g) => g.id === rec.gigId);
        if (!gig) return null;
        return { rec, gig };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [publishedGigs, session.recommendations]);

  const lastMessage = session.messages[session.messages.length - 1];
  const latestQuickReplies =
    lastMessage?.role === 'assistant' && lastMessage.quickReplies?.length
      ? lastMessage.quickReplies
      : mode === 'coach'
        ? COACH_QUICK_PROMPTS.slice(0, 4)
        : [];

  return (
    <PageTransition className="space-y-5">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F04452] mb-1">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Personal Earning Guide</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F6F5F2]">
            GigST AI Mentor
          </h1>
          <p className="text-sm text-[#A5A8B0] mt-1">
            Figure out what fits you, build an honest profile, and pick your first beginner gig.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex rounded-full bg-[#16181D] border border-[#F6F5F2]/10 p-1">
            <button
              type="button"
              onClick={() => setMode('discovery')}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                mode === 'discovery'
                  ? 'bg-[#F04452] text-white'
                  : 'text-[#A5A8B0] hover:text-[#F6F5F2]'
              }`}
            >
              Discovery
            </button>
            <button
              type="button"
              onClick={() => setMode('coach')}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                mode === 'coach'
                  ? 'bg-[#F04452] text-white'
                  : 'text-[#A5A8B0] hover:text-[#F6F5F2]'
              }`}
            >
              Coach
            </button>
          </div>
          <button
            type="button"
            onClick={() => void handleReset()}
            title="Start a fresh chat"
            className="h-9 px-3 rounded-full bg-[#16181D] border border-[#F6F5F2]/10 text-xs text-[#A5A8B0] hover:text-[#F6F5F2] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </header>

      {/* Discovery progress bar */}
      <div className="rounded-2xl bg-[#16181D] border border-[#F6F5F2]/8 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-xs font-semibold text-[#F6F5F2] whitespace-nowrap">
            Profile discovery: {session.progressPercent}%
          </span>
          <span className="text-xs text-[#737781] truncate">
            · {DISCOVERY_STAGE_LABELS[session.discoveryStage]}
          </span>
        </div>
        <div className="w-full sm:w-56 h-2 rounded-full bg-[#242730] overflow-hidden shrink-0">
          <motion.div
            initial={false}
            animate={{ width: `${session.progressPercent}%` }}
            transition={{ duration: 0.35, ease: STUDIO_EASE }}
            className="h-full rounded-full bg-gradient-to-r from-[#F04452] to-[#F5B441]"
          />
        </div>
      </div>

      {/* Honest AI configuration alert if GEMINI_API_KEY is missing or /api/health is unreachable */}
      {aiHealth.checked && !aiHealth.aiConfigured && (
        <div className="rounded-2xl bg-[#F5B441]/10 border border-[#F5B441]/30 px-4 py-3 flex items-start gap-3">
          <AlertCircle className="h-4 w-4 text-[#F5B441] shrink-0 mt-0.5" />
          <div className="text-xs text-[#F6F5F2] leading-relaxed">
            <span className="font-semibold text-[#F5B441]">
              {aiHealth.ok ? 'Live AI is not configured yet.' : 'AI backend route is unreachable.'}
            </span>{' '}
            {aiHealth.ok ? (
              <>
                Add <code className="font-mono">GEMINI_API_KEY</code> in AI Studio Settings → Secrets
                (or Vercel Environment Variables) and redeploy to turn on live Gemini responses.
              </>
            ) : (
              <>
                Redeploy this site with the latest <code className="font-mono">/api</code> serverless
                functions and <code className="font-mono">vercel.json</code>, and ensure{' '}
                <code className="font-mono">GEMINI_API_KEY</code> is set in your host environment
                variables.
              </>
            )}{' '}
            Your profile draft and beginner gig picks still work below.
          </div>
        </div>
      )}

      {/* Mobile tab switcher */}
      <div className="lg:hidden grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setMobileTab('chat')}
          className={`py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 border cursor-pointer transition-colors ${
            mobileTab === 'chat'
              ? 'bg-[#191B20] border-[#F04452]/60 text-[#F6F5F2]'
              : 'bg-[#121318] border-[#F6F5F2]/8 text-[#A5A8B0]'
          }`}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          <span>Mentor chat</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('draft')}
          className={`py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 border cursor-pointer transition-colors ${
            mobileTab === 'draft'
              ? 'bg-[#191B20] border-[#48CBB4]/60 text-[#F6F5F2]'
              : 'bg-[#121318] border-[#F6F5F2]/8 text-[#A5A8B0]'
          }`}
        >
          <UserCheck className="h-3.5 w-3.5" />
          <span>Profile draft &amp; gigs</span>
        </button>
      </div>

      {/* Main split workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Chat Interface */}
        <section
          aria-label="AI Mentor conversation"
          className={`lg:col-span-7 flex flex-col rounded-2xl bg-[#16181D] border border-[#F6F5F2]/10 overflow-hidden h-[640px] ${
            mobileTab === 'draft' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Chat toolbar */}
          <div className="px-4 py-3 border-b border-[#F6F5F2]/8 flex items-center justify-between gap-2 bg-[#121318]/80">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-xl bg-[#F04452]/15 border border-[#F04452]/30 inline-flex items-center justify-center text-[#F04452] shrink-0">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#F6F5F2] truncate">
                  {mode === 'discovery' ? 'Skill Discovery Guide' : 'Personal Gig Coach'}
                </div>
                <div className="text-[11px] text-[#737781] truncate">
                  Honest profile builder · saves automatically
                </div>
              </div>
            </div>
            {mode === 'discovery' && session.discoveryStage !== 'draft_ready' && (
              <button
                type="button"
                onClick={handleSkipQuestion}
                disabled={sending}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-[#A5A8B0] hover:text-[#F6F5F2] hover:bg-[#20232A] disabled:opacity-50 cursor-pointer transition-colors"
              >
                <SkipForward className="h-3 w-3" />
                <span>Skip</span>
              </button>
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
            {loadingSession ? (
              <div className="h-full flex items-center justify-center text-xs text-[#A5A8B0] gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-[#F04452]" />
                <span>Loading your mentor conversation...</span>
              </div>
            ) : (
              <AnimatePresence initial={false}>
                {session.messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, ease: STUDIO_EASE }}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[88%] sm:max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                        msg.role === 'user'
                          ? 'bg-[#F04452] text-white rounded-br-sm'
                          : 'bg-[#20232A] border border-[#F6F5F2]/8 text-[#EAEBF0] rounded-bl-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}

            {sending && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-start"
              >
                <div className="rounded-2xl rounded-bl-sm bg-[#20232A] border border-[#F6F5F2]/8 px-4 py-3 inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F04452] animate-bounce [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F04452] animate-bounce [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F04452] animate-bounce" />
                </div>
              </motion.div>
            )}

            {errorBanner && (
              <div className="rounded-xl bg-[#F04452]/10 border border-[#F04452]/30 px-3.5 py-2.5 flex items-start justify-between gap-3 text-xs text-[#F48A93]">
                <div className="flex items-start gap-2 min-w-0">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{errorBanner}</span>
                </div>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => void sendMessage(lastFailedPrompt.text, lastFailedPrompt.mode)}
                    className="shrink-0 px-2.5 py-1 rounded-lg bg-[#F04452]/20 hover:bg-[#F04452]/35 text-white font-semibold cursor-pointer transition-colors"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Quick reply chips + composer */}
          <div className="border-t border-[#F6F5F2]/8 p-3 sm:p-4 bg-[#121318]/90 space-y-2.5">
            {!sending && latestQuickReplies.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {latestQuickReplies.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => void sendMessage(chip)}
                    className="px-3 py-1.5 rounded-full bg-[#1C1F26] border border-[#F6F5F2]/12 hover:border-[#F04452]/55 text-xs text-[#D6D8DF] hover:text-[#F6F5F2] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}

            {mode === 'coach' && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {COACH_QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q, 'coach')}
                    className="px-2.5 py-1 rounded-lg bg-[#16181D] border border-[#F6F5F2]/8 hover:border-[#48CBB4]/50 text-[11px] text-[#A5A8B0] hover:text-[#48CBB4] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(inputText);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={
                  mode === 'discovery'
                    ? 'Tell me what you enjoy or tried...'
                    : 'Ask about gigs, your profile, or next steps...'
                }
                disabled={sending}
                className="flex-1 h-11 rounded-xl bg-[#191B20] border border-[#F6F5F2]/12 px-3.5 text-sm text-[#F6F5F2] placeholder:text-[#737781] focus:outline-none focus:border-[#F04452]"
              />
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={sending || !inputText.trim()}
                className="h-11 px-4 shrink-0"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </form>
          </div>
        </section>

        {/* Right: Editable Profile Draft + Gig Recommendations + Learning Guidance */}
        <aside
          className={`lg:col-span-5 space-y-5 ${
            mobileTab === 'chat' ? 'hidden lg:block' : 'block'
          }`}
        >
          {/* Editable Profile Draft */}
          <div className="rounded-2xl bg-[#16181D] border border-[#F6F5F2]/10 p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#F6F5F2]">
                  Editable Profile Draft
                </h2>
                <p className="text-[11px] text-[#A5A8B0] mt-0.5">
                  Review, edit, or remove anything before saving. New skills are marked{' '}
                  <span className="text-[#F5B441]">Self-reported</span>.
                </p>
              </div>
              <ShieldCheck className="h-4 w-4 text-[#48CBB4] shrink-0 mt-0.5" />
            </div>

            {/* Interests */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#A5A8B0]">Interests</div>
              <div className="flex flex-wrap gap-1.5">
                {session.draft.interests.length === 0 ? (
                  <span className="text-[11px] text-[#737781]">Nothing added yet</span>
                ) : (
                  session.draft.interests.map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#20232A] border border-[#F6F5F2]/10 text-xs text-[#EAEBF0]"
                    >
                      {item}
                      <button
                        type="button"
                        aria-label={`Remove ${item}`}
                        onClick={() =>
                          updateDraftField((d) => ({
                            ...d,
                            interests: d.interests.filter((x) => x !== item),
                          }))
                        }
                        className="text-[#737781] hover:text-[#F04452] cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>
              <div className="flex gap-1.5 pt-1">
                <input
                  type="text"
                  value={newInterest}
                  onChange={(e) => setNewInterest(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newInterest.trim()) {
                      e.preventDefault();
                      const val = newInterest.trim();
                      updateDraftField((d) => ({
                        ...d,
                        interests: d.interests.includes(val) ? d.interests : [...d.interests, val],
                      }));
                      setNewInterest('');
                    }
                  }}
                  placeholder="Add interest..."
                  className="flex-1 h-8 rounded-lg bg-[#101114] border border-[#F6F5F2]/10 px-2.5 text-xs text-[#F6F5F2] placeholder:text-[#737781] focus:outline-none focus:border-[#F04452]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = newInterest.trim();
                    if (!val) return;
                    updateDraftField((d) => ({
                      ...d,
                      interests: d.interests.includes(val) ? d.interests : [...d.interests, val],
                    }));
                    setNewInterest('');
                  }}
                  className="h-8 w-8 rounded-lg bg-[#20232A] border border-[#F6F5F2]/10 inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Skills with explicit honest evidence status */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#A5A8B0]">Skills &amp; evidence</div>
              <div className="space-y-1.5">
                {session.draft.skills.length === 0 ? (
                  <span className="text-[11px] text-[#737781]">
                    Chat with Mentor to identify skills — or add manually.
                  </span>
                ) : (
                  session.draft.skills.map((skill) => {
                    const badge = evidenceBadgeMeta(skill.evidence);
                    return (
                      <div
                        key={skill.name}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[#101114] border border-[#F6F5F2]/8 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#F6F5F2] truncate">
                            {skill.name}
                          </div>
                          <span
                            className={`inline-block mt-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${skill.name}`}
                          onClick={() =>
                            updateDraftField((d) => ({
                              ...d,
                              skills: d.skills.filter((s) => s.name !== skill.name),
                            }))
                          }
                          className="text-[#737781] hover:text-[#F04452] p-1 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
              <div className="flex gap-1.5 pt-1">
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newSkill.trim()) {
                      e.preventDefault();
                      const val = newSkill.trim();
                      updateDraftField((d) => ({
                        ...d,
                        skills: d.skills.some((s) => s.name.toLowerCase() === val.toLowerCase())
                          ? d.skills
                          : [...d.skills, { name: val, confidence: 'exploring', evidence: 'self-reported' }],
                      }));
                      setNewSkill('');
                    }
                  }}
                  placeholder="Add skill (starts self-reported)..."
                  className="flex-1 h-8 rounded-lg bg-[#101114] border border-[#F6F5F2]/10 px-2.5 text-xs text-[#F6F5F2] placeholder:text-[#737781] focus:outline-none focus:border-[#F04452]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = newSkill.trim();
                    if (!val) return;
                    updateDraftField((d) => ({
                      ...d,
                      skills: d.skills.some((s) => s.name.toLowerCase() === val.toLowerCase())
                        ? d.skills
                        : [...d.skills, { name: val, confidence: 'exploring', evidence: 'self-reported' }],
                    }));
                    setNewSkill('');
                  }}
                  className="h-8 w-8 rounded-lg bg-[#20232A] border border-[#F6F5F2]/10 inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Tools */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#A5A8B0]">Tools</div>
              <div className="flex flex-wrap gap-1.5">
                {session.draft.tools.map((tool) => (
                  <span
                    key={tool}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#48CBB4]/10 border border-[#48CBB4]/25 text-xs text-[#48CBB4]"
                  >
                    {tool}
                    <button
                      type="button"
                      aria-label={`Remove ${tool}`}
                      onClick={() =>
                        updateDraftField((d) => ({
                          ...d,
                          tools: d.tools.filter((x) => x !== tool),
                        }))
                      }
                      className="text-[#48CBB4]/70 hover:text-[#F04452] cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-1.5 pt-1">
                <input
                  type="text"
                  value={newTool}
                  onChange={(e) => setNewTool(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newTool.trim()) {
                      e.preventDefault();
                      const val = newTool.trim();
                      updateDraftField((d) => ({
                        ...d,
                        tools: d.tools.includes(val) ? d.tools : [...d.tools, val],
                      }));
                      setNewTool('');
                    }
                  }}
                  placeholder="Add tool (e.g. Canva, CapCut)..."
                  className="flex-1 h-8 rounded-lg bg-[#101114] border border-[#F6F5F2]/10 px-2.5 text-xs text-[#F6F5F2] placeholder:text-[#737781] focus:outline-none focus:border-[#F04452]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = newTool.trim();
                    if (!val) return;
                    updateDraftField((d) => ({
                      ...d,
                      tools: d.tools.includes(val) ? d.tools : [...d.tools, val],
                    }));
                    setNewTool('');
                  }}
                  className="h-8 w-8 rounded-lg bg-[#20232A] border border-[#F6F5F2]/10 inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {session.draft.availability && (
              <div className="text-xs text-[#A5A8B0] pt-1 border-t border-[#F6F5F2]/8">
                Availability:{' '}
                <span className="text-[#F6F5F2] font-medium">{session.draft.availability}</span>
                {' · '}
                Style:{' '}
                <span className="text-[#F6F5F2] font-medium">
                  {session.draft.collaborationPreference}
                </span>
              </div>
            )}

            <Button
              variant="teal"
              size="md"
              className="w-full"
              disabled={savingDraft}
              onClick={() => void handleConfirmSaveProfile()}
            >
              {savingDraft ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>Confirm &amp; save to profile</span>
            </Button>
          </div>

          {/* Learning guidance when missing skills */}
          {session.learningGuidance && (
            <div className="rounded-2xl bg-[#16181D] border border-[#F5B441]/25 p-5 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5B441]">
                <BookOpen className="h-4 w-4" />
                <span>Next skill to try: {session.learningGuidance.missingSkill}</span>
              </div>
              <p className="text-xs text-[#D6D8DF] leading-relaxed">
                <span className="font-semibold text-[#F6F5F2]">Mini exercise: </span>
                {session.learningGuidance.miniExercise}
              </p>
              <p className="text-xs text-[#A5A8B0] leading-relaxed">
                <span className="font-semibold text-[#F6F5F2]">Sample project: </span>
                {session.learningGuidance.sampleProject}
              </p>
            </div>
          )}

          {/* First gig & personalized recommendations */}
          <div className="rounded-2xl bg-[#16181D] border border-[#F6F5F2]/10 p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#F6F5F2]">
                  Your first gig starts here.
                </h2>
                <p className="text-[11px] text-[#A5A8B0] mt-0.5">
                  Beginner-friendly published gigs grounded in real listings.
                </p>
              </div>
              <Compass className="h-4 w-4 text-[#F04452] shrink-0" />
            </div>

            {recommendedGigsDetailed.length > 0 ? (
              <div className="space-y-3">
                {recommendedGigsDetailed.map(({ rec, gig }) => (
                  <div
                    key={gig.id}
                    className="rounded-xl bg-[#101114] border border-[#F6F5F2]/8 hover:border-[#F04452]/40 p-3.5 space-y-2 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/student/gigs/${gig.id}`}
                        className="text-xs font-semibold text-[#F6F5F2] hover:text-[#F04452] transition-colors"
                      >
                        {gig.title}
                      </Link>
                      <span className="font-display font-tabular text-xs font-bold text-[#48C78E] shrink-0">
                        {formatINR(gig.payment)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A5A8B0] leading-snug">{rec.matchReason}</p>
                    {rec.requirementsMet.length > 0 && (
                      <div className="flex items-start gap-1.5 text-[11px] text-[#48CBB4]">
                        <Check className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        <span>Met: {rec.requirementsMet.join(', ')}</span>
                      </div>
                    )}
                    {rec.toLearn.length > 0 && (
                      <div className="flex items-start gap-1.5 text-[11px] text-[#F5B441]">
                        <Lightbulb className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        <span>To learn: {rec.toLearn.join(', ')}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-[#737781]">
                        {rec.beginnerFriendly ? 'Beginner-friendly · ' : ''}
                        {gig.deliverables[0] || gig.category}
                      </span>
                      <Link
                        to={`/student/gigs/${gig.id}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F04452] hover:underline"
                      >
                        <span>Open</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : beginnerFallbackGigs.length > 0 ? (
              <div className="space-y-2.5">
                {beginnerFallbackGigs.map((gig) => (
                  <Link
                    key={gig.id}
                    to={`/student/gigs/${gig.id}`}
                    className="block rounded-xl bg-[#101114] border border-[#F6F5F2]/8 hover:border-[#F04452]/40 p-3 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#F6F5F2] truncate">
                        {gig.title}
                      </span>
                      <span className="font-display font-tabular text-xs font-bold text-[#48C78E] shrink-0">
                        {formatINR(gig.payment)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A5A8B0] mt-1 truncate">
                      {gig.experienceLevel} · {gig.deliverables[0] || gig.category}
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#737781]">
                No beginner gigs are published yet. Ask the Mentor for a sample project to build meanwhile.
              </p>
            )}
          </div>
        </aside>
      </div>
    </PageTransition>
  );
}
