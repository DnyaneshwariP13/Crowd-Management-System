import { createRef } from 'react';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { BaseChart } from '@/components/charts/BaseChart';
import { ChartContainer } from '@/components/charts/ChartContainer';
import type { BaseChartHandle } from '@/components/charts/chart-types';
import { echarts } from '@/components/charts/echarts';
import {
  buildCrowdLevelGaugeOption,
  buildDemographicsDonutOption,
  buildDemographicsShareOption,
  buildDemographicsTrendOption,
  buildDwellDistributionOption,
  buildInsideByZoneOption,
  buildMovementFlowOption,
  buildOccupancyChartOption,
  buildTodayVsYesterdayOption,
  buildZoneOccupancyOption,
  escapeHtml,
  normalizeTimeSeriesPoints,
} from '@/components/charts/chart-utils';

const {
  mockSetOption,
  mockResize,
  mockDispose,
  mockDispatchAction,
  mockGetDataURL,
  mockOn,
  mockOff,
  mockInit,
} = vi.hoisted(() => {
  const setOption = vi.fn();
  const resize = vi.fn();
  const dispose = vi.fn();
  const dispatchAction = vi.fn();
  const getDataURL = vi.fn(() => 'data:image/png;base64,MOCK');
  const on = vi.fn();
  const off = vi.fn();
  const init = vi.fn(() => ({
    setOption,
    resize,
    dispose,
    dispatchAction,
    getDataURL,
    on,
    off,
  }));
  return {
    mockSetOption: setOption,
    mockResize: resize,
    mockDispose: dispose,
    mockDispatchAction: dispatchAction,
    mockGetDataURL: getDataURL,
    mockOn: on,
    mockOff: off,
    mockInit: init,
  };
});

vi.mock('@/components/charts/echarts', () => ({
  echarts: {
    init: mockInit,
  },
}));

