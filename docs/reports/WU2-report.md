# WU2 · Profile presets and scoring weights

## Found

The wizard locked Level, Location, and grades after choosing a profile. The Review, advice, request and approval screens had no line scoring table.

## Delivered

- The job level picker and the Brain and Budget controls expose the saved preset, identify server-reported changes and reset individual fields. Switching profiles asks before replacing the preset.
- Review and the advice comparison share a line scoring panel, including server limits and total, debounced saves, copy actions, and FLEXIS reasons available on focus and tap.
- The request and approval decision surfaces render server-saved weights with differences highlighted. Review and submission use server validation.
- Reused the request-flow client, Button, Input, Popover, confirmation provider and existing layout. Removed the locked Brain and read-only grade branches.

## Verification

| Check | Result |
| --- | --- |
| R7-F2 | DEFERRED. Back end unreachable from this environment. |
| R7-F3 | DEFERRED. Back end unreachable from this environment. |
| R7-F4 and axe at 390 and 1440 px | DEFERRED. Back end unreachable from this environment. |
| Playwright discovery | PASS. Both Revision 7 Chromium specs were discovered. |
| Preset component regression tests | PASS, 2 tests. |
| ESLint on changed files | PASS. |
| Production build | PASS. Next.js uses the repository’s existing setting that skips type checking during build. |
| Type check | The repository-wide command still reports existing diagnostics outside the changed files. |

## Contract notes

The explicit paths shared by spec section 8 and the back-end log agree. The log adds concrete paths for draft operations, validation, submit/resubmit, request read and advice. The active request read supplies scoring and profile changes at the single-line root, while the approval adapter supplies these fields in the card attributes. The advice response for the active line emits a flat array of pillar weights. The UI reads the refreshed request scoring after advice to get the line association and server eligibility for applying FLEXIS.

No public create/delete API for isolated job family and profile fixtures appears in the handoff. As in WU1, the Playwright suite requires a test-only provisioning route, configured by `E2E_R7_FIXTURE_PATH`. Live fixture setup, cleanup and example flows remain unverified.

Commit: `request-flow-ui: WU2 profile preset and scoring weights`. See the UI runbook log for the hash.
