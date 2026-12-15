# Frontend Architecture

## 1. High-Level Overview

The Crowd Management System is a Single Page Application (SPA) built with **React + TypeScript (strict mode) + Vite**, consuming the Kloudspot REST API (`https://hiring-dev.internal.kloudspot.com/api`) and Socket.IO (`https://hiring-dev.internal.kloudspot.com/socket.io/`).

```mermaid
flowchart TD
    UI["Pages & App Shell (React Router)"] --> Auth["features/auth (Login, Guard)"]
    UI --> Dash["features/dashboard (KPIs, ECharts)"]
    UI --> Entries["features/entries (TanStack Table)"]
    UI --> Alerts["features/alerts (Live Alerts)"]
    UI --> Sites["features/sites (Site & Time Context)"]

    Auth --> Query["TanStack Query (Server Cache)"]
    Dash --> Query
    Entries --> Query
    Sites --> Query

    Dash --> Socket["services/socket (Socket.IO Client)"]
    Alerts --> Socket
    Socket -->|"invalidate / patch cache"| Query

    Query --> Axios["services/api/axiosClient (JWT + Zod)"]
    Axios --> Backend["Kloudspot Backend (/api/*)"]
    Socket -->|"WebSocket (/socket.io)"| Backend

    Auth --> Store["Zustand Store (Auth + UI Context)"]
    Sites --> Store
```

---

## 2. Feature-Based Directory Structure

```text
src/
├── app/
│   ├── App.tsx                  # Root providers (QueryClient, Router, ErrorBoundary, Toaster)
│   ├── router.tsx               # Route definitions + lazy-loaded pages + AuthGuard
│   └── layouts/
│       └── DashboardLayout.tsx  # App shell (sidebar, topbar, site/date selector, alert bell)
├── components/
│   ├── ui/                      # shadcn/ui primitives (Button, Card, Input, Table, Badge, etc.)
│   ├── charts/
│   │   ├── EChartWrapper.tsx    # Reusable Apache ECharts React wrapper (ResizeObserver + dispose)
│   │   └── echartsSetup.ts      # Tree-shaken ECharts module registration (echarts/core)
│   └── feedback/                # EmptyState, ErrorFallback, LoadingSkeleton
├── features/
│   ├── auth/
│   │   ├── api/login.ts
│   │   ├── components/LoginForm.tsx
│   │   ├── hooks/useAuth.ts
│   │   └── schemas/authSchema.ts
│   ├── sites/
│   │   ├── api/sitesApi.ts
│   │   ├── components/SiteSelector.tsx
│   │   └── schemas/siteSchema.ts
│   ├── dashboard/
│   │   ├── api/analyticsApi.ts
│   │   ├── components/
│   │   │   ├── KpiCard.tsx
│   │   │   ├── OccupancyChart.tsx
│   │   │   └── DemographicsChart.tsx
│   │   ├── hooks/useDashboardData.ts
│   │   └── schemas/analyticsSchema.ts
│   ├── entries/
│   │   ├── api/entryExitApi.ts
│   │   ├── components/EntriesTable.tsx
│   │   ├── hooks/useEntriesTable.ts
│   │   └── schemas/entryExitSchema.ts
│   └── alerts/
│       ├── components/LiveAlertDrawer.tsx
│       └── hooks/useLiveAlerts.ts
├── services/
│   ├── api/
│   │   ├── axiosClient.ts       # Base URL, Bearer token injection, 401 interceptor
│   │   └── queryClient.ts       # TanStack Query defaults (staleTime, retry)
│   └── socket/
│       └── socketClient.ts      # Singleton Socket.IO client + lifecycle hooks
├── stores/
│   └── useAppStore.ts           # Zustand: auth token/session, selectedSiteId, dateRange
├── lib/
│   ├── env.ts                   # Zod-validated VITE_* env vars
│   └── time.ts                  # UTC epoch-millis helpers & timezone formatting
└── test/
    ├── setup.ts                 # Vitest + Testing Library setup
    └── mocks/                   # MSW handlers & Socket.IO test doubles
```

---

## 3. Authentication & Session Management Strategy

- **Token Storage**: Store JWT in **Zustand in-memory state** (optionally mirrored to `sessionStorage` so page reloads within the tab preserve the session without persisting across browser restarts; avoid `localStorage` if XSS risk is prioritized, or document the tradeoff explicitly). Never log tokens.
- **Request Injection**: Axios request interceptor attaches `Authorization: Bearer <token>` when present.
- **Unauthorized Handling**: Axios response interceptor catches `401 Unauthorized`, clears session state, disconnects Socket.IO, and redirects to `/login`.
- **Route Protection**: `ProtectedRoute` wrapper checks `isAuthenticated` before rendering `/dashboard` and `/entries`.

