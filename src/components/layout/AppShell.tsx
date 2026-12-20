import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Bell,
  Briefcase,
  CheckCheck,
  ClipboardCheck,
  Coins,
  Compass,
  FolderKanban,
  Home,
  LogOut,
  Menu,
  PlusSquare,
  Sparkles,
  Star,
  User,
  Users,
  Wallet,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import type { NotificationEntry, UserRole } from '../../types/gigst';
import {
  markNotificationReadDoc,
  subscribeNotifications,
  type FSNotification,
} from '../../services/firestoreService';
import { FloatingMentorLauncher } from '../student/FloatingMentorLauncher';
import { LogoutConfirmModal } from '../auth/LogoutConfirmModal';
import { Avatar } from '../ui/Avatar';
import { STUDIO_EASE } from '../ui/MotionPrimitives';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Wordmark } from '../ui/Wordmark';
import { RoleSwitcher } from './RoleSwitcher';

interface NavItem {
  label: string;
  navLabel: string;
  shortLabel: string;
  to: string;
  icon: LucideIcon;
  desktopTop?: boolean;
  mobile?: boolean;
}

const STUDENT_NAV: NavItem[] = [
  { label: 'Home', navLabel: 'Discover', shortLabel: 'Home', to: '/student/home', icon: Home, desktopTop: true, mobile: true },
  { label: 'Explore Gigs', navLabel: 'Gigs', shortLabel: 'Gigs', to: '/student/gigs', icon: Compass, desktopTop: true, mobile: true },
  { label: 'Quick Gigs', navLabel: 'Quick', shortLabel: 'Quick', to: '/student/quick-gigs', icon: Zap, desktopTop: true, mobile: true },
  { label: 'Squad', navLabel: 'Squads', shortLabel: 'Squad', to: '/student/squad', icon: Users, desktopTop: true },
  { label: 'My Work', navLabel: 'My Work', shortLabel: 'Work', to: '/student/work', icon: FolderKanban, desktopTop: true, mobile: true },
  { label: 'AI Mentor', navLabel: 'Mentor', shortLabel: 'Mentor', to: '/student/mentor', icon: Sparkles },
  { label: 'Reminders', navLabel: 'Reminders', shortLabel: 'Alerts', to: '/student/reminders', icon: Bell },
  { label: 'Earnings', navLabel: 'Earnings', shortLabel: 'Earnings', to: '/student/earnings', icon: Wallet },
  { label: 'Profile', navLabel: 'Profile', shortLabel: 'Profile', to: '/student/profile', icon: User, desktopTop: true, mobile: true },
];

const PROVIDER_NAV: NavItem[] = [
  { label: 'Overview', navLabel: 'Overview', shortLabel: 'Home', to: '/provider/home', icon: Home, desktopTop: true, mobile: true },
  { label: 'My Gigs', navLabel: 'My Gigs', shortLabel: 'Gigs', to: '/provider/gigs', icon: Briefcase, desktopTop: true, mobile: true },
  { label: 'Create Gig', navLabel: 'Create', shortLabel: 'Create', to: '/provider/create', icon: PlusSquare, desktopTop: true, mobile: true },
  { label: 'Applicants', navLabel: 'Applicants', shortLabel: 'People', to: '/provider/applicants', icon: Users, desktopTop: true, mobile: true },
  { label: 'Active Work', navLabel: 'Active', shortLabel: 'Active', to: '/provider/active-work', icon: ClipboardCheck, desktopTop: true, mobile: true },
  { label: 'Reviews', navLabel: 'Reviews', shortLabel: 'Reviews', to: '/provider/reviews', icon: Star, desktopTop: true },
  { label: 'Reputation', navLabel: 'Profile', shortLabel: 'Profile', to: '/provider/profile', icon: User },
];

function resolveNotificationRoute(item: NotificationEntry, role: UserRole): string {
  const text = `${item.title} ${item.detail}`.toLowerCase();
  if (role === 'student') {
    if (text.includes('paid') || text.includes('payment') || text.includes('approved') || text.includes('payout')) {
      return '/student/earnings';
    }
    if (text.includes('revision') || text.includes('selected') || text.includes('submission') || text.includes('work')) {
      return '/student/work';
    }
    if (text.includes('review')) return '/student/profile';
    if (text.includes('squad')) return '/student/squad';
    return '/student/gigs';
  }
  if (text.includes('submission') || text.includes('resubmit') || text.includes('deliverable')) {
    return '/provider/active-work';
  }
  if (text.includes('application') || text.includes('applied') || text.includes('applicant')) {
    return '/provider/applicants';
  }
  if (text.includes('review')) return '/provider/reviews';
  return '/provider/home';
}

