import { ArrowUpRight, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ProviderRecord } from '../../types/gigst';
import { Avatar } from '../ui/Avatar';
import { VerificationBadge } from '../ui/VerificationBadge';

export function ProviderCard({ provider }: { provider: ProviderRecord }) {
  const hasRating = provider.rating !== null && provider.reviewsCount > 0;

  return (
    <Link
      to={`/student/providers/${provider.id}`}
      className="group block rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 hover:border-[#F6F5F2]/20 p-5 transition-colors"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar
            src={provider.avatarUrl}
            alt={provider.brandName}
            initials={provider.initials}
            size="md"
            tone="neutral"
          />
          <div className="min-w-0">
            <h3 className="font-display text-sm font-semibold text-[#F6F5F2] truncate group-hover:text-white">
              {provider.brandName}
            </h3>
            <p className="text-xs text-[#A5A8B0] truncate">
              {provider.providerType} · {provider.city}
            </p>
          </div>
        </div>
        <ArrowUpRight className="h-4 w-4 text-[#737781] group-hover:text-[#F04452] transition-colors shrink-0" />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#F6F5F2]/8">
        <VerificationBadge status={provider.verificationStatus} />
        <div className="text-xs text-[#A5A8B0] font-tabular inline-flex items-center gap-2">
          <span>{provider.completedGigsCount} gigs</span>
          <span aria-hidden="true" className="text-[#737781]">·</span>
          {hasRating ? (
            <span className="inline-flex items-center gap-1 text-[#F6F5F2]">
              <Star className="h-3 w-3 fill-[#D6FF69] text-[#D6FF69]" />
              {provider.rating!.toFixed(1)} ({provider.reviewsCount})
            </span>
          ) : (
            <span className="text-[#737781]">No reviews yet</span>
          )}
        </div>
      </div>
    </Link>
  );
}
