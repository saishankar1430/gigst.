import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { AnimatedProgressBar, STUDIO_EASE } from '../../components/ui/MotionPrimitives';
import { SkillEvidenceBadge } from '../../components/ui/SkillEvidenceBadge';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Wordmark } from '../../components/ui/Wordmark';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../firebase';
import { updateStudentProfileDoc } from '../../services/firestoreService';
import {
  GIG_CATEGORY_VALUES,
  ONBOARDING_INTERESTS,
  ONBOARDING_TOOLS,
  TRIED_PROMPTS,
} from '../../data/seedData';
import type {
  GigCategoryValue,
  SkillEntry,
  TriedExperience,
  WorkMode,
} from '../../types/gigst';

const TOTAL_STEPS = 6;
const HOUR_OPTIONS = ['2–4 hrs', '5–8 hrs', '8–12 hrs', '12+ hrs'];
const YEAR_OPTIONS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate'];

const STEP_META = [
  { title: 'Basic information', subtitle: 'Tell brands who you are and where you study.' },
  { title: 'Your interests', subtitle: 'Select the kinds of short-term gigs you want to explore.' },
  { title: 'Things you have tried', subtitle: 'No resume needed—even small college or personal attempts count.' },
  { title: 'Tools you know', subtitle: 'Pick the apps or tools you feel comfortable opening today.' },
  { title: 'Your availability', subtitle: 'Help GigST match briefs that fit around lectures.' },
  { title: 'Confirm your profile', subtitle: 'Review everything honestly before saving. Nothing is invented.' },
];

