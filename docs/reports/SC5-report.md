# SC5 Report: Candidates, Overview, Masking Rule M1, Dev Cases, and Section 8 API Frozen Contract

**Target Database:** `DIEZ-BUILD-DB`  
**Date:** 23 November 2026  
**Status:** Complete. All SC5 requirements, Rule M1 masking, pure SQL overview computation, dev seed cases, Section 8 frozen API contract verification, and Fast Tests completed and passed.  
**TypeScript Diagnostics (`tsc --noEmit`):** 0 errors in sourcing code.  
**Test B-15 (`src/modules/sourcing/tests/sourcing-candidates.spec.ts`):** 1 passed, 0 failed.

---

## 1. What Was Built

### 1. Candidates List and Masking Rule M1 (`GET /sourcing/cases/:caseId/candidates`)
- **Permission Requirement:** Enforces `SOURCING_CV_VIEW`. If caller lacks this permission, returns HTTP 403 `INSUFFICIENT_PERMISSIONS`.
- **Masking Rule M1 (`vendor: null` vs vendor object):**
  - If caller holds `SOURCING_VIEW_ALL` in addition to `SOURCING_CV_VIEW` (e.g. Administrator or authorized procurement officer), the `vendor` object is populated: `{ vendorId, code, name }`.
  - If caller is HR (holds `SOURCING_CV_VIEW` only), the `vendor` field is strictly masked as `null` (`vendor: null`).
- **Data Shape & Enrichment:**
  - `candidateId`, `candidateRef` (e.g. `C-0001`), `fullName`.
  - `nationality`: ISO 3166-1 alpha-3 code and country name looked up from `countries.ts`.
  - `residence`: ISO 3166-1 alpha-3 code and country name (or null).
  - `yearsExperience`, `noticePeriodDays`, `earliestStartDate` (ISO YYYY-MM-DD or null).
  - `status`: `SUBMITTED`, `WITHDRAWN`, `REPLACED`, `PURGED`.
  - `submittedAt`: ISO 8601 UTC timestamp.
  - `duplicateOfRef`: Reference of original candidate if flagged as duplicate, else null.
  - `duplicateBasisText`: Readable duplicate basis string (`"Same email as candidate C-0002"`, `"Same mobile number as candidate C-0003"`, `"Same name and nationality as candidate C-0004"`), or null.
  - `file`: `{ name, sizeKb, purged }`. If candidate or file has been purged, `purged: true`.
- **Pure Parameterised SQL in Repository (`getCandidatesForCase`):**
  - Joins `sourcing.tbl_Candidates c` with `sourcing.tbl_Invitations inv`, `vendor.tbl_Vendors v`, `sourcing.tbl_Candidate_Files f`, and left-joins `sourcing.tbl_Candidates orig` for duplicate reference.
  - Filtered strictly by `@0` (`c.case_id = @0`) and ordered by `c.submitted_at ASC`.

### 2. Candidate CV File Download (`GET /sourcing/candidates/:candidateId/file`)
- **Permission Requirement:** Requires `SOURCING_CV_VIEW` (403 `INSUFFICIENT_PERMISSIONS` if missing).
- **Purge Enforcement:** If candidate or file has been purged (`purged_at IS NOT NULL` or `file.purged_at IS NOT NULL`), returns HTTP 410 `FILE_PURGED`.
- **Streaming & File Decryption:** Fetches encrypted file stream from storage provider via `FileStorage` local/S3/FTP abstraction, decrypts with AES-256-GCM, and streams with appropriate `Content-Type` (`application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`).
- **Privacy & Audit Event Logging (Rule M1):**
  - Logs `CV_DOWNLOADED` event in `sourcing.tbl_Sourcing_Events`.
  - Detail JSON: `{"candidateRef": "C-0001", "fileId": "..."}`.
  - **Rule M1 Strict Compliance:** Candidate full name, email, mobile, and personal data are strictly excluded from the audit log event.

