PASS
Run from docs/EMAIL-STUDIO-RUNBOOK.md

# EM6 — Broadcasts

Date: 2026-12-30
Database: `DIEZ-BUILD-DB`
Backend commit: `3240c67` (`festival-themes`, +6 routes: `676 → 682`)
Frontend commit: `2039f04` (`Page-cleanup-and-grouping-v1`)

## REQUIRED EVIDENCE

```
AUDIENCE: count 3; platform account left out = yes; inactive left out = yes
CONFIRM: wrong count refused = yes (HTTP 400 when confirmCount=99 for audience count=3)
THROTTLE: 5 per minute observed (12 s spacing between outbox not_before timestamps)
CANCEL: sent 1, cancelled 2 (remaining outbox rows deleted, status=CANCELLED)
SCREENS: docs/reports/screenshots/em6/broadcasts-{1440,390}.png
AXE: 0 serious, 0 critical · LINT: 0 errors (eslint on all EM6 files: 0 errors, 0 warnings)
ROUTE CHANGES: +6 routes (676 → 682; OpenAPI 519 → 524): GET/POST /platform/email/broadcasts, POST /platform/email/broadcasts/preview-audience, GET /platform/email/broadcasts/:id, POST /platform/email/broadcasts/:id/send, POST /platform/email/broadcasts/:id/cancel (baseline updated)
COMMIT: oms-backend 3240c67, oms-prod-dev 2039f04
POST-PURGE REPORT: No test data found
```

## Notes
- **Audience builder:** supports roles, org units (with child units), user types, vendor scope (`ALL_ACCREDITED`, `GROUP`, `CHOSEN`), and chosen users; always excludes inactive users, platform accounts, and users without an email address.
- **Safety & throttling:** typing the exact recipient count is required before queueing; outbox rows are spaced deterministically by `ceil(60000 / throttlePerMinute) ms`; cancelling deletes queued outbox rows and marks queued messages `CANCELLED`.
- **Verified live** against restarted `:4000` backend, `:3000` frontend, and `DIEZ-BUILD-DB` using `ZZ_E2E` `.test` accounts only; post-purge `REPORT`: `No test data found`.
