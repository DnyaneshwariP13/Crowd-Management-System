import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';

export function ChartSkeleton() {
  return (
    <div className="space-y-3 py-2" role="status" aria-label="Loading chart">
      <LoadingSkeleton className="h-64 w-full" />
    </div>
  );
}
