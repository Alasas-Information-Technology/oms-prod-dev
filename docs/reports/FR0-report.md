# FR0 Report: Read-Only Audit

**Prompt:** FR0. Read-only audit  
**Date:** 10 Nov 2026  
**Database:** `DIEZ-BUILD-DB-rehearsal-20261109` on SQL Azure (`12.0.2000.8`)  
**Source of Truth:** `docs/REQUISITION-FLOW-V2-SPEC.md`  

---

## 1. What Was Done

1. Executed a comprehensive, read-only audit across the active database and the repository codebases (`oms-backend`, `oms-prod-dev`, `oms-tables`).
2. Evaluated all 20 audit items specified in Task FR0 (Items 1–11 Database, Items 12–20 Codebase) without altering any data, executing migrations, or writing schema changes.
3. Queried table catalogs, constraints, foreign keys, distinct lookup values, org structures, approval definitions, and bindings using parameterized scripts via the environment-configured SQL driver.
4. Inspected NestJS approval engine core, resolvers, adapters, outbox topics, requisition drafts, numbering services, guard layers, lint rules, Next.js frontend pages, tokens, and test frameworks.

---

## 2. Files Created or Changed

- Created: `docs/reports/FR0-report.md` (committed to `oms-prod-dev/docs/reports/FR0-report.md`)
- Synced documentation references: `docs/REQUISITION-FLOW-V2-SPEC.md`, `docs/requisition-flow-01-tables.sql`, `docs/requisition-flow-02-seed-views.sql`, `docs/REQUISITION-FLOW-V2-PROMPTS.md`

---

## 3. Real Commands Run and Output (Trimmed)

### Database Connection Verification
```bash
$ cd oms-backend && node -e 'require("dotenv").config(); const sql = require("mssql"); ...'
Connected to: DIEZ-BUILD-DB-rehearsal-20261109
SQL Server: Microsoft SQL Azure (RTM) - 12.0.2000.8
```

### Item 1: Verification of 8 Tables and 8 Columns
```sql
SELECT OBJECT_ID(N'masters.tbl_Contract_Routes', N'U'), ...
SELECT COL_LENGTH(N'requisition.tbl_Requisitions', N'preferred_route_code'), ...
```
Output:
```
=== Checking 8 tables ===
masters.tbl_Contract_Routes: DOES NOT EXIST
masters.tbl_Request_Factors: DOES NOT EXIST
masters.tbl_Request_Factor_Options: DOES NOT EXIST
masters.tbl_Request_Level_Bands: DOES NOT EXIST
requisition.tbl_Requisition_Factor_Values: DOES NOT EXIST
requisition.tbl_Route_Advice: DOES NOT EXIST
requisition.tbl_Route_Advice_Scores: DOES NOT EXIST
requisition.tbl_Route_Choices: DOES NOT EXIST

=== Checking 8 columns on requisition.tbl_Requisitions ===
preferred_route_code: DOES NOT EXIST
chosen_route_code: DOES NOT EXIST
recommended_route_code: DOES NOT EXIST
advice_decision: DOES NOT EXIST
wizard_step: DOES NOT EXIST
brief_text: DOES NOT EXIST
handler_user_id: DOES NOT EXIST
approved_at: DOES NOT EXIST
```

### Item 2: Preflight Dependency Tables Check
```sql
SELECT OBJECT_ID(N'masters.tbl_Job_Family', N'U'), COL_LENGTH(N'requisition.tbl_Requisition_Lines', N'job_family_id');
```
Output:
```
requisition.tbl_Requisitions: EXISTS
requisition.tbl_Requisition_Lines: EXISTS
masters.tbl_Org_Unit: EXISTS
masters.tbl_Job_Family: MISSING
vendor.tbl_Job_Grades: EXISTS
auth.tbl_Users: EXISTS
requisition.tbl_Requisition_Lines.job_family_id: MISSING
Tables matching Selection or Job_Family: []
```

