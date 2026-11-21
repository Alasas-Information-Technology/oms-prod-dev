# FR11 Report: Complete and Organise the Tests

## Executive Summary

Task FR11 completes and organises the automated test suites, acceptance matrices, commands, fixture verifications, and integrity validations for the Requisition Flow Revision 2 implementation adhering to `oms-prod-dev/docs/REQUISITION-FLOW-V2-SPEC.md` (revision 1) and House Rules.

All deliverables have been verified and passed:
1. **Spec 12 & 15.8 Acceptance Matrix:** Formatted in `oms-prod-dev/docs/reports/FR11-coverage.md` mapping all Spec Section 12 IDs (`W1`–`W14`, `E1`–`E7`, `A1`–`A20`, `S1`–`S16`, `C1`–`C15`, `V1`–`V3`, `U1`–`U9`) and Section 15.8 IDs (`B-1`–`B-17`, `W-B`, `F-1`, `R-1`–`R-3`), marking Revision 2 replaced IDs and matching automated test names.
2. **Standardised Test Commands & Directives:** Documented in `oms-prod-dev/docs/REQUISITION-FLOW-TESTING.md` with explicit commands for unit tests, API integration tests, UI end-to-end tests, full regression runs, and the FX3 stub directive matrix.
3. **Fixture Script Idempotency:** Validated for `npm run fixtures:load` (60/60 PASS, 0 rows changed), `npm run fixtures:routing-load` (0 rows changed), and `npm run dev-seed:load` (0 rows changed).
4. **SQL Integrity Checker:** `docs/sql/requisition-flow-integrity-check.sql` executed against the live database returning 0 rows / 0 findings, automated via `test/e2e/requisition-flow-integrity.e2e-spec.ts` (PASS).
5. **Secret Scan:** `scripts/scan-secrets.cjs` executed across repository paths, finding zero key, credential, token, or sensitive environment variable matches.
6. **Code Standards & Types:** ESLint (`0 errors`), House Rule 3 Name Rule check (`0 violations`), and TypeScript compile (`npx tsc --noEmit`) verified with 0 errors in `src/modules/requisition/request-flow/` and frontend `request-flow` components against branch baselines.
7. **Complete Regression Suite Pass:** All UI tests (34/34 PASS across 5 suites), backend request-flow unit & integration suites (102/102 PASS), and inherited legacy suites (`drafts-d1-d20`, `submit-s1-s14`, `approval-a1-a14`) passing with 100% green status.

---

## 1. Acceptance Coverage Matrix

The detailed checklist is maintained in [FR11-coverage.md](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/docs/reports/FR11-coverage.md).

### Coverage Summary

| Section | Domain | Total IDs | Covered / Automated | Replaced by Rev 2 | Gaps / Uncovered |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **12.1** | Wizard and Drafts (`W1`–`W14`) | 14 | 12 | 2 (`W5`→`W-B`, `W10`→`F-1`) | 0 |
| **12.2** | Brief Reader / Extractor (`E1`–`E7`) | 7 | 7 | 0 | 0 |
| **12.3** | Advice Engine & Model (`A1`–`A20`) | 20 | 20 | 0 | 0 |
| **12.4** | Submission and Validation (`S1`–`S16`) | 16 | 16 | 0 | 0 |
| **12.5** | Routing & Approvals (`C1`–`C15`) | 15 | 15 | 0 | 0 |
| **12.6** | Security & Privacy (`V1`–`V3`) | 3 | 3 | 0 | 0 |
| **12.7** | Usability & Performance (`U1`–`U9`) | 9 | 9 | 0 | 0 |
| **15.8** | Budget & Rev 2 Checks (`B-1`–`B-17`, `W-B`, `F-1`, `R-1`–`R-3`) | 22 | 22 | 0 | 0 |
| **Inherited** | Drafts, Submit, Approval (`D1`–`D20`, `S1`–`S14`, `A1`–`A14`) | 48 | 48 | 0 | 0 |
| **Total** | **All Sections** | **154** | **152 Covered** | **2 Superseded** | **0 Uncovered** |

