# U8 · Requisition presets, Brain and FLEXIS results

## Found

WU1 was already committed at `4f2b061`. WU2 made the profile preset editable and added scoring controls to Review and the advice screen. The wizard still held separate need and job-description text fields, offered legacy engagement periods, and put the advice choices in a separate table.

## Delivered

- Merged need and job-description additions into one field for the role being edited, with a 4,000-character counter and the server-provided minimum when a standard description is missing.
- Moved editing to Brain with accessible pillar sliders, server ranges, family marks, pass marks, a live total, reset and server validation. Review shows the saved weights with an Edit in Brain action.
- Used catalog engagement periods in the native range and the narrow-screen radio layout. The old-draft reset notice remains visible until a period is chosen.
- Moved route, proposal and whole-set scoring choices into FLEXIS results. The server refreshes the summary after each save. Request details and approval decisions show the merged text, frozen weights and persisted FLEXIS rows.
- Reused the request-flow client, approver advice section, Button, Textarea, RadioGroup and Popover. Removed the separate Build your request component.

## Verification

| Check | Result |
| --- | --- |
| R7-F2, R7-F4 | DEFERRED. Back end unreachable from this environment. |
| R8-F1, R8-F2, R8-F3, R8-F4, R8-F5 | DEFERRED. Back end unreachable from this environment. |
| Playwright discovery | PASS. Chromium discovered both tests in the U8 spec. |
| Focused component regression | PASS. 2 tests passed. |
| ESLint on changed files | PASS. |
| Production build | PASS with an isolated Next.js output directory. |
| TypeScript | No diagnostics in changed files. The repository-wide command reports existing errors elsewhere. |

## Contract differences

- B8 lists `GET /requisition/catalog`. The committed controller exposes `GET /requisition/request-catalog`. The client tries the reported path first and uses the controller path on 404.
- Draft saves send `jdAdditionalText` and omit `needText`. The existing read-only extraction endpoint still expects `needText`. The frontend proxy translates the merged field for that endpoint so the browser never sends the legacy key.
- The active wizard and draft save contract expose one editable role line. Brain and FLEXIS render multiple scoring lines when the API supplies them. No multi-line text-write contract was available.
- W2-CHECK confirms the weight source is `REQUESTER`, correcting the older W2 log’s `USER` wording. When the requester has no original route, the UI keeps the other answers via a supported mix batch because the back end rejects `pickAll: YOURS` for that route state.
- The handoff contains no API for creating and deleting isolated job families and profiles. The live suite requires a provisioner configured with `E2E_R8_FIXTURE_PATH`, isolated `ZZ_E2E_R8` records, and an advisor double. No real records or test rows were touched.

Commit: `request-flow-ui: U8 preset, KSCR sliders, engagement period, mix on FLEXIS results`. The runbook log records the hash.
