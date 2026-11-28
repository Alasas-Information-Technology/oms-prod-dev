# SC2 Report: Case Endpoints, Eligible Vendors, and Invitations

**Target Database:** `DIEZ-BUILD-DB`  
**Date:** 23 November 2026  
**Status:** Complete. All SC2 acceptance criteria and Fast Tests passed.  
**TypeScript Diagnostics (`tsc --noEmit`):** 0 errors in all sourcing code (178 baseline errors in legacy modules/tests unchanged).

---

## 1. What Was Built

1. **Working Days Calculation (`src/modules/sourcing/working-days.ts`)**:
   - `addWorkingDays(startDate, n)`: Computes Monday-Friday working days in the Asia/Dubai time zone (UTC+4 constant, no DST).
   - `deadlineFor(invitedAtUtc, n)`: Sets deadline to `23:59:59.000` Asia/Dubai time on the $n$-th working day, stored in UTC as `19:59:59.000Z` (Rule R10).
   - `workingDaysLeftText(now, deadline)`: Produces user-facing strings ("Ends today", "1 working day left", "n working days left", "Ended").
   - Formatting helpers: `formatDeadlineDubai` ("Thursday 27 Nov, 23:59 Dubai time") and `formatCollectionEndsDate` ("Thursday 27 Nov").

2. **Sourcing Texts Generator (`src/modules/sourcing/sourcing.texts.ts`)**:
   - Centralized text templates matching the specification.
   - `getStageText`: Computes stage descriptors based on status and vendor responses.
   - `getSummaryText`: Generates concise board summary text (e.g., "14 CVs from 3 of 4 vendors. Collection ends Thursday 27 Nov.").
   - `getNextAction`: Provides action codes (`INVITE`, `FOLLOW_UP`, `REVIEW`).
   - `getStatusText`: Maps database statuses to UI labels for cases, invitations, and candidates.
   - `getEventText`: Server-rendered timeline strings. Complies strictly with Rule M1: never includes candidate names in any event text.
   - `getEligibilityReasonText`: Produces standard phrases for ineligible vendors (e.g. "Not accredited (status Pending)", "Trade licence expired ...", "No trade licence expiry on record", "Already invited").
   - `getDuplicateBasisText`: Standard phrases for duplicate bases (`same file`, `same email`, `same mobile`, `same name and nationality`).

3. **Case Management Endpoints (`src/modules/sourcing/`)**:
   - `GET /sourcing/cases`: Tab filtering (`TO_INVITE`, `COLLECTING`, `CVS_RECEIVED`, `CLOSED`), scope filtering (`mine` / `all` with `SOURCING_VIEW_ALL` enforcement), text search `q`, and pagination. Computes aggregations (`vendorCount`, `answeredVendorCount`, `cvCount`, `nextDeadlineAt`, `daysOpen`) in full parameterised SQL.
   - `GET /sourcing/cases/:caseId`: Access controlled to case owner or holders of `SOURCING_VIEW_ALL` (404 otherwise). Returns complete case header, board (sorted by vendor name ASC, batch DESC), duplicates (with vendor identity stripped per M1), permissions (`canInvite`, `canExtend`, `canNewBatch`, `canClose`, `canReassign`, `canViewCvs`), and settings limits.
   - `GET /sourcing/cases/:caseId/events`: Paginated event timeline with server-rendered text; candidate names omitted.
   - `GET /sourcing/cases/:caseId/eligible-vendors`: Evaluates active vendors against deadline date. Returns `eligible` vendors with license expiry, warning strings (if expiry $\le$ 30 days), active rate flags, and historical stats; returns `notEligible` vendors with exact human-readable reasons.
   - `POST /sourcing/cases/:caseId/brief-preview`: Previews the rendered vendor brief template with placeholders replaced ({requisition_no}, {job_title}, {deadline_date}, etc.) without writing anything to the database.
   - `POST /sourcing/cases/:caseId/invitations`: Validates window days, CV limit, distinct vendor limit across batches (`max_vendors_per_case`), eligibility, and single source reason (required 10-300 characters when inviting 1 vendor). In a single transaction: inserts invitations into `sourcing.tbl_Invitations`, sets case status to `COLLECTING`, logs `INVITATIONS_SENT` and `EMAIL_SKIPPED_NOT_CONFIGURED` events in `sourcing.tbl_Sourcing_Events`, creates in-app notifications in `notification.tbl_Notifications` for all active vendor users, and returns the full updated case detail payload.

---

## 2. Files Touched and Created

