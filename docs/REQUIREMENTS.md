# Requirements & Traceability Matrix

## 1. Source Documents & Verification Status

| Source                                                             | Status       | Notes                                                                                                                                                           |
| ------------------------------------------------------------------ | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `crowd-management-problem-statement-1 (1).docx` (6 pages)          | **Verified** | Read all 6 rendered pages in full.                                                                                                                              |
| Swagger UI (`https://hiring-dev.internal.kloudspot.com/api-docs/`) | **Verified** | Accessible externally (`HTTP 200`); extracted full OpenAPI 3.0.0 spec (`Node Socket SSE API v1.1.0`).                                                           |
| Live API / Socket.IO probe                                         | **Verified** | DNS resolves to `146.190.9.18`; `/api/health` returned `401 Unauthorized`; `/socket.io/?EIO=4&transport=polling` returned `200` with `upgrades: ["websocket"]`. |
| Figma Prototype (`UI Prototype` hyperlink in `.docx`)              | **BLOCKER**  | `.docx` was supplied as rendered page images; the underlying Figma URL, design frames, comments, and cURL examples could not be extracted.                      |

---

## 2. Functional Requirements

### 2.1 Authentication (`Login Screen`)

- **FR-AUTH-01**: Display product branding and login card titled _"Welcome to the Crowd Management System"_ (Assessment §5.1).
- **FR-AUTH-02**: Provide Email / Login ID input and Password input with masked text and visibility toggle (§5.1.1).
- **FR-AUTH-03**: Submit credentials to `POST /api/auth/login` (`{ email, password }`) (§5.1.2, Swagger).
- **FR-AUTH-04**: On successful authentication, store session token securely in memory/session state and redirect user to Overview Dashboard (§5.1.1).
- **FR-AUTH-05**: On failed authentication (`401` or network/validation error), display inline error message without exposing sensitive credential details (§5.1.1).
- **FR-AUTH-06**: Support logout and automatic redirect to Login on `401 Unauthorized` responses across protected routes (§8.2).

### 2.2 Site Selection & Context _(Derived from Swagger `/api/sites` + Analytics `siteId`)_

- **FR-SITE-01**: Fetch available sites via `GET /api/sites` and site details via `GET /api/sites/{id}` (Swagger).
- **FR-SITE-02**: Allow selecting active `siteId` and date/time range (`fromUtc`, `toUtc` in UTC epoch milliseconds) for dashboard analytics and entry-exit records (Swagger `Analytics` tag).

### 2.3 Overview Dashboard (`Occupancy & Demographics`)

- **FR-DASH-01**: Display **Live Occupancy** summary card with real-time updates via Socket.IO `live_occupancy` event (§5.2.1, §6).
- **FR-DASH-02**: Display **Today's Footfall** summary card fetched from `POST /api/analytics/footfall` with comparison indicator (§3, §5.2.1, §5.2.3).
- **FR-DASH-03**: Display **Average Dwell Time** summary card fetched from `POST /api/analytics/dwell` (`avgDwellMinutes`, `dwellRecords`) with comparison indicator (§3, §5.2.1, §5.2.3).
- **FR-DASH-04**: Render **Occupancy Timeline Chart** (time-series) using Apache ECharts from `POST /api/analytics/occupancy` (§5.2.2, §5.2.3, Tech Stack constraint).
- **FR-DASH-05**: Render **Demographics Timeline & Breakdown** (Male vs Female over time / PIE + time-series) using Apache ECharts from `POST /api/analytics/demographics` (§5.2.2, §5.2.3, Tech Stack constraint).
- **FR-DASH-06**: Display real-time **Alerts** feed/notifications from Socket.IO `alert` events (entry/exit in zone/site with severity level) (§6).

### 2.4 Crowd Entries Page (`Visit-Level Records`)

- **FR-ENTRIES-01**: Display paginated visitor entry/exit table using TanStack Table backed by `POST /api/analytics/entry-exit` (§5.3, §5.3.1, Swagger).
- **FR-ENTRIES-02**: Display columns matching verified Swagger schema and assessment requirements: Visitor name (`personName`), Zone (`zoneName`), Severity (`severity`), Entry time (`entryLocal` / `entryUtc`), Exit time (`exitLocal` / `exitUtc`, nullable if still inside), Dwell time (`dwellMinutes`, nullable) (§5.3, Swagger).
- **FR-ENTRIES-03**: Note discrepancy: Assessment §5.3 lists `Gender` in Crowd Entries, whereas Swagger `/api/analytics/entry-exit` response schema does **not** include a `gender` field. Render only verified fields unless backend/Figma confirms `gender` (§7, Swagger).
- **FR-ENTRIES-04**: Support server-driven pagination (`pageNumber` 1-indexed, `pageSize` default `50`, `totalRecords`, `totalPages`) (§5.3, Swagger).

### 2.5 Simulation & Admin Controls _(Present in Swagger, Optional/Secondary)_

- **FR-SIM-01**: Swagger exposes `GET /api/sim/start` and `GET /api/sim/stop` (Simulation) and `POST /api/user/create` (Admin-only user creation). Include in API client layer as optional/secondary capabilities; do not clutter primary navigation unless confirmed in Figma/stakeholder review.

---

## 3. Non-Functional Requirements

