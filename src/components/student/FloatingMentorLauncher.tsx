import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { COACH_QUICK_PROMPTS } from '../../services/mentorService';
import { STUDIO_EASE } from '../ui/MotionPrimitives';

export function FloatingMentorLauncher() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const handleOpenPrompt = (prompt?: string) => {
    setOpen(false);
    if (prompt) {
      navigate(`/student/mentor?prompt=${encodeURIComponent(prompt)}`);
    } else {
      navigate('/student/mentor');
    }
  };

  return (
    <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-[85] flex flex-col items-end gap-2.5">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.16, ease: STUDIO_EASE }}
            className="w-[290px] sm:w-80 rounded-2xl bg-[#16181D] border border-[#F6F5F2]/14 shadow-2xl p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-display text-sm font-bold text-[#F6F5F2] inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#F04452]" />
                  <span>Ask GigST Mentor</span>
                </div>
                <p className="text-[11px] text-[#A5A8B0] mt-0.5">
                  Pick a quick question or start a chat.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close mentor quick prompts"
                className="text-[#737781] hover:text-[#F6F5F2] p-0.5 cursor-pointer"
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
                  className="w-full text-left px-3 py-2 rounded-xl bg-[#101114] border border-[#F6F5F2]/8 hover:border-[#F04452]/50 text-xs text-[#D6D8DF] hover:text-[#F6F5F2] transition-colors cursor-pointer"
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
              <span>Open full AI Mentor</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open GigST AI Mentor quick prompts"
        className="h-12 px-4 rounded-full bg-[#F04452] hover:bg-[#e13745] text-white shadow-[0_8px_28px_-6px_rgba(240,68,82,0.75)] inline-flex items-center gap-2 text-xs font-display font-semibold hover:scale-[1.03] active:scale-[0.98] transition-all cursor-pointer"
      >
        <Sparkles className="h-4 w-4" />
        <span className="hidden sm:inline">AI Mentor</span>
      </button>
    </div>
  );
}
