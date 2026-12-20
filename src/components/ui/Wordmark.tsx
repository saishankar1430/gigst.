import { useTheme } from '../../context/ThemeContext';

interface WordmarkProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showMark?: boolean;
  tone?: 'auto' | 'dark';
  className?: string;
}

const SIZE_MAP = {
  sm: { text: 'text-[18px]', box: 'h-7 w-7 rounded-lg text-[13px]' },
  md: { text: 'text-[21px]', box: 'h-8 w-8 rounded-[9px] text-[15px]' },
  lg: { text: 'text-[28px]', box: 'h-10 w-10 rounded-xl text-[18px]' },
  xl: { text: 'text-4xl sm:text-5xl', box: 'h-12 w-12 rounded-2xl text-[22px]' },
};

export function Wordmark({
  size = 'md',
  showMark = true,
  tone = 'auto',
  className = '',
}: WordmarkProps) {
  const styles = SIZE_MAP[size];
  const { isLight } = useTheme();
  const useLightColors = tone === 'auto' && isLight;

  return (
    <span
      className={`group inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}
      aria-label="GigST"
    >
      {showMark && (
        <span
          aria-hidden="true"
          className={`${styles.box} inline-flex items-center justify-center font-display font-bold tracking-[-0.04em] leading-none transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3 ${
            useLightColors
              ? 'bg-[#111216] text-white shadow-[0_6px_16px_-8px_rgba(15,16,20,0.55)]'
              : 'bg-gradient-to-br from-[#FF4F5D] to-[#DC2436] text-[#FFFFFF] shadow-[0_6px_18px_-6px_rgba(240,68,82,0.75)]'
          }`}
        >
          <span>st</span>
          <span className={useLightColors ? 'text-[#E62E3D]' : 'text-white'}>.</span>
        </span>
      )}
      <span
        className={`inline-flex items-baseline font-display font-bold tracking-[-0.04em] leading-none ${styles.text}`}
      >
        <span className={useLightColors ? 'text-[#111216]' : 'text-[#F6F5F2]'}>Gig</span>
        <span className={useLightColors ? 'text-[#E62E3D]' : 'text-[#F04452]'}>st.</span>
      </span>
    </span>
  );
}