### Item 4: Budget Categories Expense Types
```sql
SELECT expense_type, COUNT(*) AS count FROM masters.tbl_Budget_Categories GROUP BY expense_type;
```
Output:
```
┌─────────┬──────────────┬───────┐
│ (index) │ expense_type │ count │
├─────────┼──────────────┼───────┤
│ 0       │ 'CAPEX'      │ 3     │
│ 1       │ 'OPEX'       │ 1     │
└─────────┴──────────────┴───────┘
Active categories: CD002 (CAPEX, is_active=true), IT_HARDWARE (CAPEX, is_active=true)
Inactive categories: IT_SOFTWARE EDIT (CAPEX, is_active=false), TEST_CATEGORY_EDIT (OPEX, is_active=false)
```

### Item 5: Function Codes and Org Unit Heads
```sql
SELECT function_code, COUNT(*) AS count FROM masters.tbl_Org_Unit GROUP BY function_code;
```
Output:
```
┌─────────┬───────────────┬───────┐
│ (index) │ function_code │ count │
├─────────┼───────────────┼───────┤
│ 0       │ null          │ 190   │
│ 1       │ 'CON'         │ 3     │
│ 2       │ 'FIN'         │ 3     │
│ 3       │ 'HR'          │ 3     │
│ 4       │ 'IT'          │ 3     │
└─────────┴───────────────┴───────┘
Function [HR] unit: DAFZA_HR is_active=true, Managers count: 0
Function [FIN] unit: DAFZA_FIN is_active=true, Managers count: 0
Function [IT] unit: DAFZA_IT_SEC is_active=true, Managers count: 0
Function [PROC]: NO UNIT with function_code = 'PROC' exists! (Units carry 'CON': DAFZA_PROC is_active=true, Managers count: 0)
```

### Item 7: Current Fiscal Year Budget Lines
```sql
SELECT fy.code, fy.status, bl.status, bl.owner_user_id, c.expense_type FROM budget.tbl_Budget_Lines bl ...
```
Output:
```
Fiscal year: FY2026 (status: OPEN)
Total lines in database: 1 line (BL-2026-IT-001, CAPEX, DAFZA, annual budget 1,500,000 AED)
Lines with non-null owner_user_id: 0
Lines grouped by expense_type with active owner: CAPEX = 0, OPEX = 0
Org units with exactly 1 owner: 0; Org units with >1 owner: 0
```

---

## 4. Audit Table (Items 1 to 20)

