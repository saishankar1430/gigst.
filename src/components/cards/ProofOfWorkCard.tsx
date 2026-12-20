import { CheckCircle2, ExternalLink } from 'lucide-react';
import type { ApplicationRecord, SkillEntry } from '../../types/gigst';
import { formatINR } from '../../utils/matching';
import { SkillEvidenceBadge } from '../ui/SkillEvidenceBadge';

interface ProofOfWorkCardProps {
  completedApplications: ApplicationRecord[];
  skills: SkillEntry[];
  onViewProfile: () => void;
}

export function ProofOfWorkCard({
  completedApplications,
  skills,
  onViewProfile,
}: ProofOfWorkCardProps) {
  const verifiedSkills = skills.filter((s) => s.evidence === 'verified');
  const portfolioSkills = skills.filter((s) => s.evidence === 'portfolio-backed');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#A5A8B0]">
        <span>
          <strong className="font-display font-tabular text-[#48CBB4] font-semibold">
            {verifiedSkills.length}
          </strong>{' '}
          verified skills
        </span>
        <span aria-hidden="true" className="text-[#737781]">·</span>
        <span>
          <strong className="font-display font-tabular text-[#D6FF69] font-semibold">
            {portfolioSkills.length}
          </strong>{' '}
          portfolio-backed
        </span>
        <span aria-hidden="true" className="text-[#737781]">·</span>
        <span>
          <strong className="font-display font-tabular text-[#F6F5F2] font-semibold">
            {completedApplications.length}
          </strong>{' '}
          completed gigs
        </span>
      </div>

      {completedApplications.length > 0 ? (
        <div className="divide-y divide-[#F6F5F2]/8 border-t border-[#F6F5F2]/8">
          {completedApplications.slice(0, 3).map((app) => (
            <div
              key={app.id}
              className="py-3 first:pt-3 last:pb-0 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-medium text-[#F6F5F2]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#48C78E] shrink-0" />
                  <span className="truncate">{app.gigTitle}</span>
                </div>
                <p className="mt-0.5 text-xs text-[#A5A8B0] truncate">
                  {app.providerName} · {app.category}
                </p>
              </div>
              <div className="text-right shrink-0">
                <div className="font-display font-tabular text-xs font-semibold text-[#F6F5F2]">
                  {formatINR(app.payment)}
                </div>
                <div className="text-[11px] text-[#48C78E]">{app.status}</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl bg-[#141519] border border-[#F6F5F2]/6 p-4 text-xs text-[#A5A8B0] leading-relaxed">
          Complete your first gig to build verified proof-of-work entries on your profile.
        </div>
      )}

      {skills.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {skills.slice(0, 4).map((skill) => (
            <div
              key={skill.id}
              className="inline-flex items-center gap-1.5 text-xs text-[#F6F5F2]"
            >
              <span>{skill.name}</span>
              <SkillEvidenceBadge evidence={skill.evidence} compact />
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={onViewProfile}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2] transition-colors cursor-pointer"
      >
        <span>Open full proof-of-work profile</span>
        <ExternalLink className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
