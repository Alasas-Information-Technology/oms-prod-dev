# BG0 Audit Report: Spec Section 15 (Revision 2) Readiness & DB Baseline

**Date:** 16 November 2026  
**Auditor:** Antigravity  
**Database:** `DIEZ-BUILD-DB`  
**Spec Reference:** `oms-prod-dev/docs/REQUISITION-FLOW-V2-SPEC.md` (Revision 2, 16 Nov 2026)  
**Readiness Check:** `npm run check:readiness` -> **51 of 51 PASS**

---

## Executive Summary

A comprehensive read-only audit of `DIEZ-BUILD-DB`, the backend NestJS codebase (`oms-backend`), and the front-end Next.js application (`oms-prod-dev`) was conducted against Section 15 ("Revision 2: four-step wizard, Budget step with reservation, floating suggestions, three screens redesigned"). Zero application code or database records were modified.

The audit identified critical gaps between Section 15 assumptions and current database/code realities:
1. **Budget balances are empty:** `budget.tbl_Budget_Balance` contains **0 rows**. Furthermore, `budget.tbl_Budget_Transactions` has **0 rows and 0 writers** across the entire codebase.
2. **Missing budget periods:** Open fiscal year `FY2026` only contains periods for Jan-2026, Feb-2026 (marked deleted), and Mar-2026. **No period covers November 2026**. Attempting reservation today would immediately trigger `422 BUDGET_PERIOD_MISSING`.
3. **Approval Engine Resolver Limitation:** The `CONTEXT_USER` resolver expects a single string `userId` and fails (`UNRESOLVED`) if passed an array of user IDs (required when multiple budget lines have distinct owners).
4. **Missing Finance Function Head:** In the fixture organization hierarchy (`A1000000-0000-0000-0000-000000000001`), no unit has `function_code = 'FIN'`. In DAFZA (`11111111-DAFA-4111-A111-000000000001`), the unit `DAFZA_FIN` exists but has **0 manager records** in `masters.tbl_Org_Unit_Manager`.
5. **Front-End Divergence:** The front-end currently implements the 8-step wizard of Revision 1 (`WizardRail.tsx`, `StepCards.tsx`) rather than the 4-step wizard of Revision 2. `RequestDetailPage.tsx` (1,125 lines) and `e2e/request-flow-page.spec.ts` from FR9 remain untracked and uncommitted.

---

## Detailed Audit Findings (Points 1 to 10)

### Point 1: SQL Files 04 and 05 Verification

- **Script 04 Columns & Index:**
  Audited in database schema `requisition` and `budget`:
  - `requisition.tbl_Requisition_Line_Grades.resources` (INT, length 4) -> **EXISTS**
  - `requisition.tbl_Requisitions.funding_type` (VARCHAR(12), length 12) -> **EXISTS**
  - `requisition.tbl_Requisitions.additional_budget_reason` (NVARCHAR(1000), length 2000) -> **EXISTS**
  - `requisition.tbl_Requisition_Budget_Allocations.reserved_amount` (DECIMAL(18,2), precision 18, scale 2) -> **EXISTS**
  - `requisition.tbl_Requisition_Budget_Allocations.reserved_period_id` (UNIQUEIDENTIFIER, length 16) -> **EXISTS**
  - `requisition.tbl_Requisition_Budget_Allocations.reserved_at` (DATETIME2(3), precision 23, scale 3) -> **EXISTS**
  - `requisition.tbl_Requisition_Budget_Allocations.released_at` (DATETIME2(3), precision 23, scale 3) -> **EXISTS**
  - Filtered Index: `budget.tbl_Budget_Transactions.IX_Budget_Transactions_Requisition` (filter: `([requisition_id] IS NOT NULL)`) -> **EXISTS**
- **Schema `dbo` User Tables:**
  Query: `SELECT COUNT(*) FROM sys.tables t JOIN sys.schemas s ON t.schema_id = s.schema_id WHERE s.name = 'dbo';`
  Result: **0** user tables in `dbo`.
- **`auth.tbl_Users` Legacy Columns (Script 05 Status):**
  - `employee_id` (VARCHAR(100)) -> **STILL PRESENT**
  - `password_hash` (NVARCHAR(1000)) -> **STILL PRESENT**
  - Script `requisition-flow-05-cleanup.sql` has not been applied to `DIEZ-BUILD-DB`.