describe('chart-utils', () => {
  it('escapes HTML entities for safe tooltip rendering', () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;',
    );
  });

  it('sorts chronologically and deduplicates identical timestamps', () => {
    const result = normalizeTimeSeriesPoints([
      { timestampUtc: 2000, value: 20 },
      { timestampUtc: 1000, value: 10 },
      { timestampUtc: 2000, value: 25 },
    ]);
    expect(result).toEqual([
      { timestampUtc: 1000, value: 10 },
      { timestampUtc: 2000, value: 25 },
    ]);
  });

  it('builds occupancy option with axis titles, peak/live markers, null gaps, and timezone labels', () => {
    const option = buildOccupancyChartOption({
      points: [
        { timestampUtc: Date.UTC(2026, 0, 1, 10, 0), value: 120 },
        { timestampUtc: Date.UTC(2026, 0, 1, 11, 0), value: null },
        { timestampUtc: Date.UTC(2026, 0, 1, 12, 0), value: 95 },
      ],
      timezone: 'Asia/Dubai',
      theme: 'light',
      isLive: true,
    }) as Record<string, unknown>;

    const xAxis = option.xAxis as { name: string; data: string[] };
    const yAxis = option.yAxis as { name: string };
    expect(xAxis.name).toBe('Time');
    expect(yAxis.name).toBe('Occupancy (People)');
    expect(xAxis.data).toEqual(['14:00', '15:00', '16:00']);

    const series = option.series as Array<{
      connectNulls: boolean;
      data: Array<number | null>;
      markPoint?: { data: Array<{ name: string }> };
    }>;
    expect(series[0]?.connectNulls).toBe(false);
    expect(series[0]?.data).toEqual([120, null, 95]);
    expect(series[0]?.markPoint?.data.map((m) => m.name)).toEqual([
      'Peak',
      'Live',
    ]);
  });

  it('omits center total on donut when zero, and distinguishes Total vs Filtered', () => {
    const zeroOption = buildDemographicsDonutOption({
      slices: [{ category: 'Male', count: 0 }],
      total: 0,
      theme: 'light',
    }) as Record<string, unknown>;
    expect(zeroOption.title).toBeUndefined();

    const positiveOption = buildDemographicsDonutOption({
      slices: [
        { category: 'Male', count: 60 },
        { category: 'Female', count: 40 },
        { category: 'Unknown', count: 5 },
      ],
      total: 105,
      theme: 'dark',
    }) as Record<string, unknown>;
    expect(positiveOption.title).toMatchObject({
      text: '105',
      subtext: 'Total Visitors',
    });

    const filteredOption = buildDemographicsDonutOption({
      slices: [
        { category: 'Male', count: 60 },
        { category: 'Female', count: 40 },
      ],
      total: 100,
      theme: 'light',
      selectedCategories: { Male: true, Female: false },
    }) as Record<string, unknown>;
    expect(filteredOption.title).toMatchObject({
      text: '60',
      subtext: 'Filtered',
    });

    const decimalOption = buildDemographicsDonutOption({
      slices: [
        { category: 'Male', count: 12.6 },
        { category: 'Female', count: 7.4 },
      ],
      total: 20.0000000001,
      theme: 'light',
    }) as {
      title: { text: string };
      legend: { formatter: (name: string) => string };
      series: Array<{ data: Array<{ value: number }> }>;
    };
    expect(decimalOption.title.text).toBe('20');
    expect(decimalOption.legend.formatter('Male')).toBe('Male: 13 (63%)');
    // Underlying API values remain unmodified
    expect(decimalOption.series[0]?.data[0]?.value).toBe(12.6);
  });

  it('builds multi-series demographics trend option with axis titles and line styles', () => {
    const option = buildDemographicsTrendOption({
      points: [
        {
          timestampUtc: Date.UTC(2026, 0, 1, 8, 0),
          values: { Male: 10, Female: 15, Unknown: null },
        },
      ],
      categories: ['Male', 'Female', 'Unknown'],
      timezone: 'UTC',
      theme: 'light',
    }) as Record<string, unknown>;

    expect((option.xAxis as { name: string }).name).toBe('Time');
    expect((option.yAxis as { name: string }).name).toBe('Visitor Count');

    const series = option.series as Array<{
      name: string;
      data: unknown[];
      lineStyle: { type: string };
    }>;
    expect(series).toHaveLength(3);
    expect(series[0]?.lineStyle.type).toBe('solid');
    expect(series[1]?.lineStyle.type).toBe('dashed');
    expect(series[2]?.lineStyle.type).toBe('dotted');
    expect(series[2]?.data).toEqual([null]);
  });

  it('builds zone occupancy bar chart sorted by occupancy with alert highlighting', () => {
    const option = buildZoneOccupancyOption({
      zones: [
        { zoneId: 'z1', zoneName: 'Atrium', occupancy: 12, hasAlert: false },
        {
          zoneId: 'z2',
          zoneName: 'Luxury Wing',
          occupancy: 34,
          hasAlert: true,
        },
      ],
      theme: 'light',
    }) as Record<string, unknown>;

    expect((option.xAxis as { name: string }).name).toBe('Occupancy (People)');
    expect((option.yAxis as { data: string[] }).data).toEqual([
      'Atrium',
      'Luxury Wing',
    ]);
    const series = option.series as Array<{
      data: Array<{ value: number; itemStyle: { color: string } }>;
    }>;
    expect(series[0]?.data[1]?.itemStyle.color).toBe('#D97706');
  });

  it('builds dwell distribution bar chart with inside bucket highlight', () => {
    const option = buildDwellDistributionOption({
      buckets: [
        { label: '< 15m', count: 5 },
        { label: 'Still Inside', count: 2, isInsideBucket: true },
      ],
      theme: 'dark',
    }) as Record<string, unknown>;

    expect((option.xAxis as { name: string }).name).toBe('Dwell Duration');
    expect((option.yAxis as { name: string }).name).toBe('Visitors');
    const series = option.series as Array<{
      data: Array<{ value: number; itemStyle: { color: string } }>;
    }>;
    expect(series[0]?.data[1]?.itemStyle.color).toBe('#0D9488');
  });

  it('builds movement flow grouped bar chart with Entries and Exits series', () => {
    const option = buildMovementFlowOption({
      items: [{ zoneName: 'North Gate', entries: 8, exits: 3 }],
      theme: 'light',
    }) as Record<string, unknown>;

    expect((option.xAxis as { name: string }).name).toBe('Zone');
    expect((option.yAxis as { name: string }).name).toBe('Events');
    const series = option.series as Array<{ name: string; data: number[] }>;
    expect(series.map((s) => s.name)).toEqual(['Entries', 'Exits']);
    expect(series[0]?.data).toEqual([8]);
    expect(series[1]?.data).toEqual([3]);
  });

  it('builds 100% stacked demographics share option with normalized percentages', () => {
    const option = buildDemographicsShareOption({
      points: [
        { timestampUtc: 1000, values: { Male: 30, Female: 70 } },
        { timestampUtc: 2000, values: { Male: 0, Female: 0 } },
      ],
      categories: ['Male', 'Female'],
      theme: 'light',
    }) as Record<string, unknown>;

    expect((option.yAxis as { name: string }).name).toBe('Share (%)');
    const series = option.series as Array<{
      name: string;
      stack: string;
      data: Array<number | null>;
    }>;
    expect(series[0]?.stack).toBe('share');
    expect(series[0]?.data).toEqual([30, null]);
    expect(series[1]?.data).toEqual([70, null]);
  });

  it('builds crowd level gauge option relative to peak occupancy', () => {
    const option = buildCrowdLevelGaugeOption({
      current: 42,
      peak: 100,
      theme: 'light',
    }) as Record<string, unknown>;

    const series = option.series as Array<{
      type: string;
      max: number;
      data: Array<{ value: number; name: string }>;
    }>;
    expect(series[0]?.type).toBe('gauge');
    expect(series[0]?.max).toBe(100);
    expect(series[0]?.data[0]?.value).toBe(42);
  });

  it('builds today vs yesterday hourly comparison option', () => {
    const option = buildTodayVsYesterdayOption({
      todayPoints: [{ timestampUtc: Date.UTC(2026, 11, 16, 10, 0), value: 55 }],
      yesterdayPoints: [
        { timestampUtc: Date.UTC(2026, 11, 15, 10, 0), value: 40 },
      ],
      timezone: 'UTC',
      theme: 'light',
    }) as Record<string, unknown>;

    const series = option.series as Array<{
      name: string;
      data: Array<number | null>;
    }>;
    expect(series.map((s) => s.name)).toEqual(['Today', 'Yesterday']);
    expect(series[0]?.data).toEqual([55]);
    expect(series[1]?.data).toEqual([40]);
  });

  it('builds inside-by-zone horizontal bar option sorted by visitor count', () => {
    const option = buildInsideByZoneOption({
      items: [
        { zoneName: 'Atrium', count: 4 },
        { zoneName: 'VIP Lounge', count: 9 },
      ],
      theme: 'dark',
    }) as Record<string, unknown>;

    expect((option.yAxis as { data: string[] }).data).toEqual([
      'Atrium',
      'VIP Lounge',
    ]);
    const series = option.series as Array<{ data: number[] }>;
    expect(series[0]?.data).toEqual([4, 9]);
  });
});