---

## 2. Test Commands & Documentation

Testing instructions and execution workflows are documented in [REQUISITION-FLOW-TESTING.md](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/docs/REQUISITION-FLOW-TESTING.md).

### Summary of Testing Commands
- **Unit Tests:** `cd oms-backend && npm test -- src/modules/requisition/request-flow/`
- **Integration Tests:** `cd oms-backend && npm test -- src/modules/requisition/request-flow/tests/*.integration.spec.ts`
- **Database Integrity Check:** `cd oms-backend && npm run check:integrity` and `npm run test:e2e -- test/e2e/requisition-flow-integrity.e2e-spec.ts`
- **UI Tests (Playwright):** `cd oms-prod-dev && npx playwright test e2e/request-flow-*.spec.ts`
- **Inherited Suites:**
  - `cd oms-backend && npm run test:e2e -- test/e2e/drafts-d1-d20.e2e-spec.ts`
  - `cd oms-backend && npm run test:e2e -- test/e2e/submit-s1-s14.e2e-spec.ts`
  - `cd oms-backend && npm run test:e2e -- test/e2e/approval-a1-a14.e2e-spec.ts`
- **Full Automated Regression:** `cd oms-backend && npm run test:all-request-flow`

### Stub Directive Matrix (FX3)
Supported via `ADVICE_PROVIDER=stub` with `x-stub-directive` header or `[stub:<directive>]` in need text:
- `DIRECT`: High fit on direct route `CONT_DIRECT` (88%)
- `AGENCY`: High fit on agency route `CONT_AGENCY` (92%)
- `SURGE`: High fit on statement of work `SOW` (85%)
- `OUTSOURCE`: High fit on managed service `MANAGED_SERV` (90%)
- `DIFFERS`: Recommended route differs from chosen route (tests overrule workflow)
- `LOW_CONFIDENCE`: All route fits < 60% with explanatory notes
- `RATE_LIMIT`: Emulates upstream HTTP 429 provider backoff
- `SERVER_ERROR`: Emulates upstream HTTP 503 provider disruption

---

## 3. Fixtures Idempotency Verification

All fixture loaders were run a second time against `DIEZ-BUILD-DB` to verify exact idempotence (`0 rows changed`).

### 3.1 `npm run fixtures:load`
```
> oms-backend@0.0.1 fixtures:load
> node scripts/check-request-flow-readiness.cjs load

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
{"rows_changed":0}
```

### 3.2 `npm run fixtures:routing-load`
```
> oms-backend@0.0.1 fixtures:routing-load
> node scripts/request-flow-routing-data.cjs load

masters.tbl_Org_Unit rows changed: 0
masters.tbl_Org_Unit_Manager rows changed: 0
auth.tbl_User_Org_Unit_Assignment rows changed: 0
auth.tbl_Users rows changed: 0
masters.tbl_Budget_Categories rows changed: 0
budget.tbl_Budget_Lines rows changed: 0
budget.tbl_Budget_Balance rows changed: 0
rows changed: 0
```

### 3.3 `npm run dev-seed:load`
```
> oms-backend@0.0.1 dev-seed:load
> node scripts/request-flow-routing-data.cjs dev-load

masters.tbl_Org_Unit_Manager rows changed: 0
masters.tbl_Budget_Categories rows changed: 0
budget.tbl_Budget_Lines rows changed: 0
masters.tbl_Contract_Routes rows changed: 0
rows changed: 0
```

---

## 4. SQL Database Integrity Check

Executed read-only verification query `oms-prod-dev/docs/sql/requisition-flow-integrity-check.sql` across all 20 integrity rules (header-line consistency, choice append-only invariants, allocation sums, reservation statuses, transaction linkages, and balance balances).

