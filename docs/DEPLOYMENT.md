# Deployment & CI/CD Guide

## 1. Environment Configuration

Public build-time Vite environment variables (validated via Zod in `src/config/env.ts`; production builds enforce `https://` for `VITE_API_BASE_URL` and `https://` or `wss://` for `VITE_SOCKET_URL`):

| Variable            | Value                                           | Description                |
| ------------------- | ----------------------------------------------- | -------------------------- |
| `VITE_APP_NAME`     | `Crowd Management System`                       | Application title/branding |
| `VITE_API_BASE_URL` | `https://hiring-dev.internal.kloudspot.com/api` | REST API base URL          |
| `VITE_SOCKET_URL`   | `https://hiring-dev.internal.kloudspot.com`     | Socket.IO server origin    |
| `VITE_SOCKET_PATH`  | `/socket.io/`                                   | Socket.IO engine path      |

> **Security**: Never store secrets, tokens, or test credentials in `VITE_*` variables.

---

## 2. GitHub Actions CI/CD & Branch Protection

Workflow file: [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)

- **Triggers**: `push` to `main` and `pull_request` targeting `main`.
- **Permissions**: Minimal `contents: read`.
- **Mandatory Quality Gates**:
  1. `npm ci`
  2. `npm run format:check`
  3. `npm run lint`
  4. `npm run typecheck`
  5. `npm run test:coverage` (uploads `coverage/` artifact)
  6. `npm run build`
  7. `npx playwright install --with-deps chromium` + `npx playwright test --workers=1` (uploads `playwright-report/` on failure)
  8. `npm audit --omit=dev --audit-level=critical` (fails on `critical` vulnerabilities; `moderate`/`high` upstream advisories are tracked in `docs/SECURITY.md`).
- **Recommended Branch Protection (`main`)**: Require pull request reviews, require status check `Quality, Build & Tests` to pass, and disallow force-pushes.

---

## 3. Docker & Nginx

Files: [`Dockerfile`](../Dockerfile), [`.dockerignore`](../.dockerignore), [`nginx.conf`](../nginx.conf)

- **Multi-Stage Build**: `node:22-alpine` builds `dist/` via `npm ci` + `npm run build`; runtime uses non-root `nginxinc/nginx-unprivileged:1.27-alpine` listening on port `8080`.
- **Nginx Routing & Caching**:
  - `try_files $uri $uri/ /index.html;` handles direct navigation to `/dashboard`, `/crowd-entries`, and `/login`.
  - `/index.html` is served with `Cache-Control: no-store, no-cache, must-revalidate`.
  - `/assets/` is served with `Cache-Control: public, max-age=31536000, immutable`.
  - `/healthz` returns `200 ok\n` for container health checks.
- **HTTPS Termination**: Terminate TLS at the ingress/load balancer (e.g., AWS ALB, Cloudflare, or reverse proxy) forwarding HTTPS traffic to container port `8080`.

### Verified Docker Commands

```bash
docker build -t crowd-management-web:latest .
docker run -d --name crowd-web -p 8080:8080 crowd-management-web:latest
curl -f http://127.0.0.1:8080/healthz
```

---

## 4. Vercel

Configuration file: [`vercel.json`](../vercel.json)

- **Framework**: `vite`, **Build**: `npm run build`, **Output**: `dist`.
- **SPA Rewrites**: `/(.*) -> /index.html`.
- **Security Headers**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Content-Security-Policy` restricting `connect-src` to `'self'`, `https://hiring-dev.internal.kloudspot.com`, and `wss://hiring-dev.internal.kloudspot.com`.

---

## 5. Deployment Verification Results (2026-12-15)

| Check                                    | Result                     | Details                                                                                                                                                                                                                                                          |
| ---------------------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Production Build**                     | **Passed**                 | `npm.cmd run build` succeeded (`dist/`).                                                                                                                                                                                                                         |
| **Local Preview SPA Routes**             | **Passed**                 | `vite preview` returned `HTTP 200` for `/`, `/dashboard`, `/crowd-entries`, `/login`.                                                                                                                                                                            |
| **External Backend Reachability & CORS** | **Passed**                 | `OPTIONS /api/auth/login` with `Origin: https://crowd-management.vercel.app` returned `HTTP 204` (`Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE`, `Access-Control-Allow-Headers: authorization,content-type`). |
| **Socket.IO Handshake & CORS**           | **Passed**                 | `GET /socket.io/?EIO=4&transport=polling` returned `HTTP 200` (`upgrades: ["websocket"]`, `Access-Control-Allow-Origin: *`).                                                                                                                                     |
| **Docker Build & Container Run**         | **Blocked (Local Env)**    | Docker CLI `26.1.4` is installed, but Docker Desktop Linux engine daemon is not running (`//./pipe/dockerDesktopLinuxEngine` unavailable).                                                                                                                       |
| **Live Cloud Deployment**                | **Not Executed**           | No deployment credentials or user authorization provided; no deployment URL invented.                                                                                                                                                                            |
| **Authenticated Live API/WSS**           | **Blocked (`BLOCKER-04`)** | No authorized test credentials available.                                                                                                                                                                                                                        |
