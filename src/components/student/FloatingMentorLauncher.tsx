import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { COACH_QUICK_PROMPTS } from '../../services/mentorService';
import { STUDIO_EASE } from '../ui/MotionPrimitives';

export function FloatingMentorLauncher() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const handleOpenPrompt = (prompt?: string) => {
    setOpen(false);
    if (prompt) {
      navigate(`/student/mentor?prompt=${encodeURIComponent(prompt)}`);
    } else {
      navigate('/student/mentor');
    }
  };

  return (
    <div
      ref={containerRef}
      className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-[95] flex flex-col items-end gap-3"
    >
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: STUDIO_EASE }}
            className="w-[300px] sm:w-[324px] rounded-2xl bg-[#16181D] border border-[#F6F5F2]/14 shadow-[0_20px_60px_-12px_rgba(0,0,0,0.65)] p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-display text-sm font-bold text-[#F6F5F2] inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#F04452]" />
                  <span>GigST AI Mentor</span>
                </div>
                <p className="text-[11px] text-[#A5A8B0] mt-0.5">
                  Pick a quick question or open the full chat.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close mentor quick prompts"
                className="text-[#737781] hover:text-[#F6F5F2] p-1 rounded-lg hover:bg-[#20232A] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              {COACH_QUICK_PROMPTS.slice(0, 5).map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleOpenPrompt(prompt)}
                  className="w-full text-left px-3 py-2 rounded-xl bg-[#101114] border border-[#F6F5F2]/8 hover:border-[#F04452]/55 text-xs text-[#D6D8DF] hover:text-[#F6F5F2] transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => handleOpenPrompt()}
              className="w-full py-2.5 rounded-xl bg-[#F04452] hover:bg-[#e13745] text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>Start full conversation</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        whileHover={{ y: -2, scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        transition={{ duration: 0.16, ease: STUDIO_EASE }}
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? 'Close AI Mentor menu' : 'Open AI Mentor assistant'}
        aria-expanded={open}
        className="group relative h-12 sm:h-[52px] px-5 sm:px-6 rounded-full bg-[#F04452] hover:bg-[#e13745] text-white border border-white/15 shadow-[0_12px_32px_-6px_rgba(240,68,82,0.75)] inline-flex items-center justify-center cursor-pointer transition-colors"
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[#F04452]/40 blur-md -z-10 opacity-70 group-hover:opacity-100 transition-opacity"
        />
        <span className="font-display text-[13px] font-bold tracking-tight whitespace-nowrap">
          <span className="sm:hidden">AI Mentor</span>
          <span className="hidden sm:inline">Ask AI Mentor</span>
        </span>
      </motion.button>
    </div>
  );
}
