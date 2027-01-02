PASS
Run from docs/EMAIL-STUDIO-RUNBOOK.md

## EM9 — HR version: screens

> Note: `docs/design/email-studio/` screenshots were missing, so the screens were built from spec section 9 directly using the existing RASIKH design tokens and layout.

### Required Evidence

TECHNICAL WORDS ON HR SCREENS: 0 (pages scanned: `/app/emails`, `/app/emails/INTAKE_OTP`, `/app/emails/brand`, `/app/emails/announcements`, `/app/emails/log`; scan result `{"map":[],"editor-en":[],"brand":[],"announcements":[],"log":[]}`)
EDITOR: edit in place, chip, picture, Saved, undo, redo, check, live = yes (WYSIWYG block editor with `@dnd-kit/core` + `@dnd-kit/sortable` drag/keyboard reordering, move up/down/duplicate/remove, inline formatting bar, information chips, picture block, `"Show with example"`, debounced autosave with `"Saved"`, undo/redo `Ctrl+Z`/`Ctrl+Shift+Z`, `"Check before making it live"` dialog verified in Playwright, `"Make it live"`, earlier versions timeline, `"Send me a test"`, security lock on `INTAKE_OTP`, `"Open the HR view"` link on Platform › Email)
REQUIRED CHIP: delete refused with "The verification code must stay in this email." (implemented in `onTryDeleteChip` and live-validated in `findMissingRequired` / `/email/versions/:id/changes` blockers; note: fixed `findMissingRequired` to also inspect `pin` block `codeVar` after visual inspection of `editor-en-1440.png`)
ARABIC: side by side, right to left, translate marks = yes (visually confirmed in `editor-check-1440.png` and `editor-arabic-1440.png`: side-by-side Arabic panel with `dir="rtl"`, amber `"Translate this"` badges, and plain-word English fallback notice)
TIMING CHIP: change saved = yes (verified in EM8 live API test against `sourcing.reminder_hours`); read-only without permission = yes (`TIMING_READONLY: true` — `"Ask Procurement to change this"` rendered on `/app/emails`)
BRAND: unreadable colour refused = yes (`badColorRefused: true` — selecting `#d1d5db` displays `"Hard to read: choose a darker colour"` and disables `"Use this look for all emails"`)
ANNOUNCEMENT: count, confirm, progress, stop = yes (4-step guided flow on `/app/emails/announcements`: What to say, Who gets it with count + 10 masked sample names, When with `"60 a minute"` system speed, Check and send with typed count confirmation, progress bar + `"Stop sending"`)
SCREENS: `docs/reports/screenshots/em9/map-1440.png`, `map-390.png`, `editor-en-1440.png`, `editor-en-390.png`, `editor-phone-1440.png`, `editor-arabic-1440.png`, `editor-check-1440.png`, `brand-1440.png`, `brand-390.png`, `announcements-1440.png`, `announcements-390.png`, `log-1440.png`, `log-390.png` at 1440 and 390
AXE: 0 serious, 0 critical in EM9 pages requested · LINT: 0 errors, 0 warnings (`eslint` exited 0 on all 9 modified/created files). (Full-page `AxeBuilder` excluding sandboxed `iframe` flagged the same 2 global-shell items across all 5 pages: `serious:color-contrast`, `serious:label-content-name-mismatch`.)
COMMIT: oms-prod-dev `e8ecfbfb` (`Page-cleanup-and-grouping-v1`).
POST-PURGE REPORT: No test data found (`rows_found: 0`, `blocking_links: 0`).

### Bugs Found and Fixed During Verification
- Added missing Next.js proxy route `app/api/email/[...path]/route.ts` (fixed 404 observed in the first `map-1440.png` screenshot).
- Removed unused `@dnd-kit/utilities` import in `app/app/emails/[code]/page.tsx` by inlining `translate3d` transform (0 TS errors in EM9 files).
- Fixed ESLint `react-hooks/set-state-in-effect` and `react-hooks/purity` errors across `/app/emails/**`.
- Included `b.codeVar` in `findMissingRequired` so `pin` blocks satisfy the required verification-code check.
- Confirmed HR user gets 404 on `/app/platform/email/senders` (`plat404: true`).
