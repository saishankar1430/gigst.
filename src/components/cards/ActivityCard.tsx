import type { ActivityEntry } from '../../types/gigst';
import { Avatar } from '../ui/Avatar';

interface ActivityCardProps {
  title?: string;
  entries: ActivityEntry[];
  actionLabel?: string;
  onActionClick?: () => void;
}

const OUTCOME_TONE_CLASS = {
  brand: 'text-[#F04452]',
  lime: 'text-[#D6FF69]',
  teal: 'text-[#48CBB4]',
  neutral: 'text-[#A5A8B0]',
};

export function ActivityCard({
  title = 'Recent activity',
  entries,
  actionLabel,
  onActionClick,
}: ActivityCardProps) {
  return (
    <section className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-6">
      <div className="flex items-center justify-between gap-4 mb-4">
        <h2 className="font-display text-base font-bold text-[#F6F5F2]">{title}</h2>
        {actionLabel && onActionClick && (
          <button
            type="button"
            onClick={onActionClick}
            className="text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2] transition-colors cursor-pointer"
          >
            {actionLabel}
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <p className="text-xs text-[#737781] py-4">No recent activity yet.</p>
      ) : (
        <div className="divide-y divide-[#F6F5F2]/8">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="flex items-start justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
            >
              <div className="flex items-start gap-3 min-w-0">
                <Avatar
                  alt={entry.title}
                  initials={entry.actorInitials || 'GS'}
                  size="sm"
                  tone={entry.tone}
                  className="mt-0.5"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#F6F5F2] leading-snug">
                    {entry.title}
                  </p>
                  <p className="text-xs text-[#A5A8B0] mt-0.5 truncate">{entry.context}</p>
                </div>
              </div>

              <div className="text-right shrink-0 pl-2">
                {entry.outcome && (
                  <div
                    className={`font-display font-tabular text-xs font-semibold ${OUTCOME_TONE_CLASS[entry.tone]}`}
                  >
                    {entry.outcome}
                  </div>
                )}
                <div className="text-[11px] text-[#737781] mt-0.5 whitespace-nowrap">
                  {entry.timestamp}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
