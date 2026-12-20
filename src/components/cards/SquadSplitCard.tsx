import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { MEDIA_ASSETS } from '../../data/seedData';
import type { Gig, SquadRecord } from '../../types/gigst';
import { formatINR } from '../../utils/matching';
import { getDeliverablePreview } from '../../utils/status';
import { Avatar } from '../ui/Avatar';
import { STUDIO_EASE } from '../ui/MotionPrimitives';

type SquadSplitCardProps =
  | {
      gig: Gig;
      squad?: never;
      onOpenSquad?: never;
    }
  | {
      gig?: never;
      squad: SquadRecord;
      onOpenSquad: (squad: SquadRecord) => void;
    };

export function SquadSplitCard(props: SquadSplitCardProps) {
  const navigate = useNavigate();

  if (props.gig) {
    const { gig } = props;
    const participantCount =
      gig.squadSplitMeta?.maxParticipants ?? Math.max(2, gig.studentsRequired);
    const totalPool =
      gig.squadSplitMeta?.totalPool ?? gig.payment * participantCount;
    const perStudent =
      gig.squadSplitMeta?.roles?.[0]?.shareAmount ??
      Math.round(totalPool / participantCount);
    const deliverableText = getDeliverablePreview(gig.deliverables, gig.summary);

    return (
      <motion.article
        whileHover={{ y: -3 }}
        transition={{ duration: 0.18, ease: STUDIO_EASE }}
        onClick={() => navigate(`/student/gigs/${gig.id}`)}
        className="group card-squad keep-dark h-full flex flex-col justify-between rounded-2xl p-5 sm:p-6 transition-all cursor-pointer"
      >
        <div>
          <div className="text-[11px] font-semibold tracking-[0.04em] uppercase text-[#FFB0B8] mb-3">
            {participantCount}-person squad · {formatINR(perStudent)} each
          </div>

          <div className="font-display font-tabular text-3xl sm:text-[32px] font-bold text-[#F6F5F2] leading-none tracking-tight">
            {formatINR(totalPool)}
          </div>

          <h3 className="mt-3 font-display text-[18px] font-bold text-[#F6F5F2] leading-snug line-clamp-2">
            {gig.title}
          </h3>
          <p className="mt-1 text-xs text-[#E4B8BE] truncate">
            {gig.provider.brandName} · Due {gig.deadlineLabel}
          </p>

          <p className="mt-3 text-[13px] leading-relaxed text-[#F2D2D6]/85 line-clamp-2">
            {deliverableText}
          </p>
        </div>

        <div className="mt-5 pt-4 border-t border-[#F6F5F2]/12 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex -space-x-2 shrink-0">
              <Avatar
                src={MEDIA_ASSETS.studentAvatar}
                alt="Squad seat"
                initials="AK"
                size="sm"
                tone="brand"
                className="ring-2 ring-[#240B10]"
              />
              <Avatar
                src={MEDIA_ASSETS.providerAvatar}
                alt="Open seat"
                initials="+"
                size="sm"
                tone="teal"
                className="ring-2 ring-[#240B10]"
              />
            </div>
            <span className="text-xs text-[#F2D2D6]/90 truncate">
              {gig.requiredSkills[0] || gig.category}
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#F04452] hover:bg-[#DC3442] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0">
            <span>Team Up</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
          </span>
        </div>
      </motion.article>
    );
  }

  const { squad, onOpenSquad } = props;

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.18, ease: STUDIO_EASE }}
      onClick={() => onOpenSquad(squad)}
      className="group card-squad keep-dark h-full flex flex-col justify-between rounded-2xl p-5 sm:p-6 transition-all cursor-pointer"
    >
      <div>
        <div className="text-[11px] font-semibold tracking-[0.04em] uppercase text-[#FFB0B8] mb-3">
          {squad.members.length}-person squad · {squad.splitSummary}
        </div>

        <div className="font-display font-tabular text-3xl sm:text-[32px] font-bold text-[#F6F5F2] leading-none tracking-tight">
          {formatINR(squad.poolValue)}
        </div>

        <h3 className="mt-3 font-display text-[18px] font-bold text-[#F6F5F2] leading-snug line-clamp-2">
          {squad.activeGig}
        </h3>
        <p className="mt-1 text-xs text-[#E4B8BE] truncate">
          {squad.name} · {squad.campus}
        </p>
      </div>

      <div className="mt-6 pt-4 border-t border-[#F6F5F2]/12 flex items-center justify-between gap-3">
        <div className="flex -space-x-2">
          {squad.members.slice(0, 3).map((member) => (
            <Avatar
              key={member.name}
              src={member.avatarUrl}
              alt={member.name}
              initials={member.initials}
              size="sm"
              tone="brand"
              className="ring-2 ring-[#240B10]"
            />
          ))}
        </div>

        <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#F04452] hover:bg-[#DC3442] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0">
          <span>{squad.openSlot ? 'Team Up' : 'View Squad'}</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
        </span>
      </div>
    </motion.article>
  );
}

