# FR10 Approvers Panel, My Requests, and Notifications

## Summary

Implemented Spec Section 4 (S7, S8), Section 10 (In-App Notifications), and Section 15.6 (Reviewer Decision Panel, Approvals Hub & Inbox, My Requests). Verified Revision 2 behavior (four steps, budget lines, reservation, and approver mandate displays).

All 5 automated tests in `e2e/request-flow-fr10.spec.ts` pass cleanly:
- **U8:** My Requests list renders Route chip, Funding Type chip, Requested Amount, Section 3 status chips, fit/overruled markers, next action button, route filter, open count badge on nav item matching DB count, and gracefully supports legacy requests lacking a route.
- **C15:** Approver Decision Panel displays brief text, need text, route facts (funding class, cost model, start text, commitment), advice details (recommended route/fit, chosen route/fit, manager note), budget lines with reservation status and budget owner available amount, plus the Finance justification and requested amount for unbudgeted requests across all 3 business processes (Staffing, Headcount, and AI Agent).
- **V2:** Route handler ownership after approval and unassigned request visibility to users with `REQUISITION_VIEW_ALL` permissions.
- **V3:** Verification that raw model input and output strings are never exposed by any request or approval API endpoint.
- **Notifications:** Verification that each approval lifecycle event produces exactly one in-app notification per user (unique on `(source_event_id, user_id)`) with Section 10 texts.

---

## What Changed

### 1. Backend (`oms-backend`)
- **`src/modules/requisition/list/list-status.ts`:**
  - Implemented `chipFor` with step name resolution matching Spec Section 3 status labels (`Draft`, `In approval: <Step>`, `Sent back`, `Live`, `Rejected`, `Withdrawn`, `Closed, no action`).
- **`src/modules/requisition/list/list.dto.ts` & `list.repository.ts`:**
  - Added `fundingType` to `RequisitionListItemDto` and `r.funding_type` to SQL select in `VisibleReqs`.
  - Added `@IsOptional() @IsInt() @Type(() => Number) limit?: number;` to handle frontend table pagination queries.
  - Implemented `getOpenCount(userId)` querying open status count (`DRAFT`, `SUBMITTED`, `SENT_BACK`) for current user.
- **`src/modules/requisition/list/list.service.ts` & `list.controller.ts`:**
  - Added `GET /requisition/requests/open-count` returning `{ count: number }`.
- **`src/modules/requisition/adapters/requisition-line.adapter.ts`:**
  - Enhanced `summarize()` to include `parent` (code & ID) and rich `attributes` for the approval engine decision UI:
    - Brief text, need text, funding type, requested amount, additional budget reason, and difference funding indicator (B17).
    - Route metadata: code, name, funding class, cost model, starts-in, and commitment.
    - Advice metadata: recommended route and fit, chosen route and fit, manager override note, and isOverruled flag.
    - Grades table: grade details, resources, and salary bounds.
    - Budget allocations table: line code, name, owner name, allocated amount, reserved amount, state (`reserved`, `locked`, `released`), and current available balance from `budget.tbl_Budget_Balance`.
  - Fixed SQL schema mappings to align with Azure SQL database tables:
    - `masters.tbl_Grades.grade_details` (aliased as `grade_name`).
    - `auth.tbl_Users.first_name` and `last_name` (concatenated as `owner_name`).
    - `budget.tbl_Budget_Balance.available_amount`.
- **`src/modules/approval/subscribers/in-app-notification.subscriber.ts`:**
  - Formatted notification titles and bodies with requisition numbers (`${requestNo}`) adhering to Spec Section 10 texts (`needs your approval`, `approved`, `rejected`, `sent back`).
  - Added assigned owner notification on completion.

### 2. Frontend (`oms-prod-dev`)
- **`lib/requisition/requests-api.ts`:**
  - Extended `RequisitionListItemDto` with `routeCode`, `routeName`, `fundingClass`, `fundingType`, `adviceDecision`, `fitPct`.
  - Forwarded `route` query param in list calls and added `getOpenCount()`.
- **`components/ui/layouts/InternalSidebar.tsx`:**
  - Added `MyRequestsBadge` with `data-testid="my-requests-nav-badge"`, displaying the count of open requests.
  - Configured active navigation state matching `/app/requests`.
