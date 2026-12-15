import { CHART_TOKENS } from '@/config/theme';
import type { ResolvedTheme } from '@/hooks/useTheme';

export interface ChartThemePalette {
  series: readonly string[];
  gridLine: string;
  axisLabel: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
  cardBg: string;
  maleColor: string;
  femaleColor: string;
  otherColor: string;
}

export function getChartTheme(theme: ResolvedTheme): ChartThemePalette {
  const base = CHART_TOKENS[theme];
  return {
    ...base,
    cardBg: theme === 'dark' ? '#111C2E' : '#FFFFFF',
    maleColor: base.series[0], // Blue (#2563EB / #60A5FA)
    femaleColor: base.series[1], // Teal (#0D9488 / #2DD4BF)
    otherColor: base.series[2], // Purple (#7C3AED / #A78BFA)
  };
}

export function getDemographicCategoryColor(
  category: string,
  palette: ChartThemePalette,
  fallbackIndex = 0,
): string {
  const normalized = category.trim().toLowerCase();
  if (normalized === 'male') return palette.maleColor;
  if (normalized === 'female') return palette.femaleColor;
  if (normalized === 'unknown' || normalized === 'other') {
    return palette.otherColor;
  }
  return (
    palette.series[fallbackIndex % palette.series.length] ?? palette.otherColor
  );
}

export function getDemographicLineType(
  category: string,
): 'solid' | 'dashed' | 'dotted' {
  const normalized = category.trim().toLowerCase();
  if (normalized === 'male') return 'solid';
  if (normalized === 'female') return 'dashed';
  return 'dotted';
}
