# KF5 · Fairness report and checks

- Added the permission-gated fairness report, with searchable requisition-line and family pickers, dates, outcome, the exact explanation, aggregate tables and API notes. Four-fifths and small-sample results have text labels. Tables scroll within their own container at narrow widths.
- Reused the sourcing and KSCR list clients, the Selection API client, shared Input, Button, Table and the navigation permission map. No files removed. This screen reads aggregate results only.
- Configured one API login for each named KF Playwright invocation, with temporary session state kept outside the checkout. Test fixtures must be explicitly supplied through the environment.
- Backend probes: the fairness endpoint and both picker dependencies refused the connection. **F-K5 DEFERRED** and **F-KX DEFERRED**. The latter covers the five screens at 390 px with axe. No screenshots or rendered checks were captured.
- Verification: scoped ESLint returned zero errors or warnings, `git diff --check` passed and Playwright discovery listed six test IDs. The project type check reported 202 diagnostics outside the changed files.
- Contract gaps: runtime payloads were unavailable. The fairness report uses descriptive, aggregate group results. Its existing line and family pickers depend on their list endpoints being readable by the intended user.
- Commit recorded in the KSCR UI runbook log.

## 15 December retest

F-K5 and F-KX passed with synthetic data. Axe reported zero violations in all five tested page sections at 390 × 844, with no horizontal viewport overflow. The fairness table’s scroll container is now labelled and keyboard-focusable. Arrow Right scrolled the table at 390 px.

Live run **DEFERRED**. OMS returned HTTP 401 to unauthenticated probes. No isolated live fixture was configured, and the existing fixture command points to a missing entrypoint. Contract parity remains unverified.
