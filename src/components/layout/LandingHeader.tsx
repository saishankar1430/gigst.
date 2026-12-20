import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Wordmark } from '../ui/Wordmark';

export function LandingHeader() {
  const { isLight } = useTheme();
  const { user, account } = useAuth();
  const workspaceHref =
    account?.role === 'provider' ? '/provider/home' : '/student/home';

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-[100] backdrop-blur-md border-b transition-colors duration-200 ${
        isLight
          ? 'bg-white/95 border-black/8 shadow-[0_1px_12px_-6px_rgba(15,16,20,0.1)]'
          : 'bg-[#0D0E12]/92 border-[#F6F5F2]/8 shadow-[0_1px_14px_-6px_rgba(0,0,0,0.65)]'
      }`}
    >
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Iconic st. badge + Gigst. wordmark */}
        <Link to="/" className="whitespace-nowrap shrink-0 focus-visible:rounded-md">
          <Wordmark size="md" tagline="skills deserve opportunities" />
        </Link>

        {/* Zone 2: Clean single-line links + Student/Brand pill */}
        <nav
          className={`hidden md:flex items-center gap-6 lg:gap-7 text-[13px] font-medium ${
            isLight ? 'text-[#4B4F58]' : 'text-[#A5A8B0]'
          }`}
          aria-label="Primary navigation"
        >
          <a
            href="#preview"
            className={`nav-link-hover whitespace-nowrap shrink-0 ${
              isLight ? 'hover:text-[#111216]' : 'hover:text-[#F6F5F2]'
            }`}
          >
            Discover
          </a>
          <Link
            to="/student/squad"
            className={`nav-link-hover whitespace-nowrap shrink-0 ${
              isLight ? 'hover:text-[#111216]' : 'hover:text-[#F6F5F2]'
            }`}
          >
            Squads
          </Link>
          <Link
            to="/student/quick-gigs"
            className={`nav-link-hover whitespace-nowrap shrink-0 ${
              isLight ? 'hover:text-[#111216]' : 'hover:text-[#F6F5F2]'
            }`}
          >
            Quick Gigs
          </Link>
          <a
            href="#how-it-works"
            className={`nav-link-hover whitespace-nowrap shrink-0 ${
              isLight ? 'hover:text-[#111216]' : 'hover:text-[#F6F5F2]'
            }`}
          >
            How It Works
          </a>

          <div
            className={`hidden lg:inline-flex items-center p-0.5 rounded-full border ${
              isLight
                ? 'bg-[#F3F4F6] border-black/10'
                : 'bg-[#16181D] border-[#F6F5F2]/12'
            }`}
          >
            <Link
              to={user ? workspaceHref : '/login'}
              state={{ role: 'student' }}
              className={`px-3.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150 ${
                isLight
                  ? 'bg-white text-[#111216] border border-[#E62E3D]/35 shadow-sm hover:border-[#E62E3D]'
                  : 'bg-[#F04452]/22 text-[#F6F5F2] border border-[#F04452]/40 hover:bg-[#F04452]/32'
              }`}
            >
              Student
            </Link>
            <Link
              to={user && account?.role === 'provider' ? '/provider/home' : '/login'}
              state={{ role: 'provider' }}
              className={`px-3.5 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                isLight
                  ? 'text-[#525660] hover:text-[#111216]'
                  : 'text-[#A5A8B0] hover:text-[#F6F5F2]'
              }`}
            >
              Brand
            </Link>
          </div>
        </nav>

        {/* Zone 3: Start Earning red pill + Light/Dark toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          {!user && (
            <Link
              to="/login"
              className={`hidden sm:inline-flex items-center text-xs font-semibold px-3 py-2 transition-colors ${
                isLight ? 'text-[#111216] hover:text-[#E62E3D]' : 'text-[#D6D8DF] hover:text-white'
              }`}
            >
              Sign in
            </Link>
          )}
          <Link
            to={user ? workspaceHref : '/register'}
            className="group inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#E62E3D] hover:bg-[#CC2130] text-xs sm:text-[13px] font-semibold text-[#FFFFFF] shadow-[0_8px_22px_-8px_rgba(230,46,61,0.65)] hover:shadow-[0_12px_26px_-8px_rgba(230,46,61,0.85)] hover:-translate-y-0.5 transition-all duration-150 whitespace-nowrap shrink-0 min-h-[38px]"
          >
            <span>{user ? 'Open Workspace' : 'Start Earning'}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
          </Link>

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

