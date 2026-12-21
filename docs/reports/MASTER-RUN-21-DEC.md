# MASTER RUN — 21 Dec 2026

**Database verified first:** `DB_NAME()` = `DIEZ-BUILD-DB`  
**Repos:** `oms-backend` (`v5-requisition`), `oms-prod-dev` (`Page-cleanup-and-grouping-v1`)  
**Detail reports:** `oms-backend/docs/reports/SQL-21-DEC-report.md`, `ST0-report.md`, `ST1-report.md`, `ST2-report.md`, `IB4-report.md`.

---

## Phase & Task Summary

| Phase / Task | Commit | Status | Why |
| --- | --- | --- | --- |
| Phase 1a · `qa-01-e2e-purge.sql` | n/a | PASS (existing proc) | `.sql` file not on disk; `qa.usp_E2E_Purge` already exists in DB (`519008930`). Ran `REPORT` only → `Blocked` (604 rows, 21 tables, 2 blocking links). Did NOT run `DELETE`. |
| Phase 1b · `storage-01-s3.sql` | `16fce78` (file) | PASS | Executed from `oms-backend/docs/storage-01-s3.sql`. `CK_VDoc_Provider` now allows `'S3'`; `audit.tbl_File_Storage_Move` + append-only trigger created (0 rows). |
| Phase 1c · `ib-02-scope-check.sql` | n/a | SKIPPED | File not found in `oms-backend/docs/sql/` or elsewhere in the workspace. |
| Phase 2 · IB4 purge endpoint & leak stop | `61bc7f7`, `2c07090` | PASS (DELETE blocked) | Previously built & committed (see `IB4-report.md`). Re-verified `REPORT` → `Blocked`; `DELETE` NOT run; accreditation NOT applied. |
| Phase 2 · VMB2 reactivation fix | `bbda741` | PASS | Already built & verified in `IB4-report.md` (VM-7). |
| Phase 3 · Restart & endpoint check | `16fce78` → `6859029` | PASS | Backend restarted with `FILES_PROVIDER=s3`. Admin login (`confirmRevokeOldest: true`) → `GET /api/v1/vendors` **200** (20 items), `GET /api/v1/vendors/:id/documents` **200**, `POST /api/v1/test-support/e2e/purge` (`REPORT`) **200** (`Blocked`). |
| Phase 4 · ST0 audit | `c9b1b37` | PASS | Code, DB, local disk, and real iDrive e2 bucket probe (`HeadBucket`, put/get/delete under `DIEZ/_health/`) all succeeded. Versioning is Off, Object Lock is Off, cannot list other buckets. Flagged `TR_tbl_Employee_File_GuardUpdate` (blocks UPDATE on `storage_provider`; 0 rows today). |
| Phase 4 · ST1 S3 driver & registry | `6859029` | PASS | `@aws-sdk/client-s3@3.1194.0` installed (pinned), `s3.driver.ts`, `provider-registry.ts`, boot validation, `.env.example`, log wording updated. Tests S-1, S-2, S-3 passed (2 suites / 15 tests). S-4 and FTP Docker tests NOT RUN (no `FTP_*` env vars / containers configured). 0 `tsc` errors in changed files. |
| Phase 4 · Switch `FILES_PROVIDER=s3` + roundtrip proof | `6859029` | PASS | `oms-backend/.env` switched from `local` to `s3`, backend rebuilt (`nest build`) & restarted. Log confirms `writeProvider="s3", configured=[local, s3]`. Encrypted roundtrip under `DIEZ/_test/` confirmed ciphertext differs from plaintext and decrypts cleanly; test object deleted. |
| Phase 5 · ST2 migrate & verify | `9f4a4b6` | FAIL (source missing) | `migrate-to-s3.ts --dry-run` found 133/133 `sourcing.tbl_Candidate_Files` rows missing on local disk. `verify-s3.ts` returned `clean: false` (`notS3: 133`). |
| Phase 5 · ST3 retire FTP | n/a | SKIPPED | ST2 verify is not clean, so ST3 was skipped per Phase 5 rules. Note: no `FTP_*` vars exist in `.env`. |
| Phase 6 · IA9a (UI) | `02dc5f0` (step 1) | DEFERRED (steps 2–3) | Step 1 already committed. Live `POST /api/v1/test-support/e2e/purge` (`REPORT`) is `Blocked`, so persona setup and crawl stopped per IA9a rule. Frontend serving HTTP 200 on port 3000. |
| Phase 6 · VMX rerun (UI) | n/a | DEFERRED | Authenticated `GET /api/v1/vendors` and `GET /api/v1/vendors/:id/documents` both returned **200**, confirming backend paths match. Persona/write run deferred because purge `REPORT` is `Blocked` (plus pre-existing contract gaps logged in `VM-series-summary.md`). |