- **Foreign Key `FK_tBL_org_unit`:**
  - Foreign key from `budget.tbl_Budget_Lines(org_unit_id)` to `masters.tbl_Org_Unit(org_unit_id)`:
    - `is_disabled`: `false`
    - `is_not_trusted`: `false` (trusted and active).
  - Count of budget lines referencing a non-existent org unit: **0**.
- **Codebase References to `dbo.` and Legacy Auth Columns:**
  - Grep in `oms-backend/src/` and `oms-prod-dev/`: **0** occurrences of `dbo.`.
  - Authentication queries use `auth.tbl_Users.linked_employee_id` (not `employee_id`), and credentials reside in `auth.tbl_Local_Credentials.password_hash`.

---

### Point 2: Live Endpoints & Queries

1. **Grades Catalog:**
   - **Endpoint:** `GET /requisition/catalog/grades`
   - **Controller:** `RequisitionCatalogController.getGrades` in `oms-backend/src/modules/requisition/catalog/catalog.controller.ts:49-55`
   - **Repository:** `RequisitionCatalogRepository.getGrades` in `oms-backend/src/modules/requisition/catalog/catalog.repository.ts:125-171`
   - **Return Shape:** `GradeCatalogItemDto[]` containing `salaryGradeId`, `gradeId`, `gradeCode`, `gradeName`, `minSalary`, `maxSalary` (values converted to fils on the wire), `bandSet` boolean.
2. **Budget Lines:**
   - **Endpoint:** `GET /budget-lines`
   - **Controller:** `BudgetLinesController.findAll` (`@Public()`) in `oms-backend/src/modules/budget-lines/budget-lines.controller.ts:43-52`
   - **Repository:** `BudgetLinesRepository.findAll` in `oms-backend/src/modules/budget-lines/budget-lines.repository.ts:130-170`
   - **Return Shape:** `IBudgetLine[]` with line code, department, org unit, owner user ID.
3. **Budget Balances:**
   - **Live Query/Endpoint:** **NONE.** No endpoint or query in the application reads `budget.tbl_Budget_Balance` for available balances. The table is only checked in `BudgetLinesRepository.hasReferences()`.
4. **Fiscal Years & Periods:**
   - **Endpoints:** `GET /fiscal-years` (`FiscalYearsController.findAll`) and `GET /budget-periods` (`BudgetPeriodsController.findAll`).
   - **Repositories:** `FiscalYearsRepository.findAll` and `BudgetPeriodsRepository.findAll`.
5. **Requisition Flow Repository Architecture (House Rule 2):**
   - Line 646 in `oms-backend/src/modules/requisition/request-flow/request-flow.repository.ts` queries `budget.tbl_Budget_Lines` for hierarchy resolution.
   - In adherence to Rule 2 and NESTJS-STRUCTURE-SIMPLIFICATION.md, BG1 must execute raw parameterized SQL in `request-flow.repository.ts` rather than invoking foreign module repositories directly.

---

### Point 3: Budget Data in DIEZ-BUILD-DB

- **`budget.tbl_Budget_Balance` Schema & Row Count:**
  - Primary Key: Composite PK `(budget_line_id, period_id)`.
  - Stored per-period (monthly), **NOT** per-year.
  - Columns: `budget_line_id`, `period_id`, `allocated_amount`, `committed_amount`, `utilized_amount`, `available_amount`.
  - Row count in DB: **0 rows**. The table is completely empty.
- **Active Budget Lines in Open Fiscal Year (`FY2026`):**
  - Total active lines: **12**.
  - Lines with `owner_user_id`: 11 lines.
  - Lines without owner: 1 line (`BL-2026-IT-001`).
  - Lines with balance records: **0 lines**.
- **Fiscal Periods for `FY2026`:**
  - Only 3 periods exist in `masters.tbl_Budget_Period`:
    1. Period `101`: `Jan-2026` (2026-01-01 to 2026-01-31, status: OPEN)
    2. Period `102`: `Feb-2026-v2` (2026-02-01 to 2026-02-28, status: OPEN, is_delete: 1)
    3. Period `203`: `March-2026` (2026-03-01 to 2026-03-31, status: OPEN)
  - **NO period exists for November 2026 (today: 2026-11-16).**
