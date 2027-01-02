# KF1 · Scoring criteria

- Built the Scoring criteria tab in the job-family sheet, with read-only weights, draft confirmation, per-pillar editing, required reason, field and summary errors, and version history.
- Reused the existing Sheet, Tabs, Button, Input, Switch, Textarea, Badge, confirmation hook and KSCR client. No existing files removed.
- Backend probe: configured OMS API refused the connection (ECONNREFUSED). F-K1 **DEFERRED**. The fixture test requires an isolated seeded family and API-authenticated state. No screenshot taken.
- Contract gaps: the checked-out KB2 implementation uses `defaultWeights` and `kscrRoleVersion` in its read, while section 6.4 names `weights` and `version`. The UI follows the written contract. Runtime parity could not be checked.
- Commit recorded in the KSCR UI runbook log.

## 15 December retest

F-K1 passed with an isolated, in-memory test family. The browser drafted criteria, saved a keyword change with a reason, displayed the history entry and restored the starting criteria. Axe and the 390 px sheet check passed.

Live run **DEFERRED**. OMS returned HTTP 401 to unauthenticated probes. No isolated live fixture was configured, and the existing fixture command points to a missing entrypoint. Contract parity remains unverified.
