import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Mail,
  MapPin,
  Pencil,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { MediaUpload } from '../../components/ui/MediaUpload';
import { PageTransition, STUDIO_EASE } from '../../components/ui/MotionPrimitives';
import { VerificationBadge } from '../../components/ui/VerificationBadge';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { updateProviderProfileDoc } from '../../services/firestoreService';
import { PROVIDER_TYPES } from '../../data/seedData';
import type { ProviderType } from '../../types/gigst';

export function ProviderProfilePage({ viewerRole = 'provider' }: { viewerRole?: 'provider' | 'student' }) {
  const { id } = useParams();
  const { user, providerProfile, refreshProfile } = useAuth();
  const {
    activeProvider,
    getProviderById,
    reviews,
    gigs,
    getProviderReliability,
    saveProviderProfile,
    pushToast,
  } = useApp();

  const provider = viewerRole === 'student' && id ? getProviderById(id) : activeProvider;
  const [editOpen, setEditOpen] = useState(false);

  const [brandName, setBrandName] = useState(activeProvider.brandName);
  const [providerType, setProviderType] = useState<ProviderType>(activeProvider.providerType);
  const [name, setName] = useState(activeProvider.name);
  const [email, setEmail] = useState(activeProvider.email);
  const [websiteUrl, setWebsiteUrl] = useState(activeProvider.websiteUrl);
  const [description, setDescription] = useState(activeProvider.description);
  const [city, setCity] = useState(activeProvider.city);
  const [logoUpload, setLogoUpload] = useState<{ url: string; path: string } | null>(null);

  const displayAvatar =
    viewerRole === 'provider' && providerProfile?.avatarUrl
      ? providerProfile.avatarUrl
      : provider?.avatarUrl;

  if (!provider) {
    return (
      <PageTransition className="space-y-4">
        <p className="text-sm text-[#A5A8B0]">Provider profile not found.</p>
        <Link to="/student/gigs">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to gigs</span>
          </Button>
        </Link>
      </PageTransition>
    );
  }

  const receivedReviews = reviews.filter(
    (r) => r.direction === 'student_to_provider' && r.targetId === provider.id,
  );
  const reliability = getProviderReliability(provider.id);
  const providerGigs = gigs.filter((g) => g.providerId === provider.id && g.status !== 'draft');
  const completedCount = providerGigs.filter((g) => g.status === 'completed').length;
  const displayCompleted = Math.max(provider.completedGigsCount, completedCount);
  const isOwner = viewerRole === 'provider' && provider.id === activeProvider.id;

  const openEdit = () => {
    setBrandName(provider.brandName);
    setProviderType(provider.providerType);
    setName(provider.name);
    setEmail(provider.email);
    setWebsiteUrl(provider.websiteUrl);
    setDescription(provider.description);
    setCity(provider.city);
    setLogoUpload(
      providerProfile?.avatarUrl
        ? { url: providerProfile.avatarUrl, path: providerProfile.avatarStoragePath || '' }
        : null,
    );
    setEditOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    saveProviderProfile({
      brandName,
      providerType,
      name,
      email,
      websiteUrl,
      description,
      city,
    });
    if (user) {
      try {
        await updateProviderProfileDoc(user.uid, {
          brandName,
          providerType,
          name,
          websiteUrl,
          description,
          city,
          ...(logoUpload ? { avatarUrl: logoUpload.url, avatarStoragePath: logoUpload.path } : {}),
        });
        await refreshProfile();
        pushToast('Provider profile saved', 'Synced with your GigST account.', 'teal');
      } catch (err) {
        console.warn('Could not sync provider profile:', err);
      }
    }
    setEditOpen(false);
  };

  return (
    <PageTransition className="space-y-6">
      {viewerRole === 'student' && (
        <Link
          to="/student/gigs"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Explore Gigs</span>
        </Link>
      )}

      {/* Hero reputation header */}
      <section className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <Avatar
              src={displayAvatar}
              alt={provider.brandName}
              initials={provider.initials}
              size="xl"
              tone="teal"
            />
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F6F5F2]">
                  {provider.brandName}
                </h1>
                <VerificationBadge status={provider.verificationStatus} />
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#A5A8B0]">
                <span>{provider.providerType}</span>
                <span aria-hidden="true">·</span>
                <span>Contact: {provider.name}</span>
                {provider.city && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {provider.city}
                    </span>
                  </>
                )}
              </div>

              <p className="text-sm text-[#A5A8B0] max-w-2xl leading-relaxed pt-1">
                {provider.description}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#A5A8B0]">
                {provider.email && (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-[#6E727D]" />
                    {provider.email}
                  </span>
                )}
                {provider.websiteUrl && (
                  <a
                    href={provider.websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#48CBB4] hover:underline"
                  >
                    <span>Website / Social</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {isOwner && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button variant="secondary" size="sm" onClick={openEdit}>
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit details</span>
              </Button>
              <Link to="/provider/onboarding">
                <Button variant="ghost" size="sm">
                  Re-run setup
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Metrics row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7 pt-6 border-t border-[#F6F5F2]/8">
          <div>
            <div className="text-xs text-[#A5A8B0]">Completed gigs</div>
            <div className="font-mono font-tabular text-2xl font-bold text-[#F6F5F2] mt-1">
              {displayCompleted}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#A5A8B0]">Average student rating</div>
            <div className="mt-1">
              {provider.rating !== null && provider.reviewsCount > 0 ? (
                <div className="flex items-baseline gap-2">
                  <span className="font-mono font-tabular text-2xl font-bold text-[#F6F5F2] inline-flex items-center gap-1.5">
                    <Star className="h-4 w-4 fill-[#D6FF69] text-[#D6FF69]" />
                    {provider.rating.toFixed(1)}
                  </span>
                  <span className="text-xs text-[#A5A8B0]">
                    ({provider.reviewsCount}{' '}
                    {provider.reviewsCount === 1 ? 'review' : 'reviews'})
                  </span>
                </div>
              ) : (
                <div className="text-sm font-medium text-[#6E727D] pt-1">
                  No reviews yet
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#A5A8B0]">Payment reliability</div>
            <div className="mt-1">
              {reliability ? (
                <div>
                  <div className="text-sm font-semibold text-[#48CBB4] inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4" />
                    <span>{reliability.label}</span>
                  </div>
                  <div className="text-[11px] text-[#6E727D] mt-0.5">
                    Based on {reliability.count} recorded{' '}
                    {reliability.count === 1 ? 'completion' : 'completions'} (simulation)
                  </div>
                </div>
              ) : (
                <div className="text-sm text-[#6E727D] pt-1">
                  No completed transactions yet
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#A5A8B0]">Response time</div>
            <div className="text-sm font-medium text-[#F6F5F2] mt-2">
              {provider.responseTime}
            </div>
          </div>
        </div>
      </section>

      {/* Honest trust note */}
      <div className="rounded-xl bg-[#191B20]/60 border border-[#F6F5F2]/8 px-4 py-3 text-xs text-[#A5A8B0]">
        <span className="font-semibold text-[#F6F5F2]">Transparency note:</span>{' '}
        {provider.trustNote}
      </div>

      {/* Student feedback section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
              Student feedback
            </h2>
            <p className="text-xs text-[#A5A8B0]">
              Only recorded from students after an approved or paid gig.
            </p>
          </div>
          <span className="font-mono font-tabular text-xs text-[#A5A8B0]">
            {receivedReviews.length}{' '}
            {receivedReviews.length === 1 ? 'review' : 'reviews'}
          </span>
        </div>

        {receivedReviews.length === 0 ? (
          <div className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-8 text-center">
            <p className="text-sm text-[#A5A8B0]">
              No student reviews recorded yet for {provider.brandName}.
            </p>
            <p className="text-xs text-[#6E727D] mt-1">
              Reviews unlock automatically after students complete an approved gig.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {receivedReviews.map((review) => (
              <article
                key={review.id}
                className="rounded-2xl bg-[#191B20] border border-[#F6F5F2]/8 p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      src={review.authorAvatarUrl}
                      alt={review.authorName}
                      initials={review.authorInitials}
                      size="sm"
                      tone="brand"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#F6F5F2] truncate">
                        {review.authorName}
                      </div>
                      <div className="text-[11px] text-[#A5A8B0] truncate">
                        {review.authorRoleLabel} · {review.dateLabel}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono font-tabular text-sm font-bold text-[#D6FF69] inline-flex items-center gap-1 shrink-0">
                    <Star className="h-3.5 w-3.5 fill-[#D6FF69] text-[#D6FF69]" />
                    {review.overall.toFixed(1)}
                  </div>
                </div>

                {review.comment && (
                  <p className="text-sm text-[#F6F5F2]/90 leading-relaxed">
                    “{review.comment}”
                  </p>
                )}

                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] text-[#A5A8B0] pt-3 border-t border-[#F6F5F2]/8">
                  <div className="flex justify-between">
                    <span>Brief quality</span>
                    <span className="font-mono text-[#F6F5F2]">
                      {review.dimensions.workQuality}.0
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Timeliness</span>
                    <span className="font-mono text-[#F6F5F2]">
                      {review.dimensions.deadlineAdherence}.0
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Communication</span>
                    <span className="font-mono text-[#F6F5F2]">
                      {review.dimensions.communication}.0
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Professionalism</span>
                    <span className="font-mono text-[#F6F5F2]">
                      {review.dimensions.professionalism}.0
                    </span>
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
            ))}
          </div>
        )}
      </section>

      {/* Edit provider details modal */}
      <AnimatePresence>
        {editOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleSaveEdit}
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: STUDIO_EASE }}
              className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#191B20] border border-[#F6F5F2]/12 shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#F6F5F2]/8">
                <h2 className="font-display text-lg font-semibold text-[#F6F5F2]">
                  Edit provider details
                </h2>
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="h-9 w-9 rounded-lg inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] hover:bg-[#22252B] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3">
                {user && (
                  <div className="rounded-xl bg-[#101114] border border-[#F6F5F2]/8 p-3.5">
                    <MediaUpload
                      label="Organisation logo / avatar"
                      helper="JPG / PNG / WebP (max 5 MB)"
                      kind="image"
                      compact
                      aspectClass="aspect-square"
                      storageFolder={`profileImages/providers/${user.uid}`}
                      currentUrl={logoUpload?.url || displayAvatar}
                      currentPath={logoUpload?.path}
                      onUploaded={async (res) => {
                        setLogoUpload({ url: res.url, path: res.path });
                        await updateProviderProfileDoc(user.uid, {
                          avatarUrl: res.url,
                          avatarStoragePath: res.path,
                        });
                        await refreshProfile();
                      }}
                      onRemoved={async () => {
                        setLogoUpload(null);
                        await updateProviderProfileDoc(user.uid, {
                          avatarUrl: '',
                          avatarStoragePath: '',
                        });
                        await refreshProfile();
                      }}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#A5A8B0] mb-1">
                    Provider / organisation name
                  </label>
                  <input
                    type="text"
                    required
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3.5 text-sm text-[#F6F5F2]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#A5A8B0] mb-1">
                    Provider type
                  </label>
                  <select
                    value={providerType}
                    onChange={(e) => setProviderType(e.target.value as ProviderType)}
                    className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3.5 text-sm text-[#F6F5F2]"
                  >
                    {PROVIDER_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#A5A8B0] mb-1">
                      Contact name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3.5 text-sm text-[#F6F5F2]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#A5A8B0] mb-1">
                      City
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3.5 text-sm text-[#F6F5F2]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#A5A8B0] mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3.5 text-sm text-[#F6F5F2]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#A5A8B0] mb-1">
                    Website / social link
                  </label>
                  <input
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3.5 text-sm text-[#F6F5F2]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#A5A8B0] mb-1">
                    Short description
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-xl bg-[#101114] border border-[#F6F5F2]/10 px-3.5 py-2.5 text-sm text-[#F6F5F2] resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F6F5F2]/8">
                <Button type="button" variant="secondary" size="sm" onClick={() => setEditOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="teal" size="sm">
                  Save changes
                </Button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
