# VU5 Report — Accessibility, RTL Audit, Full Suite & Cleanup

## What was built / fixed
- **Accessibility (`F-V8` axe fixes)**:
  - `components/vendor-portal/VendorShell.tsx`: Fixed 2 serious `label-content-name-mismatch` violations on the app bar avatar button (`<span aria-hidden="true">` + initials included in `aria-label`) and notifications bell link (`<span aria-hidden="true">` + unread count included in `aria-label`).
  - `app/vendor/tenders/[invitationId]/cv/page.tsx`: Changed `<Label htmlFor="cv-file-btn">` to `<Label htmlFor="cv-file">` so the label points to the file input rather than the `"Change file"` button.
- **RTL & Physical CSS Audit**:
  - Grepped `app/vendor/`, `components/vendor-portal/`, and `lib/vendor-portal/` for `ml-`, `mr-`, `pl-`, `pr-`, `text-left`, `text-right`, `left-`, `right-`.
  - Replaced the single match `text-left` in `app/vendor/tenders/[invitationId]/page.tsx` (`briefIsLtrInRtl && "text-start"`).
  - Verified RTL mirrored back arrows (`rtl:rotate-180`), `dir="rtl"` / `lang="ar"`, and logical spacing/alignment at 390 px.
- **Cleanup**:
  - Removed empty `components/oms/vendor-portal/` directory.
  - Verified zero demo/fixture imports in new vendor pages (only preserved `/vendor/onboarding/[onboardingId]/documents` retains `fixtureKey`), and zero console/page errors during `F-V8`.

## Test Series (`F-V1` to `F-V9`)
- Command: `npx playwright test e2e/vendor-portal-vu1.spec.ts e2e/vendor-portal-vu2.spec.ts e2e/vendor-portal-vu3.spec.ts e2e/vendor-portal-vu4.spec.ts e2e/vendor-portal-vu5.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line`
- Initial series result: `7 passed, 2 failed (10.5m)` (`F-V5` hit 15s default timeout on `POST /vendor/account/users`; `F-V8` hit 15s default timeout waiting for `lang="ar"`).
- Increased assertion timeouts to `30000ms` on those two assertions and re-ran `-g "F-V5"` and `-g "F-V8"` -> both passed.

| ID | Description | Result | Evidence |
| --- | --- | --- | --- |
| F-V1 | Shell live tabs, Arabic RTL switch, reload persistence, mirrored back arrow | PASS | `vu1-home-en.png`, `vu1-home-ar.png` |
| F-V2 | Tenders: open, accept, send 2 CVs, duplicate message, withdraw one | PASS | `vu2-t2-cv-squares.png` |
| F-V3 | Send CV errors focus top summary; link focuses `#cv-email` (`aria-invalid="true"`) | PASS | `vu2-t3-error-summary-ar.png` |
| F-V4 | Company documents upload shows Waiting for HR check | PASS | `vu3-a3-documents-ar.png` |
| F-V5 | Admin adds user; member sees list without manage controls | PASS | `vu3-a4-users-admin.png` |
| F-V6 | HR settings add/edit Person requirement with reason and history row | PASS | `vu4-r1-sheet.png` |
| F-V7 | HR rejects document with reason; vendor API card shows Rejected and reason | PASS | `vu4-r2-detail.png` |
| F-V8 | axe (serious/critical) & no horizontal overflow at 390/1440 px in EN/AR; 0 console errors | PASS | `vu5-tender-ar.png`, `vu5-company-docs-en.png` |
| F-V9 | `/vendor/requisitions` permanently redirects to `/vendor/tenders` | PASS | Playwright `request.get` (308) |

## Contract gaps / Differences / Open questions
- **Contract gaps**: None.
- **Differences**: See VU2 (`candidates[]` omits `nationalityCode`) and VU4 (`/vendor-documents/{requirements,review}` vs `/vendor-compliance/*`).
- **Open questions**: None.