- **Seed Lines (`ZZ_E2E` & DAFZA):**
  - `ZZ_E2E_RF_SEC_OPEX` (owner: `B1000000-0000-0000-0000-000000000015`): 0 balance rows, available = 0
  - `ZZ_E2E_RF_SEC_CAPEX` (owner: `B1000000-0000-0000-0000-000000000015`): 0 balance rows, available = 0
  - `ZZ_E2E_RF_C4_OPEX` (owner: `B1000000-0000-0000-0000-000000000015`): 0 balance rows, available = 0
  - `ZZ_E2E_RF_MANY_OPEX_A` (owner: `B1000000-0000-0000-0000-000000000015`): 0 balance rows, available = 0
  - `ZZ_E2E_RF_MANY_OPEX_B` (owner: `B1000000-0000-0000-0000-000000000016`): 0 balance rows, available = 0
  - All fixture lines have 0 balance rows and 0 available funds.
- **`budget.tbl_Budget_Transactions`:**
  - Row count in DB: **0 rows**.
  - Backend writers: **0 writers** in `oms-backend/src/`. No reservation or release logic exists.
  - Columns `bucket`, `txn_type`, `source_doc_type` have no database check constraints.

---

### Point 4: Grade Data

- **Fixture Role Benchmark Query:**
  - Designation: `ZZ_E2E Business Developer` (`15055B32-A37F-4A2B-9E76-D96F0BBE1FEB`)
  - Category: `ZZ_E2E Professional` (`71A9421F-A2A3-4414-A695-FE44DBFC9D93`)
  - Deployment: `ZZ_E2E On-site` (`EB98B163-B6BC-4895-A2BA-77F901C81217`)
  - Active Grades returned from `grade.tbl_Grade_Benifit` joined to `masters.tbl_Grades`:
    1. `ZZ_E2E_RG1`: min 10000.00, max 12000.00 (`salary_grade_id`: `11C931B1-D9DF-46F6-8C28-9740D73B99AD`)
    2. `ZZ_E2E_RG2`: min 11000.00, max 15000.00 (`salary_grade_id`: `2B430130-A6F6-4EA8-8985-F55367E72DB8`)
    3. `ZZ_E2E_RG5`: min NULL, max NULL (`salary_grade_id`: `06CE0EA2-8FEE-4A24-B7A8-A978172A270A`, bandSet: false)
  - Inactive / Deleted grades in combination:
    - `ZZ_E2E_RG3`: `is_active = false` (filtered out)
    - `ZZ_E2E_RG4`: `is_delete = true` (filtered out)
  - Note: Spec 15.2 (B2) requires active grades that have both min and max salaries defined (`ZZ_E2E_RG1` and `ZZ_E2E_RG2`).
- **Production Designation Benchmark:**
  - Designation `Office Support` with `Office Staff` and `Off Site - Abroad` returns 24 grades (`OS&A1` to `OS&A8`, `OS&R1` to `OS&R8`, `UN1` to `UN7`).
- **`requisition.tbl_Requisition_Line_Grades`:**
  - Schema columns: `line_id`, `grade_id`, `salary_grade_id`, `salary_min`, `salary_max`, `resources`.
  - Row count in DB: **0 rows**.
  - Current writers: `src/modules/requisition/drafts/draft.repository.ts:289-310`.
  - Readers: `src/modules/requisition/adapters/requisition-line.adapter.ts:251` and integration tests.

---

### Point 5: Allocations Table (`requisition.tbl_Requisition_Budget_Allocations`)

- **Row Count:** **0 rows**.
- **Table Schema:**
  - `allocation_id` (UNIQUEIDENTIFIER, PK)
  - `requisition_id` (UNIQUEIDENTIFIER, FK)
  - `budget_line_id` (UNIQUEIDENTIFIER, FK)
  - `allocated_amount` (DECIMAL(18,2), NOT NULL)
  - `reserved_amount` (DECIMAL(18,2), NOT NULL)
  - `reserved_period_id` (UNIQUEIDENTIFIER, NULL)
  - `reserved_at` (DATETIME2(3), NULL)
  - `released_at` (DATETIME2(3), NULL)
