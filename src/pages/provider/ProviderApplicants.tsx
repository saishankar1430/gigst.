import { getApplicationStatusMeta } from '../../utils/status';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  CheckCircle2,
  Columns2,
  ExternalLink,
  Search,
  Star,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { PageTransition, STUDIO_EASE } from '../../components/ui/MotionPrimitives';
import { SkillEvidenceBadge } from '../../components/ui/SkillEvidenceBadge';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import {
  fetchSquadMembersForSquad,
  providerRejectSquad,
  providerSelectSquad,
  subscribeProviderSquads,
  type FSSquad,
  type FSSquadMember,
} from '../../services/squadService';
import type { ApplicationRecord, StudentRecord } from '../../types/gigst';

type EnrichedApplicant = {
  app: ApplicationRecord;
  name: string;
  initials: string;
  avatarUrl?: string;
  college: string;
  course: string;
  year: string;
  availabilityLabel: string;
  completedGigsCount: number;
  rating: number | null;
  reviewsCount: number;
  skills: StudentRecord['skills'];
  portfolioLinks: StudentRecord['portfolioLinks'];
  bio?: string;
  gigStudentsRequired: number;
  gigSelectedCount: number;
};

export function ProviderApplicants() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialGig = searchParams.get('gig') || 'all';

  const { user, providerProfile } = useAuth();
  const {
    applications,
    gigs,
    getStudentById,
    getSelectedCountForGig,
    toggleShortlistApplicant,
    rejectApplicant,
    selectApplicant,
    pushToast,
  } = useApp();

  const [providerSquads, setProviderSquads] = useState<FSSquad[]>([]);
  const [squadMembersMap, setSquadMembersMap] = useState<Record<string, FSSquadMember[]>>({});
  const [squadBusyId, setSquadBusyId] = useState<string | null>(null);

  const loadSquadMembers = useCallback(async (list: FSSquad[]) => {
    const entries = await Promise.all(
      list.map(async (sq) => [sq.id, await fetchSquadMembersForSquad(sq)] as const),
    );
    const map: Record<string, FSSquadMember[]> = {};
    for (const [id, members] of entries) map[id] = members;
    setSquadMembersMap(map);
  }, []);

  useEffect(() => {
    if (!user) return;
    return subscribeProviderSquads(user.uid, (list) => {
      const relevant = list.filter((s) =>
        ['applied', 'selected', 'in_progress', 'completed', 'rejected'].includes(s.status),
      );
      setProviderSquads(relevant);
      void loadSquadMembers(relevant);
    });
  }, [loadSquadMembers, user]);

  const handleSelectSquad = async (sq: FSSquad) => {
    const members = squadMembersMap[sq.id] || [];
    setSquadBusyId(sq.id);
    try {
      await providerSelectSquad({
        squad: sq,
        members,
        providerName: providerProfile?.brandName || user?.displayName || 'Gig Provider',
      });
      pushToast(
        `Squad selected: ${sq.name}`,
        'Agreed payment shares are now locked and marked On hold until both members submit.',
        'teal',
      );
    } catch (err) {
      pushToast('Selection failed', err instanceof Error ? err.message : 'Try again.', 'brand');
    } finally {
      setSquadBusyId(null);
    }
  };

  const handleRejectSquad = async (sq: FSSquad) => {
    const members = squadMembersMap[sq.id] || [];
    setSquadBusyId(sq.id);
    try {
      await providerRejectSquad(sq, members);
      pushToast('Squad declined', `Notified members of "${sq.name}".`, 'teal');
    } catch (err) {
      pushToast('Decline failed', err instanceof Error ? err.message : 'Try again.', 'brand');
    } finally {
      setSquadBusyId(null);
    }
  };

  const [gigFilter, setGigFilter] = useState<string>(initialGig);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [shortlistedOnly, setShortlistedOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [profileTarget, setProfileTarget] = useState<EnrichedApplicant | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const enriched = useMemo<EnrichedApplicant[]>(() => {
    return applications.map((app) => {
      const liveStudent = getStudentById(app.studentId);
      const snap = app.studentSnapshot;
      const gig = gigs.find((g) => g.id === app.gigId);
      return {
        app,
        name: snap?.name || liveStudent?.name || 'Student applicant',
        initials: snap?.initials || liveStudent?.initials || 'ST',
        avatarUrl: snap?.avatarUrl || liveStudent?.avatarUrl,
        college: snap?.college || liveStudent?.college || 'College not listed',
        course: snap?.course || liveStudent?.course || '',
        year: snap?.year || liveStudent?.year || '',
        availabilityLabel:
          snap?.availabilityLabel ||
          (liveStudent
            ? `${liveStudent.availability.hoursPerWeek} / week · ${liveStudent.availability.workMode}`
            : 'Flexible'),
        completedGigsCount: liveStudent?.completedGigsCount ?? snap?.completedGigsCount ?? 0,
        rating: liveStudent?.rating ?? snap?.rating ?? null,
        reviewsCount: liveStudent?.reviewsCount ?? snap?.reviewsCount ?? 0,
        skills: liveStudent?.skills || snap?.skills || [],
        portfolioLinks: liveStudent?.portfolioLinks || snap?.portfolioLinks || [],
        bio: liveStudent?.bio,
        gigStudentsRequired: gig?.studentsRequired ?? 1,
        gigSelectedCount: getSelectedCountForGig(app.gigId),
      };
    });
  }, [applications, getSelectedCountForGig, getStudentById, gigs]);

  const filtered = useMemo(() => {
    return enriched.filter((item) => {
      if (gigFilter !== 'all' && item.app.gigId !== gigFilter) return false;
      if (statusFilter !== 'all' && item.app.status !== statusFilter) return false;
      if (shortlistedOnly && !item.app.shortlisted) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = [
          item.name,
          item.college,
          item.course,
          item.app.gigTitle,
          item.app.intro,
          ...item.skills.map((s) => s.name),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enriched, gigFilter, query, shortlistedOnly, statusFilter]);

  const compareItems = enriched.filter((e) => compareIds.includes(e.app.id));

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  return (
    <PageTransition className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F6F5F2]">
            Applicants
          </h1>
          <p className="text-sm text-[#A5A8B0] mt-1">
            Compare applicants by completed work, skills, and sample links.
          </p>
        </div>

        {compareIds.length >= 2 && (
          <Button variant="secondary" size="sm" onClick={() => setCompareOpen(true)}>
            <Columns2 className="h-4 w-4" />
            <span>Compare ({compareIds.length})</span>
          </Button>
        )}
      </div>

      {/* Filters bar */}
      <div className="rounded-2xl bg-[#16181D] border border-[#F6F5F2]/8 p-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-4 relative">
          <Search className="h-4 w-4 text-[#737781] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, skill, or gig..."
            className="w-full h-10 rounded-full bg-[#101114] border border-[#F6F5F2]/10 pl-9 pr-3 text-xs sm:text-sm text-[#F6F5F2] placeholder:text-[#737781]"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={gigFilter}
            onChange={(e) => {
              setGigFilter(e.target.value);
              if (e.target.value === 'all') setSearchParams({});
              else setSearchParams({ gig: e.target.value });
            }}
            className="w-full h-10 rounded-full bg-[#101114] border border-[#F6F5F2]/10 px-3.5 text-xs sm:text-sm text-[#F6F5F2]"
          >
            <option value="all">All gigs ({applications.length})</option>
            {gigs
              .filter((g) => g.status !== 'draft')
              .map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full h-10 rounded-full bg-[#101114] border border-[#F6F5F2]/10 px-3.5 text-xs sm:text-sm text-[#F6F5F2]"
          >
            <option value="all">All statuses</option>
            <option value="Applied">Applied</option>
            <option value="Selected">Selected</option>
            <option value="Submitted">Submitted</option>
            <option value="Revision Requested">Revision requested</option>
            <option value="Approved">Approved</option>
            <option value="Paid">Paid (simulated)</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShortlistedOnly((prev) => !prev)}
          className={`md:col-span-2 h-10 rounded-full border text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            shortlistedOnly
              ? 'bg-[#F5B441]/12 border-[#F5B441]/35 text-[#F5B441]'
              : 'bg-[#101114] border-[#F6F5F2]/10 text-[#A5A8B0] hover:text-[#F6F5F2]'
          }`}
        >
          <Bookmark className="h-3.5 w-3.5" />
          <span>Shortlisted</span>
        </button>
      </div>

      {/* Squad Applications (from Firestore) */}
      {providerSquads.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#48CBB4]" />
            <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
              Squad applications ({providerSquads.length})
            </h2>
          </div>
          <div className="grid lg:grid-cols-2 gap-4">
            {providerSquads
              .filter((sq) => gigFilter === 'all' || sq.gigId === gigFilter)
              .map((sq) => {
                const members = squadMembersMap[sq.id] || [];
                const canDecide = sq.status === 'applied';
                return (
                  <article
                    key={sq.id}
                    className="rounded-2xl bg-[#191B20] border border-[#48CBB4]/25 p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-bold text-[#F6F5F2] truncate">
                            {sq.name}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full bg-[#48CBB4]/12 border border-[#48CBB4]/30 text-[11px] font-semibold text-[#48CBB4]">
                            2-Person Squad
                          </span>
                        </div>
                        <p className="text-xs text-[#A5A8B0] mt-0.5 truncate">
                          {sq.gigTitle} · Due {sq.deadlineLabel}
                        </p>
                      </div>
                      <span className="font-display font-tabular text-base font-bold text-[#F6F5F2] shrink-0">
                        ₹{sq.totalBudget.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {members.map((m) => (
                        <div
                          key={m.id}
                          className="rounded-xl bg-[#101114] border border-[#F6F5F2]/8 p-3 flex items-start justify-between gap-3"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar src={m.avatarUrl} alt={m.name} initials={m.initials} size="sm" tone="teal" />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#F6F5F2] truncate">
                                {m.name} · <span className="text-[#48CBB4]">{m.roleTitle}</span>
                              </div>
                              <div className="text-[11px] text-[#A5A8B0] truncate">{m.responsibility}</div>
                            </div>
                          </div>
                          <span className="font-mono text-xs font-semibold text-[#F6F5F2] shrink-0">
                            ₹{m.shareAmount.toLocaleString('en-IN')}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F6F5F2]/8">
                      <span className="text-xs capitalize text-[#A5A8B0]">
                        Status: <span className="text-[#F6F5F2] font-medium">{sq.status.replace(/_/g, ' ')}</span>
                      </span>
                      {canDecide && (
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={squadBusyId === sq.id}
                            onClick={() => handleRejectSquad(sq)}
                          >
                            <UserX className="h-3.5 w-3.5" />
                            <span>Decline</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="primary"
                            disabled={squadBusyId === sq.id}
                            onClick={() => handleSelectSquad(sq)}
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            <span>Select squad</span>
                          </Button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
          </div>
        </section>
      )}

      {/* Applicant cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#16181D] border border-[#F6F5F2]/8 p-10 text-center space-y-3">
          <p className="text-sm text-[#A5A8B0]">No applicants match your current filters.</p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setQuery('');
              setGigFilter('all');
              setStatusFilter('all');
              setShortlistedOnly(false);
              setSearchParams({});
            }}
          >
            Reset filters
          </Button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const { app } = item;
            const statusMeta = getApplicationStatusMeta(app.status, {
              shortlisted: app.shortlisted,
              context: 'provider',
            });
            const isAlreadySelected = [
              'Selected',
              'In Progress',
              'Submitted',
              'Revision Requested',
              'Approved',
              'Paid',
            ].includes(app.status);
            const isRejected = app.status === 'Rejected';
            const inCompare = compareIds.includes(app.id);
            const gigFull = item.gigSelectedCount >= item.gigStudentsRequired;

            return (
              <article
                key={app.id}
                className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {/* Identity + single status badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        src={item.avatarUrl}
                        alt={item.name}
                        initials={item.initials}
                        size="md"
                        tone="brand"
                      />
                      <div className="min-w-0">
                        <h2 className="font-display text-base font-semibold text-[#F6F5F2] truncate">
                          {item.name}
                        </h2>
                        <p className="text-xs text-[#A5A8B0] truncate">
                          {item.college} · {app.gigTitle}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold shrink-0 ${statusMeta.pillClass}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} />
                      {statusMeta.label}
                    </span>
                  </div>

                  {/* Single concise proof summary line */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#D6D8DF]">
                    <span>
                      {item.completedGigsCount} completed
                    </span>
                    <span className="text-[#737781]">·</span>
                    {item.rating !== null && item.reviewsCount > 0 ? (
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3 w-3 fill-[#F5B441] text-[#F5B441]" />
                        {item.rating.toFixed(1)} ({item.reviewsCount})
                      </span>
                    ) : (
                      <span className="text-[#A5A8B0]">No reviews yet</span>
                    )}
                    <span className="text-[#737781]">·</span>
                    <span className="text-[#A5A8B0] truncate">{item.availabilityLabel}</span>
                  </div>

                  {/* Short 2-line pitch */}
                  <p className="text-xs sm:text-[13px] text-[#A5A8B0] leading-relaxed line-clamp-2">
                    {app.intro}
                  </p>

                  {app.portfolioLink && (
                    <a
                      href={app.portfolioLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-[#48CBB4] hover:underline"
                    >
                      <span>View sample link</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                {/* Restrained action bar */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#F6F5F2]/8">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setProfileTarget(item)}
                  >
                    View profile
                  </Button>

                  <button
                    type="button"
                    onClick={() => toggleCompare(app.id)}
                    aria-label={inCompare ? 'Remove from compare' : 'Add to compare'}
                    className={`h-8 px-2.5 rounded-full text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      inCompare
                        ? 'text-[#48CBB4] bg-[#48CBB4]/10'
                        : 'text-[#A5A8B0] hover:text-[#F6F5F2]'
                    }`}
                  >
                    <Columns2 className="h-3.5 w-3.5" />
                    <span>{inCompare ? 'Added' : 'Compare'}</span>
                  </button>

                  {!isAlreadySelected && !isRejected && (
                    <>
                      <button
                        type="button"
                        onClick={() => toggleShortlistApplicant(app.id)}
                        aria-label={app.shortlisted ? 'Remove shortlist' : 'Shortlist applicant'}
                        className={`h-8 w-8 rounded-full inline-flex items-center justify-center cursor-pointer transition-colors ${
                          app.shortlisted
                            ? 'text-[#F5B441] bg-[#F5B441]/12'
                            : 'text-[#A5A8B0] hover:text-[#F6F5F2]'
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => rejectApplicant(app.id)}
                        aria-label="Reject applicant"
                        className="h-8 px-2 rounded-full text-xs text-[#A5A8B0] hover:text-[#F04452] inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <UserX className="h-3.5 w-3.5" />
                        <span>Reject</span>
                      </button>

                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        className="ml-auto"
                        disabled={gigFull}
                        onClick={() => selectApplicant(app.id)}
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>{gigFull ? 'Cap reached' : 'Select'}</span>
                      </Button>
                    </>
                  )}

                  {isAlreadySelected && (
                    <span className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#48C78E]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{statusMeta.label}</span>
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full Student Profile Modal */}
      <AnimatePresence>
        {profileTarget && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setProfileTarget(null)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: STUDIO_EASE }}
              className="relative z-10 w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[#191B20] border border-[#F6F5F2]/12 shadow-2xl p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#F6F5F2]/8">
                <div className="flex items-center gap-3">
                  <Avatar
                    src={profileTarget.avatarUrl}
                    alt={profileTarget.name}
                    initials={profileTarget.initials}
                    size="lg"
                    tone="brand"
                  />
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#F6F5F2]">
                      {profileTarget.name}
                    </h2>
                    <p className="text-xs text-[#A5A8B0]">
                      {profileTarget.college} · {profileTarget.course} {profileTarget.year}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setProfileTarget(null)}
                  className="h-9 w-9 rounded-lg inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {profileTarget.bio && (
                <p className="text-sm text-[#A5A8B0] leading-relaxed">{profileTarget.bio}</p>
              )}

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#F6F5F2]">Application pitch</h3>
                <p className="text-sm text-[#F6F5F2]/90 bg-[#101114] border border-[#F6F5F2]/8 rounded-xl p-3.5 leading-relaxed">
                  {profileTarget.app.intro}
                </p>
                {profileTarget.app.suitability && (
                  <p className="text-xs text-[#A5A8B0] leading-relaxed">
                    <span className="font-medium text-[#F6F5F2]">Why they fit:</span>{' '}
                    {profileTarget.app.suitability}
                  </p>
                )}
              </div>

              {Object.keys(profileTarget.app.answers).length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[#F6F5F2]">Screening answers</h3>
                  <div className="space-y-2">
                    {Object.entries(profileTarget.app.answers).map(([k, v]) => (
                      <div key={k} className="rounded-xl bg-[#101114] border border-[#F6F5F2]/6 p-3">
                        <div className="text-[11px] text-[#6E727D]">Question</div>
                        <div className="text-xs text-[#F6F5F2] mt-0.5">{v || 'No answer provided'}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#F6F5F2]">Skills & evidence</h3>
                <div className="flex flex-wrap gap-2">
                  {profileTarget.skills.map((sk) => (
                    <div
                      key={sk.id}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#101114] border border-[#F6F5F2]/8 px-2.5 py-1.5 text-xs"
                    >
                      <span className="text-[#F6F5F2]">{sk.name}</span>
                      <SkillEvidenceBadge evidence={sk.evidence} compact />
                    </div>
                  ))}
                </div>
              </div>

              {profileTarget.portfolioLinks.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[#F6F5F2]">Portfolio links</h3>
                  <div className="space-y-1.5">
                    {profileTarget.portfolioLinks.map((pl) => (
                      <a
                        key={pl.id}
                        href={pl.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-xl bg-[#101114] border border-[#F6F5F2]/8 px-3.5 py-2.5 text-xs text-[#48CBB4] hover:border-[#48CBB4]/40"
                      >
                        <span>{pl.label}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Side-by-side Compare Modal */}
      <AnimatePresence>
        {compareOpen && compareItems.length >= 2 && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCompareOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: STUDIO_EASE }}
              className="relative z-10 w-full max-w-4xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[#191B20] border border-[#F6F5F2]/12 shadow-2xl p-6 space-y-5"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#F6F5F2]/8">
                <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
                  Compare applicants ({compareItems.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setCompareOpen(false)}
                  className="h-9 w-9 rounded-lg inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className={`grid gap-4 ${compareItems.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
                {compareItems.map((item) => (
                  <div
                    key={item.app.id}
                    className="rounded-xl bg-[#101114] border border-[#F6F5F2]/8 p-4 space-y-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <Avatar
                        src={item.avatarUrl}
                        alt={item.name}
                        initials={item.initials}
                        size="sm"
                        tone="brand"
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#F6F5F2] truncate">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-[#A5A8B0] truncate">{item.college}</div>
                      </div>
                    </div>
                    <div className="space-y-2 text-xs pt-2 border-t border-[#F6F5F2]/8">
                      <div className="flex justify-between">
                        <span className="text-[#6E727D]">Completed gigs</span>
                        <span className="font-mono text-[#F6F5F2]">{item.completedGigsCount}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6E727D]">Rating</span>
                        <span className="text-[#F6F5F2]">
                          {item.rating !== null && item.reviewsCount > 0
                            ? `${item.rating.toFixed(1)} (${item.reviewsCount})`
                            : 'No reviews yet'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6E727D]">Availability</span>
                        <span className="text-[#F6F5F2] text-right">{item.availabilityLabel}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6E727D]">Verified skills</span>
                        <span className="font-mono text-[#48CBB4]">
                          {item.skills.filter((s) => s.evidence === 'verified').length}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#6E727D]">Portfolio links</span>
                        <span className="font-mono text-[#D6FF69]">{item.portfolioLinks.length}</span>
                      </div>
                    </div>
                    <p className="text-xs text-[#A5A8B0] line-clamp-3 pt-2 border-t border-[#F6F5F2]/8">
                      {item.app.intro}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
