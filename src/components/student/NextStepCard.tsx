import { ArrowRight, BellRing, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { NextStepRecommendation } from '../../services/reminderService';
import { formatINR } from '../../utils/matching';
import { Button } from '../ui/Button';

interface NextStepCardProps {
  step: NextStepRecommendation;
  totalEarned: number;
  firstGoal?: number;
}

const TONE_ACCENT = {
  brand: {
    border: 'border-[#F04452]/28',
    eyebrow: 'text-[#F04452]',
    bar: 'bg-[#F04452]',
    iconBg: 'bg-[#F04452]/12 text-[#F04452]',
    buttonVariant: 'primary' as const,
  },
  teal: {
    border: 'border-[#48CBB4]/28',
    eyebrow: 'text-[#48CBB4]',
    bar: 'bg-[#48CBB4]',
    iconBg: 'bg-[#48CBB4]/12 text-[#48CBB4]',
    buttonVariant: 'teal' as const,
  },
  amber: {
    border: 'border-[#F5B441]/32',
    eyebrow: 'text-[#F5B441]',
    bar: 'bg-[#F5B441]',
    iconBg: 'bg-[#F5B441]/12 text-[#F5B441]',
    buttonVariant: 'primary' as const,
  },
  lime: {
    border: 'border-[#D6FF69]/28',
    eyebrow: 'text-[#D6FF69]',
    bar: 'bg-[#D6FF69]',
    iconBg: 'bg-[#D6FF69]/12 text-[#D6FF69]',
    buttonVariant: 'secondary' as const,
  },
};

export function NextStepCard({ step, totalEarned, firstGoal = 500 }: NextStepCardProps) {
  const tone = TONE_ACCENT[step.tone];
  const pct = Math.min(100, Math.round((totalEarned / firstGoal) * 100));

  return (
    <section
      aria-label="Your next step"
      className={`rounded-2xl bg-[#16181D] border ${tone.border} p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4`}
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <div
          className={`h-10 w-10 rounded-xl inline-flex items-center justify-center shrink-0 ${tone.iconBg}`}
        >
          <Sparkles className="h-4 w-4" />
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#737781]">
              Your next step
            </span>
            <span className={`text-[11px] font-semibold ${tone.eyebrow}`}>· {step.eyebrow}</span>
          </div>
          <h2 className="font-display text-base sm:text-lg font-bold text-[#F6F5F2] leading-snug">
            {step.title}
          </h2>
          <p className="text-xs text-[#A5A8B0] max-w-xl leading-relaxed">{step.description}</p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
            {totalEarned < firstGoal && (
              <div className="flex items-center gap-2">
                <div className="w-24 h-1.5 rounded-full bg-[#242730] overflow-hidden">
                  <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${pct}%` }} />
                </div>
                <span className="text-[11px] font-tabular text-[#A5A8B0]">
                  {formatINR(totalEarned)} / ₹{firstGoal} goal
                </span>
              </div>
            )}
            <Link
              to="/student/mentor"
              className="text-[11px] font-medium text-[#A5A8B0] hover:text-[#F6F5F2] transition-colors"
            >
              Ask AI Mentor
            </Link>
            <Link
              to="/student/reminders"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#737781] hover:text-[#F6F5F2] transition-colors"
            >
              <BellRing className="h-3 w-3" />
              <span>Reminders</span>
            </Link>
          </div>
        </div>
      </div>

      <Link to={step.ctaTo} className="shrink-0">
        <Button variant={tone.buttonVariant} size="md" className="w-full md:w-auto">
          <span>{step.ctaLabel}</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </Link>
    </section>
  );
}
