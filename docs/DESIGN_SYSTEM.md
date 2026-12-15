# Design System & UI Guidelines

> **Blocker Note**: The Figma `UI Prototype` hyperlink inside `crowd-management-problem-statement-1 (1).docx` could not be extracted from the rendered page images. Exact brand colors, spacing, and typography from Figma must be reconciled once the Figma link is provided. Until then, this document defines a clean, accessible, enterprise-grade baseline using **Tailwind CSS + shadcn/ui + Apache ECharts**.

## 1. Visual Language & Theme

- **Aesthetic**: Clean operational analytics dashboard (high-clarity light mode default, with optional dark mode support via Tailwind CSS variables).
- **Typography**:
  - Primary UI font: `Inter`, system-ui, sans-serif.
  - Numeric/tabular data (KPIs, timestamps, dwell minutes): `font-variant-numeric: tabular-nums` so numbers align cleanly in tables and live counters.
- **Semantic Color Tokens** (CSS variables mapped in Tailwind):
  - `background` / `card` / `border`: Neutral slate/gray surfaces for low cognitive load.
  - `primary`: Deep operational blue/indigo for primary actions and active navigation.
  - `success` (emerald): Normal occupancy / positive trend / active entry.
  - `warning` (amber): Elevated occupancy / medium severity alert.
  - `destructive` (rose/red): High severity alert / error states / inline login failure.

---

## 2. Layout & Navigation Structure

- **Login Page (`/login`)**:
  - Centered card (`max-w-md`) with product branding and heading: *"Welcome to the Crowd Management System"*.
  - Email input, Password input with visibility toggle, inline error alert, and submit button with loading spinner.
- **Authenticated Shell (`DashboardLayout`)**:
  - **Left Sidebar**: Navigation links (`Overview Dashboard`, `Crowd Entries`), collapsible on smaller viewports.
  - **Top Bar**: Active **Site Selector** (`GET /api/sites`), **Date/Time Range** selector (UTC-converted), live **Socket.IO connection indicator**, **Alerts Bell/Drawer**, and **Logout** action.
  - **Main Content Area**: Responsive grid (`max-w-7xl` or fluid `1280px–1920px+`).

---

## 3. Component & Chart Standards

### KPI Summary Cards (`Overview Dashboard`)
- **Live Occupancy**: Real-time count + live pulse indicator (`Socket.IO`).
- **Today's Footfall**: Total entries + comparison indicator (when baseline data is available).
- **Average Dwell Time**: `avgDwellMinutes` formatted cleanly (e.g., `24.5 min`) + `dwellRecords` subtitle.

### Apache ECharts Theme
- Shared theme config in `src/components/charts/echartsTheme.ts` matching Tailwind font family, muted gridlines (`#e2e8f0`), crisp tooltips (`trigger: 'axis'`), and colorblind-safe series palette:
  - Occupancy series: Primary blue (`#2563eb`) with subtle area gradient.
  - Demographics Male / Female: Distinct high-contrast pair (e.g., `#0ea5e9` and `#8b5cf6` or `#ec4899`).
- Every chart must handle **loading**, **empty**, and **error** states gracefully.

### Crowd Entries Table (`TanStack Table`)
- Sticky header, zebra or subtle row hover, `tabular-nums` for `entryLocal`, `exitLocal`, and `dwellMinutes`.
- Status badge for visitors still inside (`exitUtc === null` → `"Inside"` badge).
- Severity badge (`high` / `medium` / `low`) with accessible text + color.
- Server-driven pagination footer (`Page X of Y`, `totalRecords`, page size selector).

---

## 4. Accessibility Checklist

- All form inputs have explicit `<label>` elements and `aria-describedby` for inline errors.
- Password visibility toggle has `aria-label="Show password"` / `"Hide password"`.
- Keyboard focus rings (`focus-visible:ring-2`) preserved on all interactive elements.
- Minimum contrast ratio `4.5:1` for body text and `3:1` for large text/UI components.
