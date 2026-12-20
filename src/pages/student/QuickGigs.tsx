import { Clock, Zap } from 'lucide-react';
import { useState } from 'react';
import { QuickGigCard } from '../../components/cards/QuickGigCard';
import { PageTransition, StaggerGrid, StaggerItem } from '../../components/ui/MotionPrimitives';
import { useApp } from '../../context/AppContext';

const QUICK_FILTERS = ['All', 'Under 45 mins', 'Under 60 mins', 'Onsite'] as const;

export function QuickGigs() {
  const { publishedGigs: gigs } = useApp();
  const [filter, setFilter] = useState<(typeof QUICK_FILTERS)[number]>('All');

  const allQuick = gigs.filter((gig) => gig.isQuick);
  const filtered = allQuick.filter((gig) => {
    const mins = parseInt(gig.estimatedMinutes || '60', 10);
    if (filter === 'Under 45 mins') return mins <= 45;
    if (filter === 'Under 60 mins') return mins <= 60;
    if (filter === 'Onsite') return gig.workMode === 'Onsite';
    return true;
  });

  return (
    <PageTransition className="space-y-7">
      <div className="rounded-2xl bg-[#191B20] border border-[#D6FF69]/22 p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-60 w-60 rounded-full bg-[#D6FF69]/10 blur-3xl"
        />
        <div className="relative max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D6FF69] mb-2">
            <Zap className="h-3.5 w-3.5" />
            <span>Same-day &amp; 24-hour briefs</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F6F5F2]">
            Quick Gigs
          </h1>
          <p className="text-sm text-[#A5A8B0] mt-2 leading-relaxed">
            Bite-sized paid tasks you can finish between lectures. Designed to help new
            students land their first ₹180–₹400 payout and verified review quickly.
          </p>
        </div>

        <div className="relative flex items-center gap-6 shrink-0">
          <div>
            <div className="font-mono font-tabular text-2xl font-semibold text-[#D6FF69]">
              {allQuick.length}
            </div>
            <div className="text-xs text-[#A5A8B0]">Open today</div>
          </div>
          <div className="h-9 w-px bg-[#F6F5F2]/10" />
          <div>
            <div className="font-mono font-tabular text-2xl font-semibold text-[#F6F5F2] inline-flex items-center gap-1">
              <Clock className="h-4 w-4 text-[#A5A8B0]" />
              <span>45m</span>
            </div>
            <div className="text-xs text-[#A5A8B0]">Median effort</div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {QUICK_FILTERS.map((item) => {
          const active = filter === item;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                active
                  ? 'bg-[#D6FF69]/15 text-[#D6FF69] border-[#D6FF69]/35'
                  : 'bg-[#191B20] text-[#A5A8B0] border-[#F6F5F2]/8 hover:text-[#F6F5F2]'
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>

      <StaggerGrid className="space-y-3.5">
        {filtered.map((gig) => (
          <StaggerItem key={gig.id}>
            <QuickGigCard gig={gig} />
          </StaggerItem>
        ))}
      </StaggerGrid>
    </PageTransition>
  );
}
