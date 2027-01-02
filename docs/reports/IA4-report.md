# IA4 One Approvals inbox

ApprovalInboxPage offers All, Requests, Leave and Attendance. The engine queue uses its existing list and summary, filtered by subject. Leave uses the engine only. The registry and row link pass the actual task ID. Direct links reuse cached rows or search the signed-in queue across pages, then verify the current task on the instance before showing DecisionPanel.

AttendanceManagerInbox retains its assigned corrections list, dialog and decision call. It rechecks pending assignment before submitting. Removed the two standalone approval pages and the demo inbox. Updated next.config.ts and internal navigation. Employee tracking stays in My space.

## Checks

| Check | Result |
| --- | --- |
| Leave and attendance 308 filters and task ID preservation | PASS |
| Manager task panel and both decisions | DEFERRED. No live manager session or API. The browser test intercepts decision submissions to avoid modifying existing records. Actual persistence still needs disposable DEV data. |
| Next route generation | PASS |
| Project type check | FAIL with 202 errors, zero in changed files |
| Changed-file TypeScript diagnostics and ESLint | PASS across 10 files, zero errors and zero warnings |

Ran `npx playwright test e2e/unified-inbox.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` with one pass and one skip. Ran `npx next typegen`, `npx tsc --noEmit`, scoped compiler diagnostics, `npx eslint <changed files>` and `git diff --cached --check`.

## Contract gaps and differences

GET /home/needs-you and GET /navigation/resolve both refused connections. No live response could be compared. Attendance remains a separate filter per Q4. Requests uses the engine’s REQUISITION_LINE subject. The task lookup uses the paged queue because there is no single task read in the client. Are disposable decision fixtures available for a live rerun?

Find the containing commit with `git log -1 --format=%h -- docs/reports/IA4-report.md`.