- **Check Constraints:**
  - `CK_Req_Budget_Allocations_Reserved`: `([reserved_amount]>=(0))`
  - **No check constraint exists on `allocated_amount`.**
- **Readers & Writers:**
  - Readers: Only `BudgetLinesRepository.hasReferences()` in `oms-backend/src/modules/budget-lines/budget-lines.repository.ts:302`.
  - Writers: **None.** No service or repository in the backend currently writes to this table.

---

### Point 6: Line `budget_status`

- **Check Constraint:**
  - `CK_ReqLines_Bst`: `([budget_status]='CONSUMED' OR [budget_status]='LOCKED' OR [budget_status]='ALLOCATED' OR [budget_status]='IN_PROCESS' OR [budget_status]='INITIATION' OR [budget_status]='UNALLOCATED')`
- **Values in Database:**
  - Total requisition lines in DB: 82.
  - Distinct `budget_status` values: **`UNALLOCATED` (82 rows)**.
- **Writers in Backend Code:**
  - `oms-backend/src/modules/requisition/drafts/draft.repository.ts:469, 608, 748`: sets `budget_status = 'UNALLOCATED'` on line creation/update.
  - `oms-backend/src/modules/requisition/adapters/requisition-line.adapter.ts:212`: sets `budget_status = 'UNALLOCATED'` in `onSubmitted`.
  - `oms-backend/src/modules/requisition/adapters/requisition-line.adapter.ts:296`: sets `budget_status = @1` in `onCompleted`, but line 271 sets `nextBudgetStatus = 'UNALLOCATED'` unconditionally.

---

### Point 7: Approval Engine Integration

- **Step Modes Supported:**
  - Defined in `oms-backend/src/modules/approval/core/step-completion.ts:8`: `SINGLE`, `ANY`, `ALL`, `QUORUM`.
- **Mode ALL with Multiple Users:**
  - Evaluated in `step-completion.ts:148-176`.
  - Approved only when **every non-skipped task is approved** (`approvedTasks.length === nonSkippedTasks.length`).
  - **Single Reject Behavior:** If **any** task is rejected (`rejectedTasks.length > 0`), the step outcome is immediately `REJECTED`, and all remaining pending tasks are marked `CANCELLED`.
- **`skipSelf` Policy:**
  - Evaluated in `oms-backend/src/modules/approval/core/policies.ts:41-51`.
  - When candidate userId matches requester userId, if `settings.skipSelf !== false` (default: `true`), the task is marked `SKIPPED` with `skippedReason: 'SELF'`.
  - If all tasks in a step are skipped, `evaluateStep` marks the step as `SKIPPED` and the engine advances immediately to the next stage.
- **`condition_json` Evaluation:**
  - Evaluated in `RouteBuilderService.buildRoute()` (`route-builder.service.ts:78-111`) using `evaluateCondition(condition, context)` from `approval/core/condition.ts`.
  - If the condition returns false, the step status is set to `SKIPPED` with `skippedReason: 'CONDITION'`, creating no pending tasks.
- **`CONTEXT_USER` Resolver Behavior:**
  - Implemented in `oms-backend/src/modules/approval/resolvers/context-user.resolver.ts:53-59`:
    ```typescript
    const value = this.extractValue(ctx.context, cfg.field.trim());
    if (!value || typeof value !== 'string' || value.trim() === '') {
      return { kind: 'UNRESOLVED', detail: `Context field '${cfg.field}' is missing or empty` };
    }
    ```
  - **Critical Finding:** `CONTEXT_USER` only supports a single string user ID. When passed an array (e.g., when a requisition has multiple budget lines with distinct owners), `typeof value !== 'string'` triggers and the resolver returns `UNRESOLVED`.
- **Process Version Publishing Impact on Running Instances:**
  - In `design.service.ts:93-300`, publishing a new version creates version `n+1` as `PUBLISHED`.
  - Running instances are tied to `process_version_id` on `approval.tbl_Instances`. They remain permanently pinned to that version; newly published versions only affect requests submitted after publication.
- **Finance Function Head in Org Units:**
  - **Fixture Hierarchy (`A1000000-0000-0000-0000-000000000001`):** **No unit has `function_code = 'FIN'`.** (The fixture units only define `HR`, `CON`, and `IT`).
  - **DAFZA Hierarchy:** Unit `56BD7B9D-4796-4F6F-A1D6-40AF92033922` (`DAFZA_FIN`) has `function_code = 'FIN'`, but has **0 rows** in `masters.tbl_Org_Unit_Manager`.

