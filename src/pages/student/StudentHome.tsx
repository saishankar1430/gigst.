import { ArrowRight, ArrowUpRight, CheckCircle2, FolderKanban, SearchX } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { MilestoneCard } from '../../components/cards/MilestoneCard';
import { QuickGigCard } from '../../components/cards/QuickGigCard';
import { RegularGigCard } from '../../components/cards/RegularGigCard';
import { SquadSplitCard } from '../../components/cards/SquadSplitCard';
import { NextStepCard } from '../../components/student/NextStepCard';
import { Button } from '../../components/ui/Button';
import {
  EmptyState,
  FilterChip,
  SearchInput,
} from '../../components/ui/DesignPrimitives';
import {
  PageTransition,
  StaggerGrid,
  StaggerItem,
} from '../../components/ui/MotionPrimitives';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { loadMentorSession } from '../../services/mentorService';
import {
  computeNextStep,
  createDefaultReminderPreferences,
  loadReminderPreferences,
  syncSimulatedDailyReminders,
} from '../../services/reminderService';
import type { ApplicationStatus, GigCategory } from '../../types/gigst';
import { computeGigMatch, formatINR } from '../../utils/matching';
import {
  getApplicationStatusMeta,
  isStudentActionRequired,
} from '../../utils/status';

const HOME_CATEGORIES: GigCategory[] = [
  'All',
  'Design',
  'Video editing',
  'Content writing',
  'Development',
  'Marketing',
  'Photography',
  'Research',
];

const ACTION_PRIORITY: Record<ApplicationStatus, number> = {
  'Revision Requested': 0,
  Selected: 1,
  'In Progress': 2,
  Submitted: 3,
  Applied: 4,
  Approved: 5,
  Paid: 6,
  Rejected: 7,
};

