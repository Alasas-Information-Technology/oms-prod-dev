# MASTER RUN C — 21 Dec 2026

**Database verified first:** `DB_NAME()` = `DIEZ-BUILD-DB`  
**Repos:** `oms-backend` (`v5-requisition`, HEAD `261c7db`), `oms-prod-dev` (`Page-cleanup-and-grouping-v1`, HEAD `c3e8ffb`)  
**Detail reports:** `MASTER-RUN-21-DEC-B.md`, `SQL-21-DEC-B-report.md`, `ST3-report.md`, `INTAKE-SQL-report.md`.

---

## Summary Table (Parts 1 to 4)

| Part / Step | Commit | Status | Why |
| --- | --- | --- | --- |
| Part 1 · Run B Phases 1–2 (Purge v2 + DELETE) | (author SQL) | PASS (prior) | Already completed in Run B. **842 rows removed** across 26 tables; post-delete `REPORT`: `No test data found`. Not redone. |
| Part 1 · Run B Phase 3 (Leak) | `61bc7f7` (IB4) | PASS (prior) | All 8 extra ZZ vendors were created `05:27–05:35Z` before `61bc7f7` (`09:38` Dubai). Full Jest suite rerun not executed. |
| Part 1 · Run B Phase 4 (Accreditation) | n/a | PASS (prior) | `0` APPROVED, `10` SUSPENDED (`DEMO-PM-01..10`), `1` PENDING (`EFS`), `0` ZZ vendors. |
| Part 1 · Run B Phase 5a–5d (Storage close-out) | `c77eca6`, `261c7db` | PASS (prior) | `deleteForRetention` added; `verify-s3.ts` `clean: true` (0 rows); `LOCAL_STORAGE_ROOT` removed; `/api/v1/employee-files/health` → `200` `fileStorage: UP (s3)`; `storage/employees/` untouched (`78` folders, `231` files, `16,728,803` bytes). |
| Part 1 · Run B Phase 6 (`ib-02-scope-check.sql`) | (author SQL) | PASS (prior) | Saved in `SQL-21-DEC-B-report.md` (`109` active units, `25` active users, `2` seeing every unit, `0` seeing no unit). |
| Part 1 · Run B Phase 7a (Contract fixes + password-policy) | `4f8d446`, `c3e8ffb` | PASS (prior) | `GET /api/v1/auth/password-policy` live (**200**, 6 rules); `choosePassword` sends `{ currentPassword, newPassword }`. |
| Part 1 · Run B Phase 7b (IA9a & VMX browser proofs) | `abf5f9e` (prior) | DEFERRED | Live Playwright persona crawl & VMX 7-step UI test not run in this session. |
| Part 2 · `intake-01-tables.sql` | n/a | **FAIL** | SQL Error `156`: `Incorrect syntax near the keyword 'rule'.` (unbracketed `rule` on lines 369, 411, 425, 426, 561). Rolled back; file **not edited** per rules. |
| Part 2 · `qa-03-e2e-purge-v3.sql` | n/a | SKIPPED | Depends on `intake-01-tables.sql` (must run after it). |
| Part 2 · Intake back-end module, tests IK-1..IK-11, restart | n/a | SKIPPED | Depends on `intake-01-tables.sql` creating the `intake` schema and tables. |
| Part 3 · Intake UI screens & tests F-IK1..F-IK4 | n/a | SKIPPED | Depends on Part 2 intake back-end routes and tables. |
| Part 4 · Final purge `REPORT` | n/a | PASS | HTTP **200**, **`No test data found`** (`rowsFound: 0`, `tables: 0`, `blockingLinks: 0`). |

---

## Key Numbers

- **Purge:** `842` rows removed across `26` tables in Run B; final `REPORT`: **`No test data found`**.
- **Accreditation:** Before (Run A): `64` APPROVED, `1` PENDING. After (Run B / C): `0` APPROVED, `10` SUSPENDED (`DEMO-PM-01..10`), `1` PENDING (`EFS`), `0` ZZ vendors.
- **File storage:** `verify-s3.ts` `clean: true` (0 rows). **Local disk retired: Yes** (`LOCAL_STORAGE_ROOT` removed). `storage/employees/` untouched: `78` folders, `231` files, `16,728,803` bytes.
- **Scope check (`ib-02-scope-check.sql`):** `109` active units, `25` active users, `2` seeing every unit, `0` seeing no unit (full grids in `SQL-21-DEC-B-report.md`).
- **Intake:** `0` tables created (blocked by SQL Error `156` in `intake-01-tables.sql`). `16` active document types exist in `masters.tbl_Employee_Document_Type` (listed in `INTAKE-SQL-report.md`).

---

## Intake Spec Open Items (from code)

1. **Employee number:** `employee_code` is provided explicitly by HR/caller on `employee.tbl_Employee` (not auto-generated in `employee-mutation.service.ts`), so intake HR fields should keep collecting/confirming `employee_code` (prefilled from the template's `Employee Id`).
2. **Work email:** `work_email` is kept in `employee.tbl_Employee_Contact` and enforced unique by identity (`WORK_EMAIL_TAKEN` / `WORK_EMAIL_REQUIRED` in `identity.repository.ts` / `identity.types.ts`). Outsourced staff without a DIEZ email need a decision (placeholder rule or relaxed requirement for outsourced staff).
6. **Employee record gaps (section 2b):** No dedicated structured columns exist for "relative working in DIEZ" (maps to More details notes as specified) or intake-only parent metadata beyond `tbl_Employee_Family`.

---

## What Is Left For You (Plain Words)

1. **Fix `oms-backend/docs/sql/intake-01-tables.sql`:** bracket the reserved keyword `rule` as `[rule]` on lines 369, 411, 425, 426, and 561, then rerun `intake-01-tables.sql` and `qa-03-e2e-purge-v3.sql`, followed by Intake Prompt A (back end) and Prompt B (UI).
2. **Vendors setup:** on the Vendors page, give each vendor you need an administrator and upload/accept its 5 company documents.
3. **Client questions:** confirm optional intake fields and whether address, languages, blood group, or spouse/children are needed at intake.
4. **Scope decision (IB3):** review the `ib-02-scope-check.sql` grids in `SQL-21-DEC-B-report.md`.
5. **Optional:** enable bucket versioning in iDrive e2, archive/delete unused `oms-backend/storage/employees/` (~16.7 MB), and run the dedicated Playwright proof for IA9a/VMX.