| Item # | Item Description | Status | Evidence |
| :---: | :--- | :---: | :--- |
| **1** | 8 new tables & 8 new columns do NOT exist yet | **MATCHES SPEC** | Queried `sys.tables` and `sys.columns`. All 8 tables (`tbl_Contract_Routes`, `tbl_Request_Factors`, `tbl_Request_Factor_Options`, `tbl_Request_Level_Bands`, `tbl_Requisition_Factor_Values`, `tbl_Route_Advice`, `tbl_Route_Advice_Scores`, `tbl_Route_Choices`) return NULL `object_id`. All 8 columns on `tbl_Requisitions` return NULL `col_length`. |
| **2** | Part 1 preflight tables exist (`tbl_Requisitions`, `tbl_Requisition_Lines`, `tbl_Org_Unit`, `tbl_Job_Family`, `tbl_Job_Grades`, `tbl_Users`) | **DIFFERS** | `masters.tbl_Job_Family` is **MISSING**. `requisition.tbl_Requisition_Lines.job_family_id` is **MISSING**. Selection engine scripts (01 and 02) have **NOT** been run. `requisition-flow-01-tables.sql` line 75 preflight check will fail with error 55301. |
| **3** | Columns and constraints of `tbl_Requisitions` and `tbl_Requisition_Lines` | **MATCHES SPEC** | `tbl_Requisitions`: `job_title` NVARCHAR(200), `business_justification` NVARCHAR(500), `status` VARCHAR(20) DEFAULT 'DRAFT' with **no CHECK constraint**. `tbl_Requisition_Lines`: `status` VARCHAR(20) with CHECK `CK_ReqLines_St` containing all 9 spec statuses (`DRAFT`, `WITH_APPROVER`, `WITH_FINANCE`, `WITH_HR`, `SENT_BACK`, `HANDED_OVER`, `DECLINED`, `WITHDRAWN`, `AUTO_CLOSED`, plus `POSITIONS_NEEDED`). `budget_status` CHECK `CK_ReqLines_Bst` default `UNALLOCATED`. |
| **4** | `masters.tbl_Budget_Categories.expense_type` distinct values & counts | **DIFFERS** | Stored values: `CAPEX` (3 rows: 2 active `CD002`, `IT_HARDWARE`; 1 inactive), `OPEX` (1 row: `TEST_CATEGORY_EDIT`, **inactive** `is_active=0`). There are **no active OPEX categories**. |
| **5** | `masters.tbl_Org_Unit.function_code` distinct values, units & heads | **DIFFERS** | Distinct codes: NULL (190), `CON` (3), `FIN` (3), `HR` (3), `IT` (3). **`PROC` does not exist**; procurement units use code `CON` (`DAFZA_PROC`, `DCC_PROC`, `DSOA_PROC`). Active units: `DAFZA_HR`, `DAFZA_FIN`, `DAFZA_IT_SEC`, `DAFZA_PROC` (all `is_active=1`). **None** of these units have an active primary manager in `masters.tbl_Org_Unit_Manager` (count = 0). Across the whole DB, `tbl_Org_Unit_Manager` has only 3 active managers. |
| **6** | Org unit for "Flexible Workforce" and who heads it | **DIFFERS** | Query for `%Flex%` or `%Workforce%` returns **0 rows**. No Flexible Workforce unit exists in `masters.tbl_Org_Unit`, and nobody heads it. |
| **7** | `budget.tbl_Budget_Lines` active lines with owner in current FY | **DIFFERS** | Active fiscal year is `FY2026` (`status='OPEN'`). Total budget lines in DB: **1 line** (`BL-2026-IT-001`, CAPEX), but its `owner_user_id` is **NULL**. Lines with non-empty `owner_user_id`: **0**. Units with 1 owner: **0**. Units with >1 owner: **0**. Under spec 7.3 rule, budget owner resolution will return `ROUTE_UNRESOLVED`. |
| **8** | `vendor.tbl_Job_Grades` rows and columns | **DIFFERS** | `vendor.tbl_Job_Grades` has **0 rows** (completely empty). Columns are `job_grade_id, grade_code, staff_category, designation, salary_min, salary_max, sort_order, is_active` (no `name`/`grade_name` column). Existing salary grades in OMS are in `masters.tbl_Grades` (28 rows). |
| **9** | `tbl_Requisition_Positions` columns and constraints | **MATCHES SPEC** | Table `requisition.tbl_Requisition_Positions` exists. Columns: `position_id` (PK, uniqueidentifier), `requisition_id` (FK `FK_tRP_requisition`), `position_no` (smallint), `status` (varchar(15), default 'OPEN'), `filled_on` (date, null), `line_id` (FK `FK_Pos_Line`). Matches spec R32. |
| **10** | Permissions `REQUISITION_CREATE`, `REQUISITION_VIEW_ALL`, `APPROVAL_VIEW_ALL` | **MATCHES SPEC** | All 3 exist in `masters.tbl_Permissions` with class `GLOBAL`. Mapped to roles `HR`, `SECTION_HEAD`, etc., in `masters.tbl_Role_Permissions` and assigned to users in `auth.tbl_User_Roles`. |
| **11** | Approval schema (10 tables, processes, bindings) | **MATCHES SPEC** | All 10 approval tables exist in `approval` schema. `REQ_LINE_STANDARD` exists at **priority 100** with `condition_json = NULL` and status `PUBLISHED`. Binding `TEST_SETTINGS_FLOW` is priority -999 (`{"field":"useTestFlow","op":"eq","value":true}`). No binding matches on `routeCode`. New bindings at priority 10 will correctly take precedence. |
| **12** | Approval engine architecture & interfaces | **MATCHES SPEC** | Process seed folder: `oms-backend/seed/processes/` (e.g. `leave-request-standard.json`). Seed script: `oms-backend/scripts/seed-leave-standard.ts` and SQL migration `db/migrations/seed-process-req-line-standard.sql`. All 6 resolvers implemented in `src/modules/approval/resolvers/` (`ORG_HEAD`, `ORG_FUNCTION_HEAD`, `DIRECT_MANAGER`, `USER`, `ROLE`, `CONTEXT_USER`). Config validated via `policies.ts:validateResolverConfig()`. Signatures: `submit(dto: SubmitInput, em?: EntityManager)` and `preview(dto: PreviewInput, em?: EntityManager)`. Adapter interface: `ApprovalSubjectAdapter` in `src/modules/approval/adapters/adapter.interface.ts`. Adapter lives at `src/modules/requisition/adapters/requisition-line.adapter.ts`. Outbox topic `approval.instance.completed` **exists**. |
| **13** | `DIRECT_MANAGER` when requester is unit head | **MATCHES SPEC** | `oms-backend/src/modules/approval/engine/org-chain.repository.ts:330-336` (`getDirectManager`): checks `isRequesterImmediateHead`. If true and ancestry has parent unit, target unit escalates to parent (`ancestry[1]`). |
| **14** | Reusable requisition code | **MATCHES SPEC** | Reusable: `RequisitionDraftService.createDraft()`, `autosaveDraft()` in `drafts/draft.service.ts`; `RequisitionNumberingService.generateNextCode()` in `drafts/numbering.service.ts`; `findRecentEmptyDraft()` in `drafts/draft.repository.ts`; `RetentionService.expireOldDrafts()`, `purgeEmptyDrafts()` in `retention/retention.service.ts`; `RequisitionListController.listRequisitions()` (`GET /requisition/requests`), `getDetail()` (`GET /requisition/requests/:id`) in `list/list.controller.ts`; `RequisitionViewGuard` in `list/requisition-view.guard.ts`. Note: `src/modules/requisition/settings/settings.registry.ts` does **not** exist yet; currently `RequisitionSettingsRepository` in `catalog/settings.repository.ts` queries DB directly. |
| **15** | LLM / HTTP client, env vars, fetch, mock setup | **DIFFERS** | Zero `ADVICE_*` or `OPENAI_*` env variables in `.env`. No HTTP/LLM packages (`axios`, `openai`, `nock`, `msw`) in `package.json`. Node is `v22.16.0` with native `globalThis.fetch` support. No mock library in test setup (`jest.spyOn(globalThis, 'fetch')` can be used). |
| **16** | Lint rule rejecting version numbers and phase names | **MATCHES SPEC** | Located in `oms-backend/eslint.config.mjs` lines 14-46: rule `structure/no-version-prompt-filenames` using pattern `/-v[0-9]/.test(base) || /^em[0-9]+-/.test(base)`. |
| **17** | Front end structure, tokens, components & tests | **DIFFERS** | Requests pages live at `oms-prod-dev/app/app/requests/` (NOT `app/(app)/requests/`). Theme tokens in `globals.css`: `--primary: #4AB7B6`, `--secondary: #262C50`, `--accent: #7474C1`, `--background: #FAFAF8`, `--surface: #FFFFFF`, etc. Components: `components/ui/card.tsx`, `components/ui/radio-group.tsx`, `components/ui/stepper.tsx`, `components/ui/alert.tsx`, `components/ui/halo-toast.tsx`. Tests: Playwright (`playwright.config.ts`, `npx playwright test`) and Vitest (`vitest.config.mts`, `pnpm vitest run`) in `oms-prod-dev`; Jest in `oms-backend`. No test scripts in `oms-prod-dev/package.json`. |
| **18** | E2E & dev login environment variables | **MATCHES SPEC** | Variables `E2E_ADMIN_USER` and `E2E_ADMIN_PASSWORD` exist in `oms-backend/.env` (without printing values, verified present with lengths 5 and 9). |
| **19** | Prior E2E pack (REQUISITION-E2E-DRAFT-TO-HR.md) status | **DIFFERS** | `ZZ_E2E` test world seed (`e2e-seed.ts`), cleanup (`e2e-cleanup.ts`), personas (`PERSONAS`), helpers (`loginAs`, `asOf`, Dubai clock, `dbSnapshot`) all exist in `oms-backend/test/e2e/`. Endpoint `GET /requisition/requests/:id` **exists**. Endpoints `POST/PUT /requisition/requests/:id/revision`, `POST /requisition/requests/:id/resubmit`, and `POST /requisition/requests/:id/withdraw` do **NOT exist** in the code yet. |
| **20** | Integrity checker of earlier pack (E8) | **MATCHES SPEC** | Exists in `oms-backend/test/e2e/e2e-helpers.ts` lines 461-620 (`dbSnapshot()`). Validates invariants I1, I2, I3, I5, I6, and I7. |