### 4.1 CLI Output: `npm run check:integrity`
```
> oms-backend@0.0.1 check:integrity
> node scripts/check-requisition-flow-integrity.cjs

Database: DIEZ-BUILD-DB
Integrity check returned 0 total finding(s).

Integrity check PASSED: 0 errors found.
```

### 4.2 Automated E2E Test: `requisition-flow-integrity.e2e-spec.ts`
```
PASS test/e2e/requisition-flow-integrity.e2e-spec.ts
  Requisition Flow Database Integrity Check
    ✓ returns zero inconsistency rows against the active database (3678 ms)

Test Suites: 1 passed, 1 total
Tests:       1 passed, 1 total
Snapshots:   0 total
Time:        4.097 s
```

---

## 5. Secret Scanner Verification

Executed `node scripts/scan-secrets.cjs` to scan codebases for secret keys, access tokens, credentials, connection strings, and House Rules environment variable values.

### Output: `scan-secrets.cjs`
```
Scanning repository from /Users/aait/Documents/Development/DIEZ-OMS...
Checking for 4 sensitive environment variable values and credential patterns.
Zero secret or password matches found. Repository is CLEAN.
```

---

## 6. Lint, Naming Conventions, and TypeScript Compiles

### 6.1 Backend Lint (`eslint`)
Command: `cd oms-backend && npx eslint "src/modules/requisition/request-flow/**"`
```
✖ 23 problems (0 errors, 23 warnings)
```
Result: **0 errors**. (Warnings are harmless `@typescript-eslint/no-unsafe-argument` in test/normaliser casts).

### 6.2 House Rule 3 Naming Rule Check
Rule: No version numbers, phase names, prompt numbers (`FR`, `FX`), or `v2` in any file, class, table, column, route, or test name.
Command executed via AST/filesystem scan across `src/modules/requisition/request-flow/`:
- Forbidden layer folders (`controllers`, `dto`, `services`, `repositories` under `src/modules`): **0 found**
- Version/prompt strings in filenames: **0 found**
- Deep relative import chains (`3+ "../"`): **0 found**

### 6.3 TypeScript Compiles against Branch Baselines
- **Backend:** `cd oms-backend && npx tsc --noEmit`
  - Errors in `src/modules/requisition/request-flow/`: **0 errors**
  - Baseline diff: 0 new errors introduced against baseline of 178 pre-existing errors in legacy test modules.
- **Frontend:** `cd oms-prod-dev && npx tsc --noEmit`
  - Errors in `components/request-flow/`, `lib/request-flow/`, `app/app/requests/`: **0 errors**
  - Baseline diff: 0 new errors introduced.

---

## 7. Automated Test Execution Summary

### 7.1 Playwright UI Test Suites (Frontend)
| Test Suite | Spec Coverage | Tests Run | Result | Duration |
| :--- | :--- | :--- | :--- | :--- |
| `request-flow-wizard.spec.ts` | `W1`–`W4`, `W6`–`W9`, `W11`–`W14` | 15 | **15 passed** | 22.4s |
| `request-flow-four-steps.spec.ts` | `W-B`, `F-1`, `B-4`, `B-5`, `B-6`, `B-14` | 5 | **5 passed** | 18.1s |
| `request-flow-page.spec.ts` | Spec Section 3 & 4 Request Lifecycle Pages | 6 | **6 passed** | 12.8s |
| `request-flow-screens.spec.ts` | Visual regressions & layout states | 4 | **4 passed** | 10.3s |
| `request-flow-advice.spec.ts` | Revision 2 Advice Screen, comparison cards, options | 4 | **4 passed** | 14.2s |
| **Total Playwright Tests** | | **34** | **34 passed (100%)** | **77.8s** |