| ID              | Category     | Requirement                                                                                                       | Source          |
| --------------- | ------------ | ----------------------------------------------------------------------------------------------------------------- | --------------- |
| **NFR-PERF-01** | Performance  | Overview dashboard should load within ~2–5 seconds under normal conditions.                                       | Assessment §8.1 |
| **NFR-PERF-02** | Performance  | Crowd Entries table must use server-side pagination (`pageSize` / `pageNumber`) for performance.                  | Assessment §8.1 |
| **NFR-PERF-03** | Performance  | Route-based code splitting and lazy-loaded ECharts modules to keep initial bundle lean.                           | Architecture    |
| **NFR-SEC-01**  | Security     | All protected routes require valid JWT authentication.                                                            | Assessment §8.2 |
| **NFR-SEC-02**  | Security     | Credentials and JWT tokens must never be logged (`console.log` forbidden for tokens/PII) or exposed.              | Assessment §8.2 |
| **NFR-SEC-03**  | Security     | Enforce HTTPS, strict CSP headers, and XSS-safe rendering (no `dangerouslySetInnerHTML`).                         | Architecture    |
| **NFR-UX-01**   | UX & A11y    | UI must scale gracefully across standard desktop viewports (1280px–1920px+ and tablet fallback).                  | Assessment §8.3 |
| **NFR-UX-02**   | UX & A11y    | Minimal steps to reach key insights (low cognitive load); WCAG 2.1 AA contrast, keyboard navigation, ARIA labels. | Assessment §8.3 |
| **NFR-REL-01**  | Reliability  | Real-time Socket.IO connection must handle reconnects gracefully and avoid polling fallback loops.                | Assessment §6   |
| **NFR-DEP-01**  | Independence | UI must depend solely on backend APIs and Socket.IO; no client-side simulation or camera logic.                   | Assessment §7   |

---

## 4. Out of Scope (Assessment §9)

- Pixel-perfect styling not specified in the assessment or Figma.
- Hardware/camera integration and analytics model logic.
- Database schema and backend architecture.
- Backend job scheduling and data refresh mechanisms.

---

## 5. Requirements Traceability Matrix (RTM)

| Req ID            | Description                              | API / Event                             | Frontend Module                                   | Test Strategy                       |
| ----------------- | ---------------------------------------- | --------------------------------------- | ------------------------------------------------- | ----------------------------------- |
| FR-AUTH-01..06    | Login, inline error, route guard, logout | `POST /api/auth/login`                  | `features/auth`                                   | Vitest + MSW, Playwright login E2E  |
| FR-SITE-01..02    | Site & time-range selection              | `GET /api/sites`, `GET /api/sites/{id}` | `features/sites`                                  | Vitest + MSW                        |
| FR-DASH-01        | Live Occupancy KPI                       | Socket.IO `live_occupancy`              | `features/dashboard` + `services/socket`          | Vitest mock socket, Playwright      |
| FR-DASH-02        | Today's Footfall KPI                     | `POST /api/analytics/footfall`          | `features/dashboard`                              | Vitest + MSW                        |
| FR-DASH-03        | Average Dwell Time KPI                   | `POST /api/analytics/dwell`             | `features/dashboard`                              | Vitest + MSW                        |
| FR-DASH-04        | Occupancy Timeline Chart (ECharts)       | `POST /api/analytics/occupancy`         | `features/dashboard/components/OccupancyChart`    | Vitest + ECharts wrapper test       |
| FR-DASH-05        | Demographics Charts (ECharts)            | `POST /api/analytics/demographics`      | `features/dashboard/components/DemographicsChart` | Vitest + ECharts wrapper test       |
| FR-DASH-06        | Real-time Alerts Feed                    | Socket.IO `alert`                       | `features/alerts` + `services/socket`             | Vitest mock socket                  |
| FR-ENTRIES-01..04 | Paginated Visitor Entry/Exit Table       | `POST /api/analytics/entry-exit`        | `features/entries` (TanStack Table)               | Vitest + MSW pagination, Playwright |
| NFR-SEC-01..02    | Auth guard & no token logging            | `Authorization: Bearer <JWT>`           | `services/api/axiosClient`, `features/auth`       | Unit test interceptors + lint rules |

---

## 6. Missing Information & Blockers

1. **BLOCKER-01 (Figma Prototype & cURL Comments)**: The `UI Prototype` hyperlink in `crowd-management-problem-statement-1 (1).docx` is not extractable from rendered page images. Need the raw `.docx` file or the Figma URL + cURL comments.
2. **BLOCKER-02 (Missing Swagger Response Schemas)**: Swagger omits response schemas for `POST /api/auth/login`, `POST /api/analytics/occupancy`, `POST /api/analytics/demographics`, `GET /api/health`, and `GET /api/health/secure`.
3. **BLOCKER-03 (Socket.IO Event Payloads & Auth)**: Exact JSON payloads for `alert` and `live_occupancy` events, plus whether Socket.IO handshake requires JWT (`auth: { token }`), are not documented in Swagger.
4. **BLOCKER-04 (Test Credentials & Comparison Logic)**: No demo login credentials are provided; comparison indicators ("Is today busier than yesterday?") require either a second API call for yesterday's `fromUtc`/`toUtc` or a backend field (unverified).
5. **BLOCKER-05 (Gender Field in Crowd Entries)**: Assessment §5.3 mentions `Gender` in Crowd Entries, but Swagger `/api/analytics/entry-exit` does not define a `gender` property.
