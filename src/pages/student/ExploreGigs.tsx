import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { FeaturedGigCard } from '../../components/cards/FeaturedGigCard';
import { QuickGigCard } from '../../components/cards/QuickGigCard';
import { RegularGigCard } from '../../components/cards/RegularGigCard';
import { Button } from '../../components/ui/Button';
import { PageTransition, StaggerGrid, StaggerItem } from '../../components/ui/MotionPrimitives';
import { useApp } from '../../context/AppContext';
import { GIG_CATEGORIES } from '../../data/seedData';
import type { ExperienceRequirement, GigCategory } from '../../types/gigst';
import { computeGigMatch } from '../../utils/matching';

type BudgetFilter = 'All' | 'Under ₹300' | '₹300–₹600' | '₹600+';
type WorkModeFilter = 'All' | 'Remote' | 'Onsite';
type DeadlineFilter = 'All' | 'Next 48 hrs' | 'This week';
type SortOption = 'Recommended' | 'Newest' | 'Highest pay' | 'Deadline soonest';

export function ExploreGigs() {
  const { publishedGigs: gigs, student, savedGigIds } = useApp();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<GigCategory>('All');
  const [budget, setBudget] = useState<BudgetFilter>('All');
  const [beginnerOnly, setBeginnerOnly] = useState(false);
  const [workMode, setWorkMode] = useState<WorkModeFilter>('All');
  const [deadlineFilter, setDeadlineFilter] = useState<DeadlineFilter>('All');
  const [experience, setExperience] = useState<'All' | ExperienceRequirement>('All');
  const [sortBy, setSortBy] = useState<SortOption>('Recommended');
  const [savedOnly, setSavedOnly] = useState(false);
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);

  const secondaryFilterCount =
    (budget !== 'All' ? 1 : 0) +
    (workMode !== 'All' ? 1 : 0) +
    (deadlineFilter !== 'All' ? 1 : 0) +
    (experience !== 'All' ? 1 : 0);

  const hasFilters =
    Boolean(query.trim()) ||
    category !== 'All' ||
    budget !== 'All' ||
    beginnerOnly ||
    workMode !== 'All' ||
    deadlineFilter !== 'All' ||
    experience !== 'All' ||
    savedOnly;

  const filteredGigs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const nowRef = new Date('2026-12-20T00:00:00Z').getTime();

    const matches = gigs
      .map((gig) => ({ gig, match: computeGigMatch(gig, student) }))
      .filter(({ gig }) => {
        if (savedOnly && !savedGigIds.includes(gig.id)) return false;
        if (category !== 'All' && gig.category !== category) return false;
        if (beginnerOnly && !gig.beginnerFriendly) return false;
        if (workMode !== 'All' && gig.workMode !== workMode) return false;
        if (experience !== 'All' && gig.experienceLevel !== experience) return false;

        if (budget === 'Under ₹300' && gig.payment >= 300) return false;
        if (budget === '₹300–₹600' && (gig.payment < 300 || gig.payment > 600)) return false;
        if (budget === '₹600+' && gig.payment < 600) return false;

        if (deadlineFilter !== 'All') {
          const daysAway = (new Date(`${gig.deadlineDate}T00:00:00Z`).getTime() - nowRef) / 86400000;
          if (deadlineFilter === 'Next 48 hrs' && daysAway > 2) return false;
          if (deadlineFilter === 'This week' && daysAway > 7) return false;
        }

        if (!q) return true;
        return (
          gig.title.toLowerCase().includes(q) ||
          gig.category.toLowerCase().includes(q) ||
          gig.provider.brandName.toLowerCase().includes(q) ||
          gig.provider.name.toLowerCase().includes(q) ||
          gig.requiredSkills.some((sk) => sk.toLowerCase().includes(q)) ||
          gig.summary.toLowerCase().includes(q)
        );
      });

    matches.sort((a, b) => {
      if (sortBy === 'Highest pay') return b.gig.payment - a.gig.payment;
      if (sortBy === 'Newest') {
        return new Date(b.gig.postedAt).getTime() - new Date(a.gig.postedAt).getTime();
      }
      if (sortBy === 'Deadline soonest') {
        return new Date(a.gig.deadlineDate).getTime() - new Date(b.gig.deadlineDate).getTime();
      }
      return b.match.score - a.match.score;
    });

    return matches;
  }, [
    gigs,
    student,
    savedGigIds,
    query,
    category,
    budget,
    beginnerOnly,
    workMode,
    deadlineFilter,
    experience,
    sortBy,
    savedOnly,
  ]);

  const resetAll = () => {
    setQuery('');
    setCategory('All');
    setBudget('All');
    setBeginnerOnly(false);
    setWorkMode('All');
    setDeadlineFilter('All');
    setExperience('All');
    setSavedOnly(false);
    setSortBy('Recommended');
  };

  const leadItem = !hasFilters && sortBy === 'Recommended' ? filteredGigs[0] : null;
  const remaining = leadItem ? filteredGigs.slice(1) : filteredGigs;
  const regularItems = remaining.filter((entry) => !entry.gig.isQuick);
  const quickItems = remaining.filter((entry) => entry.gig.isQuick);

  return (
    <PageTransition className="space-y-7">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F6F5F2]">
            Explore Gigs
          </h1>
          <p className="text-sm text-[#A5A8B0] mt-1">
            Short-term paid gigs with fixed rupee payouts and clear deliverables.
          </p>
        </div>

        <div className="text-xs font-mono font-tabular text-[#A5A8B0] shrink-0">
          {filteredGigs.length} of {gigs.length} gigs shown
        </div>
      </div>

      {/* Complete Search, Filter & Sort Toolbar */}
      <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
          <label className="relative flex-1 block">
            <span className="sr-only">Search gigs by title, skill, category, or provider</span>
            <Search className="h-4 w-4 text-[#6E727D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, skill, category, or provider..."
              className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:border-[#F04452]/60 focus:outline-none transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E727D] hover:text-[#F6F5F2] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </label>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setBeginnerOnly((prev) => !prev)}
              aria-pressed={beginnerOnly}
              className={`inline-flex items-center gap-1.5 px-3.5 h-11 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                beginnerOnly
                  ? 'bg-[#D6FF69]/14 text-[#D6FF69] border-[#D6FF69]/40'
                  : 'bg-[#101114] text-[#A5A8B0] border-[#F6F5F2]/10 hover:text-[#F6F5F2]'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Beginner-friendly</span>
            </button>

            <button
              type="button"
              onClick={() => setSavedOnly((prev) => !prev)}
              aria-pressed={savedOnly}
              className={`px-3.5 h-11 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                savedOnly
                  ? 'bg-[#48CBB4]/15 text-[#48CBB4] border-[#48CBB4]/45'
                  : 'bg-[#101114] text-[#A5A8B0] border-[#F6F5F2]/10 hover:text-[#F6F5F2]'
              }`}
            >
              Saved ({savedGigIds.length})
            </button>

            <label className="inline-flex items-center gap-2">
              <span className="sr-only">Sort gigs</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-11 px-3 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-xs font-medium text-[#F6F5F2] focus:border-[#F04452]/60 focus:outline-none cursor-pointer"
              >
                <option value="Recommended">Sort: Recommended</option>
                <option value="Newest">Sort: Newest</option>
                <option value="Highest pay">Sort: Highest pay</option>
                <option value="Deadline soonest">Sort: Deadline soonest</option>
              </select>
            </label>
          </div>
        </div>

        {/* Category segmented buttons */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
          role="tablist"
          aria-label="Gig categories"
        >
          {GIG_CATEGORIES.map((item) => {
            const active = category === item;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(item)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-[#22252B] text-[#F6F5F2] border-[#F6F5F2]/18'
                    : 'bg-transparent text-[#A5A8B0] border-transparent hover:text-[#F6F5F2] hover:bg-[#101114]'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>

        {/* Compact toggle for secondary filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F6F5F2]/6">
          <button
            type="button"
            onClick={() => setMoreFiltersOpen((prev) => !prev)}
            aria-expanded={moreFiltersOpen}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              {moreFiltersOpen ? 'Hide filters' : 'More filters'}
              {secondaryFilterCount > 0 ? ` (${secondaryFilterCount})` : ''}
            </span>
          </button>

          {hasFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="text-xs font-medium text-[#F04452] hover:underline cursor-pointer"
            >
              Clear all filters
            </button>
          )}
        </div>

        {/* Faceted dropdown filters (progressive disclosure) */}
        {moreFiltersOpen && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 pt-1">
            <select
              aria-label="Budget range"
              value={budget}
              onChange={(e) => setBudget(e.target.value as BudgetFilter)}
              className="h-9 px-3 rounded-lg bg-[#101114] border border-[#F6F5F2]/8 text-xs text-[#D6D8DF] focus:border-[#F04452]/50 focus:outline-none"
            >
              <option value="All">Budget: Any</option>
              <option value="Under ₹300">Under ₹300</option>
              <option value="₹300–₹600">₹300–₹600</option>
              <option value="₹600+">₹600+</option>
            </select>

            <select
              aria-label="Work mode"
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value as WorkModeFilter)}
              className="h-9 px-3 rounded-lg bg-[#101114] border border-[#F6F5F2]/8 text-xs text-[#D6D8DF] focus:border-[#F04452]/50 focus:outline-none"
            >
              <option value="All">Mode: All</option>
              <option value="Remote">Remote only</option>
              <option value="Onsite">Onsite only</option>
            </select>

            <select
              aria-label="Deadline filter"
              value={deadlineFilter}
              onChange={(e) => setDeadlineFilter(e.target.value as DeadlineFilter)}
              className="h-9 px-3 rounded-lg bg-[#101114] border border-[#F6F5F2]/8 text-xs text-[#D6D8DF] focus:border-[#F04452]/50 focus:outline-none"
            >
              <option value="All">Deadline: Any</option>
              <option value="Next 48 hrs">Next 48 hrs</option>
              <option value="This week">This week</option>
            </select>

            <select
              aria-label="Experience requirement"
              value={experience}
              onChange={(e) => setExperience(e.target.value as 'All' | ExperienceRequirement)}
              className="h-9 px-3 rounded-lg bg-[#101114] border border-[#F6F5F2]/8 text-xs text-[#D6D8DF] focus:border-[#F04452]/50 focus:outline-none"
            >
              <option value="All">Experience: Any</option>
              <option value="No experience needed">No experience needed</option>
              <option value="Beginner friendly">Beginner friendly</option>
              <option value="Some experience">Some experience</option>
            </select>
          </div>
        )}
      </div>

      {/* Results with varied card compositions */}
      {filteredGigs.length === 0 ? (
        <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-12 text-center space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
            No gigs match these filters
          </h2>
          <p className="text-sm text-[#A5A8B0]">
            Adjust your budget, category, or search term to explore available sample briefs.
          </p>
          <Button variant="secondary" size="sm" onClick={resetAll}>
            Reset filters
          </Button>
        </div>
      ) : (
        <div className="space-y-8">
          {leadItem && (
            <FeaturedGigCard
              gig={leadItem.gig}
              eyebrow="Top match for you"
              matchReason={leadItem.match.reason}
            />
          )}

          {regularItems.length > 0 && (
            <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {regularItems.map(({ gig, match }) => (
                <StaggerItem key={gig.id}>
                  <RegularGigCard
                    gig={gig}
                    matchReason={sortBy === 'Recommended' ? match.reason : undefined}
                  />
                </StaggerItem>
              ))}
            </StaggerGrid>
          )}

          {quickItems.length > 0 && (
            <section className="space-y-3.5">
              <h2 className="font-display text-lg font-bold text-[#F6F5F2]">
                Quick Gigs matching your view
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {quickItems.map(({ gig }) => (
                  <QuickGigCard key={gig.id} gig={gig} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </PageTransition>
  );
}
