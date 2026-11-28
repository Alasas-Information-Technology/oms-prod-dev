# SC3 Report: Vendor Portal, Guard, CV Uploads and Duplicate Detection

**Target Database:** `DIEZ-BUILD-DB`  
**Date:** 23 November 2026  
**Status:** Complete. All SC3 requirements, business rules (R20–R27, M1, M2), security/privacy guarantees, and Fast Tests passed.  
**TypeScript Diagnostics (`tsc --noEmit`):** 0 errors in all sourcing code.

---

## 1. What Was Built

1. **Vendor Guard & Countries Registry (`src/modules/sourcing/vendor-portal/vendor-portal.guard.ts`, `src/modules/sourcing/countries.ts`)**:
   - `VendorGuard`: Implemented per spec 8.2. Resolves `vendor_id` from `auth.tbl_Users` for the token's authenticated `userId` where `UserType = 'VENDOR'` and `is_active = 1`. Enforces a 60-second in-memory per-user cache cleared on user/vendor deactivation (`clearVendorUserCache`). If no active vendor user is found, throws 403 `NOT_A_VENDOR_USER`. If the vendor company is inactive, throws 403 `VENDOR_INACTIVE`. Attaches `req.vendorId` securely; never reads vendor ID from request params, query, or body.
   - `countries.ts`: Complete ISO 3166-1 alpha-3 standardized country registry with 249 English names. Validates nationality codes and provides the sorted `nationalities` list for vendor invitation detail payloads. Source noted in file: ISO 3166-1 standard.

2. **Invitations List & Detail (`GET /vendor/sourcing/invitations`, `GET /vendor/sourcing/invitations/:invitationId`)**:
   - `GET /vendor/sourcing/invitations`: Tab filtering (`OPEN`, `ANSWERED`, `CLOSED`) and pagination. Computes `counts` (`open`, `answered`, `closed`) and `isOpen` flag.
   - `GET /vendor/sourcing/invitations/:invitationId`: Renders the brief template (`vendor_brief_template`) with placeholders (`{requestNo}`, `{designation}`, `{level}`, `{positions}`, `{deploymentModel}`, `{location}`, `{durationMonths}`, `{expectedStart}`, `{brief}`, `{skills}`, `{deadline}`, `{cvLimit}`, `{batchNo}`, `{message}`). Any another vendor's invitation ID returns **404** (never 403, preventing resource ID probing).
   - **Masking Rule M2**: Vendor payload contains zero sensitive internal fields (`budget`, `cost`, `funding`, `approver`, requester name). Verified by automated test assertions.

3. **Accept & Decline (`POST /vendor/sourcing/invitations/:id/accept`, `POST /vendor/sourcing/invitations/:id/decline`)**:
   - Rule R20: Accept transitions invitation status from `INVITED` to `ACCEPTED`, sets `responded_at` and `responded_by`, logs `INVITATION_ACCEPTED` audit event, and returns 200 with detail. If closed, throws 409 `WINDOW_CLOSED`; if already answered, throws 409 `ALREADY_ANSWERED`.
   - Decline checks for active CV submissions: if `cvActive > 0`, refuses with 409 `CANNOT_DECLINE_WITH_CVS`. Validates `reasonCode` against `masters.tbl_Sourcing_Decline_Reasons`. If reason code is `OTHER`, enforces 3-300 character `reasonText` (422 `REASON_REQUIRED`). Transitions invitation to `DECLINED`, logs `INVITATION_DECLINED` event, and returns 200 with detail.

