import { CheckCircle2, FileText, Link2 } from 'lucide-react';
import type { SkillEvidenceLevel } from '../../types/gigst';

const EVIDENCE_META: Record<
  SkillEvidenceLevel,
  {
    label: string;
    shortLabel: string;
    className: string;
    icon: typeof FileText;
  }
> = {
  'self-reported': {
    label: 'Self-reported',
    shortLabel: 'Self-reported',
    className: 'bg-[#22252B] text-[#A5A8B0] border-[#F6F5F2]/10',
    icon: FileText,
  },
  'portfolio-backed': {
    label: 'Portfolio-backed',
    shortLabel: 'Portfolio',
    className: 'bg-[#D6FF69]/10 text-[#D6FF69] border-[#D6FF69]/28',
    icon: Link2,
  },
  verified: {
    label: 'Verified through completed gigs',
    shortLabel: 'Verified',
    className: 'bg-[#48CBB4]/12 text-[#48CBB4] border-[#48CBB4]/32',
    icon: CheckCircle2,
  },
};

export function SkillEvidenceBadge({
  evidence,
  compact = false,
}: {
  evidence: SkillEvidenceLevel;
  compact?: boolean;
}) {
  const meta = EVIDENCE_META[evidence];
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${meta.className}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
}
