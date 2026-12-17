# Issues Faced & Resolutions

A record of technical, integration, UI, and deployment issues encountered during the development of **CrowdSense — Crowd Management System**, along with their root causes and resolutions.

---

## 1. Deployment, CI/CD & Real-Time Connectivity

### 1.1 Socket.IO `"Connection error"` on Deployed App (CSP + Env Typo + Transport)

- **Symptom:** The deployed application displayed `Connection error` in the header status indicator (`ConnectionStatus`), and browser DevTools logged:
  `Connecting to 'https://hiring-dev.internal.kloudspot.comhttps/socket.io/?EIO=4&transport=polling' violates Content Security Policy directive: "connect-src 'self' ..."`.
- **Root Causes:**
  1. `VITE_SOCKET_URL` in Vercel Environment Variables contained a trailing `https` typo (`https://hiring-dev.internal.kloudspot.comhttps`).
  2. `socket.service.ts` forced `transports: ['websocket']`, skipping the HTTPS polling handshake (`?EIO=4&transport=polling`).
- **Resolution:**
  - Updated `src/features/realtime/socket.service.ts` to use `transports: ['polling', 'websocket']` so Socket.IO initiates via HTTPS polling and upgrades to `wss://`.
  - Widened `connect-src` in `vercel.json` and `nginx.conf` to include `https://*.kloudspot.com wss://*.kloudspot.com`.
  - Corrected `VITE_SOCKET_URL` in Vercel Project Settings to `https://hiring-dev.internal.kloudspot.com` and triggered a clean redeploy.

### 1.2 Content Security Policy Blocking Google Fonts

- **Symptom:** Browser console logged `Loading the stylesheet 'https://fonts.googleapis.com/css2?family=Inter...' violates Content Security Policy directive: "style-src 'self' 'unsafe-inline'"`.
- **Root Cause:** `index.html` loads the `Inter` font from `https://fonts.googleapis.com` (and font files from `https://fonts.gstatic.com`), which were not whitelisted in `style-src` and `font-src`.
- **Resolution:** Updated `vercel.json` and `nginx.conf` to allow `https://fonts.googleapis.com` in `style-src` and `https://fonts.gstatic.com` in `font-src`.

### 1.3 GitHub Actions CI Vitest Worker Crash (`uv__stream_destroy`) & Timeouts

- **Symptom:** CI failed during `npm run test:coverage` with `uv__stream_destroy: Assertion '!uv__io_active(...)' failed` / `Error: Worker exited unexpectedly`, and lazy-loaded page tests occasionally hit the `5000ms` default timeout under parallel CPU load.
- **Root Cause:** Known Node.js/Tinypool `forks` child-process pool issue on Linux runners when running Vitest with v8 coverage.
- **Resolution:** Configured `pool: 'threads'` and `testTimeout: 10_000` in `vitest.config.ts`, eliminating worker crashes and flaky timeouts (`npm run test:coverage` exits cleanly with code `0`).

---

## 2. Backend API Contracts & Data Behavior

### 2.1 Yesterday Comparison Showing `0` Footfall & Missing Line

- **Symptom:** The _Today vs. Yesterday_ chart displayed `0 same time yesterday` and omitted the Yesterday curve during morning hours.
- **Root Cause:** `getYesterdayUtcRange` in `src/stores/useDashboardStore.ts` queried only `00:00 UTC` to `now - 24h`, missing yesterday's afternoon/evening activity on the staging backend.
- **Resolution:** Updated `getYesterdayUtcRange` to query the full 24-hour yesterday UTC day (`00:00:00.000 UTC` to `23:59:59.999 UTC`) and clarified the comparison description in `TodayVsYesterdayChart.tsx`.

### 2.2 Floating-Point Counts in Occupancy & Demographics Charts

- **Symptom:** Charts displayed decimal people counts (e.g., `48.4 people`).
- **Root Cause:** `POST /api/analytics/occupancy` (`buckets[].avg`) and `POST /api/analytics/demographics` (`buckets[].male`, `buckets[].female`) return hourly averages as decimal numbers.
- **Resolution:** Rounded all displayed people/visitor counts (`Math.round(...)` / `formatWholeCount`) across chart series, peak markers, gauges, and tooltips in `src/components/charts/chart-utils.ts` and `CrowdLevelGaugeChart.tsx` without mutating raw API responses.

### 2.3 Empty Real-Time Zone & Alert Panels When Socket Stream Is Idle

- **Symptom:** _Zone Occupancy Breakdown_, _Entry vs. Exit Flow by Zone_, and the _Movement Alerts_ drawer showed empty states on initial load when no live Socket.IO events were being emitted by the backend.
- **Root Cause:** Socket.IO state (`useSocketStore`) starts empty in memory on every login/refresh and only populates when the backend emits `live_occupancy` or `alert` events.
- **Resolution:**
  - Seeded `ZoneOccupancyChart.tsx` and `MovementFlowChart.tsx` from `POST /api/analytics/entry-exit` records on load, layering live Socket.IO events on top as they arrive.
  - Added a clearly labeled `POST /api/analytics/entry-exit` history fallback inside the right-side **Movement Alerts** drawer (`AppShell.tsx`) when `alerts.length === 0`.
  - Added last-updated timestamps to the **Live Occupancy** KPI card in `DashboardPage.tsx`.

### 2.4 Swagger vs. Live Server Discrepancies

- **Symptom:** `GET /api/health` returned `HTTP 401 Unauthorized` despite Swagger documenting it as public, and Socket.IO event payload schemas were unspecified in OpenAPI.
- **Resolution:**
  - Documented verified behavior in `docs/API_CONTRACTS.md`.
  - Used a dedicated `/healthz` endpoint in `nginx.conf` for Docker container health checks.
  - Built defensive Zod payload parsers (`socket.schemas.ts`) supporting documented field aliases without inventing unsupported contracts.

---

## 3. UI/UX & Layout Refinements

### 3.1 Repeated Visualizations on Overview Dashboard

- **Symptom:** Multiple widgets overlapped on _Inside Visitors by Zone_ and _Demographics Over Time_.
- **Resolution:** Simplified `InsideVisitorsCard.tsx` to display the active inside-visitors list only, and removed redundant charts (_Demographics Share Over Time_ and _Zone & Floor Live Presence_ card grid) from `DashboardPage.tsx`.

### 3.2 Scrolling & Navigation Ergonomics

- **Symptom:** Long dashboard pages scrolled the sidebar footer (connection status and sign-out) out of view, and centered modal alerts obscured main content.
- **Resolution:**
  - Pinned the desktop sidebar in `AppShell.tsx` (`md:sticky md:top-0 md:h-screen md:overflow-y-auto`).
  - Replaced the centered Movement Alerts dialog with an accessible right-side `Sheet` drawer (`src/components/ui/sheet.tsx`) with `All` / `High` / `Entry` / `Exit` filters and a `Clear` action.