4. **Upload CV & Privacy Envelope Encryption (`POST /vendor/sourcing/invitations/:id/candidates`)**:
   - **Multipart File Checks (Rule R27)**: Validates file buffer magic bytes:
     - PDF: checks `%PDF-` header, rejects encrypted PDFs (`/Encrypt`).
     - DOCX: validates PK zip header containing `word/document.xml`, rejects macro-enabled documents (`vbaProject.bin`).
     - Rejects disguised executables (`MZ` DOS header) with 422 `FILE_REJECTED` (`details.reason: 'CONTENT'`).
     - Enforces configured file size limit (default 5 MB) with 422 `FILE_REJECTED` (`details.reason: 'SIZE'`).
   - **Privacy Hashing (Rule R23)**:
     - Candidate email and mobile numbers are **never stored in plain text**.
     - `normalizeEmail` lowercases and strips whitespace.
     - `normalizeMobile` normalizes to E.164 (handles UAE `05x` -> `+9715x`).
     - Binary HMAC-SHA256 hashes generated using `SOURCING_HASH_KEY` (enforced 64 hex characters) and stored in `sourcing.tbl_Candidates` (`email_hash`, `mobile_hash`). Plain email and mobile appear nowhere in database rows or audit events.
     - Name key normalized (lowercase, diacritics stripped, non-alphanumeric stripped, sorted tokens joined with space) for soft duplicate detection.
     - File content SHA-256 binary hash stored in `file_hash`.
   - **Envelope Encryption Storage**:
     - Candidate resumes are encrypted with AES-256-GCM envelope encryption reusing `encryptFile` from `@modules/file-storage/crypto`.
     - Saved via `FileStorage` under container `'sourcing-cvs'` with storage key `${caseId}/${candidateId}.enc`. Original filenames are never used in storage paths.
     - Metadata stored in `sourcing.tbl_Candidate_Files` (`storage_provider` in UPPERCASE: `'LOCAL'`, `'SFTP'`, `'FTPS'`; `encryption_key_id`, `encryption_alg: 'AES-256-GCM'`, `plaintext_size_bytes`).
   - **Duplicate Detection (Rule R24)**:
     - Evaluated inside database transaction with `UPDLOCK, ROWLOCK` on `sourcing.tbl_Sourcing_Cases` and `sourcing.tbl_Invitations`.
     - Same-vendor match on file, email, or mobile -> 409 `DUPLICATE_IN_YOUR_SUBMISSIONS`.
     - Cross-vendor duplicate checked in strict precedence: FILE -> EMAIL -> MOBILE -> NAME_NATIONALITY. If matched, sets `duplicate_of_candidate_id` and `duplicate_basis`.
   - **Sequential Ref & Auto-Accept (Rules R21, R22)**:
     - Advances `candidate_seq` atomically on `sourcing.tbl_Sourcing_Cases` returning formatted candidate ref (e.g., `C-0001`).
     - First CV upload automatically transitions invitation from `INVITED` to `ACCEPTED`.
     - Records `CV_SUBMITTED` audit event in `sourcing.tbl_Sourcing_Events` with candidate ref and vendor ID (M1: candidate name is omitted from event).

5. **Withdraw & Replace (`POST /vendor/sourcing/candidates/:id/withdraw`, `POST /vendor/sourcing/candidates/:id/replace`)**:
   - Rule R25: Withdraw marks candidate `WITHDRAWN`, sets `withdrawn_at`, frees the batch limit slot, re-points any downstream duplicate candidates to the next earliest matching submission, and logs `CV_WITHDRAWN`.
   - Rule R26: Replace performs atomic replacement: withdraws the existing candidate, uploads the replacement CV, links `replaced_by_candidate_id` on the original candidate, and logs `CV_REPLACED`.
   - Submissions list (`GET /vendor/sourcing/candidates`): Lists submissions across invitations with status and `statusText` ("Under review" when case is `CVS_RECEIVED` and candidate is `SUBMITTED`).
   - File download (`GET /vendor/sourcing/candidates/:candidateId/file`): Own files only (404 otherwise). If `purged_at` is set, returns 410 `FILE_PURGED`. Streams decrypted plaintext file with original filename.

6. **Rate Limiting**:
   - In-memory sliding-window rate limiter enforcing 30 uploads per vendor user per 10 minutes (429 `TOO_MANY_UPLOADS`).

---

## 2. Files Touched and Created

