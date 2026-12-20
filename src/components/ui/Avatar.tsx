import { useState } from 'react';

interface AvatarProps {
  src?: string;
  alt: string;
  initials: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  tone?: 'neutral' | 'brand' | 'lime' | 'teal';
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-xs',
  lg: 'h-12 w-12 text-sm',
  xl: 'h-16 w-16 text-lg',
};

const TONE_CLASSES = {
  neutral: 'bg-[#22252B] text-[#F6F5F2] border-[#F6F5F2]/12',
  brand: 'bg-[#F04452]/18 text-[#F6F5F2] border-[#F04452]/30',
  lime: 'bg-[#D6FF69]/15 text-[#D6FF69] border-[#D6FF69]/30',
  teal: 'bg-[#48CBB4]/15 text-[#48CBB4] border-[#48CBB4]/30',
};

export function Avatar({
  src,
  alt,
  initials,
  size = 'md',
  tone = 'neutral',
  className = '',
}: AvatarProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover object-top border border-[#F6F5F2]/12 shrink-0 bg-[#22252B] ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={alt}
      className={`${SIZE_CLASSES[size]} ${TONE_CLASSES[tone]} rounded-full border inline-flex items-center justify-center font-display font-semibold tracking-tight shrink-0 ${className}`}
    >
      {initials}
    </span>
  );
}
