import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { STUDIO_EASE } from './MotionPrimitives';

export function GigDetailModal() {
  const {
    selectedGig,
    closeGigModal,
    savedGigIds,
    toggleSaveGig,
    getApplicantsCount,
    getApplicationByGigId,
  } = useApp();
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [selectedGig?.id]);

  useEffect(() => {
    if (!selectedGig) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeGigModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedGig, closeGigModal]);

  const isSaved = selectedGig ? savedGigIds.includes(selectedGig.id) : false;
  const existingApp = selectedGig ? getApplicationByGigId(selectedGig.id) : undefined;
  const applicants = selectedGig ? getApplicantsCount(selectedGig) : 0;

  return (
    <AnimatePresence>
      {selectedGig && (
        <div
          className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gig-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeGigModal}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.26, ease: STUDIO_EASE }}
            className="relative z-10 w-full sm:max-w-2xl max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#191B20] border border-[#F6F5F2]/12 shadow-2xl"
          >
            {selectedGig.mediaUrl && !imgError && (
              <div className="relative h-52 sm:h-60 w-full overflow-hidden bg-[#101114]">
                <img
                  src={selectedGig.mediaUrl}
                  alt={selectedGig.mediaAlt || selectedGig.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#191B20] via-[#191B20]/45 to-transparent" />
              </div>
            )}

            <button
              type="button"
              onClick={closeGigModal}
              aria-label="Close gig details"
              className="absolute top-4 right-4 h-10 w-10 rounded-full bg-[#101114]/85 border border-[#F6F5F2]/14 text-[#F6F5F2] inline-flex items-center justify-center hover:bg-[#22252B] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className={`p-6 sm:p-8 ${selectedGig.mediaUrl && !imgError ? '-mt-8 relative' : ''}`}>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A5A8B0] mb-3">
                <span className="text-[#D6FF69] font-medium">{selectedGig.category}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedGig.experienceLevel}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedGig.workMode}</span>
              </div>

              <h2
                id="gig-modal-title"
                className="text-2xl sm:text-[28px] font-bold leading-tight text-[#F6F5F2] mb-5"
              >
                {selectedGig.title}
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-4 border-y border-[#F6F5F2]/8 mb-6">
                <div>
                  <div className="text-xs text-[#A5A8B0] mb-1">Payout</div>
                  <div className="font-mono font-tabular text-xl font-semibold text-[#F6F5F2]">
                    {selectedGig.budgetLabel}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#A5A8B0] mb-1">Turnaround</div>
                  <div className="text-sm font-medium text-[#F6F5F2] inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-[#A5A8B0]" />
                    <span>{selectedGig.turnaround}</span>
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <div className="text-xs text-[#A5A8B0] mb-1">Deadline</div>
                  <div className="text-sm font-medium text-[#F6F5F2]">
                    {selectedGig.deadlineLabel}
                  </div>
                </div>
              </div>

              <div className="space-y-5">
                <p className="text-sm leading-relaxed text-[#A5A8B0]">{selectedGig.summary}</p>
                <ul className="space-y-2">
                  {selectedGig.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-[#D6D8DF]">
                      <Check className="h-4 w-4 text-[#48CBB4] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex items-center justify-between gap-4 pt-5 border-t border-[#F6F5F2]/8">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      src={selectedGig.provider.avatarUrl}
                      alt={selectedGig.provider.brandName}
                      initials={selectedGig.provider.initials}
                      size="md"
                      tone="brand"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-[#F6F5F2] truncate">
                        <span className="truncate">{selectedGig.provider.brandName}</span>
                        {selectedGig.provider.verified && (
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#48CBB4] shrink-0" />
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-[#A5A8B0] truncate">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span>{selectedGig.location}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono font-tabular text-xs text-[#F6F5F2]">
                      {applicants} applied
                    </div>
                    <div className="text-xs text-[#A5A8B0]">
                      {selectedGig.spotsLeft} open
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-7 flex items-center justify-end gap-2.5">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => toggleSaveGig(selectedGig.id, selectedGig.title)}
                >
                  <Bookmark
                    className={`h-4 w-4 ${isSaved ? 'fill-[#D6FF69] text-[#D6FF69]' : ''}`}
                  />
                  <span>{isSaved ? 'Saved' : 'Save'}</span>
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => {
                    const id = selectedGig.id;
                    closeGigModal();
                    navigate(`/student/gigs/${id}`);
                  }}
                >
                  <span>{existingApp ? 'View status & brief' : 'Open full brief'}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
