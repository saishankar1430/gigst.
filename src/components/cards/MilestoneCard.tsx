import { ArrowRight, CheckCircle2, Coins, Flame, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatINR } from '../../utils/matching';

interface MilestoneCardProps {
  totalEarned: number;
  pendingApproval: number;
  completedGigsCount: number;
  firstGoal?: number;
  nextGoal?: number;
  ctaTo?: string;
  ctaLabel?: string;
  variant?: 'amber' | 'crimson';
}

export function MilestoneCard({
  totalEarned,
  pendingApproval,
  completedGigsCount,
  firstGoal = 500,
  nextGoal = 5000,
  ctaTo = '/student/earnings',
  ctaLabel = 'Open ledger',
  variant = 'amber',
}: MilestoneCardProps) {
  const firstReached = totalEarned >= firstGoal;
  const activeGoal = firstReached ? nextGoal : firstGoal;
  const progress = Math.min(100, Math.round((totalEarned / Math.max(1, activeGoal)) * 100));
  // Honest points derived purely from real completed gigs (simulated preview metric)
  const demoPoints = completedGigsCount * 25;
  const barWidth = `${Math.max(4, progress)}%`;

  return (
    <section
      aria-label="First ₹500 Milestone"
      className={`${
        variant === 'crimson' ? 'card-milestone-red' : 'card-milestone'
      } rounded-2xl p-6 flex flex-col justify-between gap-5 h-full`}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.06em] uppercase">
            {variant === 'crimson' ? (
              <Target className="h-3.5 w-3.5 text-[#48C78E]" />
            ) : null}
            <span className={variant === 'crimson' ? 'text-[#F6F5F2]' : 'text-[#F5B441]'}>
              {firstReached ? 'Milestone Progress' : 'First ₹500 Milestone'}
            </span>
          </div>

          {firstReached && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#48C78E]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>₹500 unlocked</span>
            </span>
          )}
        </div>

        <div>
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="font-display font-tabular text-2xl sm:text-[26px] font-bold text-[#F6F5F2] leading-none">
              {formatINR(totalEarned)}
              <span className="text-[#A5A8B0] font-semibold"> / {formatINR(activeGoal)}</span>
            </span>
            <span className="text-xs text-[#A5A8B0]">earned toward badge</span>
          </div>

          {/* Glowing green progress bar */}
          <div
            className="mt-3.5 w-full h-2.5 rounded-full bg-[#24262D] overflow-hidden"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Milestone progress"
          >
            <div
              style={{ width: barWidth }}
              className="h-full rounded-full bg-gradient-to-r from-[#2FAF76] via-[#48C78E] to-[#7AE6B6] shadow-[0_0_16px_rgba(72,199,142,0.55)] transition-all duration-500"
            />
          </div>

          {/* Tick scale for crimson variant matching Image 3 */}
          {variant === 'crimson' && (
            <div className="mt-2 flex items-center justify-between text-[11px] font-tabular text-[#737781]">
              <span>₹{Math.round(activeGoal * 0.2).toLocaleString('en-IN')}</span>
              <span>₹{Math.round(activeGoal * 0.5).toLocaleString('en-IN')}</span>
              <span className="text-[#F5B441] font-medium">
                {formatINR(activeGoal)} Badge
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom reward row */}
      <div className="pt-4 border-t border-[#F6F5F2]/10 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-8 w-8 rounded-full bg-gradient-to-br from-[#FFD66E] to-[#D9901A] text-[#141312] inline-flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(245,180,65,0.4)]">
              <Coins className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="font-display font-tabular text-sm font-bold text-[#F5B441] leading-tight">
                {demoPoints} st. pts
              </div>
              <div className="text-[11px] text-[#A5A8B0] truncate">
                {completedGigsCount} completed · {formatINR(pendingApproval)} pending
              </div>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F5B441]/12 border border-[#F5B441]/35 text-[11px] font-semibold text-[#F5B441] whitespace-nowrap shrink-0">
            <Flame className="h-3 w-3" />
            <span>{progress}%</span>
          </span>
        </div>

        {variant === 'amber' && (
          <div className="flex items-center justify-between text-[11px] text-[#737781]">
            <span>Simulated payouts</span>
            <Link
              to={ctaTo}
              className="inline-flex items-center gap-1 font-semibold text-[#F6F5F2] hover:text-[#F5B441] transition-colors"
            >
              <span>{ctaLabel}</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
