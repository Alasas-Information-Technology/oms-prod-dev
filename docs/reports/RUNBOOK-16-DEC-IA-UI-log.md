# IA UI runbook log · IA1 through IA6

All six implementations and task reports are committed. Live verification remains partial. The two IB1 GET probes refused connections before each task, so implementation followed the documented contracts. No live contract differences could be established.

| Task | Status | Commit | PASS | FAIL | SLOW | DEFERRED |
| --- | --- | --- | --- | --- | --- | --- |
| [IA1 Redirect map](IA1-report.md) | Committed | 75d6945 | Chromium 1 passed, 22 redirects and 2 public 404s. Lint 1 warning | Project TypeScript 242 errors | None | Authenticated resolver, access denial, vendor 404 and login |
| [IA2 Home and My space](IA2-report.md) | Committed | 50d8b37 | 9 manual HTTP redirects. Lint 2 warnings | Project TypeScript 202 errors | None | Both Chromium scenarios, including role views, partial failure, mobile tabs and work report inquiry |
| [IA3 Request hub](IA3-report.md) | Committed | 420cb37 | Chromium 1 passed, 11 redirects. Lint clean | Project TypeScript 202 errors | None | Requester and approver actions, anchors and CV evidence. Amendment panel awaits real data under §5.2 |
| [IA4 Approvals](IA4-report.md) | Committed | 86691f1 | Chromium 1 passed, 2 filters and task link. Lint clean | Project TypeScript 202 errors | None | Manager panel and decision forms. Live persistence requires disposable assignments |
| [IA5 Module tabs](IA5-report.md) | Committed | 012aa40 | Chromium 1 passed, 8 redirects. Lint clean | Project TypeScript 202 errors | None | Restricted tab fallback and authenticated 404 checks |
| [IA6 Settings and administration](IA6-report.md) | Committed | c337cde | Chromium 1 passed, 16 redirects. Lint clean | Project TypeScript 203 errors on the single run, including one chart error fixed afterward | None | Administrator and HR cards and authenticated landing pages |

Each task finished with zero TypeScript and lint errors in changed files. IA6’s final scoped compiler check covered 37 files. Its remaining 202 project diagnostics matched IA5 by file and count. No test hit the 60-second limit. IA2’s initial browser launch error was resolved by installing the missing shell. Its targeted retry skipped at the persona prerequisite.

## Outstanding verification

- Run authenticated scenarios with the DEV API, required personas and disposable records. HTTP redirect checks verify the status and Location before sign-in.
- Check R10-6 requester evidence access against the selection controller’s permission guard. The gate was left unchanged.
- IA4’s browser test intercepts submissions to protect existing records. Confirm persistence and restore test data in a disposable environment.
- IA7 is outside this run.
