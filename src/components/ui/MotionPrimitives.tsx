import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

export const STUDIO_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function PageTransition({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.24, ease: STUDIO_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: 0.045 },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 12 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.28, ease: STUDIO_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedProgressBar({
  value,
  tone = 'teal',
  heightClass = 'h-1.5',
  label,
}: {
  value: number;
  tone?: 'brand' | 'lime' | 'teal' | 'success';
  heightClass?: string;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const colorMap = {
    brand: 'bg-[#F04452]',
    lime: 'bg-[#D6FF69]',
    teal: 'bg-[#48CBB4]',
    success: 'bg-[#48C78E]',
  };

  return (
    <div
      className={`w-full ${heightClass} rounded-full bg-[#22252B] overflow-hidden`}
      role="progressbar"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: clamped / 100 }}
        transition={{ duration: 0.65, ease: STUDIO_EASE, delay: 0.06 }}
        style={{ transformOrigin: 'left center' }}
        className={`h-full w-full rounded-full ${colorMap[tone]}`}
      />
    </div>
  );
}
