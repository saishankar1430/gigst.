import { FlaskConical, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { ProviderVerificationStatus } from '../../types/gigst';

const BADGE_META: Record<
  ProviderVerificationStatus,
  {
    label: string;
    className: string;
    icon: typeof ShieldCheck;
  }
> = {
  'Verified partner': {
    label: 'Verified partner',
    className: 'bg-[#48C78E]/12 text-[#48C78E] border-[#48C78E]/30',
    icon: ShieldCheck,
  },
  'Demo provider': {
    label: 'Demo provider',
    className: 'bg-[#22252B] text-[#A5A8B0] border-[#F6F5F2]/12',
    icon: FlaskConical,
  },
  Unverified: {
    label: 'Unverified',
    className: 'bg-[#F04452]/10 text-[#F48A93] border-[#F04452]/28',
    icon: ShieldAlert,
  },
};

export function VerificationBadge({
  status,
  className = '',
}: {
  status: ProviderVerificationStatus;
  className?: string;
}) {
  const meta = BADGE_META[status] || BADGE_META.Unverified;
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${meta.className} ${className}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
}
