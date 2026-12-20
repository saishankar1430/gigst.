import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { EarningsPoint } from '../../types/gigst';
import { AnimatedProgressBar, STUDIO_EASE } from '../ui/MotionPrimitives';

interface EarningsSummaryCardProps {
  totalEarned: number;
  pendingAmount: number;
  nextMilestone: number;
  series: EarningsPoint[];
  ctaTo?: string;
  ctaLabel?: string;
  subtitle?: string;
}

export function EarningsSummaryCard({
  totalEarned,
  pendingAmount,
  nextMilestone,
  series,
  ctaTo = '/student/earnings',
  ctaLabel = 'Open ledger',
  subtitle = 'Simulated gig payouts this semester',
}: EarningsSummaryCardProps) {
  const maxPoint = Math.max(...series.map((point) => point.amount), 1);
  const progress = Math.min(100, Math.round((totalEarned / Math.max(1, nextMilestone)) * 100));

  return (
    <section className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-6 flex flex-col justify-between gap-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#A5A8B0] mb-1.5">Earnings summary</p>
          <div className="font-display font-tabular text-3xl sm:text-4xl font-bold text-[#F6F5F2] tracking-tight leading-none">
            ₹{totalEarned.toLocaleString('en-IN')}
          </div>
          <p className="mt-2 text-xs text-[#737781]">{subtitle}</p>
        </div>

        <Link
          to={ctaTo}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2] transition-colors whitespace-nowrap shrink-0"
        >
          <span>{ctaLabel}</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div
        className="grid gap-2 items-end h-24 pt-2"
        style={{ gridTemplateColumns: `repeat(${Math.max(1, series.length)}, minmax(0, 1fr))` }}
        aria-label="Earnings chart"
      >
        {series.map((point, index) => {
          const heightPct = Math.max(12, Math.round((point.amount / maxPoint) * 100));
          const isPeak = point.amount === maxPoint && maxPoint > 0;
          return (
            <div key={`${point.label}-${index}`} className="flex flex-col items-center gap-2 h-full justify-end min-w-0">
              <div className="w-full flex-1 flex items-end">
                <motion.div
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{
                    duration: 0.48,
                    delay: index * 0.04,
                    ease: STUDIO_EASE,
                  }}
                  style={{ height: `${heightPct}%`, transformOrigin: 'bottom center' }}
                  title={`${point.label}: ₹${point.amount.toLocaleString('en-IN')}`}
                  className={`w-full rounded-t-md transition-colors ${
                    isPeak ? 'bg-[#48C78E]' : 'bg-[#2A2E36] hover:bg-[#48CBB4]/80'
                  }`}
                />
              </div>
              <span className="font-tabular text-[11px] text-[#737781] truncate max-w-full">
                {point.label}
              </span>
            </div>
          );
        })}
      </div>

      <div className="space-y-3 pt-4 border-t border-[#F6F5F2]/8">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#A5A8B0]">Pending approval</span>
          <span className="font-display font-tabular font-semibold text-[#48CBB4]">
            ₹{pendingAmount.toLocaleString('en-IN')}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#A5A8B0]">
              Goal · ₹{nextMilestone.toLocaleString('en-IN')} milestone
            </span>
            <span className="font-display font-tabular font-semibold text-[#F6F5F2]">
              {progress}%
            </span>
          </div>
          <AnimatedProgressBar value={progress} tone="success" heightClass="h-1.5" />
        </div>
      </div>
    </section>
  );
}
