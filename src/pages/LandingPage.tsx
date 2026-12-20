import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Lock, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { RegularGigCard } from '../components/cards/RegularGigCard';
import { SquadSplitCard } from '../components/cards/SquadSplitCard';
import { LandingHeader } from '../components/layout/LandingHeader';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { STUDIO_EASE } from '../components/ui/MotionPrimitives';
import { Wordmark } from '../components/ui/Wordmark';
import { useTheme } from '../context/ThemeContext';
import { DEMO_GIGS, MEDIA_ASSETS } from '../data/mockData';

const MARQUEE_ITEMS: Array<{ text: string; accent?: boolean }> = [
  { text: 'CANVA DESIGN' },
  { text: 'REELS & VIDEO' },
  { text: 'NO RESUME REQUIRED', accent: true },
  { text: 'APP QA TESTING' },
  { text: '2-PERSON SQUADS', accent: true },
  { text: 'FAST TURNAROUNDS' },
];

const HOW_IT_WORKS = [
  {
    index: '01.',
    title: 'Pick a scoped starter gig',
    body: 'Every brief lists fixed rupee payout, turnaround hours, and deliverables upfront—zero vague job posts or unpaid trials.',
  },
  {
    index: '02.',
    title: 'Send a 2-min mini proof',
    body: 'No resume needed. Share one real sample link or file, collaborate directly with startups or clubs, and deliver between lectures.',
  },
  {
    index: '03.',
    title: 'Track milestones & build proof',
    body: 'Move cleanly from Applied → Selected → In Progress → Approved → Paid, turning every gig into verified proof of work.',
  },
];