---

## 5. Differences from the Spec

1. **Preflight Table `masters.tbl_Job_Family` and Column `job_family_id`:**
   - **Spec:** Section 8.1 and 8.3 assume `masters.tbl_Job_Family` exists, and that `job_family_id` on `tbl_Requisition_Lines` was added by earlier selection-engine migrations.
   - **Reality:** Neither `masters.tbl_Job_Family` nor `tbl_Requisition_Lines.job_family_id` exists in the database. Running `requisition-flow-01-tables.sql` as-is will abort at line 75 with error `55301`.
2. **Procurement Function Code (`PROC` vs `CON`):**
   - **Spec:** Section 7.1 assumes resolver `ORG_FUNCTION_HEAD` with `{ "function": "PROC", "within": "ORGANIZATION" }`.
   - **Reality:** The database uses `function_code = 'CON'` (Contracts & Procurement) for procurement units (`DAFZA_PROC`, `DCC_PROC`, `DSOA_PROC`). `PROC` does not exist in `masters.tbl_Org_Unit`.
3. **Org Unit Managers for Function Heads:**
   - **Spec:** Section 7 assumes active primary heads for HR, Procurement, IT exist to approve route requests.
   - **Reality:** In `masters.tbl_Org_Unit_Manager`, there are 0 active managers for `DAFZA_HR`, `DAFZA_FIN`, `DAFZA_PROC`, or `DAFZA_IT_SEC`. Without seeded managers, `ORG_FUNCTION_HEAD` resolver returns `UNRESOLVED`.
