# CrowdSense — Crowd Management System

**CrowdSense** is an enterprise real-time crowd intelligence and analytics web application built for monitoring venue occupancy, footfall trends, visitor dwell times, demographic breakdowns, and entry–exit movement activity.

---

## Key Features

- **Authentication & Session Security (`/login`)**
  - JWT Bearer authentication (`POST /api/auth/login`) with React Hook Form + Zod validation.
  - In-memory token handling via Zustand (`useAuthStore`), Axios request/response interceptors, automatic `401` session expiration handling, protected routes, and synchronous Socket.IO + TanStack Query cleanup on sign-out.
- **Overview Dashboard (`/dashboard`)**
  - **KPI Cards:** Live Occupancy (with mini-sparkline and last-updated timestamp), Today's Footfall, and Average Dwell Time (with yesterday comparison).
  - **Apache ECharts Visualizations:**
    - _Occupancy Timeline_ (hourly occupancy area/line chart with peak/live markers, DataZoom, fullscreen mode, and PNG export)
    - _How Crowded Right Now?_ (live/latest occupancy vs. today's peak gauge)
    - _Today vs. Yesterday_ (hourly occupancy comparison + footfall delta badge)
    - _Demographics Distribution_ (donut chart) & _Demographics Trend_ (multi-series hourly chart)
    - _Dwell Time Distribution_ (`< 15m`, `15–30m`, `30–60m`, `60m+`, `Still Inside`)
    - _Zone Occupancy Breakdown_ & _Entry vs. Exit Flow by Zone_ (with interactive zone cross-filtering)
  - **Operational Controls:** Site selector, date range presets (`Today (UTC)`, `Last 24 hours`, `Last 7 days`), 60s wallboard auto-refresh toggle, manual refresh, and **Visitors Still Inside** panel.
- **Crowd Entries (`/crowd-entries`)**
  - Server-side paginated visitor table (`POST /api/analytics/entry-exit`) powered by TanStack Table.
  - Columns for visitor avatar & name, gender, zone, entry time, exit time, dwell time, and Inside/Exited status.
  - Site, date range, and current-page Inside/Exited status filters synced to URL search parameters, plus formula-safe **Export CSV**.
- **Real-Time Streaming & Movement Alerts (Socket.IO)**
  - Single managed WebSocket connection (`live_occupancy` and `alert` events) with Zod payload validation, deduplication, reconnection snapshot sync, and connection status indicator (`Connecting`, `Live`, `Reconnecting`, `Disconnected`, `Offline`, `Stale`).
  - Right-side **Movement Alerts** drawer with `All` / `High` / `Entry` / `Exit` filters, clear action, and recent `entry-exit` history fallback when live alerts have not yet arrived.
- **Theming & Accessibility**
  - Light and dark mode support, collapsible sticky desktop sidebar + mobile navigation drawer, keyboard navigation, and `prefers-reduced-motion` support.

---

## Tech Stack

- **Core:** React 18, TypeScript (`strict: true`), Vite
- **Styling & UI:** Tailwind CSS, shadcn/ui primitives, Lucide React, Sonner
- **Data Visualization:** Apache ECharts (`echarts/core` modular imports)
- **State & Data:** TanStack Query, TanStack Table, Zustand, Axios, Zod, React Hook Form, React Router, `date-fns`
- **Real-Time:** `socket.io-client`
- **Testing & Quality:** Vitest, React Testing Library, MSW, Playwright, ESLint, Prettier

---

## Project Structure

```text
src/
├── app/                 # App entry, providers, router, 404 page
├── assets/              # Static assets (login hero branding visual)
├── components/
│   ├── charts/          # Modular Apache ECharts wrapper, themes, builders, states
│   ├── common/          # MetricCard, PageHeader, ProfileAvatar, StatusBadge, etc.
│   ├── layout/          # AppShell (sticky sidebar, top navbar, alerts drawer)
│   └── ui/              # shadcn/ui components (Button, Card, Dialog, Sheet, Table)
├── config/              # Zod-validated environment config & theme tokens
├── features/
│   ├── auth/            # LoginPage, ProtectedRoute, PublicOnlyRoute, authApi
│   ├── crowd-entries/   # CrowdEntriesPage, CrowdEntriesTable, entry-exit API/adapters
│   ├── dashboard/       # DashboardPage, analytics hooks/adapters, chart components
│   ├── realtime/        # SocketService, useSocketStore, cache sync, activity panels
│   └── sites/           # Sites & zones API/hooks/schemas
├── hooks/               # useTheme, useOnlineStatus, useReducedMotion
├── lib/                 # Axios client, API error normalization, QueryClient & keys
├── stores/              # useAuthStore, useDashboardStore
└── styles/              # Global CSS & semantic design tokens
```

---

## Environment Variables

Public build-time configuration is validated with Zod in `src/config/env.ts` (see `.env.example`):

| Variable            | Default / Example                               | Description                                              |
| ------------------- | ----------------------------------------------- | -------------------------------------------------------- |
| `VITE_APP_NAME`     | `CrowdSense`                                    | Product/application name                                 |
| `VITE_API_BASE_URL` | `https://hiring-dev.internal.kloudspot.com/api` | REST API base URL (`https://` required in prod)          |
| `VITE_SOCKET_URL`   | `https://hiring-dev.internal.kloudspot.com`     | Socket.IO server origin (`https://` or `wss://` in prod) |
| `VITE_SOCKET_PATH`  | `/socket.io/`                                   | Socket.IO engine path                                    |

---

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev
```

### Available Scripts

| Script                                    | Purpose                                         |
| ----------------------------------------- | ----------------------------------------------- |
| `npm run dev`                             | Start Vite dev server                           |
| `npm run build`                           | Typecheck and build production bundle (`dist/`) |
| `npm run preview`                         | Preview production build locally                |
| `npm run typecheck`                       | Run TypeScript compiler check (`tsc -b`)        |
| `npm run lint`                            | Run ESLint                                      |
| `npm run format` / `npm run format:check` | Format or check formatting with Prettier        |
| `npm run test` / `npm run test:watch`     | Run Vitest unit & integration tests (MSW)       |
| `npm run test:coverage`                   | Run Vitest with coverage report                 |
| `npm run test:e2e`                        | Run Playwright end-to-end tests                 |

---

## Deployment & Documentation

The project includes production configurations for **Vercel** (`vercel.json`), **Docker + Nginx** (`Dockerfile`, `nginx.conf`), and **GitHub Actions** (`.github/workflows/ci.yml`).

Detailed project documentation lives in `docs/`:

- [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) — Functional/non-functional requirements & traceability
- [docs/API_CONTRACTS.md](docs/API_CONTRACTS.md) — Verified REST & Socket.IO contracts
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Frontend architecture & data flow
- [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) — Design tokens, ECharts theming & accessibility
- [docs/SECURITY.md](docs/SECURITY.md) & [docs/PERFORMANCE.md](docs/PERFORMANCE.md) — Security & performance audits
- [docs/TESTING.md](docs/TESTING.md) — Automated testing strategy & results
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — CI/CD, Docker, Nginx & Vercel guide
