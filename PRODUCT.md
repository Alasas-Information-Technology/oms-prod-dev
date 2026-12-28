# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary audience: **Internal DIEZ HR and workforce operations teams** managing outsourced staff intake rounds/batches, reviewing submitted staff records and documents, resolving duplicate/match flags, and importing approved entries as employee records.

Note: The module also includes a vendor-facing submission flow (`VendorIntakeShell`), though this product record scopes decisions to the internal HR / workforce operations experience for now.

## Product Purpose

The Workforce / Employee Intake module inside **RASIKH — DIEZ OMS** (Dubai Integrated Economic Zones Authority) enables HR teams to collect outsourced staff data and required documents directly from vendors, review and validate entries against existing OMS records, and import approved staff into the employee directory in batches.

Success means HR teams can scan large intake tables, review documents, handle exceptions, and complete batch approvals/imports efficiently across standard desktop and ultrawide displays without artificial container crowding.

## Operating Context

- Used inside the authenticated internal RASIKH portal (`oms-prod-dev/app/app/workforce/intake`), framed by the persistent `InternalSidebar` and `InternalHeader` inside `#main-content`.
- Core routes:
  - `/app/workforce/intake` — dashboard KPIs, batches/rounds list, review queue, and import history
  - `/app/workforce/intake/rounds/new` — multi-step batch creation wizard
  - `/app/workforce/intake/rounds/[roundId]` — batch detail, vendor link status, and summary metrics
  - `/app/workforce/intake/submissions/[submissionId]` — individual staff record and document review
  - `/app/workforce/intake/imports/[batchId]` — import / dry-run check report
- Vendors submit staff records and identity documents (e.g., passport, Emirates ID) externally via emailed verification codes; OCR extracts fields for HR verification.
- Dates and relative deadlines are displayed in Dubai time (`formatIntakeDateDubai`, `formatRelativeDaysDubai`).

## Capabilities and Constraints

- **Binding layout constraint**: Data views must use full-width fluid layouts — do **not** restrain tables, KPI strips, or operational dashboards to narrow centered `max-w-*` containers. They must stretch cleanly for ultrawide displays as well as standard desktop and mobile viewports.
- **Confirmed capabilities**: Round/batch lifecycle (draft, open, close, delete empty, Excel export), vendor link sending, status filtering, search, bulk approve/send-back, dry-run import checks, and employee import batches (gated by `NEXT_PUBLIC_INTAKE_IMPORT_ENABLED`).
- **Undecided / not yet confirmed**:
  - Whether standardizing UI copy on `"batch"` vs `"round"` is binding across all routes and toasts.
  - Whether formal WCAG 2.1 AA compliance and bilingual English/Arabic RTL are mandatory release gates for this module (RTL-safe utilities and `<bdi>` are already used in code).
  - Full-portal scope beyond Workforce / Employee Intake is deferred for now.

## Brand Commitments

- Product name: **RASIKH — DIEZ OMS** (Dubai Integrated Economic Zones Authority).
- Existing portal copy and route label: **"Employee data collection"** under Workforce.

## Evidence on Hand

- Live implementation: `oms-prod-dev/app/app/workforce/intake/**` and `oms-prod-dev/components/intake/**`.
- Existing technical audit: `.impeccable/audit/2026-12-26T09-34-37Z__oms-prod-dev-app-app-workforce-intake.md` (11/20; primary gaps are fixed `max-w-*` container caps, ARIA tablist/filter semantics, hard-coded palette colors, duplicate fetches, and mixed terminology).
- No `DESIGN.md` exists yet in `oms-prod-dev/`.

## Product Principles

1. **Use the full canvas for operational data**: Tables, queues, and reports should stretch fluidly on wide and ultrawide displays so HR teams see more data with less truncation and scrolling.
2. **Make exceptions and status obvious**: Surface pending reviews, warnings, match flags, and import failures clearly so HR teams can prioritize high-risk entries first.
3. **Batch first, detail on demand**: Support fast bulk triage (filtering, selection, approve/send-back, import checks) without forcing unnecessary navigation into every individual submission.
4. **Preserve data integrity and auditability**: Keep dry-run checks, clear error/retry states, inline delete confirmations, and links to resulting employee records accessible.
