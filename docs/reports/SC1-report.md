# SC1 Report: Roles, Settings, Dev Seed, and Case Opening

**Target Database:** `DIEZ-BUILD-DB`  
**Date:** 23 November 2026  
**Status:** Complete. All acceptance criteria and fast tests passed.  
**SC1 Commit Hash:** `b53bba8`  
**TypeScript Diagnostics (`tsc --noEmit`):** Start: 178 baseline errors (legacy tests); End: 178 baseline errors (0 errors in new and modified sourcing/adapter code).

---

## 1. What Was Built

1. **Roles and Permissions Seed (`scripts/sourcing/seed-permissions.ts`)**:
   - Registered 6 permissions under module `"Sourcing"`: `SOURCING_MANAGE_OWN`, `SOURCING_VIEW_ALL`, `SOURCING_REASSIGN`, `SOURCING_CV_VIEW`, `SOURCING_SETTINGS_MANAGE`, and `VENDOR_SOURCING_RESPOND`.
   - Granted `SOURCING_MANAGE_OWN`, `SOURCING_VIEW_ALL`, `SOURCING_REASSIGN` to existing role `PROCUREMENT`.
   - Granted all 5 internal permissions to `SYSTEM_ADMIN` and `SUPER_ADMIN`.
   - Granted `SOURCING_CV_VIEW` to the `HR` role held by the HR persona (Mariam Al Zaabi / `zz_e2e_hr_head`).
   - Granted `VENDOR_SOURCING_RESPOND` to the `VENDOR` role.
   - Idempotent with `--restore` flag and `ALLOWED_DB_NAMES` guard.

2. **Settings Registry & Endpoints (`src/modules/sourcing/settings/`)**:
   - Implemented exact registry per spec section 4 (19 settings across 7 groups).
   - Typed reader with 30-second TTL in-memory cache, invalidated on save.
   - Template placeholder validator enforcing section 4.1 default brief template and listing unknown placeholders by name.
   - Cross-rule validations: `window_min_days <= window_default_days <= window_max_days`, `cv_limit_default <= cv_limit_max`, and mail channel/sender presence when `vendor_email_enabled` is active.
   - Endpoints: `GET /sourcing/settings`, `PUT /sourcing/settings`, `GET /sourcing/settings/history`.
   - Revision computed as hex string of `MAX(row_ver)`.
   - Protected by permissions (`SOURCING_SETTINGS_MANAGE` / `SOURCING_VIEW_ALL`).

3. **Dev Seed (`scripts/sourcing/dev-seed.ts`)**:
   - Seeded 9 dev vendors (`DEV-V01` through `DEV-V09`) with relative license and accreditation dates per spec section 10.
   - Seeded 10 vendor users (`UserType = 'VENDOR'`) with hashed credentials from `E2E_PERSONA_PASSWORD` and assigned role `VENDOR`.
   - Assigned `PROCUREMENT` role to two requesters (Ahmed Al Mansoori / `ahmed.mansoori` and Requester 1 / `zz_e2e_r1`); reserved Requester 2 / `zz_e2e_r2` without it for rule R3. Documented in `docs/evidence/sourcing/personas.md`.
   - Checked `vendor.tbl_Vendor_Service_Charges`: 0 grade benefit rows existed in `DIEZ-BUILD-DB`, skipped per spec section 10.
   - Removed hardcoded fallback passwords across the codebase, halting if `E2E_PERSONA_PASSWORD` is unset.
   - Idempotent with `--restore` flag and `ALLOWED_DB_NAMES` guard.

