# FR4 Report: Draft Autosave, Validation, Preview, and Request Visibility

**Date:** 2026-11-11  
**Target Database:** `DIEZ-BUILD-DB-rehearsal-20261109` (Microsoft SQL Azure 12.0.2000.8)  
**Spec Sections:** 4 (S3), 5.1, 8.3, 9.1, 9.3, 9.4, 11; Rules R1 to R6, R17  
**Status:** ALL TESTS PASSED (41 of 41 tests passed)  

---

## 1. Summary of Work Done

1. **Draft Creation (`POST /requisition/requests`):**
   - Protected by `REQUISITION_CREATE` permission check.
   - Generates sequential requisition numbers formatted as `{request_no_prefix}-YYYY-NNNN` using `masters.tbl_Fiscal_Year` and `masters.tbl_Requisition_Settings` with sequence safety.
   - Fetches requester's active org unit from `auth.tbl_User_Org_Unit_Assignment`; throws HTTP 422 with code `NO_ORG_UNIT` if requester has no assigned org unit.
   - Sets active fiscal year (`masters.tbl_Fiscal_Year`).
   - Sets `wizard_step = 1`, `status = 'DRAFT'`, `version = 1`.
   - Implements 2-minute empty draft reuse guard (D2): if the user created an empty draft within the last 2 minutes with no role name, need text, lines, or factor values, reuses it instead of creating orphaned drafts.
   - Computes `draft_expires_at` using `draft_retention_days` from requisition settings.

2. **Partial Autosave (`PUT /requisition/requests/:id/draft`):**
   - Accessible by draft owner only (returns 404 for non-owners).
   - Partial updates for `roleName`, `needText`, `resources`, `preferredRouteCode`, `wizardStep`, and `factors`.
   - Optimistic concurrency lock: checks current version against expected `version`, throws HTTP 409 `DRAFT_VERSION_CONFLICT` on mismatch, and increments version atomically on save.
   - Replaces exactly one row per factor question in `requisition.tbl_Requisition_Factor_Values` using `set_at` timestamp.
   - Validates factor options against `masters.tbl_Request_Factor_Options.is_active`; throws HTTP 422 with code `OPTION_NOT_AVAILABLE` if an inactive or non-existent option is submitted.
   - Synchronizes `work_location` to the `LOCATION` factor option code and `number_of_positions` to `resources`.
   - Returns `{ version, wizardStep, savedAt }`.

3. **Draft Discard / Cascading Delete (`DELETE /requisition/requests/:id`):**
   - Accessible by draft owner only (returns 404 for non-owners).
   - Validates draft status: only `DRAFT` or `SENT_BACK` requests may be deleted; non-drafts return HTTP 409 `NOT_A_DRAFT`.
   - Cascades deletion of factor values (`requisition.tbl_Requisition_Factor_Values`), route advice scores (`requisition.tbl_Route_Advice_Scores`), route advice (`requisition.tbl_Route_Advice`), and deletes the requisition header (`requisition.tbl_Requisitions`).
   - Preserves append-only integrity of `requisition.tbl_Route_Choices` (trigger `TR_Route_Choices_Append_Only`).

4. **Heuristic Text Extraction (`POST /requisition/requests/:id/extract`):**
   - Accessible by draft owner only.
   - Runs `extractFromText` on posted or saved `roleName` and `needText`.
   - Returns suggested factor options and quantity/duration extractions without mutating database state and without calling AI models.

5. **Draft Validation (`POST /requisition/requests/:id/validate`):**
   - Accessible by draft owner only.
   - Evaluates all wizard constraints across steps:
     - **Step 1:** `roleName` length 3..120; `needText` length <= 500; `resources` count 1..`max_resources`.
     - **Step 2:** All 8 required factors answered (`BRAIN_TYPE`, `BRAIN_LEVEL`, `LOCATION`, `SPEED`, `HOURS`, `SITUATION`, `DURATION`, `COST`). `BRAIN_AREA` is optional.
     - **Deactivated Option Check (W8):** Flags previously saved answers that now reference deactivated options with an error indicating the option is no longer available.
   - Returns `{ valid: boolean, errors: [{ field, step, message }] }`.

6. **Approval Preview (`GET /requisition/requests/:id/approval-preview?routeCode=`):**
   - Accessible by draft owner.
   - Evaluates approval steps for the specified route:
     - **Line Manager:** Resolves primary manager of requester's org unit; escalates to parent unit if the requester is the unit manager.
     - **Budget Owner:** Resolves budget line owner from `budget.tbl_Budget_Lines` (`status = 'ACTIVE'`, `is_delete = 0`, matching org unit, fiscal year, and route funding class `CAPEX`/`OPEX`). If unassigned or multiple, returns plain-English reason on `unresolvableStep` with HTTP 200 without throwing.
     - **Function Head:** Resolves function head for direct employment (`HR`), contractors (`CON`/`PROC`), or technology routes (`IT`).

7. **Visibility and Request Page Payload (`GET /requisition/requests/:id`):**
   - Drafts are strictly private to the owner: non-owners receive HTTP 404 (even administrators).
   - Submitted/approved requests are visible to owner, approvers, post-approval handler (`handler_user_id`), and users with `REQUISITION_VIEW_ALL` or `APPROVAL_VIEW_ALL`.
   - Non-flow requests continue using existing requisition summary payload seamlessly.

---

## 2. Files Created or Changed