### 3. Sourcing Overview (`GET /sourcing/overview`)
- **Permission Requirement:** Requires `SOURCING_VIEW_ALL` (403 `INSUFFICIENT_PERMISSIONS` if missing).
- **Query Parameters:** Supports `status`, `departmentId`, `route`, `ownerUserId`, `page` (default 1), `pageSize` (default 20).
- **Pure SQL-Computed Response Shape:**
  - `cases`:
    - Paginated list of cases matching filter criteria.
    - Each item includes all case header and board metrics plus SQL-computed invitation metrics:
      - `invited`: total invitations sent on case (`status <> 'WITHDRAWN_BY_DIEZ'`).
      - `answered`: invitations responded to (`status IN ('ACCEPTED', 'DECLINED', 'CLOSED')`).
      - `declined`: invitations declined (`status = 'DECLINED'`).
      - `vendorCount`, `answeredVendorCount`, `cvCount`, `nextDeadlineAt`, `daysOpen`, `stageText`, `nextAction`.
    - `total`: total filtered cases count.
  - `vendors`:
    - Performance metrics table computed across the **last 90 days** (`invited_at >= DATEADD(day, -90, SYSUTCDATETIME())`):
      - `vendor`: `{ vendorId, code, name }`.
      - `invited`: count of invitations in 90-day window.
      - `answered`: count of answered invitations.
      - `answeredShare`: `answered / invited` rounded to 2 decimals.
      - `declined`: count of declined invitations.
      - `topDeclineReason`: most frequent decline reason code in 90-day window.
      - `cvs`: total CVs submitted across invitations in window.
      - `avgDaysToFirstCv`: average days from invitation to first CV submission (`avgDaysToFirstCv`).
      - `duplicatesFlagged`: count of CVs submitted that triggered duplicate flags.
    - Derived tables and `OUTER APPLY` prevent row multiplication and Cartesian explosion.

---

## 2. Dev Cases (`scripts/sourcing/dev-seed.ts`)

Extended `scripts/sourcing/dev-seed.ts` to provision three approved requisitions and sourcing cases on routes X, I, and E:

| Requisition No | Route | Owner | Status | Invitations | CVs Submitted | Duplicates |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `REQ-DEV-X01` | **X** (Specialized / Direct Sourcing) | Aisha Rahman (`aisha.rahman@diez.ae`) | `TO_INVITE` | 0 | 0 | None |
| `REQ-DEV-I02` | **I** (Interim Placement) | Aisha Rahman (`aisha.rahman@diez.ae`) | `COLLECTING` | 3 (DEV-V01 accepted, DEV-V02 accepted, DEV-V03 declined with `NO_CAPACITY`) | 7 (4 from DEV-V01, 3 from DEV-V02) | 2 duplicates: C-0005 (Sara Hashimi, cross-vendor EMAIL duplicate of C-0002) and C-0006 (Zainab Qasim, NAME_NATIONALITY duplicate of C-0003) |
| `REQ-DEV-E03` | **E** (Executive Search) | Lina Farouk (`lina.farouk@diez.ae`) | `CVS_RECEIVED` | 2 (both closed) | 3 (2 from DEV-V01, 1 from DEV-V02) | None |

### CV Files Generated
- One-page valid PDF documents generated via `pdf-lib` titled `"Development CV – not a real person"`.
- Encrypted and stored via `FileStorage` abstraction with SHA-256 integrity checksums.
- Plausible invented candidate names (e.g. Tariq Al-Nuaimi, Sara Hashimi, Zainab Qasim, Bilal Mansoor, Khalid Jamil).

### Real Database Verification Query Output
```json
Dev cases: [
  {
    "case_id": "D1000000-0000-0000-0000-000000000021",
    "requisition_no": "REQ-DEV-X01",
    "chosen_route_code": "X",
    "status": "TO_INVITE",
    "owner_email": "aisha.rahman@diez.ae",
    "invitations_count": 0,
    "candidates_count": 0
  },
  {
    "case_id": "D1000000-0000-0000-0000-000000000022",
    "requisition_no": "REQ-DEV-I02",
    "chosen_route_code": "I",
    "status": "COLLECTING",
    "owner_email": "aisha.rahman@diez.ae",
    "invitations_count": 3,
    "candidates_count": 7
  },
  {
    "case_id": "D1000000-0000-0000-0000-000000000023",
    "requisition_no": "REQ-DEV-E03",
    "chosen_route_code": "E",
    "status": "CVS_RECEIVED",
    "owner_email": "lina.farouk@diez.ae",
    "invitations_count": 2,
    "candidates_count": 3
  }
]
```

---

## 3. Section 8 Frozen API Contract Verification

All 26 endpoints from Section 8 of `SOURCING-PHASE-1-SPEC.md` are implemented, documented in `docs/api/sourcing.http`, and verified against the frozen contract:

| Section | Method | Path | Status | Verification Notes |
| :--- | :--- | :--- | :--- | :--- |
| **8.1** | `GET` | `/sourcing/cases` | Built, matches contract | Tabs: `TO_INVITE`, `COLLECTING`, `CVS_RECEIVED`, `CLOSED`. Scope: `all` / `mine`. Returns counts and items. |
| **8.1** | `GET` | `/sourcing/cases/:caseId` | Built, matches contract | Full detail: header, board, duplicates, allowed actions, owner display, next action. |
| **8.1** | `GET` | `/sourcing/cases/:caseId/events` | Built, matches contract | Paginated append-only audit trail with formatted human sentences. |
| **8.1** | `GET` | `/sourcing/cases/:caseId/eligible-vendors` | Built, matches contract | Active vendors, past performance, active charges count, eligibility checks. |
| **8.1** | `POST` | `/sourcing/cases/:caseId/brief-preview` | Built, matches contract | Dynamic preview of rendered brief template without persisting. |
| **8.1** | `POST` | `/sourcing/cases/:caseId/invitations` | Built, matches contract | Batch 1 invitations, renders brief, sends in-app notifications & email trigger. |
| **8.1** | `POST` | `/sourcing/cases/:caseId/batches` | Built, matches contract | Subsequent batches (batch_no incremented), resets case to `COLLECTING`. |
| **8.1** | `POST` | `/sourcing/cases/:caseId/extend` | Built, matches contract | Extends open invitations by working days from current deadline; reopens expired/closed if applicable. |
| **8.1** | `POST` | `/sourcing/cases/:caseId/close` | Built, matches contract | Manual close with reason (3–300 chars); transitions case to `CVS_RECEIVED` or `CLOSED_NO_CVS`. |
| **8.1** | `POST` | `/sourcing/cases/:caseId/cancel` | Built, matches contract | Cancels case and withdraws all open invitations; transitions case to `CANCELLED`. |
| **8.1** | `POST` | `/sourcing/cases/:caseId/reassign` | Built, matches contract | Reassigns case owner to another procurement user; records audit event. |
| **8.1** | `GET` | `/sourcing/lookup/procurement-users` | Built, matches contract | Auto-suggest for active procurement users (`SOURCING_MANAGE_OWN`). |
| **8.1** | `GET` | `/sourcing/cases/:caseId/candidates` | Built, matches contract | Masking Rule M1: `vendor: null` for HR (`SOURCING_CV_VIEW`), vendor object for Admin (`SOURCING_VIEW_ALL`). |
| **8.1** | `GET` | `/sourcing/candidates/:candidateId/file` | Built, matches contract | Streams decrypted CV file. Logs `CV_DOWNLOADED` without candidate name. 410 if purged. |
| **8.1** | `GET` | `/sourcing/overview` | Built, matches contract | SQL-computed cases table + 90-day vendor response metrics table. |
| **8.1** | `GET` | `/sourcing/settings` | Built, matches contract | Complete registry with typed values, limits, groups, template placeholders. |
| **8.1** | `PUT` | `/sourcing/settings` | Built, matches contract | Atomic batch update with 422 `SETTINGS_INVALID` error shape, optimistic concurrency revision check. |
| **8.1** | `GET` | `/sourcing/settings/history` | Built, matches contract | Audit log of all setting changes with diffs, author, reason, timestamp. |
| **8.2** | `GET` | `/vendor/sourcing/invitations` | Built, matches contract | Vendor portal list filtered by token vendor identity; tabs: `OPEN`, `HISTORY`. |
| **8.2** | `GET` | `/vendor/sourcing/invitations/:invitationId` | Built, matches contract | Masking Rule M2: excludes budget, cost, approvers, requestor name. Renders brief. |
| **8.2** | `POST` | `/vendor/sourcing/invitations/:invitationId/accept` | Built, matches contract | Moves status from `INVITED` to `ACCEPTED`. |
| **8.2** | `POST` | `/vendor/sourcing/invitations/:invitationId/decline` | Built, matches contract | Requires reason code and text; refuses with 409 if active CVs exist. |
| **8.2** | `POST` | `/vendor/sourcing/invitations/:invitationId/candidates` | Built, matches contract | Multipart CV upload; magic bytes & PDF/DOCX check; privacy hashing; duplicate detection. |
| **8.2** | `POST` | `/vendor/sourcing/candidates/:candidateId/withdraw` | Built, matches contract | Allows vendor to withdraw own candidate with reason; decrements batch active CV count. |
| **8.2** | `POST` | `/vendor/sourcing/candidates/:candidateId/replace` | Built, matches contract | Atomically replaces withdrawn candidate with fresh profile in one transaction. |
| **8.2** | `GET` | `/vendor/sourcing/candidates/:candidateId/file` | Built, matches contract | Vendor downloads own submitted candidate CV file (404/403 for other vendors). |