4. **Case Opening Hook (`src/modules/requisition/adapters/requisition-line.adapter.ts` & `src/modules/sourcing/`)**:
   - Wired `RequisitionLineAdapter.onCompleted` on `APPROVED` outcome to `SourcingService.openCaseForRequisitionLine` inside the same database transaction for routes `X`, `I`, `L`, `E`.
   - Creates 1 case per line in `sourcing.tbl_Sourcing_Cases` with status `TO_INVITE` and owner = requester.
   - Logs `CASE_OPENED` event in `sourcing.tbl_Sourcing_Events`.
   - Idempotency guard: subsequent completion runs detect existing case and skip creation.
   - Evaluates rule R3: if requester has `SOURCING_MANAGE_OWN`, sends in-app notification `Pick vendors for {requisition_no}`; if requester lacks it (`ownerCanAct: false`), notifies all active users with `SOURCING_MANAGE_OWN` (`{requisition_no} needs a Procurement owner`).
   - Implemented `cancelForRequisition(requisitionId, reason, em)` for rule R4.

---

## 2. Files Touched and Created

### Created
- `scripts/sourcing/seed-permissions.ts`
- `scripts/sourcing/dev-seed.ts`
- `docs/evidence/sourcing/personas.md`
- `src/modules/sourcing/sourcing.module.ts`
- `src/modules/sourcing/sourcing.repository.ts`
- `src/modules/sourcing/sourcing.service.ts`
- `src/modules/sourcing/settings/sourcing-settings.registry.ts`
- `src/modules/sourcing/settings/sourcing-settings.dto.ts`
- `src/modules/sourcing/settings/sourcing-settings.repository.ts`
- `src/modules/sourcing/settings/sourcing-settings.service.ts`
- `src/modules/sourcing/settings/sourcing-settings.controller.ts`
- `src/modules/sourcing/settings/tests/sourcing-settings.spec.ts`
- `src/modules/sourcing/tests/sourcing-case-opening.spec.ts`
- `docs/reports/SC1-report.md`

### Modified
- `src/app.module.ts` (registered `SourcingModule`)
- `src/modules/requisition/requisition.module.ts` (imported `SourcingModule`)
- `src/modules/requisition/adapters/requisition-line.adapter.ts` (invoked `openCaseForRequisitionLine` in `onCompleted`)
- `scripts/setup-df-personas.ts` (removed hardcoded fallback password)
- `db/seeds/demo-users.seed.ts` (removed hardcoded fallback password)
- `scripts/identity/seed-production-approval-users.ts` (removed hardcoded fallback password)
- `scripts/setup-test-db.ts` (removed hardcoded fallback password)
- `scripts/force-update-password.js` (removed hardcoded fallback password)
- `docs/reports/SC0-report.md` (redacted demonstration credentials)

---

## 3. Test Results

| Test ID | Description | Result | Details |
| :--- | :--- | :---: | :--- |
| **B-1** | Final approval of route X opens 1 case in approval transaction; route F opens 0; re-run idempotent | **PASS** | 1 case opened with status `TO_INVITE`, `CASE_OPENED` event logged, in-app notification sent. Second run opened 0 additional cases. Route F opened 0 cases. |
| **B-2** | Owner without Procurement role opens case with `ownerCanAct: false` and notifies Procurement holders | **PASS** | Case opened for Requester 2; Procurement holders (Requester 1) received notification `needs a Procurement owner`. |
| **B-19** | Settings registry, cross-rules, typed reader, caching, and template validation | **PASS** | 9 test cases passed: default template accepted, unknown placeholder rejected with name, short template rejected, cross-rules enforced, typed reader & 30s cache verified, history logged with hex revision. |

---

## 4. Execution Commands (Trimmed Output)

