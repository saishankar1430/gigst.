import { CheckCircle2, Star } from 'lucide-react';
import { useState } from 'react';
import { ReviewModal } from '../../components/modals/ReviewModal';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { PageTransition } from '../../components/ui/MotionPrimitives';
import { useApp } from '../../context/AppContext';
import type { ApplicationRecord, SharedReview } from '../../types/gigst';

function ReviewCard({ review }: { review: SharedReview }) {
  return (
    <article className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar
            src={review.authorAvatarUrl}
            alt={review.authorName}
            initials={review.authorInitials}
            size="sm"
            tone={review.direction === 'provider_to_student' ? 'teal' : 'brand'}
          />
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#F6F5F2] truncate">
              {review.direction === 'provider_to_student'
                ? `Review for ${review.targetName}`
                : review.authorName}
            </div>
            <div className="text-[11px] text-[#A5A8B0] truncate">
              {review.authorRoleLabel} · {review.dateLabel}
            </div>
          </div>
        </div>
        <span className="font-mono font-tabular text-sm font-bold text-[#D6FF69] inline-flex items-center gap-1 shrink-0">
          <Star className="h-3.5 w-3.5 fill-[#D6FF69] text-[#D6FF69]" />
          {review.overall.toFixed(1)}
        </span>
      </div>

      {review.comment && (
        <p className="text-sm text-[#F6F5F2]/90 leading-relaxed">“{review.comment}”</p>
      )}

      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] text-[#A5A8B0] pt-3 border-t border-[#F6F5F2]/8">
        <div className="flex justify-between">
          <span>Work quality</span>
          <span className="font-mono text-[#F6F5F2]">{review.dimensions.workQuality}.0</span>
        </div>
        <div className="flex justify-between">
          <span>Deadline adherence</span>
          <span className="font-mono text-[#F6F5F2]">{review.dimensions.deadlineAdherence}.0</span>
        </div>
        <div className="flex justify-between">
          <span>Communication</span>
          <span className="font-mono text-[#F6F5F2]">{review.dimensions.communication}.0</span>
        </div>
        <div className="flex justify-between">
          <span>Professionalism</span>
          <span className="font-mono text-[#F6F5F2]">{review.dimensions.professionalism}.0</span>
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-[#48CBB4]">
        <span className="inline-flex items-center gap-1 truncate">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{review.gigTitle}</span>
        </span>
        <span className="font-mono text-[#A5A8B0] shrink-0">
          ₹{review.payout.toLocaleString('en-IN')}
        </span>
      </div>
    </article>
  );
}

export function ProviderReviews() {
  const { applications, reviews, getStudentById } = useApp();
  const [targetApp, setTargetApp] = useState<ApplicationRecord | null>(null);

  const completedApps = applications.filter(
    (a) => a.status === 'Approved' || a.status === 'Paid',
  );
  const awaitingProviderReview = completedApps.filter(
    (a) =>
      !reviews.some(
        (r) => r.applicationId === a.id && r.direction === 'provider_to_student',
      ),
  );

  const submittedReviews = reviews.filter((r) => r.direction === 'provider_to_student');
  const receivedFeedback = reviews.filter((r) => r.direction === 'student_to_provider');

  const targetStudent = targetApp
    ? getStudentById(targetApp.studentId)
    : undefined;
  const targetName =
    targetApp?.studentSnapshot?.name || targetStudent?.name || 'Student';

  return (
    <PageTransition className="space-y-8">
      <div>
        <span className="text-xs font-medium text-[#48CBB4]">Verified gig feedback</span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F6F5F2] mt-1">
          Reviews
        </h1>
        <p className="text-sm text-[#A5A8B0] mt-1">
          Ratings unlock strictly after an approved gig and update averages only from recorded reviews.
        </p>
      </div>

      {/* Pending provider reviews */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
            Completed gigs awaiting your review
          </h2>
          <span className="font-mono font-tabular text-xs text-[#A5A8B0]">
            {awaitingProviderReview.length} pending
          </span>
        </div>

        {awaitingProviderReview.length === 0 ? (
          <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-6 text-sm text-[#A5A8B0]">
            All completed gigs have been reviewed.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {awaitingProviderReview.map((app) => {
              const st = getStudentById(app.studentId);
              const sName = app.studentSnapshot?.name || st?.name || 'Student';
              const sInitials = app.studentSnapshot?.initials || st?.initials || 'ST';
              const sAvatar = app.studentSnapshot?.avatarUrl || st?.avatarUrl;
              return (
                <div
                  key={app.id}
                  className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-5 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar src={sAvatar} alt={sName} initials={sInitials} size="md" tone="brand" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#F6F5F2] truncate">
                        {sName}
                      </div>
                      <div className="text-xs text-[#A5A8B0] truncate">{app.gigTitle}</div>
                      <div className="text-[11px] text-[#48CBB4] mt-0.5">
                        {app.status} · ₹{app.payment.toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="teal"
                    size="sm"
                    onClick={() => setTargetApp(app)}
                  >
                    <Star className="h-3.5 w-3.5" />
                    <span>Rate</span>
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Submitted provider -> student reviews */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
          Reviews you submitted ({submittedReviews.length})
        </h2>
        {submittedReviews.length === 0 ? (
          <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-6 text-sm text-[#A5A8B0]">
            No reviews submitted yet.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {submittedReviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        )}
      </section>

      {/* Received student -> provider reviews */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
          Feedback from students ({receivedFeedback.length})
        </h2>
        {receivedFeedback.length === 0 ? (
          <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-6 text-sm text-[#A5A8B0]">
            No student feedback recorded yet.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {receivedFeedback.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        )}
      </section>

      {targetApp && (
        <ReviewModal
          open={Boolean(targetApp)}
          onClose={() => setTargetApp(null)}
          direction="provider_to_student"
          applicationId={targetApp.id}
          gigTitle={targetApp.gigTitle}
          targetName={targetName}
          payout={targetApp.payment}
        />
      )}
    </PageTransition>
  );
}
