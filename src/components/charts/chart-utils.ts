import type {
  AppChartOption,
  DemographicSlice,
  DemographicTrendPoint,
  DwellBucketItem,
  InsideZoneCountItem,
  MovementFlowItem,
  TimeSeriesPoint,
  ZoneOccupancyItem,
} from '@/components/charts/chart-types';
import {
  getChartTheme,
  getDemographicCategoryColor,
  getDemographicLineType,
} from '@/components/charts/chart-theme';
import type { ResolvedTheme } from '@/hooks/useTheme';

export function formatWholeCount(value: number): string {
  return Math.round(value).toLocaleString();
}

export function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatChartTimestamp(
  timestampUtc: number,
  timezone = 'UTC',
  includeDate = false,
): string {
  const options: Intl.DateTimeFormatOptions = includeDate
    ? {
        timeZone: timezone,
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }
    : {
        timeZone: timezone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      };

  try {
    return new Intl.DateTimeFormat('en-US', options).format(
      new Date(timestampUtc),
    );
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      ...options,
      timeZone: 'UTC',
    }).format(new Date(timestampUtc));
  }
}

/**
 * Sorts chronologically and deduplicates identical timestamps (keeping latest entry).
 */
export function normalizeTimeSeriesPoints<T extends { timestampUtc: number }>(
  points: readonly T[],
): T[] {
  const byTimestamp = new Map<number, T>();
  for (const point of points) {
    if (Number.isFinite(point.timestampUtc)) {
      byTimestamp.set(point.timestampUtc, point);
    }
  }
  return Array.from(byTimestamp.values()).sort(
    (a, b) => a.timestampUtc - b.timestampUtc,
  );
}

function shouldIncludeDateInLabels(
  sortedPoints: readonly { timestampUtc: number }[],
): boolean {
  if (sortedPoints.length < 2) return false;
  const first = sortedPoints[0]!.timestampUtc;
  const last = sortedPoints[sortedPoints.length - 1]!.timestampUtc;
  return last - first > 24 * 60 * 60 * 1000;
}

