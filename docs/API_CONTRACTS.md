# API & Real-Time Contracts

> **Source of Truth**: Extracted directly from `https://hiring-dev.internal.kloudspot.com/api-docs/swagger-ui-init.js` (OpenAPI `3.0.0`, Title: `Node Socket SSE API`, Version: `1.1.0`) and verified via live HTTP probes on `2026-12-15`.

## 1. Environment & Connectivity Verification

| Check           | Target                                                                             | Result                                                                                                       |
| --------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| DNS Resolution  | `hiring-dev.internal.kloudspot.com`                                                | **Accessible externally** — resolves to `A 146.190.9.18` (AWS Route53 NS).                                   |
| Swagger UI      | `GET https://hiring-dev.internal.kloudspot.com/api-docs/`                          | **HTTP 200** — OpenAPI 3.0.0 spec embedded in `swagger-ui-init.js`.                                          |
| API Base URL    | `https://hiring-dev.internal.kloudspot.com/api`                                    | Verified prefix for all REST endpoints.                                                                      |
| Health Endpoint | `GET https://hiring-dev.internal.kloudspot.com/api/health`                         | **HTTP 401 Unauthorized** (Discrepancy: Swagger lists it as public, live server requires auth).              |
| Socket.IO Probe | `GET https://hiring-dev.internal.kloudspot.com/socket.io/?EIO=4&transport=polling` | **HTTP 200** — Engine.IO v4 active (`upgrades: ["websocket"]`, `pingInterval: 25000`, `pingTimeout: 20000`). |

---

## 2. Authentication

- **Security Scheme**: `bearerAuth` (`type: http`, `scheme: bearer`, `bearerFormat: JWT`)
- **Header**: `Authorization: Bearer <token>`
- **Global Security**: Applied globally in OpenAPI spec (`security: [{ bearerAuth: [] }]`).

### `POST /api/auth/login`

- **Summary**: Login and get JWT token
- **Request Body** (`application/json`, required):
  ```json
  {
    "email": "string",
    "password": "string"
  }
  ```
- **Responses**:
  - `200`: `{ "token": "<JWT>" }` _(Verified against live `POST /api/auth/login`)_
  - `401`: Invalid credentials

---

## 3. Sites Endpoints

### `GET /api/sites`

- **Auth**: Bearer JWT required
- **Response `200`** (`application/json`): Array of Site objects:
  ```json
  [
    {
      "siteId": "SITE-AE-DXB-001",
      "name": "Dubai Mall",
      "timezone": "Asia/Dubai",
      "country": "UAE",
      "city": "Dubai",
      "zones": [
        {
          "zoneId": "Z-AE-DXB-001-H",
          "name": "Luxury Retail Wing",
          "securityLevel": "high" // enum: "high" | "medium" | "low"
        }
      ]
    }
  ]
  ```
- **Response `401`**: Unauthorized

### `GET /api/sites/{id}`

- **Auth**: Bearer JWT required
- **Path Param**: `id` (`string`, required, e.g. `SITE-AE-DXB-001`)
- **Response `200`**: Single Site object (same schema as above)
- **Response `401`**: Unauthorized
- **Response `404`**: `{ "errorMessage": "Site not found" }`

---

## 4. Analytics Endpoints (Read-Only, UTC Epoch Milliseconds)

> **Note from Swagger**: Time is always stored in **UTC**. Clients must send `fromUtc` and `toUtc` in UTC epoch milliseconds (`number`).

### `POST /api/analytics/footfall`

- **Summary**: Count total number of entries during a period (NOT unique visitors)
- **Request Body** (`required: ["siteId", "fromUtc", "toUtc"]`):
  ```json
  { "siteId": "string", "fromUtc": 0, "toUtc": 0 }
  ```
- **Response `200`**:
  ```json
  {
    "siteId": "string",
    "fromUtc": 0,
    "toUtc": 0,
    "footfall": 0
  }
  ```

### `POST /api/analytics/dwell`

- **Summary**: Get average dwell duration (minutes) for a site within a period
- **Request Body** (`required: ["siteId", "fromUtc", "toUtc"]`):
  ```json
  { "siteId": "string", "fromUtc": 0, "toUtc": 0 }
  ```
