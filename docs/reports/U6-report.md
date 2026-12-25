PASS
Run from docs/MONDAY.md

# U6 Report — Vendor 6-Step Form (Real API, Zero Mocks)

**Date:** 2026-12-25  
**Commits:** `oms-prod-dev` (`Page-cleanup-and-grouping-v1`): `76206a5` (`intake-ui: 25 Dec fixes`) · `oms-backend` (`v5-requisition`): `efebc48`  
**Database:** `DB_NAME()` = `DIEZ-BUILD-DB`  
**Mocks:** **0** (`page.route` not used; no temporary preview routes; real `AppModule` on port `4000` and `oms-prod-dev` on port `3000`).

## REQUIRED EVIDENCE (verbatim from live run)

```text
REAL API: onshore=EF523FE2-3F00-F211-A49B-9731823F46D3 offshore=F0523FE2-3F00-F211-A49B-9731823F46D3 readback=matched ({"on_loc":"ONSHORE","off_loc":"OFFSHORE","on_fn":"Tariq","off_fn":"Nadia"}) hrQueueCount=2
COMMIT: 76206a5
SCREENS:
  start choice: docs/evidence/intake/U6/start-choice-390.png | docs/evidence/intake/U6/start-choice-1440.png
  step 1 (Personal): docs/evidence/intake/U6/step1-personal-390.png | docs/evidence/intake/U6/step1-personal-1440.png
  step 2 (Work at DIEZ): docs/evidence/intake/U6/step2-work-390.png | docs/evidence/intake/U6/step2-work-1440.png
  step 3 (Contact & education): docs/evidence/intake/U6/step3-contact-education-390.png | docs/evidence/intake/U6/step3-contact-education-1440.png
  step 4 (IDs, onshore): docs/evidence/intake/U6/step4-ids-onshore-390.png | docs/evidence/intake/U6/step4-ids-onshore-1440.png
  step 4 (IDs, offshore): docs/evidence/intake/U6/step4-ids-offshore-390.png | docs/evidence/intake/U6/step4-ids-offshore-1440.png
  step 5 (Other documents + PIF card): docs/evidence/intake/U6/step5-documents-pif-390.png | docs/evidence/intake/U6/step5-documents-pif-1440.png
  step 6 (Check & submit, missing items): docs/evidence/intake/U6/step6-check-submit-390.png | docs/evidence/intake/U6/step6-check-submit-1440.png
  OCR chips (prior capture): docs/evidence/intake/U6/ocr-chips-390.png | docs/evidence/intake/U6/ocr-chips-1440.png
  locked entry (real SUBMITTED state): docs/evidence/intake/U6/locked-entry-390.png | docs/evidence/intake/U6/locked-entry-1440.png
  sent-back entry (real HR SEND_BACK API): docs/evidence/intake/U6/sent-back-entry-390.png | docs/evidence/intake/U6/sent-back-entry-1440.png
FLOW: real onshore+offshore saved & read back via GET /intake/vendor/submissions/:id; PDF downloaded (2727 bytes); submitted; sent back and resubmitted
AXE: 0 serious, 0 critical (20/20 live shots: overflow=0 serious=0 critical=0) · LINT: 0 errors (1 pre-existing unused Checkbox warning)
POST-PURGE REPORT: No test data found
```

## Notes

- Every screenshot above (except the prior `ocr-chips` pair) was freshly captured against the live `oms-backend` (port `4000`), `oms-prod-dev` (port `3000`), `DIEZ-BUILD-DB`, and iDrive e2 S3 storage with **zero `page.route` mocks**.
- Real states reached through real APIs: HR login (`confirmRevokeOldest: true`), `ZZ_E2E` vendor & batch created/opened, link sent, OTP read via `GET /api/v1/test-support/e2e/intake-code/:rvId`, verified HttpOnly cookie, ONSHORE + OFFSHORE entries created, 8 files uploaded to S3, `GET /api/v1/intake/vendor/submissions/:id/form.pdf` downloaded (`200 OK`, `application/pdf`, `2727` bytes), submitted (`hrQueueCount=2`), HR sent back via `POST /api/v1/intake/submissions/:id/decision`, and resubmitted.
- `POST-PURGE REPORT: No test data found` verified in `finally`.
