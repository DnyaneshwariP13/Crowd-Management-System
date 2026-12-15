# Performance & Accessibility Audit Report

**Audit Date**: 2026-12-15  
**Test Environment**: Windows 11, Node.js `v22.14.0`, Vite `v6.4.6` (`tsc -b && vite build`).

---

## 1. Measured Production Bundle Sizes (`npm run build`)

| Chunk                               | Raw Size    | Gzip Size   | Notes                                                                |
| ----------------------------------- | ----------- | ----------- | -------------------------------------------------------------------- |
| `dist/index.html`                   | `0.56 kB`   | `0.32 kB`   | Entry HTML                                                           |
| `dist/assets/index-*.css`           | `20.22 kB`  | `4.84 kB`   | Tailwind CSS purged output                                           |
| `dist/assets/react-*.js`            | `237.42 kB` | `77.86 kB`  | React, ReactDOM, React Router                                        |
| `dist/assets/tanstack-*.js`         | `92.12 kB`  | `25.71 kB`  | TanStack Query + TanStack Table                                      |
| `dist/assets/index-*.js`            | `311.71 kB` | `96.45 kB`  | Core app, Axios, Zod, Zustand, RHF                                   |
| `dist/assets/DashboardPage-*.js`    | `21.20 kB`  | `6.84 kB`   | **Lazy-loaded** route chunk                                          |
| `dist/assets/CrowdEntriesPage-*.js` | `11.11 kB`  | `3.78 kB`   | **Lazy-loaded** route chunk                                          |
| `dist/assets/echarts-*.js`          | `555.76 kB` | `186.21 kB` | **Lazy-loaded** modular `echarts/core` (loaded only on `/dashboard`) |

---

## 2. Performance Optimizations & Resource Cleanup

- **Route-Level Code Splitting**: `DashboardPage` and `CrowdEntriesPage` are lazy-loaded via `React.lazy` + `Suspense` (`src/app/router.tsx`), keeping `/login` free of ECharts (~186 kB gzip) and TanStack Table.
- **Apache ECharts Modularity & Instance Reuse**: `src/components/charts/echarts.ts` imports only `LineChart`, `BarChart`, `PieChart`, `Grid`, `Tooltip`, `Legend`, `DataZoom`, `Title`, and `CanvasRenderer`. `BaseChart.tsx` initializes once per theme, updates via `setOption(option, { notMerge: true, lazyUpdate: true })`, resizes via `ResizeObserver`, and calls `dispose()` + `observer.disconnect()` on unmount.
- **Parallel Execution & Cancellation**: `DashboardPage` runs `footfall`, `dwell`, `occupancy`, and `demographics` queries in parallel; `CrowdEntriesPage` cancels obsolete in-flight `entry-exit` requests via `queryClient.cancelQueries` + `AbortSignal`.
- **Socket.IO Memory & Burst Protection**: Single managed Socket.IO connection per session; `alerts` capped at `50` entries; `entry-exit` invalidations throttled to at most once every `2_000 ms` during bursts; all timers/listeners cleaned up on logout.
- **No Continuous Polling**: Zero REST polling loops (`refetchInterval` is not used).

---

## 3. Accessibility Audit (WCAG 2.2 AA)

- **Semantic Landmarks & Headings**: `<header>`, `<aside>`, `<nav aria-label>`, `<main>`, `<section aria-label>`, and hierarchical `<h1>`/`<h2>`/`<h3>` headings.
- **Keyboard & Focus Management**: Visible `focus-visible:ring-2` rings; `Dialog` supports `Escape` close, initial focus on close button, and focus restoration to the triggering element on close.
- **Forms & Tables**: Explicit `<Label htmlFor>` associations, `aria-invalid`, `aria-describedby` inline validation errors, password visibility toggle with `aria-pressed` & dynamic `aria-label`, and `<th scope="col">` table headers.
- **Charts & Motion**: `BaseChart` sets `role="img"`, `aria-label`, and `sr-only` `aria-describedby` summaries; `globals.css` honors `@media (prefers-reduced-motion: reduce)`.

---

## 4. Targets & Unmeasured Live Metrics

- **Unmeasured Live Metrics**: End-to-end Lighthouse Performance (`90+`), Lighthouse Accessibility (`95+`), LCP (`<= 2.5s`), CLS (`<= 0.1`), and live 2–5s dashboard load time against `https://hiring-dev.internal.kloudspot.com` cannot be measured until deployed and tested with authorized credentials (`BLOCKER-04`).
- **CLS Prevention**: `BaseChart` enforces stable `h-72 min-h-[18rem]` dimensions and `ChartSkeleton` / `TableSkeleton` reserve layout space during async loads.
