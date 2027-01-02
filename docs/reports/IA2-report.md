# IA2 Home and My space

Home now loads Needs you through the home API proxy, isolates failed cards, and shows creators a New request shortcut and their three latest requests. UserDashboardPage and DashboardSwitcher filter the five existing views by role, hide VP and omit the selector for one view.

The routes under app/app/me reuse Tabs, EmployeeDetailShell in self mode, LeaveWorkspace, employee requests from LeaveApprovalsWorkspace, AttendanceWorkspace and the account tabs. WorkManagementWorkspace opens WorkEntryEditor in a dated sheet with inquiry replies. The employee context gates outsourced work reports on the server and in navigation.

Removed the old dashboard pages, widget directory, registry, fixtures and dashboard client, browser-only My documents, sample leave fallback and placeholder account details. Moved the standalone employee pages into My space. next.config.ts preserves old links. D6 retains four existing sample views unchanged.

## Verification

| Check | Result |
| --- | --- |
| Manual HTTP GET with redirects disabled | PASS for all nine old URLs, including the date query. Dashboard and My documents return 307 and the other seven return 308. |
| Home roles and one failed card | DEFERRED pending the API and persona logins |
| My space at 390 px, dated panel and inquiry reply | DEFERRED pending the API, personas and a disposable work date |
| eslint on changed files | PASS with 0 errors and 2 warnings for hook dependencies and an unused variable |
| npx next typegen and npx tsc --noEmit | Type generation PASS. Project type check FAIL with 202 errors, 0 in changed files. |
| git diff --cached --check | PASS |

## Contract gaps

GET /home/needs-you and GET /navigation/resolve refused connections before implementation. Health was also unreachable. Built against the documented contract. Live payloads and authenticated destinations remain unverified.

## Differences and open questions

Multi-role priority is assumed to be HR, department head, section head, requestor, then outsource team. Confirm this order for mixed roles. Unlinked accounts have Security only.

Find the containing commit with `git log -1 --format=%h -- docs/reports/IA2-report.md`.

`npx playwright test e2e/home-space.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --reporter=line` initially skipped My space and failed to launch Chromium for Home. Installed the missing headless shell and reran only Home with `-g 'Home roles and partial failure'`. It skipped at the persona prerequisite. Neither authenticated scenario ran.
