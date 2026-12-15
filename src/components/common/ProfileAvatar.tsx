import { cn } from '@/lib/utils';

const AVATAR_PALETTES = [
  { bg: '#DBEAFE', fg: '#1D4ED8', accent: '#93C5FD' }, // Blue
  { bg: '#CCFBF1', fg: '#0F766E', accent: '#5EEAD4' }, // Teal
  { bg: '#EDE9FE', fg: '#6D28D9', accent: '#C4B5FD' }, // Purple
  { bg: '#E0F2FE', fg: '#0369A1', accent: '#7DD3FC' }, // Sky
  { bg: '#DCFCE7', fg: '#15803D', accent: '#86EFAC' }, // Emerald
  { bg: '#FEF3C7', fg: '#B45309', accent: '#FCD34D' }, // Amber
  { bg: '#F1F5F9', fg: '#334155', accent: '#CBD5E1' }, // Slate
] as const;

function hashSeed(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash;
}

interface ProfileAvatarProps {
  seed: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md';
  variant?: 'visitor' | 'operator';
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'h-6 w-6',
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
} as const;

export function ProfileAvatar({
  seed,
  name,
  size = 'sm',
  variant = 'visitor',
  className,
}: ProfileAvatarProps) {
  const hash = hashSeed(seed || name || 'default');
  const palette =
    variant === 'operator'
      ? AVATAR_PALETTES[0]
      : AVATAR_PALETTES[hash % AVATAR_PALETTES.length]!;

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border/70 shadow-sm',
        SIZE_CLASSES[size],
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 36 36" fill="none" className="h-full w-full">
        <rect width="36" height="36" fill={palette.bg} />
        <circle cx="18" cy="14" r="5.5" fill={palette.fg} />
        <path
          d="M7.5 32.5c1.2-5.4 5.4-8.5 10.5-8.5s9.3 3.1 10.5 8.5"
          fill={palette.fg}
        />
        <circle
          cx="18"
          cy="14"
          r="5.5"
          stroke={palette.accent}
          strokeOpacity="0.45"
          strokeWidth="1"
        />
      </svg>
    </span>
  );
}
