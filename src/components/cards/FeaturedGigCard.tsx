import { motion } from 'framer-motion';
import { ArrowRight, Bookmark } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import type { Gig } from '../../types/gigst';
import { getDeliverablePreview, getShortStatusLabel } from '../../utils/status';
import { STUDIO_EASE } from '../ui/MotionPrimitives';

interface FeaturedGigCardProps {
  gig: Gig;
  eyebrow?: string;
  matchReason?: string;
  compact?: boolean;
}

export function FeaturedGigCard({
  gig,
  eyebrow = 'Featured gig',
  matchReason,
  compact = false,
}: FeaturedGigCardProps) {
  const { savedGigIds, toggleSaveGig, getApplicationByGigId } = useApp();
  const navigate = useNavigate();
  const [imgFailed, setImgFailed] = useState(false);

  const isSaved = savedGigIds.includes(gig.id);
  const existingApp = getApplicationByGigId(gig.id);
  const deliverableText = getDeliverablePreview(gig.deliverables, gig.summary);
  const indicator =
    matchReason ||
    gig.requiredSkills[0] ||
    (gig.beginnerFriendly ? 'Beginner-friendly' : gig.category);

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2, ease: STUDIO_EASE }}
      onClick={() => navigate(`/student/gigs/${gig.id}`)}
      className="group card-solo relative overflow-hidden rounded-2xl hover:border-[#F04452]/40 transition-colors cursor-pointer h-full"
    >
      <div className={`grid grid-cols-1 ${compact ? '' : 'md:grid-cols-12'} items-stretch h-full`}>
        <div
          className={`relative ${
            compact ? 'h-44 sm:h-48' : 'md:col-span-5 min-h-[210px] md:min-h-[260px]'
          } overflow-hidden bg-[#101114]`}
        >
          {gig.mediaUrl && !imgFailed ? (
            <img
              src={gig.mediaUrl}
              alt={gig.mediaAlt || gig.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-[#3A0E15] via-[#191B20] to-[#101114]" />
          )}
          <div
            className={`absolute inset-0 bg-gradient-to-t from-[#16181D]/90 via-[#16181D]/15 to-transparent ${
              compact ? '' : 'md:bg-gradient-to-r md:from-transparent md:to-[#16181D]/90'
            }`}
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleSaveGig(gig.id, gig.title);
            }}
            aria-label={isSaved ? 'Remove bookmark' : 'Save gig'}
            className="absolute top-3.5 left-3.5 h-9 w-9 rounded-full bg-[#101114]/80 backdrop-blur-sm border border-[#F6F5F2]/16 inline-flex items-center justify-center text-[#F6F5F2] hover:bg-[#22252B] transition-colors cursor-pointer"
          >
            <Bookmark
              className={`h-4 w-4 ${isSaved ? 'fill-[#F5B441] text-[#F5B441]' : ''}`}
            />
          </button>
        </div>

        <div
          className={`${compact ? 'p-5 sm:p-6' : 'md:col-span-7 p-6 sm:p-7'} flex flex-col justify-between gap-5`}
        >
          <div>
            <div className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[#F04452] mb-2">
              {eyebrow}
            </div>

            <h3
              className={`font-display font-bold text-[#F6F5F2] leading-[1.16] ${
                compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-[26px]'
              }`}
            >
              {gig.title}
            </h3>

            <p className="mt-1.5 text-xs text-[#A5A8B0]">
              {gig.provider.brandName} · Due {gig.deadlineLabel}
            </p>

            <p className="mt-3 text-sm leading-relaxed text-[#A5A8B0] line-clamp-2">
              {deliverableText}
            </p>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4 pt-4 border-t border-[#F6F5F2]/8">
            <div>
              <div className="font-display font-tabular text-3xl font-bold text-[#48C78E] leading-none tracking-tight">
                {gig.budgetLabel}
              </div>
              <div className="mt-1.5 text-xs font-medium text-[#D6D8DF]">
                {indicator}
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                existingApp
                  ? 'border border-[#48C78E]/35 bg-[#48C78E]/10 text-[#48C78E]'
                  : 'bg-[#F04452] hover:bg-[#DC3442] text-white'
              }`}
            >
              <span>{existingApp ? getShortStatusLabel(existingApp.status) : 'View brief'}</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

