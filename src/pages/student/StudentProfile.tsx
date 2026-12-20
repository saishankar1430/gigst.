import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Flame,
  Plus,
  RotateCcw,
  Settings,
  Share2,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { MilestoneCard } from '../../components/cards/MilestoneCard';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { MediaUpload } from '../../components/ui/MediaUpload';
import { PageTransition, STUDIO_EASE } from '../../components/ui/MotionPrimitives';
import { SkillEvidenceBadge } from '../../components/ui/SkillEvidenceBadge';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { updateStudentProfileDoc } from '../../services/firestoreService';
import type { UploadResult } from '../../services/storageService';
import {
  MEDIA_ASSETS,
  ONBOARDING_INTERESTS,
  ONBOARDING_TOOLS,
} from '../../data/seedData';
import type { PortfolioLink, SkillEntry, WorkMode } from '../../types/gigst';
import { formatINR } from '../../utils/matching';

export function StudentProfilePage() {
  const { user, studentProfile, refreshProfile } = useAuth();
  const { student, applications, reviews, earningsTotals, updateStudent, pushToast } = useApp();
  const [editOpen, setEditOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const manageSectionRef = useRef<HTMLDivElement>(null);
  const portfolioInputRef = useRef<HTMLInputElement>(null);

  // Edit form states
  const [name, setName] = useState(student.name);
  const [college, setCollege] = useState(student.college);
  const [course, setCourse] = useState(student.course);
  const [year, setYear] = useState(student.year);
  const [bio, setBio] = useState(student.bio);
  const [hours, setHours] = useState(student.availability.hoursPerWeek);
  const [workMode, setWorkMode] = useState<WorkMode>(student.availability.workMode);

  // Add skill / portfolio inline controls
  const [newSkillName, setNewSkillName] = useState('');
  const [newPortfolioLabel, setNewPortfolioLabel] = useState('');
  const [newPortfolioUrl, setNewPortfolioUrl] = useState('');
  const [newPortfolioSkill, setNewPortfolioSkill] = useState('');
  const [uploadedAvatar, setUploadedAvatar] = useState<{ url: string; path: string } | null>(null);
  const [uploadedPortfolioImg, setUploadedPortfolioImg] = useState<UploadResult | null>(null);

  const displayAvatar = studentProfile?.avatarUrl || student.avatarUrl;

  const openEditor = () => {
    setName(student.name);
    setCollege(student.college);
    setCourse(student.course);
    setYear(student.year);
    setBio(student.bio);
    setHours(student.availability.hoursPerWeek);
    setWorkMode(student.availability.workMode);
    setUploadedAvatar(
      studentProfile?.avatarUrl
        ? { url: studentProfile.avatarUrl, path: studentProfile.avatarStoragePath || '' }
        : null,
    );
    setEditOpen(true);
  };

  const scrollToManage = (focusPortfolio = false) => {
    setManageOpen(true);
    setTimeout(() => {
      manageSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (focusPortfolio) {
        setTimeout(() => portfolioInputRef.current?.focus(), 260);
      }
    }, 60);
  };

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    const cleanName = name.trim() || student.name;
    const cleanCollege = college.trim() || student.college;
    const cleanCourse = course.trim() || student.course;
    const cleanYear = year.trim() || student.year;
    const cleanBio = bio.trim();

    updateStudent((prev) => ({
      ...prev,
      name: cleanName,
      college: cleanCollege,
      course: cleanCourse,
      year: cleanYear,
      bio: cleanBio,
      avatarUrl: uploadedAvatar ? uploadedAvatar.url : prev.avatarUrl,
      availability: {
        ...prev.availability,
        hoursPerWeek: hours,
        workMode,
      },
    }));

    if (user) {
      try {
        await updateStudentProfileDoc(user.uid, {
          name: cleanName,
          college: cleanCollege,
          course: cleanCourse,
          year: cleanYear,
          bio: cleanBio,
          ...(uploadedAvatar
            ? { avatarUrl: uploadedAvatar.url, avatarStoragePath: uploadedAvatar.path }
            : {}),
          availability: {
            hoursPerWeek: hours,
            workMode,
            preferredCategories: student.availability.preferredCategories,
          },
        });
        await refreshProfile();
        pushToast('Profile saved', 'Synced with your GigST account.', 'teal');
      } catch (err) {
        pushToast('Saved locally', err instanceof Error ? err.message : 'Cloud sync skipped.', 'brand');
      }
    } else {
      pushToast('Profile updated', 'Changes saved locally.', 'teal');
    }
    setEditOpen(false);
  };

  const handleAddSkill = () => {
    const trimmed = newSkillName.trim();
    if (!trimmed) return;
    if (student.skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      pushToast('Skill already listed', trimmed, 'neutral');
      return;
    }
    const created: SkillEntry = {
      id: `sk-${Date.now()}`,
      name: trimmed,
      evidence: 'self-reported',
      source: 'Added manually (self-reported)',
    };
    updateStudent((prev) => ({ ...prev, skills: [...prev.skills, created] }));
    setNewSkillName('');
    pushToast('Skill added as Self-reported', 'Link a sample to upgrade its evidence.', 'lime');
  };

  const handleRemoveSkill = (id: string) => {
    updateStudent((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s.id !== id),
    }));
  };

  const handleAddPortfolio = async () => {
    const label = newPortfolioLabel.trim();
    const url = newPortfolioUrl.trim() || uploadedPortfolioImg?.url || '';
    if (!label || !url) {
      pushToast('Add a label and either a URL or uploaded image', undefined, 'brand');
      return;
    }
    const link: PortfolioLink = {
      id: `pf-${Date.now()}`,
      label,
      url,
      relatedSkill: newPortfolioSkill || undefined,
    };
    const nextLinks = [link, ...student.portfolioLinks];
    updateStudent((prev) => ({
      ...prev,
      portfolioLinks: nextLinks,
      skills: prev.skills.map((sk) =>
        newPortfolioSkill &&
        sk.name.toLowerCase() === newPortfolioSkill.toLowerCase() &&
        sk.evidence === 'self-reported'
          ? {
              ...sk,
              evidence: 'portfolio-backed',
              source: `Backed by ${label}`,
            }
          : sk,
      ),
    }));

    if (user) {
      try {
        await updateStudentProfileDoc(user.uid, {
          portfolioLinks: [
            {
              id: link.id,
              label: link.label,
              url: link.url,
              imageUrl: uploadedPortfolioImg?.url || '',
              imageStoragePath: uploadedPortfolioImg?.path || '',
              relatedSkill: link.relatedSkill || '',
              sourceType: 'self-uploaded',
            },
            ...(studentProfile?.portfolioLinks || []),
          ],
        });
        await refreshProfile();
      } catch (err) {
        console.warn('Could not sync portfolio item:', err);
      }
    }

    setNewPortfolioLabel('');
    setNewPortfolioUrl('');
    setNewPortfolioSkill('');
    setUploadedPortfolioImg(null);
    pushToast(
      'Self-uploaded proof added',
      newPortfolioSkill ? `${newPortfolioSkill} upgraded to Portfolio-backed.` : label,
      'teal',
    );
  };

  const toggleInterest = (item: string) => {
    updateStudent((prev) => ({
      ...prev,
      interests: prev.interests.includes(item)
        ? prev.interests.filter((x) => x !== item)
        : [...prev.interests, item],
    }));
  };

  const toggleTool = (item: string) => {
    updateStudent((prev) => ({
      ...prev,
      tools: prev.tools.includes(item)
        ? prev.tools.filter((x) => x !== item)
        : [...prev.tools, item],
    }));
  };

  const handleShareProfile = () => {
    const targetUrl =
      student.portfolioLinks[0]?.url || window.location.href;
    try {
      navigator.clipboard?.writeText(targetUrl);
    } catch {
      // ignore clipboard restrictions
    }
    pushToast('Profile link copied', targetUrl, 'teal');
  };

  const verifiedWork = useMemo(
    () =>
      applications.filter(
        (a) => a.studentId === student.id && (a.status === 'Paid' || a.status === 'Approved'),
      ),
    [applications, student.id],
  );

  const studentReviews = useMemo(
    () =>
      reviews.filter(
        (r) => r.direction === 'provider_to_student' && r.targetId === student.id,
      ),
    [reviews, student.id],
  );
  const latestReview = studentReviews[0];

  // Honest 2-row activity matrix derived from real completed & active applications
  const activityBlocks = useMemo(() => {
    const totalSlots = 28;
    const completed = verifiedWork.length;
    const active = applications.filter(
      (a) => a.studentId === student.id && a.status !== 'Rejected',
    ).length;
    return Array.from({ length: totalSlots }, (_, idx) => {
      if (idx >= totalSlots - completed * 3) return 'high';
      if (idx >= totalSlots - (completed * 3 + active * 2)) return 'mid';
      return 'idle';
    });
  }, [verifiedWork.length, applications, student.id]);

  const proofImages = [MEDIA_ASSETS.reelEditing, MEDIA_ASSETS.posterDesign, MEDIA_ASSETS.campusPhoto];

  return (
    <PageTransition className="space-y-8">
      {/* Main Reference Layout from Image 3 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT RAIL: Crimson Hero Profile Card + First ₹500 Milestone */}
        <div className="lg:col-span-4 space-y-6">
          <section className="card-profile-hero rounded-2xl p-6 sm:p-7 flex flex-col items-center text-center">
            <div className="relative">
              <div className="p-1 rounded-full ring-2 ring-[#48C78E] shadow-[0_0_24px_rgba(72,199,142,0.35)]">
                <Avatar
                  src={displayAvatar}
                  alt={student.name}
                  initials={student.initials}
                  size="xl"
                  tone="teal"
                  className="h-24 w-24 text-2xl border-0"
                />
              </div>
              {student.completedGigsCount > 0 && (
                <span
                  aria-label="Verified completed gigs"
                  className="absolute bottom-1 right-1 h-7 w-7 rounded-full bg-[#48C78E] border-2 border-[#16181D] text-[#0D0E12] inline-flex items-center justify-center"
                >
                  <CheckCircle2 className="h-4 w-4" />
                </span>
              )}
            </div>

            <h1 className="mt-5 font-display text-2xl font-bold text-[#F6F5F2]">
              {student.name}
            </h1>
            <p className="mt-1 text-xs text-[#A5A8B0]">
              {student.year || 'Year'} · {student.course || 'Course'} · {student.city || 'India'}
            </p>

            {/* Single honest status badge */}
            <div className="mt-4 flex items-center justify-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#48C78E]/12 border border-[#48C78E]/28 text-[11px] font-semibold text-[#48C78E]">
                <CheckCircle2 className="h-3 w-3" />
                <span>
                  {student.completedGigsCount > 0 ? 'Verified gigs completed' : 'New member'}
                </span>
              </span>
            </div>

            {/* 3 Recessed Stat Tiles matching Image 3 */}
            <div className="mt-6 w-full grid grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-[#101114]/70 border border-[#F6F5F2]/8 p-3">
                <div className="font-display font-tabular text-base font-bold text-[#F6F5F2]">
                  {student.onTimeRate}
                </div>
                <div className="text-[11px] text-[#A5A8B0] mt-0.5">On-time</div>
              </div>
              <div className="rounded-xl bg-[#101114]/70 border border-[#F6F5F2]/8 p-3">
                <div className="font-display font-tabular text-base font-bold text-[#F6F5F2] inline-flex items-center gap-1">
                  <Flame className="h-3.5 w-3.5 text-[#F5B441]" />
                  <span>{student.completedGigsCount}</span>
                </div>
                <div className="text-[11px] text-[#A5A8B0] mt-0.5">Completed</div>
              </div>
              <div className="rounded-xl bg-[#101114]/70 border border-[#F6F5F2]/8 p-3">
                <div className="font-display font-tabular text-base font-bold text-[#F6F5F2] inline-flex items-center gap-1">
                  {student.rating !== null && student.reviewsCount > 0 ? (
                    <>
                      <span>{student.rating.toFixed(1)}</span>
                      <Star className="h-3.5 w-3.5 fill-[#F5B441] text-[#F5B441]" />
                    </>
                  ) : (
                    <span>New</span>
                  )}
                </div>
                <div className="text-[11px] text-[#A5A8B0] mt-0.5">
                  {student.reviewsCount > 0
                    ? `${student.reviewsCount} ${student.reviewsCount === 1 ? 'review' : 'reviews'}`
                    : 'No reviews'}
                </div>
              </div>
            </div>

            {/* Dual Outlined Action Buttons */}
            <div className="mt-5 w-full grid grid-cols-2 gap-2.5">
              <Button variant="outline" size="sm" onClick={handleShareProfile} className="w-full">
                <Share2 className="h-3.5 w-3.5" />
                <span>Share</span>
              </Button>
              <Button variant="outline" size="sm" onClick={openEditor} className="w-full">
                <Settings className="h-3.5 w-3.5" />
                <span>Edit Profile</span>
              </Button>
            </div>
          </section>

          {/* Red-bordered First ₹500 Milestone matching Image 3 */}
          <MilestoneCard
            totalEarned={earningsTotals.totalEarned}
            pendingApproval={earningsTotals.pendingApproval}
            completedGigsCount={earningsTotals.completedGigsCount}
            firstGoal={500}
            nextGoal={5000}
            variant="crimson"
          />
        </div>

        {/* RIGHT ASYMMETRIC BENTO GRID */}
        <div className="lg:col-span-8 space-y-6">
          {/* Top Row: Skills & Consistency Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            <section className="card-solo rounded-2xl p-6 flex flex-col justify-between gap-5">
              <div>
                <h2 className="text-[11px] font-bold tracking-[0.07em] uppercase text-[#F6F5F2]">
                  Skills &amp; Evidence
                </h2>
                <p className="mt-1 text-xs text-[#A5A8B0]">
                  Verified through completed briefs &amp; sample links
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {student.skills.map((skill) => (
                    <span
                      key={skill.id}
                      className="inline-flex items-center px-3 py-1 rounded-full bg-[#20232A] border border-[#F6F5F2]/12 text-xs font-medium text-[#F6F5F2]"
                    >
                      {skill.name}
                    </span>
                  ))}
                  {student.availability.hoursPerWeek && (
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#20232A] border border-[#F6F5F2]/12 text-xs font-medium text-[#A5A8B0]">
                      {student.availability.hoursPerWeek}/wk
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => scrollToManage(false)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#F04452] hover:underline cursor-pointer w-fit"
              >
                <span>Update skills &amp; tools →</span>
              </button>
            </section>

            <section className="card-solo rounded-2xl p-6 flex flex-col justify-between gap-5">
              <div>
                <h2 className="text-[11px] font-bold tracking-[0.07em] uppercase text-[#F6F5F2]">
                  Consistency &amp; Activity
                </h2>
                <p className="mt-1 text-xs text-[#A5A8B0]">
                  {verifiedWork.length} completed · {applications.filter((a) => a.studentId === student.id).length} total applications
                </p>

                <div
                  className="mt-4 grid grid-cols-14 gap-1.5"
                  aria-label="Recent gig consistency grid"
                >
                  {activityBlocks.map((level, idx) => (
                    <span
                      key={idx}
                      className={`aspect-square rounded-[4px] ${
                        level === 'high'
                          ? 'bg-[#F04452]'
                          : level === 'mid'
                            ? 'bg-[#6F1D26]'
                            : 'bg-[#22252B]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <p className="text-xs text-[#A5A8B0]">
                {student.onTimeRate} on-time rate across completed work
              </p>
            </section>
          </div>

          {/* Middle Full-Width: Proof of Work (No Resume) matching Image 3 */}
          <section className="card-solo rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[11px] font-bold tracking-[0.07em] uppercase text-[#F6F5F2]">
                  Proof of Work (No Resume)
                </h2>
                <p className="mt-1 text-xs text-[#A5A8B0]">
                  Verified completed briefs and portfolio samples
                </p>
              </div>
              <Link
                to="/student/onboarding"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Re-run onboarding</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {verifiedWork.slice(0, 2).map((item, idx) => (
                <div key={item.id} className="space-y-2.5">
                  <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-[#101114] border border-[#F6F5F2]/10">
                    <img
                      src={proofImages[idx % proofImages.length]}
                      alt={item.gigTitle}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0D0E12]/80 via-transparent to-transparent" />
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#F6F5F2] truncate">
                        {item.gigTitle}
                      </div>
                      <div className="text-[11px] text-[#A5A8B0] truncate">
                        {item.providerName} · {formatINR(item.payment)}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#48C78E]/14 border border-[#48C78E]/30 text-[10px] font-semibold text-[#48C78E] shrink-0">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      <span>Verified</span>
                    </span>
                  </div>
                </div>
              ))}

              {/* Dashed + Add 2-Min Mini Proof tile matching Image 3 */}
              <button
                type="button"
                onClick={() => scrollToManage(true)}
                className="aspect-[16/10] sm:aspect-auto sm:min-h-[140px] rounded-xl border border-dashed border-[#F6F5F2]/24 bg-[#101114]/45 hover:border-[#F04452]/55 hover:bg-[#191B20]/70 transition-colors flex flex-col items-center justify-center p-4 text-center cursor-pointer"
              >
                <Plus className="h-5 w-5 text-[#A5A8B0] mb-2" />
                <span className="font-display text-xs font-bold text-[#F6F5F2]">
                  + Add 2-Min Mini Proof
                </span>
                <span className="text-[11px] text-[#737781] mt-0.5">
                  Upload 1 sample link or file
                </span>
              </button>
            </div>
          </section>

          {/* Latest Provider Review */}
          <section className="card-solo rounded-2xl p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[11px] font-bold tracking-[0.07em] uppercase text-[#F6F5F2]">
                Latest Provider Review
              </h2>
              <Link
                to="/student/squad"
                className="text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2]"
              >
                Open Squads →
              </Link>
            </div>

            {latestReview ? (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="font-display font-tabular text-2xl font-bold text-[#F6F5F2]">
                    {latestReview.overall.toFixed(1)}
                  </span>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i < Math.round(latestReview.overall)
                            ? 'fill-[#F5B441] text-[#F5B441]'
                            : 'text-[#3A3E48]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-[#737781] ml-1">
                    {latestReview.dateLabel}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#C9CBD1]">
                  “{latestReview.comment}” — {latestReview.authorName}
                </p>
              </div>
            ) : (
              <p className="text-xs text-[#A5A8B0] leading-relaxed">
                No provider reviews yet. Completed and approved gigs unlock verified feedback here.
              </p>
            )}
          </section>
        </div>
      </div>

      {/* Progressive Disclosure: Manage Skills, Portfolio Links, Tools & Interests */}
      <div ref={manageSectionRef} className="pt-2 border-t border-[#F6F5F2]/8 space-y-5">
        <button
          type="button"
          onClick={() => setManageOpen((prev) => !prev)}
          aria-expanded={manageOpen}
          className="w-full flex items-center justify-between gap-4 rounded-2xl bg-[#16181D] border border-[#F6F5F2]/10 hover:border-[#F6F5F2]/22 px-6 py-4 text-left transition-colors cursor-pointer"
        >
          <div>
            <div className="font-display text-sm sm:text-base font-bold text-[#F6F5F2]">
              Manage skills, proof links &amp; interests
            </div>
            <div className="text-xs text-[#A5A8B0] mt-0.5">
              {student.skills.length} skills · {student.portfolioLinks.length} links · {student.tools.length} tools
            </div>
          </div>
          <ChevronDown
            className={`h-5 w-5 text-[#A5A8B0] shrink-0 transition-transform duration-200 ${
              manageOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {manageOpen && (
          <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Skills with evidence badges */}
          <section className="card-solo rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#F6F5F2]">
                Manage skills &amp; evidence
              </h2>
              <p className="text-xs text-[#737781] mt-0.5">
                New skills start Self-reported. Only completed gigs earn Verified.
              </p>
            </div>

            <div className="divide-y divide-[#F6F5F2]/8">
              {student.skills.map((skill) => (
                <div
                  key={skill.id}
                  className="py-3 first:pt-0 flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#F6F5F2]">{skill.name}</div>
                    {skill.source && (
                      <div className="text-[11px] text-[#737781] truncate">{skill.source}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <SkillEvidenceBadge evidence={skill.evidence} compact />
                    {skill.evidence === 'self-reported' && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill.id)}
                        aria-label={`Remove ${skill.name}`}
                        className="text-[#737781] hover:text-[#F04452] p-1 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2 border-t border-[#F6F5F2]/8">
              <input
                type="text"
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="Add a skill (starts Self-reported)..."
                className="flex-1 h-10 px-3.5 rounded-full bg-[#101114] border border-[#F6F5F2]/12 text-xs text-[#F6F5F2] placeholder:text-[#737781] focus:border-[#F04452]/55 focus:outline-none"
              />
              <Button variant="secondary" size="sm" onClick={handleAddSkill}>
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </Button>
            </div>
          </section>

          {/* Portfolio Links & Uploaded Samples */}
          <section className="card-solo rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-[#F6F5F2]">
                  Portfolio samples
                </h2>
                <p className="text-xs text-[#737781] mt-0.5">
                  Samples you upload are labelled <span className="text-[#F5B441]">Self-uploaded</span>. Completed GigST briefs show <span className="text-[#48C78E]">GigST verified</span>.
                </p>
              </div>
            </div>

            <div className="divide-y divide-[#F6F5F2]/8">
              {student.portfolioLinks.map((pf) => (
                <div
                  key={pf.id}
                  className="py-3 first:pt-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[#F6F5F2] truncate">{pf.label}</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#F5B441]/12 border border-[#F5B441]/25 text-[10px] font-medium text-[#F5B441] shrink-0">
                        Self-uploaded
                      </span>
                    </div>
                    <div className="text-xs font-mono text-[#48C78E] truncate">{pf.url}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={pf.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open ${pf.label}`}
                      className="text-[#A5A8B0] hover:text-[#F6F5F2] p-1"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        updateStudent((prev) => ({
                          ...prev,
                          portfolioLinks: prev.portfolioLinks.filter((x) => x.id !== pf.id),
                        }))
                      }
                      aria-label={`Remove ${pf.label}`}
                      className="text-[#737781] hover:text-[#F04452] p-1 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {user && (
              <div className="pt-2 border-t border-[#F6F5F2]/8">
                <MediaUpload
                  label="Upload sample image (optional)"
                  helper="PNG / JPG / WebP (max 5 MB)"
                  kind="image"
                  storageFolder={`portfolioImages/${user.uid}`}
                  currentUrl={uploadedPortfolioImg?.url}
                  currentPath={uploadedPortfolioImg?.path}
                  onUploaded={(res) => {
                    setUploadedPortfolioImg(res);
                    if (!newPortfolioUrl.trim()) setNewPortfolioUrl(res.url);
                  }}
                  onRemoved={() => setUploadedPortfolioImg(null)}
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#F6F5F2]/8">
              <input
                ref={portfolioInputRef}
                type="text"
                value={newPortfolioLabel}
                onChange={(e) => setNewPortfolioLabel(e.target.value)}
                placeholder="Label (e.g. Reel Drive)"
                className="h-10 px-3.5 rounded-full bg-[#101114] border border-[#F6F5F2]/12 text-xs text-[#F6F5F2] placeholder:text-[#737781] focus:border-[#F04452]/55 focus:outline-none"
              />
              <input
                type="url"
                value={newPortfolioUrl}
                onChange={(e) => setNewPortfolioUrl(e.target.value)}
                placeholder="https://... (or auto-filled from upload)"
                className="h-10 px-3.5 rounded-full bg-[#101114] border border-[#F6F5F2]/12 text-xs text-[#F6F5F2] placeholder:text-[#737781] focus:border-[#F04452]/55 focus:outline-none"
              />
              <select
                value={newPortfolioSkill}
                onChange={(e) => setNewPortfolioSkill(e.target.value)}
                className="h-10 px-3 rounded-full bg-[#101114] border border-[#F6F5F2]/12 text-xs text-[#F6F5F2] focus:outline-none"
              >
                <option value="">Link skill (optional)</option>
                {student.skills.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
              <Button variant="primary" size="sm" onClick={handleAddPortfolio}>
                Add Proof Sample
              </Button>
            </div>
          </section>
        </div>

        {/* Tools & Interests */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="card-solo rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-sm font-bold text-[#F6F5F2]">Tools</h2>
            <div className="flex flex-wrap gap-2">
              {ONBOARDING_TOOLS.map((tool) => {
                const active = student.tools.includes(tool);
                return (
                  <button
                    key={tool}
                    type="button"
                    onClick={() => toggleTool(tool)}
                    className={`px-3 py-1.5 rounded-full text-xs border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#48C78E]/14 text-[#48C78E] border-[#48C78E]/40'
                        : 'bg-[#101114] text-[#A5A8B0] border-[#F6F5F2]/10 hover:text-[#F6F5F2]'
                    }`}
                  >
                    {tool}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="card-solo rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-sm font-bold text-[#F6F5F2]">Interests</h2>
            <div className="flex flex-wrap gap-2">
              {ONBOARDING_INTERESTS.slice(0, 9).map((interest) => {
                const active = student.interests.includes(interest);
                return (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => toggleInterest(interest)}
                    className={`px-3 py-1.5 rounded-full text-xs border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F04452]/16 text-[#F6F5F2] border-[#F04452]/45'
                        : 'bg-[#101114] text-[#A5A8B0] border-[#F6F5F2]/10 hover:text-[#F6F5F2]'
                    }`}
                  >
                    {interest}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      <AnimatePresence>
        {editOpen && (
          <div
            className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-profile-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditOpen(false)}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.form
              onSubmit={handleSaveProfile}
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.24, ease: STUDIO_EASE }}
              className="relative z-10 w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-[#16181D] border border-[#F6F5F2]/14 p-6 sm:p-7 space-y-4 max-h-[90dvh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 id="edit-profile-title" className="font-display text-xl font-bold text-[#F6F5F2]">
                  Edit profile
                </h2>
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {user && (
                <div className="rounded-xl bg-[#101114] border border-[#F6F5F2]/8 p-3.5">
                  <MediaUpload
                    label="Profile photo"
                    helper="JPG / PNG / WebP (max 5 MB)"
                    kind="image"
                    compact
                    aspectClass="aspect-square"
                    storageFolder={`profileImages/students/${user.uid}`}
                    currentUrl={uploadedAvatar?.url || displayAvatar}
                    currentPath={uploadedAvatar?.path}
                    onUploaded={async (res) => {
                      setUploadedAvatar({ url: res.url, path: res.path });
                      await updateStudentProfileDoc(user.uid, {
                        avatarUrl: res.url,
                        avatarStoragePath: res.path,
                      });
                      await refreshProfile();
                    }}
                    onRemoved={async () => {
                      setUploadedAvatar(null);
                      await updateStudentProfileDoc(user.uid, {
                        avatarUrl: '',
                        avatarStoragePath: '',
                      });
                      await refreshProfile();
                    }}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block space-y-1">
                  <span className="text-xs text-[#A5A8B0]">Full name</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-[#A5A8B0]">College</span>
                  <input
                    type="text"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-[#A5A8B0]">Course</span>
                  <input
                    type="text"
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-[#A5A8B0]">Year</span>
                  <input
                    type="text"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-[#A5A8B0]">Hours / week</span>
                  <select
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2]"
                  >
                    <option value="2–4 hrs">2–4 hrs</option>
                    <option value="5–8 hrs">5–8 hrs</option>
                    <option value="8–12 hrs">8–12 hrs</option>
                    <option value="12+ hrs">12+ hrs</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-[#A5A8B0]">Work mode</span>
                  <select
                    value={workMode}
                    onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                    className="w-full h-10 px-3 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2]"
                  >
                    <option value="Remote">Remote</option>
                    <option value="Onsite">Onsite</option>
                    <option value="Both">Both</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs text-[#A5A8B0]">Short introduction</span>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#101114] border border-[#F6F5F2]/10 text-sm text-[#F6F5F2] resize-none"
                />
              </label>

              <div className="pt-3 flex justify-end gap-2.5">
                <Button type="button" variant="ghost" size="sm" onClick={() => setEditOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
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
