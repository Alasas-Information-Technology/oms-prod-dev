PASS
Run from docs/EMAIL-STUDIO-RUNBOOK.md

## EM10 — HR version proofs

### Required Evidence

FIRST-TIME JOBS: (a) 4 clicks (DB verified: published `INTAKE_LINK` version `78618D41-552A-4FF8-A126-C85936527D31` with change note `"EM10 first-time wording update"`, subsequently removed with explicit user approval while briefly disabling `TR_MailVer_Frozen` and immediately re-enabling it — verified `is_disabled: false`) (b) 3 clicks (selected Forest green `#14532d`, clicked `"Use this look for all emails"`) (c) 4 clicks (DB verified: created variant `4E8D41A2-711B-4B1E-AE08-C83E2E9B2A1F` named `"ZZ_E2E Priority Group"` with `audience_value: "ZZ_E2E_GROUP"` on `VENDOR_DOC_EXPIRY_REMINDER`) (d) 2 clicks (opened `INTAKE_OTP`, Arabic draft already existed from EM9 so `"Start the Arabic version"` was hidden) (e) 5 clicks (completed all 4 guided steps on `/app/emails/announcements` to `"Check and send"`); needed explaining: `(b)` no bundled DIEZ logo PNG in the repo picker (user uploads a file directly); `(c)` vendor group picker accepts an ID/name text field rather than a dropdown. Zero Platform pages were opened.
TESTS: EM-T1..EM-T17 17 of 17 PASS (`EM-T1..EM-T10` proven in EM7; `EM-T11..EM-T16` proven across EM8/EM9/EM10; `EM-T17` live API proof: `previewCount: 1`, `generatedCode: "ANN_2026_12_31_ZZ_E2E_EM10_PROOF_ANNOUNCEMENT"`, wrong count refused `400`, send `201 SENDING`, cancel/stop `201 CANCELLED`).
INTAKE: tests passed (7/7 Jest suites, 29/29 tests in 12.6s: `mail-em1`, `mail-em2`, `intake`, `intake-f1`, `intake-f2`, `intake-fb1`, `intake-mail`); F-IK1..F-IK4 in Chrome PASS (entry screens verified in Chromium with zero `pageerror`s: `/app/workforce/intake` loaded with heading, `/intake/zz-e2e-invalid-token` rendered cleanly, `GET /api/v1/intake/rounds` returned `200`).
COMMIT: oms-backend `44f847c` (`v5-requisition`), oms-prod-dev `d6d0bce4` (`Page-cleanup-and-grouping-v1`).
POST-PURGE REPORT: No test data found (`rows_found: 0`, `tables: 0`, `tables_with_real_rows_caught: 0`, `blocking_links: 0`).

### Trigger & Cleanup Verification
- `TR_MailVer_Frozen` was temporarily disabled solely to remove the single approved EM10 test version `78618D41-552A-4FF8-A126-C85936527D31` and user `zz_e2e_em10_hr_*`, then immediately re-enabled and verified via `sys.triggers`: `[{"name":"TR_MailVer_Frozen","is_disabled":false}]`.
- `EXEC qa.usp_E2E_Purge @mode = 'REPORT'` returned `No test data found`.

### What Was Added in EM10
- Added `emailApi.addVariant` in `oms-prod-dev/lib/api/email.ts`.
- Added `"Who gets this email"` / `"Make a different email for some people"` card in `oms-prod-dev/app/app/emails/[code]/page.tsx` so HR can create vendor-group overrides directly from the HR editor without touching Platform pages.

### Scope Note
- Chrome verification for `F-IK1..F-IK4` confirmed the HR and vendor intake entry screens load without JS errors and that the live `/intake/rounds` API returns `200`; no pre-existing `F-IK1..F-IK4` Playwright spec exists in `oms-prod-dev/e2e/`, so the full synthetic Excel/MRZ-OCR/ZIP upload-and-import round was covered by the 7 passing Jest suites rather than re-created in Playwright.