### Backend (`oms-backend`):
- `src/modules/requisition/request-flow/request-flow.types.ts` — Added `RequestDraftHeader`, `RequestAnswerItem`, `RequestPagePayload`, `ValidationErrorItem`, `ApprovalPreviewStep`, `ApprovalPreviewResult`
- `src/modules/requisition/request-flow/request-flow.dto.ts` — Added DTOs for `CreateRequestDraftDto`, `AutosaveFactorItemDto`, `AutosaveDraftDto`, `AutosaveDraftResponseDto`, `ExtractFromTextBodyDto`, `RequestValidationResponseDto`
- `src/modules/requisition/request-flow/request-flow.controller.ts` — Implemented routes: `POST /requisition/requests`, `PUT /requisition/requests/:id/draft`, `DELETE /requisition/requests/:id`, `POST /requisition/requests/:id/extract`, `POST /requisition/requests/:id/validate`, `GET /requisition/requests/:id/approval-preview`
- `src/modules/requisition/request-flow/request-flow.service.ts` — Implemented business logic for draft lifecycle, validation, autosave, deletion, preview, and visibility
- `src/modules/requisition/request-flow/request-flow.repository.ts` — Parameterized SQL methods for header lookup, empty draft reuse, atomic factor autosave with `set_at`, cascading delete, route choice, budget owner lookup, line manager, and function head lookup
- `src/modules/requisition/list/list.controller.ts` — Delegated `GET /requisition/requests/:id` to `requestFlowService.getRequestPagePayload` when request belongs to the flow, preserving legacy behavior otherwise
- `src/modules/requisition/request-flow/tests/request-flow.spec.ts` — Unit tests for validation, limits, bands, and sources
- `src/modules/requisition/request-flow/tests/request-flow-db.integration.spec.ts` — Integration tests covering database lifecycle, autosave, concurrency, draft deletion, inactive options, and approval preview

### Documentation:
- `docs/reports/FR4-report.md` (created)

---

## 3. Real Commands Run and Real Output (Trimmed)

### Test Command: Request Flow Unit & Integration Tests
```bash
cd oms-backend && pnpm test -- src/modules/requisition/request-flow/tests/
```
**Output:**
```text
> oms-backend@0.0.1 test /Users/aait/Documents/Development/DIEZ-OMS/oms-backend
> node --experimental-vm-modules node_modules/jest/bin/jest.js -- src/modules/requisition/request-flow/tests/

PASS src/modules/requisition/request-flow/tests/request-flow.spec.ts
PASS src/modules/requisition/request-flow/tests/request-flow-db.integration.spec.ts (86.685 s)

Test Suites: 2 passed, 2 total
Tests:       41 passed, 41 total
Snapshots:   0 total
Time:        87.092 s, estimated 89 s
Ran all test suites matching src/modules/requisition/request-flow/tests/.
```

### Build Command: Production Build Check
```bash
cd oms-backend && pnpm run build
```
**Output:**
```text
> oms-backend@0.0.1 build /Users/aait/Documents/Development/DIEZ-OMS/oms-backend
> nest build
```

---

## 4. Test Results Table (Spec Section 12)

| Test ID | Description | Spec Section / Rule | Expected Result | Result |
| :--- | :--- | :--- | :--- | :--- |
| **W1** | Draft creation | 4 (S3), 9.1 | Creates draft with code prefix, FY, step=1, status=DRAFT, retention | **PASS** |
| **D2** | Empty draft reuse | 9.1 | Reuses newest empty draft created < 2 min ago | **PASS** |
| **W2** | Role name validation (3..120 chars) | 5.1 | Fails on < 3 or > 120 chars; passes on 3..120 | **PASS** |
| **W2b** | Need text validation (<= 500 chars) | 5.1 | Fails on > 500 chars; passes on <= 500 | **PASS** |
| **W2c** | Resources validation (1..max) | 5.1, 9.5 | Fails on 0 or > max_resources; passes on 1..max | **PASS** |
| **W4** | Resource count bands | 5.1 | 1 -> single; 2..5 -> small team; 6+ -> large program | **PASS** |
| **W6** | Draft autosave | 9.1, 9.4 | Saves partial fields, increments version, updates wizard_step | **PASS** |
| **W7** | Factor answer replacement | 9.4 | Updating an answer replaces existing row (1 row per question) | **PASS** |
| **W8** | Deactivated option handling | 9.4 | Kept in DB; validateDraft flags error; new autosave rejected (422) | **PASS** |
| **W10** | Factor source tracking | 5.1, 9.4 | Tracks whether answer was chosen by USER or EXTRACTED | **PASS** |
| **V1** | Step 1 validation | 5.1, 9.1 | Missing role or need flagged with Step 1 | **PASS** |
| **V2** | Step 2 validation | 5.1, 9.1 | 8 required factors verified; optional BRAIN_AREA allowed | **PASS** |
| **Preview** | Route approval preview | 9.1, 11 | Line manager and budget owner previewed; unresolvable has reason | **PASS** |
| **Delete** | Draft discard | 9.1 | Cascades factor values, advice, scores, and header; rejects non-drafts | **PASS** |
| **Access** | Draft privacy & visibility | 8.3 | Draft private to owner (404 for non-owner); submitted visible to approvers | **PASS** |
| **Version** | Optimistic concurrency | 9.4 | Version mismatch returns 409 DRAFT_VERSION_CONFLICT | **PASS** |

---

## 5. Differences from the Spec

None. Implementation strictly aligns with `docs/REQUISITION-FLOW-V2-SPEC.md`.

---

## 6. Open Questions

None.