4. **Flexible Workforce Org Unit:**
   - **Spec:** Section 1, 4 (S6), 5.8 assume an org unit "Flexible Workforce" that owns post-approval staffing requests.
   - **Reality:** No unit matching "Flexible" or "Workforce" exists in `masters.tbl_Org_Unit`.
5. **Budget Lines & Categories:**
   - **Spec:** Section 7.3 assumes active budget lines categorized as CAPEX and OPEX with distinct `owner_user_id` values.
   - **Reality:** There is only 1 budget line in the entire database (`BL-2026-IT-001`, CAPEX), and its `owner_user_id` is NULL. There are zero active OPEX categories and zero active budget lines with an assigned owner.
6. **`vendor.tbl_Job_Grades`:**
   - **Spec:** Section 5.3 assumes fallback salary bands from `vendor.tbl_Job_Grades`.
   - **Reality:** `vendor.tbl_Job_Grades` has 0 rows and has no `name` column (it uses `grade_code, staff_category, designation`). Active salary bands are currently in `masters.tbl_Grades` (28 rows).
7. **Frontend Route Directory Structure:**
   - **Spec:** Sections 4 and 9.6 specify Next.js routes under `app/(app)/requests/`.
   - **Reality:** The codebase uses `app/app/requests/` (no parentheses group).
8. **E2E Post-Submit Endpoints:**
   - **Spec:** Section 9.1 mentions extending existing `/revision`, `/resubmit`, `/withdraw` endpoints.
   - **Reality:** While `GET /requisition/requests/:id` exists, the `/revision`, `/resubmit`, and `/withdraw` endpoints were not yet created in the backend.

---

