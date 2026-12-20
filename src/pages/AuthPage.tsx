import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  GraduationCap,
  KeyRound,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { STUDIO_EASE } from '../components/ui/MotionPrimitives';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { Wordmark } from '../components/ui/Wordmark';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { UserRole } from '../types/gigst';

type AuthMode = 'login' | 'register' | 'reset';

export function AuthPage({ defaultMode = 'login' }: { defaultMode?: AuthMode }) {
  const { isLight } = useTheme();
  const {
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    resetPassword,
    authBusy,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const stateRole = (location.state as { role?: UserRole; from?: string } | null)?.role;
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [mode, setMode] = useState<AuthMode>(defaultMode);
  const [role, setRole] = useState<UserRole>(stateRole || 'student');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [brandName, setBrandName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const routeAfterAuth = (accRole: UserRole, onboardingCompleted: boolean) => {
    if (!onboardingCompleted) {
      navigate(accRole === 'student' ? '/student/onboarding' : '/provider/onboarding', {
        replace: true,
      });
      return;
    }
    if (fromPath && fromPath.startsWith(`/${accRole}`)) {
      navigate(fromPath, { replace: true });
      return;
    }
    navigate(accRole === 'student' ? '/student/home' : '/provider/home', { replace: true });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }

    try {
      if (mode === 'reset') {
        await resetPassword(cleanEmail);
        setSuccess('Password reset email sent. Check your inbox and spam folder.');
        return;
      }

      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }

      if (mode === 'login') {
        const acc = await loginWithEmail(cleanEmail, password);
        routeAfterAuth(acc.role, acc.onboardingCompleted);
        return;
      }

      if (name.trim().length < 2) {
        setError('Enter your full name.');
        return;
      }
      if (role === 'provider' && brandName.trim().length < 2) {
        setError('Enter your brand, startup, or campus organisation name.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }

      const acc = await registerWithEmail({
        email: cleanEmail,
        password,
        name: name.trim(),
        role,
        username: role === 'student' ? username.trim() || undefined : undefined,
        brandName: role === 'provider' ? brandName.trim() : undefined,
      });
      routeAfterAuth(acc.role, false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    }
  };

  const handleGoogle = async () => {
    setError('');
    setSuccess('');
    try {
      const { account, isNew } = await loginWithGoogle(role);
      routeAfterAuth(account.role, isNew ? false : account.onboardingCompleted);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <header
        className={`fixed top-0 left-0 right-0 z-[100] h-16 backdrop-blur-md border-b px-4 sm:px-8 flex items-center justify-between ${
          isLight ? 'bg-white/95 border-black/8' : 'bg-[#0D0E12]/92 border-[#F6F5F2]/8'
        }`}
      >
        <Link to="/" className="inline-flex items-center gap-2">
          <Wordmark size="md" />
        </Link>
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to home</span>
          </Link>
          <ThemeToggle compact />
        </div>
      </header>

      <main className="flex-1 pt-24 pb-16 px-4 sm:px-6 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: STUDIO_EASE }}
          className="w-full max-w-md rounded-2xl bg-[#16181D] border border-[#F6F5F2]/12 p-6 sm:p-8 shadow-2xl space-y-6"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#F04452] mb-1.5">
              {mode === 'login'
                ? 'Welcome back'
                : mode === 'register'
                  ? 'Create account'
                  : 'Reset password'}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F6F5F2]">
              {mode === 'login'
                ? 'Sign in to GigST'
                : mode === 'register'
                  ? 'Join as a Student or Brand'
                  : 'Recover your account'}
            </h1>
            <p className="text-xs sm:text-sm text-[#A5A8B0] mt-1.5">
              {mode === 'login'
                ? 'Your session stays active across refreshes until you log out.'
                : mode === 'register'
                  ? 'No resume needed for students. Real paid micro-gigs with transparent scope.'
                  : 'Enter your registered email and we will send a password reset link.'}
            </p>
          </div>

          {/* Mode tabs */}
          {mode !== 'reset' && (
            <div className="grid grid-cols-2 p-1 rounded-full bg-[#101114] border border-[#F6F5F2]/10">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setSuccess('');
                }}
                className={`py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#F04452] text-white shadow-sm'
                    : 'text-[#A5A8B0] hover:text-[#F6F5F2]'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                  setSuccess('');
                }}
                className={`py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[#F04452] text-white shadow-sm'
                    : 'text-[#A5A8B0] hover:text-[#F6F5F2]'
                }`}
              >
                Register
              </button>
            </div>
          )}

          {/* Role Picker for Register (and new Google accounts) */}
          {mode !== 'reset' && (
            <div className="space-y-2">
              <label className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#A5A8B0]">
                {mode === 'register' ? 'Account role' : 'Role for new Google sign-ins'}
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`flex items-center gap-2 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    role === 'student'
                      ? 'bg-[#F04452]/12 border-[#F04452] text-[#F6F5F2]'
                      : 'bg-[#101114] border-[#F6F5F2]/10 text-[#A5A8B0] hover:border-[#F6F5F2]/24'
                  }`}
                >
                  <GraduationCap className="h-4 w-4 shrink-0 text-[#F04452]" />
                  <div>
                    <div className="text-xs font-semibold">Student</div>
                    <div className="text-[10px] opacity-80">Find gigs &amp; squads</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('provider')}
                  className={`flex items-center gap-2 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    role === 'provider'
                      ? 'bg-[#48CBB4]/12 border-[#48CBB4] text-[#F6F5F2]'
                      : 'bg-[#101114] border-[#F6F5F2]/10 text-[#A5A8B0] hover:border-[#F6F5F2]/24'
                  }`}
                >
                  <Briefcase className="h-4 w-4 shrink-0 text-[#48CBB4]" />
                  <div>
                    <div className="text-xs font-semibold">Provider</div>
                    <div className="text-[10px] opacity-80">Post gigs &amp; hire</div>
                  </div>
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-[#F04452]/12 border border-[#F04452]/40 p-3 text-xs text-[#F48A93]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 rounded-xl bg-[#48C78E]/12 border border-[#48C78E]/40 p-3 text-xs text-[#48C78E]">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#D6D8DF]" htmlFor="auth-name">
                    Full name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={role === 'student' ? 'Aarav Kulkarni' : 'Meera Nair'}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#101114] border border-[#F6F5F2]/12 text-sm text-[#F6F5F2] focus:border-[#F04452] focus:outline-none"
                  />
                </div>

                {role === 'student' ? (
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#D6D8DF]" htmlFor="auth-username">
                      GigST username (optional)
                    </label>
                    <input
                      id="auth-username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                      placeholder="aarav_designs"
                      className="w-full h-11 px-3.5 rounded-xl bg-[#101114] border border-[#F6F5F2]/12 text-sm text-[#F6F5F2] focus:border-[#F04452] focus:outline-none"
                    />
                    <p className="text-[11px] text-[#737781]">
                      Helps classmates find and invite you to Squad Split gigs.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[#D6D8DF]" htmlFor="auth-brand">
                      Brand / Startup / Club name
                    </label>
                    <input
                      id="auth-brand"
                      type="text"
                      required
                      value={brandName}
                      onChange={(e) => setBrandName(e.target.value)}
                      placeholder="Roast & Crumb Cafe"
                      className="w-full h-11 px-3.5 rounded-xl bg-[#101114] border border-[#F6F5F2]/12 text-sm text-[#F6F5F2] focus:border-[#48CBB4] focus:outline-none"
                    />
                  </div>
                )}
              </>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#D6D8DF]" htmlFor="auth-email">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                className="w-full h-11 px-3.5 rounded-xl bg-[#101114] border border-[#F6F5F2]/12 text-sm text-[#F6F5F2] focus:border-[#F04452] focus:outline-none"
              />
            </div>

            {mode !== 'reset' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[#D6D8DF]" htmlFor="auth-password">
                    Password
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setError('');
                        setSuccess('');
                      }}
                      className="text-[11px] font-medium text-[#F04452] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#101114] border border-[#F6F5F2]/12 text-sm text-[#F6F5F2] focus:border-[#F04452] focus:outline-none"
                />
              </div>
            )}

            {mode === 'register' && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#D6D8DF]" htmlFor="auth-confirm">
                  Confirm password
                </label>
                <input
                  id="auth-confirm"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#101114] border border-[#F6F5F2]/12 text-sm text-[#F6F5F2] focus:border-[#F04452] focus:outline-none"
                />
              </div>
            )}

            <Button type="submit" variant="primary" size="lg" className="w-full" disabled={authBusy}>
              {mode === 'reset' && <KeyRound className="h-4 w-4" />}
              <span>
                {authBusy
                  ? 'Please wait…'
                  : mode === 'login'
                    ? 'Sign In'
                    : mode === 'register'
                      ? `Create ${role === 'student' ? 'Student' : 'Provider'} Account`
                      : 'Send Reset Link'}
              </span>
              {mode !== 'reset' && <ArrowRight className="h-4 w-4" />}
            </Button>
          </form>

          {mode !== 'reset' ? (
            <>
              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-[#F6F5F2]/10" />
                <span className="text-[11px] uppercase tracking-wider text-[#737781]">or</span>
                <span className="h-px flex-1 bg-[#F6F5F2]/10" />
              </div>

              <Button
                type="button"
                variant="outline"
                size="md"
                className="w-full"
                disabled={authBusy}
                onClick={handleGoogle}
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.2H12z"
                  />
                </svg>
                <span>Continue with Google</span>
              </Button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setSuccess('');
              }}
              className="w-full text-center text-xs font-medium text-[#A5A8B0] hover:text-[#F6F5F2] cursor-pointer"
            >
              Back to Sign In
            </button>
          )}
        </motion.div>
      </main>
    </div>
  );
}
