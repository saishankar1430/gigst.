import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  FilePlus2,
  Plus,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { MediaUpload } from '../../components/ui/MediaUpload';
import { PageTransition, STUDIO_EASE } from '../../components/ui/MotionPrimitives';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { makeSafeId, saveGigToFirestore } from '../../services/firestoreService';
import type { UploadResult } from '../../services/storageService';
import { GIG_CATEGORY_VALUES } from '../../data/seedData';
import type {
  ExperienceRequirement,
  GigCategoryValue,
  GigWorkMode,
  ScreeningQuestion,
} from '../../types/gigst';

const STEPS = [
  { id: 1, label: 'Basics' },
  { id: 2, label: 'Scope & pay' },
  { id: 3, label: 'Optional details' },
  { id: 4, label: 'Review & publish' },
] as const;

const EXPERIENCE_OPTIONS: ExperienceRequirement[] = [
  'No experience needed',
  'Beginner friendly',
  'Some experience',
];

const REVIEW_TIME_OPTIONS = ['12 hrs', '24 hrs', '48 hrs', '3 days'];

type FieldErrors = Partial<
  Record<'title' | 'summary' | 'deliverables' | 'payment' | 'deadlineDate' | 'location', string>
>;

function defaultDeadlineISO(): string {
  const d = new Date();
  d.setDate(d.getDate() + 5);
  return d.toISOString().slice(0, 10);
}

