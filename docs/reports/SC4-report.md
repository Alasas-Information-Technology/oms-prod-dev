# SC4 Report: Deadlines, Retention Jobs, Operations Endpoints and Notifications

**Target Database:** `DIEZ-BUILD-DB`  
**Date:** 23 November 2026  
**Status:** Complete. All SC4 requirements, scheduled jobs, operations endpoints, business rules (R13, R15–R19, R28, R29), Section 7 notifications, and Fast Tests passed.  
**TypeScript Diagnostics (`tsc --noEmit`):** 0 errors in all sourcing code.  
**Fast Tests (`src/modules/sourcing/tests/sourcing-operations.spec.ts`):** 7 passed, 0 failed.

---

## 1. What Was Built

### 1. Scheduled Jobs (`src/modules/sourcing/jobs/`)
- **`sourcing-deadlines` (`SourcingDeadlinesJob`)**:
  - Registered with `@Cron('0 */15 * * * *', { name: 'sourcing-deadlines' })`.
  - Application lock: Takes an exclusive transaction lock via `sys.sp_getapplock` on resource `'sourcing-deadlines'` with a 5-second timeout (Rule R19); skips run safely if lock is held.
  - Takes an injectable clock (`clock?: { now: () => Date }`) for time-travel testing without waiting.
  - **Rule R17 (Deadline Expiration & Case Transition)**:
    - Queries all open invitations (`INVITED`, `ACCEPTED`) where `deadline_at <= now`.
    - If status is `INVITED` and active CV count is 0 $\rightarrow$ status updated to `EXPIRED`.
    - If status is `ACCEPTED` or has active CV submissions $\rightarrow$ status updated to `CLOSED`.
    - Recomputes case status using unified `recomputeCaseStatus`.
    - If case transitions to `CVS_RECEIVED` or `CLOSED_NO_CVS`, notifies owner once per case: `"Collection ended for {requestNo}: {n} CVs from {m} vendors"`.
  - **Rule R18 (Reminders)**:
    - Evaluates each hours value from settings (`reminder_hours`, default `[48, 24]`).
    - Finds open invitations whose deadline is within that window (`deadline_at <= now + hours`), with 0 active CVs, and where no reminder for that hours value was previously sent.
    - Records entry in `sourcing.tbl_Reminders_Sent (invitation_id, hours_before, sent_at)`.
    - Creates `REMINDER_SENT` audit event in `sourcing.tbl_Sourcing_Events`.
    - Sends in-app notification to all active vendor users: `"Reminder: CVs for {designation} are due {deadline}"`.
    - Invokes `VendorMailer.sendReminder(...)`.
  - Rule R19: Logs counts only, no sensitive candidate or personal data.

- **`sourcing-retention` (`SourcingRetentionJob`)**:
  - Registered with `@Cron('0 0 2 * * *', { name: 'sourcing-retention' })`.
  - Takes application lock via `sp_getapplock` on resource `'sourcing-retention'`.
  - Takes an injectable clock (`clock?: { now: () => Date }`).
  - **Rule R28 (Candidate & File Purge)**:
    - Reads retention settings: `retention_enabled`, `retention_days_withdrawn`, `retention_days_duplicate`, `retention_days_closed_case`.
    - If settings are null or unset, logs `"no retention periods configured, skipping purge"` and does nothing ("empty settings mean keep").
    - Supports dry-run behavior (`dryRun: true` or when `retention_enabled = false`): queries candidate records eligible for purge, logs counts, and modifies zero database rows or files.
    - Real run (`retention_enabled = true`):
      - Removes physical encrypted CV files from storage via `FileStorage`.
      - Updates `sourcing.tbl_Candidates`: blanks `full_name = 'Purged'` and sets `purged_at = now`.
      - Updates `sourcing.tbl_Candidate_Files`: sets `purged_at = now`.
      - Records `CANDIDATE_PURGED` event with candidate reference for historical audit.

### 2. Operations Endpoints (`src/modules/sourcing/sourcing.controller.ts`, `sourcing.service.ts`)
- **`POST /sourcing/cases/:caseId/batches` (`SOURCING_MANAGE_OWN`)**:
  - Rule R15: Allows owner to invite previously invited vendors for another batch.
  - Validates that each vendor was previously invited (`422 VENDOR_NOT_IN_CASE`) and not `WITHDRAWN_BY_DIEZ` (`422 VENDOR_WITHDRAWN`).
  - Validates `windowDays` and `cvLimit` against settings registry limits.
  - Closes any open invitations for the selected vendors, creates new invitation rows with `batch_no = previous_max + 1`, and transitions case back to `COLLECTING`.
  - Sends in-app notifications to vendor users and triggers `VendorMailer.sendInvitation`. Returns full case detail payload (201).
