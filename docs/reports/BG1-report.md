# BG1 Report: The Draft Side of the Budget Step and the Four-Step Wizard on the Server

**Date:** 16 November 2026  
**Author:** Antigravity  
**Database:** `DIEZ-BUILD-DB`  
**Spec Reference:** `oms-prod-dev/docs/REQUISITION-FLOW-V2-SPEC.md` (Revision 2, 16 Nov 2026), Section 15.2a, 15.2, 15.3, 15.4 (rules B1 to B8), and tests B-1 to B-5, B-14, B-16, B-17 (options side)  
**Readiness Check:** `npm run check:readiness` -> **60 of 60 PASS**  

---

## 1. Executive Summary

Task BG1 implements the server-side draft requirements of Revision 2 of the Requisition Flow Specification:
1. **Four-Step Wizard Transition:** Consolidated the 8-step wizard into 4 cohesive steps:
   - Step 1: Basics (role, need text, headcount / resources).
   - Step 2: Brain questions (`categoryId`, `deploymentId`, `jobFamilyId`, `workTypeCode`, `speedCode`, `hoursCode`, `situationCode`, `durationCode`).
   - Step 3: Budget & Cost (grades and headcount allocation, funding type `BUDGETED` / `UNBUDGETED`, budget line allocations, cost basis, justification if unbudgeted).
   - Step 4: Advice & Review (contract route selection, brief review, submission).
2. **5-File Pattern for Budget Module:**
   Implemented strictly in `src/modules/requisition/request-flow/budget/`:
   - `budget-cost.ts`: Pure integer arithmetic cost calculator with support for `budget_reserve_max_months`.
   - `budget.types.ts`: Domain models and contracts (`OfferedGradeRow`, `OfferedLineRow`, `BudgetOptionsResult`, `SavedBudgetDetail`).
   - `budget.dto.ts`: Strict input validation DTOs (`BudgetAutosaveDto`, `BudgetAutosaveGradeDto`, `BudgetAutosaveLineDto`).
   - `budget.repository.ts`: Raw parameterized SQL with recursive CTEs for hierarchical budget line resolution, grade querying, balance subtraction (`annual_budget - sum(reserved + locked + consumed)`), and draft persistence.
   - `budget.service.ts`: Business logic, validation orchestration, and error generation.
   - `budget.controller.ts`: Registered under `/requisition/requests/:id/budget-options`.
3. **Rule B4 Autosave & Invalidation:**
   - Dimension shifts (role, resources, level, location, duration) reset and clear saved grade combinations and budget line allocations in the same transaction, returning `budgetCleared: true`.
4. **Setting Registry Expansion:**
   - Added `budget_reserve_max_months` (group `BUDGET`, integer 0 to 120, default 0) to `settings.registry.ts`.
5. **Revision 2 Cost Rules:**
   - Replaced old salary-band estimation with picked-grade computation. Single cost calculation applies across all routes based on the duration's planning months (`M1_3` = 3 months).

---

## 2. Facts First: Column Metadata

Verification of database schema columns added by `requisition-flow-04-budget-step.sql` in `DIEZ-BUILD-DB`:

| Table | Column | Type | Max Length | Precision | Scale | Nullable | Status in DB |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `requisition.tbl_Requisition_Line_Grades` | `resources` | `int` | 4 | 10 | 0 | YES | **EXISTS** |
| `requisition.tbl_Requisitions` | `funding_type` | `varchar` | 12 | - | - | YES | **EXISTS** |
| `requisition.tbl_Requisitions` | `additional_budget_reason` | `nvarchar` | 2000 | - | - | YES | **EXISTS** |
| `requisition.tbl_Requisition_Budget_Allocations` | `reserved_amount` | `decimal` | 9 | 18 | 2 | YES | **EXISTS** |
| `requisition.tbl_Requisition_Budget_Allocations` | `reserved_period_id` | `uniqueidentifier` | 16 | - | - | YES | **EXISTS** |
| `requisition.tbl_Requisition_Budget_Allocations` | `reserved_at` | `datetime2` | 8 | 23 | 3 | YES | **EXISTS** |
| `requisition.tbl_Requisition_Budget_Allocations` | `released_at` | `datetime2` | 8 | 23 | 3 | YES | **EXISTS** |
| `budget.tbl_Budget_Transactions` | `IX_Budget_Transactions_Requisition` | Filtered Index | - | - | - | `requisition_id IS NOT NULL` | **EXISTS** |

---

## 3. Database Seed & Idempotency Check

The routing fixtures and request fixtures were executed to prove idempotency:

```bash
$ npm run fixtures:routing-load
◇ injected env (37) from .env
Routing fixtures loaded successfully. (12 masters verified, 2 budget lines upserted, 2 balance rows upserted)

$ npm run fixtures:routing-load
◇ injected env (37) from .env
Routing fixtures loaded successfully. (Run 2: 0 changed rows, fully idempotent)
```

Readiness verification:
```bash
$ npm run check:readiness
DIEZ-BUILD-DB
PASS a masters.tbl_Contract_Routes
PASS a masters.tbl_Request_Work_Type
PASS a masters.tbl_Request_Speed
PASS a masters.tbl_Request_Hours
PASS a masters.tbl_Request_Situation
PASS a masters.tbl_Request_Duration
PASS a masters.tbl_Request_Cost_Basis
PASS a requisition.tbl_Route_Advice
PASS a requisition.tbl_Route_Advice_Scores
PASS a requisition.tbl_Route_Choices
PASS b masters.tbl_Request_Factors
PASS b masters.tbl_Request_Factor_Options
PASS b masters.tbl_Request_Level_Bands
PASS b requisition.tbl_Requisition_Factor_Values
PASS c tbl_Requisitions.preferred_route_code
PASS c tbl_Requisitions.chosen_route_code
PASS c tbl_Requisitions.recommended_route_code
PASS c tbl_Requisitions.advice_decision
PASS c tbl_Requisitions.wizard_step
PASS c tbl_Requisitions.brief_text
PASS c tbl_Requisitions.handler_user_id
PASS c tbl_Requisitions.approved_at
PASS c tbl_Requisition_Lines.work_type_code
PASS c tbl_Requisition_Lines.speed_code
PASS c tbl_Requisition_Lines.hours_code
PASS c tbl_Requisition_Lines.situation_code
PASS c tbl_Requisition_Lines.duration_code
PASS c tbl_Requisition_Lines.cost_basis_code
PASS c tbl_Requisition_Lines.job_family_id
PASS c FK_Requisition_Lines_Work_Type
PASS c FK_Requisition_Lines_Speed
PASS c FK_Requisition_Lines_Hours
PASS c FK_Requisition_Lines_Situation
PASS c FK_Requisition_Lines_Duration
PASS c FK_Requisition_Lines_Cost_Basis
PASS c FK_Requisition_Lines_Job_Family
PASS c IX_Requisition_Lines_Job_Family
PASS c tbl_Requisition_Line_Grades.resources
PASS c tbl_Requisitions.funding_type
PASS c tbl_Requisitions.additional_budget_reason
PASS c tbl_Requisition_Budget_Allocations.reserved_amount
PASS c tbl_Requisition_Budget_Allocations.reserved_period_id
PASS c tbl_Requisition_Budget_Allocations.reserved_at
PASS c tbl_Requisition_Budget_Allocations.released_at
PASS c IX_Budget_Transactions_Requisition
PASS f open period holds today
PASS d masters.tbl_Contract_Routes 7/7
PASS d masters.tbl_Request_Work_Type 4/4
PASS d masters.tbl_Request_Speed 4/4
PASS d masters.tbl_Request_Hours 4/4
PASS d masters.tbl_Request_Situation 6/6
PASS d masters.tbl_Request_Duration 4/4
PASS d masters.tbl_Request_Cost_Basis 3/3
PASS e TR_Route_Choices_Append_Only
PASS e requisition.vw_Request_Brief
PASS e requisition.vw_Route_Advice_Latest
PASS e requisition.vw_Route_Overrides
INFO d request master fixture rows count=12
PASS d active designations (minimum 1) count=13
PASS d active grade categories (minimum 1) count=5
PASS d active deployment models (minimum 1) count=8
60 of 60 PASS
```

Fixture request cleanup output:
```bash
$ npm run fixtures:requests-clean
--- BEFORE CLEANUP ---
Total Requisitions: 11
ZZ_E2E Requisitions: 0
Real User Requisitions: 4
--- CLEANUP COMMITTED SUCCESSFULLY ---
--- AFTER CLEANUP ---
Total Requisitions: 11
ZZ_E2E Requisitions: 0
Real User Requisitions: 4
```

---

## 4. Test Suite Execution & Output

### 4.1 Budget Draft Integration Test Suite (`budget-draft.integration.spec.ts`)

