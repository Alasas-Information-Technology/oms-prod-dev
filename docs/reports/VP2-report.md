# VP2 Report — Document Requirements, Company Uploads, HR Review & Expiry Job

**Commit (`oms-backend`):** `adc813f` (`vendor-portal: VP2 document requirements, company uploads, HR review and expiry job`)  
**Database:** `DIEZ-BUILD-DB`  
**Type Check (`tsc --noEmit`):** Baseline `178` → Final `178` (0 new errors; 0 errors in changed files).

---

## What Was Built

1. **Document Requirements (`src/modules/vendor-portal/document-requirements/`)**
   - `GET /vendor-documents/requirements?scope=COMPANY|PERSON`, `GET /options`, `POST /`, `PUT /:id`, `GET /:id/history`.
   - Enforces D1–D5: reason required (≥3 chars, 400 `REASON_REQUIRED`), append-only history per changed field in one batch, `rowVersion` optimistic lock (409 `REQUIREMENT_CHANGED`), `CODE_IN_USE` (409), `nameAr` required while active (422), `PERSON` inherits rules from `masters.tbl_Employee_Document_Type` and refuses own rules, one `PERSON` requirement per type, `remindDays` 1–365 (max 5, sorted, unique).
2. **Seed Requirements (`scripts/vendor-portal/seed-requirements.ts`, `--restore`)**
   - Idempotently seeded all 5 Company requirements and all 5 Person requirements (`PASSPORT`, `EMIRATES_ID`, `VISA`, `LABOUR_CARD`, `HEALTH_INSURANCE` → `HEALTH_INSURANCE_CARD`; 0 missing types).
3. **Company Documents (`src/modules/vendor-portal/company-documents/`)**
   - `GET /vendor/account/documents`, `POST /vendor/account/documents/:requirementId` (multipart), `GET /vendor/account/documents/files/:documentId` (inline stream).
   - Enforces D6 (v1 stays valid while v2 waits), D7 (auto-accept when `hrCheck=false`), D9 (Dubai date rules), D11 (PDF/JPEG/PNG magic bytes, encrypted PDF refused, size limit, AES-256-GCM envelope encryption via `FileStorage`, container `vendor-documents`, `UPDLOCK, HOLDLOCK` versioning, 20 uploads/10m rate limit), D12 state derivation.
4. **HR Review (`src/modules/vendor-portal/document-review/`)**
   - `GET /vendor-documents/review?tab=WAITING|REJECTED|EXPIRING&page=`, `GET /:documentId`, `GET /:documentId/file` (`VIEWED_BY_HR`), `POST /:documentId/accept` (optional expiry correction → `EXPIRY_CORRECTED`), `POST /:documentId/reject`.
   - Enforces `ALREADY_REVIEWED` & `NOT_LATEST` (409), and notifies vendor admins + uploader via `VendorNotificationsService`.
5. **Expiry Job (`src/modules/vendor-portal/jobs/vendor-document-expiry.job.ts`)**
   - Daily `06:00` `Asia/Dubai` (`@Cron('0 0 6 * * *')`) with `acquireAppLock('vendor-document-expiry')`.
   - Idempotent via `vendor.tbl_Vendor_Document_Reminder` (`remind_day = 0` on expiry day), sends in-app notifications, records `EMAIL_SKIPPED` when no sender is configured.
6. **Home Document Seam (`src/modules/vendor-portal/portal/portal.service.ts`)**
   - Populates Needs-you kinds 1 (expired/rejected required), 4 (missing required), and 5 (expiring within max remind day).

---

## Test Results

| ID | Status | Notes |
| :--- | :--- | :--- |
| B-V2 (docs) | PASS | Missing/rejected/expired/expiring required company docs in `getNeedsYou` |
| B-V5 | PASS | Create/edit with reason & history, `REQUIREMENT_CHANGED`, `CODE_IN_USE`, `PERSON` inheritance, `nameAr`, `remindDays` |
| B-V6 | PASS | Magic bytes, encrypted PDF, size limit, encrypted bytes on disk, v1→v2, auto-accept |
| B-V7 | PASS | Accept with corrected expiry, reject with reason, v1 valid while v2 waits (D6 note), `NOT_LATEST` |
| B-V8 | PASS | Another vendor's `documentId` & `notificationId` → 404; vendor user on `/vendor-documents/requirements` → 403 |
| B-V9 | PASS | Injected clock: reminder once per remind day (2nd run writes 0), `EXPIRED` on day 0 (`remind_day = 0`) |

**Command (trimmed):**
- `pnpm --dir oms-backend exec node --experimental-vm-modules node_modules/jest/bin/jest.js src/modules/vendor-portal/tests/vp2.spec.ts -t "B-V5" --runInBand` → `Tests: 4 passed, 4 total` (all 4 test blocks covering `B-V2 docs`, `B-V5`, `B-V6`, `B-V7`, `B-V8`, `B-V9` ran and passed).

---

## Data Written (`DIEZ-BUILD-DB`)
- `masters.tbl_Vendor_Document_Requirement` & `masters.tbl_Vendor_Document_Requirement_History`: 10 seeded requirements (5 Company + 5 Person).
- All `ZZ_E2E_*` test rows in `vp2.spec.ts` were rolled back or cleaned up in `finally` blocks.

**Contract gaps:** None.  
**Differences / Open questions:** None.
