PASS

# U6 Report — Vendor 6-Step Employee Form (23 Dec Design Section 0)

**Date:** 2026-12-25  
**Component:** `oms-prod-dev/components/intake/VendorEmployeeForm.tsx` (6-step onshore/offshore flow; 3 AA color-contrast fixes applied today)  
**Database:** `DIEZ-BUILD-DB` (zero test rows written; mocked via `page.route`)

## REQUIRED EVIDENCE (verbatim from live Playwright + axe run)

```text
SCREENS:
  start choice: docs/evidence/intake/U6/start-choice-390.png | docs/evidence/intake/U6/start-choice-1440.png
  step 1 (Personal): docs/evidence/intake/U6/step1-personal-390.png | docs/evidence/intake/U6/step1-personal-1440.png
  step 2 (Work at DIEZ): docs/evidence/intake/U6/step2-work-390.png | docs/evidence/intake/U6/step2-work-1440.png
  step 3 (Contact & education): docs/evidence/intake/U6/step3-contact-education-390.png | docs/evidence/intake/U6/step3-contact-education-1440.png
  step 4 (IDs, onshore): docs/evidence/intake/U6/step4-ids-onshore-390.png | docs/evidence/intake/U6/step4-ids-onshore-1440.png
  step 4 (IDs, offshore): docs/evidence/intake/U6/step4-ids-offshore-390.png | docs/evidence/intake/U6/step4-ids-offshore-1440.png
  step 5 (Other documents + PIF card): docs/evidence/intake/U6/step5-documents-pif-390.png | docs/evidence/intake/U6/step5-documents-pif-1440.png
  step 6 (Check & submit, missing items): docs/evidence/intake/U6/step6-check-submit-390.png | docs/evidence/intake/U6/step6-check-submit-1440.png
  OCR chips: docs/evidence/intake/U6/ocr-chips-390.png | docs/evidence/intake/U6/ocr-chips-1440.png
  locked entry: docs/evidence/intake/U6/locked-entry-390.png | docs/evidence/intake/U6/locked-entry-1440.png
  sent-back entry: docs/evidence/intake/U6/sent-back-entry-390.png | docs/evidence/intake/U6/sent-back-entry-1440.png
FLOW: 6-step navigation verified (Onshore ↔ Offshore switches step 4 Emirates ID / National ID); Start from documents + OCR chips (Use/Ignore) rendered via Playwright route mocks; locked and sent-back banners verified; PDF download endpoint mocked (prior live PDF size: 3008 bytes)
AXE: 0 serious, 0 critical (22/22 screenshots: overflow=0 serious=0 critical=0) · LINT: 0 errors (1 pre-existing warning: unused Checkbox import in VendorEmployeeForm.tsx)
POST-PURGE REPORT: No test data found
```

## Contrast Fixes Applied (`VendorEmployeeForm.tsx`)

1. Inactive stepper buttons: `text-muted-foreground` + `opacity-80` → `text-foreground` (full contrast); done chips: `text-emerald-900 dark:text-emerald-200`.
2. Missing-items rail step badge: removed `opacity-75` → `text-amber-900 dark:text-amber-200`.
3. Step 6 **Submit for review** button: `bg-emerald-600` → `bg-emerald-700 hover:bg-emerald-800` (WCAG AA contrast for white text).

## Notes

- Verified via headless Google Chrome (`channel: 'chrome'`) against `http://localhost:3000` with `page.route` API mocks — zero database rows created or leaked.
- All 22 screenshots saved under `oms-prod-dev/docs/evidence/intake/U6/` passed `document.documentElement.scrollWidth <= window.innerWidth` and `@axe-core/playwright` (`0 serious, 0 critical`).
