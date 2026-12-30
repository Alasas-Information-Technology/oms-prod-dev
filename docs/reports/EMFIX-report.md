FAIL
RAW TOKEN IN RESPONSES: 0 (POST /authorization/users/:id/invite, POST /authorization/users/:id/reset-password, POST /authorization/users — rawToken/invitationToken removed; only GET /test-support/e2e/user-token/:userId returns cached tokens for ZZ_E2E users)
WORDING WRITTEN: IDENTITY_EMAIL_VERIFY, IDENTITY_EMAIL_CHANGE_NOTICE, IDENTITY_PORTAL_INVITATION, SOURCING_VENDOR_INVITATION, SOURCING_DEADLINE_EXTENSION, SOURCING_DEADLINE_REMINDER, VENDOR_DOC_EXPIRY_REMINDER, VENDOR_USER_INVITATION, USER_PASSWORD_RESET (listed with subjects and plain-text bodies in docs/reports/EM-WORDING.md)
PUBLISHED BY ON SCREEN: no (backend DB history row confirmed version_no=2, status=PUBLISHED, publishedByName="ZZ James", change_note="Published by James test"; Chrome wait timed out because the existing :3000 next dev server entered repeated navigation/refresh loops)
F-IK1..F-IK4 IN CHROME: NOT RUN (same :3000 next dev navigation loop blocked the Chrome Playwright run; all 5 intake Jest suites passed 22/22 in EM7)
COMMIT: oms-backend ea920d4 (branch festival-themes — not v5-requisition; EM1–EM7 commits are on festival-themes)
POST-PURGE REPORT: No test data found

# Notes
- `verify:structure` ran all 5 checks: architecture OK, `nest build` OK, routes/OpenAPI snapshot 0 diff (682 routes, 524 paths), circular deps 1 baseline / 0 new, unit tests 1443 passed / 1 failed (`users.service.spec.ts` old `invitationToken` assertion). Fixed `users.service.spec.ts` and re-ran `users.service.spec.ts` + `user-credentials.service.spec.ts` (2/2 suites, 19/19 tests passed).
- Live HTTP test confirmed `invite` (`invHasRaw: false, invExpires: true`), `reset-password` (`rstHasRaw: false, rstExpires: true`), and `GET /test-support/e2e/user-token/:userId` (`200`, `testSupportHasToken: true`).
- `oms-backend` branch note: HEAD is on `festival-themes` (not `v5-requisition`). All EM1–EM7 and EMFIX commits live on `festival-themes`.
- To complete the two remaining Chrome checks, restart the `:3000` `next dev` process cleanly and re-run the Chrome `Published by ZZ James` and `F-IK1..F-IK4` checks.
