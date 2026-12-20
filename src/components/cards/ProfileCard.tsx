import { ArrowUpRight, CheckCircle2, MapPin, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { StudentRecord } from '../../types/gigst';
import { computeProfileCompletion, formatINR } from '../../utils/matching';
import { Avatar } from '../ui/Avatar';
import { AnimatedProgressBar } from '../ui/MotionPrimitives';
import { SkillEvidenceBadge } from '../ui/SkillEvidenceBadge';

interface ProfileCardProps {
  profile: StudentRecord;
  totalEarned?: number;
  compact?: boolean;
  onCopyPortfolio?: () => void;
}

export function ProfileCard({
  profile,
  totalEarned = 0,
  compact = false,
  onCopyPortfolio,
}: ProfileCardProps) {
  const { percent, missingItems } = computeProfileCompletion(profile);
  const nextHint =
    missingItems[0] || 'Your student profile is complete and ready for briefs.';

  return (
    <section className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-6 flex flex-col gap-5 h-full">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <Avatar
            src={profile.avatarUrl}
            alt={profile.name}
            initials={profile.initials}
            size={compact ? 'lg' : 'xl'}
            tone="teal"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="font-display text-lg font-bold text-[#F6F5F2] truncate">
                {profile.name}
              </h2>
              {profile.completedGigsCount > 0 && (
                <CheckCircle2 className="h-4 w-4 text-[#48CBB4] shrink-0" />
              )}
            </div>
            <p className="text-xs text-[#A5A8B0] mt-0.5 truncate">
              {profile.college || 'College not set'} · {profile.year || 'Year'}
            </p>
            <p className="inline-flex items-center gap-1 text-[11px] text-[#737781] mt-0.5 truncate">
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate">
                {profile.course || 'Add course'} · {profile.availability.workMode}
              </span>
            </p>
          </div>
        </div>

        {compact && (
          <Link
            to="/student/profile"
            aria-label="Open profile"
            className="h-8 w-8 rounded-lg hover:bg-[#22252B] inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] transition-colors shrink-0"
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      {!compact && profile.bio && (
        <p className="text-sm leading-relaxed text-[#A5A8B0]">{profile.bio}</p>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#A5A8B0]">Profile completion</span>
          <span className="font-display font-tabular font-semibold text-[#F6F5F2]">
            {percent}%
          </span>
        </div>
        <AnimatedProgressBar value={percent} tone={percent === 100 ? 'success' : 'lime'} />
        <p className="text-[11px] text-[#737781] leading-snug">{nextHint}</p>
      </div>

      <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#F6F5F2]/8">
        <div>
          <div className="font-display font-tabular text-lg font-bold text-[#F6F5F2]">
            {profile.completedGigsCount}
          </div>
          <div className="text-[11px] text-[#A5A8B0]">Completed</div>
        </div>
        <div>
          <div className="font-display font-tabular text-lg font-bold text-[#F6F5F2]">
            {formatINR(totalEarned)}
          </div>
          <div className="text-[11px] text-[#A5A8B0]">Simulated</div>
        </div>
        <div>
          <div className="font-display font-tabular text-lg font-bold text-[#D6FF69] inline-flex items-center gap-1">
            {profile.rating !== null && profile.reviewsCount > 0 ? (
              <>
                <Star className="h-3.5 w-3.5 fill-[#D6FF69]" />
                <span>{profile.rating.toFixed(1)}</span>
              </>
            ) : (
              <span className="text-[#A5A8B0] text-sm">New</span>
            )}
          </div>
          <div className="text-[11px] text-[#A5A8B0]">Rating</div>
        </div>
      </div>

      {compact ? (
        <div className="pt-3 border-t border-[#F6F5F2]/8 flex flex-wrap gap-2">
          {profile.skills.slice(0, 2).map((skill) => (
            <div key={skill.id} className="inline-flex items-center gap-1.5 text-[11px] text-[#F6F5F2]">
              <span>{skill.name}</span>
              <SkillEvidenceBadge evidence={skill.evidence} compact />
            </div>
          ))}
        </div>
      ) : (
        onCopyPortfolio &&
        profile.portfolioLinks[0] && (
          <div className="pt-4 border-t border-[#F6F5F2]/8">
            <button
              type="button"
              onClick={onCopyPortfolio}
              className="text-xs font-mono text-[#D6FF69] hover:underline cursor-pointer truncate max-w-full"
            >
              Copy portfolio: {profile.portfolioLinks[0].url}
            </button>
          </div>
        )
      )}
    </section>
  );
}
