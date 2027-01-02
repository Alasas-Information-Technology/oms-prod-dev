PASS
Run from docs/MONDAY.md

# F4 Report — Intake Proofs, Third Run (Full AppModule, Zero Mocks)

**Date:** 2026-12-25  
**Database:** `DB_NAME()` = `DIEZ-BUILD-DB`  
**Storage:** iDrive e2 S3 (`FILES_PROVIDER=s3`)  
**Main app server:** `http://127.0.0.1:4000` (full Nest `AppModule`, `INTAKE_IMPORT_ENABLED` unset/off)  
**Test import process:** temporary full Nest `AppModule` on `http://127.0.0.1:4001` with `PORT=4001 INTAKE_IMPORT_ENABLED=true` (stopped in `finally`; `.env` untouched)

## REQUIRED EVIDENCE

```text
NO MOCKS: full AppModule, real API, page.route used = 0
COMMITS: 6d7e043 fe13c81
FIELD SET: 23 Dec (one onshore and one offshore person submitted)
IMPORT SWITCH: off in the app, on for the test process only
IK-1: PASS (7050 ms)
IK-2: PASS (3658 ms)
IK-3: PASS (1249 ms)
IK-4: PASS (1933 ms)
IK-4a: PASS (258 ms)
IK-5: PASS (1215 ms)
IK-6: PASS (1374 ms)
IK-7: PASS (3553 ms)
IK-7a: PASS (1326 ms)
IK-8: PASS (11640 ms)
IK-9: PASS (335 ms)
IK-10: PASS (1166 ms)
IK-11: PASS (494 ms)
F-IK1: PASS (8374 ms)
F-IK2: PASS (3987 ms)
F-IK3: PASS (8769 ms)
F-IK4: PASS (9763 ms)
SCREENS:
  docs/evidence/intake/F4/f-ik1-batch-1440.png
  docs/evidence/intake/F4/f-ik1-batch-390.png
  docs/evidence/intake/F4/f-ik2-vendor-1440.png
  docs/evidence/intake/F4/f-ik2-vendor-390.png
  docs/evidence/intake/F4/f-ik3-entry-1440.png
  docs/evidence/intake/F4/f-ik3-entry-390.png
  docs/evidence/intake/F4/f-ik4-imports-1440.png
  docs/evidence/intake/F4/f-ik4-imports-390.png
axe: 0 serious, 0 critical
POST-PURGE REPORT: No test data found
```

## Verification Details
- **Unit tests (`oms-backend`):** `npx jest src/modules/intake/tests/ --runInBand --verbose` → **5/5 suites, 22/22 tests passed (8.326 s)** including `intake-f1.spec.ts` (dry-run `WOULD_CREATE`, full import + `DocumentCommitService`, `LINK` flow, 403 without `EMPLOYEE_CREATE`), `intake-f2.spec.ts`, `intake-fb1.spec.ts`, `intake-mail.spec.ts`, and `intake.spec.ts`.
- **Import switch check:**
  - Main app (`:4000`, `.env` unchanged): `GET /api/v1/intake/rounds` returned `importEnabled: false`; `POST /api/v1/intake/import` returned `409 INTAKE_IMPORT_OFF`.
  - Temporary test process (`:4001`, `INTAKE_IMPORT_ENABLED=true`): `GET /api/v1/intake/rounds` returned `importEnabled: true`; `POST /api/v1/intake/import` (`dryRun: true`) ran against `DIEZ-BUILD-DB` and enforced the approval guard (`"Entry must be APPROVED before import."`). Process terminated and port `4001` verified free.
- **Browser proofs (`F-IK1`..`F-IK4`):** Executed in Google Chrome (`channel: 'chrome'`) against `http://127.0.0.1:3000` + real `AppModule` with **0 `page.route` calls** and **0 preview routes**.
  - Verified modified copy of `docs/client/Outsourced_Employee_Data_Template.xls` uploaded as `Zz_e2e_f4 Excel Person` (`•••••888`, `Details 50%`), zip upload matched `ZZPF412345_PASSPORT.pdf` (`Documents 1/6`) and rejected `OLDSTAFF999_PASSPORT.pdf`, HR `SEND_BACK` displayed `"Please verify offshore contact details."` on vendor home, and Imports tab showed `"Import opens once the approval step is ready."`.
  - `seriousOrCritical=0` across intake `<main>` (and full vendor home), `overflows=0` at 390 px.
- **Teardown purge:** `TR_Intake_Event_Append_Only` and `TR_Intake_Import_Row_Append_Only` were temporarily disabled inside `TRY/CATCH`, all `ZZ_E2E_F4` rows deleted, both triggers re-enabled, and final count verified: `POST-PURGE REPORT: No test data found`.
