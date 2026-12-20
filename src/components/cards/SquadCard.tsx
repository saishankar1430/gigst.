import { motion } from 'framer-motion';
import { ArrowUpRight, Users } from 'lucide-react';
import type { SquadRecord } from '../../types/gigst';
import { Avatar } from '../ui/Avatar';
import { STUDIO_EASE } from '../ui/MotionPrimitives';

interface SquadCardProps {
  squad: SquadRecord;
  onAction: (squad: SquadRecord) => void;
}

export function SquadCard({ squad, onAction }: SquadCardProps) {
  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.18, ease: STUDIO_EASE }}
      className="h-full flex flex-col justify-between rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 hover:border-[#48CBB4]/40 p-6 transition-colors"
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex -space-x-2">
            {squad.members.map((member) => (
              <Avatar
                key={member.name}
                src={member.avatarUrl}
                alt={member.name}
                initials={member.initials}
                size="md"
                tone="teal"
                className="ring-2 ring-[#191B20]"
              />
            ))}
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs text-[#A5A8B0]">
            <Users className="h-3.5 w-3.5 text-[#48CBB4]" />
            <span className="font-display font-tabular">{squad.completedGigs} shipped</span>
          </span>
        </div>

        <h3 className="font-display text-xl font-bold text-[#F6F5F2] leading-tight">
          {squad.name}
        </h3>
        <p className="text-xs text-[#A5A8B0] mt-1">
          {squad.specialty} · {squad.campus}
        </p>

        <div className="mt-5 pt-4 border-t border-[#F6F5F2]/8 space-y-2">
          <div className="text-xs text-[#737781]">Current brief</div>
          <div className="text-sm font-medium text-[#F6F5F2]">{squad.activeGig}</div>
          {squad.openSlot && (
            <div className="text-xs text-[#D6FF69] pt-0.5">{squad.openSlot}</div>
          )}
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-[#F6F5F2]/8 flex items-end justify-between gap-4">
        <div>
          <div className="font-display font-tabular text-xl font-bold text-[#F6F5F2]">
            ₹{squad.poolValue.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-[#A5A8B0] mt-0.5">{squad.splitSummary}</div>
        </div>

        <button
          type="button"
          onClick={() => onAction(squad)}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#48CBB4] hover:text-[#F6F5F2] transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>{squad.openSlot ? 'Request seat' : 'View squad'}</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.article>
  );
}