export function StudentHome() {
  const {
    student,
    publishedGigs: gigs,
    applications,
    savedGigIds,
    earningsTotals,
  } = useApp();
  const { user } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<GigCategory>('All');
  const [mentorProgress, setMentorProgress] = useState(0);
  const syncedRef = useRef(false);

  useEffect(() => {
    const uid = user?.uid;
    if (!uid || syncedRef.current) return;
    syncedRef.current = true;

    let active = true;
    Promise.all([
      loadMentorSession(uid).catch(() => null),
      loadReminderPreferences(uid).catch(() => null),
    ]).then(([session, prefs]) => {
      if (!active) return;
      const progress = session?.progressPercent || 0;
      setMentorProgress(progress);
      const effectivePrefs = prefs || createDefaultReminderPreferences(uid);
      void syncSimulatedDailyReminders({
        uid,
        prefs: effectivePrefs,
        student,
        applications,
        savedGigIds,
        gigs,
        earningsTotal: earningsTotals.totalEarned,
        mentorProgressPercent: progress,
      }).catch(() => undefined);
    });

    return () => {
      active = false;
    };
  }, [applications, earningsTotals.totalEarned, gigs, savedGigIds, student, user?.uid]);

  const nextStep = useMemo(
    () =>
      computeNextStep({
        student,
        applications,
        gigs,
        earningsTotal: earningsTotals.totalEarned,
        mentorProgressPercent: mentorProgress,
      }),
    [applications, earningsTotals.totalEarned, gigs, mentorProgress, student],
  );

  const isFirstTime = !student.onboardingCompleted && !student.onboardingSkipped;

  const studentApps = useMemo(
    () => applications.filter((a) => a.studentId === student.id),
    [applications, student.id],
  );

  const actionUpdates = useMemo(
    () =>
      studentApps
        .filter((a) => a.status !== 'Rejected' && a.status !== 'Paid')
        .slice()
        .sort((a, b) => ACTION_PRIORITY[a.status] - ACTION_PRIORITY[b.status])
        .slice(0, 3),
    [studentApps],
  );

  const actionCount = useMemo(
    () => studentApps.filter(isStudentActionRequired).length,
    [studentApps],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: gigs.length };
    for (const gig of gigs) {
      counts[gig.category] = (counts[gig.category] || 0) + 1;
    }
    return counts;
  }, [gigs]);

  const isFiltering = searchQuery.trim().length > 0 || selectedCategory !== 'All';

  const filteredGigs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return gigs
      .filter((gig) => {
        if (selectedCategory !== 'All' && gig.category !== selectedCategory) return false;
        if (!q) return true;
        return (
          gig.title.toLowerCase().includes(q) ||
          gig.summary.toLowerCase().includes(q) ||
          gig.category.toLowerCase().includes(q) ||
          gig.provider.brandName.toLowerCase().includes(q) ||
          gig.requiredSkills.some((s) => s.toLowerCase().includes(q))
        );
      })
      .map((gig) => ({ gig, match: computeGigMatch(gig, student) }))
      .sort((a, b) => b.match.score - a.match.score);
  }, [gigs, searchQuery, selectedCategory, student]);

  const recommendedGigs = useMemo(() => {
    return gigs
      .filter((g) => !g.isQuick)
      .map((gig) => ({ gig, match: computeGigMatch(gig, student) }))
      .sort((a, b) => b.match.score - a.match.score)
      .slice(0, 3);
  }, [gigs, student]);

  const urgentGigs = useMemo(
    () => gigs.filter((g) => g.isQuick).slice(0, 3),
    [gigs],
  );

  if (isFirstTime) {
    return <Navigate to="/student/onboarding" replace />;
  }

  const firstName = student.name.trim().split(' ')[0] || 'Student';
  const milestoneUnlocked = earningsTotals.totalEarned >= 500;

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
  };

  return (
    <PageTransition className="space-y-9">
      {/* 1. Welcome & Primary Action */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-3xl sm:text-[36px] font-bold text-[#F6F5F2] leading-tight">
            Hi, {firstName}
          </h1>
          <p className="text-sm text-[#A5A8B0] mt-1">
            {actionCount > 0 ? (
              <>
                <Link to="/student/work" className="text-[#F5B441] font-medium hover:underline">
                  {actionCount} {actionCount === 1 ? 'gig needs' : 'gigs need'} your action
                </Link>{' '}
                in My Work.
              </>
            ) : (
              'Find a scoped short-term gig and deliver between classes.'
            )}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/student/profile"
            className="text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2] transition-colors whitespace-nowrap"
          >
            View profile
          </Link>
          <Link to="/student/gigs">
            <Button variant="primary" size="md">
              <span>Explore gigs</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </header>

      {/* 2. First ₹500 Progress (prominent while working toward ₹500, calm once reached) */}
      {milestoneUnlocked ? (
        <Link
          to="/student/earnings"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#16181D] border border-[#48C78E]/25 hover:border-[#48C78E]/45 px-5 py-3.5 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <CheckCircle2 className="h-4 w-4 text-[#48C78E] shrink-0" />
            <span className="text-sm text-[#F6F5F2] font-medium truncate">
              First ₹500 unlocked —{' '}
              <span className="font-display font-tabular text-[#48C78E]">
                {formatINR(earningsTotals.totalEarned)}
              </span>{' '}
              earned (simulated)
            </span>
          </div>
          <span className="text-xs font-medium text-[#A5A8B0] whitespace-nowrap">
            View earnings →
          </span>
        </Link>
      ) : (
        <MilestoneCard
          totalEarned={earningsTotals.totalEarned}
          pendingApproval={earningsTotals.pendingApproval}
          completedGigsCount={earningsTotals.completedGigsCount}
          firstGoal={500}
          nextGoal={5000}
          ctaTo="/student/earnings"
          ctaLabel="View earnings"
          variant="amber"
        />
      )}

      {/* 2b. Compact "Your next step" contextual guide */}
      <NextStepCard
        step={nextStep}
        totalEarned={earningsTotals.totalEarned}
        firstGoal={500}
      />

      {/* 3. Search & Discovery */}
      <section aria-label="Search and discover gigs" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3.5">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search gigs, skills, or providers..."
            ariaLabel="Search student gigs"
            className="w-full lg:max-w-sm shrink-0"
          />

          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
            role="group"
            aria-label="Filter gigs by category"
          >
            {HOME_CATEGORIES.map((category) => (
              <FilterChip
                key={category}
                label={category}
                count={categoryCounts[category] || 0}
                active={selectedCategory === category}
                onClick={() => setSelectedCategory(category)}
              />
            ))}
          </div>
        </div>

        {isFiltering && (
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm text-[#A5A8B0]">
                {filteredGigs.length} {filteredGigs.length === 1 ? 'gig' : 'gigs'} found
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-[#F04452] hover:underline cursor-pointer"
              >
                Clear filters
              </button>
            </div>

            {filteredGigs.length > 0 ? (
              <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {filteredGigs.map(({ gig, match }) => (
                  <StaggerItem key={gig.id}>
                    {gig.isQuick ? (
                      <QuickGigCard gig={gig} />
                    ) : gig.hiringType === 'Team' || gig.squadSplitMeta?.enabled ? (
                      <SquadSplitCard gig={gig} />
                    ) : (
                      <RegularGigCard gig={gig} matchReason={match.reason} />
                    )}
                  </StaggerItem>
                ))}
              </StaggerGrid>
            ) : (
              <EmptyState
                icon={SearchX}
                title="No matching gigs"
                description="Try another keyword or clear your filters to browse all gigs."
                action={
                  <Button variant="secondary" size="sm" onClick={clearFilters}>
                    Reset filters
                  </Button>
                }
              />
            )}
          </div>
        )}
      </section>

      {!isFiltering && (
        <>
          {/* 4. Recommended Gigs */}
          <section aria-label="Recommended gigs" className="space-y-4">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F6F5F2]">
                Recommended for you
              </h2>
              <Link
                to="/student/gigs"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2] transition-colors whitespace-nowrap"
              >
                <span>See all</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {recommendedGigs.length > 0 ? (
              <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {recommendedGigs.map(({ gig, match }) => (
                  <StaggerItem key={gig.id}>
                    {gig.hiringType === 'Team' || gig.squadSplitMeta?.enabled ? (
                      <SquadSplitCard gig={gig} />
                    ) : (
                      <RegularGigCard gig={gig} matchReason={match.reason} />
                    )}
                  </StaggerItem>
                ))}
              </StaggerGrid>
            ) : (
              <EmptyState
                title="No published gigs yet"
                description="New student-friendly gigs posted by providers will appear here."
              />
            )}
          </section>

          {/* 5. Urgent Opportunities */}
          {urgentGigs.length > 0 && (
            <section aria-label="Urgent opportunities" className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#F6F5F2]">
                    Urgent drops
                  </h2>
                  <p className="text-xs text-[#A5A8B0] mt-0.5">
                    Short-turnaround tasks closing soon
                  </p>
                </div>
                <Link
                  to="/student/quick-gigs"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#F5B441] hover:underline whitespace-nowrap"
                >
                  <span>All quick gigs</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {urgentGigs.map((gig) => (
                  <QuickGigCard key={gig.id} gig={gig} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* 6. Active Updates (Compact, Action-First) */}
      <section className="rounded-2xl bg-[#16181D] border border-[#F6F5F2]/8 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="font-display text-lg font-bold text-[#F6F5F2]">
            Your active updates
          </h2>
          <Link
            to="/student/work"
            className="text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2] whitespace-nowrap"
          >
            Open My Work →
          </Link>
        </div>

        {actionUpdates.length === 0 ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-[#101114]/60 border border-[#F6F5F2]/6 p-4">
            <div className="flex items-center gap-3">
              <FolderKanban className="h-4 w-4 text-[#737781] shrink-0" />
              <p className="text-xs text-[#A5A8B0]">
                No active applications right now. Apply to a gig above to track it here.
              </p>
            </div>
            <Link to="/student/gigs" className="shrink-0">
              <Button variant="secondary" size="sm">
                Browse gigs
              </Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[#F6F5F2]/8">
            {actionUpdates.map((app) => {
              const meta = getApplicationStatusMeta(app.status, { context: 'student' });
              return (
                <div
                  key={app.id}
                  className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to="/student/work"
                        className="font-display text-sm font-semibold text-[#F6F5F2] hover:text-[#F04452] transition-colors truncate"
                      >
                        {app.gigTitle}
                      </Link>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-medium ${meta.pillClass}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                        {meta.label}
                      </span>
                    </div>
                    <p className="text-xs text-[#A5A8B0] truncate mt-1">
                      {app.providerName} · {app.nextAction}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className="font-display font-tabular text-sm font-semibold text-[#F6F5F2]">
                      {formatINR(app.payment)}
                    </span>
                    <Link to="/student/work">
                      <Button
                        variant={meta.needsStudentAction ? 'primary' : 'outline'}
                        size="sm"
                      >
                        {app.status === 'Revision Requested'
                          ? 'Resubmit'
                          : app.status === 'Selected'
                            ? 'Start'
                            : app.status === 'In Progress'
                              ? 'Submit'
                              : 'View'}
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </PageTransition>
  );
}