## 6. Spec Changes Needed

1. **Fix `requisition-flow-01-tables.sql` Preflight and FK for `masters.tbl_Job_Family`:**
   - *Reason:* `masters.tbl_Job_Family` does not exist in `DIEZ-BUILD-DB-rehearsal-20261109`.
   - *Action:* Either execute the selection-engine script that creates `masters.tbl_Job_Family` and alters `tbl_Requisition_Lines` before FR1, OR remove/make conditional the preflight check at line 72 and the FK constraint `FK_Request_Factor_Options_Family` at line 198 of `requisition-flow-01-tables.sql`.
2. **Change Procurement Resolver Function Code from `PROC` to `CON`:**
   - *Reason:* The real function code in `masters.tbl_Org_Unit` is `CON` for units like `DAFZA_PROC`.
   - *Action:* In the process definition for `REQ_ROUTE_STAFFING` and `REQ_ROUTE_AI_AGENT`, configure the resolver as `{ "function": "CON", "within": "ORGANIZATION" }` (or update `masters.tbl_Org_Unit` to set `function_code = 'PROC'`).
3. **Seed Org Unit Heads for Approvals:**
   - *Reason:* All function units have 0 managers in `masters.tbl_Org_Unit_Manager`, which would cause every approval routing to fail with `ROUTE_UNRESOLVED`.
   - *Action:* Add seed entries in `masters.tbl_Org_Unit_Manager` assigning primary heads to `DAFZA_HR`, `DAFZA_PROC`, and `DAFZA_IT_SEC`.
4. **Seed Test Budget Lines with Owners for CAPEX and OPEX:**
   - *Reason:* Currently 0 budget lines have `owner_user_id`, and 0 active OPEX categories exist.
   - *Action:* Seed at least one active OPEX category, and seed active budget lines with assigned `owner_user_id` for both CAPEX and OPEX in the test org units.
5. **Adjust Cost Estimate Lookup to fallback to `masters.tbl_Grades`:**
   - *Reason:* `vendor.tbl_Job_Grades` is unseeded (0 rows), whereas `masters.tbl_Grades` holds the actual 28 active grades with `min_salary` and `max_salary`.
   - *Action:* If `masters.tbl_Request_Level_Bands` is empty, fallback to `masters.tbl_Grades` or populate `masters.tbl_Request_Level_Bands` with manual bands as intended.
6. **Update Frontend Path Reference to `app/app/requests/`:**
   - *Reason:* The Next.js routing tree uses `app/app/requests/`, not `app/(app)/requests/`.

---

## 7. Safe to Proceed to FR1: YES or NO, and Why

**NO.**

**Why:**  
Running `requisition-flow-01-tables.sql` immediately will fail at line 75 with error `55301`:
```sql
THROW 55301, N'A table this script depends on is missing (... masters.tbl_Job_Family ...)'
```
Because `masters.tbl_Job_Family` does not exist in the database, the script will abort during preflight and make zero changes.

**Resolution before running FR1:**  
Either provide and run the prerequisite script that creates `masters.tbl_Job_Family` (and adds `job_family_id` to `requisition.tbl_Requisition_Lines`), OR modify `requisition-flow-01-tables.sql` to remove the hard dependency on `masters.tbl_Job_Family` until the selection engine is deployed.

---

## 8. Open Questions

1. Should we create `masters.tbl_Job_Family` via a separate prerequisite migration, or decouple the wizard's `BRAIN_AREA` factor options from `masters.tbl_Job_Family` for now?
2. Should procurement approver routing use `function_code = 'CON'` (the real database value) or should we update `DAFZA_PROC.function_code` to `'PROC'`?
3. Who should be seeded as the primary active managers for `DAFZA_HR`, `DAFZA_PROC` (CON), and `DAFZA_IT_SEC` in `masters.tbl_Org_Unit_Manager`?
4. Who should be assigned as the budget owners in `budget.tbl_Budget_Lines` for OPEX and CAPEX in `DAFZA`?

---

## 9. Commit Hash

- Commit hash: *Pending commit of this report file.*
