# UI4 · Test this route

Added the route test panel with recent-request lookup and a typed sample form. The panel sits beside the step at 1440 px, below it at intermediate widths, and opens in a full-screen dialog on phones. Draft previews send the current editor definition, and published previews use the version endpoint. Results display the server summary, approvers, reasons and consequences. An edit marks the result stale and hides the step’s sample count. The last result per process is available to UI5 through guarded session storage.

**Files** — `RouteTestPanel.tsx`, changes to the editor, step panel, user picker and draft hook, the process page key, `lib/approval-config/preview-session.ts`, Playwright config and `e2e/approval-preview.spec.ts`.

**Reused** — Button, Badge, Dialog, Input, Select, ToggleGroup, existing user picker, React Query, the existing approval client and current design tokens. Catalog loading is deferred until Describe one on a published route. Both lookups use a 300 ms debounce.

| ID | Status | Result |
| --- | --- | --- |
| F-6 | NOT RUN | The spec covers Finance at AED 37,000 and AED 0 and checks the exact fils values posted. Login blocked setup. |

**Commands**

- `npx eslint <changed TS/TSX files>` · baseline checked files and final changed files reported 0 errors and 0 warnings. `git diff --check` passed.
- `npx tsc --noEmit` · 0 diagnostics attributed to UI4 files and 527 outside them. FAST UI TESTS requires no before type check.
- `npx playwright test e2e/approval-preview.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` · global setup stopped at administrator login. The desktop result screenshot was blocked.

## Contract gaps

`GET /api/v1/health` returned 200. `POST /api/v1/auth/login` returned HTTP 409 with code `CONFIRM_REVOKE_OLDEST`. No authenticated preview response was available to verify the contract. The prior signed-in browser was unavailable for manual verification.

## Differences from the spec

The requested 390 px check and screenshot are deferred to UI6 under FAST UI TESTS. The 1440 px result screenshot requires a successful F-6 run.

**Open question** — Which existing test administrator session can be signed out to free a slot?

**Commit** — `approval-config-ui: UI4 Test an approval route`. Resolve the hash with `git log -1 --format=%H -- docs/reports/UI4-report.md`.