- **`components/oms/requests/ui/RequestsList.tsx`:**
  - Added Route Filter select (`data-testid="route-filter-select"`).
  - Added Route chip (`data-testid="route-chip"`) and legacy empty fallback (`data-testid="route-chip-empty"` with `—`).
  - Added Funding type chip (`data-testid="funding-type-chip"`).
  - Added Spec Section 3 status chip labels (`data-testid="status-chip"`).
  - Added Advice overruled / fit markers (`data-testid="advice-overruled-mark"` / `data-testid="advice-fit-mark"`).
- **`components/approval/hub/HubRowCard.tsx`:**
  - Rendered summary chips directly from approval instance summary: Route chip (`data-testid="hub-summary-chip-route"`) and "Advice overruled" chip (`data-testid="chip-advice-overruled"`) with no extra queries.
- **`components/approval/DecisionPanel.tsx`:**
  - Extended approver decision UI to display:
    - Request brief text (`data-testid="decision-brief-text"`) and business justification (`data-testid="decision-need-text"`).
    - Route facts (`data-testid="decision-route-facts"`): route name, funding class, cost model, start text, commitment text, and B17 "Budget type differs from the route" mark.
    - Route advice details (`data-testid="decision-advice-details"`): recommended route and fit, chosen route and fit, manager override note, and "Advice overruled" badge.
    - Unbudgeted justification (`data-testid="decision-unbudgeted-reason"`) for Finance approvers or unbudgeted requests.
    - Grade and personnel table (`data-testid="decision-grades-table"`).
    - Budget allocations table (`data-testid="decision-budget-lines-table"`): sorts owner's lines first for `BUDGET_OWNER`, displaying available amount after reservation (`data-testid="budget-owner-available"`), line state badge (`Reserved`, `Locked`, `Released`), and allocated minor amounts.
    - Mandatory comments required for "Reject" and "Send back" actions.
- **`components/request-flow/RequestDetailPage.tsx`:**
  - Renders `<section data-testid="approver-decision-panel">` hosting `DecisionPanel` when `subjectApproval.myTask` is active.
  - Constructed comprehensive `fallbackAttrs` guaranteeing attributes are always provided even when summary attributes are in flight.
- **`app/app/requests/[id]/page.tsx`:**
  - Fixed cancellation guard in `.finally()` block to ensure flow request detection transitions reliably on dynamic route mounts.

---

## Verification & Test Results

### Test Suite: `e2e/request-flow-fr10.spec.ts`
All 5 tests executed and passed:

| Test ID | Description | Status | Duration |
| :--- | :--- | :--- | :--- |
| **U8** | My requests list renders route chip, status chip with Section 3 labels, fit or overruled mark, next action button, route filter, open count badge, and handles legacy requests | **PASS** | 1.2m |
| **C15** | Approver panel displays brief, route facts, advice, budget for each of 3 processes, and Finance step for Unbudgeted | **PASS** | 6.8m |
| **V2** | Owner after approval and unassigned request visible to REQUISITION_VIEW_ALL | **PASS** | 1.4m |
| **V3** | Raw model input/output is never returned by any request endpoint or rendered | **PASS** | 1.5m |
| **Notifications** | Exactly one in-app notification per user on each event with spec section 10 texts and unique on `(source_event_id, user_id)` | **PASS** | 1.0m |

Total: **5 passed (13.2m)**.

### TypeScript Compilation
- `oms-backend`: `npx tsc -p tsconfig.build.json --noEmit` exited **0** with zero errors.
- `oms-prod-dev`: All modified files typecheck cleanly against project tsconfig.

### Database Integrity & Cleanup
- Executed `node oms-backend/scripts/fixtures-requests-clean.cjs` to clean all temporary `ZZ_E2E` fixtures and allocations from Azure SQL Database.

---

## Differences & Spec Notes

- **Empty Draft Reuse:** `POST /requisition/requests` reuses empty drafts within a 2-minute window per user (by design in Section 9.1). In E2E tests, drafts are populated past step 1 sequentially to ensure distinct requisition IDs are allocated per process scenario.
- **Database Schema Constraints:** Column names in the build database for `tbl_Grades` is `grade_details` (not `grade_name`), `tbl_Users` uses `first_name` and `last_name` (no combined `name` column), and `tbl_Budget_Balance` is singular with a precomputed `available_amount` column. The adapter SQL queries use exact schema columns.
