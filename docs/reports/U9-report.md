# U9 · One mix table on the FLEXIS results

## Found

The Review screen used route descriptions as FLEXIS answers for Brain parameters. The results screen put the route and scoring weights in separate sections and only showed some proposed answers. The summary used the older approval-step fields, which could surface an email as a name.

## Delivered

- Replaced the scattered choices with one table containing all eleven B9 parameters in server order. The table stacks each parameter at phone widths and shows profile tags, proposal reasons and the final choice.
- Kept the route recommendation and fit above the table. Moved alternate route selection and the per-line six-pillar comparison into the table. Removed the old Brain comparison from the active results view and deleted its route-derived answer formatting.
- Reused the request-flow API client, Card, Button, RadioGroup, Textarea and weight reason popovers. A save refreshes the server summary. The grade message and submission availability follow the server result. The summary and requisition person fields show display names where available.
- Updated the wizard and results components, request-detail name rendering, and request-flow types. Added one Playwright spec and extended the existing fixture helper to accept Revision 9.

## Contract differences

- Followed the backend report’s nested `yours` and `flexis` values, `lines` for per-line weights, and `summary.approvers` with `stepName` and `displayName`. The report spells out `lines` and the summary fields that the spec’s row excerpt omits. Both mix methods use `/requisition/requests/:id/advice/mix`.
- The prefix-free preflight URL specified in the runbook returned 404. The app’s existing proxy uses the backend’s `/api/v1` prefix, whose job-families route returned 401 without authentication.

## Verification

| Check | Result |
| --- | --- |
| R9-F1, including axe at 1440 px and 390 px | DEFERRED. Chromium discovered the test. The isolated fixture and advisor double are unavailable without `E2E_R9_FIXTURE_PATH`. API test sign-in also returned HTTP 409. No existing session was revoked, and no fixture or real requisition record was changed. |
| Local component smoke | PASS. Rendered the eleven rows from the B9 shape, confirmed the proposal and grade messages, and selected Yours through the level control. |
| TypeScript | Zero diagnostics in changed files, including the Playwright spec. The full `tsc --noEmit` command remains blocked by 198 existing diagnostics elsewhere. A compiler comparison against HEAD found identical diagnostics. |
| ESLint on changed files | PASS. Zero warnings and errors. |
| Production build | PASS. `NEXT_DIST_DIR=.next-verify npm run build:raw` exited 0. The project build config skips TypeScript validation, so the standalone check is reported separately. |

Commit message `request-flow-ui: U9 one mix table on the FLEXIS results`. The runbook log records the commit SHA.
