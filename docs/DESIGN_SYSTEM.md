# CrowdSense Design System & UI Guidelines

> **Blocker Note**: The Figma `UI Prototype` hyperlink inside `crowd-management-problem-statement-1 (1).docx` could not be extracted from the rendered page images (`BLOCKER-01`). This design system implements a cohesive, enterprise SaaS visual identity for **CrowdSense — Crowd Management System** using **Tailwind CSS + shadcn/ui + Apache ECharts**.

## 1. Brand Identity

- **Product Name**: `CrowdSense` (displayed prominently in the sidebar and login brand panel)
- **Application Title**: `Crowd Management System` (displayed in the top navigation bar and browser `<title>`)
- **Tagline**: `Real-time crowd intelligence.`
- **Logo & Favicon**: Custom connected-people intelligence SVG mark (`src/components/common/CrowdSenseLogo.tsx` and `public/favicon.svg`).

---

## 2. Color Tokens (`src/styles/globals.css`)

### Light Theme

- `--primary`: `#2563EB` (`--primary-hover`: `#1D4ED8`)
- `--sidebar-bg`: `#101C30`, `--sidebar-surface`: `#1E293B`
- `--background`: `#F8FAFC`, `--card`: `#FFFFFF`
- `--foreground`: `#0F172A`, `--muted-foreground`: `#64748B`, `--subtle`: `#94A3B8`
- `--border`: `#E2E8F0`
- Semantic & KPI accents: `--success` (`#16A34A`), `--warning` (`#D97706`), `--destructive` (`#DC2626`), `--teal` (`#0D9488`), `--purple` (`#7C3AED`).

### Dark Theme

- `--background`: `#0B1120`, `--sidebar-bg`: `#0F172A`, `--card`: `#111C2E`, `--popover`: `#1E293B`
- `--foreground`: `#F1F5F9`, `--muted-foreground`: `#94A3B8`, `--border`: `#263449`, `--primary`: `#60A5FA`.

---

## 3. Typography & Spacing

- **Font**: `Inter`, `Geist`, system-ui, sans-serif (`14px` body, `tabular-nums` for KPIs, timestamps, and table numbers).
- **Scale**: Sidebar brand `20px` semibold; Top navbar `17px` semibold; Page headings `26–28px` semibold; Section headings `16–17px` semibold; KPI values `30–34px` semibold; Table cells `13–14px`.
- **Layout**: `248px` expanded / `72px` collapsed dark navy sidebar (`AppShell.tsx`), `64px` sticky top navbar, `12-column` responsive dashboard grid with `20–24px` (`gap-5 sm:gap-6`) section spacing and `20–24px` (`p-5 sm:p-6`) card padding.

---

## 4. Component & Chart Standards

- **KPI Cards (`MetricCard.tsx`)**: Equal-height cards with distinct semantic accent icon containers (`blue` for Live Occupancy, `teal` for Today's Footfall, `purple` for Average Dwell Time). Never fabricate sparklines or trend percentages.
- **Apache ECharts (`src/config/theme.ts`, `src/components/charts/chart-theme.ts`)**: Synchronized light/dark palettes (`#2563EB` Male, `#7C3AED` Female, `#0D9488` Other/Teal), dashed gridlines, HTML-escaped tooltips, `ResizeObserver`, and `dispose()` cleanup.
- **Crowd Entries Table (`CrowdEntriesTable.tsx`)**: Visitor initials avatar, `tabular-nums`, neutral `Inside`/`Exited` status badges, `—` for omitted `gender` or missing exit times, and server-side pagination footer.
- **Motion & Accessibility**: `150–200ms` CSS transitions, `@media (prefers-reduced-motion: reduce)`, WCAG 2.2 AA focus rings, semantic landmarks, and keyboard-accessible dialogs/menus.
