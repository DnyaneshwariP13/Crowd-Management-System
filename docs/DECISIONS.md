# Architecture Decision Records (ADRs)

## ADR-001: Feature-Based Frontend Architecture

- **Status**: Accepted
- **Context**: The application has distinct domains (Auth, Sites, Dashboard Analytics, Crowd Entries, Real-Time Alerts).
- **Decision**: Organize `src/` by domain feature (`src/features/*`) with shared UI (`src/components/*`) and infrastructure (`src/services/*`, `src/stores/*`).
- **Consequences**: Clear ownership, easy lazy-loading, and clean boundaries for unit/MSW testing.

## ADR-002: Apache ECharts Exclusively for Data Visualization

- **Status**: Accepted (Mandatory)
- **Context**: Assessment requires occupancy timeline and demographics charts; project stack mandates Apache ECharts.
- **Decision**: Use `echarts/core` with tree-shaken components wrapped in `EChartWrapper.tsx` (`ResizeObserver` + `dispose()`). Forbid Recharts/Chart.js.
- **Consequences**: High performance on large time-series datasets, smaller bundle via tree-shaking, consistent theming.

## ADR-003: TanStack Query + Zustand State Split

- **Status**: Accepted
- **Context**: REST analytics are server-derived (`POST /api/analytics/*`), while auth token, selected `siteId`, date range, and live Socket.IO alert buffers are client/session state.
- **Decision**: Use TanStack Query for all REST server state and Zustand for minimal client/session state.
- **Consequences**: Eliminates manual loading/error boilerplate and enables clean cache invalidation from Socket.IO events.

## ADR-004: Strict Contract-First Integration (No Invented Schemas)

- **Status**: Accepted (Mandatory)
- **Context**: Swagger omits exact response schemas for `/api/auth/login`, `/api/analytics/occupancy`, `/api/analytics/demographics`, and Socket.IO event payloads, and the Figma cURL comments are currently blocked.
- **Decision**: Define Zod schemas only for verified contracts now (`sites`, `footfall`, `dwell`, `entry-exit`). Gate implementation of unverified schemas until live payloads or Figma cURL examples are inspected.
- **Consequences**: Prevents runtime mismatches and rework against the live backend.

## ADR-005: Direct Browser-to-Backend Communication (No Custom BFF)

- **Status**: Accepted
- **Context**: `hiring-dev.internal.kloudspot.com` is externally reachable (`146.190.9.18`, HTTP 200 on Swagger, Socket.IO EIO=4 active) and assessment forbids unnecessary backend services.
- **Decision**: Deploy as a static SPA (Vercel / Docker+Nginx) calling `VITE_API_BASE_URL` and `VITE_SOCKET_URL` directly. _(Note: Revisit only if CORS headers on the backend block the deployed origin, in which case Vercel/Nginx reverse-proxy rewrites can be configured without custom backend code.)_
- **Consequences**: Zero backend maintenance; simple static deployment.

## ADR-006: Enterprise Blue/Slate Design System with Light/Dark Tokens & Zero Fake State

- **Status**: Accepted
- **Context**: Figma prototype URL is currently blocked (`BLOCKER-01`), and Phase 3 requires an enterprise SaaS design system, light/dark themes, and shell/status components without fake data or fake connected states.
- **Decision**: Define CSS variable tokens in `src/styles/globals.css` (mapped in `tailwind.config.ts`) paired with JS chart palette tokens in `src/config/theme.ts` for Apache ECharts, `prefers-reduced-motion` global rules, and honest default component states (`ConnectionStatus` defaults to `disconnected`; `LastUpdated` defaults to `Not synced yet`; `MetricCard`/`ChartContainer` render explicit awaiting-sync states).
- **Consequences**: Clean, accessible baseline ready to reconcile with Figma tokens once `BLOCKER-01` is resolved, with zero misleading UI indicators.
