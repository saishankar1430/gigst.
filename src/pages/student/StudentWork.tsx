import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApplicationStatusCard } from '../../components/cards/ApplicationStatusCard';
import { ReviewModal } from '../../components/modals/ReviewModal';
import { WorkSubmissionDrawer } from '../../components/modals/WorkSubmissionDrawer';
import { Button } from '../../components/ui/Button';
import { PageTransition, StaggerGrid, StaggerItem } from '../../components/ui/MotionPrimitives';
import { useApp } from '../../context/AppContext';
import type { ApplicationRecord } from '../../types/gigst';
import { formatINR } from '../../utils/matching';
import { isStudentActionRequired } from '../../utils/status';

type WorkTab = 'All' | 'Needs action' | 'In review' | 'Completed';

const WORK_TABS: WorkTab[] = ['All', 'Needs action', 'In review', 'Completed'];

function matchesTab(app: ApplicationRecord, tab: WorkTab): boolean {
  if (tab === 'All') return true;
  if (tab === 'Needs action') return isStudentActionRequired(app);
  if (tab === 'In review') return app.status === 'Applied' || app.status === 'Submitted';
  return app.status === 'Approved' || app.status === 'Paid' || app.status === 'Rejected';
}

export function StudentWork() {
  const { applications: allApplications, student, reviews } = useApp();
  const navigate = useNavigate();

  const applications = useMemo(
    () => allApplications.filter((a) => a.studentId === student.id),
    [allApplications, student.id],
  );

  const [activeTab, setActiveTab] = useState<WorkTab>('All');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [reviewApp, setReviewApp] = useState<ApplicationRecord | null>(null);

  const visible = useMemo(
    () => applications.filter((item) => matchesTab(item, activeTab)),
    [applications, activeTab],
  );

  const activeApp = useMemo(
    () => applications.find((a) => a.id === selectedAppId) || null,
    [applications, selectedAppId],
  );

  const counts = useMemo<Record<WorkTab, number>>(
    () => ({
      All: applications.length,
      'Needs action': applications.filter((a) => matchesTab(a, 'Needs action')).length,
      'In review': applications.filter((a) => matchesTab(a, 'In review')).length,
      Completed: applications.filter((a) => matchesTab(a, 'Completed')).length,
    }),
    [applications],
  );

  const activePipelineValue = applications
    .filter((a) =>
      ['Selected', 'In Progress', 'Submitted', 'Revision Requested', 'Approved'].includes(
        a.status,
      ),
    )
    .reduce((sum, a) => sum + a.payment, 0);

  return (
    <PageTransition className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F6F5F2]">
            My Work
          </h1>
          <p className="text-sm text-[#A5A8B0] mt-1">
            Track applications, submit deliverables, and respond to revisions.
          </p>
        </div>

        <div className="flex items-center gap-6 shrink-0">
          <div>
            <div className="font-display font-tabular text-xl font-bold text-[#F6F5F2]">
              {counts['Needs action']}
            </div>
            <div className="text-[11px] text-[#F5B441]">Needs action</div>
          </div>
          <div>
            <div className="font-display font-tabular text-xl font-bold text-[#48C78E]">
              {formatINR(activePipelineValue)}
            </div>
            <div className="text-[11px] text-[#A5A8B0]">In progress value</div>
          </div>
        </div>
      </div>

      {/* 4 clear grouped tabs */}
      <div
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
        role="tablist"
        aria-label="Work status tabs"
      >
        {WORK_TABS.map((tab) => {
          const active = activeTab === tab;
          const count = counts[tab];
          const isAlert = tab === 'Needs action' && count > 0;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab)}
              className={`px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border transition-colors inline-flex items-center gap-2 ${
                active
                  ? 'bg-[#22252B] text-[#F6F5F2] border-[#F6F5F2]/22'
                  : 'bg-[#16181D] text-[#A5A8B0] border-[#F6F5F2]/8 hover:text-[#F6F5F2]'
              }`}
            >
              <span>{tab}</span>
              <span
                className={`font-display font-tabular text-[11px] ${
                  isAlert ? 'text-[#F5B441] font-semibold' : 'text-[#737781]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {visible.length > 0 ? (
        <StaggerGrid className="space-y-4">
          {visible.map((application) => (
            <StaggerItem key={application.id}>
              <ApplicationStatusCard
                application={application}
                onOpenDetails={(item) => navigate(`/student/gigs/${item.gigId}`)}
                onOpenSubmission={(item) => setSelectedAppId(item.id)}
                onRateProvider={(item) => setReviewApp(item)}
                alreadyReviewed={reviews.some(
                  (r) =>
                    r.applicationId === application.id &&
                    r.direction === 'student_to_provider',
                )}
              />
            </StaggerItem>
          ))}
        </StaggerGrid>
      ) : (
        <div className="rounded-2xl bg-[#16181D] border border-[#F6F5F2]/8 p-12 text-center space-y-3">
          <h2 className="font-display text-base font-semibold text-[#F6F5F2]">
            {activeTab === 'All' ? 'No applications yet' : `Nothing in ${activeTab}`}
          </h2>
          <p className="text-xs text-[#A5A8B0]">
            {activeTab === 'All'
              ? 'Apply to a short-term gig to track progress and submit work here.'
              : 'Switch tabs to view your other applications or find a new gig.'}
          </p>
          <div className="pt-2 flex items-center justify-center gap-2.5">
            {activeTab !== 'All' && (
              <Button variant="secondary" size="sm" onClick={() => setActiveTab('All')}>
                View all
              </Button>
            )}
            <Link to="/student/gigs">
              <Button variant="primary" size="sm">
                Explore gigs
              </Button>
            </Link>
          </div>
        </div>
      )}

      <WorkSubmissionDrawer
        application={activeApp}
        onClose={() => setSelectedAppId(null)}
      />

      {reviewApp && (
        <ReviewModal
          open={Boolean(reviewApp)}
          onClose={() => setReviewApp(null)}
          direction="student_to_provider"
          applicationId={reviewApp.id}
          gigTitle={reviewApp.gigTitle}
          targetName={reviewApp.providerName}
          payout={reviewApp.payment}
        />
      )}
    </PageTransition>
  );
}