export function buildOccupancyChartOption(params: {
  points: readonly TimeSeriesPoint[];
  timezone?: string;
  theme: ResolvedTheme;
  isLive?: boolean;
  reducedMotion?: boolean;
}): AppChartOption {
  const {
    points,
    timezone = 'UTC',
    theme,
    isLive = false,
    reducedMotion = false,
  } = params;
  const palette = getChartTheme(theme);
  const sorted = normalizeTimeSeriesPoints(points);
  const includeDate = shouldIncludeDateInLabels(sorted);
  const showSlider = sorted.length > 2;

  const labels = sorted.map((p) =>
    formatChartTimestamp(p.timestampUtc, timezone, includeDate),
  );
  const values = sorted.map((p) =>
    typeof p.value === 'number' && Number.isFinite(p.value)
      ? Math.round(p.value)
      : null,
  );

  // Derive latest valid index for live point highlight (never fabricated)
  let latestValidIdx = -1;
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    if (typeof sorted[i]?.value === 'number') {
      latestValidIdx = i;
      break;
    }
  }

  const lineColor = palette.series[0] ?? palette.maleColor;

  const markPointData: Array<Record<string, unknown>> = [
    {
      type: 'max',
      name: 'Peak',
      symbolSize: 40,
      itemStyle: { color: lineColor },
      label: { color: '#FFFFFF', fontSize: 10 },
    },
  ];

  if (isLive && latestValidIdx >= 0) {
    const latestVal = values[latestValidIdx];
    markPointData.push({
      name: 'Live',
      coord: [latestValidIdx, latestVal],
      symbol: 'circle',
      symbolSize: 10,
      itemStyle: {
        color: '#16A34A',
        borderColor: palette.cardBg,
        borderWidth: 2,
      },
      label: { show: false },
    });
  }

  return {
    animation: !reducedMotion,
    animationDuration: reducedMotion ? 0 : 250,
    color: [lineColor],
    grid: {
      left: 68,
      right: 24,
      top: 28,
      bottom: showSlider ? 86 : 48,
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      borderWidth: 1,
      padding: [8, 12],
      textStyle: { color: palette.tooltipText, fontSize: 12 },
      axisPointer: {
        type: 'cross',
        lineStyle: { color: palette.axisLabel, type: 'dashed' },
      },
      formatter: (rawParams: unknown) => {
        const list = Array.isArray(rawParams) ? rawParams : [rawParams];
        const first = list[0] as
          { axisValueLabel?: string; value?: number | null } | undefined;
        if (!first) return '';
        const label = escapeHtml(String(first.axisValueLabel ?? ''));
        const val =
          typeof first.value === 'number'
            ? `${formatWholeCount(first.value)} people`
            : 'No data';
        return `<div style="font-weight:600;margin-bottom:4px;">${label}</div><div>Occupancy: <strong>${escapeHtml(val)}</strong></div>`;
      },
    },
    xAxis: {
      type: 'category',
      name: 'Time',
      nameLocation: 'middle',
      nameGap: 28,
      nameTextStyle: {
        color: palette.axisLabel,
        fontSize: 12,
        fontWeight: 500,
      },
      boundaryGap: false,
      data: labels,
      axisLabel: { color: palette.axisLabel, fontSize: 11 },
      axisLine: { lineStyle: { color: palette.gridLine } },
    },
    yAxis: {
      type: 'value',
      name: 'Occupancy (People)',
      nameLocation: 'middle',
      nameGap: 48,
      nameTextStyle: {
        color: palette.axisLabel,
        fontSize: 12,
        fontWeight: 500,
      },
      minInterval: 1,
      axisLabel: { color: palette.axisLabel, fontSize: 11 },
      splitLine: { lineStyle: { color: palette.gridLine, type: 'dashed' } },
    },
    dataZoom: showSlider
      ? [
          { type: 'inside', xAxisIndex: 0 },
          {
            type: 'slider',
            xAxisIndex: 0,
            height: 18,
            bottom: 8,
            borderColor: palette.gridLine,
          },
        ]
      : undefined,
    series: [
      {
        name: 'Occupancy',
        type: 'line',
        smooth: false,
        connectNulls: false,
        showSymbol: sorted.length <= 24,
        symbolSize: 6,
        emphasis: { focus: 'series', scale: true },
        data: values,
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: `${lineColor}33` },
              { offset: 1, color: `${lineColor}03` },
            ],
          },
        },
        lineStyle: { width: 2.5 },
        markPoint: sorted.some((p) => typeof p.value === 'number')
          ? { data: markPointData }
          : undefined,
      },
    ],
  };
}

export function buildDemographicsDonutOption(params: {
  slices: readonly DemographicSlice[];
  total: number | null;
  theme: ResolvedTheme;
  selectedCategories?: Record<string, boolean>;
  reducedMotion?: boolean;
}): AppChartOption {
  const {
    slices,
    total,
    theme,
    selectedCategories,
    reducedMotion = false,
  } = params;
  const palette = getChartTheme(theme);

  const data = slices.map((slice, idx) => ({
    name: slice.category,
    value: slice.count,
    itemStyle: {
      color: getDemographicCategoryColor(slice.category, palette, idx),
      borderRadius: 6,
      borderColor: palette.cardBg,
      borderWidth: 2,
    },
  }));

  // Compute filtered total only from visible slices when legend filters are active
  let visibleTotal = 0;
  let isFiltered = false;
  for (const slice of slices) {
    const visible = selectedCategories
      ? selectedCategories[slice.category] !== false
      : true;
    if (visible) {
      visibleTotal += slice.count;
    } else {
      isFiltered = true;
    }
  }

  const displayTotal = isFiltered ? visibleTotal : total;
  const centerSubtext = isFiltered ? 'Filtered' : 'Total Visitors';

  return {
    animation: !reducedMotion,
    animationDuration: reducedMotion ? 0 : 250,
    tooltip: {
      trigger: 'item',
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      borderWidth: 1,
      padding: [8, 12],
      textStyle: { color: palette.tooltipText, fontSize: 12 },
      formatter: (rawParam: unknown) => {
        const item = rawParam as {
          name?: string;
          value?: number;
          percent?: number;
        };
        const name = escapeHtml(String(item.name ?? 'Unknown'));
        const val =
          typeof item.value === 'number' ? formatWholeCount(item.value) : '0';
        const pct =
          typeof item.percent === 'number'
            ? `${item.percent.toFixed(1)}%`
            : '0%';
        return `<strong>${name}</strong><br/>Count: ${escapeHtml(val)} (${escapeHtml(pct)})`;
      },
    },
    legend: {
      bottom: 0,
      icon: 'circle',
      itemWidth: 10,
      itemHeight: 10,
      textStyle: { color: palette.axisLabel, fontSize: 12 },
      selected: selectedCategories,
      formatter: (name: string) => {
        const match = slices.find((s) => s.category === name);
        if (!match || !total || total <= 0) return name;
        const pct = ((match.count / total) * 100).toFixed(0);
        return `${name}: ${formatWholeCount(match.count)} (${pct}%)`;
      },
    },
    title:
      displayTotal !== null && displayTotal > 0
        ? {
            text: formatWholeCount(displayTotal),
            subtext: centerSubtext,
            left: 'center',
            top: '36%',
            textStyle: {
              fontSize: 22,
              fontWeight: 600,
              color: palette.tooltipText,
            },
            subtextStyle: {
              fontSize: 11,
              color: palette.axisLabel,
            },
          }
        : undefined,
    series: [
      {
        name: 'Demographics',
        type: 'pie',
        radius: ['52%', '74%'],
        center: ['50%', '43%'],
        avoidLabelOverlap: true,
        label: { show: false },
        emphasis: {
          scale: true,
          scaleSize: 6,
        },
        data,
      },
    ],
  };
}

