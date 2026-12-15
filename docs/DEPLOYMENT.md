# Deployment & CI/CD Architecture

## 1. Environment Configuration

Build-time Vite environment variables (validated via Zod in `src/lib/env.ts`):

| Variable | Default (Dev/Staging) | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `https://hiring-dev.internal.kloudspot.com/api` | REST API base URL |
| `VITE_SOCKET_URL` | `https://hiring-dev.internal.kloudspot.com` | Socket.IO server origin |

> **Security**: Never place secrets or credentials in `VITE_*` variables (they are embedded in client bundles).

---

## 2. Hosting Options

### Option A: Vercel (Recommended for SPA)
- Framework preset: **Vite** (`npm run build` → `dist/`).
- `vercel.json` must configure SPA fallback rewrites (`/(.*) → /index.html`) so React Router routes (`/dashboard`, `/entries`, `/login`) work on direct refresh.
- Configure security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Content-Security-Policy` allowing `connect-src` to `https://hiring-dev.internal.kloudspot.com` and `wss://hiring-dev.internal.kloudspot.com`).
- *(Fallback if CORS blocks Vercel origin)*: Add Vercel rewrite `/api/:path* → https://hiring-dev.internal.kloudspot.com/api/:path*` and set `VITE_API_BASE_URL=/api`.

### Option B: Docker + Nginx (Containerized Production)
- Multi-stage `Dockerfile`:
  1. **Builder**: `node:20-alpine` → `npm ci` → `npm run build`
  2. **Runtime**: `nginx:alpine` serving `/usr/share/nginx/html` with `try_files $uri $uri/ /index.html;` and gzip/brotli + static asset caching (`Cache-Control: immutable` for hashed assets).

---

## 3. GitHub Actions CI/CD Pipeline

```mermaid
flowchart LR
    PR["Pull Request / Push"] --> Lint["Typecheck + ESLint"]
    Lint --> Unit["Vitest + MSW"]
    Unit --> Build["Vite Production Build"]
    Build --> E2E["Playwright E2E (Mocked/Staging)"]
    E2E -->|"main branch"| Deploy["Deploy to Vercel / Container Registry"]
```

- **PR Gate**: `tsc --noEmit`, `eslint`, `vitest run`, `vite build`, and `playwright test` must all pass before merge.
- **Release**: Automatic deployment on `main` after all gates succeed.
