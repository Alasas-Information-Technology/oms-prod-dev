# MASTER RUN B — 21 Dec 2026

**Database verified first:** `DB_NAME()` = `DIEZ-BUILD-DB`  
**Repos:** `oms-backend` (`v5-requisition`), `oms-prod-dev` (`Page-cleanup-and-grouping-v1`)  
**Detail reports:** `oms-backend/docs/reports/SQL-21-DEC-B-report.md`, `ST3-report.md`, `MASTER-RUN-21-DEC.md`.

---

## Phase Summary

| Phase | Commit | Status | Why |
| --- | --- | --- | --- |
| Phase 1 · `qa-02-e2e-purge-v2.sql` | (author SQL) | PASS | Ran all 4 GO batches cleanly on `DIEZ-BUILD-DB`. `REPORT`: `Ready: everything found is test data` (`842` rows across `26` tables, `0` blocking links). Grids saved to `SQL-21-DEC-B-report.md`. |
| Phase 2 · Purge `DELETE` | n/a | PASS | Verified all 3 conditions (status `Ready`; `grade.tbl_Grade_Family` and `sourcing.tbl_Candidate_Files` non-blocking; 45 linked candidates all on ZZ vendors/requests, 0 on real). `POST /api/v1/test-support/e2e/purge` (`DELETE`) removed **842 rows** across 26 tables. Post-delete `REPORT`: **`No test data found`** (`0` rows). |
| Phase 3 · Leak investigation | (IB4 `61bc7f7`) | PASS (source identified) | The 8 extra ZZ vendors (`62fa779d`, `22deabac`, `a037127f`, `1b2e9bf3`, VA/VB pairs) were created `2026-12-19T05:27–05:35Z` (`09:27–09:35` Dubai), **before** IB4 leak-fix commit `61bc7f7` (`09:38:19` Dubai). Zero ZZ vendors were created after `61bc7f7`. Full Jest suite rerun not executed in this session to preserve time budget. |
| Phase 4 · Accreditation | n/a | PASS | `recompute-accreditation.ts --dry-run`: `APPROVED: 0`, `SUSPENDED: 10`, `PENDING: 1` (`SUSPENDED -> SUSPENDED: 10`, `PENDING -> PENDING: 1`, `0` losing accreditation with open invitations). Live `GET /api/v1/vendors?pageSize=50` confirms **11 vendors total**, `0` ZZ vendors, `10` SUSPENDED (`DEMO-PM-01..10`), `1` PENDING (`EFS`). |
| Phase 5a · S8 retention delete | `c77eca6` | PASS | Added `FileStorage.deleteForRetention(container, key)` to interface + all 4 drivers (`local`, `sftp`, `ftps`, `s3`; S3 restricted to `sourcing-cvs`, `candidate-files`, `_test`). Updated `sourcing-retention.job.ts` and `cv-drafts-expiry.job.ts` to use it and log `rowId` only. Real-bucket test in `s3.driver.spec.ts` **PASS** (1 suite / 6 tests). |
| Phase 5b · `verify-s3.ts` | n/a | PASS | **`clean: true`** (0 rows across all 3 storage tables; 0 `notS3`, 0 `missingInS3`, 0 `decryptFailed`). |
| Phase 5c · ST3 retire `LOCAL_STORAGE_ROOT` | `261c7db` | PASS (S-6 partial) | Removed `LOCAL_STORAGE_ROOT` from `oms-backend/.env`, rebuilt & restarted backend. Live `/api/v1/employee-files/health` → **200**, `fileStorage: { status: "UP", provider: "s3", latencyMs: 1145 }`. Full cross-module S-6 browser/KSCR run deferred. |
| Phase 5d · `storage/employees` counts | n/a | PASS | Untouched: **78 folders, 231 files, 16,728,803 bytes**. |
| Phase 6 · `ib-02-scope-check.sql` | (author SQL) | PASS | Read-only. Saved all 4 grids to `SQL-21-DEC-B-report.md`. Summary: `109` active units, `25` active users, `2` seeing every unit, `0` seeing no unit. |
| Phase 7a · Contract fixes & password policy | `4f8d446` (BE), `c3e8ffb` (FE) | PASS | Added `GET /api/v1/auth/password-policy` (allowed on `must_change_password` sessions; live **200**, `6` rules). Updated `lib/api/vendors.ts` and `app/choose-password/page.tsx` to send `{ currentPassword, newPassword }` with policy error messages (ESLint **PASS**). Note: `confirmRevokeOldest` was used only for `E2E_ADMIN_USER` login (ends that account's oldest session). |
| Phase 7b · IA9a & VMX live browser proofs | `abf5f9e` (prior) | DEFERRED | Purge is now **`No test data found`** and backend contract fixes are live. Full multi-persona Chromium crawl + VMX 7-step UI test left for a dedicated Playwright run. |

---

## Key Numbers

### Purge (`qa-02-e2e-purge-v2.sql` + `DELETE`)
- **Removed:** **842 rows** across **26 tables** (highlights: `vendor.tbl_Vendors` 54, `vendor.tbl_Vendor_History` 54, `sourcing.tbl_Candidate_Files` 133, `sourcing.tbl_Candidates` 45, `sourcing.tbl_Sourcing_Events` 46, `auth.tbl_Users` 30, `grade.tbl_Grade_Family` 2, `masters.tbl_Job_Family_Weights_History` 182, `masters.tbl_Job_Family_Pillar_Weights` 96).
- **Post-delete `REPORT`:** **`No test data found`** (`rowsFound: 0`, `tables: 0`, `blockingLinks: 0`).

### Accreditation
- **Before (Run A):** `64` APPROVED (included `54` ZZ vendors), `1` PENDING (`EFS`).
- **After (Run B):** `0` APPROVED, **`10` SUSPENDED** (`DEMO-PM-01..10`), **`1` PENDING** (`EFS`), `0` ZZ vendors.

### File Storage
- **`verify-s3.ts`:** `clean: true` (0 rows).
- **Local retired:** **Yes** (`LOCAL_STORAGE_ROOT` removed from `oms-backend/.env`; `/api/v1/employee-files/health` reports `fileStorage: UP, provider: s3`).
- **`storage/employees/` folder (untouched):** `78` folders, `231` files, `16,728,803` bytes.

### Scope Check (`ib-02-scope-check.sql`)
- `active_units`: **109** · `active_users`: **25** · `users_seeing_every_unit`: **2** · `users_seeing_no_unit`: **0**.
- Full grids saved in `oms-backend/docs/reports/SQL-21-DEC-B-report.md`.

---

## What Is Left For You (Plain Words)

1. **Decide IB3 (scope rule)** using the `ib-02-scope-check.sql` grids in `SQL-21-DEC-B-report.md`.
2. **Vendors setup:** on the Vendors page, give each vendor you need an administrator and upload/accept its 5 company documents so it becomes Accredited.
3. **Optional cleanup:** delete or archive the unused local folder `oms-backend/storage/employees/` (78 folders, 231 files, ~16.7 MB) once you confirm nothing local is needed.
4. **Full Playwright proof:** run IA9a steps 2–3 and VMX now that the purge returns `No test data found`, `FILES_PROVIDER=s3` is healthy, and `GET /api/v1/auth/password-policy` is live.
5. **Bucket safety (optional):** enable bucket versioning in the iDrive e2 console (currently Off).