export function buildDemographicsTrendOption(params: {
  points: readonly DemographicTrendPoint[];
  categories: readonly string[];
  timezone?: string;
  theme: ResolvedTheme;
  reducedMotion?: boolean;
}): AppChartOption {
  const {
    points,
    categories,
    timezone = 'UTC',
    theme,
    reducedMotion = false,
  } = params;
  const palette = getChartTheme(theme);
  const sorted = normalizeTimeSeriesPoints(points);
  const includeDate = shouldIncludeDateInLabels(sorted);
  const showSlider = sorted.length > 2;
  const labels = sorted.map((p) =>
    formatChartTimestamp(p.timestampUtc, timezone, includeDate),
  );

  return {
    animation: !reducedMotion,
    animationDuration: reducedMotion ? 0 : 250,
    grid: {
      left: 68,
      right: 24,
      top: 28,
      bottom: showSlider ? 104 : 74,
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      borderWidth: 1,
      padding: [8, 12],
      textStyle: { color: palette.tooltipText, fontSize: 12 },
      axisPointer: {
        type: 'cross',
        lineStyle: { color: palette.axisLabel, type: 'dashed' },
      },
      formatter: (rawParams: unknown) => {
        const list = Array.isArray(rawParams) ? rawParams : [rawParams];
        const items = list as Array<{
          axisValueLabel?: string;
          seriesName?: string;
          value?: number | null;
        }>;
        if (items.length === 0) return '';
        const header = escapeHtml(String(items[0]?.axisValueLabel ?? ''));
        const rows = items
          .map((item) => {
            const name = escapeHtml(String(item.seriesName ?? ''));
            const val =
              typeof item.value === 'number'
                ? formatWholeCount(item.value)
                : 'No data';
            return `<div>${name}: <strong>${escapeHtml(val)}</strong></div>`;
          })
          .join('');
        return `<div style="font-weight:600;margin-bottom:4px;">${header}</div>${rows}`;
      },
    },
    legend: {
      bottom: showSlider ? 32 : 0,
      icon: 'roundRect',
      itemWidth: 12,
      itemHeight: 4,
      textStyle: { color: palette.axisLabel, fontSize: 12 },
    },
    xAxis: {
      type: 'category',
      name: 'Time',
      nameLocation: 'middle',
      nameGap: 28,
      nameTextStyle: {
        color: palette.axisLabel,
        fontSize: 12,
        fontWeight: 500,
      },
      boundaryGap: false,
      data: labels,
      axisLabel: { color: palette.axisLabel, fontSize: 11 },
      axisLine: { lineStyle: { color: palette.gridLine } },
    },
    yAxis: {
      type: 'value',
      name: 'Visitor Count',
      nameLocation: 'middle',
      nameGap: 48,
      nameTextStyle: {
        color: palette.axisLabel,
        fontSize: 12,
        fontWeight: 500,
      },
      minInterval: 1,
      axisLabel: { color: palette.axisLabel, fontSize: 11 },
      splitLine: { lineStyle: { color: palette.gridLine, type: 'dashed' } },
    },
    dataZoom: showSlider
      ? [
          { type: 'inside', xAxisIndex: 0 },
          {
            type: 'slider',
            xAxisIndex: 0,
            height: 18,
            bottom: 4,
            borderColor: palette.gridLine,
          },
        ]
      : undefined,
    series: categories.map((category, idx) => ({
      name: category,
      type: 'line',
      smooth: false,
      connectNulls: false,
      showSymbol: sorted.length <= 24,
      symbolSize: 5,
      emphasis: { focus: 'series', scale: true },
      itemStyle: {
        color: getDemographicCategoryColor(category, palette, idx),
      },
      lineStyle: {
        width: 2.25,
        type: getDemographicLineType(category),
      },
      data: sorted.map((point) => {
        const v = point.values[category];
        return typeof v === 'number' && Number.isFinite(v)
          ? Math.round(v)
          : null;
      }),
    })),
  };
}