export function LandingPage() {
  const { isLight } = useTheme();
  const soloGig = DEMO_GIGS.find((g) => g.payment === 500 && !g.isQuick) || DEMO_GIGS[0];
  const squadGig =
    DEMO_GIGS.find((g) => g.hiringType === 'Team' || g.squadSplitMeta?.enabled) ||
    DEMO_GIGS[4];

  return (
    <div
      className={`min-h-dvh flex flex-col transition-colors duration-200 ${
        isLight ? 'text-[#111216]' : 'text-[#F6F5F2]'
      }`}
    >
      <LandingHeader />

      <main className="flex-1 pt-16">
        {/* Hero Split — Dramatic crimson geometric canvas + dark dot-grid right edge in Light Mode */}
        <section className="relative overflow-hidden">
          {isLight ? (
            <>
              {/* Solid crimson vertical geometric column */}
              <div
                aria-hidden="true"
                className="pointer-events-none hidden md:block absolute top-0 bottom-0 right-[18%] w-[20%] bg-[#E62E3D]"
              />
              {/* Deep obsidian dot-grid right edge */}
              <div
                aria-hidden="true"
                className="pointer-events-none hidden md:block absolute top-0 bottom-0 right-0 w-[21%] hero-dark-edge-dots keep-dark overflow-hidden"
              >
                {/* Upper sweeping crimson circle arc */}
                <div className="absolute -top-24 -left-24 w-[280px] h-[280px] rounded-full bg-[#E62E3D]" />
                {/* Lower bold crimson circle arc */}
                <div className="absolute -bottom-28 -right-14 w-[310px] h-[310px] rounded-full bg-[#E62E3D]" />
              </div>
              {/* Subtle mobile crimson accent block */}
              <div
                aria-hidden="true"
                className="pointer-events-none md:hidden absolute -bottom-20 -right-16 w-[280px] h-[280px] rounded-full bg-[#E62E3D]/14"
              />
            </>
          ) : (
            <>
              {/* Dark Mode abstract crimson geometric arcs */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 right-[8%] w-[520px] h-[520px] rounded-full bg-[#B91C2B]/24 blur-[90px]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none hidden md:block absolute top-0 right-0 w-[38%] h-full bg-gradient-to-bl from-[#9D1724]/85 via-[#5E0E17]/40 to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none hidden md:block absolute -bottom-24 -right-20 w-[340px] h-[340px] rounded-full bg-[#E0283A]/72"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none hidden md:block absolute -top-20 -right-12 w-[260px] h-[260px] rounded-full border-[38px] border-[#0D0E12]/60"
              />
            </>
          )}

          <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
              {/* Left Monumental Headline */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, ease: STUDIO_EASE }}
                className="lg:col-span-6"
              >
                <h1
                  className={`font-display font-bold uppercase text-[clamp(2.85rem,6vw,4.75rem)] leading-[0.98] tracking-[-0.035em] ${
                    isLight ? 'text-[#111216]' : 'text-[#F6F5F2]'
                  }`}
                >
                  Turn skills
                  <br />
                  into your
                  <br />
                  first{' '}
                  <span
                    className={`relative inline-block ${
                      isLight ? 'text-[#E62E3D]' : 'text-[#F04452]'
                    }`}
                  >
                    ₹500.
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 210 22"
                      className={`absolute left-0 -bottom-2 w-full h-4 ${
                        isLight ? 'text-[#E62E3D]' : 'text-[#F04452]'
                      }`}
                      fill="none"
                    >
                      <path
                        d="M3 15C56 5 138 3 207 11"
                        stroke="currentColor"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </h1>

                <p
                  className={`mt-7 text-base sm:text-lg max-w-[46ch] leading-relaxed ${
                    isLight ? 'text-[#4B4F58]' : 'text-[#C9CBD1]'
                  }`}
                >
                  Zero resume. Short-term micro-gigs for college students. Build real
                  proof of work across design, reels, copy, and code.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <Link to="/student/gigs">
                    <Button
                      variant="primary"
                      size="lg"
                      className={`group ${
                        isLight
                          ? '!bg-[#111216] !text-white hover:!bg-[#E62E3D] !shadow-[0_12px_26px_-10px_rgba(17,18,22,0.55)] hover:!shadow-[0_14px_28px_-10px_rgba(230,46,61,0.55)]'
                          : ''
                      }`}
                    >
                      <span>Explore Gigs</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </Button>
                  </Link>
                  <a href="#how-it-works">
                    <Button
                      variant="outline"
                      size="lg"
                      className={`group ${
                        isLight
                          ? '!bg-white !text-[#111216] !border-black/25 hover:!border-[#E62E3D] hover:!text-[#E62E3D] hover:!bg-white shadow-sm'
                          : ''
                      }`}
                    >
                      <span>How It Works</span>
                      <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </Button>
                  </a>
                </div>

                {/* Stacked avatar row (honest prototype label) */}
                <div className="mt-8 flex items-center gap-3">
                  <div className="flex -space-x-2">
                    <Avatar
                      src={MEDIA_ASSETS.studentAvatar}
                      alt="Student sample"
                      initials="AK"
                      size="sm"
                      tone="brand"
                      className={isLight ? 'ring-2 ring-[#F7F7F5]' : 'ring-2 ring-[#0D0E12]'}
                    />
                    <Avatar
                      src={MEDIA_ASSETS.providerAvatar}
                      alt="Provider sample"
                      initials="MN"
                      size="sm"
                      tone="teal"
                      className={isLight ? 'ring-2 ring-[#F7F7F5]' : 'ring-2 ring-[#0D0E12]'}
                    />
                    <Avatar
                      alt="Campus peer"
                      initials="DM"
                      size="sm"
                      tone="lime"
                      className={isLight ? 'ring-2 ring-[#F7F7F5]' : 'ring-2 ring-[#0D0E12]'}
                    />
                    <Avatar
                      alt="Campus peer"
                      initials="KR"
                      size="sm"
                      tone="neutral"
                      className={isLight ? 'ring-2 ring-[#F7F7F5]' : 'ring-2 ring-[#0D0E12]'}
                    />
                  </div>
                  <span
                    className={`text-xs sm:text-sm ${
                      isLight ? 'text-[#525660]' : 'text-[#A5A8B0]'
                    }`}
                  >
                    Interactive student &amp; brand marketplace preview
                  </span>
                </div>
              </motion.div>

              {/* Right Layered Tilted Floating Cards with straighten + lift hover */}
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.52, delay: 0.08, ease: STUDIO_EASE }}
                className="lg:col-span-6 relative min-h-[340px] sm:min-h-[390px] flex items-center justify-center"
              >
                <div className="relative w-full max-w-[540px] h-[340px] sm:h-[380px]">
                  {/* White floating Kanban pill top-right */}
                  <div className="hero-float-card keep-dark absolute top-2 right-0 sm:right-2 z-20 rotate-[3deg] rounded-full bg-[#FFFFFF] text-[#141519] border border-[#E62E3D]/35 px-4 py-2 text-[11px] sm:text-xs font-semibold shadow-[0_14px_30px_-12px_rgba(0,0,0,0.35)] hover:shadow-[0_20px_38px_-12px_rgba(230,46,61,0.4)] whitespace-nowrap cursor-default">
                    Kanban: Applied → Selected → Paid
                  </div>

                  {/* Primary tilted ₹500 dark card (stays dark in BOTH modes) */}
                  <div className="hero-float-card keep-dark absolute top-8 left-0 sm:left-4 z-10 w-[260px] sm:w-[295px] rotate-[-4deg] rounded-2xl bg-[#111216] border border-[#E62E3D]/45 hover:border-[#F04452] p-5 shadow-[0_28px_54px_-18px_rgba(0,0,0,0.65)] hover:shadow-[0_32px_60px_-16px_rgba(230,46,61,0.38)] cursor-default">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display font-tabular text-3xl font-bold text-[#F6F5F2] leading-none">
                          ₹500
                        </div>
                        <div className="mt-1 text-[10px] font-bold tracking-[0.08em] uppercase text-[#A5A8B0]">
                          Starter Brief
                        </div>
                      </div>
                      <span className="h-9 w-9 rounded-xl bg-[#F04452]/20 border border-[#F04452]/45 flex items-center justify-center text-[#F04452]">
                        <Lock className="h-4 w-4" />
                      </span>
                    </div>

                    <p className="mt-5 text-xs font-medium text-[#D6D8DF]">
                      Roast &amp; Crumb · Launch Reel Edit
                    </p>
                    <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#2A2D35] overflow-hidden">
                      <div className="h-full w-2/3 rounded-full bg-[#E62E3D]" />
                    </div>
                    <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#48C78E]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Scope &amp; deliverables locked</span>
                    </div>
                  </div>

                  {/* Overlapping 2-Min Mini Proof card — crisp white in light mode, dark in dark mode */}
                  <div
                    className={`hero-float-card absolute top-[134px] right-0 sm:right-2 z-30 w-[240px] sm:w-[275px] rotate-[4deg] rounded-2xl p-5 cursor-default ${
                      isLight
                        ? 'bg-[#FFFFFF] border border-black/10 text-[#111216] shadow-[0_24px_48px_-14px_rgba(15,16,20,0.32)] hover:border-[#E62E3D]/45 hover:shadow-[0_28px_52px_-14px_rgba(15,16,20,0.42)]'
                        : 'bg-[#1B1D23]/95 backdrop-blur-md border border-[#F6F5F2]/16 text-[#F6F5F2] shadow-[0_24px_50px_-16px_rgba(0,0,0,0.85)] hover:border-[#F04452]/55'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-display text-sm sm:text-base font-bold">
                      <span>2-Min Mini Proof</span>
                      <CheckCircle2
                        className={`h-4 w-4 ${isLight ? 'text-[#525660]' : 'text-[#A5A8B0]'}`}
                      />
                    </div>
                    <p
                      className={`mt-1.5 text-xs leading-snug ${
                        isLight ? 'text-[#525660]' : 'text-[#A5A8B0]'
                      }`}
                    >
                      No resume required · Upload 1 sample link or file
                    </p>
                  </div>

                  {/* White tilted Squad Split pill bottom-center */}
                  <div className="hero-float-card keep-dark absolute bottom-6 left-10 sm:left-24 z-30 rotate-[-3deg] inline-flex items-center gap-2.5 rounded-full bg-[#FFFFFF] text-[#141519] border border-[#E62E3D]/35 pl-2 pr-4 py-1.5 shadow-[0_18px_38px_-12px_rgba(0,0,0,0.45)] hover:shadow-[0_22px_42px_-12px_rgba(230,46,61,0.38)] cursor-default">
                    <div className="flex -space-x-2">
                      <Avatar
                        src={MEDIA_ASSETS.studentAvatar}
                        alt="Member 1"
                        initials="AK"
                        size="xs"
                        tone="brand"
                        className="ring-2 ring-white"
                      />
                      <Avatar
                        src={MEDIA_ASSETS.providerAvatar}
                        alt="Member 2"
                        initials="DM"
                        size="xs"
                        tone="teal"
                        className="ring-2 ring-white"
                      />
                    </div>
                    <span className="text-xs font-semibold whitespace-nowrap">
                      Squad Split:{' '}
                      <span className="text-[#E62E3D] font-tabular">₹500 + ₹500</span>
                    </span>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Bold Full-Width Black Marquee Strip — stays black in BOTH Light & Dark modes */}
        <section
          aria-label="Gig categories ticker"
          className="keep-dark border-y border-white/10 bg-[#0F1014] overflow-hidden py-4"
        >
          <div className="marquee-track items-center gap-8">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map(
              (item, idx) => (
                <div
                  key={`${item.text}-${idx}`}
                  className="inline-flex items-center gap-8 shrink-0"
                >
                  <Star className="h-3.5 w-3.5 text-[#F04452] fill-[#F04452]" aria-hidden="true" />
                  <span
                    className={`font-display text-sm sm:text-base font-bold tracking-[0.06em] uppercase whitespace-nowrap ${
                      item.accent ? 'text-[#F04452]' : 'text-[#F6F5F2]'
                    }`}
                  >
                    {item.text}
                  </span>
                </div>
              ),
            )}
          </div>
        </section>

        {/* Dynamic Asymmetric Preview */}
        <section
          id="preview"
          className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-4 flex flex-col justify-center pr-2">
              <p
                className={`text-xs font-semibold mb-2 ${
                  isLight ? 'text-[#525660]' : 'text-[#F04452]'
                }`}
              >
                Dynamic Asymmetric Preview
              </p>
              <h2
                className={`font-display font-bold uppercase text-2xl sm:text-3xl leading-[1.12] ${
                  isLight ? 'text-[#111216]' : 'text-[#F6F5F2]'
                }`}
              >
                <span className="inline-flex items-center gap-2 text-[#E62E3D] mr-2">
                  <Star className="h-5 w-5 fill-[#E62E3D] -mt-1" />
                </span>
                Live starter gigs — earn your first ₹500
              </h2>
              <p
                className={`mt-3 text-sm leading-relaxed ${
                  isLight ? 'text-[#525660]' : 'text-[#A5A8B0]'
                }`}
              >
                Work solo on crisp ₹300–₹700 briefs or pair up in a 2-person squad to
                split larger deliverables fairly.
              </p>
              <div className="mt-6">
                <Link to="/student/home">
                  <Button
                    variant="outline"
                    size="sm"
                    className={`group ${
                      isLight
                        ? '!bg-white !text-[#111216] !border-black/20 hover:!border-[#E62E3D] hover:!text-[#E62E3D]'
                        : ''
                    }`}
                  >
                    <span>Open Student workspace</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-4">
              <RegularGigCard gig={soloGig} variant="typographic" />
            </div>

            <div className="lg:col-span-4">
              <SquadSplitCard gig={squadGig} />
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className={`border-t transition-colors ${
            isLight
              ? 'border-black/8 bg-white/70'
              : 'border-[#F6F5F2]/8 bg-[#121318]/80'
          }`}
        >
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-bold tracking-[0.06em] uppercase text-[#E62E3D] mb-2">
                How GigST works
              </p>
              <h2
                className={`font-display text-2xl sm:text-3xl font-bold ${
                  isLight ? 'text-[#111216]' : 'text-[#F6F5F2]'
                }`}
              >
                From skill to paid proof without job-board clutter
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {HOW_IT_WORKS.map((step) => (
                <div
                  key={step.index}
                  className="card-solo rounded-2xl p-6 flex flex-col gap-3 hover:-translate-y-1 cursor-default"
                >
                  <span
                    className={`font-display font-tabular text-sm font-bold ${
                      isLight ? 'text-[#E62E3D]' : 'text-[#F5B441]'
                    }`}
                  >
                    {step.index}
                  </span>
                  <h3
                    className={`font-display text-xl font-bold ${
                      isLight ? 'text-[#111216]' : 'text-[#F6F5F2]'
                    }`}
                  >
                    {step.title}
                  </h3>
                  <p
                    className={`text-sm leading-relaxed ${
                      isLight ? 'text-[#525660]' : 'text-[#A5A8B0]'
                    }`}
                  >
                    {step.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="keep-dark relative overflow-hidden border-t border-white/10 bg-[#0B0C0F] text-[#F6F5F2]">
        {/* Subtle ambient crimson aura behind the glowing footer marks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[560px] h-[240px] rounded-full bg-[#F04452]/14 blur-[90px]"
        />

        <div className="relative max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-8">
          {/* Featured Student Tribe + Glowing Built for BY GENZ showcase */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-10 sm:gap-16 pb-12 border-b border-white/10">
            <img
              src="/assets/student-tribe-logo.png"
              alt="st. Student Tribe"
              className="st-logo-glow h-20 sm:h-24 w-auto object-contain select-none"
            />

            <span
              aria-hidden="true"
              className="hidden sm:block h-16 w-px bg-gradient-to-b from-transparent via-white/20 to-transparent"
            />

            <img
              src="/assets/built-for-by-genz.png"
              alt="Built for GenZ by GenZ"
              className="genz-neon-glow h-24 sm:h-28 w-auto object-contain select-none cursor-pointer"
            />
          </div>

          {/* Bottom bar */}
          <div className="pt-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <Wordmark size="sm" tone="dark" />
              <span className="text-xs text-[#8D919B]">
                Your skills. Real gigs. First ₹500. · Demonstration preview build
              </span>
            </div>
            <div className="flex items-center gap-5 text-xs text-[#B5B8C0]">
              <Link
                to="/student/home"
                className="nav-link-hover hover:text-[#F04452] transition-colors"
              >
                Student Home
              </Link>
              <Link
                to="/student/gigs"
                className="nav-link-hover hover:text-[#F04452] transition-colors"
              >
                Explore Gigs
              </Link>
              <Link
                to="/provider/home"
                className="nav-link-hover hover:text-[#F04452] transition-colors"
              >
                Provider Home
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
