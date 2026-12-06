# UI1 · Requisition settings

Rebuilt `/app/settings/requisitions` around the API registry. The page includes responsive group navigation, typed and read-only controls, dependencies, validation, undo and reset, an audited save, conflict recovery, a leave guard and paged history. It uses the save response to update the page. History loads on demand, and a save conflict triggers one fresh settings read. Cross-field checks run on the server because the contract supplies their text and keys only.

**Files** — `app/app/settings/requisitions/page.tsx`, `lib/requisition-settings/{api,types}.ts`, `e2e/requisition-settings.{setup,spec}.ts`, `playwright.config.ts`, and this report.

**Reused** — Breadcrumb, Button, Badge, Dialog, Input, Label, Select, Skeleton, Switch, Table, Textarea, Sonner, React Query provider and the app Axios client. The existing ApprovalSaveBar serves the approval publisher with version-specific actions. Settings uses a page-local bar. The replaced page had no orphaned shared components.

| ID | Status | Result |
| --- | --- | --- |
| F-1 | NOT RUN | Save and history test authored. Login blocked setup. |
| F-2 | NOT RUN | Merged with F-1. Login blocked setup. |
| F-3 | NOT RUN | Conflict test authored. Login blocked setup. |

**Verification commands**

- `npx eslint <changed TS/TSX files>` · 0 errors and 0 warnings after. Original page lint returned 0 errors and 0 warnings before editing. The committed Playwright config baseline was checked separately with the same result.
- `npx tsc --noEmit` · 0 errors attributed to UI1 files and 527 repository errors outside them, including 80 in generated Next.js files. FAST UI TESTS calls for one end-of-task type check, so no before total was collected.
- `npx playwright test e2e/requisition-settings.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` · global setup failed. One targeted diagnostic rerun with `-g 'F-1 / F-2'` confirmed the login error. No settings writes were reached.

## Contract gaps

Section 6.1 could not be verified against the running service. `GET /api/v1/health` returned HTTP 200. `POST /api/v1/auth/login` with the configured test administrator returned HTTP 409 with code `CONFIRM_REVOKE_OLDEST`. This is an authentication blocker outside section 6.1. The administrator needs a free session slot before the authenticated tests can run.

## Differences from the spec

Canvas artboards were inaccessible. Layout follows the written spec and existing UI tokens. The two permitted screenshots (two changes with one error, and review dialog) were blocked at login. The history screenshot exceeds the two-image cap, and 390 px and accessibility verification are deferred to UI6 under FAST UI TESTS.

**Open question** — Which existing test administrator session can be signed out to free a slot?

**Commit** — `approval-config-ui: UI1 Rebuild requisition settings`. Resolve the commit hash from the repository with `git log -1 --format=%H -- docs/reports/UI1-report.md`.
