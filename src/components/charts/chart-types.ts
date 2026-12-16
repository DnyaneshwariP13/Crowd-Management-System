import type { EChartsCoreOption } from '@/components/charts/echarts';

export type AppChartOption = EChartsCoreOption;

export interface TimeSeriesPoint {
  timestampUtc: number;
  value: number | null;
}

export interface DemographicSlice {
  category: string;
  count: number;
}

export interface DemographicTrendPoint {
  timestampUtc: number;
  values: Record<string, number | null>;
}

export interface ZoneOccupancyItem {
  zoneId: string;
  zoneName: string;
  occupancy: number;
  hasAlert?: boolean;
  securityLevel?: string;
}

export interface DwellBucketItem {
  label: string;
  count: number;
  isInsideBucket?: boolean;
}

export interface MovementFlowItem {
  zoneName: string;
  entries: number;
  exits: number;
}

export interface InsideZoneCountItem {
  zoneName: string;
  count: number;
}

export interface BaseChartHandle {
  resetZoom: () => void;
  exportPng: (filename?: string) => void;
}
