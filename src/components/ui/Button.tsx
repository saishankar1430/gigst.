import { motion, type HTMLMotionProps } from 'framer-motion';
import type { ReactNode } from 'react';

type ButtonVariant = 'primary' | 'lime' | 'teal' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#F04452] text-[#FFFFFF] hover:bg-[#DC3442] border border-transparent shadow-[0_8px_24px_-10px_rgba(240,68,82,0.7)]',
  lime:
    'bg-[#D6FF69] text-[#101114] hover:bg-[#C9F554] border border-transparent font-semibold',
  teal:
    'bg-[#48CBB4] text-[#101114] hover:bg-[#3BBAA3] border border-transparent font-semibold',
  secondary:
    'bg-[#20232A] text-[#F6F5F2] hover:bg-[#2A2E37] border border-[#F6F5F2]/12',
  outline:
    'bg-transparent text-[#F6F5F2] hover:bg-[#FFFFFF]/8 border border-[#F6F5F2]/22 hover:border-[#F6F5F2]/36',
  ghost:
    'bg-transparent text-[#A5A8B0] hover:text-[#F6F5F2] hover:bg-[#20232A]/75 border border-transparent',
  danger:
    'bg-[#9F2633]/30 text-[#F6F5F2] hover:bg-[#9F2633]/48 border border-[#F04452]/40',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-4 py-2 text-xs min-h-[36px] rounded-full gap-1.5',
  md: 'px-5 py-2.5 text-sm min-h-[42px] rounded-full gap-2',
  lg: 'px-7 py-3 text-sm sm:text-[15px] min-h-[48px] rounded-full gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      whileHover={{ y: -1 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      className={`inline-flex items-center justify-center font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 disabled:opacity-50 disabled:pointer-events-none ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}

interface IconButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  label: string;
  size?: 'sm' | 'md';
  variant?: 'surface' | 'ghost';
  children: ReactNode;
}

export function IconButton({
  label,
  size = 'md',
  variant = 'surface',
  className = '',
  children,
  ...props
}: IconButtonProps) {
  const sizeClass = size === 'sm' ? 'h-9 w-9 rounded-full' : 'h-10 w-10 rounded-full';
  const variantClass =
    variant === 'surface'
      ? 'bg-[#16181D] border border-[#F6F5F2]/12 text-[#A5A8B0] hover:text-[#F6F5F2] hover:border-[#F6F5F2]/24'
      : 'bg-transparent text-[#A5A8B0] hover:text-[#F6F5F2] hover:bg-[#20232A]/80';

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.95 }}
      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
      aria-label={label}
      className={`inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors duration-150 disabled:opacity-50 disabled:pointer-events-none ${sizeClass} ${variantClass} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}