export function buildZoneOccupancyOption(params: {
  zones: readonly ZoneOccupancyItem[];
  theme: ResolvedTheme;
  reducedMotion?: boolean;
}): AppChartOption {
  const { zones, theme, reducedMotion = false } = params;
  const palette = getChartTheme(theme);
  const sorted = [...zones].sort((a, b) => a.occupancy - b.occupancy);

  return {
    animation: !reducedMotion,
    animationDuration: reducedMotion ? 0 : 280,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: palette.tooltipText, fontSize: 12 },
      formatter: (rawParams: unknown) => {
        const list = Array.isArray(rawParams) ? rawParams : [rawParams];
        const first = list[0] as { dataIndex?: number } | undefined;
        const item =
          typeof first?.dataIndex === 'number'
            ? sorted[first.dataIndex]
            : undefined;
        if (!item) return '';
        const statusText = item.hasAlert ? ' • Alert active' : '';
        const securityText = item.securityLevel
          ? `<div style="margin-top:2px;font-size:11px;opacity:0.8">Security: ${escapeHtml(item.securityLevel)}</div>`
          : '';
        return `
          <div style="font-weight:600;margin-bottom:4px">${escapeHtml(item.zoneName)}${escapeHtml(statusText)}</div>
          <div>Live Occupancy: <strong>${formatWholeCount(item.occupancy)}</strong></div>
          ${securityText}
        `;
      },
    },
    grid: {
      left: 16,
      right: 28,
      top: 16,
      bottom: 40,
      containLabel: true,
    },
    xAxis: {
      type: 'value',
      name: 'Occupancy (People)',
      nameLocation: 'middle',
      nameGap: 24,
      nameTextStyle: {
        color: palette.axisLabel,
        fontSize: 12,
        fontWeight: 500,
      },
      minInterval: 1,
      axisLabel: { color: palette.axisLabel, fontSize: 11 },
      splitLine: { lineStyle: { color: palette.gridLine, type: 'dashed' } },
    },
    yAxis: {
      type: 'category',
      data: sorted.map((z) => z.zoneName),
      axisLabel: { color: palette.axisLabel, fontSize: 11 },
      axisLine: { lineStyle: { color: palette.gridLine } },
    },
    series: [
      {
        name: 'Live Occupancy',
        type: 'bar',
        barMaxWidth: 26,
        data: sorted.map((z) => ({
          value: z.occupancy,
          itemStyle: {
            color: z.hasAlert ? '#D97706' : palette.series[0],
            borderRadius: [0, 6, 6, 0],
          },
        })),
      },
    ],
  };
}