---

### Point 8: Release & Lock Hooks (Adapter Status)

- **Approval Adapter Location:**
  - `oms-backend/src/modules/requisition/adapters/requisition-line.adapter.ts`
- **Adapter Event Handlers:**
  - `onSubmitted`: sets line status `WITH_APPROVER`, `budget_status = 'UNALLOCATED'`.
  - `onStepActivated`: maps step key to `WITH_HR`, `WITH_FINANCE`, or `WITH_APPROVER`.
  - `onSentBack`: sets line status `SENT_BACK`.
  - `onCompleted`: sets line status `HANDED_OVER` (approved), `DECLINED` (rejected), `WITHDRAWN` (withdrawn), or `AUTO_CLOSED` (expired).
- **Budget Locking & Releasing:**
  - In `onCompleted`, line 271 sets `nextBudgetStatus = 'UNALLOCATED'`.
  - **No budget reservation, locking, or release logic is invoked.**
  - No writes occur to `budget.tbl_Budget_Transactions` or `requisition.tbl_Requisition_Budget_Allocations`.
- **Transaction Boundary:**
  - All adapter event handlers receive TypeORM's `EntityManager` (`em`) from the approval engine transaction and execute inside that transaction.

---

### Point 9: Front-End Audit & Playwright Summary

- **Wizard Shell & Rail:**
  - `oms-prod-dev/components/request-flow/WizardRail.tsx` defines **8 steps** (`WIZARD_STEPS`).
  - `oms-prod-dev/components/request-flow/Wizard.tsx` coordinates steps 1 through 8.
  - Current step is tracked in React state (`useState`), initialized from `draft.wizard_step`.
- **Step Components:**
  - Step 1: `oms-prod-dev/components/request-flow/StepNeed.tsx` (691 lines).
  - Steps 2 to 7: Rendered dynamically by `oms-prod-dev/components/request-flow/StepCards.tsx` (141 lines) using question keys from `STEP_QUESTIONS` in `oms-prod-dev/lib/request-flow/answers.ts`.
  - Step 8 (Review): `oms-prod-dev/components/request-flow/StepReview.tsx` (242 lines).
- **Suggestions:**
  - Handled in `StepNeed.tsx` and `StepCards.tsx`, where suggestions directly highlight/badge card options rather than residing in a floating panel.
- **Advice & Request Detail Screens:**
  - Advice Screen: `oms-prod-dev/components/request-flow/AdviceScreen.tsx` (412 lines).
  - Request Detail Page: `oms-prod-dev/components/request-flow/RequestDetailPage.tsx` (**1,125 lines**).
- **FR9 Commit Verification:**
  - `RequestDetailPage.tsx`, `e2e/request-flow-page.spec.ts`, and `docs/reports/FR9-screens/` are **untracked files**. The FR9 commit was **never made**.
- **Playwright Test Execution (`e2e/request-flow-page.spec.ts`):**
  - Command: `npx --prefix oms-prod-dev playwright test e2e/request-flow-page.spec.ts`
  - Output summary line: **`1 failed, 5 did not run`**
  - Failure cause: Playwright Chromium headless shell binary is not installed in the local environment cache (`/Users/aait/Library/Caches/ms-playwright/chromium_headless_shell-1248`). In accordance with House Rule 9, these tests are marked as **NOT RUN**.

---

### Point 10: Test Data Left Behind

- **Database Counts:**
  - Total requisitions in `requisition.tbl_Requisitions`: **82**
    - `COMPLETED`: 60
    - `DRAFT`: 18
    - `SUBMITTED`: 4
- **Test User Requisitions:**
  - **71 of 82 requisitions** belong to test personas (`zz_e2e_r1@diez.ae`, `zz_e2e_r3@diez.ae`):
    - `COMPLETED`: 60
    - `DRAFT`: 7
    - `SUBMITTED`: 4
  - Non-test requisitions: 11 drafts.
- **Teardown Strategy Review:**
  - Backend integration tests (`request-flow-submit.integration.spec.ts`) clean up after themselves or roll back transactions.
  - Frontend Playwright E2E tests submit real requisitions through HTTP endpoints without teardown scripts, leaving 71 orphaned test requests in `DIEZ-BUILD-DB`.