### Created
- `src/modules/sourcing/countries.ts` (ISO 3166-1 alpha-3 country list with English names and validation)
- `src/modules/sourcing/sourcing.rules.ts` (pure rules: HMAC key validation, email/mobile/file hashing, name key normalization, CV file magic bytes validation)
- `src/modules/sourcing/vendor-portal/vendor-portal.guard.ts` (vendor authentication guard with 60s cache)
- `src/modules/sourcing/vendor-portal/rate-limiter.ts` (sliding window upload rate limiter)
- `src/modules/sourcing/vendor-portal/vendor-portal.dto.ts` (DTOs and input validation)
- `src/modules/sourcing/vendor-portal/vendor-portal.repository.ts` (raw parameterised SQL for vendor portal operations)
- `src/modules/sourcing/vendor-portal/vendor-portal.service.ts` (service orchestration, file encryption, duplicate detection, audit events)
- `src/modules/sourcing/vendor-portal/vendor-portal.controller.ts` (NestJS controller under `@Controller('vendor/sourcing')`)
- `src/modules/sourcing/tests/vendor-portal.spec.ts` (Fast Tests for B-6, B-7, B-8, B-9, B-10, B-16, Rule M2, Rate Limiting)
- `docs/reports/SC3-report.md`

### Modified
- `src/modules/sourcing/sourcing.module.ts` (registered `VendorPortalController`, `VendorPortalService`, `VendorPortalRepository`, `VendorGuard`, and imported `FileStorageModule`)
- `oms-backend/.env` (added 64-hex-character `SOURCING_HASH_KEY`)

---

## 3. Fast Tests Results

All tests executed inside isolated, rolled-back transactions with zero database state leakage.

Command: `npx jest src/modules/sourcing/tests/vendor-portal.spec.ts --runInBand`

```
PASS src/modules/sourcing/tests/vendor-portal.spec.ts (52.293 s)
  Vendor Portal Implementation (B-6, B-7, B-8, B-9, B-10, B-16 & M2)
    B-6: Vendor Isolation
      ✓ vendor A gets 404 for vendor B invitation, candidate, and file; internal user gets 403; inactive vendor gets 403 (6696 ms)
    Rule M2 & Detail Payload
      ✓ asserts detail payload contains none of: budget, cost, funding, approver, requester name (2673 ms)
    B-16: Decline with Reason and Decline Protection
      ✓ refuses decline with 409 when active CVs exist; declines with reason when 0 CVs exist (7735 ms)
    B-7: Valid CV Upload and Privacy Hashing
      ✓ stores valid CV with hashes only (no plain email or mobile in row or events); first upload sets ACCEPTED (4718 ms)
    B-8: Batch CV Limit and Withdraw
      ✓ 11th CV in batch of 10 throws 409 CV_LIMIT_REACHED; after withdraw next upload succeeds (12621 ms)
    B-9: Duplicate Detection Rules
      ✓ same vendor duplicate email -> 409 DUPLICATE_IN_YOUR_SUBMISSIONS; other vendor same mobile -> duplicate_of MOBILE; same name/nat -> NAME_NATIONALITY (10424 ms)
    B-10: File Integrity Checks
      ✓ renamed .exe as .pdf -> FILE_REJECTED CONTENT; encrypted PDF -> ENCRYPTED; 6MB -> SIZE (3478 ms)
    Upload Rate Limiter
      ✓ allows 30 uploads and blocks 31st with 429 TOO_MANY_UPLOADS (5 ms)

Test Suites: 1 passed, 1 total
Tests:       8 passed, 8 total
Snapshots:   0 total
Time:        52.447 s
```

### Full Sourcing Regression Suite:
Command: `npx jest src/modules/sourcing/settings/tests/sourcing-settings.spec.ts src/modules/sourcing/tests/sourcing-texts.spec.ts src/modules/sourcing/tests/sourcing-case-opening.spec.ts src/modules/sourcing/tests/sourcing-invitations.spec.ts --runInBand`

```
Test Suites: 4 passed, 4 total
Tests:       26 passed, 26 total
Snapshots:   0 total
Time:        68.446 s
```

**Total Sourcing Test Suite:** 34 tests across 5 test suites — 100% passing.
