# Testing Strategy & Verification Results

**Last Executed**: 2026-12-15  
**Environment**: Windows 11, Node.js `v22.14.0`, Vitest `v3.0.5` (`jsdom` + MSW `v2.7.0` + v8 coverage), Playwright `v1.66.0` (Chromium).

---

## 1. Test Pyramid & Suites

| Layer                               | Tooling                    | Location                       | Scope                                                                                                                                                                                 |
| ----------------------------------- | -------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Unit & Component**                | Vitest + Testing Library   | `src/**/*.test.{ts,tsx}`       | Env validation, error normalization, query keys, ECharts option builders & `BaseChart` lifecycle, shared UI components                                                                |
| **Integration (Mocked API/Socket)** | Vitest + MSW + Socket mock | `src/features/**/*.test.tsx`   | Auth flow & session expiration, parallel dashboard queries & widget error isolation, TanStack Table pagination & `AbortSignal` cancellation, Socket.IO lifecycle/deduplication/bursts |
| **End-to-End (Mocked API)**         | Playwright (Chromium)      | `e2e/crowd-management.spec.ts` | Login (valid + 401), KPIs, ECharts containers, Crowd Entries pagination, mobile drawer, offline/online banner, logout & protected route guard, widget failure isolation               |
| **Live Backend Smoke (Gated)**      | Playwright                 | `e2e/live-smoke.spec.ts`       | Requires `LIVE_SMOKE_EMAIL` and `LIVE_SMOKE_PASSWORD` env vars; skipped automatically when credentials are absent                                                                     |

---

## 2. Measured Verification Results

### Static Quality Gates

- `npm.cmd run typecheck` (`tsc -b`): **Passed** (0 errors)
- `npm.cmd run lint` (`eslint .`): **Passed** (0 errors; 1 pre-existing Fast Refresh warning in `src/hooks/useTheme.tsx`)
- `npm.cmd run format:check` (`prettier --check .`): **Passed**
- `npm.cmd run build` (`tsc -b && vite build`): **Passed**

### Unit & Integration (`npm.cmd run test:coverage`)

- **Test Files**: `11 passed (11)`
- **Tests**: `57 passed (57)`
- **Coverage Report**: Generated via `@vitest/coverage-v8` (`coverage/`). Key module statement coverage:
  - `src/components/layout/AppShell.tsx`: `99.35%`
  - `src/features/crowd-entries/components/CrowdEntriesTable.tsx`: `98.88%`
  - `src/features/auth/pages/LoginPage.tsx`: `98.37%`
  - `src/features/dashboard/components/*`: `97.5% – 97.61%`
  - `src/lib/axios.ts`: `97.87%`, `src/lib/queryKeys.ts`: `95%`, `src/lib/apiError.ts`: `91.22%`
  - `src/features/realtime/*`: `79.41% – 96.66%`

### End-to-End (`npx.cmd playwright test --workers=1`)

- **Passed**: `2 passed` (`e2e/crowd-management.spec.ts` in `4.4s`)
- **Skipped**: `1 skipped` (`e2e/live-smoke.spec.ts` — `LIVE_SMOKE_EMAIL` and `LIVE_SMOKE_PASSWORD` not configured, `BLOCKER-04`)
- **Report**: Generated in `playwright-report/`

---

## 3. Defects Found & Fixed During Phase 10

- Replaced ambiguous `page.getByText('Occupancy Timeline')` locators in `e2e/crowd-management.spec.ts` with `page.getByRole('heading', ...)` to satisfy Playwright strict mode.
- Updated `playwright.config.ts` to invoke `vite preview` directly via `node` and configure `html` reporter with `open: 'never'`.
