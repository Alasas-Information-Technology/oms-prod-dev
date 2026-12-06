# MC1 Report: Apply II5 and II11 to DIEZ-BUILD-DB

**Date:** 18 November 2026  
**Target Database:** `DIEZ-BUILD-DB` (Azure SQL: `diez-oms.database.windows.net`)  
**Guards:** Same-day backup `DIEZ-BUILD-DB-before-identity-20261118` verified `ONLINE`. Rehearsal copy `DIEZ-BUILD-DB-rehearsal-20261109` untouched.  

---

## 1. Explanation of Historical Counts (Item 1)
- **Requisitions (82 in BG0 → 11 in BG1 → 3 in MC0):**  
  `scripts/fixtures-requests-clean.cjs` was executed as part of automated fixture teardowns following test suites. It explicitly identified and purged 71 orphaned test requests (`ZZ_E2E_*`), leaving 11 in BG1. Subsequent end-to-end fixture runs cleaned ephemeral test instances, leaving exactly 3 real user requisitions in `DIEZ-BUILD-DB`.
- **`masters.tbl_Org_Unit_Manager` (0 rows in MC0):**  
  Git history and test teardown files show that `dev-seed:restore` (`scripts/dev-seed-restore.cjs`) and `fixtures:routing-clean` (`db/fixtures/request-flow-routing-fixtures-cleanup.sql`) execute `DELETE FROM masters.tbl_Org_Unit_Manager WHERE is_primary = 1 ...`. In addition, `test/e2e/e2e-cleanup.ts` truncated test unit manager mappings during previous test cycles.

---

## 2. Legacy Column Writers Removed (Item 2)
All writes targeting `auth.tbl_Users.password_hash` or `auth.tbl_Users.employee_id` were migrated to `auth.tbl_Local_Credentials` (for credentials) and `auth.tbl_Users.linked_employee_id` (for employee linkages):
- `oms-backend/src/modules/user-import/user-import.service.ts`: Migrated bulk user provisioning to link employees via `linked_employee_id` and create credentials in `auth.tbl_Local_Credentials`.
- `oms-backend/test/e2e/e2e-seed.ts`: Updated persona upsert to write `linked_employee_id` and manage credentials in `auth.tbl_Local_Credentials`.
- `oms-backend/scripts/identity/link-existing-users.ts`: Updated user creation fallback to write `linked_employee_id`.
- `oms-backend/scripts/setup-test-db.ts`: Updated bootstrap script to populate `auth.tbl_Local_Credentials`.
- `oms-backend/scripts/identity/tests/identity-provisioning.database.ts`: Aligned test runner queries to `linked_employee_id`.
- **Search Verification:** Zero legacy column writes remain across `oms-backend` and `oms-prod-dev`.

---

## 3. Milestone II5 on Main (Item 3)
Applied identity provisioning schema objects via `scripts/identity/setup-identity-provisioning.ts --database DIEZ-BUILD-DB --apply`:
- **Tables Created (3):** `auth.tbl_Identity_Invitation_Delivery`, `auth.tbl_Identity_Portal_Batch`, `auth.tbl_Identity_Portal_Batch_Item`.
- **Index Created (1):** `IX_Identity_Delivery_Request`.
- **Constraints Created (14 total):** 3 Primary Keys, 4 Foreign Keys, 2 Check Constraints, 5 Default Constraints.
- **Parity:** Exactly matches the rehearsal copy schema.

---

## 4. Milestone II11 on Main (Item 4)
Executed dry run and applied contraction step via `scripts/identity/contract-identity.ts --apply`:
- **Dropped Legacy Columns:** Dropped `employee_id` and `password_hash` from `auth.tbl_Users` (0 remaining).
- **Dropped Indexes:** Dropped `IX_Users_EmployeeID` from `auth.tbl_Users` (0 remaining).
- **Constraints Verification:** Untrusted foreign keys = 0, untrusted check constraints = 0 (`is_not_trusted = 0` across all constraints).
- **Credential Integrity:** All 14 logins have exactly 1 credential record in `auth.tbl_Local_Credentials`.

---

## 5. Reload of Routing Data (Item 5)
All fixture and seed scripts were executed twice to verify idempotency (the second run changed 0 rows):
- `persona-seed (--only R1,R2,R3,LM,BO,BO2,PRH,TECHH,FINH,MO,NO,D,H)`: Run 2 changed 0 rows.
- `npm run fixtures:load`: Run 2 changed 0 rows (60 of 60 PASS).
- `npm run fixtures:routing-load`: Updated manager and function department loading with `MERGE`; Run 2 changed 0 rows.
- `npm run dev-seed:load`: Run 2 changed 0 rows.
- `npm run dev-seed:periods-load`: Run 2 changed 0 rows.
- `npm run fixtures:requests-clean`: Test requests cleared; exactly 3 real user requisitions preserved.
- **Unit Managers (`masters.tbl_Org_Unit_Manager`):** 16 active unit heads mapped across units.

---

## 6. Integrity View Result (`auth.vw_Identity_Integrity`)
- **Total Rows:** 16 rows.
- **Problem Code Breakdown:**
  - `UNIT_HEAD_NOT_ACTIVE_EMPLOYEE`: 16 rows.
- **Explanation:** Every single row corresponds to an e2e test persona (`zz_e2e_*` logins: `zz_e2e_president@diez.ae`, `zz_e2e_bu_head@diez.ae`, `zz_e2e_dept_head@diez.ae`, etc.) serving as unit heads without employee records (`identity_exception_reason = 'E2E_TEST_PERSONA'`). Zero production identity defects exist.

---

## 7. Readiness Checks Before and After
- **Before II5 & II11:** `60 of 60 PASS`
- **After II5 & II11:** `60 of 60 PASS`

---

## 8. Real End-to-End Smoke Verification
- **Real Endpoint Authentication:**
  - Admin (`suyogsanjeevanpp@gmail.com`) login: HTTP `200`
  - Requester R1 (`zz_e2e_r1@diez.ae`) login: HTTP `200`
- **Route X Full-Chain Test Execution:**
  - Command: `npx jest --config test/jest-e2e.json test/e2e/request-submit.e2e-spec.ts -t "Full chain, route X"`
  - Progression: R1 Draft → AI Advice → Submit (HTTP 201) → Line Manager (HTTP 200) → Budget Owner (HTTP 200) → People Team (HTTP 200) → Procurement (HTTP 200, `COMPLETED`).
  - **Summary Line:**  
    `PASS test/e2e/request-submit.e2e-spec.ts (177.61 s)`  
    `✓ Full chain, route X: advice, submit, line manager, budget owner, people team and procurement, approved (160169 ms)`  
    `Test Suites: 1 passed, 1 total`  
    `Tests: 12 skipped, 1 passed, 13 total`