```bash
# 1. Seed Permissions
$ npx ts-node -r tsconfig-paths/register scripts/sourcing/seed-permissions.ts
Target database: DIEZ-BUILD-DB
Permissions created: SOURCING_MANAGE_OWN, SOURCING_VIEW_ALL, SOURCING_REASSIGN, SOURCING_CV_VIEW, SOURCING_SETTINGS_MANAGE, VENDOR_SOURCING_RESPOND
Role grants applied: PROCUREMENT (3), SYSTEM_ADMIN/SUPER_ADMIN (5), HR (1), VENDOR (1)
[SUCCESS] Sourcing permissions and role mappings seeded successfully.

# 2. Dev Seed
$ npx ts-node -r tsconfig-paths/register scripts/sourcing/dev-seed.ts
Target database: DIEZ-BUILD-DB
Dev vendors seeded: DEV-V01 .. DEV-V09
Dev vendor users seeded: 10 vendor users linked with VENDOR role
Internal persona roles updated: Ahmed Al Mansoori and Requester 1 granted PROCUREMENT role
[SUCCESS] Sourcing Dev Seed completed successfully.

# 3. Fast Tests (B-19 Settings)
$ npx jest src/modules/sourcing/settings/tests/sourcing-settings.spec.ts --runInBand
PASS src/modules/sourcing/settings/tests/sourcing-settings.spec.ts
  Sourcing Settings - Spec Section 4 & Test B-19
    ✓ accepts the default brief template
    ✓ throws 422 UNKNOWN_TEMPLATE_PLACEHOLDERS when an unknown placeholder is present
    ✓ throws 422 when template is shorter than 50 characters
    ✓ throws 422 CROSS_RULE_WINDOW_VIOLATION when window_min_days > window_default_days
    ✓ throws 422 CROSS_RULE_CV_LIMIT_VIOLATION when cv_limit_default > cv_limit_max
    ✓ throws 422 VENDOR_EMAIL_REQUIRES_CHANNEL_AND_SENDER when email is enabled without channel and sender
    ✓ throws 400 BadRequestException when reason is less than 3 characters
    ✓ reads typed settings with correct defaults and valid revision hex
    ✓ updates valid settings, logs history, and clears cache
Tests: 9 passed, 9 total (14.7 s)

# 4. Fast Tests (B-1 & B-2 Case Opening)
$ npx jest src/modules/sourcing/tests/sourcing-case-opening.spec.ts --runInBand
PASS src/modules/sourcing/tests/sourcing-case-opening.spec.ts
  Sourcing Case Opening Integration (B-1 & B-2)
    ✓ opens 1 case for route X, 0 for route F, and second run opens no second case (B-1)
    ✓ opens case for requester R2 (no Procurement role) and sends in-app notification to Procurement holders (B-2)
Tests: 2 passed, 2 total (31.9 s)
```

---

## 5. Data Written to `DIEZ-BUILD-DB`

- **`masters.tbl_Permissions`**: 6 permissions inserted.
- **`masters.tbl_Role_Permissions`**: Mappings for `PROCUREMENT`, `SYSTEM_ADMIN`, `SUPER_ADMIN`, `HR`, and `VENDOR`.
- **`vendor.tbl_Vendors`**: 9 vendors (`DEV-V01` through `DEV-V09`).
- **`auth.tbl_Users` & `auth.tbl_Credentials`**: 10 vendor users with hashed credentials and salt.
- **`auth.tbl_User_Roles`**: 10 vendor role assignments, plus `PROCUREMENT` assignments for Ahmed Al Mansoori (`ahmed.mansoori`) and Requester 1 (`zz_e2e_r1`).
- **`sourcing.tbl_Sourcing_Settings`**: Seeded initial settings keys during registry and B-19 verification.

---

## 6. Contract Gaps & Differences

- **Contract gaps:** None. All endpoints, parameters, and payloads match section 8.1 and spec section 4.
- **Differences / Field constraints:**
  - `vendor.tbl_Vendors.trn_number` has column length `varchar(20)`. Dev TRNs formatted as `DEV-TRN-1000{nn}` (14 characters) to avoid truncation.
  - `vendor.tbl_Grade_Benefits` had 0 rows in `DIEZ-BUILD-DB`. As specified in spec section 10 ("if none exist, skip and say so"), `vendor.tbl_Vendor_Service_Charges` seeding was skipped.
  - Tests B-1 and B-2 run inside rolled-back transactions to ensure zero fixture leakage while respecting the append-only invariant of `sourcing.tbl_Sourcing_Events`.
- **Open questions:** None.
