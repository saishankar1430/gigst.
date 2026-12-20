import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import type { Gig } from '../../types/gigst';
import { isValidHttpUrl } from '../../utils/validation';
import { Button } from '../ui/Button';
import { AnimatedProgressBar, STUDIO_EASE } from '../ui/MotionPrimitives';
import { SkillEvidenceBadge } from '../ui/SkillEvidenceBadge';

interface ApplyGigModalProps {
  gig: Gig;
  open: boolean;
  onClose: () => void;
}

export function ApplyGigModal({ gig, open, onClose }: ApplyGigModalProps) {
  const { student, submitApplication, getApplicationByGigId } = useApp();
  const navigate = useNavigate();

  const hasQuestions = gig.screeningQuestions.length > 0;
  const totalSteps = hasQuestions ? 3 : 2;

  const [step, setStep] = useState(1);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  const [intro, setIntro] = useState(student.bio || '');
  const [selectedSkills, setSelectedSkills] = useState<string[]>(() =>
    student.skills
      .filter((s) =>
        gig.requiredSkills.some((r) =>
          s.name.toLowerCase().includes(r.toLowerCase()) ||
          r.toLowerCase().includes(s.name.toLowerCase()),
        ),
      )
      .map((s) => s.name),
  );
  const [suitability, setSuitability] = useState('');
  const [portfolioLink, setPortfolioLink] = useState(student.portfolioLinks[0]?.url || '');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (open) {
      setStep(1);
      setSubmittedSuccess(false);
      setErrorMsg('');
    }
  }, [open, gig.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const existingApp = getApplicationByGigId(gig.id);

  const toggleSkill = (name: string) => {
    setSelectedSkills((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name],
    );
  };

  const handleNext = () => {
    setErrorMsg('');
    if (step === 1) {
      if (intro.trim().length < 10) {
        setErrorMsg('Please write a short introduction (at least 10 characters).');
        return;
      }
      if (suitability.trim().length < 10) {
        setErrorMsg('Add a quick note on why you are a good fit for this brief.');
        return;
      }
      if (gig.portfolioRequired && !portfolioLink.trim()) {
        setErrorMsg('This gig requires a valid portfolio or sample link.');
        return;
      }
      if (portfolioLink.trim() && !isValidHttpUrl(portfolioLink)) {
        setErrorMsg('Enter a valid portfolio URL starting with https:// or http://.');
        return;
      }
    }
    if (hasQuestions && step === 2) {
      for (const q of gig.screeningQuestions) {
        if (q.required && !(answers[q.id] || '').trim()) {
          setErrorMsg(`Please answer: "${q.prompt}"`);
          return;
        }
      }
    }
    setStep((s) => Math.min(totalSteps, s + 1));
  };

  const handleSubmit = () => {
    setErrorMsg('');
    if (existingApp) {
      setErrorMsg('You have already applied to this gig.');
      return;
    }
    const created = submitApplication({
      gig,
      intro,
      selectedSkills,
      suitability,
      portfolioLink,
      answers,
    });
    if (created) {
      setSubmittedSuccess(true);
    } else {
      setErrorMsg('Could not submit application. Check gig status and required fields.');
    }
  };

  const isReviewStep = step === totalSteps;
  const progress = submittedSuccess ? 100 : Math.round((step / totalSteps) * 100);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="apply-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.25, ease: STUDIO_EASE }}
            className="relative z-10 w-full sm:max-w-2xl max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#191B20] border border-[#F6F5F2]/12 shadow-2xl p-6 sm:p-7"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close application modal"
              className="absolute top-4 right-4 h-9 w-9 rounded-full bg-[#101114] border border-[#F6F5F2]/12 text-[#A5A8B0] hover:text-[#F6F5F2] inline-flex items-center justify-center cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            {submittedSuccess ? (
              <div className="py-8 text-center space-y-4">
                <div className="h-14 w-14 rounded-full bg-[#48CBB4]/15 border border-[#48CBB4]/35 text-[#48CBB4] mx-auto flex items-center justify-center">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <h2 className="font-display text-2xl font-bold text-[#F6F5F2]">
                  Application sent
                </h2>
                <p className="text-sm text-[#A5A8B0] max-w-md mx-auto leading-relaxed">
                  Your application for <strong className="text-[#F6F5F2]">{gig.title}</strong> ({gig.budgetLabel})
                  is saved in My Work with status <span className="text-[#48CBB4] font-medium">Applied</span>.
                  The applicant count has updated immediately.
                </p>
                <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
                  <Button variant="secondary" size="md" onClick={onClose}>
                    Back to brief
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => {
                      onClose();
                      navigate('/student/work');
                    }}
                  >
                    <span>Open My Work</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="pr-10">
                  <div className="text-xs text-[#A5A8B0] mb-1">
                    Apply to {gig.provider.brandName} · <span className="font-mono font-tabular text-[#D6FF69]">{gig.budgetLabel}</span>
                  </div>
                  <h2
                    id="apply-modal-title"
                    className="font-display text-xl sm:text-2xl font-bold text-[#F6F5F2]"
                  >
                    {gig.title}
                  </h2>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#A5A8B0]">
                    <span>
                      {isReviewStep
                        ? 'Review before submitting'
                        : step === 1
                          ? 'Your introduction & fit'
                          : 'Provider questions'}
                    </span>
                    <span className="font-mono font-tabular">
                      Step {step} / {totalSteps}
                    </span>
                  </div>
                  <AnimatedProgressBar value={progress} tone="teal" heightClass="h-1" />
                </div>

                {/* Step 1: Intro + Skills + Fit + Portfolio */}
                {step === 1 && (
                  <div className="space-y-5">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-[#F6F5F2]">Short introduction</span>
                      <textarea
                        rows={3}
                        value={intro}
                        onChange={(e) => setIntro(e.target.value)}
                        placeholder="Hi, I am a 2nd-year student who edits reels and designs clean posters..."
                        className="w-full p-3.5 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:border-[#48CBB4]/60 focus:outline-none resize-none"
                      />
                    </label>

                    <div className="space-y-2">
                      <span className="text-xs font-medium text-[#F6F5F2]">
                        Relevant skills from your profile
                      </span>
                      {student.skills.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {student.skills.map((skill) => {
                            const active = selectedSkills.includes(skill.name);
                            return (
                              <button
                                key={skill.id}
                                type="button"
                                onClick={() => toggleSkill(skill.name)}
                                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs border transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[#22252B] text-[#F6F5F2] border-[#48CBB4]/50'
                                    : 'bg-[#101114] text-[#A5A8B0] border-[#F6F5F2]/8 hover:text-[#F6F5F2]'
                                }`}
                              >
                                <span>{skill.name}</span>
                                <SkillEvidenceBadge evidence={skill.evidence} compact />
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-[#6E727D]">
                          No skills added yet—you can still explain your suitability below.
                        </p>
                      )}
                    </div>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-[#F6F5F2]">
                        Why are you suitable for this gig?
                      </span>
                      <textarea
                        rows={3}
                        value={suitability}
                        onChange={(e) => setSuitability(e.target.value)}
                        placeholder="Mention a similar class project, club deliverable, or how quickly you can turn this around."
                        className="w-full p-3.5 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:border-[#48CBB4]/60 focus:outline-none resize-none"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-[#F6F5F2]">
                        Portfolio or sample link <span className="text-[#6E727D]">(optional)</span>
                      </span>
                      <input
                        type="url"
                        value={portfolioLink}
                        onChange={(e) => setPortfolioLink(e.target.value)}
                        placeholder="https://drive.google.com/... or Figma / GitHub link"
                        className="w-full h-10 px-3.5 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:border-[#48CBB4]/60 focus:outline-none"
                      />
                    </label>
                  </div>
                )}

                {/* Step 2 (optional): Provider screening questions */}
                {hasQuestions && step === 2 && (
                  <div className="space-y-4">
                    {gig.screeningQuestions.map((q) => (
                      <label key={q.id} className="block space-y-1.5">
                        <span className="text-xs font-medium text-[#F6F5F2]">
                          {q.prompt}{' '}
                          {q.required ? (
                            <span className="text-[#F04452]">*</span>
                          ) : (
                            <span className="text-[#6E727D]">(optional)</span>
                          )}
                        </span>
                        <textarea
                          rows={2}
                          value={answers[q.id] || ''}
                          onChange={(e) =>
                            setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                          }
                          placeholder={q.placeholder || 'Type your answer...'}
                          className="w-full p-3.5 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:border-[#48CBB4]/60 focus:outline-none resize-none"
                        />
                      </label>
                    ))}
                  </div>
                )}

                {/* Final Step: Review before submitting */}
                {isReviewStep && (
                  <div className="rounded-xl bg-[#101114] border border-[#F6F5F2]/10 p-5 space-y-4 text-xs">
                    <div>
                      <div className="text-[#6E727D] mb-1">Introduction</div>
                      <p className="text-[#F6F5F2] leading-relaxed">{intro}</p>
                    </div>
                    <div>
                      <div className="text-[#6E727D] mb-1">Why you are a fit</div>
                      <p className="text-[#F6F5F2] leading-relaxed">{suitability}</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#F6F5F2]/8">
                      <div>
                        <div className="text-[#6E727D] mb-1">Skills shared</div>
                        <div className="text-[#F6F5F2]">
                          {selectedSkills.length > 0 ? selectedSkills.join(' · ') : 'None selected'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#6E727D] mb-1">Portfolio link</div>
                        <div className="text-[#D6FF69] truncate">
                          {portfolioLink || 'Not attached'}
                        </div>
                      </div>
                    </div>
                    {hasQuestions && (
                      <div className="pt-3 border-t border-[#F6F5F2]/8 space-y-2">
                        {gig.screeningQuestions.map((q) => (
                          <div key={q.id}>
                            <div className="text-[#6E727D]">{q.prompt}</div>
                            <div className="text-[#F6F5F2] mt-0.5">
                              {answers[q.id]?.trim() || 'Skipped'}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {errorMsg && (
                  <p className="text-xs font-medium text-[#F04452]" role="alert">
                    {errorMsg}
                  </p>
                )}

                <div className="pt-4 border-t border-[#F6F5F2]/8 flex items-center justify-between gap-3">
                  <div>
                    {step > 1 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setErrorMsg('');
                          setStep((s) => Math.max(1, s - 1));
                        }}
                      >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Back</span>
                      </Button>
                    ) : (
                      <Button type="button" variant="ghost" size="sm" onClick={onClose}>
                        Cancel
                      </Button>
                    )}
                  </div>

                  {!isReviewStep ? (
                    <Button type="button" variant="primary" size="md" onClick={handleNext}>
                      <span>{step === totalSteps - 1 ? 'Review application' : 'Continue'}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button type="button" variant="lime" size="md" onClick={handleSubmit}>
                      <Check className="h-4 w-4" />
                      <span>Submit application</span>
                    </Button>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
