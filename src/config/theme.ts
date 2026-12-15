export const CHART_TOKENS = {
  light: {
    series: ['#2563EB', '#0D9488', '#7C3AED', '#16A34A', '#D97706'],
    gridLine: '#E2E8F0',
    axisLabel: '#64748B',
    tooltipBg: '#FFFFFF',
    tooltipBorder: '#E2E8F0',
    tooltipText: '#0F172A',
  },
  dark: {
    series: ['#60A5FA', '#2DD4BF', '#A78BFA', '#4ADE80', '#FBBF24'],
    gridLine: '#263449',
    axisLabel: '#94A3B8',
    tooltipBg: '#1E293B',
    tooltipBorder: '#263449',
    tooltipText: '#F1F5F9',
  },
} as const;

export const LAYOUT_TOKENS = {
  sidebarExpandedWidth: '248px',
  sidebarCollapsedWidth: '72px',
  headerHeight: '4rem',
  contentMaxWidth: '88rem',
} as const;
