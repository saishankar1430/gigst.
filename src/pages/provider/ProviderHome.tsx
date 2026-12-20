import { ArrowRight, ChevronDown, FileCheck2, PlusSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { PageTransition } from '../../components/ui/MotionPrimitives';
import { useApp } from '../../context/AppContext';
import { getApplicationStatusMeta } from '../../utils/status';

export function ProviderHome() {
  const {
    activeProvider,
    providerStats,
    gigs,
    applications,
    activeWork,
    activityFeed,
    getStudentById,
    getSelectedCountForGig,
  } = useApp();

  const awaitingWork = activeWork.filter((w) => w.status === 'Submitted');
  const recentApps = applications.slice(0, 4);
  const liveGigs = gigs
    .filter((g) => g.status === 'published' || g.status === 'in_progress')
    .slice(0, 4);
  const recentActivity = activityFeed.slice(0, 5);

  return (
    <PageTransition className="space-y-8">
      {/* Focused Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#F6F5F2]">
            {activeProvider.brandName}
          </h1>
          <p className="text-sm text-[#A5A8B0] mt-1">
            Post scoped student gigs, select applicants, and review deliverables.
          </p>
        </div>

        <Link to="/provider/create" className="shrink-0">
          <Button variant="primary" size="md">
            <PlusSquare className="h-4 w-4" />
            <span>Create a gig</span>
          </Button>
        </Link>
      </header>

      {/* Onboarding reminder if skipped */}
      {!activeProvider.onboardingCompleted && (
        <div className="rounded-2xl bg-[#16181D] border border-[#F5B441]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[#F6F5F2]">
            Complete your provider profile so students know who they are working with.
          </p>
          <Link to="/provider/onboarding" className="shrink-0">
            <Button variant="secondary" size="sm">
              Finish setup
            </Button>
          </Link>
        </div>
      )}

      {/* Priority callout when submissions wait for review */}
      {awaitingWork.length > 0 && (
        <section className="rounded-2xl bg-[#191B20] border border-[#F5B441]/35 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#F6F5F2] inline-flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-[#F5B441]" />
              <span>{awaitingWork.length} {awaitingWork.length === 1 ? 'submission' : 'submissions'} awaiting review</span>
            </h2>
            <Link
              to="/provider/active-work"
              className="text-xs font-medium text-[#F5B441] hover:underline inline-flex items-center gap-1"
            >
              <span>Review now</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            {awaitingWork.map((item) => (
              <Link
                key={item.id}
                to="/provider/active-work"
                className="rounded-xl bg-[#101114] border border-[#F6F5F2]/8 hover:border-[#F5B441]/40 p-3.5 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    src={item.studentAvatarUrl}
                    alt={item.studentName}
                    initials={item.studentInitials}
                    size="sm"
                    tone="brand"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#F6F5F2] truncate">
                      {item.gigTitle}
                    </div>
                    <div className="text-xs text-[#A5A8B0] truncate">
                      {item.studentName} · Submitted {item.updatedAt}
                    </div>
                  </div>
                </div>
                <span className="font-display font-tabular text-xs font-semibold text-[#F6F5F2] shrink-0">
                  ₹{item.payment.toLocaleString('en-IN')}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Compact 4-Metric Strip */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {[
          { label: 'Active gigs', value: providerStats.activeGigs, color: 'text-[#F6F5F2]' },
          { label: 'Applications', value: providerStats.totalApplications, color: 'text-[#F6F5F2]' },
          {
            label: 'Awaiting review',
            value: providerStats.awaitingReview,
            color: providerStats.awaitingReview > 0 ? 'text-[#F5B441]' : 'text-[#F6F5F2]',
          },
          { label: 'Completed', value: providerStats.completedGigs, color: 'text-[#48C78E]' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl bg-[#16181D] border border-[#F6F5F2]/8 px-5 py-4"
          >
            <div className={`font-display font-tabular text-2xl sm:text-3xl font-bold ${stat.color}`}>
              {stat.value}
            </div>
            <div className="text-xs text-[#A5A8B0] mt-1">{stat.label}</div>
          </div>
        ))}
      </section>

      {/* Main 2-column workspace */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#F6F5F2]">
              Recent applicants
            </h2>
            <Link
              to="/provider/applicants"
              className="text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2] inline-flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentApps.length === 0 ? (
            <div className="rounded-2xl bg-[#16181D] border border-[#F6F5F2]/8 p-8 text-center text-sm text-[#A5A8B0]">
              No applications yet. Publish a gig to start hearing from students.
            </div>
          ) : (
            <div className="rounded-2xl bg-[#16181D] border border-[#F6F5F2]/8 divide-y divide-[#F6F5F2]/6">
              {recentApps.map((app) => {
                const st = getStudentById(app.studentId);
                const name = app.studentSnapshot?.name || st?.name || 'Student';
                const initials = app.studentSnapshot?.initials || st?.initials || 'ST';
                const avatar = app.studentSnapshot?.avatarUrl || st?.avatarUrl;
                const meta = getApplicationStatusMeta(app.status, {
                  shortlisted: app.shortlisted,
                  context: 'provider',
                });
                return (
                  <Link
                    key={app.id}
                    to={`/provider/applicants?gig=${app.gigId}`}
                    className="p-4 flex items-center justify-between gap-4 hover:bg-[#1E2027] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={avatar} alt={name} initials={initials} size="sm" tone="brand" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#F6F5F2] truncate">{name}</div>
                        <div className="text-xs text-[#A5A8B0] truncate">{app.gigTitle}</div>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-medium shrink-0 ${meta.pillClass}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                      {meta.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#F6F5F2]">
              Live gigs
            </h2>
            <Link
              to="/provider/gigs"
              className="text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2] inline-flex items-center gap-1"
            >
              <span>Manage</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {liveGigs.length === 0 ? (
              <div className="rounded-2xl bg-[#16181D] border border-[#F6F5F2]/8 p-8 text-center text-sm text-[#A5A8B0]">
                No live gigs yet.
              </div>
            ) : (
              liveGigs.map((gig) => {
                const appCount = applications.filter((a) => a.gigId === gig.id).length;
                const selectedCount = getSelectedCountForGig(gig.id);
                return (
                  <Link
                    key={gig.id}
                    to={`/provider/applicants?gig=${gig.id}`}
                    className="block rounded-2xl bg-[#16181D] border border-[#F6F5F2]/8 hover:border-[#F6F5F2]/20 p-4 space-y-2 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-sm font-semibold text-[#F6F5F2] line-clamp-1">
                        {gig.title}
                      </h3>
                      <span className="font-display font-tabular text-sm font-bold text-[#48C78E] shrink-0">
                        ₹{gig.payment.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#A5A8B0]">
                      <span>{appCount} applied</span>
                      <span>
                        {selectedCount}/{gig.studentsRequired} selected
                      </span>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Progressive disclosure for activity log */}
      {recentActivity.length > 0 && (
        <details className="group rounded-2xl bg-[#16181D] border border-[#F6F5F2]/8 px-5 py-4">
          <summary className="list-none flex items-center justify-between gap-3 cursor-pointer">
            <span className="font-display text-sm font-semibold text-[#F6F5F2]">
              Recent activity ({recentActivity.length})
            </span>
            <ChevronDown className="h-4 w-4 text-[#A5A8B0] transition-transform duration-200 group-open:rotate-180" />
          </summary>
          <div className="mt-4 pt-3 border-t border-[#F6F5F2]/8 divide-y divide-[#F6F5F2]/6">
            {recentActivity.map((entry) => (
              <div key={entry.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                <div>
                  <span className="font-medium text-[#F6F5F2]">{entry.title}</span>
                  <span className="text-[#A5A8B0]"> · {entry.context}</span>
                </div>
                <span className="text-[#737781] shrink-0">{entry.timestamp}</span>
              </div>
            ))}
          </div>
        </details>
      )}
    </PageTransition>
  );
}
