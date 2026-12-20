import { motion } from 'framer-motion';
import { Briefcase, GraduationCap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import type { UserRole } from '../../types/gigst';
import { STUDIO_EASE } from '../ui/MotionPrimitives';

interface RoleSwitcherProps {
  layoutId?: string;
  compact?: boolean;
  onSwitched?: () => void;
}

export function RoleSwitcher({
  layoutId = 'role-switch-thumb',
  compact = false,
  onSwitched,
}: RoleSwitcherProps) {
  const { role, setRole, pushToast } = useApp();
  const navigate = useNavigate();

  const handleSwitch = (nextRole: UserRole) => {
    if (nextRole === role) {
      navigate(nextRole === 'student' ? '/student/home' : '/provider/home');
      onSwitched?.();
      return;
    }
    setRole(nextRole);
    navigate(nextRole === 'student' ? '/student/home' : '/provider/home');
    pushToast(
      `Switched to ${nextRole === 'student' ? 'Student' : 'Provider'} mode`,
      nextRole === 'student'
        ? 'Viewing student gigs, work, and earnings.'
        : 'Viewing posted gigs, applicants, and reviews.',
      nextRole === 'student' ? 'brand' : 'teal',
    );
    onSwitched?.();
  };

  return (
    <div
      className={`relative grid grid-cols-2 rounded-xl border bg-[#141519] border-[#F6F5F2]/8 ${
        compact ? 'p-0.5' : 'p-1'
      }`}
      role="group"
      aria-label="Workspace role switcher"
    >
      {(['student', 'provider'] as const).map((option) => {
        const active = role === option;
        const Icon = option === 'student' ? GraduationCap : Briefcase;

        return (
          <button
            key={option}
            type="button"
            onClick={() => handleSwitch(option)}
            aria-pressed={active}
            className={`relative z-10 flex items-center justify-center gap-1.5 rounded-lg font-medium transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
              compact ? 'py-1.5 px-2.5 text-[11px] min-h-[30px]' : 'py-2 px-2.5 text-xs min-h-[36px]'
            } ${active ? 'text-[#F6F5F2]' : 'text-[#A5A8B0] hover:text-[#F6F5F2]'}`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ duration: 0.22, ease: STUDIO_EASE }}
                className={`absolute inset-0 -z-10 rounded-lg border shadow-sm ${
                  option === 'student'
                    ? 'bg-[#22252B] border-[#F04452]/40'
                    : 'bg-[#22252B] border-[#48CBB4]/45'
                }`}
              />
            )}
            <Icon
              className={`h-3.5 w-3.5 shrink-0 ${
                active
                  ? option === 'student'
                    ? 'text-[#F04452]'
                    : 'text-[#48CBB4]'
                  : 'text-[#737781]'
              }`}
            />
            <span>{option === 'student' ? 'Student' : 'Provider'}</span>
          </button>
        );
      })}
    </div>
  );
}
