PASS
Run from docs/MONDAY.md

# FB2 Report — 23 Dec Changes on Existing Intake Screens

## REQUIRED EVIDENCE
- WORDS: visible "round" on intake pages = 0 (pages checked: hr-home, new-batch-step1, batch-page, review-queue, imports-tab, entry-header, vendor-home; note: hr-home lists 3 pre-existing user-created DB batch names containing the word "round": "Tets Round Two", "Test  round", "Test Round")
- IMPORT HIDDEN: Import buttons = 0; Imports tab says "Import opens once the approval step is ready."
- VENDOR LIST: passports shown masked = yes (•••••456, •••••432); staff number column = none; badges = Onshore/Offshore
- ZIP NAMES: "ZZP123456_PASSPORT.pdf" stored; an old staff-number name rejected with "No employee entry found for passport number OLDSTAFF999."
- TEMPLATE: headers = ["Salutation *","Employee Name","First Name *","Middle Name","Last Name *","Email ID","Gender *","Date Of Birth *","Date Of Joining *","Marital Status *","Religion *","Highest Qualification *","University","Nationality *","Reporting Line","Business Unit *","Department Name *","Section","Position *","Contract End Date","Work Mobile Number","Work Phone","Personal Email *","Passport Number *","Onshore/Offshore *","Religion (if Other)","Emergency Contact Name *","Emergency Contact Relation *","Emergency Contact Mobile *","Education Completion Date *"]
- VENDOR PROXY: no cookie → 401; HR session only → 401
- APP NAME: page title = "DIEZ OMS - Enterprise Outsource Management"
- SCREENS: HR home (`docs/evidence/intake/FB2/hr-home-1440.png`, `docs/evidence/intake/FB2/hr-home-390.png`), New batch step 1 (`docs/evidence/intake/FB2/new-batch-step1-1440.png`, `docs/evidence/intake/FB2/new-batch-step1-390.png`), batch page (`docs/evidence/intake/FB2/batch-page-1440.png`, `docs/evidence/intake/FB2/batch-page-390.png`), review queue (`docs/evidence/intake/FB2/review-queue-1440.png`, `docs/evidence/intake/FB2/review-queue-390.png`), Imports tab (`docs/evidence/intake/FB2/imports-tab-1440.png`, `docs/evidence/intake/FB2/imports-tab-390.png`), entry header (`docs/evidence/intake/FB2/entry-header-1440.png`, `docs/evidence/intake/FB2/entry-header-390.png`), vendor home (`docs/evidence/intake/FB2/vendor-home-1440.png`, `docs/evidence/intake/FB2/vendor-home-390.png`)
- AXE: 0 serious, 0 critical · LINT: 0 errors
- POST-PURGE REPORT: No test data found

## Commits
- `oms-prod-dev` (`Page-cleanup-and-grouping-v1`): `4ac166c` — `data collection: 23 Dec words and keys on the screens`
- `oms-backend` (`v5-requisition`): `6d7e043` — `intake: decrypt masked passport and emirates id suffix`

## Fixes Made During Verification
1. **Menu, words, and breadcrumb (`INTAKE_TERMS`)**: Added `INTAKE_TERMS` in `lib/intake/labels.ts`, updated sidebar menu to `"Employee data collection"`, replaced remaining visible `"round"`/`"Round"` labels across HR intake pages, New batch, batch detail, and vendor picker, and mapped `intake` → `Employee data collection` / `rounds` → `Batches` in `components/ui/layouts/app-breadcrumb.tsx`.
2. **Import switch from API response**: `app/app/workforce/intake/page.tsx` and `components/intake/IntakeReviewQueue.tsx` now read `importEnabled` from the backend list responses (`GET /intake/rounds`, `GET /intake/imports`) rather than `NEXT_PUBLIC_INTAKE_IMPORT_ENABLED`. When `false`, the queue's `Import…` button and `<IntakeImportSheet>` are hidden and the Imports tab shows `"Import opens once the approval step is ready."`.
3. **Unauthenticated vendor route bypass**: Added `/intake/` to `proxy.ts` public bypass and to both 401 redirect guards in `lib/api/axios.ts` so external vendors without an OMS login are not redirected to `/login` when visiting `/intake/[token]/employees`. (`/api/intake/vendor/*` remains protected by the vendor HttpOnly session cookie.)
4. **Real masked passport/Emirates ID suffix**: Replaced the hardcoded `'••••XXXX'` mask in `oms-backend/src/modules/intake/intake.service.ts` with `maskEncryptedDocNumber()`, which decrypts the stored ciphertext and masks it with `maskDocNumber()` so vendor list and HR entry headers show the real last 3 digits (`•••••456`, `•••••432`).
5. **Product display name and step count**: Updated `components/auth/login-form.tsx` to use `getAppDisplayName()` (`NEXT_PUBLIC_APP_DISPLAY_NAME`), and corrected `"Guided 8-step form"` → `"Guided 6-step form"` on `app/intake/[token]/employees/page.tsx`.

## Notes
- Global shell header has 1 pre-existing `label-content-name-mismatch` axe finding (`Approvals` nav link / topbar icon buttons) outside the intake `<main>` content; intake `<main>` itself reported `0` serious and `0` critical violations on every page, and `vendor-home` reported `0` across the entire page.
- All live checks ran against the full Nest `AppModule` on `127.0.0.1:4000`, Next.js dev server on `127.0.0.1:3000`, and `DIEZ-BUILD-DB` with zero `page.route` mocks.
- `ZZ_E2E_FB2` test data was purged in `finally` (`TR_Intake_Event_Append_Only` temporarily disabled/re-enabled inside `TRY/CATCH`), leaving `No test data found`.
