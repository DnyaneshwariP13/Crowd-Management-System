import { cn } from '@/lib/utils';

interface CrowdSenseLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'h-7 w-7',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
} as const;

export function CrowdSenseLogo({
  size = 'md',
  className,
}: CrowdSenseLogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn(SIZE_MAP[size], 'shrink-0', className)}
    >
      <rect width="32" height="32" rx="8" fill="#1E293B" />
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="7.5"
        stroke="#334155"
        strokeOpacity="0.8"
      />
      <circle cx="16" cy="11" r="3.1" stroke="#60A5FA" strokeWidth="2" />
      <circle cx="9.5" cy="14" r="2.1" stroke="#3B82F6" strokeWidth="1.75" />
      <circle cx="22.5" cy="14" r="2.1" stroke="#14B8A6" strokeWidth="1.75" />
      <path
        d="M10.5 23.5c0-3.038 2.462-5.5 5.5-5.5s5.5 2.462 5.5 5.5"
        stroke="#60A5FA"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M6 23.5c0-2.071 1.567-3.75 3.5-3.75"
        stroke="#3B82F6"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M26 23.5c0-2.071-1.567-3.75-3.5-3.75"
        stroke="#14B8A6"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