---

## Comparison Table: Spec Section 15 vs. Implementation

| Spec Section 15 Assumption | Actual Reality in Code & DB | Required Changes for BG1–BG4 |
| :--- | :--- | :--- |
| **4-Step Wizard:** The need, Brain, Budget, Review | Front-end rail and wizard shell implement an **8-step wizard** (`WizardRail.tsx`, `Wizard.tsx`, `StepCards.tsx`). | Condense wizard to 4 steps: merge steps 2–6 into Brain; build dedicated Step 3 "Budget"; set Review as Step 4. |
| **Budget Step Inputs:** Manager picks grades with people, funding type, budget lines with amounts, and cost basis. | Step 7 only asks for `costBasis`. `tbl_Requisition_Line_Grades` and `tbl_Requisition_Budget_Allocations` have 0 writers. | Implement Step 3 Budget UI and backend autosave writer for grades, funding type, additional reason, and line allocations. |
| **Floating Suggestions:** Suggestions appear in a floating panel; form is never pre-filled. | Suggestions pre-select or badge card radio buttons directly in `StepCards.tsx` and `StepNeed.tsx`. | Remove card pre-selection and render suggestions in the floating panel component. |
| **Budget Balance Availability:** Submitting checks available funds in `budget.tbl_Budget_Balance`. | `budget.tbl_Budget_Balance` has **0 rows**. All lines have 0 balance. | Seed fixture budget balance rows in seed migration/script for open period. |
| **Current Open Budget Period:** Reservation occurs in current month's open budget period. | Open FY `FY2026` only has Jan, Feb (deleted), and Mar 2026 periods. **No period covers November 2026.** | Insert/seed an open budget period in `masters.tbl_Budget_Period` covering the current date. |
| **Budget Reservation on Submit:** Submitting reserves amount in `tbl_Requisition_Budget_Allocations` and `tbl_Budget_Transactions`. | `tbl_Budget_Transactions` has 0 rows and 0 writers. `tbl_Requisition_Budget_Allocations` has 0 writers. | Implement reservation service in submit pipeline writing to both tables atomically with negative available balance guard. |
| **Budget Approval Routing (Line Owners):** All budget owners must approve using mode `ALL`. | Approval resolver `CONTEXT_USER` crashes on user ID arrays; only supports single string user ID. | Update `ContextUserResolver` or routing logic to resolve multiple budget line owners as individual approvers with mode `ALL`. |
| **Finance Fallback Approver:** Unbudgeted requests route to unit with function code `FIN`. | Fixture org has no `FIN` unit; DAFZA `DAFZA_FIN` has 0 manager records in `tbl_Org_Unit_Manager`. | Seed `FIN` unit and manager for `ZZ_E2E` fixture in `tbl_Org_Unit` and `tbl_Org_Unit_Manager`. |
| **Adapter Lock/Release on Outcome:** Approved locks to `INITIATION`; rejected/withdrawn/expired releases reservation. | `requisition-line.adapter.ts` unconditionally writes `budget_status = 'UNALLOCATED'` on completion with no transaction calls. | Update `onCompleted` in `requisition-line.adapter.ts` to call budget release on reject/withdraw/expire, and set `INITIATION` on approve. |
| **Clean Test Database:** E2E tests run against a clean slate. | 71 orphaned test requisitions remain in `requisition.tbl_Requisitions`. | Add a dev cleanup routine / reset script to clear `ZZ_E2E` test requisitions. |

---

## Conclusion & Next Steps

`DIEZ-BUILD-DB` and the backend services are stable (51/51 readiness check pass), but the budget reservation data structures and periods do not exist yet in live data. Section 15 cannot function end-to-end until:
1. `masters.tbl_Budget_Period` contains an open period covering today's date.
2. `budget.tbl_Budget_Balance` has funded rows for fixture budget lines.
3. `ContextUserResolver` supports multiple budget line owners.
4. The fixture org unit hierarchy includes an active unit head with function code `FIN`.
5. The 4-step wizard UI replaces the 8-step wizard.

Per prompt instructions, this audit report concludes prompt BG0. Zero code changes and zero data changes were committed.
