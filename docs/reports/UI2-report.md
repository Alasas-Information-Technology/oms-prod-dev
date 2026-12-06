# UI2 · Approval processes and the route rail

Replaced the approval settings workspace with a permission-gated process list and live route detail. The detail supports URL tabs and step selection, a numbered rail with parallel stages and conditional steps, server-authored step text, and a full-screen step dialog at mobile widths. The list and editor each make one configuration read on entry. Step and tab changes update the URL without a new request. The old workspace’s route remains the list entry point, and legacy links carrying `processId` redirect to the editor with a compatible tab and step.

**Files** — Approval settings routes and components, `lib/approval-config/{api,types}.ts`, the approval API forwarder, Settings navigation, approval Playwright spec and shared setup, and the obsolete settings sections in `lib/approval/{api,types}.ts`.

**Reused** — Breadcrumb, Button, Badge, Table, Tabs, Dialog, Skeleton, React Query, shared API client and backend proxy, and the app’s permission helper. The new shared RouteRail renders both the compact pills and the editor.

**Removed** — ApprovalSettingsWorkspace, ProcessesTab, StepSettingsTab, VersionsTab, HealthTab, ApprovalSaveBar, ApprovalChangeNoteDialog, ApprovalVersionCompareModal and ApprovalRoutePreviewModal, plus their unused frontend client methods and types.

| ID | Status | Result |
| --- | --- | --- |
| F-4 | NOT RUN | Sandbox list and conditional Finance test authored. Administrator sign-in blocked global setup. |
| F-10 | NOT RUN | Read-only 390 px check deferred to UI6 under FAST UI TESTS. |

**Commands**

- `npx eslint <changed TS/TSX files>` · original files had 30 errors and 23 warnings. Final changed files have 0 errors and 0 warnings.
- `npx tsc --noEmit` · 0 diagnostics attributed to UI2 files and 527 outside them. No before type total under FAST UI TESTS. Two remaining legacy lint findings were addressed after this run with type-only refinements.
- `npx playwright test e2e/approval-processes.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` · stopped in global setup before any sandbox write or screenshot. The shared login blocker makes a targeted test retry redundant.

## Contract gaps

Authenticated responses from section 6.2 are unverified. `GET /api/v1/health` returned 200, and an unauthenticated `GET /api/v1/approval/config/processes` returned 401 with code `UNAUTHORIZED` and message `Unauthorized`. The required administrator `POST /api/v1/auth/login` returned 409 with code `CONFIRM_REVOKE_OLDEST`. Checkout inspection also found no create-process or publish handlers in the approval configuration controller. Sandbox initialization could require those endpoints if no suitable live sandbox exists. Their deployed responses remain unverified.

## Differences from the spec

The canvas requires Claude sign-in. Implementation used the written spec and OMS tokens. New process and Edit route appear disabled for managers until UI5 and UI3 respectively. Rules and History retain their tab destinations for UI5. The two desktop screenshots were blocked by login, and the third screenshot and 390 px verification are deferred to UI6.

**Open question** — Which existing test administrator session can be signed out to free a slot?

**Commit** — `approval-config-ui: UI2 Build approval list and route rail`. Resolve the hash with `git log -1 --format=%H -- docs/reports/UI2-report.md`.
