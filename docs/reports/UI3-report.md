# UI3 · Edit an approval route in a draft

The route editor now starts and discards drafts, autosaves the latest definition with the server revision, handles conflicts, and retrieves the change count after saves. The step panel includes catalog-driven resolver and fallback controls, a nested condition builder, quorum, actions, time limits and step kind. The rail supports adding stops and parallel steps, moving and removing steps, and displaying server validation. The wide editor layout from the preceding design pass is included in this commit because it shares the editor file.

**Files** — `ApprovalProcessEditor.tsx`, `RouteRail.tsx`, `DraftStepPanel.tsx`, `ConditionBuilder.tsx`, `RouteEditorControls.tsx`, `draft-route.ts`, and `useApprovalDraft.ts` under `components/approval/settings/`, the catalog option type, `e2e/approval-draft.spec.ts`, `playwright.config.ts`, and this report.

**Reused** — Button, Badge, Dialog, DropdownMenu, Input, Select, Checkbox, RadioGroup, ToggleGroup, Skeleton, Tabs, PageBarBreadcrumbs, the confirmation provider, Sonner, React Query and the approval configuration client. The condition builder and form controls are shared within approval configuration.

| ID | Status | Result |
| --- | --- | --- |
| F-5 | NOT RUN | Playwright login blocked setup. Manual sandbox check confirmed draft creation and a time-limit edit persisted after reload. |
| F-6 | NOT RUN | Playwright login blocked setup. Manual check showed the condition editor and validation chips. A revision conflict interrupted verification of the saved sentence. |
| F-9 | NOT RUN | Deferred to UI6 under the two-test limit. The Move dialog opened manually. |

**Commands**

- `npx eslint <changed TS/TSX files>` and `git diff --check` · 0 lint errors and warnings before and after, and no whitespace errors.
- `npx tsc --noEmit` · 528 initial diagnostics, including one in UI3 that was corrected. A focused TypeScript compiler check of all final UI3 files, including the spec, found 0 diagnostics. The initial project check reported 527 elsewhere. FAST UI TESTS specifies no before type check.
- `npx playwright test e2e/approval-draft.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` · administrator login returned HTTP 409 `CONFIRM_REVOKE_OLDEST` before sandbox setup. Neither screenshot was captured.

## Contract gaps

Authenticated `GET /api/v1/approval/config/processes/E6451640-34D3-4F3D-9928-EE42C6DD1227/draft/changes` returned HTTP 404 with `{"code":"NOT_FOUND","message":"Cannot GET /api/v1/approval/config/processes/E6451640-34D3-4F3D-9928-EE42C6DD1227/draft/changes","details":null}`. The editor shows an error with Retry changes. The publish button can open the placeholder without an asserted count. A signed-in Chrome check used only the sandbox, which was back in live mode with no draft at the end.

## Differences from the spec

Publishing remains a placeholder for UI5. In-app link navigation waits for pending saves. Closing or reloading the browser triggers its unsaved-changes prompt and attempts a flush, with completion subject to browser unload behavior. The supplied written spec and existing Approvals layout guided the UI because the canvas requires sign-in.

**Open questions** — When will the running backend expose draft changes, and which administrator session can be signed out for the automated run?

**Commit** — `approval-config-ui: UI3 Edit approval route drafts`. Resolve the hash with `git log -1 --format=%H -- docs/reports/UI3-report.md`.
