# 7 December 2026 front-end runbook log

The back-end handoff records W1, W2 and W3 as complete at `91b8eda`, `2eec4f8` and `ec28ea9`. The frontend `.env` base URL resolved to `http://localhost:4000`. The preflight `GET http://localhost:4000/kscr/job-families` was refused before an HTTP response.

| Step | Status | Commit | Test IDs and results |
| --- | --- | --- | --- |
| WU1 | Implemented | `4f2b061` | R7-F1 DEFERRED. HR Scoring axe at 390 px and 1440 px DEFERRED. Reason: back end unreachable from this environment. |
| WU2 | Implemented | `cc7295f` | R7-F2, R7-F3 and R7-F4 DEFERRED. Scoring panel axe at 390 px and 1440 px DEFERRED. Reason: back end unreachable from this environment. |

## Local verification

- ESLint on the changed files passed with zero errors and zero warnings.
- Production build passed. The repo's existing Next.js configuration skips TypeScript validation during production builds.
- A separate `tsc --noEmit --incremental false` reported zero diagnostics in the files changed by the run and 198 existing TypeScript errors elsewhere. Repository-wide type checking remains failing.
- Both Chromium specs were discovered by Playwright. The two focused component regression tests passed.
- No test rows were created. The handoff lists no public create/delete route for isolated job families and profiles. Live specs require a test-only provisioning route configured through `E2E_R7_FIXTURE_PATH` and guard the `ZZ_E2E_R7` namespace.

## Route contract

The explicit shared paths match section 8. For operations where section 8 names the behavior without spelling out the URL, the implementation uses the final paths in the handoff. The active request read provides the single line's scoring and changed fields, and the approval adapter includes them in card attributes. The advice payload is flat for the active line, so the UI refreshes the request read after advice to obtain the persisted line scoring.

Step reports: [WU1](WU1-report.md) and [WU2](WU2-report.md).