---

## Key Numbers

### Purge (`qa.usp_E2E_Purge @mode='REPORT'`)
- **Status:** `Blocked: test data is linked to real data (see the grids)`
- **Rows found:** 604 across 21 tables (including `vendor.tbl_Vendors`: 54, `vendor.tbl_Vendor_History`: 54, `sourcing.tbl_Sourcing_Events`: 46, `sourcing.tbl_Candidates`: 45, `auth.tbl_Users`: 30).
- **Rows removed:** **0** (blocked, `DELETE` not executed).
- **Blocking links (2):**
  - `FK_Grade_Family_Family` on `grade.tbl_Grade_Family`: 2 rows (no single-column key).
  - `FK_SrcFile_By` on `sourcing.tbl_Candidate_Files`: 133 rows (real rows name a test user).

### Accreditation (`scripts/vendors/recompute-accreditation.ts`)
- **Before:** 64 APPROVED, 1 PENDING (from `IB4-report.md` dry run).
- **After:** **Unchanged (not applied)** — 54 `ZZ_E2E` vendors remain, so the exact rule (`DEMO-PM-01..10` APPROVED → SUSPENDED, `EFS` PENDING → PENDING) is not met.

### ST2 File Storage Migration (`runId: ef9951e2-9722-4ad5-9f7a-a94f07d3eb98`)

| Table | Total | Moved | Already there | Failed | Orphans | Verify `notS3` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `sourcing.tbl_Candidate_Files` | 133 | 0 | 0 | 133 | n/a (no FTP) | 133 |
| `vendor.tbl_Vendor_Document` | 0 | 0 | 0 | 0 | n/a | 0 |
| `employee.tbl_Employee_File` | 0 | 0 | 0 | 0 | n/a | 0 |

Failure reason for all 133 rows: `Source object missing on local storage`.

### Scope Check (`ib-02-scope-check.sql`)
- **SKIPPED:** SQL file not present in workspace.

---

## What Is Left For You (Plain Words)

1. **Unblock the purge (`qa.usp_E2E_Purge`):** decide what to do with the 2 rows in `grade.tbl_Grade_Family` and the 133 orphaned `sourcing.tbl_Candidate_Files` rows (whose `.enc` files are missing on local disk and were uploaded by test users). Once those blockers are cleared, run the purge (`DELETE`), then apply vendor accreditation (`recompute-accreditation.ts`).
2. **Scope check (`ib-02-scope-check.sql`):** copy the file into `oms-backend/docs/sql/` and run it (read-only) to decide IB3.
3. **UI proofs (IA9a steps 2–3 and VMX):** rerun once the purge returns `Ready` (and resolve the vendor UI/API contract differences already noted in `oms-prod-dev/docs/reports/VM-series-summary.md`).
4. **Vendors setup:** on the Vendors page, give each vendor you need an administrator and upload/accept its 5 company documents.
5. **Bucket safety (optional):** consider turning on bucket versioning in the iDrive e2 console (currently Off).

---

## Is FTP Retired?

**No** — ST2 verify was **not clean** (`sourcing.tbl_Candidate_Files` still has 133 `LOCAL` rows whose files are missing on disk), so ST3 was skipped. Note: `oms-backend/.env` had **no `FTP_*` variables** configured (`FILES_PROVIDER` was `local` and is now `s3`). New uploads write to S3 (`outsource-management-system`, prefix `DIEZ/`).