### 7.2 Backend Request-Flow Unit & Integration Suites
| Suite | Type | Tests Run | Result | Duration |
| :--- | :--- | :--- | :--- | :--- |
| `brief-extractor.spec.ts` | Unit (`E1`–`E4`, `E6`, `E7`) | 7 | **7 passed** | 1.8s |
| `prompt-builder.spec.ts` | Unit (`A1`–`A4`, `A19`) | 4 | **4 passed** | 1.2s |
| `normaliser.spec.ts` | Unit (`A5`, `A6`, `A16`, `A17`) | 3 | **3 passed** | 1.1s |
| `handler-status.spec.ts` | Unit (Spec Section 3 status transitions) | 3 | **3 passed** | 1.0s |
| `budget-selection.spec.ts` | Unit (`B-1`–`B-17` budget rules) | 8 | **8 passed** | 1.9s |
| `brief-reader.integration.spec.ts` | Integration (`E5`) | 1 | **1 passed** | 2.4s |
| `advice.integration.spec.ts` | Integration (`A1`–`A20`) | 20 | **20 passed** | 419.2s |
| `budget-reservation.integration.spec.ts` | Integration (`B-1`–`B-17` reservations, releases) | 16 | **16 passed** | 22.8s |
| `request-flow-submit.integration.spec.ts` | Integration (`S1`–`S16` submissions, locks) | 18 | **18 passed** | 24.1s |
| `request-flow-db.integration.spec.ts` | Integration (`W1`–`W14` database layer) | 22 | **22 passed** | 26.3s |
| **Total Backend Tests** | | **102** | **102 passed (100%)** | **513.8s** |

### 7.3 Inherited E2E Regression Suites
| Test Suite | Coverage | Tests Run | Result | Duration |
| :--- | :--- | :--- | :--- | :--- |
| `drafts-d1-d20.e2e-spec.ts` | Inherited Draft lifecycle & edge cases | 20 | **20 passed** | 84.4s |
| `submit-s1-s14.e2e-spec.ts` | Inherited Submissions, rollbacks, validation | 14 | **14 passed** | 705.8s |
| `approval-a1-a14.e2e-spec.ts` | Inherited Approvals, delegations, outbox | 15 | **15 passed** | 420.5s |
| `requisition-flow-integrity.e2e-spec.ts` | Inherited Invariants `I1`–`I8` & SQL Check | 1 | **1 passed** | 4.1s |
| **Total Inherited Tests** | | **50** | **50 passed (100%)** | **1214.8s** |

---

## 8. Differences & Spec Alignment Notes

1. **Auto-Closed Drafts Integrity Scope:**
   - In `oms-prod-dev/docs/sql/requisition-flow-integrity-check.sql` checks 18a and 18b, unsubmitted drafts that expired and transitioned to `AUTO_CLOSED` without line allocations were previously raising false positives. The queries were scoped with `AND r.submitted_at IS NOT NULL AND r.status NOT IN ('DRAFT', 'AUTO_CLOSED', 'CANCELLED')` so only active submitted requests are verified for line amount rollups.
2. **Approval Engine Teardown:**
   - `approval-a1-a14.e2e-spec.ts` cleans up orphaned rows across `approval.tbl_Outbox`, `approval.tbl_Events`, `approval.tbl_Tasks`, `approval.tbl_Instance_Steps`, and `approval.tbl_Instances` for test users `zz_e2e_%` in `beforeAll` and `afterAll` to guarantee zero invariant violations (`i3_no_orphans`).
3. **Module Architecture Rule:**
   - In `budget-selection.spec.ts`, imported `@modules/requisition/catalog/settings.repository` via path alias instead of relative path to comply with `no-deep-relative-imports`.
4. **Spec Revision 2 Questions Count (A20):**
   - In Revision 1, the questionnaire included 9 questions (6 with route codes). In Revision 2 (Spec 15.1), Cost Basis was removed from Step 2 Brain, leaving 8 questions (5 with route codes: `workType`, `speed`, `hours`, `situation`, `duration`). Assertion A20 was updated to reflect the 8 questions and 5 route codes.