export function ProviderCreateGig() {
  const [searchParams] = useSearchParams();
  const draftId = searchParams.get('draft');
  const navigate = useNavigate();
  const { user, providerProfile } = useAuth();
  const { gigs, saveOrPublishGig, pushToast } = useApp();

  const [step, setStep] = useState<number>(1);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [draftGigId] = useState<string>(() => draftId || makeSafeId('gig'));
  const [coverMedia, setCoverMedia] = useState<UploadResult | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Step 1: Basics
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GigCategoryValue>('Video editing');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');

  // Step 2: Scope & pay
  const [deliverables, setDeliverables] = useState<string[]>(['']);
  const [deliverablesCount, setDeliverablesCount] = useState<number>(1);
  const [submissionFormat, setSubmissionFormat] = useState('Google Drive / Figma / MP4 link');
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [payment, setPayment] = useState<number>(600);
  const [deadlineDate, setDeadlineDate] = useState<string>(defaultDeadlineISO);
  const [workMode, setWorkMode] = useState<GigWorkMode>('Remote');
  const [location, setLocation] = useState('');
  const [beginnerFriendly, setBeginnerFriendly] = useState(true);

  // Step 3: Optional details (sensible defaults)
  const [skillInput, setSkillInput] = useState('');
  const [requiredSkills, setRequiredSkills] = useState<string[]>([]);
  const [experienceLevel, setExperienceLevel] =
    useState<ExperienceRequirement>('Beginner friendly');
  const [studentsRequired, setStudentsRequired] = useState<number>(1);
  const [hiringType, setHiringType] = useState<'Individual' | 'Team'>('Individual');
  const [portfolioRequired, setPortfolioRequired] = useState(false);
  const [selectionMethod, setSelectionMethod] = useState('Sample & suitability review');
  const [screeningQuestions, setScreeningQuestions] = useState<ScreeningQuestion[]>([
    {
      id: `q-${Date.now()}`,
      prompt: 'Which tool will you use for this gig?',
      required: true,
      placeholder: 'e.g. CapCut, Canva, Figma',
    },
  ]);
  const [allowedRevisions, setAllowedRevisions] = useState<number>(2);
  const [expectedReviewTime, setExpectedReviewTime] = useState<string>('24 hrs');
  const [revisionConditions, setRevisionConditions] = useState(
    'Covers minor copy, timing, or alignment tweaks within the original brief.',
  );

  // Hydrate when editing a saved draft
  useEffect(() => {
    if (!draftId) return;
    const existing = gigs.find((g) => g.id === draftId);
    if (!existing) return;
    setEditingId(existing.id);
    setTitle(existing.title);
    setCategory(existing.category);
    setSummary(existing.summary);
    setDescription(existing.description);
    setDeliverables(existing.deliverables.length ? existing.deliverables : ['']);
    setDeliverablesCount(existing.deliverablesCount || 1);
    setSubmissionFormat(existing.submissionFormat || 'Google Drive link');
    setAdditionalInstructions(existing.additionalInstructions || '');
    setRequiredSkills(existing.requiredSkills);
    setExperienceLevel(existing.experienceLevel);
    setBeginnerFriendly(existing.beginnerFriendly);
    setStudentsRequired(existing.studentsRequired || 1);
    setHiringType(existing.hiringType || 'Individual');
    setPayment(existing.payment || 500);
    setDeadlineDate(existing.deadlineDate || defaultDeadlineISO());
    setWorkMode(existing.workMode || 'Remote');
    setLocation(existing.location === 'Remote' ? '' : existing.location);
    setPortfolioRequired(existing.portfolioRequired);
    setSelectionMethod(existing.selectionMethod || 'Sample & suitability review');
    setScreeningQuestions(existing.screeningQuestions);
    setAllowedRevisions(existing.allowedRevisions ?? 2);
    setExpectedReviewTime(existing.expectedReviewTime || '24 hrs');
    setRevisionConditions(existing.revisionConditions || '');
  }, [draftId, gigs]);

  const cleanDeliverables = deliverables.map((d) => d.trim()).filter(Boolean);
  const cleanSkills = requiredSkills.map((s) => s.trim()).filter(Boolean);

  const clearFieldError = (key: keyof FieldErrors) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const addSkill = () => {
    const val = skillInput.trim();
    if (!val) return;
    if (!cleanSkills.some((s) => s.toLowerCase() === val.toLowerCase())) {
      setRequiredSkills([...cleanSkills, val]);
    }
    setSkillInput('');
  };

  const addQuestion = () => {
    setScreeningQuestions((prev) => [
      ...prev,
      {
        id: `q-${Date.now()}-${prev.length}`,
        prompt: '',
        required: false,
        placeholder: 'Write your answer...',
      },
    ]);
  };

  const validateStep = (targetStep: number): boolean => {
    const nextErrors: FieldErrors = {};

    if (targetStep === 1) {
      if (!title.trim()) nextErrors.title = 'Enter a short, clear gig title.';
      if (!summary.trim()) nextErrors.summary = 'Add a one-line summary for students.';
    }

    if (targetStep === 2) {
      if (cleanDeliverables.length === 0) {
        nextErrors.deliverables = 'Add at least one deliverable.';
      }
      if (!payment || payment < 100) {
        nextErrors.payment = 'Minimum payout is ₹100.';
      }
      if (!deadlineDate) {
        nextErrors.deadlineDate = 'Choose a submission deadline.';
      }
      if (workMode !== 'Remote' && !location.trim()) {
        nextErrors.location = 'Add a location for onsite or hybrid work.';
      }
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setStep((prev) => Math.min(4, prev + 1));
  };

  const handlePersist = (status: 'draft' | 'published') => {
    const nextErrors: FieldErrors = {};
    if (!title.trim()) {
      nextErrors.title = 'A gig title is required even for drafts.';
      setFieldErrors(nextErrors);
      setStep(1);
      return;
    }

    if (status === 'published') {
      if (!summary.trim()) nextErrors.summary = 'Add a short summary before publishing.';
      if (nextErrors.summary) {
        setFieldErrors(nextErrors);
        setStep(1);
        return;
      }
      if (cleanDeliverables.length === 0) {
        nextErrors.deliverables = 'List at least one deliverable before publishing.';
      }
      if (!payment || payment < 100) {
        nextErrors.payment = 'Set a payout of at least ₹100.';
      }
      if (!deadlineDate) {
        nextErrors.deadlineDate = 'Pick a deadline date.';
      }
      if (workMode !== 'Remote' && !location.trim()) {
        nextErrors.location = 'Add a location for onsite or hybrid work.';
      }
      if (Object.keys(nextErrors).length > 0) {
        setFieldErrors(nextErrors);
        setStep(2);
        return;
      }
    }

    setFieldErrors({});
    const targetId = editingId || draftGigId;
    saveOrPublishGig({
      id: targetId,
      title,
      category,
      summary: summary.trim() || 'Draft gig brief',
      description: description.trim() || summary.trim() || 'Draft gig brief',
      deliverables: cleanDeliverables.length ? cleanDeliverables : ['TBD deliverable'],
      deliverablesCount: Math.max(1, deliverablesCount, cleanDeliverables.length),
      submissionFormat,
      additionalInstructions,
      requiredSkills: cleanSkills.length ? cleanSkills : [category],
      experienceLevel,
      beginnerFriendly,
      studentsRequired: Math.max(1, studentsRequired),
      hiringType,
      payment: Math.max(100, Number(payment) || 500),
      deadlineDate: deadlineDate || defaultDeadlineISO(),
      workMode,
      location,
      screeningQuestions: screeningQuestions.filter((q) => q.prompt.trim()),
      portfolioRequired,
      selectionMethod,
      allowedRevisions: Math.max(0, allowedRevisions),
      expectedReviewTime,
      revisionConditions,
      status,
    });

    if (user) {
      void saveGigToFirestore(
        {
          id: targetId,
          providerId: user.uid,
          providerBrandName: providerProfile?.brandName || user.displayName || 'Gig Provider',
          providerVerificationStatus: providerProfile?.verificationStatus || 'Unverified',
          title: title.trim(),
          category,
          status,
          payment: Math.max(100, Number(payment) || 500),
          deadlineDate: deadlineDate || defaultDeadlineISO(),
          workMode,
          location: location || 'Remote',
          experienceLevel,
          beginnerFriendly,
          hiringType,
          studentsRequired: Math.max(1, studentsRequired),
          summary: summary.trim() || 'Draft gig brief',
          description: description.trim() || summary.trim() || 'Draft gig brief',
          deliverables: cleanDeliverables.length ? cleanDeliverables : ['TBD deliverable'],
          requiredSkills: cleanSkills.length ? cleanSkills : [category],
          submissionFormat,
          portfolioRequired,
          allowedRevisions: Math.max(0, allowedRevisions),
          expectedReviewTime,
          revisionConditions,
          mediaUrl: coverMedia?.url || '',
          mediaStoragePath: coverMedia?.path || '',
          isQuick: Number(payment) <= 500,
          squadAllowed: true,
        },
        !editingId,
      ).catch((err) => {
        console.warn('Firestore gig sync skipped:', err);
      });
    }

    navigate(status === 'published' ? '/provider/gigs?tab=published' : '/provider/gigs?tab=drafts');
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F6F5F2]">
            {editingId ? 'Edit draft gig' : 'Create a gig'}
          </h1>
          <p className="text-sm text-[#A5A8B0] mt-1">
            Four quick steps. Sensible defaults are pre-filled so you can publish fast.
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => {
            if (!title.trim()) {
              pushToast('Add a title first', 'Drafts need at least a short title.', 'brand');
              setFieldErrors({ title: 'Enter a gig title to save a draft.' });
              setStep(1);
              return;
            }
            handlePersist('draft');
          }}
        >
          <FilePlus2 className="h-4 w-4" />
          <span>Save draft</span>
        </Button>
      </div>

      {/* Simple 4-step progress bar */}
      <nav aria-label="Create gig steps" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {STEPS.map((s) => {
          const active = s.id === step;
          const done = s.id < step;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#48CBB4]/12 border-[#48CBB4]/50 text-[#F6F5F2]'
                  : done
                    ? 'bg-[#191B20] border-[#48C78E]/25 text-[#48C78E]'
                    : 'bg-[#16181D] border-[#F6F5F2]/8 text-[#A5A8B0] hover:text-[#F6F5F2]'
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full text-[11px] font-display font-bold inline-flex items-center justify-center shrink-0 ${
                  active
                    ? 'bg-[#48CBB4] text-[#0D0E12]'
                    : done
                      ? 'bg-[#48C78E]/20 text-[#48C78E]'
                      : 'bg-[#22252B] text-[#A5A8B0]'
                }`}
              >
                {done ? <Check className="h-3 w-3" /> : s.id}
              </span>
              <span className="truncate">{s.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-6 sm:p-8">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: STUDIO_EASE }}
          className="space-y-6"
        >
          {/* Step 1: Basics */}
          {step === 1 && (
            <>
              <div>
                <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
                  Basics
                </h2>
                <p className="text-xs text-[#A5A8B0] mt-1">
                  Tell students what you need in a single clear sentence.
                </p>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div className="md:col-span-2 space-y-1.5">
                  <label htmlFor="gig-title" className="block text-sm font-medium text-[#F6F5F2]">
                    Gig title
                  </label>
                  <input
                    id="gig-title"
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      clearFieldError('title');
                    }}
                    placeholder="e.g. Edit 2 Instagram Reels for Weekend Launch"
                    className={`w-full h-11 rounded-xl bg-[#101114] border px-4 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:outline-none ${
                      fieldErrors.title
                        ? 'border-[#F04452]'
                        : 'border-[#F6F5F2]/10 focus:border-[#48CBB4]/60'
                    }`}
                  />
                  {fieldErrors.title && (
                    <p className="text-xs text-[#F48A93]">{fieldErrors.title}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="gig-category" className="block text-sm font-medium text-[#F6F5F2]">
                    Category
                  </label>
                  <select
                    id="gig-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as GigCategoryValue)}
                    className="w-full h-11 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3.5 text-sm text-[#F6F5F2] focus:outline-none focus:border-[#48CBB4]/60"
                  >
                    {GIG_CATEGORY_VALUES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="gig-summary" className="block text-sm font-medium text-[#F6F5F2]">
                  Short summary
                </label>
                <input
                  id="gig-summary"
                  type="text"
                  value={summary}
                  onChange={(e) => {
                    setSummary(e.target.value);
                    clearFieldError('summary');
                  }}
                  placeholder="One-line pitch shown on gig cards"
                  className={`w-full h-11 rounded-xl bg-[#101114] border px-4 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:outline-none ${
                    fieldErrors.summary
                      ? 'border-[#F04452]'
                      : 'border-[#F6F5F2]/10 focus:border-[#48CBB4]/60'
                  }`}
                />
                {fieldErrors.summary && (
                  <p className="text-xs text-[#F48A93]">{fieldErrors.summary}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="gig-desc" className="block text-sm font-medium text-[#F6F5F2]">
                  Full brief{' '}
                  <span className="text-xs font-normal text-[#737781]">(optional)</span>
                </label>
                <textarea
                  id="gig-desc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brand tone, reference links, or assets you will share..."
                  className="w-full rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-4 py-3 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:outline-none focus:border-[#48CBB4]/60 resize-none"
                />
              </div>

              {user && (
                <div className="pt-2 border-t border-[#F6F5F2]/8">
                  <MediaUpload
                    label="Gig cover image (optional)"
                    helper="JPG / PNG / WebP (max 5 MB)"
                    kind="image"
                    storageFolder={`gigCovers/${user.uid}/${draftGigId}`}
                    currentUrl={coverMedia?.url}
                    currentPath={coverMedia?.path}
                    onUploaded={(res) => setCoverMedia(res)}
                    onRemoved={() => setCoverMedia(null)}
                  />
                </div>
              )}
            </>
          )}

          {/* Step 2: Scope & pay */}
          {step === 2 && (
            <>
              <div>
                <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
                  Scope &amp; pay
                </h2>
                <p className="text-xs text-[#A5A8B0] mt-1">
                  Clear deliverables and a fixed simulated payout keep expectations fair.
                </p>
              </div>

              <div className="space-y-2.5">
                <label className="block text-sm font-medium text-[#F6F5F2]">
                  What should the student deliver?
                </label>
                {deliverables.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={item}
                      onChange={(e) => {
                        setDeliverables((prev) =>
                          prev.map((d, i) => (i === idx ? e.target.value : d)),
                        );
                        clearFieldError('deliverables');
                      }}
                      placeholder={`Deliverable ${idx + 1} (e.g. 2 vertical MP4 reels with captions)`}
                      className={`flex-1 h-11 rounded-xl bg-[#101114] border px-4 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:outline-none ${
                        fieldErrors.deliverables
                          ? 'border-[#F04452]'
                          : 'border-[#F6F5F2]/10 focus:border-[#48CBB4]/60'
                      }`}
                    />
                    {deliverables.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDeliverables((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove deliverable"
                        className="h-11 w-11 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F04452] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
                {fieldErrors.deliverables && (
                  <p className="text-xs text-[#F48A93]">{fieldErrors.deliverables}</p>
                )}
                <button
                  type="button"
                  onClick={() => setDeliverables((prev) => [...prev, ''])}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#48CBB4] hover:underline cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add deliverable</span>
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[#F6F5F2]/8">
                <div className="space-y-1.5">
                  <label htmlFor="gig-budget" className="block text-sm font-medium text-[#F6F5F2]">
                    Fixed payout (₹)
                  </label>
                  <input
                    id="gig-budget"
                    type="number"
                    min={100}
                    step={50}
                    value={payment}
                    onChange={(e) => {
                      setPayment(Number(e.target.value));
                      clearFieldError('payment');
                    }}
                    className={`w-full h-11 rounded-xl bg-[#101114] border px-4 text-sm font-display font-tabular font-semibold text-[#48C78E] focus:outline-none ${
                      fieldErrors.payment ? 'border-[#F04452]' : 'border-[#F6F5F2]/10'
                    }`}
                  />
                  {fieldErrors.payment ? (
                    <p className="text-xs text-[#F48A93]">{fieldErrors.payment}</p>
                  ) : (
                    <p className="text-[11px] text-[#737781]">Simulated payout only — no real charge.</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="gig-deadline" className="block text-sm font-medium text-[#F6F5F2]">
                    Submission deadline
                  </label>
                  <input
                    id="gig-deadline"
                    type="date"
                    value={deadlineDate}
                    onChange={(e) => {
                      setDeadlineDate(e.target.value);
                      clearFieldError('deadlineDate');
                    }}
                    className={`w-full h-11 rounded-xl bg-[#101114] border px-4 text-sm font-mono text-[#F6F5F2] focus:outline-none ${
                      fieldErrors.deadlineDate ? 'border-[#F04452]' : 'border-[#F6F5F2]/10'
                    }`}
                  />
                  {fieldErrors.deadlineDate && (
                    <p className="text-xs text-[#F48A93]">{fieldErrors.deadlineDate}</p>
                  )}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 items-start">
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-[#F6F5F2]">Work mode</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Remote', 'Onsite', 'Hybrid'] as GigWorkMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          setWorkMode(mode);
                          if (mode === 'Remote') clearFieldError('location');
                        }}
                        className={`h-11 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                          workMode === mode
                            ? 'bg-[#48CBB4]/12 border-[#48CBB4]/50 text-[#F6F5F2]'
                            : 'bg-[#101114] border-[#F6F5F2]/10 text-[#A5A8B0]'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-3 p-3.5 rounded-xl bg-[#101114] border border-[#F6F5F2]/8 cursor-pointer sm:mt-6">
                  <input
                    type="checkbox"
                    checked={beginnerFriendly}
                    onChange={(e) => setBeginnerFriendly(e.target.checked)}
                    className="h-4 w-4 accent-[#48C78E]"
                  />
                  <div>
                    <div className="text-sm font-medium text-[#F6F5F2]">Beginner friendly</div>
                    <div className="text-[11px] text-[#737781]">
                      Open to students with no prior paid gigs
                    </div>
                  </div>
                </label>
              </div>

              {workMode !== 'Remote' && (
                <div className="space-y-1.5">
                  <label htmlFor="gig-location" className="block text-sm font-medium text-[#F6F5F2]">
                    Location
                  </label>
                  <input
                    id="gig-location"
                    type="text"
                    value={location}
                    onChange={(e) => {
                      setLocation(e.target.value);
                      clearFieldError('location');
                    }}
                    placeholder="e.g. Indiranagar, Bengaluru or Campus Auditorium"
                    className={`w-full h-11 rounded-xl bg-[#101114] border px-4 text-sm text-[#F6F5F2] focus:outline-none ${
                      fieldErrors.location ? 'border-[#F04452]' : 'border-[#F6F5F2]/10'
                    }`}
                  />
                  {fieldErrors.location && (
                    <p className="text-xs text-[#F48A93]">{fieldErrors.location}</p>
                  )}
                </div>
              )}
            </>
          )}

          {/* Step 3: Optional details */}
          {step === 3 && (
            <>
              <div>
                <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
                  Optional details
                </h2>
                <p className="text-xs text-[#A5A8B0] mt-1">
                  Defaults are already set for a smooth student gig. Adjust only what you need.
                </p>
              </div>

              {/* Skills & Team */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-[#F6F5F2]">
                    Skills <span className="text-xs font-normal text-[#737781]">(optional)</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addSkill();
                        }
                      }}
                      placeholder="e.g. CapCut, Canva"
                      className="flex-1 h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3.5 text-sm text-[#F6F5F2] placeholder:text-[#6E727D]"
                    />
                    <Button type="button" variant="secondary" size="sm" onClick={addSkill}>
                      Add
                    </Button>
                  </div>
                  {cleanSkills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {cleanSkills.map((sk) => (
                        <span
                          key={sk}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#22252B] border border-[#F6F5F2]/10 px-2.5 py-0.5 text-xs text-[#F6F5F2]"
                        >
                          {sk}
                          <button
                            type="button"
                            onClick={() =>
                              setRequiredSkills(cleanSkills.filter((item) => item !== sk))
                            }
                            className="text-[#737781] hover:text-[#F04452] cursor-pointer"
                            aria-label={`Remove ${sk}`}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label htmlFor="exp-level" className="block text-sm font-medium text-[#F6F5F2]">
                    Experience level
                  </label>
                  <select
                    id="exp-level"
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value as ExperienceRequirement)}
                    className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3.5 text-sm text-[#F6F5F2]"
                  >
                    {EXPERIENCE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4 items-end">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#A5A8B0]">Hiring type</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Individual', 'Team'] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          setHiringType(type);
                          if (type === 'Individual') setStudentsRequired(1);
                          if (type === 'Team' && studentsRequired < 2) setStudentsRequired(2);
                        }}
                        className={`h-10 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                          hiringType === type
                            ? 'bg-[#48CBB4]/12 border-[#48CBB4]/50 text-[#F6F5F2]'
                            : 'bg-[#101114] border-[#F6F5F2]/10 text-[#A5A8B0]'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="students-req" className="block text-xs font-medium text-[#A5A8B0]">
                    Students needed
                  </label>
                  <input
                    id="students-req"
                    type="number"
                    min={1}
                    max={20}
                    value={studentsRequired}
                    onChange={(e) => setStudentsRequired(Math.max(1, Number(e.target.value)))}
                    className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3.5 text-sm font-mono text-[#F6F5F2]"
                  />
                </div>

                <label className="flex items-center gap-2.5 h-10 px-3.5 rounded-xl bg-[#101114] border border-[#F6F5F2]/8 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={portfolioRequired}
                    onChange={(e) => setPortfolioRequired(e.target.checked)}
                    className="h-4 w-4 accent-[#48CBB4]"
                  />
                  <span className="text-xs font-medium text-[#F6F5F2]">Require portfolio</span>
                </label>
              </div>

              {/* Revisions & Format */}
              <div className="grid sm:grid-cols-3 gap-4 pt-4 border-t border-[#F6F5F2]/8">
                <div className="space-y-1.5">
                  <label htmlFor="rev-limit" className="block text-xs font-medium text-[#A5A8B0]">
                    Included revisions
                  </label>
                  <input
                    id="rev-limit"
                    type="number"
                    min={0}
                    max={5}
                    value={allowedRevisions}
                    onChange={(e) =>
                      setAllowedRevisions(Math.max(0, Math.min(5, Number(e.target.value))))
                    }
                    className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3.5 text-sm font-mono text-[#F6F5F2]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="rev-time" className="block text-xs font-medium text-[#A5A8B0]">
                    Review turnaround
                  </label>
                  <select
                    id="rev-time"
                    value={expectedReviewTime}
                    onChange={(e) => setExpectedReviewTime(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3 text-sm text-[#F6F5F2]"
                  >
                    {REVIEW_TIME_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        Within {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="sub-format" className="block text-xs font-medium text-[#A5A8B0]">
                    Submission format
                  </label>
                  <input
                    id="sub-format"
                    type="text"
                    value={submissionFormat}
                    onChange={(e) => setSubmissionFormat(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3.5 text-sm text-[#F6F5F2]"
                  />
                </div>
              </div>

              {/* Screening questions */}
              <div className="space-y-2.5 pt-4 border-t border-[#F6F5F2]/8">
                <label className="block text-sm font-medium text-[#F6F5F2]">
                  Screening questions{' '}
                  <span className="text-xs font-normal text-[#737781]">(optional)</span>
                </label>
                {screeningQuestions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="rounded-xl bg-[#101114] border border-[#F6F5F2]/8 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center gap-3"
                  >
                    <input
                      type="text"
                      value={q.prompt}
                      onChange={(e) =>
                        setScreeningQuestions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, prompt: e.target.value } : item,
                          ),
                        )
                      }
                      placeholder={`Question ${idx + 1}`}
                      className="flex-1 bg-transparent text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:outline-none"
                    />
                    <div className="flex items-center gap-3 shrink-0">
                      <label className="inline-flex items-center gap-1.5 text-xs text-[#A5A8B0] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={q.required}
                          onChange={(e) =>
                            setScreeningQuestions((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, required: e.target.checked } : item,
                              ),
                            )
                          }
                          className="accent-[#48CBB4]"
                        />
                        Required
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setScreeningQuestions((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove question"
                        className="text-[#737781] hover:text-[#F04452] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addQuestion}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#48CBB4] hover:underline cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add question</span>
                </button>
              </div>
            </>
          )}

          {/* Step 4: Review & publish */}
          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
                  Review &amp; publish
                </h2>
                <p className="text-xs text-[#A5A8B0] mt-1">
                  Here is how your gig will appear to students once published.
                </p>
              </div>

              <div className="rounded-2xl bg-[#101114] border border-[#F6F5F2]/10 p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="font-display font-tabular text-3xl font-bold text-[#48C78E] leading-none">
                      ₹{Number(payment || 0).toLocaleString('en-IN')}
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#F6F5F2] pt-1">
                      {title || 'Untitled gig'}
                    </h3>
                    <p className="text-xs text-[#A5A8B0]">
                      {category} · {workMode === 'Remote' ? 'Remote' : location || workMode} · Due{' '}
                      {deadlineDate}
                    </p>
                    <p className="text-sm text-[#C9CBD1] pt-1">
                      {summary || 'No summary added yet.'}
                    </p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-5 pt-4 border-t border-[#F6F5F2]/8 text-xs">
                  <div>
                    <div className="font-semibold text-[#F6F5F2] mb-2">Deliverables</div>
                    <ul className="space-y-1 text-[#A5A8B0]">
                      {(cleanDeliverables.length ? cleanDeliverables : ['No deliverables listed']).map(
                        (d, i) => (
                          <li key={i}>• {d}</li>
                        ),
                      )}
                    </ul>
                  </div>

                  <div className="space-y-2 text-[#A5A8B0]">
                    <div className="font-semibold text-[#F6F5F2]">Hiring terms</div>
                    <div className="flex items-center gap-2">
                      <Users className="h-3.5 w-3.5 text-[#737781]" />
                      <span>
                        {studentsRequired} {studentsRequired === 1 ? 'student' : 'students'} ({hiringType})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-[#737781]" />
                      <span>
                        {allowedRevisions} {allowedRevisions === 1 ? 'revision' : 'revisions'} · Review within {expectedReviewTime}
                      </span>
                    </div>
                    <div>
                      Portfolio {portfolioRequired ? 'required' : 'optional'} ·{' '}
                      {screeningQuestions.filter((q) => q.prompt.trim()).length} screening{' '}
                      {screeningQuestions.filter((q) => q.prompt.trim()).length === 1
                        ? 'question'
                        : 'questions'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </motion.div>

        {/* Navigation footer */}
        <div className="mt-8 pt-5 border-t border-[#F6F5F2]/8 flex flex-wrap items-center justify-between gap-3">
          <div>
            {step > 1 ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setStep((prev) => Math.max(1, prev - 1))}
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </Button>
            ) : (
              <span className="text-xs text-[#737781]">Step 1 of 4</span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {step < 4 ? (
              <Button type="button" variant="primary" size="sm" onClick={handleNext}>
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => handlePersist('published')}
              >
                <Send className="h-4 w-4" />
                <span>Publish gig</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
