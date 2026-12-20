import { motion } from 'framer-motion';
import { ArrowRight, Bookmark } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import type { Gig } from '../../types/gigst';
import { getDeliverablePreview, getShortStatusLabel } from '../../utils/status';
import { STUDIO_EASE } from '../ui/MotionPrimitives';

interface RegularGigCardProps {
  gig: Gig;
  matchReason?: string;
  variant?: 'media' | 'typographic' | 'auto';
}

export function RegularGigCard({
  gig,
  matchReason,
  variant = 'typographic',
}: RegularGigCardProps) {
  const { savedGigIds, toggleSaveGig, getApplicationByGigId } = useApp();
  const { isLight } = useTheme();
  const navigate = useNavigate();
  const [imgFailed, setImgFailed] = useState(false);

  const isSaved = savedGigIds.includes(gig.id);
  const existingApp = getApplicationByGigId(gig.id);
  const showMedia = variant === 'media' && Boolean(gig.mediaUrl) && !imgFailed;
  const deliverableText = getDeliverablePreview(gig.deliverables, gig.summary);
  const indicator =
    matchReason ||
    gig.requiredSkills[0] ||
    (gig.beginnerFriendly ? 'Beginner-friendly' : gig.category);

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.18, ease: STUDIO_EASE }}
      onClick={() => navigate(`/student/gigs/${gig.id}`)}
      className="group card-solo h-full flex flex-col justify-between rounded-2xl overflow-hidden hover:border-[#F6F5F2]/24 transition-colors cursor-pointer"
    >
      <div>
        {showMedia && (
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#101114]">
            <img
              src={gig.mediaUrl}
              alt={gig.mediaAlt || gig.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#16181D] via-transparent to-transparent" />
          </div>
        )}

        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="font-display font-tabular text-3xl sm:text-[32px] font-bold text-[#48C78E] leading-none tracking-tight">
              {gig.budgetLabel}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleSaveGig(gig.id, gig.title);
              }}
              aria-label={isSaved ? 'Remove bookmark' : 'Save gig'}
              className="h-8 w-8 -mt-1 -mr-1 rounded-full hover:bg-[#22252B] inline-flex items-center justify-center text-[#737781] hover:text-[#F6F5F2] hover:scale-110 transition-all cursor-pointer shrink-0"
            >
              <Bookmark
                className={`h-4 w-4 ${isSaved ? 'fill-[#F5B441] text-[#F5B441]' : ''}`}
              />
            </button>
          </div>

          <h3
            className={`mt-3 font-display font-bold text-[18px] leading-snug transition-colors line-clamp-2 ${
              isLight
                ? 'text-[#111216] group-hover:text-[#E62E3D]'
                : 'text-[#F6F5F2] group-hover:text-white'
            }`}
          >
            {gig.title}
          </h3>

          <p className="mt-1 text-xs text-[#A5A8B0] truncate">
            {gig.provider.brandName} · Due {gig.deadlineLabel}
          </p>

          <p className="mt-3 text-[13px] leading-relaxed text-[#A5A8B0] line-clamp-2">
            {deliverableText}
          </p>
        </div>
      </div>

      <div className="px-5 sm:px-6 py-4 border-t border-[#F6F5F2]/8 flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-[#D6D8DF] truncate">
          {indicator}
        </span>

        <span
          className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 ${
            existingApp
              ? 'border border-[#48C78E]/35 bg-[#48C78E]/10 text-[#48C78E]'
              : isLight
                ? 'bg-[#111216] text-[#FFFFFF] group-hover:bg-[#E62E3D] shadow-sm'
                : 'border border-[#F6F5F2]/20 bg-[#20232A]/70 text-[#F6F5F2] group-hover:bg-[#F04452] group-hover:border-[#F04452]'
          }`}
        >
          <span>{existingApp ? getShortStatusLabel(existingApp.status) : 'Apply'}</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
        </span>
      </div>
    </motion.article>
  );
}

