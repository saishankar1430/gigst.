import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

interface ThemeToggleProps {
  compact?: boolean;
  className?: string;
}

export function ThemeToggle({ compact = false, className = '' }: ThemeToggleProps) {
  const { isLight, toggleTheme } = useTheme();

  return (
    <motion.button
      type="button"
      onClick={toggleTheme}
      whileHover={{ y: -1, scale: 1.03 }}
      whileTap={{ scale: 0.94 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      title={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      className={`group inline-flex items-center justify-center gap-1.5 rounded-full border cursor-pointer transition-all duration-200 whitespace-nowrap shrink-0 ${
        compact ? 'h-9 w-9 sm:h-10 sm:w-10' : 'px-3.5 py-1.5 min-h-[38px] text-xs font-semibold'
      } ${
        isLight
          ? 'bg-white border-black/14 text-[#111216] hover:border-[#E62E3D]/55 hover:bg-[#FFF5F6] hover:shadow-[0_6px_16px_-8px_rgba(230,46,61,0.35)]'
          : 'bg-[#16181D] border-[#F6F5F2]/14 text-[#D6D8DF] hover:text-[#F6F5F2] hover:border-[#F04452]/50 hover:bg-[#20232A] hover:shadow-[0_6px_18px_-8px_rgba(240,68,82,0.4)]'
      } ${className}`}
    >
      {isLight ? (
        <>
          <Moon className="h-3.5 w-3.5 text-[#111216] transition-transform duration-300 group-hover:-rotate-12" />
          {!compact && <span className="hidden sm:inline">Dark</span>}
        </>
      ) : (
        <>
          <Sun className="h-3.5 w-3.5 text-[#F5B441] transition-transform duration-300 group-hover:rotate-45" />
          {!compact && <span className="hidden sm:inline">Light</span>}
        </>
      )}
    </motion.button>
  );
}
