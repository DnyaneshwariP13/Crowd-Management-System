import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ConnectionStatus } from '@/components/common/ConnectionStatus';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { LastUpdated } from '@/components/common/LastUpdated';
import { MetricCard } from '@/components/common/MetricCard';
import { OfflineBanner } from '@/components/common/OfflineBanner';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TableSkeleton } from '@/components/common/TableSkeleton';
import { ThemeSwitcher } from '@/components/common/ThemeSwitcher';
import { Dialog } from '@/components/ui/dialog';
import { ThemeProvider } from '@/hooks/useTheme';

describe('Phase 3 shared components', () => {
  it('renders ConnectionStatus disconnected by default without faking connected', () => {
    render(<ConnectionStatus />);
    expect(screen.getByRole('status')).toHaveTextContent('Disconnected');
  });

  it('renders LastUpdated fallback when timestamp is null', () => {
    render(<LastUpdated timestamp={null} />);
    expect(screen.getByText('Not synced yet')).toBeInTheDocument();
  });

  it('renders OfflineBanner only when offline', () => {
    const { rerender } = render(<OfflineBanner isOffline={false} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    rerender(<OfflineBanner isOffline={true} />);
    expect(screen.getByRole('status')).toHaveTextContent(/currently offline/i);
  });

  it('renders MetricCard empty state and loading skeleton', () => {
    const { rerender } = render(
      <MetricCard title="Live Occupancy" value={null} emptyLabel="Awaiting" />,
    );
    expect(screen.getByText('Awaiting')).toBeInTheDocument();

    rerender(<MetricCard title="Live Occupancy" loading />);
    expect(screen.queryByText('Awaiting')).not.toBeInTheDocument();

    const { container } = render(
      <MetricCard
        title="Live Occupancy"
        value="42"
        sparklineValues={[10, 25, 42]}
      />,
    );
    expect(container.querySelector('polyline')).toBeInTheDocument();
  });

  it('renders EmptyState, ErrorState with retry, StatusBadge, and TableSkeleton', () => {
    const onRetry = vi.fn();
    render(
      <>
        <EmptyState title="Nothing here" description="No items" />
        <ErrorState message="Request failed" onRetry={onRetry} />
        <StatusBadge label="Active" tone="success" />
        <TableSkeleton rows={2} columns={3} />
      </>,
    );

    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Request failed');
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(
      screen.getByRole('status', { name: /loading table data/i }),
    ).toBeInTheDocument();
  });

  it('supports accessible Dialog open/close with Escape key', () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog
        open={true}
        onOpenChange={onOpenChange}
        title="Confirm action"
        description="Dialog description"
      >
        <p>Dialog body</p>
      </Dialog>,
    );

    expect(screen.getByRole('dialog')).toHaveAccessibleName('Confirm action');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('cycles theme modes via ThemeSwitcher', () => {
    window.localStorage.clear();
    render(
      <ThemeProvider>
        <ThemeSwitcher />
      </ThemeProvider>,
    );

    const button = screen.getByRole('button', { name: /switch theme/i });
    expect(button).toHaveAttribute('title', 'Light theme');
    fireEvent.click(button);
    expect(button).toHaveAttribute('title', 'Dark theme');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});
