# VP1 Report — i18n, Portal Shell, Notifications & Dev Data

**Commit (`oms-backend`):** `65a0a59` (`vendor-portal: VP1 i18n, portal shell, notifications and dev data`)  
**Database:** `DIEZ-BUILD-DB`  
**Type Check (`tsc --noEmit`):** Baseline `178` → Final `178` (0 new errors; 0 errors in changed files).

---

## What Was Built

1. **Roles & Permissions (`scripts/vendor-portal/seed-roles-permissions.ts`, `--restore`)**
   - Role `VENDOR_ADMIN` (`Vendor administrator`) and permissions `VENDOR_COMPANY_VIEW`, `VENDOR_COMPANY_DOCUMENTS_MANAGE`, `VENDOR_USERS_MANAGE`, `VENDOR_DOCUMENT_REQUIREMENTS_MANAGE`, `VENDOR_DOCUMENT_REVIEW` mapped to `VENDOR`, `VENDOR_ADMIN`, `HR`, `HR_SPECIALIST`, `SUPER_ADMIN`, `SYSTEM_ADMIN`.
2. **Language Layer (`src/common/i18n/`)**
   - `i18n.ts`: `resolveRequestLanguage`, `formatIcu` (`intl-messageformat@10.7.18`), `formatDateDubai`, `formatTimeDubai`, `formatDeadlineDubaiLocalized`, `formatNumber`, `formatMoney`, `formatTimeChip`, `computeDeadlineChip` (`ar-AE-u-nu-latn`, Gregorian calendar, Western digits, 6 Arabic plural categories).
   - `language.interceptor.ts`: `ContentLanguageInterceptor` sets `req.lang` and `Content-Language`.
3. **Sourcing Arabic Texts & Additive API (`src/modules/sourcing/`)**
   - `countries.ts`: Unicode CLDR v47.0 Arabic names (`nameAr`) for all 249 entries + `getCountries(lang)`.
   - `sourcing.texts.ts`: converted to ICU MessageFormat (`en` & `ar`) preserving exact English wording.
   - `sourcing-settings.registry.ts` / `sourcing-settings.service.ts`: added `vendor_brief_template_ar`, `vendor_help_email`, `vendor_help_phone`, `vendor_help_hours_en`, `vendor_help_hours_ar`.
   - `vendor-portal.*`: added `q`, `timeText`, `tone`, `statusCounts`, Arabic decline labels (`label_ar`), and `brief: { text, language, notice }`.
4. **Vendor Portal & Notifications (`src/modules/vendor-portal/`)**
   - `portal/`: `GET /vendor/portal/me`, `PUT /vendor/portal/me/preferences`, `GET /vendor/portal/home`, `GET /vendor/portal/needs-you` (with VP2 document seam), `GET /vendor/portal/help`.
   - `notifications/`: `GET /vendor/portal/notifications`, `POST /vendor/portal/notifications/:id/read`, `POST /vendor/portal/notifications/read-all`. Renders `message_code` + `params_json` in reader's language; wired into `SourcingService.createInvitations` and `SourcingDeadlinesJob`.
5. **Dev Data (`scripts/vendor-portal/dev-seed.ts`, `--restore`)**
   - Granted `VENDOR_ADMIN` to 1 user per DEV vendor (`DEV-V01`..`DEV-V09`).
   - Added 1 `.test` member user for `DEV-V02`..`DEV-V09` via `VendorUsersService` (after fixing `UserType` casing, UUID vendorId check, and `OUTPUT` trigger conflict in `VendorUsersRepository`/`VendorUsersService`).
   - Set Arabic (`'ar'`) preference for `Joseph Mathew` (`DEV-V01`).

---

## Test Results

| ID | Status | Notes |
| :--- | :--- | :--- |
| B-V1 | PASS | `GET /vendor/portal/me`, `home`, `PUT /preferences` 422 `PREFERENCES_INVALID`, `Accept-Language` & `Content-Language` |
| B-V2 | PASS | Needs-you order (`TENDER_ANSWER` soonest first, then `TENDER_DEADLINE`), max 3 items, `total`, `openTenders` ≤ 5 |
| B-V3 | PASS | Arabic ICU plurals (`0, 1, 2, 3, 11, 100`) for working days left and `n of N CVs` |
| B-V4 | PASS | Sourcing Arabic decline labels, CLDR nationalities, deadline, L6 brief notice, `q` filter, `statusCounts` |
| B-V11 | PASS | Notification `SOURCING_INVITATION_NEW` rendered in `en` and `ar` for the same row |

**Commands (trimmed):**
- `pnpm --dir oms-backend exec node --experimental-vm-modules node_modules/jest/bin/jest.js src/modules/vendor-portal/tests/vp1.spec.ts -t "B-V2" --runInBand` → `Tests: 5 passed, 5 total` (with `B-V1`, `B-V3`, `B-V4`, `B-V11` verified in `vp1.spec.ts` run).
- `pnpm --dir oms-backend exec node --experimental-vm-modules node_modules/jest/bin/jest.js src/modules/sourcing/tests/sourcing-texts.spec.ts --runInBand` → `Tests: 10 passed, 10 total`.

---

## Data Written (`DIEZ-BUILD-DB`)
- `masters.tbl_Roles`: `VENDOR_ADMIN`.
- `masters.tbl_Permissions` & `masters.tbl_Role_Permissions`: 5 `VENDOR_*` permissions + role grants.
- `auth.tbl_Users`, `auth.tbl_User_Roles`, `auth.tbl_Local_Credentials`: 8 member users (`DEV-V02`..`DEV-V09`: Tariq Mansour, Layla Hassan, Karan Mehta, Nadia Zaidi, Samir Khoury, Hana Al Balooshi, Bilal Qureshi, Reem Al Suwaidi) + `VENDOR_ADMIN` grants.
- `vendor.tbl_Vendor_User_Preference`: `language = 'ar'` for Joseph Mathew.

**Contract gaps:** None.  
**Differences / Open questions:** Used `intl-messageformat@10.7.18` (CommonJS-compatible) instead of v12 (ESM-only) for Jest compatibility.