export function buildDwellDistributionOption(params: {
  buckets: readonly DwellBucketItem[];
  theme: ResolvedTheme;
  reducedMotion?: boolean;
}): AppChartOption {
  const { buckets, theme, reducedMotion = false } = params;
  const palette = getChartTheme(theme);

  return {
    animation: !reducedMotion,
    animationDuration: reducedMotion ? 0 : 280,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: palette.tooltipText, fontSize: 12 },
      formatter: (rawParams: unknown) => {
        const list = Array.isArray(rawParams) ? rawParams : [rawParams];
        const first = list[0] as
          { name?: string; value?: number; dataIndex?: number } | undefined;
        if (!first) return '';
        const bucket =
          typeof first.dataIndex === 'number'
            ? buckets[first.dataIndex]
            : undefined;
        const note = bucket?.isInsideBucket
          ? '<div style="margin-top:2px;font-size:11px;opacity:0.8">Visitors without an exit timestamp</div>'
          : '';
        return `
          <div style="font-weight:600;margin-bottom:4px">${escapeHtml(String(first.name ?? ''))}</div>
          <div>Visitors: <strong>${formatWholeCount(Number(first.value ?? 0))}</strong></div>
          ${note}
        `;
      },
    },
    grid: {
      left: 56,
      right: 20,
      top: 20,
      bottom: 46,
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      name: 'Dwell Duration',
      nameLocation: 'middle',
      nameGap: 28,
      nameTextStyle: {
        color: palette.axisLabel,
        fontSize: 12,
        fontWeight: 500,
      },
      data: buckets.map((b) => b.label),
      axisLabel: { color: palette.axisLabel, fontSize: 11 },
      axisLine: { lineStyle: { color: palette.gridLine } },
    },
    yAxis: {
      type: 'value',
      name: 'Visitors',
      nameLocation: 'middle',
      nameGap: 42,
      nameTextStyle: {
        color: palette.axisLabel,
        fontSize: 12,
        fontWeight: 500,
      },
      minInterval: 1,
      axisLabel: { color: palette.axisLabel, fontSize: 11 },
      splitLine: { lineStyle: { color: palette.gridLine, type: 'dashed' } },
    },
    series: [
      {
        name: 'Visitors',
        type: 'bar',
        barMaxWidth: 38,
        data: buckets.map((b) => ({
          value: b.count,
          itemStyle: {
            color: b.isInsideBucket ? '#0D9488' : '#7C3AED',
            borderRadius: [6, 6, 0, 0],
          },
        })),
      },
    ],
  };
}

export function buildMovementFlowOption(params: {
  items: readonly MovementFlowItem[];
  theme: ResolvedTheme;
  reducedMotion?: boolean;
}): AppChartOption {
  const { items, theme, reducedMotion = false } = params;
  const palette = getChartTheme(theme);

  return {
    animation: !reducedMotion,
    animationDuration: reducedMotion ? 0 : 280,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: palette.tooltipText, fontSize: 12 },
    },
    legend: {
      top: 0,
      right: 8,
      itemWidth: 12,
      itemHeight: 8,
      textStyle: { color: palette.axisLabel, fontSize: 12 },
    },
    grid: {
      left: 56,
      right: 20,
      top: 38,
      bottom: 46,
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      name: 'Zone',
      nameLocation: 'middle',
      nameGap: 28,
      nameTextStyle: {
        color: palette.axisLabel,
        fontSize: 12,
        fontWeight: 500,
      },
      data: items.map((i) => i.zoneName),
      axisLabel: { color: palette.axisLabel, fontSize: 11 },
      axisLine: { lineStyle: { color: palette.gridLine } },
    },
    yAxis: {
      type: 'value',
      name: 'Events',
      nameLocation: 'middle',
      nameGap: 42,
      nameTextStyle: {
        color: palette.axisLabel,
        fontSize: 12,
        fontWeight: 500,
      },
      minInterval: 1,
      axisLabel: { color: palette.axisLabel, fontSize: 11 },
      splitLine: { lineStyle: { color: palette.gridLine, type: 'dashed' } },
    },
    series: [
      {
        name: 'Entries',
        type: 'bar',
        barMaxWidth: 24,
        itemStyle: { color: '#16A34A', borderRadius: [4, 4, 0, 0] },
        data: items.map((i) => i.entries),
      },
      {
        name: 'Exits',
        type: 'bar',
        barMaxWidth: 24,
        itemStyle: { color: '#2563EB', borderRadius: [4, 4, 0, 0] },
        data: items.map((i) => i.exits),
      },
    ],
  };
}

