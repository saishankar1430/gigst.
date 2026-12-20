import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Globe,
  Info,
  Mail,
  MapPin,
  User,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { STUDIO_EASE } from '../../components/ui/MotionPrimitives';
import { VerificationBadge } from '../../components/ui/VerificationBadge';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Wordmark } from '../../components/ui/Wordmark';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { db } from '../../firebase';
import { updateProviderProfileDoc } from '../../services/firestoreService';
import { PROVIDER_TYPES } from '../../data/seedData';
import type { ProviderType } from '../../types/gigst';

const TYPE_DESCRIPTIONS: Record<ProviderType, string> = {
  Brand: 'Consumer or campus-facing brand commissioning creative work.',
  Startup: 'Early-stage team hiring students for fast sprints and research.',
  'Small business': 'Local cafe, studio, or shop with short-term gigs.',
  Individual: 'Founder, researcher, or professional needing a helping hand.',
  'Content creator': 'YouTuber, podcaster, or creator hiring editors or writers.',
  'Campus organisation': 'Student club, fest team, or community chapter.',
};

export function ProviderOnboarding() {
  const { user, refreshProfile } = useAuth();
  const { activeProvider, saveProviderProfile } = useApp();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2>(1);
  const [providerType, setProviderType] = useState<ProviderType>(
    activeProvider.providerType || 'Small business',
  );
  const [brandName, setBrandName] = useState(activeProvider.brandName || '');
  const [name, setName] = useState(activeProvider.name || '');
  const [email, setEmail] = useState(activeProvider.email || '');
  const [websiteUrl, setWebsiteUrl] = useState(activeProvider.websiteUrl || '');
  const [description, setDescription] = useState(activeProvider.description || '');
  const [city, setCity] = useState(activeProvider.city || '');
  const [error, setError] = useState('');

  const handleNext = () => {
    setError('');
    if (!brandName.trim()) {
      setError('Enter your brand, business, or organisation name.');
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!brandName.trim() || !name.trim() || !email.trim()) {
      setError('Provider name, contact name, and email are required.');
      return;
    }
    if (!description.trim() || description.trim().length < 12) {
      setError('Add a short description (at least 12 characters) so students know who is hiring.');
      return;
    }
    saveProviderProfile(
      {
        brandName,
        providerType,
        name,
        email,
        websiteUrl,
        description,
        city,
      },
      true,
    );
    if (user) {
      try {
        await updateProviderProfileDoc(user.uid, {
          brandName: brandName.trim(),
          providerType,
          name: name.trim(),
          websiteUrl: websiteUrl.trim(),
          description: description.trim(),
          city: city.trim(),
          onboardingCompleted: true,
        });
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: name.trim(),
          onboardingCompleted: true,
          updatedAt: serverTimestamp(),
        });
        await refreshProfile();
      } catch (err) {
        console.warn('Provider onboarding cloud sync skipped:', err);
      }
    }
    navigate('/provider/home');
  };

  return (
    <div className="min-h-dvh bg-[#101114] text-[#F6F5F2] flex flex-col">
      <header className="h-16 border-b border-[#F6F5F2]/8 px-4 sm:px-8 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center">
          <Wordmark size="md" />
        </Link>
        <div className="flex items-center gap-3">
          <VerificationBadge status={activeProvider.verificationStatus} />
          <Link
            to="/provider/home"
            className="text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2] transition-colors"
          >
            Skip to dashboard
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="mb-8">
          <div className="flex items-center justify-between text-xs text-[#A5A8B0] mb-3">
            <span className="font-medium text-[#48CBB4]">Provider setup</span>
            <span className="font-mono font-tabular">Step {step} of 2</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#22252B] overflow-hidden">
            <motion.div
              animate={{ scaleX: step / 2 }}
              transition={{ duration: 0.35, ease: STUDIO_EASE }}
              style={{ transformOrigin: 'left center' }}
              className="h-full w-full bg-[#48CBB4] rounded-full"
            />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {step === 1 ? (
            <motion.div
              key="step1"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: STUDIO_EASE }}
              className="space-y-6"
            >
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F6F5F2]">
                  Tell students who is hiring
                </h1>
                <p className="text-sm text-[#A5A8B0] mt-2 leading-relaxed">
                  Clear provider profiles help students apply with confidence. New and demo accounts are honestly marked until real verification is implemented.
                </p>
              </div>

              <div className="space-y-3">
                <label className="block text-sm font-medium text-[#F6F5F2]">
                  Provider type
                </label>
                <div className="grid sm:grid-cols-2 gap-3">
                  {PROVIDER_TYPES.map((type) => {
                    const selected = providerType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setProviderType(type)}
                        className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#48CBB4]/10 border-[#48CBB4]/50'
                            : 'bg-[#191B20] border-[#F6F5F2]/8 hover:border-[#F6F5F2]/18'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#F6F5F2]">
                            {type}
                          </span>
                          {selected && (
                            <span className="h-5 w-5 rounded-full bg-[#48CBB4] text-[#101114] inline-flex items-center justify-center">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#A5A8B0] mt-1 leading-snug">
                          {TYPE_DESCRIPTIONS[type]}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="provider-brand-name"
                  className="block text-sm font-medium text-[#F6F5F2]"
                >
                  Provider / organisation name
                </label>
                <div className="relative">
                  <Building2 className="h-4 w-4 text-[#6E727D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="provider-brand-name"
                    type="text"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    placeholder="e.g. Roast & Crumb Coffee"
                    className="w-full h-11 rounded-xl bg-[#191B20] border border-[#F6F5F2]/10 pl-10 pr-4 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:outline-none focus:border-[#48CBB4]/60"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs text-[#F48A93] bg-[#F04452]/10 border border-[#F04452]/25 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between pt-2">
                <Link
                  to="/provider/home"
                  className="text-xs text-[#A5A8B0] hover:text-[#F6F5F2]"
                >
                  Cancel
                </Link>
                <Button type="button" variant="teal" onClick={handleNext}>
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="step2"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: STUDIO_EASE }}
              className="space-y-5"
            >
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F6F5F2]">
                  Contact & public details
                </h1>
                <p className="text-sm text-[#A5A8B0] mt-2">
                  Shown on your reputation profile and every gig you publish.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="contact-name" className="block text-sm font-medium text-[#F6F5F2]">
                    Contact name
                  </label>
                  <div className="relative">
                    <User className="h-4 w-4 text-[#6E727D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full h-11 rounded-xl bg-[#191B20] border border-[#F6F5F2]/10 pl-10 pr-4 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:outline-none focus:border-[#48CBB4]/60"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contact-email" className="block text-sm font-medium text-[#F6F5F2]">
                    Contact email
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-[#6E727D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@brand.com"
                      className="w-full h-11 rounded-xl bg-[#191B20] border border-[#F6F5F2]/10 pl-10 pr-4 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:outline-none focus:border-[#48CBB4]/60"
                    />
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="website-url" className="block text-sm font-medium text-[#F6F5F2]">
                    Website or social link{' '}
                    <span className="text-xs font-normal text-[#6E727D]">(optional)</span>
                  </label>
                  <div className="relative">
                    <Globe className="h-4 w-4 text-[#6E727D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="website-url"
                      type="url"
                      value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                      placeholder="https://instagram.com/..."
                      className="w-full h-11 rounded-xl bg-[#191B20] border border-[#F6F5F2]/10 pl-10 pr-4 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:outline-none focus:border-[#48CBB4]/60"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="provider-city" className="block text-sm font-medium text-[#F6F5F2]">
                    Location{' '}
                    <span className="text-xs font-normal text-[#6E727D]">(where relevant)</span>
                  </label>
                  <div className="relative">
                    <MapPin className="h-4 w-4 text-[#6E727D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="provider-city"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Bengaluru"
                      className="w-full h-11 rounded-xl bg-[#191B20] border border-[#F6F5F2]/10 pl-10 pr-4 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:outline-none focus:border-[#48CBB4]/60"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="provider-desc" className="block text-sm font-medium text-[#F6F5F2]">
                  Short description
                </label>
                <textarea
                  id="provider-desc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what your brand or team does and what kinds of short gigs you post..."
                  className="w-full rounded-xl bg-[#191B20] border border-[#F6F5F2]/10 px-4 py-3 text-sm text-[#F6F5F2] placeholder:text-[#6E727D] focus:outline-none focus:border-[#48CBB4]/60 resize-none"
                />
              </div>

              <div className="rounded-xl bg-[#191B20] border border-[#F6F5F2]/8 p-4 flex items-start gap-3">
                <Info className="h-4 w-4 text-[#A5A8B0] mt-0.5 shrink-0" />
                <div className="text-xs text-[#A5A8B0] leading-relaxed">
                  <span className="font-semibold text-[#F6F5F2]">Honest verification status:</span>{' '}
                  This account is labeled{' '}
                  <span className="text-[#F6F5F2] font-medium">
                    {activeProvider.verificationStatus}
                  </span>
                  . GigST does not fabricate verification badges before real domain or ID checks are built.
                </div>
              </div>

              {error && (
                <p className="text-xs text-[#F48A93] bg-[#F04452]/10 border border-[#F04452]/25 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between pt-2">
                <Button type="button" variant="secondary" onClick={() => setStep(1)}>
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back</span>
                </Button>
                <Button type="submit" variant="teal">
                  <Check className="h-4 w-4" />
                  <span>Save provider profile</span>
                </Button>
              </div>
            </motion.div>
          )}
        </form>
      </main>
    </div>
  );
}