- **`POST /sourcing/cases/:caseId/extend` (`SOURCING_MANAGE_OWN`)**:
  - Rule R16: Extends one or all open invitations in current batch by a working days count from their current deadline.
  - Requires reason (3 to 300 chars; `400 REASON_REQUIRED`).
  - Enforces `extension_max_days` working days from invitation's initial `invited_at`: if exceeded, returns 422 `EXTENSION_TOO_LONG` with `{ details: [{ invitationId, latestAllowedAt }] }`.
  - Reopening: Extending an `EXPIRED` or `CLOSED` invitation reopens it (`ACCEPTED` if active CVs exist, else `INVITED`).
  - Increments `extended_count`, updates `last_extend_reason`, logs `INVITATION_EXTENDED`, and notifies vendor users (`"More time for {designation}: CVs by {deadline}"`). Returns full case detail payload (200).
- **`POST /sourcing/cases/:caseId/close` (`SOURCING_MANAGE_OWN`)**:
  - Closes all open invitations (`status IN ('INVITED', 'ACCEPTED') AND deadline_at > now`).
  - If no open invitations exist, throws 409 `NOTHING_OPEN`.
  - Updates open invitations to `CLOSED` with `closed_at = now`, logs `COLLECTION_CLOSED` event.
  - Recomputes case status to `CVS_RECEIVED` or `CLOSED_NO_CVS` and notifies owner (`"Collection ended for {requestNo}: {n} CVs from {m} vendors"`).
- **`POST /sourcing/cases/:caseId/cancel` (`SOURCING_MANAGE_OWN` or `SOURCING_VIEW_ALL`)**:
  - Cancels case with required reason (3 to 300 chars; `400 REASON_REQUIRED`).
  - Updates case status to `CANCELLED`, `cancel_reason = reason`, `closed_at = now`.
  - All open invitations become `WITHDRAWN_BY_DIEZ`.
  - Notifies case owner and active users of each invited vendor with open invitations: `"{requestNo} is no longer needed"`.
- **`cancelForRequisition(requisitionId, reason)`**:
  - Invoked when requisition is cancelled or withdrawn after approval.
  - Cancels sourcing case, transitions open invitations to `WITHDRAWN_BY_DIEZ`, logs `CASE_CANCELLED`, and sends notifications to owner and vendors.
- **`POST /sourcing/cases/:caseId/reassign` (`SOURCING_REASSIGN`)**:
  - Rule R29: Reassigns case owner to another active user holding the Procurement role (`SOURCING_MANAGE_OWN`).
  - Validates target user exists, is active, and holds the Procurement role/permission (`422 OWNER_NOT_PROCUREMENT`).
  - Requires reason (3 to 300 chars; `400 REASON_REQUIRED`).
  - Updates `owner_user_id`, logs `OWNER_CHANGED` event.
  - Notifies both new owner (`"You now own sourcing for {requestNo}"`) and previous owner (`"Sourcing for {requestNo} was moved to {name}"`).
- **`GET /sourcing/lookup/procurement-users?q=` (`SOURCING_REASSIGN`)**:
  - Returns active procurement users (`[{ userId, displayName, unitName }]`) with optional name/unit search.
- **`GET /sourcing/candidates/:candidateId/file` (`SOURCING_CV_VIEW`)**:
  - Streams decrypted candidate CV attachment for internal users.
  - If candidate or file is purged, returns 410 `FILE_PURGED` (`HttpStatus.GONE`).
  - Records `CV_DOWNLOADED` audit event.

### 3. Section 7 Notifications Implementation
All in-app notifications from Spec Section 7 are fully wired:
1. **Case opened** $\rightarrow$ Owner: `"Pick vendors for {requestNo}"` (in `openCaseForRequisitionLine`)
2. **Owner can't act (R3)** $\rightarrow$ Procurement holders: `"{requestNo} needs a Procurement owner"` (in `openCaseForRequisitionLine`)
3. **Invited / new batch** $\rightarrow$ Vendor users: `"New requirement from DIEZ: {designation}"` (in `createInvitations` and `createBatch`)
4. **Extended** $\rightarrow$ Vendor users: `"More time for {designation}: CVs by {deadline}"` (in `extendCase`)
5. **Reminder** $\rightarrow$ Vendor users: `"Reminder: CVs for {designation} are due {deadline}"` (in `SourcingDeadlinesJob`)
6. **Vendor declined** $\rightarrow$ Owner: `"{vendorName} declined {requestNo}: {reason}"` (in `declineInvitation`)
7. **Collection ended** $\rightarrow$ Owner: `"Collection ended for {requestNo}: {n} CVs from {m} vendors"` (in `SourcingDeadlinesJob` and `closeCase`)
8. **Case cancelled** $\rightarrow$ Owner & open invitation vendor users: `"{requestNo} is no longer needed"` (in `cancelCase` and `cancelForRequisition`)
9. **Reassigned** $\rightarrow$ Old & new owner: `"You now own sourcing for {requestNo}"` / `"Sourcing for {requestNo} was moved to {name}"` (in `reassignCase`)

### 4. Email Layer (`VendorMailer`)
- Implemented `VendorMailer` interface with `sendInvitation`, `sendExtension`, and `sendReminder`.
- As specified by Rule R13, OMS currently has no email sender; implemented `NoneVendorMailer` provider:
  - If `vendor_email_enabled` is true but no transport exists $\rightarrow$ logs `EMAIL_SKIPPED_NO_SENDER` audit event.
  - If `vendor_email_enabled` is false $\rightarrow$ logs `EMAIL_SKIPPED_NOT_CONFIGURED` audit event.
  - Carries zero sensitive candidate or financial data (only requisition number, designation, deadline, and portal link).
  - No SMTP or Microsoft Graph client was built, maintaining minimal footprint.