export function buildDemographicsShareOption(params: {
  points: readonly DemographicTrendPoint[];
  categories: readonly string[];
  timezone?: string;
  theme: ResolvedTheme;
  reducedMotion?: boolean;
}): AppChartOption {
  const {
    points,
    categories,
    timezone = 'UTC',
    theme,
    reducedMotion = false,
  } = params;
  const palette = getChartTheme(theme);
  const sorted = normalizeTimeSeriesPoints(points);
  const includeDate = shouldIncludeDateInLabels(sorted);
  const labels = sorted.map((p) =>
    formatChartTimestamp(p.timestampUtc, timezone, includeDate),
  );
  const showSlider = sorted.length > 8;

  const percentByPoint = sorted.map((point) => {
    let sum = 0;
    for (const cat of categories) {
      const val = point.values[cat];
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        sum += val;
      }
    }
    const percentages: Record<string, number | null> = {};
    for (const cat of categories) {
      const val = point.values[cat];
      if (sum <= 0 || typeof val !== 'number' || !Number.isFinite(val)) {
        percentages[cat] = null;
      } else {
        percentages[cat] = Math.round((val / sum) * 1000) / 10;
      }
    }
    return percentages;
  });

  return {
    animation: !reducedMotion,
    animationDuration: reducedMotion ? 0 : 280,
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross',
        lineStyle: { color: palette.axisLabel, type: 'dashed' },
      },
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: palette.tooltipText, fontSize: 12 },
      formatter: (rawParams: unknown) => {
        const list = Array.isArray(rawParams) ? rawParams : [rawParams];
        if (list.length === 0) return '';
        const first = list[0] as {
          dataIndex?: number;
          axisValueLabel?: string;
        };
        const point =
          typeof first.dataIndex === 'number'
            ? sorted[first.dataIndex]
            : undefined;
        const header = point
          ? formatChartTimestamp(point.timestampUtc, timezone, true)
          : String(first.axisValueLabel ?? '');
        const lines = list.map((entry) => {
          const item = entry as {
            seriesName?: string;
            value?: number | null;
            marker?: string;
          };
          const val =
            typeof item.value === 'number' && Number.isFinite(item.value)
              ? `${item.value.toFixed(1)}%`
              : 'No data';
          return `<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:3px"><span>${item.marker ?? ''}${escapeHtml(item.seriesName ?? '')}</span><strong>${val}</strong></div>`;
        });
        return `<div style="font-weight:600;margin-bottom:4px">${escapeHtml(header)}</div>${lines.join('')}`;
      },
    },
    legend: {
      top: 0,
      right: 8,
      itemWidth: 14,
      itemHeight: 8,
      textStyle: { color: palette.axisLabel, fontSize: 12 },
    },
    grid: {
      left: 60,
      right: 20,
      top: 42,
      bottom: showSlider ? 66 : 44,
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      name: 'Time',
      nameLocation: 'middle',
      nameGap: 28,
      nameTextStyle: {
        color: palette.axisLabel,
        fontSize: 12,
        fontWeight: 500,
      },
      boundaryGap: false,
      data: labels,
      axisLabel: { color: palette.axisLabel, fontSize: 11 },
      axisLine: { lineStyle: { color: palette.gridLine } },
    },
    yAxis: {
      type: 'value',
      name: 'Share (%)',
      nameLocation: 'middle',
      nameGap: 48,
      nameTextStyle: {
        color: palette.axisLabel,
        fontSize: 12,
        fontWeight: 500,
      },
      min: 0,
      max: 100,
      axisLabel: {
        color: palette.axisLabel,
        fontSize: 11,
        formatter: '{value}%',
      },
      splitLine: { lineStyle: { color: palette.gridLine, type: 'dashed' } },
    },
    dataZoom: showSlider
      ? [
          { type: 'inside', xAxisIndex: 0 },
          {
            type: 'slider',
            xAxisIndex: 0,
            height: 18,
            bottom: 4,
            borderColor: palette.gridLine,
          },
        ]
      : undefined,
    series: categories.map((category, idx) => {
      const color = getDemographicCategoryColor(category, palette, idx);
      return {
        name: category,
        type: 'line',
        stack: 'share',
        smooth: false,
        connectNulls: false,
        showSymbol: false,
        emphasis: { focus: 'series' },
        itemStyle: { color },
        lineStyle: { width: 1.75 },
        areaStyle: { opacity: 0.35, color },
        data: percentByPoint.map((p) => p[category] ?? null),
      };
    }),
  };
}