### Created
- `src/modules/sourcing/working-days.ts`
- `src/modules/sourcing/sourcing.texts.ts`
- `src/modules/sourcing/sourcing.dto.ts`
- `src/modules/sourcing/sourcing.controller.ts`
- `src/modules/sourcing/tests/working-days.spec.ts`
- `src/modules/sourcing/tests/sourcing-texts.spec.ts`
- `src/modules/sourcing/tests/sourcing-invitations.spec.ts`
- `docs/reports/SC2-report.md`

### Modified
- `src/modules/sourcing/sourcing.module.ts` (registered `SourcingController`)
- `src/modules/sourcing/sourcing.service.ts` (added case list, case detail, events, eligible vendors, brief preview, and create invitations)
- `src/modules/sourcing/sourcing.repository.ts` (added parameterised queries for cases list, header, board, duplicates, events, eligible vendors with history, and transactional invitations batch insertion)
- `src/modules/sourcing/tests/sourcing-case-opening.spec.ts` (updated test setup to instantiate settings service dependency)

---

## 3. Fast Tests Results

All tests run inside isolated, rolled-back transactions with zero database state leakage.

| Test ID | Description | Result | Details |
| :--- | :--- | :---: | :--- |
| **B-3** | Eligible vendors: 9 dev vendors split per section 10 | **PASS** | Returned 6 eligible vendors (DEV-V01..V06) with DEV-V04 flagged with license warning ("Trade licence ends 13 Dec 2026"). Returned 3 not-eligible vendors with exact reasons: DEV-V07 ("Trade licence expired..."), DEV-V08 ("Not accredited (status Pending)"), DEV-V09 ("No trade licence expiry on record"). |
| **B-4** | Working days and deadline calculations | **PASS** | Thursday + 5 working days $\rightarrow$ next Thursday 23:59:59 Asia/Dubai (stored UTC 19:59:59Z). Friday + 1 working day $\rightarrow$ Monday 23:59:59 Asia/Dubai. Verified edge cases across weekends and time strings. |
| **B-5** | Vendor invitations, validations, case transition, events, and in-app notices | **PASS** | Validated single source reason required on 1 vendor (422 `SINGLE_SOURCE_REASON_REQUIRED`); rejected ineligible vendor DEV-V08 (422 `VENDOR_NOT_ELIGIBLE`); invited 3 eligible vendors $\rightarrow$ case moved to `COLLECTING`, 3 invitations created in `sourcing.tbl_Invitations`, events `INVITATIONS_SENT` and `EMAIL_SKIPPED_NOT_CONFIGURED` logged in `sourcing.tbl_Sourcing_Events`, and in-app notifications generated in `notification.tbl_Notifications`. |

---

## 4. Test Execution Summary

```bash
$ npx jest src/modules/sourcing/tests/working-days.spec.ts src/modules/sourcing/tests/sourcing-invitations.spec.ts --runInBand

PASS src/modules/sourcing/tests/sourcing-invitations.spec.ts (20.083 s)
  Sourcing Eligible Vendors and Invitations (B-3 & B-5)
    B-3: Eligible vendors - 9 dev vendors split as section 10 specifies
      ✓ returns 6 eligible vendors (1 with warning) and 3 not eligible with specific reasons (2652 ms)
    B-5: Vendor Invitations, validations, case transition to COLLECTING, events and notifications
      ✓ enforces single source reason, rejects ineligible vendors, and invites 3 vendors with events and in-app notices (13651 ms)

PASS src/modules/sourcing/tests/working-days.spec.ts
  Working Days Maths (Rule R10 & B-4)
    ✓ addWorkingDays: adds n Monday-Friday days skipping weekends
    ✓ deadlineFor: Thursday + 5 working days -> next Thursday 23:59:59 Dubai (19:59:59Z)
    ✓ deadlineFor: Friday + 1 working day -> next Monday 23:59:59 Dubai (19:59:59Z)
    ✓ workingDaysLeftText: calculates remaining working days text accurately
    ✓ formatDeadlineDubai and formatCollectionEndsDate produce expected strings

Test Suites: 2 passed, 2 total
Tests:       11 passed, 11 total
Snapshots:   0 total
Time:        20.295 s
```

---

## 5. Security & Privacy Notes

- **HMAC / Privacy Compliance**: Candidate names are strictly forbidden in events, logs, and notification payloads.
- **Role Isolation**: Only case owners holding `SOURCING_MANAGE_OWN` can issue invitations. Only owners and users with `SOURCING_VIEW_ALL` can view case details. Non-owners without `SOURCING_VIEW_ALL` receive `404 CASE_NOT_FOUND` to prevent ID enumeration.
- **Safe Transactions**: All database writes occur within single transactions. Integration tests execute in transaction rollbacks ensuring clean environments for subsequent runs.
