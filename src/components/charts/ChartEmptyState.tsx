import { BarChart3 } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';

interface ChartEmptyStateProps {
  title?: string;
  message?: string;
}

export function ChartEmptyState({
  title = 'No visualization data',
  message = 'No chart data available for the selected range.',
}: ChartEmptyStateProps) {
  return (
    <EmptyState
      title={title}
      description={message}
      icon={<BarChart3 className="h-5 w-5" />}
    />
  );
}
