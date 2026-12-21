# KF2 · Candidate card

- The existing Candidates view is `SourcingCvsTab`, which uses the sourcing case candidate list. It remains the received-order view. Added ranked cards, evidence and scores, lazy similar-CV reads, and session-backed Excel/PDF downloads.
- Reused Button, Badge, the existing case tab, the Axios client and the standard backend proxy. No files removed. Quotes use text nodes and mark elements.
- Backend probes: ranked candidates, similar CVs, Excel and PDF each refused the connection. F-K2 **DEFERRED**. Requires an isolated case with ranked synthetic candidates and working export. No screenshot taken.
- Contract gaps: no runtime response available. The checked-out backend scoring service returns a `candidates` array with `finalScore` and `band`, whereas the frozen list contract calls for `items`, `cvScore` and `bandText`. The UI follows the written contract. Ordering is server-owned.
- Commit recorded in the KSCR UI runbook log.

## 15 December retest

F-K2 passed with two synthetic ranked candidates. The test verified the order, expandable panels and a browser download from the fixture endpoint. The card now labels missing mandatory requirements explicitly. Axe and the 390 px candidate score panel check passed. The live workbook and PDF generators were outside this run.

Live run **DEFERRED**. OMS returned HTTP 401 to unauthenticated probes. No isolated live fixture was configured, and the existing fixture command points to a missing entrypoint. Contract parity remains unverified.
