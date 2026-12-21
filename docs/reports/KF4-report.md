# KF4 · Meaning search

- Added permission-gated meaning search and navigation. A result shows the API’s matching text, section, stage and similarity, and opens evidence. Used an ID-only Selection evidence route when the frozen search response has no case ID.
- Reused the Selection client, Button, Input, navigation map and evidence page. No files removed. Queries and excerpts stay out of logs and reports.
- Backend probe: meaning search refused the connection. F-K4 **DEFERRED**. No screenshot taken.
- Contract gaps: the checked-out KB6 service uses `requisitionNo`, `status`, `section`, and numeric similarity, while section 6.4 specifies `requestNo`, `stageText`, `sectionText` and `similarityText`. The UI follows the written contract. Runtime parity remains unverified.
- Commit recorded in the KSCR UI runbook log.

## 15 December retest

F-K4 passed with a synthetic search result and verified the link to candidate evidence. The search page now uses a named section inside the app’s main landmark. Axe and the 390 px check with results visible passed. Search indexing and relevance in the live service remain unverified.

Live run **DEFERRED**. OMS returned HTTP 401 to unauthenticated probes. No isolated live fixture was configured, and the existing fixture command points to a missing entrypoint. Contract parity remains unverified.