export function buildCrowdLevelGaugeOption(params: {
  current: number;
  peak: number;
  theme: ResolvedTheme;
  reducedMotion?: boolean;
}): AppChartOption {
  const { current, peak, theme, reducedMotion = false } = params;
  const palette = getChartTheme(theme);
  const maxScale = Math.max(peak, current, 10);

  return {
    animation: !reducedMotion,
    animationDuration: reducedMotion ? 0 : 350,
    tooltip: {
      trigger: 'item',
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      borderWidth: 1,
      textStyle: { color: palette.tooltipText, fontSize: 12 },
      formatter: () =>
        `<div><strong>Current Occupancy:</strong> ${formatWholeCount(current)}</div>` +
        `<div><strong>Today's Peak:</strong> ${formatWholeCount(peak)}</div>`,
    },
    series: [
      {
        name: 'Current Crowd',
        type: 'gauge',
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max: maxScale,
        splitNumber: 4,
        radius: '92%',
        center: ['50%', '62%'],
        progress: {
          show: true,
          roundCap: true,
          width: 14,
          itemStyle: { color: palette.series[0] },
        },
        pointer: {
          show: true,
          length: '55%',
          width: 4,
          itemStyle: { color: palette.series[0] },
        },
        axisLine: {
          roundCap: true,
          lineStyle: {
            width: 14,
            color: [
              [0.5, '#16A34A'],
              [0.8, '#D97706'],
              [1, '#DC2626'],
            ],
            opacity: 0.22,
          },
        },
        axisTick: { show: false },
        splitLine: {
          length: 8,
          lineStyle: { width: 1.5, color: palette.gridLine },
        },
        axisLabel: {
          distance: 18,
          color: palette.axisLabel,
          fontSize: 11,
          formatter: (v: number) => formatWholeCount(v),
        },
        title: {
          offsetCenter: [0, '26%'],
          fontSize: 12,
          color: palette.axisLabel,
        },
        detail: {
          valueAnimation: !reducedMotion,
          offsetCenter: [0, '4%'],
          fontSize: 28,
          fontWeight: 700,
          color: palette.tooltipText,
          formatter: (val: number) => formatWholeCount(val),
        },
        data: [{ value: current, name: `of ${formatWholeCount(peak)} peak` }],
      },
    ],
  };
}

