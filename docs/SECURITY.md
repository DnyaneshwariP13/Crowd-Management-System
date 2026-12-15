# Security Audit & Hardening Report

**Audit Date**: 2026-12-15  
**Scope**: Full React + TypeScript SPA (`src/`), dependencies (`npm audit --omit=dev`), and deployment headers.

---

## 1. Security Controls Verified

| Area                              | Control Implemented                                                                                                                                                 | Status       |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| **Token Storage**                 | Bearer JWT stored strictly in-memory (`useAuthStore`); no `localStorage`/`sessionStorage` token persistence.                                                        | **Verified** |
| **Route Protection**              | `ProtectedRoute` + `PublicOnlyRoute` + `getSafeRedirectPath` prevent unauthenticated access, open redirects, and `/login` redirect loops.                           | **Verified** |
| **Unauthorized (`401`) Handling** | Axios response interceptor triggers `clearSession('expired')` on non-login `401`s, clearing token, `queryClient`, and Socket.IO.                                    | **Verified** |
| **Logout Cleanup**                | `clearSession('logout')` invokes `registerLogoutCleanup` (disconnects Socket.IO + resets `useSocketStore`), clears TanStack Query cache, and redirects to `/login`. | **Verified** |
| **Tenant / Site Isolation**       | Query keys include `siteId`/`fromUtc`/`toUtc`/`pageNumber`/`pageSize`; Socket.IO sync validates `tenantId` and `siteId` before mutating store or cache.             | **Verified** |
| **XSS & External Content**        | No `dangerouslySetInnerHTML`; ECharts tooltip formatters escape strings via `escapeHtml()` (`src/components/charts/chart-utils.ts`).                                | **Verified** |
| **Input & Response Validation**   | Zod validates env vars (`src/config/env.ts`), login forms, API requests/responses, and Socket.IO events.                                                            | **Verified** |
| **Logging & Secrets**             | No hardcoded credentials; dev API logger prints only `method`, `url`, and `status` (never `Authorization` headers, passwords, or visitor PII).                      | **Verified** |
| **TLS Enforcement**               | `parseEnv(..., import.meta.env.PROD)` rejects non-`https://` API URLs and non-`https://`/`wss://` Socket.IO URLs in production builds.                              | **Verified** |

---

## 2. Dependency Audit Findings (`npm audit --omit=dev`)

| Package          | Advisory                                                                       | Severity     | Status & Mitigation                                                                                                                                                                                             |
| ---------------- | ------------------------------------------------------------------------------ | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `echarts <6.1.0` | `GHSA-fgmj-fm8m-jvvx` (XSS in tooltip/rich-text when unescaped)                | **Moderate** | **Mitigated / Unresolved Upstream**: Upgrading to `echarts@6.1.0` is a breaking major upgrade. Mitigated in-app by using `CanvasRenderer` and `escapeHtml()` in all custom tooltip formatters.                  |
| `zod <4.6.6`     | `GHSA-mrhx-c7xc-m3w5` (Memory exhaustion on oversized constrained collections) | **High**     | **Mitigated / Unresolved Upstream**: `@hookform/resolvers@3` targets `zod@3`. Mitigated in-app because all Zod schemas validate small bounded payloads (login, KPIs, ≤100 table rows, single Socket.IO events). |

---

## 3. Required Deployment Security Headers

Configure the following HTTP response headers in `vercel.json` / `nginx.conf` (Phase 10):

- `Content-Security-Policy`:
  `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self' https://hiring-dev.internal.kloudspot.com wss://hiring-dev.internal.kloudspot.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self';`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin` _(also set via `<meta name="referrer">` in `index.html`)_
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

---

## 4. Unresolved Risks

- **Socket.IO Auth Contract (`BLOCKER-03`)**: Handshake `auth: { token }` is implemented per Socket.IO v4 convention, pending verification against the live authenticated server.
- **Browser Refresh Session Loss**: Without an HttpOnly cookie session or refresh endpoint in Swagger, refreshing the browser clears the in-memory JWT and requires re-login.
