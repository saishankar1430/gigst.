import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Calendar,
  ExternalLink,
  Pencil,
  PlusSquare,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { PageTransition, STUDIO_EASE } from '../../components/ui/MotionPrimitives';
import { useApp } from '../../context/AppContext';
import type { Gig } from '../../types/gigst';

type TabId =
  | 'drafts'
  | 'published'
  | 'applications'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'drafts', label: 'Drafts' },
  { id: 'published', label: 'Published' },
  { id: 'applications', label: 'Applications' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

export function ProviderGigs() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabId) || 'published';
  const [activeTab, setActiveTab] = useState<TabId>(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'published',
  );
  const [cancelTarget, setCancelTarget] = useState<Gig | null>(null);

  const { gigs, applications, getSelectedCountForGig, updateGigStatus } = useApp();

  const grouped = useMemo(() => {
    const map: Record<TabId, Gig[]> = {
      drafts: [],
      published: [],
      applications: [],
      in_progress: [],
      completed: [],
      cancelled: [],
    };
    gigs.forEach((gig) => {
      const appCount = applications.filter((a) => a.gigId === gig.id).length;
      if (gig.status === 'draft') map.drafts.push(gig);
      else if (gig.status === 'published' || gig.status === 'closed') {
        map.published.push(gig);
        if (appCount > 0) map.applications.push(gig);
      } else if (gig.status === 'in_progress') {
        map.in_progress.push(gig);
        if (appCount > 0) map.applications.push(gig);
      } else if (gig.status === 'completed') map.completed.push(gig);
      else if (gig.status === 'cancelled') map.cancelled.push(gig);
    });
    return map;
  }, [applications, gigs]);

  const handleTab = (id: TabId) => {
    setActiveTab(id);
    setSearchParams({ tab: id });
  };

  const visibleGigs = grouped[activeTab];

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-medium text-[#48CBB4]">Gig management</span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F6F5F2] mt-1">
            My Gigs
          </h1>
          <p className="text-sm text-[#A5A8B0] mt-1">
            Track drafts, live briefs, applicant pools, active work, completed gigs, and cancellations.
          </p>
        </div>

        <Link to="/provider/create">
          <Button variant="teal" size="sm">
            <PlusSquare className="h-4 w-4" />
            <span>Create gig</span>
          </Button>
        </Link>
      </div>

      {/* 6 Tabs */}
      <div className="overflow-x-auto pb-1">
        <div className="flex items-center gap-2 border-b border-[#F6F5F2]/8 min-w-max">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            const count = grouped[tab.id].length;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTab(tab.id)}
                className={`relative px-3.5 py-3 text-xs sm:text-sm font-medium transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  active ? 'text-[#F6F5F2]' : 'text-[#A5A8B0] hover:text-[#F6F5F2]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono font-tabular text-[11px] px-1.5 py-0.5 rounded-md ${
                    active
                      ? 'bg-[#48CBB4]/15 text-[#48CBB4]'
                      : 'bg-[#22252B] text-[#6E727D]'
                  }`}
                >
                  {count}
                </span>
                {active && (
                  <motion.span
                    layoutId="provider-gigs-tab-line"
                    transition={{ duration: 0.2, ease: STUDIO_EASE }}
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#48CBB4] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Gig cards */}
      {visibleGigs.length === 0 ? (
        <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-10 text-center space-y-3">
          <p className="text-sm text-[#A5A8B0]">
            No gigs in <span className="text-[#F6F5F2] font-medium">{activeTab.replace('_', ' ')}</span> yet.
          </p>
          {activeTab === 'drafts' && (
            <Link to="/provider/create">
              <Button variant="secondary" size="sm">
                Start a draft
              </Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {visibleGigs.map((gig) => {
            const appCount = applications.filter((a) => a.gigId === gig.id).length;
            const selectedCount = getSelectedCountForGig(gig.id);
            const isDraft = gig.status === 'draft';
            const canClose = gig.status === 'published';
            const canCancel =
              gig.status === 'draft' ||
              gig.status === 'published' ||
              gig.status === 'closed' ||
              gig.status === 'in_progress';

            return (
              <article
                key={gig.id}
                className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="rounded-md bg-[#22252B] px-2 py-0.5 font-medium text-[#F6F5F2] capitalize">
                        {gig.status.replace('_', ' ')}
                      </span>
                      <span className="text-[#48CBB4] font-medium">{gig.category}</span>
                      <span className="text-[#6E727D]">· {gig.workMode}</span>
                    </div>
                    <span className="font-mono font-tabular text-base font-bold text-[#D6FF69] shrink-0">
                      ₹{gig.payment.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
                      {gig.title}
                    </h2>
                    <p className="text-xs text-[#A5A8B0] mt-1 line-clamp-2">
                      {gig.summary}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#A5A8B0]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#6E727D]" />
                      {gig.deadlineLabel}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-[#6E727D]" />
                      {appCount} {appCount === 1 ? 'applicant' : 'applicants'}
                    </span>
                    <span className="font-mono text-[#F6F5F2]">
                      {selectedCount}/{gig.studentsRequired} selected
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#F6F5F2]/8">
                  {isDraft ? (
                    <Link to={`/provider/create?draft=${gig.id}`}>
                      <Button variant="teal" size="sm">
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit draft</span>
                      </Button>
                    </Link>
                  ) : (
                    <>
                      <Link to={`/provider/applicants?gig=${gig.id}`}>
                        <Button variant="teal" size="sm">
                          <Users className="h-3.5 w-3.5" />
                          <span>View applicants</span>
                        </Button>
                      </Link>
                      <Link to={`/student/gigs/${gig.id}`}>
                        <Button variant="secondary" size="sm">
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>View gig</span>
                        </Button>
                      </Link>
                    </>
                  )}

                  {canClose && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => updateGigStatus(gig.id, 'closed')}
                    >
                      Close apps
                    </Button>
                  )}

                  {gig.status === 'closed' && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => updateGigStatus(gig.id, 'published')}
                    >
                      Reopen
                    </Button>
                  )}

                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(gig)}
                      className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#A5A8B0] hover:text-[#F04452] transition-colors cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Cancel</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Cancel confirmation modal */}
      <AnimatePresence>
        {cancelTarget && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCancelTarget(null)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.2, ease: STUDIO_EASE }}
              className="relative z-10 w-full max-w-md rounded-2xl bg-[#191B20] border border-[#F6F5F2]/12 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 text-[#F04452]">
                  <AlertTriangle className="h-5 w-5 shrink-0" />
                  <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
                    Cancel this gig?
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCancelTarget(null)}
                  className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-sm text-[#A5A8B0] leading-relaxed">
                <span className="text-[#F6F5F2] font-medium">{cancelTarget.title}</span> will be moved to Cancelled and removed from Student Explore Gigs.
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <Button variant="secondary" size="sm" onClick={() => setCancelTarget(null)}>
                  Keep gig
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    updateGigStatus(cancelTarget.id, 'cancelled');
                    setCancelTarget(null);
                  }}
                >
                  Confirm cancel
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