describe('BaseChart & ChartContainer interactivity, lifecycle & states', () => {
  let resizeCallback: (() => void) | null = null;
  const originalResizeObserver = globalThis.ResizeObserver;

  beforeEach(() => {
    vi.clearAllMocks();
    globalThis.ResizeObserver = class MockResizeObserver {
      constructor(cb: ResizeObserverCallback) {
        resizeCallback = () => cb([], this as unknown as ResizeObserver);
      }
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    };
  });

  afterEach(() => {
    globalThis.ResizeObserver = originalResizeObserver;
    resizeCallback = null;
  });

  it('initializes once, supports resetZoom & exportPng, resizes, and cleans up listeners', () => {
    const ref = createRef<BaseChartHandle>();
    const { rerender, unmount } = render(
      <BaseChart
        ref={ref}
        option={{ series: [] }}
        theme="light"
        ariaLabel="Test chart"
      />,
    );

    expect(echarts.init).toHaveBeenCalledTimes(1);
    expect(mockSetOption).toHaveBeenCalledTimes(1);
    expect(mockOn).toHaveBeenCalledWith('datazoom', expect.any(Function));
    expect(mockOn).toHaveBeenCalledWith(
      'legendselectchanged',
      expect.any(Function),
    );

    // Imperative zoom reset & PNG export
    ref.current?.resetZoom();
    expect(mockDispatchAction).toHaveBeenCalledWith({
      type: 'dataZoom',
      start: 0,
      end: 100,
    });

    ref.current?.exportPng('test.png');
    expect(mockGetDataURL).toHaveBeenCalled();

    // Ordinary data update should NOT recreate chart instance
    rerender(
      <BaseChart
        ref={ref}
        option={{ series: [{ type: 'line', data: [1, 2] }] }}
        theme="light"
        ariaLabel="Test chart"
      />,
    );
    expect(echarts.init).toHaveBeenCalledTimes(1);
    expect(mockSetOption).toHaveBeenCalledTimes(2);

    // ResizeObserver triggers chart.resize()
    resizeCallback?.();
    expect(mockResize).toHaveBeenCalledTimes(1);

    // Theme switch re-initializes cleanly
    rerender(
      <BaseChart
        ref={ref}
        option={{ series: [{ type: 'line', data: [1, 2] }] }}
        theme="dark"
        ariaLabel="Test chart"
      />,
    );
    expect(mockOff).toHaveBeenCalled();
    expect(mockDispose).toHaveBeenCalledTimes(1);
    expect(echarts.init).toHaveBeenCalledTimes(2);

    unmount();
    expect(mockDispose).toHaveBeenCalledTimes(2);
  });

  it('renders ChartContainer toolbar actions and fullscreen dialog', () => {
    const onResetZoom = vi.fn();
    const onDownloadPng = vi.fn();

    render(
      <ChartContainer
        title="Occupancy Timeline"
        description="Hourly occupancy"
        isLive
        lastUpdated={null}
        onResetZoom={onResetZoom}
        onDownloadPng={onDownloadPng}
        renderFullscreen={() => <div>Fullscreen chart view</div>}
      >
        <div>Chart body</div>
      </ChartContainer>,
    );

    expect(screen.getByText('Live')).toBeInTheDocument();
    expect(screen.getByText('Not synced yet')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /reset zoom/i }));
    expect(onResetZoom).toHaveBeenCalledTimes(1);

    fireEvent.click(
      screen.getByRole('button', { name: /download chart as png/i }),
    );
    expect(onDownloadPng).toHaveBeenCalledTimes(1);

    fireEvent.click(
      screen.getByRole('button', { name: /expand chart to fullscreen/i }),
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Fullscreen chart view')).toBeInTheDocument();
  });

  it('renders loading, error, and empty states', () => {
    const { rerender } = render(
      <BaseChart option={{}} loading ariaLabel="Chart" />,
    );
    expect(
      screen.getByRole('status', { name: /loading chart/i }),
    ).toBeInTheDocument();

    rerender(
      <BaseChart option={{}} error="Failed to load" ariaLabel="Chart" />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Failed to load');

    rerender(
      <BaseChart
        option={{}}
        empty
        emptyMessage="Nothing to plot"
        ariaLabel="Chart"
      />,
    );
    expect(screen.getByText('Nothing to plot')).toBeInTheDocument();
  });
});