- **Response `200`**:
  ```json
  {
    "siteId": "string",
    "fromUtc": 0,
    "toUtc": 0,
    "avgDwellMinutes": 0,
    "dwellRecords": 0
  }
  ```

### `POST /api/analytics/occupancy`

- **Summary**: Get hourly occupancy analytics for a site
- **Request Body**: `{ "siteId": "string", "fromUtc": 0, "toUtc": 0 }`
- **Response `200`** _(Verified against live server)_:
  ```json
  {
    "siteId": "string",
    "fromUtc": 0,
    "toUtc": 0,
    "timezone": "Asia/Dubai",
    "buckets": [{ "utc": 0, "local": "15/12/2026 14:00:00", "avg": 0 }]
  }
  ```

### `POST /api/analytics/demographics`

- **Summary**: Get hourly gender demographics analytics for a site
- **Request Body**: `{ "siteId": "string", "fromUtc": 0, "toUtc": 0 }`
- **Response `200`** _(Verified against live server; `male`/`female` are hourly averages and may be decimals)_:
  ```json
  {
    "siteId": "string",
    "fromUtc": 0,
    "toUtc": 0,
    "timezone": "Asia/Dubai",
    "buckets": [
      { "utc": 0, "local": "15/12/2026 14:00:00", "male": 48.4, "female": 46.4 }
    ]
  }
  ```

### `POST /api/analytics/entry-exit`

- **Summary**: Get combined entry–exit session history for a site (paginated)
- **Request Body**:
  ```json
  {
    "siteId": "string",
    "fromUtc": 0,
    "toUtc": 0,
    "pageSize": 50,
    "pageNumber": 1
  }
  ```
  - **Pagination Rules**: 1-indexed (`pageNumber` defaults to `1`), `pageSize` defaults to `50`.
- **Response `200`**:
  ```json
  {
    "siteId": "string",
    "totalRecords": 0,
    "totalPages": 0,
    "pageNumber": 1,
    "pageSize": 50,
    "records": [
      {
        "personId": "string",
        "personName": "string",
        "zoneId": "string",
        "zoneName": "string",
        "severity": "string",
        "entryUtc": 0,
        "entryLocal": "string",
        "exitUtc": 0,
        "exitLocal": "string",
        "dwellMinutes": 0
      }
    ]
  }
  ```
  - **Nullable fields**: `exitUtc`, `exitLocal`, `dwellMinutes` (`nullable: true` — indicates visitor is still inside the venue).

---

## 5. Health, Simulation & User Endpoints

| Method | Path                 | Auth                          | Purpose                                                    |
| ------ | -------------------- | ----------------------------- | ---------------------------------------------------------- |
| `GET`  | `/api/health`        | Swagger: Public / Live: `401` | Health check                                               |
| `GET`  | `/api/health/secure` | Bearer JWT                    | Secured health check (`200` / `401`)                       |
| `GET`  | `/api/sim/start`     | Bearer JWT                    | Start 1000-user occupancy simulation (`200`, `401`, `409`) |
| `GET`  | `/api/sim/stop`      | Bearer JWT                    | Stop occupancy simulation (`200`, `401`, `409`)            |
| `POST` | `/api/user/create`   | Bearer JWT (Admin role)       | Create user `{ name, email }` (`201`, `400`, `403`, `500`) |

---

## 6. Socket.IO Real-Time Contract

- **Verified Server Origin**: `https://hiring-dev.internal.kloudspot.com` (note: assessment §6 screenshot shows `http://localhost:4000` for local dev).
- **Verified Path**: `/socket.io/` (default Socket.IO v4 path, confirmed via EIO=4 probe).
- **Verified Transports**: `["websocket"]` (Engine.IO handshake confirms `upgrades: ["websocket"]`).
- **Namespace**: Default `/` _(no custom namespace documented; unverified if site-scoped rooms exist)_.
- **Authentication**: **UNVERIFIED** — Swagger does not document whether `socket.io` requires `auth: { token }` or query params on handshake.
- **Verified Event Names** (Assessment §6):
  1. `alert`: Triggered on entry/exit in a zone/site; carries action type (`entry`/`exit`), affected zone, site, and severity level. **Exact JSON field names are UNSPECIFIED.**
  2. `live_occupancy`: Provides up-to-date occupancy counts for a zone or floor. **Exact JSON field names are UNSPECIFIED.**
