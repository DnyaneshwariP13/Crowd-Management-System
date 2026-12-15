# Phase-Wise Implementation Plan

> **Pre-Implementation Gate**: Resolve `BLOCKER-01` (Figma prototype URL + cURL comments) and `BLOCKER-02/03/04` (live response samples for `/api/auth/login`, `/api/analytics/occupancy`, `/api/analytics/demographics`, and Socket.IO events) before implementing Phase 2+ feature integrations.

```mermaid
flowchart LR
    P0["Phase 0: Unblock Contracts & Figma"] --> P1["Phase 1: Project Scaffold & Tooling"]
    P1 --> P2["Phase 2: Auth & App Shell"]
    P2 --> P3["Phase 3: Sites & Overview Dashboard (ECharts)"]
    P3 --> P4["Phase 4: Socket.IO Real-Time Sync & Alerts"]
    P4 --> P5["Phase 5: Crowd Entries (TanStack Table)"]
    P5 --> P6["Phase 6: Testing, A11y & Deployment"]
```

## Phase 0 — Contract & Design Unblocking

- Obtain Figma `UI Prototype` URL, inspect design tokens/screens, and review cURL comments.
- Obtain valid test credentials and verify exact JSON responses for `/api/auth/login`, `/api/analytics/occupancy`, `/api/analytics/demographics`, and Socket.IO `alert` / `live_occupancy` payloads.
- Update `docs/API_CONTRACTS.md` and `docs/DESIGN_SYSTEM.md` with verified schemas and tokens.

## Phase 1 — Project Scaffold & Core Infrastructure

- Initialize Vite + React + TypeScript (`strict: true`), Tailwind CSS, and shadcn/ui.
- Configure ESLint, Prettier, Vitest, MSW, and Playwright.
- Set up `src/lib/env.ts` (Zod-validated `VITE_API_BASE_URL`, `VITE_SOCKET_URL`), `axiosClient.ts`, `queryClient.ts`, and `useAppStore.ts`.
- Create `EChartWrapper.tsx` and `echartsSetup.ts` (tree-shaken Apache ECharts).

## Phase 2 — Authentication & Application Shell

- Implement `features/auth` (`LoginForm` with React Hook Form + Zod, password visibility toggle, inline error handling).
- Implement `ProtectedRoute` and `DashboardLayout` (sidebar navigation, top bar, logout).
- Add Vitest + MSW tests for login success, 401 inline error, and protected route redirect.

## Phase 3 — Sites & Overview Dashboard

- Implement `features/sites` (`GET /api/sites`, site selector, UTC date/time range picker).
- Implement KPI cards (`Today's Footfall`, `Average Dwell Time`) with Zod-validated API responses.
- Implement `OccupancyChart` and `DemographicsChart` using `EChartWrapper` (Apache ECharts).
- Add Vitest + MSW tests for analytics queries and chart rendering states (loading/empty/error).

## Phase 4 — Real-Time Socket.IO & Alerts

- Implement `services/socket/socketClient.ts` (`transports: ['websocket']`, lifecycle bound to auth session).
- Bind `live_occupancy` to Live Occupancy KPI card and `alert` to bounded Alerts drawer/toasts.
- Add unit tests with mocked Socket.IO client.

## Phase 5 — Crowd Entries (Paginated Table)

- Implement `features/entries` using TanStack Table + `POST /api/analytics/entry-exit`.
- Support 1-indexed server pagination (`pageNumber`, `pageSize`), `"Inside"` status for `exitUtc === null`, and severity badges.
- Add Vitest + MSW pagination tests.

## Phase 6 — End-to-End Verification & Deployment

- Write Playwright E2E suite (Login → Dashboard → Real-time/Filter → Crowd Entries pagination).
- Run Lighthouse / axe accessibility & performance checks (verify ~2–5s dashboard load target).
- Finalize `Dockerfile`, `nginx.conf`, `vercel.json`, and GitHub Actions CI/CD pipeline.
