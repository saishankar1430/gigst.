import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { RegularGigCard } from '../../components/cards/RegularGigCard';
import { ApplyGigModal } from '../../components/modals/ApplyGigModal';
import { ReportGigModal } from '../../components/modals/ReportGigModal';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { PageTransition } from '../../components/ui/MotionPrimitives';
import { VerificationBadge } from '../../components/ui/VerificationBadge';
import { useApp } from '../../context/AppContext';
import { computeGigMatch } from '../../utils/matching';
import { getShortStatusLabel } from '../../utils/status';

export function GigDetails() {
  const { id } = useParams<{ id: string }>();
  const {
    gigs,
    student,
    savedGigIds,
    toggleSaveGig,
    getApplicantsCount,
    getApplicationByGigId,
    getProviderReliability,
  } = useApp();

  const [applyOpen, setApplyOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const gig = gigs.find((item) => item.id === id);

  if (!gig) {
    return (
      <PageTransition className="py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#F6F5F2]">Gig not found</h1>
        <p className="text-sm text-[#A5A8B0]">
          This demonstration listing could not be found. Browse active sample gigs instead.
        </p>
        <Link to="/student/gigs">
          <Button variant="primary" size="md">
            Back to Explore Gigs
          </Button>
        </Link>
      </PageTransition>
    );
  }

  const isSaved = savedGigIds.includes(gig.id);
  const existingApp = getApplicationByGigId(gig.id);
  const applicants = getApplicantsCount(gig);
  const match = computeGigMatch(gig, student);

  const relatedGigs = gigs
    .filter((item) => item.id !== gig.id && (item.category === gig.category || item.beginnerFriendly))
    .slice(0, 3);

  return (
    <PageTransition className="space-y-8">
      <div>
        <Link
          to="/student/gigs"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Explore Gigs</span>
        </Link>
      </div>

      {/* Main split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <article className="lg:col-span-8 space-y-6">
          {/* Header block */}
          <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 overflow-hidden">
            {gig.mediaUrl && !imgFailed && (
              <div className="relative h-56 sm:h-72 w-full bg-[#101114] overflow-hidden">
                <img
                  src={gig.mediaUrl}
                  alt={gig.mediaAlt || gig.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#191B20] via-[#191B20]/30 to-transparent" />
              </div>
            )}

            <div className={`p-6 sm:p-8 ${gig.mediaUrl && !imgFailed ? '-mt-10 relative' : ''}`}>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A5A8B0] mb-3">
                <span className="text-[#F04452] font-semibold">{gig.category}</span>
                <span aria-hidden="true">·</span>
                <span>{gig.experienceLevel}</span>
                <span aria-hidden="true">·</span>
                <span>{gig.workMode}</span>
                {gig.beginnerFriendly && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#D6FF69] font-medium">Beginner-friendly</span>
                  </>
                )}
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F6F5F2] leading-tight">
                {gig.title}
              </h1>

              <p className="mt-3 text-xs font-medium text-[#48CBB4]">
                Why this matches you: {match.reason}
              </p>

              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-[#F6F5F2]/8">
                <div>
                  <div className="text-[11px] text-[#6E727D] mb-1">Payment</div>
                  <div className="font-mono font-tabular text-2xl font-semibold text-[#F6F5F2]">
                    {gig.budgetLabel}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#6E727D] mb-1">Deadline</div>
                  <div className="text-sm font-medium text-[#F6F5F2] inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#A5A8B0]" />
                    <span>{gig.deadlineLabel}</span>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#6E727D] mb-1">Work type</div>
                  <div className="text-sm font-medium text-[#F6F5F2]">{gig.workMode}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#6E727D] mb-1">Applicants</div>
                  <div className="font-mono font-tabular text-sm font-medium text-[#F6F5F2] inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-[#A5A8B0]" />
                    <span>{applicants} applied</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-6">
                <section>
                  <h2 className="font-display text-base font-semibold text-[#F6F5F2] mb-2">
                    Description
                  </h2>
                  <p className="text-sm leading-relaxed text-[#D6D8DF]">{gig.description}</p>
                </section>

                <section>
                  <h2 className="font-display text-base font-semibold text-[#F6F5F2] mb-3">
                    Exact deliverables
                  </h2>
                  <ul className="space-y-2.5">
                    {gig.deliverables.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm text-[#D6D8DF]">
                        <Check className="h-4 w-4 text-[#48CBB4] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-[#F6F5F2]/8">
                  <div>
                    <h2 className="font-display text-sm font-semibold text-[#F6F5F2] mb-2">
                      Required skills
                    </h2>
                    <div className="text-sm text-[#A5A8B0]">
                      {gig.requiredSkills.join(' · ')}
                    </div>
                  </div>
                  <div>
                    <h2 className="font-display text-sm font-semibold text-[#F6F5F2] mb-2">
                      Location &amp; turnaround
                    </h2>
                    <div className="text-sm text-[#A5A8B0] inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {gig.location} · {gig.turnaround}
                      </span>
                    </div>
                  </div>
                </section>

                <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-[#F6F5F2]/8">
                  <div>
                    <h2 className="font-display text-sm font-semibold text-[#F6F5F2] mb-1.5">
                      Application instructions
                    </h2>
                    <p className="text-xs leading-relaxed text-[#A5A8B0]">
                      {gig.applicationInstructions}
                    </p>
                  </div>
                  <div>
                    <h2 className="font-display text-sm font-semibold text-[#F6F5F2] mb-1.5 inline-flex items-center gap-1.5">
                      <RefreshCw className="h-3.5 w-3.5 text-[#A5A8B0]" />
                      <span>Revision policy</span>
                    </h2>
                    <p className="text-xs leading-relaxed text-[#A5A8B0]">{gig.revisionPolicy}</p>
                  </div>
                </section>
              </div>
            </div>
          </div>
        </article>

        {/* Right sticky action + provider + trust */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/10 p-6 space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-[#A5A8B0]">Fixed gig payout</span>
              <span className="font-mono font-tabular text-3xl font-semibold text-[#F6F5F2]">
                {gig.budgetLabel}
              </span>
            </div>
            <p className="text-xs text-[#6E727D]">
              {gig.spotsLeft} {gig.spotsLeft === 1 ? 'spot' : 'spots'} remaining · Prototype demo listing
            </p>

            {existingApp ? (
              <div className="space-y-2.5">
                <div className="rounded-xl bg-[#48C78E]/10 border border-[#48C78E]/30 px-4 py-3 text-xs text-[#48C78E] font-medium">
                  Applied · Status: {getShortStatusLabel(existingApp.status)}
                </div>
                <Link to="/student/work" className="block">
                  <Button variant="teal" size="md" className="w-full">
                    <span>Track in My Work</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            ) : gig.status === 'cancelled' ||
              gig.status === 'closed' ||
              gig.status === 'completed' ||
              gig.status === 'draft' ||
              gig.spotsLeft <= 0 ? (
              <div className="rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-4 py-3 text-xs text-[#A5A8B0]">
                {gig.status === 'cancelled'
                  ? 'This gig was cancelled and is no longer accepting applications.'
                  : gig.status === 'completed'
                    ? 'This gig has been completed.'
                    : gig.spotsLeft <= 0
                      ? 'All student spots have been filled.'
                      : 'Applications are currently closed for this gig.'}
              </div>
            ) : (
              <Button
                variant="primary"
                size="lg"
                className="w-full"
                onClick={() => setApplyOpen(true)}
              >
                <span>Apply for this gig</span>
                <ArrowUpRight className="h-4 w-4" />
              </Button>
            )}

            <Button
              variant="secondary"
              size="md"
              className="w-full"
              onClick={() => toggleSaveGig(gig.id, gig.title)}
            >
              <Bookmark
                className={`h-4 w-4 ${isSaved ? 'fill-[#D6FF69] text-[#D6FF69]' : ''}`}
              />
              <span>{isSaved ? 'Saved in bookmarks' : 'Save gig for later'}</span>
            </Button>

            {gig.squadAllowed !== false && !existingApp && gig.status === 'published' && (
              <Link to={`/student/squad?gig=${gig.id}`} className="block">
                <Button variant="outline" size="md" className="w-full">
                  <Users className="h-4 w-4 text-[#48CBB4]" />
                  <span>Team up with a Squad</span>
                </Button>
              </Link>
            )}

            <Link
              to={`/student/mentor?prompt=${encodeURIComponent(`Help me decide if "${gig.title}" (${gig.category}, ₹${gig.payment}) fits me and how to prepare my application.`)}`}
              className="flex items-center justify-center gap-1.5 w-full py-2 text-xs font-medium text-[#A5A8B0] hover:text-[#F04452] transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#F04452]" />
              <span>Ask AI Mentor about this gig</span>
            </Link>
          </div>

          {/* Provider reputation card */}
          <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-medium text-[#A5A8B0]">Posted by</div>
              <VerificationBadge status={gig.provider.verificationStatus} />
            </div>
            <div className="flex items-center gap-3">
              <Avatar
                src={gig.provider.avatarUrl}
                alt={gig.provider.brandName}
                initials={gig.provider.initials}
                size="lg"
                tone="brand"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-bold text-[#F6F5F2] truncate">
                  <span className="truncate">{gig.provider.brandName}</span>
                  {gig.provider.verified && (
                    <CheckCircle2 className="h-4 w-4 text-[#48CBB4] shrink-0" />
                  )}
                </div>
                <div className="text-xs text-[#A5A8B0]">
                  {gig.provider.name} · {gig.provider.providerType}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[#F6F5F2]/8 text-xs">
              <div>
                {gig.provider.rating !== null && gig.provider.reviewsCount > 0 ? (
                  <div className="font-mono font-tabular text-base font-semibold text-[#D6FF69] inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-[#D6FF69]" />
                    <span>{gig.provider.rating.toFixed(1)}</span>
                    <span className="text-[11px] font-sans font-normal text-[#A5A8B0]">
                      ({gig.provider.reviewsCount})
                    </span>
                  </div>
                ) : (
                  <div className="text-xs font-medium text-[#6E727D] py-1">
                    No reviews yet
                  </div>
                )}
                <div className="text-[#6E727D]">Reputation</div>
              </div>
              <div>
                <div className="font-mono font-tabular text-base font-semibold text-[#F6F5F2]">
                  {gig.provider.completedGigsCount}
                </div>
                <div className="text-[#6E727D]">Completed gigs</div>
              </div>
            </div>

            {(() => {
              const rel = getProviderReliability(gig.providerId);
              return rel ? (
                <div className="text-[11px] text-[#48CBB4]">{rel.label}</div>
              ) : null;
            })()}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F6F5F2]/6">
              <p className="text-[11px] text-[#A5A8B0]">{gig.provider.responseTime}</p>
              <Link
                to={`/student/providers/${gig.providerId}`}
                className="text-[11px] font-medium text-[#48CBB4] hover:underline shrink-0"
              >
                View profile
              </Link>
            </div>
          </div>

          {/* Trust & safety */}
          <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-5 space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#48CBB4]">
              <ShieldCheck className="h-4 w-4" />
              <span>Trust &amp; safety</span>
            </div>
            <p className="text-xs leading-relaxed text-[#A5A8B0]">{gig.trustSafetyNote}</p>
            <ul className="text-[11px] text-[#A5A8B0] space-y-1.5 border-t border-[#F6F5F2]/8 pt-2.5">
              <li>• Zero application fees — never pay to apply.</li>
              <li>• Simulated payouts only — no escrow or live bank transfer is claimed.</li>
              <li>• Cancellations &amp; scope disputes are logged via the report tool below.</li>
            </ul>
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F48A93] hover:text-[#F04452] hover:underline pt-1 cursor-pointer"
            >
              <Flag className="h-3.5 w-3.5" />
              <span>Report suspicious gig</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Related gigs */}
      {relatedGigs.length > 0 && (
        <section className="space-y-4 pt-4">
          <h2 className="font-display text-xl font-bold text-[#F6F5F2]">
            Similar gigs to explore
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {relatedGigs.map((item) => (
              <RegularGigCard key={item.id} gig={item} />
            ))}
          </div>
        </section>
      )}

      <ApplyGigModal gig={gig} open={applyOpen} onClose={() => setApplyOpen(false)} />
      <ReportGigModal
        open={reportOpen}
        gigId={gig.id}
        gigTitle={gig.title}
        providerId={gig.providerId}
        onClose={() => setReportOpen(false)}
      />
    </PageTransition>
  );
}
