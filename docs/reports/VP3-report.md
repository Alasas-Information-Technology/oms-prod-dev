# VP3 Report — Company Profile, Vendor Users, Deactivation Fix & Full Proof

**Commit (`oms-backend`):** `6f951d7` (`vendor-portal: VP3 company profile, users, deactivation fix and proof`)  
**Database:** `DIEZ-BUILD-DB`  
**Type Check (`tsc --noEmit`):** Baseline `178` → Final `178` (0 new errors; 0 errors in changed source files).

---

## What Was Built

1. **Company Profile (`src/modules/vendor-portal/company/`)**
   - `GET /vendor/account/company` (`VENDOR_COMPANY_VIEW`): returns `name`, `tradeLicenceNo`, `tradeLicenceExpiry`, `tradeLicenceExpiryText`, `trn`, `address: null`, `phone`, `email`, `contacts: []`, and localized `changeText`.
2. **Deactivation Fix (`src/modules/vendor-users/`)**
   - `VendorUsersService.deactivate` and `deactivateAllByVendorId` now revoke active `auth.tbl_Login_Sessions` and open `auth.tbl_User_Invitations` via `IdentityRepository.revoke` inside a transaction and clear `VendorGuard` cache (`clearVendorUserCache`). Fixed `UserType` column casing in `VendorUsersRepository`.
3. **Vendor Account Users (`src/modules/vendor-portal/users/`)**
   - `GET /vendor/account/users`: lists own vendor users (`ACTIVE` | `INVITED` | `INACTIVE`, `lastSignInText` from `last_login_at`, `isYou`, `canManage`; no emails returned).
   - `POST /vendor/account/users` (`VENDOR_USERS_MANAGE`): validates (`422 USER_INVALID`), checks email uniqueness (`409 EMAIL_IN_USE`), creates via `VendorUsersService.create`, assigns `VENDOR` (+ `VENDOR_ADMIN`), issues set-password invitation via `UserCredentialsService.inviteUser`, records `EMAIL_SKIPPED_*` via mail gate without returning or logging any token/link.
   - `PUT /vendor/account/users/:userId` (`VENDOR_USERS_MANAGE`): `404` for other vendors, `409 CANNOT_CHANGE_SELF`, `409 LAST_ADMIN`, role toggle, and deactivation/reactivation.

---

## Proof Run (`B-V1` to `B-V11` + Sourcing Vendor Tests)

**Command:**
`pnpm --dir oms-backend exec node --experimental-vm-modules node_modules/jest/bin/jest.js src/modules/vendor-portal/tests/vp1.spec.ts src/modules/vendor-portal/tests/vp2.spec.ts src/modules/vendor-portal/tests/vp3.spec.ts src/modules/sourcing/tests/sourcing-texts.spec.ts src/modules/sourcing/tests/vendor-portal.spec.ts --runInBand`  
**Summary:** `Test Suites: 5 passed, 5 total | Tests: 29 passed, 29 total`

| ID | Status | Suite |
| :--- | :--- | :--- |
| B-V1 | PASS | `vp1.spec.ts` |
| B-V2 | PASS | `vp1.spec.ts` (tenders) & `vp2.spec.ts` (docs) |
| B-V3 | PASS | `vp1.spec.ts` |
| B-V4 | PASS | `vp1.spec.ts` |
| B-V5 | PASS | `vp2.spec.ts` |
| B-V6 | PASS | `vp2.spec.ts` |
| B-V7 | PASS | `vp2.spec.ts` |
| B-V8 | PASS | `vp2.spec.ts` (docs/notifs) & `vp3.spec.ts` (users) |
| B-V9 | PASS | `vp2.spec.ts` |
| B-V10 | PASS | `vp3.spec.ts` |
| B-V11 | PASS | `vp1.spec.ts` |

---

## Spec Section 7 Route Coverage

| Route | Status |
| :--- | :--- |
| `GET /vendor/portal/me` | built |
| `PUT /vendor/portal/me/preferences` | built |
| `GET /vendor/portal/home` | built |
| `GET /vendor/portal/needs-you` | built |
| `GET /vendor/portal/notifications` | built |
| `POST /vendor/portal/notifications/:id/read` | built |
| `POST /vendor/portal/notifications/read-all` | built |
| `GET /vendor/portal/help` | built |
| `GET /vendor/sourcing/invitations` (+ `q`, `timeText`, `tone`, `ar`) | built |
| `GET /vendor/sourcing/invitations/:id` (+ `brief.{text,language,notice}`, `ar`) | built |
| `GET /vendor/sourcing/candidates` (+ `statusCounts`, `ar`) | built |
| `GET /vendor/account/company` | built |
| `GET /vendor/account/documents` | built |
| `POST /vendor/account/documents/:requirementId` | built |
| `GET /vendor/account/documents/files/:documentId` | built |
| `GET /vendor/account/users` | built |
| `POST /vendor/account/users` | built |
| `PUT /vendor/account/users/:userId` | built |
| `GET /vendor-documents/requirements` | built |
| `GET /vendor-documents/requirements/options` | built |
| `POST /vendor-documents/requirements` | built |
| `PUT /vendor-documents/requirements/:id` | built |
| `GET /vendor-documents/requirements/:id/history` | built |
| `GET /vendor-documents/review` | built |
| `GET /vendor-documents/review/:documentId` | built |
| `GET /vendor-documents/review/:documentId/file` | built |
| `POST /vendor-documents/review/:documentId/accept` | built |
| `POST /vendor-documents/review/:documentId/reject` | built |

**Data written:** None outside cleaned-up `ZZ_E2E` test rows.  
**Contract gaps:** None.
