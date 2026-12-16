import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
} from 'react';
import { echarts } from '@/components/charts/echarts';
import type {
  AppChartOption,
  BaseChartHandle,
} from '@/components/charts/chart-types';
import { ChartEmptyState } from '@/components/charts/ChartEmptyState';
import { ChartErrorState } from '@/components/charts/ChartErrorState';
import { ChartSkeleton } from '@/components/charts/ChartSkeleton';
import type { ResolvedTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/utils';

interface BaseChartProps {
  option: AppChartOption;
  theme?: ResolvedTheme;
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyMessage?: string;
  onRetry?: () => void;
  onLegendSelectChange?: (selected: Record<string, boolean>) => void;
  onDataClick?: (name: string) => void;
  ariaLabel: string;
  description?: string;
  className?: string;
}

export const BaseChart = forwardRef<BaseChartHandle, BaseChartProps>(
  function BaseChart(
    {
      option,
      theme = 'light',
      loading = false,
      error = null,
      empty = false,
      emptyMessage,
      onRetry,
      onLegendSelectChange,
      onDataClick,
      ariaLabel,
      description,
      className,
    },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const instanceRef = useRef<echarts.ECharts | null>(null);
    const zoomRangeRef = useRef<{ start?: number; end?: number } | null>(null);
    const legendSelectedRef = useRef<Record<string, boolean> | null>(null);
    const onLegendChangeRef = useRef(onLegendSelectChange);
    onLegendChangeRef.current = onLegendSelectChange;
    const onDataClickRef = useRef(onDataClick);
    onDataClickRef.current = onDataClick;

    const descId = useId();
    const showChart = !loading && !error && !empty;

    useImperativeHandle(
      ref,
      () => ({
        resetZoom: () => {
          zoomRangeRef.current = null;
          const chart = instanceRef.current;
          if (!chart) return;
          chart.dispatchAction?.({ type: 'dataZoom', start: 0, end: 100 });
        },
        exportPng: (filename = 'chart.png') => {
          const chart = instanceRef.current;
          if (!chart || typeof chart.getDataURL !== 'function') return;
          const url = chart.getDataURL({
            type: 'png',
            pixelRatio: 2,
            backgroundColor: theme === 'dark' ? '#111C2E' : '#FFFFFF',
          });
          const link = document.createElement('a');
          link.href = url;
          link.download = filename;
          link.click();
        },
      }),
      [theme],
    );

    useEffect(() => {
      if (!showChart) return;
      const el = containerRef.current;
      if (!el) return;

      const chart = echarts.init(el, undefined, { renderer: 'canvas' });
      instanceRef.current = chart;

      const handleDataZoom = (params: unknown) => {
        const event = params as {
          start?: number;
          end?: number;
          batch?: Array<{ start?: number; end?: number }>;
        };
        const first = event.batch?.[0] ?? event;
        if (typeof first.start === 'number' && typeof first.end === 'number') {
          zoomRangeRef.current = { start: first.start, end: first.end };
        }
      };

      const handleLegendSelect = (params: unknown) => {
        const event = params as { selected?: Record<string, boolean> };
        if (event.selected) {
          legendSelectedRef.current = { ...event.selected };
          onLegendChangeRef.current?.({ ...event.selected });
        }
      };

      chart.on?.('datazoom', handleDataZoom);
      const handleClick = (params: unknown) => {
        const event = params as { name?: unknown };
        if (typeof event.name === 'string' && event.name.length > 0) {
          onDataClickRef.current?.(event.name);
        }
      };

      chart.on?.('legendselectchanged', handleLegendSelect);
      chart.on?.('click', handleClick);

      const observer =
        typeof ResizeObserver !== 'undefined'
          ? new ResizeObserver(() => {
              chart.resize();
            })
          : null;
      observer?.observe(el);

      return () => {
        chart.off?.('datazoom', handleDataZoom);
        chart.off?.('legendselectchanged', handleLegendSelect);
        chart.off?.('click', handleClick);
        observer?.disconnect();
        chart.dispose();
        instanceRef.current = null;
      };
    }, [showChart, theme]);

    useEffect(() => {
      if (!showChart) return;
      const chart = instanceRef.current;
      if (!chart) return;

      // Preserve user's active zoom window and legend selections across live updates
      const nextOption: Record<string, unknown> = {
        ...(option as Record<string, unknown>),
      };

      if (zoomRangeRef.current && Array.isArray(nextOption.dataZoom)) {
        const { start, end } = zoomRangeRef.current;
        nextOption.dataZoom = nextOption.dataZoom.map((dz) => ({
          ...(dz as Record<string, unknown>),
          start,
          end,
        }));
      }

      if (
        legendSelectedRef.current &&
        nextOption.legend &&
        typeof nextOption.legend === 'object'
      ) {
        nextOption.legend = {
          ...(nextOption.legend as Record<string, unknown>),
          selected: legendSelectedRef.current,
        };
      }

      chart.setOption(nextOption as AppChartOption, {
        notMerge: true,
        lazyUpdate: true,
      });
    }, [option, showChart, theme]);

    if (loading) return <ChartSkeleton />;
    if (error) return <ChartErrorState message={error} onRetry={onRetry} />;
    if (empty) return <ChartEmptyState message={emptyMessage} />;

    return (
      <div className="w-full">
        {description && (
          <p id={descId} className="sr-only">
            {description}
          </p>
        )}
        <div
          ref={containerRef}
          role="img"
          aria-label={ariaLabel}
          aria-describedby={description ? descId : undefined}
          className={cn('h-72 min-h-[18rem] w-full sm:h-80', className)}
        />
      </div>
    );
  },
);
