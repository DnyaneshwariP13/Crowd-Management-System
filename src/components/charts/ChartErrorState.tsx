import { ErrorState } from '@/components/common/ErrorState';

interface ChartErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export function ChartErrorState({ message, onRetry }: ChartErrorStateProps) {
  return (
    <ErrorState
      title="Unable to load chart"
      message={message}
      onRetry={onRetry}
    />
  );
}