export function AppShell({ expectedRole }: { expectedRole: UserRole }) {
  const {
    role,
    setRole,
    student,
    activeProvider,
    earningsTotals,
    notifications,
    markAllNotificationsRead,
    markNotificationRead,
    pushToast,
  } = useApp();
  const { user, account, studentProfile, providerProfile, logout, authBusy } = useAuth();
  const { isLight } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [fsNotifications, setFsNotifications] = useState<FSNotification[]>([]);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user?.uid) {
      setFsNotifications([]);
      return;
    }
    const unsub = subscribeNotifications(user.uid, (items) => {
      const sorted = [...items].sort((a, b) => {
        const ta = (a.createdAt as { toMillis?: () => number })?.toMillis?.() || 0;
        const tb = (b.createdAt as { toMillis?: () => number })?.toMillis?.() || 0;
        return tb - ta;
      });
      setFsNotifications(sorted);
    });
    return unsub;
  }, [user?.uid]);

  useEffect(() => {
    if (role !== expectedRole) setRole(expectedRole);
  }, [expectedRole, role, setRole]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const navItems = expectedRole === 'student' ? STUDENT_NAV : PROVIDER_NAV;
  const desktopNavItems = navItems.filter((item) => item.desktopTop);
  const mobileBottomItems = navItems.filter((item) => item.mobile).slice(0, 5);

  const visibleNotifications = useMemo(
    () =>
      notifications.filter(
        (item) => item.role === 'both' || item.role === expectedRole,
      ),
    [notifications, expectedRole],
  );

  const fsUnreadCount = useMemo(
    () => fsNotifications.filter((item) => !item.read).length,
    [fsNotifications],
  );

  const roleUnreadCount = useMemo(
    () => visibleNotifications.filter((item) => !item.read).length + fsUnreadCount,
    [visibleNotifications, fsUnreadCount],
  );

  const displayName =
    expectedRole === 'student'
      ? studentProfile?.name || account?.displayName || student.name
      : providerProfile?.name || account?.displayName || activeProvider.name;
  const displayMeta =
    expectedRole === 'student'
      ? studentProfile?.college || (studentProfile?.username ? `@${studentProfile.username}` : user?.email || student.college)
      : providerProfile?.brandName || user?.email || activeProvider.brandName;
  const displayAvatar =
    expectedRole === 'student'
      ? studentProfile?.avatarUrl || student.avatarUrl
      : providerProfile?.avatarUrl || activeProvider.avatarUrl;
  const displayInitials =
    expectedRole === 'student'
      ? studentProfile?.initials || student.initials
      : providerProfile?.initials || activeProvider.initials;

  const handleConfirmLogout = async () => {
    await logout();
    setLogoutOpen(false);
    setProfileOpen(false);
    setMobileMenuOpen(false);
    pushToast('Signed out', 'Your GigST session has been cleared.', 'neutral');
    navigate('/login', { replace: true });
  };

  const accentBarClass =
    expectedRole === 'student' ? 'bg-[#F04452]' : 'bg-[#48CBB4]';

  const demoPoints = earningsTotals.completedGigsCount * 25;

  const handleNotificationClick = (item: NotificationEntry) => {
    markNotificationRead(item.id);
    setNotifOpen(false);
    navigate(resolveNotificationRoute(item, expectedRole));
  };

  return (
    <div className="min-h-dvh text-[#F6F5F2] flex flex-col">
      {/* Fixed Horizontal Top Bar — stays above all page content */}
      <header
        className={`fixed top-0 left-0 right-0 z-[100] h-14 lg:h-16 backdrop-blur-md border-b transition-colors duration-200 ${
          isLight
            ? 'bg-white/95 border-black/8 shadow-[0_1px_12px_-6px_rgba(15,16,20,0.1)]'
            : 'bg-[#0D0E12]/92 border-[#F6F5F2]/8 shadow-[0_1px_14px_-6px_rgba(0,0,0,0.65)]'
        }`}
      >
        <div className="h-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 lg:gap-5">
          {/* Zone 1: Mobile menu + st. mark + Gigst. wordmark */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden h-10 w-10 -ml-1.5 rounded-full inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] hover:bg-[#191B20] cursor-pointer transition-colors"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link
              to={expectedRole === 'student' ? '/student/home' : '/provider/home'}
              className="inline-flex items-center focus-visible:rounded-md"
            >
              <Wordmark size="md" tagline="skills deserve opportunities" className="hidden sm:inline-flex" />
              <Wordmark size="sm" tagline="skills deserve opportunities" className="sm:hidden" />
            </Link>
          </div>

          {/* Zone 2: Horizontal clean typography nav links */}
          <nav
            className="hidden lg:flex items-center gap-1 xl:gap-2 min-w-0 h-full"
            aria-label="Primary workspace navigation"
          >
            {desktopNavItems.map((item) => {
              const active = location.pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`group relative h-full inline-flex items-center px-2.5 xl:px-3 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'text-[#F6F5F2]'
                      : 'text-[#A5A8B0] hover:text-[#F6F5F2]'
                  }`}
                >
                  <span className="transition-transform duration-150 group-hover:-translate-y-[1px]">
                    {item.navLabel}
                  </span>
                  {active ? (
                    <motion.span
                      layoutId={`desktop-topnav-underline-${expectedRole}`}
                      transition={{ duration: 0.22, ease: STUDIO_EASE }}
                      className={`absolute left-2.5 right-2.5 bottom-0 h-[2px] rounded-full ${accentBarClass}`}
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className={`absolute left-2.5 right-2.5 bottom-0 h-[2px] rounded-full scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-200 opacity-55 ${accentBarClass}`}
                    />
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Zone 3: Role switch + points + theme toggle + Notifications + Avatar */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden xl:block">
              {user ? (
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-full border text-[11px] font-semibold ${
                    expectedRole === 'student'
                      ? 'bg-[#F04452]/10 border-[#F04452]/30 text-[#F48A93]'
                      : 'bg-[#48CBB4]/10 border-[#48CBB4]/30 text-[#48CBB4]'
                  }`}
                >
                  {expectedRole === 'student' ? 'Student Account' : 'Provider Account'}
                </span>
              ) : (
                <RoleSwitcher layoutId="desktop-header-role-switch" compact />
              )}
            </div>

            {expectedRole === 'student' && (
              <Link
                to="/student/earnings"
                title="View earnings and milestone progress"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1C1A15] border border-[#F5B441]/30 text-xs font-display font-tabular font-semibold text-[#F5B441] hover:border-[#F5B441]/60 hover:-translate-y-0.5 transition-all whitespace-nowrap"
              >
                <Coins className="h-3.5 w-3.5" />
                <span>{demoPoints}</span>
              </Link>
            )}

            <ThemeToggle compact />

            {/* Notifications popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileOpen(false);
                }}
                aria-label="Open notifications"
                aria-expanded={notifOpen}
                className="relative h-9 w-9 sm:h-10 sm:w-10 rounded-full bg-[#16181D] border border-[#F6F5F2]/10 inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] hover:border-[#F6F5F2]/24 hover:scale-105 transition-all cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {roleUnreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] px-1 rounded-full bg-[#F04452] text-[10px] font-display font-tabular font-bold text-white inline-flex items-center justify-center">
                    {roleUnreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: STUDIO_EASE }}
                    className="absolute right-0 mt-2 w-[310px] sm:w-96 rounded-2xl bg-[#16181D] border border-[#F6F5F2]/14 shadow-2xl overflow-hidden z-[110]"
                  >
                    <div className="px-4 py-3 border-b border-[#F6F5F2]/8 flex items-center justify-between">
                      <span className="font-display text-sm font-semibold text-[#F6F5F2]">
                        Notifications
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          markAllNotificationsRead();
                          fsNotifications
                            .filter((n) => !n.read)
                            .forEach((n) => void markNotificationReadDoc(n.id).catch(() => undefined));
                        }}
                        className="inline-flex items-center gap-1 text-xs text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer transition-colors"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        <span>Mark all read</span>
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#F6F5F2]/6">
                      {fsNotifications.slice(0, 6).map((item) => (
                        <button
                          key={`fs-${item.id}`}
                          type="button"
                          onClick={() => {
                            if (!item.read) void markNotificationReadDoc(item.id).catch(() => undefined);
                            setNotifOpen(false);
                            navigate(item.route || (expectedRole === 'student' ? '/student/reminders' : '/provider/home'));
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-[#20232A] transition-colors cursor-pointer ${
                            item.read ? 'opacity-70' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-[#F6F5F2]">
                              {item.title}
                            </span>
                            <span className="text-[10px] uppercase tracking-wider text-[#48CBB4] whitespace-nowrap">
                              {item.category || 'Alert'}
                            </span>
                          </div>
                          <p className="text-xs text-[#A5A8B0] mt-1 leading-snug">
                            {item.detail}
                          </p>
                          {!item.read && (
                            <span className="inline-block mt-1.5 text-[11px] font-medium text-[#48C78E]">
                              Unread · open
                            </span>
                          )}
                        </button>
                      ))}
                      {visibleNotifications.length === 0 && fsNotifications.length === 0 ? (
                        <div className="px-4 py-8 text-center text-xs text-[#737781]">
                          No notifications for this workspace yet.
                        </div>
                      ) : (
                        visibleNotifications.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleNotificationClick(item)}
                            className={`w-full text-left px-4 py-3 hover:bg-[#20232A] transition-colors cursor-pointer ${
                              item.read ? 'opacity-70' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-xs font-semibold text-[#F6F5F2]">
                                {item.title}
                              </span>
                              <span className="text-[11px] text-[#737781] whitespace-nowrap">
                                {item.timeAgo}
                              </span>
                            </div>
                            <p className="text-xs text-[#A5A8B0] mt-1 leading-snug">
                              {item.detail}
                            </p>
                            {!item.read && (
                              <span className="inline-block mt-1.5 text-[11px] font-medium text-[#48C78E]">
                                Unread · open
                              </span>
                            )}
                          </button>
                        ))
                      )}
                    </div>
                    {expectedRole === 'student' && (
                      <div className="px-4 py-2.5 border-t border-[#F6F5F2]/8 bg-[#121318]/80 flex items-center justify-between">
                        <Link
                          to="/student/reminders"
                          onClick={() => setNotifOpen(false)}
                          className="text-xs font-medium text-[#48CBB4] hover:underline"
                        >
                          Reminder settings &amp; history →
                        </Link>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                aria-label="Open profile menu"
                aria-expanded={profileOpen}
                className="flex items-center p-0.5 rounded-full border border-[#F6F5F2]/14 hover:border-[#F04452]/55 transition-colors cursor-pointer"
              >
                <Avatar
                  src={displayAvatar}
                  alt={displayName}
                  initials={displayInitials}
                  size="sm"
                  tone={expectedRole === 'student' ? 'brand' : 'teal'}
                />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: STUDIO_EASE }}
                    className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#16181D] border border-[#F6F5F2]/14 shadow-2xl p-2 z-[110]"
                  >
                    <div className="px-3 py-2.5 border-b border-[#F6F5F2]/8 mb-1.5">
                      <div className="font-display text-sm font-semibold text-[#F6F5F2] truncate">
                        {displayName}
                      </div>
                      <div className="text-xs text-[#A5A8B0] truncate">{displayMeta}</div>
                    </div>

                    {!user && (
                      <div className="px-1 pb-2 mb-1.5 border-b border-[#F6F5F2]/8 xl:hidden">
                        <RoleSwitcher
                          layoutId="dropdown-role-switch"
                          compact
                          onSwitched={() => setProfileOpen(false)}
                        />
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate(
                          expectedRole === 'student'
                            ? '/student/profile'
                            : '/provider/profile',
                        );
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs text-[#F6F5F2] hover:bg-[#20232A] transition-colors cursor-pointer"
                    >
                      {expectedRole === 'student' ? 'Open student profile' : 'Open provider profile'}
                    </button>

                    {expectedRole === 'student' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            navigate('/student/mentor');
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs text-[#F6F5F2] hover:bg-[#20232A] transition-colors cursor-pointer"
                        >
                          AI Mentor guide
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            navigate('/student/reminders');
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs text-[#F6F5F2] hover:bg-[#20232A] transition-colors cursor-pointer"
                        >
                          Reminders &amp; alerts
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            navigate('/student/earnings');
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs text-[#F6F5F2] hover:bg-[#20232A] transition-colors cursor-pointer"
                        >
                          Earnings &amp; milestones
                        </button>
                      </>
                    )}

                    {!user && (
                      <button
                        type="button"
                        onClick={() => {
                          const target: UserRole =
                            expectedRole === 'student' ? 'provider' : 'student';
                          setRole(target);
                          setProfileOpen(false);
                          navigate(
                            target === 'student' ? '/student/home' : '/provider/home',
                          );
                          pushToast(
                            `Switched to ${target === 'student' ? 'Student' : 'Provider'} mode`,
                            undefined,
                            target === 'student' ? 'brand' : 'teal',
                          );
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs text-[#F6F5F2] hover:bg-[#20232A] transition-colors cursor-pointer"
                      >
                        Switch to {expectedRole === 'student' ? 'Provider' : 'Student'} mode
                      </button>
                    )}

                    <Link
                      to="/"
                      className="block px-3 py-2 rounded-xl text-xs text-[#A5A8B0] hover:text-[#F6F5F2] hover:bg-[#20232A] transition-colors"
                    >
                      Back to landing page
                    </Link>

                    <div className="my-1.5 border-t border-[#F6F5F2]/8" />
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setLogoutOpen(true);
                      }}
                      className="w-full flex items-center gap-2 text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#F04452] hover:bg-[#F04452]/12 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Log out</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content — offset below fixed top header */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-[88px] lg:pt-24 pb-24 lg:pb-14">
        <AnimatePresence mode="wait">
          <Outlet key={location.pathname} />
        </AnimatePresence>
      </main>

      {/* Mobile slide-over drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-[120] lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />

            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.26, ease: STUDIO_EASE }}
              className="relative z-10 w-[280px] max-w-[85vw] h-full bg-[#121318] border-r border-[#F6F5F2]/10 flex flex-col p-4"
            >
              <div className="flex items-center justify-between px-2 pb-5 pt-1">
                <Link
                  to={expectedRole === 'student' ? '/student/home' : '/provider/home'}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Wordmark size="md" />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="h-10 w-10 rounded-full inline-flex items-center justify-center text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mb-5">
                {user ? (
                  <div
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold ${
                      expectedRole === 'student'
                        ? 'bg-[#F04452]/10 border-[#F04452]/30 text-[#F48A93]'
                        : 'bg-[#48CBB4]/10 border-[#48CBB4]/30 text-[#48CBB4]'
                    }`}
                  >
                    Signed in as {expectedRole === 'student' ? 'Student' : 'Provider'} — log out to switch roles
                  </div>
                ) : (
                  <RoleSwitcher
                    layoutId="mobile-role-switch"
                    onSwitched={() => setMobileMenuOpen(false)}
                  />
                )}
              </div>

              <nav className="flex-1 space-y-1 overflow-y-auto" aria-label="Mobile navigation">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = location.pathname.startsWith(item.to);
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium min-h-[44px] transition-colors ${
                        active
                          ? 'bg-[#20232A] text-[#F6F5F2]'
                          : 'text-[#A5A8B0] hover:text-[#F6F5F2]'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 ${
                          active
                            ? expectedRole === 'student'
                              ? 'text-[#F04452]'
                              : 'text-[#48CBB4]'
                            : 'text-[#737781]'
                        }`}
                      />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>

              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-4 flex items-center gap-2 px-3.5 py-3 rounded-xl text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2] border-t border-[#F6F5F2]/8"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to landing page</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setLogoutOpen(true);
                }}
                className="flex items-center gap-2 px-3.5 py-3 rounded-xl text-xs font-semibold text-[#F04452] hover:bg-[#F04452]/10 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Log out</span>
              </button>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <LogoutConfirmModal
        open={logoutOpen}
        busy={authBusy}
        onCancel={() => setLogoutOpen(false)}
        onConfirm={handleConfirmLogout}
      />

      {expectedRole === 'student' && !location.pathname.startsWith('/student/mentor') && (
        <FloatingMentorLauncher />
      )}

      {/* Mobile fixed bottom navigation (64px) */}
      <nav
        aria-label="Bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-[90] h-16 bg-[#0D0E12]/95 backdrop-blur-md border-t border-[#F6F5F2]/10 grid grid-cols-5 items-center px-1"
      >
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const active = location.pathname.startsWith(item.to);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className="relative flex flex-col items-center justify-center gap-1 min-h-[48px] text-[10px] font-medium transition-colors"
            >
              {active && (
                <motion.span
                  layoutId={`mobile-bottom-indicator-${expectedRole}`}
                  transition={{ duration: 0.2, ease: STUDIO_EASE }}
                  className={`absolute top-0 h-0.5 w-8 rounded-full ${accentBarClass}`}
                />
              )}
              <Icon
                className={`h-[19px] w-[19px] ${
                  active
                    ? expectedRole === 'student'
                      ? 'text-[#F04452]'
                      : 'text-[#48CBB4]'
                    : 'text-[#737781]'
                }`}
              />
              <span className={active ? 'text-[#F6F5F2]' : 'text-[#737781]'}>
                {item.shortLabel}
              </span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
