import { motion } from 'framer-motion';
import { ArrowRight, Bookmark } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import type { Gig } from '../../types/gigst';
import { getDeliverablePreview, getShortStatusLabel } from '../../utils/status';
import { STUDIO_EASE } from '../ui/MotionPrimitives';

export function QuickGigCard({ gig }: { gig: Gig }) {
  const { savedGigIds, toggleSaveGig, getApplicationByGigId } = useApp();
  const navigate = useNavigate();
  const isSaved = savedGigIds.includes(gig.id);
  const existingApp = getApplicationByGigId(gig.id);
  const deliverableText = getDeliverablePreview(gig.deliverables, gig.summary);
  const skillTag = gig.requiredSkills[0] || gig.category;

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.16, ease: STUDIO_EASE }}
      onClick={() => navigate(`/student/gigs/${gig.id}`)}
      className="group bg-[#16181D] border border-[#F5B441]/28 hover:border-[#F5B441]/55 rounded-2xl overflow-hidden flex flex-col justify-between transition-colors cursor-pointer h-full"
    >
      <div>
        <div className="px-5 py-2.5 bg-[#F5B441]/10 border-b border-[#F5B441]/20 flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold tracking-[0.04em] uppercase text-[#F5B441] truncate">
            Urgent · Due {gig.deadlineLabel}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleSaveGig(gig.id, gig.title);
            }}
            aria-label={isSaved ? 'Remove bookmark' : 'Save gig'}
            className="h-7 w-7 -mr-1 rounded-full hover:bg-[#F5B441]/15 inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer transition-colors shrink-0"
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${isSaved ? 'fill-[#F5B441] text-[#F5B441]' : ''}`}
            />
          </button>
        </div>

        <div className="p-5">
          <div className="font-display font-tabular text-3xl font-bold text-[#F6F5F2] leading-none tracking-tight">
            {gig.budgetLabel}
          </div>

          <h3 className="mt-2.5 font-display text-[17px] font-bold text-[#F6F5F2] leading-snug group-hover:text-white transition-colors line-clamp-2">
            {gig.title}
          </h3>
          <p className="mt-1 text-xs text-[#A5A8B0] truncate">
            {gig.provider.brandName}
          </p>

          <p className="mt-3 text-[13px] leading-relaxed text-[#A5A8B0] line-clamp-2">
            {deliverableText}
          </p>
        </div>
      </div>

      <div className="px-5 py-4 border-t border-[#F6F5F2]/8 flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-[#D6D8DF] truncate">{skillTag}</span>
        <span
          className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            existingApp
              ? 'border border-[#48C78E]/35 bg-[#48C78E]/10 text-[#48C78E]'
              : 'bg-[#F04452] hover:bg-[#DC3442] text-white'
          }`}
        >
          <span>{existingApp ? getShortStatusLabel(existingApp.status) : 'Open gig'}</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
        </span>
      </div>
    </motion.article>
  );
}

