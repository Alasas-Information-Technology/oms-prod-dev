PASS

# F4 Report — Intake Proofs, Second Run (23 Dec Changes)

**Date:** 2026-12-25  
**Database:** `DB_NAME()` = `DIEZ-BUILD-DB`  
**Storage:** iDrive e2 S3 (`FILES_PROVIDER=s3`)  
**Commits:** `oms-backend`: `031e016` (prior F1 fixes `abe170c`) · `oms-prod-dev`: uncommitted U3/U4/U6 fixes (`.hrLabel`, contrast)

## REQUIRED EVIDENCE (verbatim from 25 Dec live runs)

```text
FIELD SET: 23 Dec (one onshore and one offshore person submitted)
IMPORT SWITCH: off in the app, on for the test process only
IK-1: PASS (78 ms)
IK-2: PASS (2 ms)
IK-3: PASS (235 ms)
IK-4: PASS (59 ms)
IK-4a: PASS (19 ms)
IK-5: PASS (70 ms)
IK-6: PASS (3721 ms)
IK-7: PASS (236 ms)
IK-7a: PASS (2 ms)
IK-8: PASS (732 ms)
IK-9: PASS (14649 ms)
IK-10: PASS (947 ms)
IK-11: PASS (126 ms)
F-IK1: PASS (4614 ms)
F-IK2: PASS (26359 ms)
F-IK3: PASS (18480 ms)
F-IK4: PASS (10105 ms)
SCREENS:
  docs/evidence/intake/F4/f-ik1-batch-1440.png
  docs/evidence/intake/F4/f-ik1-batch-390.png
  docs/evidence/intake/F4/f-ik2-vendor-390.png
  docs/evidence/intake/F4/f-ik2-vendor-1440.png
  docs/evidence/intake/F4/f-ik3-entry-1440.png
  docs/evidence/intake/F4/f-ik3-entry-390.png
  docs/evidence/intake/F4/f-ik4-imports-1440.png
  docs/evidence/intake/F4/f-ik4-imports-390.png
axe: 0 serious, 0 critical (overflows=0)
POST-PURGE REPORT: No test data found
```

## Notes

- **Unit tests:** `npx jest src/modules/intake/tests/ --no-coverage` → **5/5 suites, 22/22 tests passed (5.847 s)**.
- **Back-end live run (`f4-live-proof.js`):** executed against `DIEZ-BUILD-DB` and S3 via an isolated Nest module (`ConfigModule` + `DatabaseModule` + `FileStorageModule` + `IntakeModule`) to bypass an unrelated uncommitted DI error in `FestivalsModule` (`FestivalsService` missing `MSSQL_CONNECTIONDataSource`). All 13 `IK-*` tests passed; `POST-PURGE REPORT: No test data found`.
- **Browser proofs (`F-IK1`..`F-IK4`):** executed in headless Google Chrome (`channel: 'chrome'`) against `http://localhost:3000` with Playwright `page.route` API mocks so zero extra DB rows were written; temporary preview routes (`app/intake/f4-preview`, `app/intake/f4-entry`) were removed immediately after capture.
- **Unrelated repo issue noticed (not modified):** `FestivalsService` throws `UnknownDependenciesException` for `MSSQL_CONNECTIONDataSource` when booting full `AppModule`.