### 5. Unified Case Status Recomputation (`recomputeCaseStatus`)
- Centralized in `SourcingRepository.recomputeCaseStatus(caseId, now, em)`:
  - Preserves `CANCELLED` status permanently.
  - If open invitations count > 0 $\rightarrow$ `COLLECTING` (updates `first_invited_at`).
  - If 0 open invitations:
    - If 0 total invitations $\rightarrow$ `TO_INVITE`.
    - If active CVs (`status = 'SUBMITTED'`) > 0 $\rightarrow$ `CVS_RECEIVED` (updates `collection_ended_at`, `closed_at`).
    - If active CVs = 0 $\rightarrow$ `CLOSED_NO_CVS` (updates `collection_ended_at`, `closed_at`).
  - Logs `CASE_STATUS_CHANGED` event on status transitions.
  - Reused by: deadlines job, `createInvitations`, `createBatch`, `extendCase`, `closeCase`, and `cancelCase`.

---

## 2. Files Touched and Created

### Created
- `src/modules/sourcing/jobs/vendor-mailer.ts` (`VendorMailer` interface and `NoneVendorMailer` implementation)
- `src/modules/sourcing/jobs/sourcing-deadlines.job.ts` (15-min scheduled deadline and reminder check with app lock)
- `src/modules/sourcing/jobs/sourcing-retention.job.ts` (Daily candidate and CV file retention purge with dry-run support)
- `src/modules/sourcing/tests/sourcing-operations.spec.ts` (Fast Tests for B-11, B-12, B-13, B-14, B-17, B-18, B-20)
- `docs/reports/SC4-report.md`

### Modified
- `src/modules/sourcing/sourcing.dto.ts` (added `CreateBatchDto`, `ExtendCaseDto`, `CloseCaseDto`, `CancelCaseDto`, `ReassignCaseDto`, `QueryProcurementUsersDto`)
- `src/modules/sourcing/sourcing.repository.ts` (added raw parameterised SQL methods for app locks, batch info, extensions, close, cancel, reassign, procurement users, candidate file retrieval, and purge)
- `src/modules/sourcing/sourcing.service.ts` (orchestration for batches, extension limits, close collection, cancel, reassign, procurement user lookup, and candidate file streaming)
- `src/modules/sourcing/sourcing.controller.ts` (added POST endpoints for batches, extend, close, cancel, reassign, and GET endpoints for procurement users and candidate file download)
- `src/modules/sourcing/sourcing.module.ts` (registered `NoneVendorMailer`, `VENDOR_MAILER_TOKEN`, `SourcingDeadlinesJob`, `SourcingRetentionJob`)

---

## 3. Fast Tests Results (`sourcing-operations.spec.ts`)

```
PASS src/modules/sourcing/tests/sourcing-operations.spec.ts (61.89 s)
  Sourcing Operations and Jobs (B-11, B-12, B-13, B-14, B-17, B-18, B-20)
    ✓ B-11: Deadline job: past-deadline INVITED with no CV -> EXPIRED; ACCEPTED -> CLOSED; case -> CVS_RECEIVED or CLOSED_NO_CVS; uploads then 409 WINDOW_CLOSED; job run twice changes nothing more (9160 ms)
    ✓ B-12: Reminders: one per hours value per invitation, none for vendors that already sent a CV (9632 ms)
    ✓ B-13: Extend within limit reopens an expired invitation; beyond extension_max_days -> 422 with latest date (8110 ms)
    ✓ B-14: New batch: batch_no 2, own limit and deadline; batch 1 closed (9873 ms)
    ✓ B-17: cancelForRequisition and the owner Cancel -> case CANCELLED, invitations WITHDRAWN_BY_DIEZ, vendors notified (8787 ms)
    ✓ B-18: Retention dry run reports counts and deletes nothing; with retention_enabled and days set, files purged, rows kept with purged_at, file download -> 410 (6634 ms)
    ✓ B-20: Reassign to a non-Procurement user -> 422; to a holder -> owner changed, both notified (4985 ms)

Test Suites: 1 passed, 1 total
Tests:       7 passed, 7 total
Snapshots:   0 total
Time:        62.036 s
```

---

## 4. Contract Gaps
None. All paths, response formats, status codes (200, 201, 400, 403, 404, 409, 410, 422), and error codes (`WINDOW_CLOSED`, `NOTHING_OPEN`, `EXTENSION_TOO_LONG`, `VENDOR_NOT_IN_CASE`, `VENDOR_WITHDRAWN`, `WINDOW_OUT_OF_RANGE`, `CV_LIMIT_OUT_OF_RANGE`, `OWNER_NOT_PROCUREMENT`, `REASON_REQUIRED`, `FILE_PURGED`) adhere strictly to Section 8.1 of `SOURCING-PHASE-1-SPEC.md`.
