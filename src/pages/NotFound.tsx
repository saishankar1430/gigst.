import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { STUDIO_EASE } from '../components/ui/MotionPrimitives';
import { Wordmark } from '../components/ui/Wordmark';

export function NotFound() {
  return (
    <div className="min-h-dvh bg-[#101114] text-[#F6F5F2] flex flex-col justify-between p-6 sm:p-10">
      <Link to="/" className="inline-flex w-fit">
        <Wordmark size="md" />
      </Link>

      <motion.main
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.36, ease: STUDIO_EASE }}
        className="max-w-xl mx-auto w-full text-center space-y-5 py-16"
      >
        <div className="font-mono font-tabular text-7xl sm:text-8xl font-semibold text-[#F04452] leading-none">
          404
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F6F5F2]">
          This gig link took a wrong turn
        </h1>
        <p className="text-sm text-[#A5A8B0] leading-relaxed">
          The page you are looking for does not exist or may have moved. Head back to the
          marketplace to continue exploring GigST.
        </p>

        <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
          <Link to="/">
            <Button variant="primary" size="md">
              <ArrowLeft className="h-4 w-4" />
              <span>Landing page</span>
            </Button>
          </Link>
          <Link to="/student/home">
            <Button variant="secondary" size="md">
              Student Home
            </Button>
          </Link>
          <Link to="/provider/home">
            <Button variant="ghost" size="md">
              Provider Home
            </Button>
          </Link>
        </div>
      </motion.main>

      <div className="text-center text-xs text-[#6E727D]">
        Your skills. Real gigs. First ₹500.
      </div>
    </div>
  );
}