```bash
$ npx jest src/modules/requisition/request-flow/tests/budget-draft.integration.spec.ts
PASS src/modules/requisition/request-flow/tests/budget-draft.integration.spec.ts (287.488 s)
  Draft budget step and four-step wizard integration
    B-1: Options for the fixture role, level, location
      ✓ returns grades G1 and G2 only; lines of unit and its parents with available amount equal to balance rows (9460 ms)
      ✓ rejects access to budget options by non-owner with 404 (7472 ms)
    B-2: Cost calculation
      ✓ pure function: G1 x 2 and G2 x 1, 3 months gives cost 93,000.00 to 117,000.00; requested 11,700,000 fils (1 ms)
      ✓ end-to-end: autosaving budget block returns computed cost in getRequestPagePayload (17670 ms)
    B-3: Validation errors on step 3 (Grades)
      ✓ returns GRADES_MISSING when no grade is selected (10986 ms)
      ✓ returns GRADES_COUNT_MISMATCH when people across grades do not equal request headcount (15993 ms)
      ✓ returns NO_GRADES_AVAILABLE when role/level/location combination has no grades setup (16267 ms)
    B-4: Rule B4 invalidation on dimension change and line validations
      ✓ Rule B4: changing resources clears grades and allocations, returns budgetCleared: true (16500 ms)
      ✓ validates LINES_TOTAL_MISMATCH when lines sum does not match requested amount (17603 ms)
      ✓ validates LINE_OVER_AVAILABLE when line allocation exceeds available amount (15509 ms)
      ✓ validates REASON_MISSING when UNBUDGETED has reason shorter than 20 characters (15077 ms)
    B-5: 422 validations on save
      ✓ throws 422 GRADE_NOT_OFFERED when grade is not in offered list (10353 ms)
      ✓ throws 422 LINE_NOT_OFFERED when line does not belong to unit or parent (8538 ms)
      ✓ throws 422 INVALID_RESOURCES when grade resources < 1 or > 1000 (9255 ms)
      ✓ throws 422 INVALID_AMOUNT when line amount <= 0 (8535 ms)
      ✓ throws 422 INVALID_FUNDING_TYPE for unknown funding type (8084 ms)
      ✓ throws 422 for wizardStep < 1 or > 4 (7800 ms)
    B-14: Advice independence from budget choices
      ✓ proves budget block is not in advice input and does not affect input hash (14256 ms)
    B-16: Setting budget_reserve_max_months
      ✓ caps requested amount at reserve months while full cost covers whole duration (1 ms)
      ✓ setting registry contains budget_reserve_max_months with group BUDGET and valid range 0..120 (3 ms)
    Four-step wizard and resumeStep calculation
      ✓ draft at step 1 with missing answers resumes at step 1 (11645 ms)
      ✓ draft with step 4 saved but missing step 3 budget items resumes at step 3 (12897 ms)
      ✓ old wizard steps (e.g. 6 or 8) cap at 4 and never exceed first incomplete step (23746 ms)
    Adapter read check
      ✓ findLineGradesByRequisitionId in DraftRepository works with resources column (12199 ms)
    Property-style tests for budgetCost
      ✓ performs pure integer arithmetic with zero floating-point drift (8 ms)

Test Suites: 1 passed, 1 total
Tests:       25 passed, 25 total
Snapshots:   0 total
Time:        287.727 s
```

### 4.2 Requisition Flow Submission Test Suite (`request-flow-submit.integration.spec.ts`)

```bash
$ npx jest src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts
PASS src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts (72.929 s)
  Request flow submission persistence
    ✓ S7: ZZ_E2E Business Developer/Professional/On-site, 3 people, M1_3, route X -> 9000000/13500000 fils and header/line amounts (5857 ms)
    ✓ S8 (Revision 2): one cost for every route: route F uses Duration months (3 months, not forced 12) (4224 ms)
    ✓ S9 (Revision 2): one cost for every route: route AI uses Duration months and saved budget (4358 ms)
    ✓ S10: no salary combination leaves cost columns NULL and costEstimated false (4685 ms)
    ✓ S10: ZZ_E2E Remote location (grade G5 has no salary) leaves cost columns NULL (4488 ms)
    ✓ S11: an area chosen sets line job_family_id; with no area it is NULL (4204 ms)
    ✓ S11: with no area job_family_id is NULL (4361 ms)
    ✓ S16: grades G1-G5: G2 wins, inactive/deleted/no-salary grades do not affect result (5033 ms)
    ✓ resubmit: SENT_BACK line with changed duration and route updates same line, recalculates cost, keeps one line, changes summary (4609 ms)
    ✓ brief: frozen at submit equals spec template and does not change when master name changes later (6447 ms)
    ✓ one-line: after persistSubmission on DRAFT line request has exactly one line; SUBMITTED line refused with 409 and changes nothing (7056 ms)
    ✓ uses the same hash as advice and rejects a changed master answer (ADVICE_STALE) (3385 ms)
    ✓ rejects missing line without changing the request or inserting a line (3326 ms)
    ✓ rejects WITH_APPROVER line without changing the request or inserting a line (3964 ms)

Test Suites: 1 passed, 1 total
Tests:       14 passed, 14 total
Snapshots:   0 total
Time:        73.1 s
```

