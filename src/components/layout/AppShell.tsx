import { useMemo, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { env } from '@/config/env';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { Sheet } from '@/components/ui/sheet';
import { ConnectionStatus } from '@/components/common/ConnectionStatus';
import { CrowdSenseLogo } from '@/components/common/CrowdSenseLogo';
import { EmptyState } from '@/components/common/EmptyState';
import { OfflineBanner } from '@/components/common/OfflineBanner';
import { ProfileAvatar } from '@/components/common/ProfileAvatar';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ThemeSwitcher } from '@/components/common/ThemeSwitcher';
import { useCrowdEntries } from '@/features/crowd-entries/hooks/useCrowdEntries';
import { useSocketStore } from '@/features/realtime/socket.store';
import { useRealtime } from '@/features/realtime/useRealtime';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useAuthStore } from '@/stores/useAuthStore';
import { useDashboardStore } from '@/stores/useDashboardStore';

const SIDEBAR_STORAGE_KEY = 'crowdsense-sidebar-collapsed';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/crowd-entries', label: 'Crowd Entries', icon: Users },
] as const;

function getInitialCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
}

export function AppShell() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [alertFilter, setAlertFilter] = useState<
    'all' | 'high' | 'entry' | 'exit'
  >('all');
  const [collapsed, setCollapsed] = useState<boolean>(getInitialCollapsed);

  const isOnline = useOnlineStatus();
  const navigate = useNavigate();
  const token = useAuthStore((state) => state.token);
  const clearSession = useAuthStore((state) => state.clearSession);
  const { status, isStale } = useRealtime();
  const alerts = useSocketStore((state) => state.alerts);
  const clearAlerts = useSocketStore((state) => state.clearAlerts);
  const selectedSiteId = useDashboardStore((state) => state.selectedSiteId);
  const dateRange = useDashboardStore((state) => state.dateRange);

  const historyEntriesQuery = useCrowdEntries(
    selectedSiteId
      ? {
          siteId: selectedSiteId,
          fromUtc: dateRange.fromUtc,
          toUtc: dateRange.toUtc,
          pageNumber: 1,
          pageSize: 25,
        }
      : null,
    alertsOpen && alerts.length === 0 && Boolean(selectedSiteId),
  );

  const historicalAlertItems = useMemo(() => {
    if (alerts.length > 0 || !historyEntriesQuery.data?.records) return [];
    const items: Array<{
      eventId: string;
      action: 'entry' | 'exit';
      zoneId?: string;
      zoneName: string;
      personName: string;
      severity: string;
      timestampUtc: number;
    }> = [];

    for (const r of historyEntriesQuery.data.records) {
      items.push({
        eventId: `hist-in-${r.personId}-${r.entryUtc}`,
        action: 'entry',
        zoneId: r.zoneId,
        zoneName: r.zoneName,
        personName: r.personName,
        severity: r.severity,
        timestampUtc: r.entryUtc,
      });
      if (!r.isInside && r.exitUtc !== null) {
        items.push({
          eventId: `hist-out-${r.personId}-${r.exitUtc}`,
          action: 'exit',
          zoneId: r.zoneId,
          zoneName: r.zoneName,
          personName: r.personName,
          severity: r.severity,
          timestampUtc: r.exitUtc,
        });
      }
    }

    return items.sort((a, b) => b.timestampUtc - a.timestampUtc);
  }, [alerts.length, historyEntriesQuery.data]);

  const isShowingHistory =
    alerts.length === 0 && historicalAlertItems.length > 0;
  const sourceAlerts = alerts.length > 0 ? alerts : historicalAlertItems;

  const filteredAlerts = sourceAlerts.filter((a) => {
    if (alertFilter === 'high') {
      const sev = a.severity?.toLowerCase();
      return sev === 'high' || sev === 'critical';
    }
    if (alertFilter === 'entry') return a.action.toLowerCase() === 'entry';
    if (alertFilter === 'exit') return a.action.toLowerCase() === 'exit';
    return true;
  });

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      }
      return next;
    });
  };

  const handleSignOut = () => {
    clearSession('logout');
    navigate('/login', { replace: true });
  };

  const renderNavLinks = (isCollapsed: boolean, onNavigate?: () => void) => (
    <div className="flex-1 space-y-2 px-3 py-4">
      {!isCollapsed && (
        <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </p>
      )}
      <nav className="space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            title={isCollapsed ? label : undefined}
            aria-label={isCollapsed ? label : undefined}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400',
                isCollapsed && 'justify-center px-2',
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-[hsl(var(--sidebar-surface))] hover:text-white',
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!isCollapsed && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Dark Navy Sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-[hsl(var(--sidebar-border))] bg-[hsl(var(--sidebar-bg))] text-slate-100 transition-[width] duration-200 md:sticky md:top-0 md:flex md:h-screen md:flex-col md:overflow-y-auto',
          collapsed ? 'w-[72px]' : 'w-[248px]',
        )}
      >
        <div
          className={cn(
            'flex h-16 items-center gap-3 border-b border-[hsl(var(--sidebar-border))] px-4',
            collapsed && 'justify-center px-2',
          )}
        >
          <CrowdSenseLogo size="md" />
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-[20px] font-semibold leading-tight tracking-tight text-white">
                {env.VITE_APP_NAME}
              </p>
              <p className="truncate text-[11px] text-slate-400">
                Real-time crowd intelligence
              </p>
            </div>
          )}
        </div>

        {renderNavLinks(collapsed)}

        <div
          className={cn(
            'space-y-3 border-t border-[hsl(var(--sidebar-border))] p-3',
            collapsed && 'flex flex-col items-center px-2',
          )}
        >
          {!collapsed && (
            <div className="flex items-center justify-between px-1">
              <ConnectionStatus
                status={status}
                isStale={isStale}
                className="border-slate-700 bg-slate-800/70"
              />
              <span className="text-[11px] text-slate-500 tabular-nums">
                v0.1.0
              </span>
            </div>
          )}
          <Button
            type="button"
            variant="ghost"
            size={collapsed ? 'icon' : 'sm'}
            title={collapsed ? 'Sign out' : undefined}
            aria-label="Sign out"
            onClick={handleSignOut}
            className={cn(
              'text-slate-300 hover:bg-[hsl(var(--sidebar-surface))] hover:text-white',
              !collapsed && 'w-full justify-start gap-2.5 px-3',
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span>Sign out</span>}
          </Button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            aria-hidden="true"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 flex w-[248px] max-w-[82vw] flex-col border-r border-[hsl(var(--sidebar-border))] bg-[hsl(var(--sidebar-bg))] text-slate-100 shadow-surface-md">
            <div className="flex h-16 items-center justify-between border-b border-[hsl(var(--sidebar-border))] px-4">
              <div className="flex items-center gap-2.5">
                <CrowdSenseLogo size="sm" />
                <span className="truncate text-lg font-semibold tracking-tight text-white">
                  {env.VITE_APP_NAME}
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close navigation menu"
                onClick={() => setMobileNavOpen(false)}
                className="text-slate-300 hover:bg-[hsl(var(--sidebar-surface))] hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
            {renderNavLinks(false, () => setMobileNavOpen(false))}
            <div className="border-t border-[hsl(var(--sidebar-border))] p-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setMobileNavOpen(false);
                  handleSignOut();
                }}
                className="w-full justify-start gap-2.5 px-3 text-slate-300 hover:bg-[hsl(var(--sidebar-surface))] hover:text-white"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Sign out</span>
              </Button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner isOffline={!isOnline} />

        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-card/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-card/85 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label="Open navigation menu"
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen(true)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="hidden text-muted-foreground hover:text-foreground md:inline-flex"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              onClick={toggleCollapsed}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>

            <span className="truncate text-base font-semibold tracking-tight text-foreground sm:text-[17px]">
              Crowd Management System
            </span>
          </div>

          <div className="flex items-center gap-2">
            <ConnectionStatus
              status={status}
              isStale={isStale}
              className="hidden sm:inline-flex"
            />

            <ThemeSwitcher />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="relative"
              aria-label={`Movement alerts (${alerts.length})`}
              onClick={() => setAlertsOpen(true)}
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {alerts.length > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-2 w-2 rounded-full bg-primary" />
              )}
            </Button>

            <DropdownMenu
              triggerLabel="User account menu"
              trigger={
                <span className="inline-flex h-9 items-center gap-2 rounded-lg border bg-background px-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent">
                  <ProfileAvatar
                    seed="operator-session"
                    variant="operator"
                    size="xs"
                  />
                  <span className="hidden sm:inline">Account</span>
                  <ChevronDown
                    className="h-3.5 w-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                </span>
              }
              header={
                <div className="flex items-center gap-2.5">
                  <ProfileAvatar
                    seed="operator-session"
                    variant="operator"
                    size="sm"
                  />
                  <div className="space-y-0.5">
                    <p className="font-medium text-foreground">Session</p>
                    <p className="text-xs text-muted-foreground">
                      {token ? 'Authenticated' : 'Not signed in'}
                    </p>
                  </div>
                </div>
              }
              items={[
                {
                  id: 'logout',
                  label: 'Sign out',
                  icon: <LogOut className="h-4 w-4" aria-hidden="true" />,
                  destructive: true,
                  onSelect: handleSignOut,
                },
              ]}
            />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[88rem] flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      {/* Real-Time Alerts Side Drawer */}
      <Sheet
        open={alertsOpen}
        onOpenChange={setAlertsOpen}
        title="Movement Alerts"
        description="Real-time entry and exit notifications received via Socket.IO."
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter movement alerts"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'high', label: 'High' },
                { id: 'entry', label: 'Entry' },
                { id: 'exit', label: 'Exit' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAlertFilter(opt.id)}
                className={cn(
                  'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
                  alertFilter === opt.id
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:bg-muted',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {alerts.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearAlerts}
              className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </Button>
          )}
        </div>

        {isShowingHistory && (
          <p className="mb-2.5 rounded-lg border border-border/70 bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
            Showing recent entry–exit history (awaiting live Socket.IO alerts).
          </p>
        )}

        {filteredAlerts.length === 0 ? (
          <EmptyState
            title={
              sourceAlerts.length === 0
                ? 'No alerts received'
                : 'No matching alerts'
            }
            description={
              sourceAlerts.length === 0
                ? 'Live entry and exit alerts will appear here when emitted by the backend.'
                : 'No alerts match the selected filter.'
            }
            icon={<Bell className="h-5 w-5" />}
          />
        ) : (
          <ul className="divide-y rounded-xl border">
            {filteredAlerts.slice(0, 25).map((alert, idx) => {
              const personLabel =
                'personName' in alert && alert.personName
                  ? ` (${alert.personName})`
                  : '';
              return (
                <li
                  key={
                    alert.eventId ??
                    `${alert.action}-${alert.timestampUtc}-${idx}`
                  }
                  className="flex items-center justify-between gap-3 px-3.5 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium capitalize text-foreground">
                      {alert.action}
                      {alert.zoneName || alert.zoneId
                        ? ` • ${alert.zoneName ?? alert.zoneId}`
                        : ''}
                      {personLabel}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {formatDistanceToNow(alert.timestampUtc, {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                  {alert.severity && (
                    <StatusBadge label={alert.severity} tone="neutral" />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Sheet>
    </div>
  );
}
