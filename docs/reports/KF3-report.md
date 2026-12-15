# KF3 · Evidence and pillar change

- Added the case-scoped candidate Evidence route. It shows the evidence, read-only CV profile, flags and change history. Rated pillars accept a reasoned change, and a 409 reloads the evaluation. The relevance and score-again actions follow the server capability and verify permission.
- Reused the candidate explanation, safe quote component, Button, Textarea, native radio groups and the Selection client. No files removed.
- Backend probes: evidence, score again, pillar update and experience update refused the connection. F-K3 **DEFERRED**. No screenshot taken.
- Contract gaps: the checked-out KB5 service emits six level records rather than the five in the written spec, uses `pillars` rather than the original `cvScores` container, and accepts `rating` or `scorePct` instead of `level`. The UI uses the written contract and renders server-supplied level labels. Runtime parity remains unverified.
- Commit recorded in the KSCR UI runbook log.

## 15 December retest

F-K3 passed with a synthetic evaluation. The test verified the reason requirement, the history entry and restoration of the original rating. The evidence page now uses a named section inside the app’s main landmark. Axe and the 390 px evidence check passed.

Live run **DEFERRED**. OMS returned HTTP 401 to unauthenticated probes. No isolated live fixture was configured, and the existing fixture command points to a missing entrypoint. Contract parity remains unverified.