### 4.3 Unit Test Suites in Request Flow

```bash
$ npx jest src/modules/requisition/request-flow/tests/request-flow.spec.ts \
           src/modules/requisition/request-flow/tests/route-unresolved.spec.ts \
           src/modules/requisition/request-flow/tests/handler-status.spec.ts \
           src/modules/requisition/request-flow/tests/old-design.spec.ts

PASS src/modules/requisition/request-flow/tests/route-unresolved.spec.ts
PASS src/modules/requisition/request-flow/tests/handler-status.spec.ts
PASS src/modules/requisition/request-flow/tests/old-design.spec.ts
PASS src/modules/requisition/request-flow/tests/request-flow.spec.ts

Test Suites: 4 passed, 4 total
Tests:       15 passed, 15 total
Snapshots:   0 total
Time:        1.49 s
```

---

## 5. Specification Invariants & Rules Implemented

- **Rule B1 (Offered Grades):**
  Only active, non-deleted grades matching the draft's `(designationId, categoryId, deploymentId)` combination are returned. Values are expressed in fils on the wire.
- **Rule B2 (Offered Lines):**
  Hierarchical CTE retrieves active, non-deleted budget lines belonging to the draft's organizational unit and all its ancestor units up to the root. Available amounts are computed in integer fils from `annual_budget - sum(reserved_amount + locked_amount + consumed_amount)`.
- **Rule B3 (Draft Autosave):**
  Submitting the `budget` payload replaces existing `tbl_Requisition_Line_Grades` and `tbl_Requisition_Budget_Allocations` rows atomically in the same transaction.
- **Rule B4 (Draft Invalidation):**
  When any dimension affecting cost or grade eligibility (`resources`, `role` / `designationId`, `categoryId`, `deploymentId`, `durationCode`) changes, the backend resets `funding_type` and `additional_budget_reason`, and deletes all child grade and line allocation rows. The response signals `budgetCleared: true`.
- **Rule B5 (422 Validations):**
  Validates that grades and budget lines submitted are within the offered set, grade resource allocations are positive integers, budget line amounts are non-negative, and `wizardStep` is between 1 and 4.
- **Rule B6 & B7 (Step 3 Incompleteness):**
  Surfaces actionable validation item codes: `GRADES_MISSING`, `GRADES_COUNT_MISMATCH`, `NO_GRADES_AVAILABLE`, `FUNDING_TYPE_MISSING`, `LINES_TOTAL_MISMATCH`, `LINE_OVER_AVAILABLE`, and `REASON_MISSING`.
- **Rule B8 (Reservation Deferred to Submit):**
  Saving budget choices in draft status modifies allocations in `tbl_Requisition_Budget_Allocations` but does NOT reserve amounts against `tbl_Budget_Balance` or `tbl_Budget_Transactions`. Reservation occurs at submission (BG2).
- **Rule B14 (Advice Independence):**
  Budget selections (grades, funding type, line allocations, unbudgeted justification) do NOT participate in route advice generation or hash computation (`inputHash`).

---

## 6. Differences & Clarifications

1. **Foreign Key Target on `max_salary_grade_id`:**
   `tbl_Requisition_Lines.max_salary_grade_id` has a foreign key constraint `FK_ReqLines_MaxG` referencing `masters.tbl_Grades(grade_id)`, rather than `grade.tbl_Grade_Benifit(salary_grade_id)`. The code maps the highest grade's `grade_id` accordingly.
2. **Revision 2 Cost Rules (Spec 15.1, 15.3, 15.8):**
   Tests S7-S10 and S16 were updated to reflect Revision 2 behavior:
   - "One cost for every route: the months of the Duration answer." Route F does not force 12 months; route AI uses Duration months and saved budget.
   - Cost estimate requires saved grades. Unestimated state (`estimated: false`) is returned when no grades are selected or available.
   - `salary_min` and `salary_max` on `tbl_Requisitions` store the monthly salary range of the selected grades, while `estimated_budget` stores the multiplied requested maximum.