export function StudentOnboarding() {
  const { user, refreshProfile } = useAuth();
  const { student, completeOnboarding, skipOnboarding } = useApp();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);

  // Step 1
  const [name, setName] = useState(student.onboardingCompleted ? student.name : '');
  const [college, setCollege] = useState(student.onboardingCompleted ? student.college : '');
  const [course, setCourse] = useState(student.onboardingCompleted ? student.course : '');
  const [year, setYear] = useState(student.onboardingCompleted ? student.year : '2nd Year');

  // Step 2
  const [interests, setInterests] = useState<string[]>(
    student.onboardingCompleted ? student.interests : [],
  );

  // Step 3
  const [tried, setTried] = useState<TriedExperience[]>(
    student.onboardingCompleted
      ? student.triedExperiences
      : TRIED_PROMPTS.map((item) => ({ id: item.id, prompt: item.prompt, answer: 'skipped' })),
  );
  const [customExampleInput, setCustomExampleInput] = useState('');
  const [customExamples, setCustomExamples] = useState<string[]>(
    student.onboardingCompleted ? student.customExamples : [],
  );

  // Step 4
  const [tools, setTools] = useState<string[]>(student.onboardingCompleted ? student.tools : []);
  const [otherTool, setOtherTool] = useState('');

  // Step 5
  const [hoursPerWeek, setHoursPerWeek] = useState(
    student.onboardingCompleted ? student.availability.hoursPerWeek : '5–8 hrs',
  );
  const [workMode, setWorkMode] = useState<WorkMode>(
    student.onboardingCompleted ? student.availability.workMode : 'Both',
  );
  const [preferredCategories, setPreferredCategories] = useState<GigCategoryValue[]>(
    student.onboardingCompleted ? student.availability.preferredCategories : [],
  );

  const toggleItem = <T extends string>(list: T[], item: T, setter: (next: T[]) => void) => {
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const setTriedAnswer = (id: string, answer: TriedExperience['answer']) => {
    setTried((prev) => prev.map((row) => (row.id === id ? { ...row, answer } : row)));
  };

  const addCustomExample = () => {
    const trimmed = customExampleInput.trim();
    if (!trimmed) return;
    setCustomExamples((prev) => [...prev, trimmed]);
    setCustomExampleInput('');
  };

  const addCustomTool = () => {
    const trimmed = otherTool.trim();
    if (!trimmed) return;
    if (!tools.includes(trimmed)) setTools((prev) => [...prev, trimmed]);
    setOtherTool('');
  };

  // Never invent skills or mark them verified during onboarding
  const buildHonestSkills = (): SkillEntry[] => {
    const preservedVerified = student.skills.filter((s) => s.evidence === 'verified');
    const preservedPortfolio = student.skills.filter((s) => s.evidence === 'portfolio-backed');
    const existingNames = new Set(
      [...preservedVerified, ...preservedPortfolio].map((s) => s.name.toLowerCase()),
    );

    const selfReported: SkillEntry[] = [];
    for (const entry of tried) {
      if (entry.answer === 'yes' || entry.answer === 'a_little') {
        const promptMeta = TRIED_PROMPTS.find((p) => p.id === entry.id);
        const label = promptMeta?.relatedSkill;
        if (label && !existingNames.has(label.toLowerCase())) {
          existingNames.add(label.toLowerCase());
          selfReported.push({
            id: `sk-onb-${entry.id}`,
            name: label,
            evidence: 'self-reported',
            source: 'Selected during onboarding (self-reported)',
          });
        }
      }
    }

    return [...preservedVerified, ...preservedPortfolio, ...selfReported];
  };

  const handleConfirm = async () => {
    const finalSkills = buildHonestSkills();
    const cleanName = name.trim() || student.name;
    const cleanCollege = college.trim() || student.college;
    const cleanCourse = course.trim() || student.course;
    completeOnboarding({
      name: cleanName,
      college: cleanCollege,
      course: cleanCourse,
      year,
      interests: interests.length > 0 ? interests : student.interests,
      triedExperiences: tried,
      customExamples,
      tools,
      availability: {
        hoursPerWeek,
        workMode,
        preferredCategories,
      },
      skills: finalSkills,
    });
    if (user) {
      try {
        await updateStudentProfileDoc(user.uid, {
          name: cleanName,
          college: cleanCollege,
          course: cleanCourse,
          year,
          interests: interests.length > 0 ? interests : [],
          tools,
          skills: finalSkills.map((s) => ({
            id: s.id,
            name: s.name,
            evidence: s.evidence,
            source: s.source || '',
          })),
          availability: { hoursPerWeek, workMode, preferredCategories },
          onboardingCompleted: true,
          onboardingSkipped: false,
        });
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: cleanName,
          onboardingCompleted: true,
          updatedAt: serverTimestamp(),
        });
        await refreshProfile();
      } catch (err) {
        console.warn('Onboarding cloud sync skipped:', err);
      }
    }
    navigate('/student/home');
  };

  const handleSkipAll = async () => {
    skipOnboarding();
    if (user) {
      try {
        await updateStudentProfileDoc(user.uid, { onboardingSkipped: true });
        await refreshProfile();
      } catch (err) {
        console.warn('Onboarding skip sync warning:', err);
      }
    }
    navigate('/student/home');
  };

  const previewSkills = buildHonestSkills();
  const progressPercent = Math.round((step / TOTAL_STEPS) * 100);
  const currentMeta = STEP_META[step - 1];

  return (
    <div className="min-h-dvh bg-[#101114] text-[#F6F5F2] flex flex-col">
      {/* Top minimal fixed bar */}
      <header className="fixed top-0 left-0 right-0 z-[100] h-16 bg-[#101114]/92 backdrop-blur-md border-b border-[#F6F5F2]/8 px-4 sm:px-8 flex items-center justify-between gap-4">
        <Wordmark size="md" />
        <div className="flex items-center gap-4">
          <span className="font-mono font-tabular text-xs text-[#A5A8B0] hidden sm:inline">
            Step {step} of {TOTAL_STEPS}
          </span>
          <button
            type="button"
            onClick={handleSkipAll}
            className="text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2] transition-colors cursor-pointer"
          >
            Skip for now
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 pt-24 sm:pt-28 pb-10 flex flex-col">
        <div className="space-y-3 mb-8">
          <div className="flex items-center justify-between text-xs text-[#A5A8B0]">
            <span>Student onboarding</span>
            <span className="font-mono font-tabular text-[#F6F5F2]">{progressPercent}%</span>
          </div>
          <AnimatedProgressBar value={progressPercent} tone="lime" heightClass="h-1.5" />
        </div>

        <AnimatePresence mode="wait">
          <motion.section
            key={step}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.24, ease: STUDIO_EASE }}
            className="flex-1 rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-6 sm:p-8 flex flex-col gap-6"
          >
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F6F5F2]">
                {currentMeta.title}
              </h1>
              <p className="text-sm text-[#A5A8B0] mt-1.5">{currentMeta.subtitle}</p>
            </div>

            {/* Step 1: Basic Info */}
            {step === 1 && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-2">
                    <span className="text-xs font-medium text-[#F6F5F2]">Full name</span>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Aarav Kulkarni"
                      className="w-full h-11 px-4 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:border-[#F04452]/60 focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-2">
                    <span className="text-xs font-medium text-[#F6F5F2]">College</span>
                    <input
                      type="text"
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                      placeholder="e.g. IIIT Hyderabad"
                      className="w-full h-11 px-4 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:border-[#F04452]/60 focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-2">
                    <span className="text-xs font-medium text-[#F6F5F2]">Course / Major</span>
                    <input
                      type="text"
                      value={course}
                      onChange={(e) => setCourse(e.target.value)}
                      placeholder="e.g. B.Tech CSE, B.Des, BBA"
                      className="w-full h-11 px-4 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:border-[#F04452]/60 focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-2">
                    <span className="text-xs font-medium text-[#F6F5F2]">Academic year</span>
                    <select
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      className="w-full h-11 px-4 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2] focus:border-[#F04452]/60 focus:outline-none"
                    >
                      {YEAR_OPTIONS.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <p className="text-xs text-[#6E727D]">
                  All fields save automatically to your browser once confirmed.
                </p>
              </div>
            )}

            {/* Step 2: Interests */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {ONBOARDING_INTERESTS.map((interest) => {
                    const selected = interests.includes(interest);
                    return (
                      <button
                        key={interest}
                        type="button"
                        onClick={() => toggleItem(interests, interest, setInterests)}
                        aria-pressed={selected}
                        className={`flex items-center justify-between gap-2 px-4 py-3 rounded-xl text-left text-xs sm:text-sm font-medium border transition-colors cursor-pointer min-h-[46px] ${
                          selected
                            ? 'bg-[#F04452]/14 text-[#F6F5F2] border-[#F04452]/50'
                            : 'bg-[#101114] text-[#A5A8B0] border-[#F6F5F2]/8 hover:text-[#F6F5F2] hover:border-[#F6F5F2]/20'
                        }`}
                      >
                        <span className="truncate">{interest}</span>
                        {selected && <Check className="h-3.5 w-3.5 text-[#F04452] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-[#6E727D]">
                  Selected {interests.length} {interests.length === 1 ? 'interest' : 'interests'}. You can skip or change these later.
                </p>
              </div>
            )}

            {/* Step 3: Conversational things tried */}
            {step === 3 && (
              <div className="space-y-5">
                <div className="divide-y divide-[#F6F5F2]/8">
                  {tried.map((item) => (
                    <div
                      key={item.id}
                      className="py-3.5 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <span className="text-sm text-[#F6F5F2]">{item.prompt}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {(
                          [
                            { value: 'yes', label: 'Yes' },
                            { value: 'a_little', label: 'A little' },
                            { value: 'no', label: 'Not yet' },
                          ] as const
                        ).map((opt) => {
                          const active = item.answer === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setTriedAnswer(item.id, opt.value)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                                active
                                  ? opt.value === 'no'
                                    ? 'bg-[#22252B] text-[#F6F5F2] border-[#F6F5F2]/20'
                                    : 'bg-[#D6FF69]/15 text-[#D6FF69] border-[#D6FF69]/40'
                                  : 'bg-[#101114] text-[#A5A8B0] border-[#F6F5F2]/8 hover:text-[#F6F5F2]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Custom examples */}
                <div className="pt-4 border-t border-[#F6F5F2]/8 space-y-3">
                  <span className="text-xs font-medium text-[#F6F5F2]">
                    Add your own example (optional)
                  </span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customExampleInput}
                      onChange={(e) => setCustomExampleInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addCustomExample();
                        }
                      }}
                      placeholder="e.g. Made notes PDFs for classmates or edited fest trailers"
                      className="flex-1 h-10 px-3.5 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-xs sm:text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:border-[#D6FF69]/50 focus:outline-none"
                    />
                    <Button type="button" variant="secondary" size="sm" onClick={addCustomExample}>
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </Button>
                  </div>

                  {customExamples.length > 0 && (
                    <div className="space-y-1.5">
                      {customExamples.map((ex, idx) => (
                        <div
                          key={`${ex}-${idx}`}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#101114] border border-[#F6F5F2]/8 text-xs text-[#D6D8DF]"
                        >
                          <span className="truncate">{ex}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setCustomExamples((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label="Remove example"
                            className="text-[#6E727D] hover:text-[#F04452] cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Step 4: Tools */}
            {step === 4 && (
              <div className="space-y-5">
                <div className="flex flex-wrap gap-2.5">
                  {ONBOARDING_TOOLS.map((tool) => {
                    const selected = tools.includes(tool);
                    return (
                      <button
                        key={tool}
                        type="button"
                        onClick={() => toggleItem(tools, tool, setTools)}
                        aria-pressed={selected}
                        className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#48CBB4]/15 text-[#48CBB4] border-[#48CBB4]/45'
                            : 'bg-[#101114] text-[#A5A8B0] border-[#F6F5F2]/8 hover:text-[#F6F5F2]'
                        }`}
                      >
                        {tool}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-4 border-t border-[#F6F5F2]/8 flex gap-2">
                  <input
                    type="text"
                    value={otherTool}
                    onChange={(e) => setOtherTool(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomTool();
                      }
                    }}
                    placeholder="Add another tool (e.g. DaVinci Resolve, Notion)"
                    className="flex-1 h-10 px-3.5 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-xs sm:text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:border-[#48CBB4]/60 focus:outline-none"
                  />
                  <Button type="button" variant="secondary" size="sm" onClick={addCustomTool}>
                    Add tool
                  </Button>
                </div>
              </div>
            )}

            {/* Step 5: Availability */}
            {step === 5 && (
              <div className="space-y-6">
                <div className="space-y-2.5">
                  <span className="text-xs font-medium text-[#F6F5F2]">
                    Hours available per week
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {HOUR_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setHoursPerWeek(opt)}
                        className={`py-3 rounded-xl font-mono font-tabular text-xs font-medium border transition-colors cursor-pointer ${
                          hoursPerWeek === opt
                            ? 'bg-[#D6FF69]/15 text-[#D6FF69] border-[#D6FF69]/40'
                            : 'bg-[#101114] text-[#A5A8B0] border-[#F6F5F2]/8 hover:text-[#F6F5F2]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <span className="text-xs font-medium text-[#F6F5F2]">
                    Preferred work type
                  </span>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(['Remote', 'Onsite', 'Both'] as WorkMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setWorkMode(mode)}
                        className={`py-3 rounded-xl text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                          workMode === mode
                            ? 'bg-[#48CBB4]/15 text-[#48CBB4] border-[#48CBB4]/45'
                            : 'bg-[#101114] text-[#A5A8B0] border-[#F6F5F2]/8 hover:text-[#F6F5F2]'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <span className="text-xs font-medium text-[#F6F5F2]">
                    Preferred gig categories
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {GIG_CATEGORY_VALUES.map((cat) => {
                      const active = preferredCategories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() =>
                            toggleItem(preferredCategories, cat, setPreferredCategories)
                          }
                          className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#22252B] text-[#F6F5F2] border-[#F6F5F2]/25'
                              : 'bg-[#101114] text-[#A5A8B0] border-[#F6F5F2]/8 hover:text-[#F6F5F2]'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Step 6: Profile Confirmation */}
            {step === 6 && (
              <div className="space-y-5">
                <div className="rounded-xl bg-[#101114] border border-[#F6F5F2]/10 p-5 space-y-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#F6F5F2]">
                      {name.trim() || student.name}
                    </h2>
                    <p className="text-xs text-[#A5A8B0] mt-0.5">
                      {college.trim() || student.college} · {course.trim() || student.course} · {year}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#F6F5F2]/8 text-xs">
                    <div>
                      <div className="text-[#6E727D] mb-1">Interests</div>
                      <div className="text-[#F6F5F2]">
                        {interests.length > 0 ? interests.join(' · ') : 'None selected yet'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#6E727D] mb-1">Tools</div>
                      <div className="text-[#F6F5F2]">
                        {tools.length > 0 ? tools.join(' · ') : 'None selected yet'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#6E727D] mb-1">Availability</div>
                      <div className="text-[#F6F5F2] font-mono font-tabular">
                        {hoursPerWeek} / week · {workMode}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#6E727D] mb-1">Preferred categories</div>
                      <div className="text-[#F6F5F2]">
                        {preferredCategories.length > 0
                          ? preferredCategories.join(' · ')
                          : 'Open to any category'}
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#F6F5F2]/8 space-y-2">
                    <div className="text-xs text-[#6E727D]">
                      Skills added from your answers (never auto-verified):
                    </div>
                    {previewSkills.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {previewSkills.map((sk) => (
                          <div
                            key={sk.id}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#191B20] border border-[#F6F5F2]/8 text-xs text-[#F6F5F2]"
                          >
                            <span>{sk.name}</span>
                            <SkillEvidenceBadge evidence={sk.evidence} compact />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#A5A8B0]">
                        No skills listed yet—totally fine! You can add them anytime on your Profile.
                      </p>
                    )}
                  </div>
                </div>

                <p className="text-xs text-[#6E727D] leading-relaxed">
                  New skills selected during onboarding are always labeled <strong className="text-[#A5A8B0]">Self-reported</strong>.
                  Attaching portfolio samples upgrades them to Portfolio-backed, and completing gigs unlocks Verified status.
                </p>
              </div>
            )}

            {/* Footer actions */}
            <div className="mt-auto pt-6 border-t border-[#F6F5F2]/8 flex items-center justify-between gap-3">
              <div>
                {step > 1 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="md"
                    onClick={() => setStep((s) => Math.max(1, s - 1))}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </Button>
                ) : (
                  <span className="text-xs text-[#6E727D]">Takes ~60 seconds</span>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                {step < TOTAL_STEPS && step > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setStep((s) => Math.min(TOTAL_STEPS, s + 1))}
                  >
                    Skip step
                  </Button>
                )}

                {step < TOTAL_STEPS ? (
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    onClick={() => setStep((s) => Math.min(TOTAL_STEPS, s + 1))}
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button type="button" variant="lime" size="md" onClick={handleConfirm}>
                    <Check className="h-4 w-4" />
                    <span>Confirm &amp; save profile</span>
                  </Button>
                )}
              </div>
            </div>
          </motion.section>
        </AnimatePresence>
      </main>
    </div>
  );
}
