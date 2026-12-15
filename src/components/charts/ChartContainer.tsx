import { useState, type ReactNode } from 'react';
import { Download, Maximize2, RotateCcw } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ChartEmptyState } from '@/components/charts/ChartEmptyState';
import { ChartErrorState } from '@/components/charts/ChartErrorState';
import { ChartSkeleton } from '@/components/charts/ChartSkeleton';
import { LastUpdated } from '@/components/common/LastUpdated';
import { StatusBadge } from '@/components/common/StatusBadge';
import { cn } from '@/lib/utils';

interface ChartContainerProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyMessage?: string;
  onRetry?: () => void;
  onResetZoom?: () => void;
  onDownloadPng?: () => void;
  renderFullscreen?: () => ReactNode;
  isLive?: boolean;
  lastUpdated?: number | null;
  hasInteractiveData?: boolean;
  children?: ReactNode;
  className?: string;
}

export function ChartContainer({
  title,
  description,
  actions,
  loading = false,
  error = null,
  empty = false,
  emptyMessage = 'No chart data available for the selected range.',
  onRetry,
  onResetZoom,
  onDownloadPng,
  renderFullscreen,
  isLive = false,
  lastUpdated,
  hasInteractiveData = true,
  children,
  className,
}: ChartContainerProps) {
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  const showToolbar =
    !loading &&
    !error &&
    !empty &&
    hasInteractiveData &&
    Boolean(onResetZoom || onDownloadPng || renderFullscreen);

  return (
    <>
      <Card className={cn('shadow-surface-sm', className)}>
        <CardHeader className="flex flex-col gap-3 p-5 pb-3 sm:flex-row sm:items-start sm:justify-between sm:p-6 sm:pb-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base font-semibold tracking-tight sm:text-[17px]">
                {title}
              </CardTitle>
              {isLive && <StatusBadge label="Live" tone="success" />}
            </div>
            {description && (
              <CardDescription className="text-xs sm:text-[13px]">
                {description}
              </CardDescription>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {lastUpdated !== undefined && (
              <LastUpdated timestamp={lastUpdated} className="mr-1.5" />
            )}
            {actions}
            {showToolbar && (
              <div
                className="flex items-center gap-1 rounded-lg border bg-background/60 p-0.5"
                role="toolbar"
                aria-label={`${title} actions`}
              >
                {onResetZoom && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-foreground"
                    aria-label="Reset zoom"
                    title="Reset zoom"
                    onClick={onResetZoom}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                )}
                {onDownloadPng && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-foreground"
                    aria-label="Download chart as PNG"
                    title="Download PNG"
                    onClick={onDownloadPng}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                )}
                {renderFullscreen && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-foreground"
                    aria-label="Expand chart to fullscreen"
                    title="Fullscreen view"
                    onClick={() => setFullscreenOpen(true)}
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                )}
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-5 pt-2 sm:p-6 sm:pt-2">
          {loading ? (
            <ChartSkeleton />
          ) : error ? (
            <ChartErrorState message={error} onRetry={onRetry} />
          ) : empty ? (
            <ChartEmptyState message={emptyMessage} />
          ) : (
            children
          )}
        </CardContent>
      </Card>

      {renderFullscreen && (
        <Dialog
          open={fullscreenOpen}
          onOpenChange={setFullscreenOpen}
          title={title}
          description={description}
          className="max-w-5xl"
        >
          <div className="min-h-[55vh] w-full">{renderFullscreen()}</div>
        </Dialog>
      )}
    </>
  );
}
