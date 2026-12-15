# AGENTS.md — Engineering Instructions

Permanent engineering rules for all AI agents and contributors working in this repository.

## 1. Required Reading Before Any Change

Before writing code, modifying architecture, or adding tests, read:

1. `docs/REQUIREMENTS.md` — Functional/non-functional requirements, traceability matrix, and blockers.
2. `docs/API_CONTRACTS.md` — Verified OpenAPI 3.0.0 endpoints, Socket.IO behavior, and known schema gaps.
3. `docs/ARCHITECTURE.md` — Feature-based structure, auth flow, TanStack Query + Socket.IO sync, and ECharts architecture.
4. `docs/DESIGN_SYSTEM.md` — UI tokens, shadcn/ui conventions, ECharts theming, and accessibility rules.
5. `docs/DECISIONS.md` — Architecture Decision Records (ADRs).
6. `docs/IMPLEMENTATION_PLAN.md` and `docs/PROGRESS.md` — Current phase and completed work.

## 2. Non-Negotiable Constraints

- **Single Source of Truth**: The provided backend (`https://hiring-dev.internal.kloudspot.com`) is the sole data and auth authority. Never create backend services, databases, or proxy servers that invent business logic.
- **No Contract Invention**: Never invent API endpoints, request fields, response shapes, JWT claim structures, or Socket.IO event payloads. If a schema is missing or unverified in `docs/API_CONTRACTS.md`, mark it as a blocker or verify against the live server/Swagger before coding against it.
- **Mandatory Stack**:
  - React + TypeScript (`strict: true`, no `any` without explicit justification) + Vite
  - Tailwind CSS + shadcn/ui
  - **Apache ECharts** for all data visualizations (Recharts, Chart.js, and other charting libraries are forbidden)
  - TanStack Query (server state), TanStack Table (paginated tables), Zustand (minimal client/auth/UI state)
  - Axios + Zod + React Hook Form + React Router + `socket.io-client`
  - Vitest + MSW (unit/integration) + Playwright (E2E)
- **Preserve Existing Functionality**: Never break existing routes, tests, or verified integrations when adding features.
- **Security**: Never log, persist insecurely, or expose JWT tokens or user credentials in console output, error reports, or URLs.

## 3. Verification & Quality Gates

- Every new feature or bug fix must include unit/integration tests (Vitest + MSW) and, for critical user flows, Playwright E2E coverage.
- Validate all external API responses and Socket.IO payloads at runtime with Zod schemas in feature `schemas/` modules once schemas are verified.
- Run typecheck, lint, and tests before marking any implementation step complete.
- Update `docs/PROGRESS.md` (and `docs/DECISIONS.md` if an architectural decision changes) after completing each task or phase.