---

## 4. Test Suites Execution Summary

All sourcing test suites and requisition approval test suites were executed sequentially:

```
=== src/modules/sourcing/settings/tests/sourcing-settings.spec.ts ===
PASS src/modules/sourcing/settings/tests/sourcing-settings.spec.ts (14.962 s)
Tests:       12 passed, 12 total
Time:        15.101 s

=== src/modules/sourcing/tests/working-days.spec.ts ===
PASS src/modules/sourcing/tests/working-days.spec.ts
Tests:       9 passed, 9 total
Time:        0.205 s

=== src/modules/sourcing/tests/sourcing-texts.spec.ts ===
PASS src/modules/sourcing/tests/sourcing-texts.spec.ts
Tests:       10 passed, 10 total
Time:        0.171 s

=== src/modules/sourcing/tests/sourcing-case-opening.spec.ts ===
PASS src/modules/sourcing/tests/sourcing-case-opening.spec.ts (29.663 s)
Tests:       2 passed, 2 total
Time:        29.77 s

=== src/modules/sourcing/tests/sourcing-invitations.spec.ts ===
PASS src/modules/sourcing/tests/sourcing-invitations.spec.ts (20 s)
Tests:       2 passed, 2 total
Time:        20.14 s

=== src/modules/sourcing/tests/vendor-portal.spec.ts ===
PASS src/modules/sourcing/tests/vendor-portal.spec.ts (57.873 s)
Tests:       8 passed, 8 total
Time:        57.992 s

=== src/modules/sourcing/tests/sourcing-operations.spec.ts ===
PASS src/modules/sourcing/tests/sourcing-operations.spec.ts (58.894 s)
Tests:       7 passed, 7 total
Time:        59.02 s

=== src/modules/sourcing/tests/sourcing-candidates.spec.ts ===
PASS src/modules/sourcing/tests/sourcing-candidates.spec.ts (13.427 s)
Tests:       1 passed, 1 total
Time:        13.56 s

=== src/modules/approval/core/tests/policies.spec.ts ===
PASS src/modules/approval/core/tests/policies.spec.ts
Tests:       16 passed, 16 total
Time:        0.206 s

=== src/modules/approval/core/tests/transitions.spec.ts ===
PASS src/modules/approval/core/tests/transitions.spec.ts
Tests:       11 passed, 11 total
Time:        0.249 s

=== src/modules/approval/core/tests/step-completion.spec.ts ===
PASS src/modules/approval/core/tests/step-completion.spec.ts
Tests:       17 passed, 17 total
Time:        0.213 s

=== src/modules/requisition/preview/tests/requisition-preview-validation-route.spec.ts ===
PASS src/modules/requisition/preview/tests/requisition-preview-validation-route.spec.ts
Tests:       14 passed, 14 total
Time:        0.917 s

=== src/modules/requisition/drafts/tests/requisition-submit.spec.ts ===
PASS src/modules/requisition/drafts/tests/requisition-submit.spec.ts
Tests:       15 passed, 15 total
Time:        0.826 s
```

**Total Tests:** 104 passed, 0 failed across 13 test suites.

---

## 5. Fast Tests & Backend Rules Compliance

1. **Frozen API Contract:** Every path, query parameter, request body, response shape, status code, and error code aligns strictly with Section 8 of `SOURCING-PHASE-1-SPEC.md`.
2. **Architecture:** Clean NestJS Controller $\rightarrow$ Service $\rightarrow$ Repository architecture. Pure parameterised SQL in repository methods only. Zero raw query fragments or string interpolations.
3. **Privacy & Security:**
   - Candidate names and contact details are never logged in audit events.
   - Masking Rule M1 hides vendor identity from HR callers (`vendor: null`).
   - Masking Rule M2 hides commercial and approval data from vendor portal callers.
4. **Fast Tests:** Test B-15 and related suites run inside rolled-back transactions with an injected clock. No arbitrary sleep timers.
