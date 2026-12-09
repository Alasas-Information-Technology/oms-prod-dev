# 7 December 2026 front-end runbook B

B8 is complete in the back-end handoff. The log records PASS and commit `88d15e6`, and the B8 report is present. The frontend `.env` preflight called `GET http://localhost:4000/kscr/job-families`. The connection was refused before any HTTP response.

| Step | Status | Commit | Test IDs and results |
| --- | --- | --- | --- |
| WU1 | Skipped, already implemented | `4f2b061` | R7-F1 and HR Scoring axe DEFERRED. Back end unreachable from this environment. Prior results carried forward. |
| U8 | Implemented | `b0a7202` | R7-F2, R7-F4 and R8-F1 through R8-F5 DEFERRED. Back end unreachable from this environment. |

## Verification and handoff notes

- The isolated production build and ESLint on changed files passed. Two component regression tests passed. Playwright discovered both U8 Chromium tests.
- Repository-wide TypeScript validation reported 198 existing errors elsewhere and zero diagnostics in the U8 files.
- B8 reports `GET /requisition/catalog`, while the committed controller exposes `GET /requisition/request-catalog`. The frontend uses the reported URL first and falls back on 404. The frontend proxy translates the merged field only for the legacy non-persisting extract operation. The draft save does not send `needText`.
- W2-CHECK supersedes the original W2 log’s `USER` spelling. The scoring API uses `REQUESTER`.
- No fixture rows were created. The live specs require an API fixture provisioner for `ZZ_E2E_R8` records and a FLEXIS test double. No back-end code or database changes were made.

Step reports: [WU1](WU1-report.md) and [U8](U8-report.md).