```mermaid
sequenceDiagram
    participant U as User
    participant LF as LoginForm (RHF + Zod)
    participant AX as Axios Client
    participant API as POST /api/auth/login
    participant ZS as Zustand Session
    participant SIO as Socket.IO Client

    U->>LF: Submit email & password
    LF->>AX: login(credentials)
    AX->>API: POST /api/auth/login
    alt 200 OK
        API-->>AX: JWT response
        AX-->>ZS: setSession(token)
        ZS-->>SIO: connect()
        LF-->>U: Navigate to /dashboard
    else 401 Unauthorized
        API-->>AX: 401 Error
        AX-->>LF: Display inline error
    end
```

---

## 4. TanStack Query & Real-Time Synchronization Strategy

### Query Key Taxonomy

- `['sites']` — `GET /api/sites` (`staleTime: 5 min`)
- `['analytics', 'footfall', siteId, fromUtc, toUtc]` — `POST /api/analytics/footfall`
- `['analytics', 'dwell', siteId, fromUtc, toUtc]` — `POST /api/analytics/dwell`
- `['analytics', 'occupancy', siteId, fromUtc, toUtc]` — `POST /api/analytics/occupancy`
- `['analytics', 'demographics', siteId, fromUtc, toUtc]` — `POST /api/analytics/demographics`
- `['analytics', 'entry-exit', siteId, fromUtc, toUtc, pageNumber, pageSize]` — `POST /api/analytics/entry-exit` (`placeholderData: keepPreviousData`)

### Socket.IO Synchronization

- `socketClient.ts` connects to `VITE_SOCKET_URL` (`https://hiring-dev.internal.kloudspot.com`) with `transports: ['websocket']` and `autoConnect: false` (connected only after login).
- **`live_occupancy` event**: Updates a dedicated live occupancy Zustand/Query state immediately for sub-second KPI updates, and optionally triggers debounced invalidation of `['analytics', 'occupancy', siteId]` if historical buckets need refresh.
- **`alert` event**: Appends to a bounded in-memory ring buffer (e.g., latest 50 alerts) in `useAppStore` / `features/alerts` and surfaces non-intrusive toast/badge notifications; invalidates `['analytics', 'entry-exit', siteId]` only when viewing the Entries page or on user refresh to avoid excessive API load.

```mermaid
flowchart LR
    SIO["Socket.IO (live_occupancy / alert)"] -->|"live_occupancy"| LiveState["Live Occupancy KPI State"]
    SIO -->|"alert"| AlertBuffer["Alerts Ring Buffer (max 50)"]
    SIO -->|"debounced invalidate"| TQ["TanStack Query Cache"]
    REST["REST Analytics APIs"] -->|"Zod parse"| TQ
    TQ --> Dashboard["Dashboard & Entries UI"]
```

---

## 5. Apache ECharts Integration Architecture

**Apache ECharts (`echarts`) is mandatory.** Recharts and Chart.js must not be installed.

- **Tree-Shaken Core**: Import from `echarts/core` and register only required components (`LineChart`, `BarChart`, `PieChart`, `GridComponent`, `TooltipComponent`, `LegendComponent`, `DataZoomComponent`, `CanvasRenderer`) in `src/components/charts/echartsSetup.ts`.
- **`EChartWrapper.tsx`**:
  - Initializes `echarts.init(containerRef.current, theme, { renderer: 'canvas' })`.
  - Uses `ResizeObserver` on the container to call `chart.resize()` smoothly on sidebar collapse or viewport resize.
  - Updates options via `chart.setOption(option, { notMerge: true })`.
  - Calls `chart.dispose()` on unmount to prevent memory leaks.
  - Supports loading overlay (`chart.showLoading()` / `hideLoading()`) and accessible `aria-label` / fallback summary table for screen readers.

```mermaid
flowchart TD
    Data["TanStack Query Data (Zod-validated)"] --> Adapter["Chart Option Builder (pure function)"]
    Theme["Design System Tokens (COLORS, FONT)"] --> Adapter
    Adapter --> Wrapper["EChartWrapper.tsx"]
    Wrapper --> Core["echarts/core (CanvasRenderer)"]
    Wrapper --> RO["ResizeObserver -> chart.resize()"]
    Wrapper --> Cleanup["Unmount -> chart.dispose()"]
```

---

## 6. Security, Accessibility & Performance Guardrails

- **Security**: No `console.log` of tokens/PII; strict TypeScript; Zod validation at network boundaries; CSP headers in deployment; no `dangerouslySetInnerHTML`.
- **Accessibility**: Semantic landmarks (`<header>`, `<nav>`, `<main>`), keyboard-navigable sidebar/table/pagination, WCAG AA contrast, ARIA live region for critical alerts.
- **Performance**: Route-level `React.lazy` for `/dashboard` and `/entries`; tree-shaken ECharts; server-side pagination (`pageSize = 50` default); `keepPreviousData` in TanStack Table.
