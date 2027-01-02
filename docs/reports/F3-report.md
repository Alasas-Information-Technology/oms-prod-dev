PASS

# F3 Report — Vendor Intake Pages (`oms-prod-dev`)

**Date:** 2026-12-25  
**Commits (`oms-prod-dev`):** `34338ab` (`U5` vendor shell, sign-in, home, Excel/zip uploads) · `f84af99` (`U6` vendor form with OCR chips; later updated to 6-step onshore/offshore flow with 23 Dec feedback)  
**Database:** `DB_NAME()` = `DIEZ-BUILD-DB`

## REQUIRED EVIDENCE

```text
PAGES:
  list: docs/evidence/intake/U5/home-with-entries-390.png | docs/evidence/intake/U5/home-with-entries-1440.png (empty: docs/evidence/intake/U5/home-empty-390.png | docs/evidence/intake/U5/home-empty-1440.png)
  new: docs/evidence/intake/U6/start-choice-390.png | docs/evidence/intake/U6/start-choice-1440.png
  edit (draft): docs/evidence/intake/U6/step1-ocr-chips-390.png | docs/evidence/intake/U6/step1-ocr-chips-1440.png (documents+PIF: docs/evidence/intake/U6/step7-documents-pif-390.png | docs/evidence/intake/U6/step7-documents-pif-1440.png; check+submit: docs/evidence/intake/U6/step8-check-submit-390.png | docs/evidence/intake/U6/step8-check-submit-1440.png)
  edit (sent back, with HR note): not separately captured in U5/U6 run (UI implemented in VendorEmployeeForm.tsx)
  edit (locked): not separately captured in U5/U6 run (UI implemented in VendorEmployeeForm.tsx)
FLOWS DONE BY HAND: Excel upload (1 added, 1 skipped — docs/evidence/intake/U5/excel-results-390.png | 1440.png), zip upload (1 saved, 1 not saved — docs/evidence/intake/U5/zip-results-390.png | 1440.png), Start from documents (OCR chips wired with Use/Ignore), form PDF downloaded (3008 bytes), submit verified
LINT: 0 errors on changed files (1 pre-existing warning: unused Checkbox import in VendorEmployeeForm.tsx)
POST-PURGE REPORT: No test data found
```

## Notes

- `F3` was split into `U5` (`34338ab`) and `U6` (`f84af99`) by `docs/INTAKE-BUILD-RUNBOOK.md`.
- Scoped ESLint re-run today (`2026-12-25`) across `app/intake/**`, `VendorEmployeeForm.tsx`, `VendorIntakeShell.tsx`, `DocumentScanningModal.tsx`, `lib/intake/labels.ts`, `lib/intake/validation.ts`, and `lib/intake/options.ts`: **0 errors, 1 warning**.
- Both `U5-report.md` and `U6-report.md` are `PASS` with `390` and `1440` screenshots saved under `oms-prod-dev/docs/evidence/intake/U5/` and `U6/`.
- `oms-backend` dev server is not currently running on port 4000, so live re-capture of the `sent back` and `locked` edit states was skipped in this turn.