export function buildTodayVsYesterdayOption(params: {
  todayPoints: readonly TimeSeriesPoint[];
  yesterdayPoints: readonly TimeSeriesPoint[];
  timezone?: string;
  theme: ResolvedTheme;
  reducedMotion?: boolean;
}): AppChartOption {
  const {
    todayPoints,
    yesterdayPoints,
    timezone = 'UTC',
    theme,
    reducedMotion = false,
  } = params;
  const palette = getChartTheme(theme);

  const hourFormatter = (utc: number) => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date(utc));
    } catch {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: 'UTC',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date(utc));
    }
  };

  const todayMap = new Map<string, number | null>();
  for (const p of normalizeTimeSeriesPoints(todayPoints)) {
    todayMap.set(
      hourFormatter(p.timestampUtc),
      typeof p.value === 'number' && Number.isFinite(p.value)
        ? Math.round(p.value)
        : null,
    );
  }

  const yesterdayMap = new Map<string, number | null>();
  for (const p of normalizeTimeSeriesPoints(yesterdayPoints)) {
    yesterdayMap.set(
      hourFormatter(p.timestampUtc),
      typeof p.value === 'number' && Number.isFinite(p.value)
        ? Math.round(p.value)
        : null,
    );
  }

  const allHours = Array.from(
    new Set([...todayMap.keys(), ...yesterdayMap.keys()]),
  ).sort();

  return {
    animation: !reducedMotion,
    animationDuration: reducedMotion ? 0 : 280,
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross',
        lineStyle: { color: palette.axisLabel, type: 'dashed' },
      },
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: palette.tooltipText, fontSize: 12 },
      formatter: (rawParams: unknown) => {
        const list = Array.isArray(rawParams) ? rawParams : [rawParams];
        if (list.length === 0) return '';
        const first = list[0] as { axisValueLabel?: string };
        const rows = list.map((entry) => {
          const item = entry as {
            seriesName?: string;
            value?: number | null;
            marker?: string;
          };
          const val =
            typeof item.value === 'number' && Number.isFinite(item.value)
              ? formatWholeCount(item.value)
              : 'No data';
          return `<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:3px"><span>${item.marker ?? ''}${escapeHtml(item.seriesName ?? '')}</span><strong>${val}</strong></div>`;
        });
        return `<div style="font-weight:600;margin-bottom:4px">${escapeHtml(String(first.axisValueLabel ?? ''))}</div>${rows.join('')}`;
      },
    },
    legend: {
      top: 0,
      right: 8,
      itemWidth: 14,
      itemHeight: 8,
      textStyle: { color: palette.axisLabel, fontSize: 12 },
    },
    grid: {
      left: 58,
      right: 20,
      top: 40,
      bottom: 44,
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      name: 'Hour of Day',
      nameLocation: 'middle',
      nameGap: 28,
      nameTextStyle: {
        color: palette.axisLabel,
        fontSize: 12,
        fontWeight: 500,
      },
      boundaryGap: false,
      data: allHours,
      axisLabel: { color: palette.axisLabel, fontSize: 11 },
      axisLine: { lineStyle: { color: palette.gridLine } },
    },
    yAxis: {
      type: 'value',
      name: 'Occupancy (People)',
      nameLocation: 'middle',
      nameGap: 44,
      nameTextStyle: {
        color: palette.axisLabel,
        fontSize: 12,
        fontWeight: 500,
      },
      minInterval: 1,
      axisLabel: { color: palette.axisLabel, fontSize: 11 },
      splitLine: { lineStyle: { color: palette.gridLine, type: 'dashed' } },
    },
    series: [
      {
        name: 'Today',
        type: 'line',
        smooth: false,
        connectNulls: false,
        showSymbol: allHours.length <= 24,
        symbolSize: 5,
        itemStyle: { color: palette.series[0] },
        lineStyle: { width: 2.5, type: 'solid' },
        data: allHours.map((h) => todayMap.get(h) ?? null),
      },
      {
        name: 'Yesterday',
        type: 'line',
        smooth: false,
        connectNulls: false,
        showSymbol: false,
        itemStyle: { color: palette.series[1] },
        lineStyle: { width: 2, type: 'dashed' },
        data: allHours.map((h) => yesterdayMap.get(h) ?? null),
      },
    ],
  };
}

export function buildInsideByZoneOption(params: {
  items: readonly InsideZoneCountItem[];
  theme: ResolvedTheme;
  reducedMotion?: boolean;
}): AppChartOption {
  const { items, theme, reducedMotion = false } = params;
  const palette = getChartTheme(theme);
  const sorted = [...items].sort((a, b) => a.count - b.count);

  return {
    animation: !reducedMotion,
    animationDuration: reducedMotion ? 0 : 280,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: palette.tooltipBg,
      borderColor: palette.tooltipBorder,
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: palette.tooltipText, fontSize: 12 },
    },
    grid: {
      left: 14,
      right: 24,
      top: 12,
      bottom: 36,
      containLabel: true,
    },
    xAxis: {
      type: 'value',
      name: 'Visitors Inside',
      nameLocation: 'middle',
      nameGap: 22,
      nameTextStyle: {
        color: palette.axisLabel,
        fontSize: 11,
        fontWeight: 500,
      },
      minInterval: 1,
      axisLabel: { color: palette.axisLabel, fontSize: 11 },
      splitLine: { lineStyle: { color: palette.gridLine, type: 'dashed' } },
    },
    yAxis: {
      type: 'category',
      data: sorted.map((i) => i.zoneName),
      axisLabel: { color: palette.axisLabel, fontSize: 11 },
      axisLine: { lineStyle: { color: palette.gridLine } },
    },
    series: [
      {
        name: 'Visitors Inside',
        type: 'bar',
        barMaxWidth: 22,
        itemStyle: {
          color: '#0D9488',
          borderRadius: [0, 6, 6, 0],
        },
        data: sorted.map((i) => i.count),
      },
    ],
  };
}
