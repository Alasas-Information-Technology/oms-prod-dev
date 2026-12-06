# SU3 Implementation Report: Sourcing Board Actions, Overview, and Blind CV Review

## Executive Summary
This report documents the completion of **TASK SU3** under `docs/SOURCING-PHASE-1-SPEC.md` (Sections 6.2 S2 actions, S4 Overview, S5 CVs tab; 8.1 batches, extend, close, cancel, reassign, candidates, files, overview, procurement-users; Section 9 Test IDs: F-3, F-7) and `docs/APPROVAL-CONFIG-AND-SETTINGS.md`.

All board actions on S2 (Extend, Ask for another batch, Close collection, Cancel case, Reassign), the blind CV review tab (S5) strictly enforcing Masking Rule M1, and the Sourcing Overview dashboard (S4) with vendor performance metrics and warning indicators have been implemented and verified with Playwright E2E tests F-3 and F-7.

---

## Deliverables & Features Built

### 1. Board Actions on Screen S2 (`/app/sourcing/[caseId]`)
- **Extend Deadlines Modal (`components/sourcing/ExtendDeadlinesDialog.tsx`)**:
  - Allows extending deadline for a single vendor (invoked from the table row action menu) or all open vendors at once (invoked from the board action button).
  - Validates working days input against case configuration.
  - Handles API 422 `EXTENSION_TOO_LONG` errors gracefully by extracting and presenting the latest permissible deadline in words.
  - Requires audit reason before submitting.
- **Ask for Another Batch Modal (`components/sourcing/NewBatchDialog.tsx`)**:
  - Multi-select interface filtered to vendors previously invited to the case.
  - Configurable window days and CV limits per vendor with default values sourced from case settings.
  - Optional custom message with live character counter.
- **Close Collection Confirmation Dialog (`components/sourcing/CloseCollectionDialog.tsx`)**:
  - Implements the exact confirmation sentence from spec 6.2:
    `"Close collection? Vendors can no longer upload. {cvCount} CVs stay for review."`
  - Disables background dismissals during submission and triggers full case state refresh.
- **Cancel Case Dialog (`components/sourcing/CancelCaseDialog.tsx`)**:
  - Accessible from the header action menu for users with `SOURCING_MANAGE_OWN` / `SOURCING_VIEW_ALL`.
  - Captures cancellation reason and updates case status to `CANCELLED`.
- **Reassign Case Dialog (`components/sourcing/ReassignCaseDialog.tsx`)**:
  - Debounced search lookup querying `GET /sourcing/lookup/procurement-users`.
  - Accessible by authorized users holding `SOURCING_REASSIGN`.
  - Captures reassignment reason and updates case owner with notification toast.

### 2. Blind CV Review on Screen S5 / CVs Tab (`components/sourcing/SourcingCvsTab.tsx`)
- **Permission Gating**:
  - Tab visibility strictly gated by `permissions.canViewCvs` (users with `SOURCING_CV_VIEW`).
- **Candidate Data Table**:
  - Displays Candidate Reference, Full Name, Nationality, Years of Experience, Notice Period, Earliest Start Date, Status, and CV Download Link.
  - Securely streams binary resume files via `GET /sourcing/candidates/:candidateId/file`.
  - **Retention Rule Compliance**: If a candidate CV file has been purged per data retention schedules, displays `"File deleted under the retention rule"` instead of an inactive or failing download link.
- **Masking Rule M1 Enforcement**:
  - The Vendor column is **only** rendered if the candidate record from the API includes non-null vendor metadata (returned only when the caller holds both `SOURCING_VIEW_ALL` and `SOURCING_CV_VIEW`).
  - For HR reviewer personas (e.g., `mariam.zaabi@diez.ae`), vendor identity is completely masked and absent from the DOM, ensuring unbiased blind evaluation.

### 3. Sourcing Overview on Screen S4 (`/app/sourcing/overview/page.tsx`)
- **Access Gating**:
  - Protected by `SOURCING_VIEW_ALL` permission.
- **Key Metrics KPI Bar**:
  - Displays Total Sourcing Cases, Active Collecting, Total CVs Received, and Total Batches Dispatched.
- **Cases Table**:
  - Columns: Requisition Code & Title, Route, Department, Assigned Owner, Status, Timeline & Deadlines, and Actions.
  - **Ownership Warning Chip**: Displays `"No Procurement role"` badge whenever `!ownerCanAct` (e.g., if the assigned case owner lacks the active procurement permission).
  - Quick action to reassign cases directly from the overview table.
- **Vendor Performance Breakdown Table**:
  - Analyzes vendor responsiveness across cases: Invited Count, Accepted Count, Declined Count, Ignored Count, Response Share %, Top Decline Reason, and Duplicates Flagged.

---

## Test Execution & Verification

### Playwright E2E Suite (`e2e/sourcing-su3.spec.ts`)
Run command:
```bash
npx playwright test e2e/sourcing-su3.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line
```

**Result**: 2 passed (3.5m)

#### Test F-3: Extend one vendor, then close collection (and capture S4 overview)
- Logged in as Procurement specialist (`aisha.rahman@diez.ae`).
- Opened active collecting case `REQ-DEV-X01` (`D1000000-0000-0000-0000-000000000021`).
- Navigated to row action menu for vendor *Sandstone Staffing Services LLC*, clicked **Extend deadline**.
- Filled 5 working days and audit reason `"Vendor requested additional time to source senior candidates"`. Submitted and verified toast confirmation.
- Clicked **Close collection** action on the board.
- Verified exact alert text `"Close collection? Vendors can no longer upload. 1 CVs stay for review."`.
- Confirmed closure and asserted stage badge updated to `CLOSED`.
- Navigated to `/app/sourcing/overview` (S4), asserted KPI counters, filters, cases table, and vendor performance table.
- Captured screenshot `s4-overview.png`.

#### Test F-7: HR sees the CVs tab without a vendor column (Masking Rule M1)
- Logged in as HR reviewer (`mariam.zaabi@diez.ae`) using API authentication.
- Navigated to case `D1000000-0000-0000-0000-000000000022`.
- Confirmed that the **CVs** tab is rendered.
- Clicked the **CVs** tab and verified candidate details are displayed.
- Verified that **no Vendor column header** and **no vendor identity text** exist in the table or DOM, satisfying Masking Rule M1.
- Captured screenshot `s5-cvs-tab-hr.png`.

---

## Evidence Screenshots
- `docs/evidence/sourcing/s4-overview.png`: Sourcing Overview dashboard with summary cards, case status table, warning badges, and vendor response analytics.
- `docs/evidence/sourcing/s5-cvs-tab-hr.png`: Blind CV review workspace viewed by HR persona, demonstrating candidate profiles without vendor attribution.

---

## Code Quality & Verification
- **ESLint**: 0 errors, 0 warnings across all touched frontend components and pages.
- **TypeScript**: 0 errors in `app/app/sourcing` and `components/sourcing`.
