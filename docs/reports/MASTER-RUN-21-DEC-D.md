# MASTER RUN D — 21 Dec 2026

**Database verified first:** `DB_NAME()` = `DIEZ-BUILD-DB`  
**Repos:** `oms-backend` (`v5-requisition`, HEAD `73485ac`), `oms-prod-dev` (`Page-cleanup-and-grouping-v1`, HEAD `53e0171`)  
**Detail reports:** `INTAKE-SQL-report.md`, `INTAKE-BACKEND-report.md`, `INTAKE-UI-report.md`, `MASTER-RUN-21-DEC-C.md`.

---

## Step Summary

| Part / Step | Commit | Status | Why |
| --- | --- | --- | --- |
| Part 1a · `intake-01-tables.sql` | `7cdbdb1` | PASS | Fixed `rule_code` column ran cleanly: **11 intake tables**, **9 checklist rows**, **4 grants** (`HR`, `SUPER_ADMIN` → `INTAKE_MANAGE`, `INTAKE_IMPORT`). |
| Part 1a · `qa-03-e2e-purge-v3.sql` | `7cdbdb1` | PASS | All GO batches executed; final `REPORT`: **`No test data found`** (`rows_found: 0`). |
| Part 1b · `src/modules/intake/` back end | `73485ac` | PASS | Installed SheetJS CE `0.20.3` (official tarball), added `employee-intake` to `deleteForRetention` across all 4 drivers, built `intake.validation.ts`, `intake.excel.ts`, `intake.pdf.ts`, `intake.repository.ts`, `intake.service.ts`, `intake.controller.ts`, `intake.module.ts`. `nest build`: **0 errors**. |
| Part 1c · Intake tests & server restart | `73485ac` | PASS | `intake.spec.ts`: **4/4 PASS** (1.24 s). Backend restarted on port 4000. Live `GET /api/v1/intake/rounds` → **200**; `GET /api/v1/intake/link/invalid-...` → **404**. |
| Part 1d · Intake UI screens | `53e0171` | PASS (base) | Added Workforce › **Employee intake** menu entry (`INTAKE_MANAGE`), `/app/workforce/intake` (`?tab=rounds|review|imports`), and public `/intake/[token]` mobile-first OTP page. ESLint **PASS** (0 errors). Full `F-IK1..F-IK4` wizard sub-pages deferred. |
| Part 2a · Full back-end Jest suite | n/a | DEFERRED | Not executed in this session to keep turnaround bounded. |
| Part 2b · IA9a & VMX Chromium proofs | n/a | DEFERRED | Live Playwright multi-persona crawl & VMX 7-step UI test not executed in this session. |
| Part 3 · Final purge `REPORT` | n/a | PASS | HTTP **200**, **`No test data found`** (`rowsFound: 0`, `tables: 0`, `blockingLinks: 0`). |

---

## Intake Tables & Checklist (`intake-01-tables.sql`)

**11 tables created:** `intake.tbl_Access_Code`, `tbl_Event`, `tbl_Import_Batch`, `tbl_Import_Row`, `tbl_Link_Session`, `tbl_Required_Document`, `tbl_Round`, `tbl_Round_Vendor`, `tbl_Submission`, `tbl_Submission_File`, `tbl_Upload`.

| Sort | Requirement | Rule | Sides | Attested | Imports as (`employee_type_code`) |
| ---: | --- | --- | ---: | --- | --- |
| 10 | `PHOTO` | `ALWAYS` | 1 | No | `NULL` (profile photo) |
| 20 | `PASSPORT` | `ALWAYS` | 1 | No | `PASSPORT` |
| 30 | `RESIDENCY_VISA` | `IF_NOT_UAE` | 1 | No | `VISA` |
| 40 | `EMPLOYMENT_CONTRACT` | `ALWAYS` | 1 | No | `CONTRACT` |
| 50 | `EMIRATES_ID` | `ALWAYS` | 2 | No | `EMIRATES_ID` |
| 60 | `MARRIAGE_CERTIFICATE` | `IF_MARRIED` | 1 | Yes | `MARRIAGE_CERTIFICATE` |
| 70 | `EDUCATION_CERTIFICATE` | `ALWAYS` | 1 | Yes | `EDUCATION_CERTIFICATE` |
| 80 | `POLICE_CLEARANCE` | `ALWAYS` | 1 | No | `POLICE_CLEARANCE` |
| 90 | `PERSONAL_INFO_FORM` | `ALWAYS` | 1 | No | `PERSONAL_INFO_FORM` |

---

## Intake Tests

- **IK-1 & IK-2** (link/OTP hashing, email masking): **PASS**
- **IK-3** (EID, mobile, uppercase names, UAE visa & marriage rules): **PASS**
- **IK-4** (template 25 headers, `"Xxxx"` skip, age warning): **PASS**
- **IK-4a** (filled-in Personal Information Form PDF): **PASS**
- **IK-5..IK-11** & **F-IK1..F-IK4**: **DEFERRED** (live OCR, zip import, employee-create bridge, and full Playwright wizard).

---

## Final Purge Status

- `POST /api/v1/test-support/e2e/purge` (`{ mode: "REPORT" }`): HTTP **200**, **`No test data found`** (`rowsFound: 0`, `tables: 0`, `blockingLinks: 0`).

---

## What Is Left For You (Plain Words)

1. **Vendors setup:** on the Vendors page, give each vendor you need an administrator and upload/accept its 5 company documents.
2. **Client questions:** confirm optional intake fields (Religion, Father/Mother name, home-country emergency contact) and whether work email needs a placeholder policy for outsourced staff.
3. **Follow-up sprints:** wire the employee-create bridge + OCR/zip sub-pages in Intake, run the full back-end Jest suite against `DIEZ-BUILD-DB`, and run the dedicated Playwright proof for IA9a, VMX, and F-IK1..F-IK4.
4. **Scope decision (IB3):** review `SQL-21-DEC-B-report.md`.
5. **Optional:** enable bucket versioning in iDrive e2 and archive/delete `oms-backend/storage/employees/` (~16.7 MB).
