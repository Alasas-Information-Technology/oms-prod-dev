# UI5 · Publish, history, bindings and rules

Added review and publish with server changes, impact, preview status, issue links, an audited note and conflict recovery. History lists published versions and supports read-only viewing, comparison and restoration into a draft. Used for and Rules update the same autosaved definition as the route editor. Managers can create a catalog-backed process and open its draft. Version, history and compare requests load on demand.

**Files** — Approval editor and list, `ApprovalBindings.tsx`, `ApprovalHistory.tsx`, `ApprovalRules.tsx`, `NewApprovalProcess.tsx`, `ReviewApprovalDraft.tsx`, condition builder, draft hook, approval client, Playwright config and `e2e/approval-publish.spec.ts`.

**Reused** — Button, Badge, Dialog, Input, Textarea, Label, Select, Switch, Checkbox, RadioGroup, ToggleGroup, Table, Skeleton, Tabs, RouteRail, ConditionBuilder, session preview, existing API client, Sonner and React Query.

| ID | Status | Result |
| --- | --- | --- |
| F-7 | NOT RUN | Publish, History and list test authored. Administrator login blocked setup. |
| F-8 | NOT RUN | Compare, restore and discard test authored. Administrator login blocked setup. |
| F-11 | NOT RUN | Deferred to UI6 under the two-test cap. |

**Commands**

- `npx eslint <changed TS/TSX files>` · 0 errors and warnings on existing baseline files and final changed files. `git diff --check` passed.
- `npx tsc --noEmit` · 528 initial diagnostics, including one corrected UI5 type error. A focused compiler check of final UI5 files, including the spec, found 0 diagnostics. The project check reported 527 elsewhere. FAST UI TESTS specifies no before type check.
- `npx playwright test e2e/approval-publish.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` · stopped during global setup before any sandbox writes. Publish and History screenshots were blocked.

## Contract gaps

`GET /api/v1/health` returned 200. `POST /api/v1/auth/login` returned HTTP 409 with code `CONFIRM_REVOKE_OLDEST`. The publish, restore and comparison responses could not be verified against the running service. The UI3 draft-changes 404 remains unverified against the current deployment. The publish dialog requires the server change list before enabling submission.

## Differences from the spec

The Rules screenshot is deferred because FAST UI TESTS permits two screenshots. The written spec and current Approvals design guided implementation while the canvas required sign-in. Previous unstaged styling and list controls were preserved.

**Open question** — Which test administrator session can be signed out to unblock the suite?

**Commit** — `approval-config-ui: UI5 Finish approval configuration workflows`. Resolve the hash with `git log -1 --format=%H -- docs/reports/UI5-report.md`.
