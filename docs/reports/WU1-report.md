# WU1 · Job family scoring

## Found

Job families exposed ownership and description. Job profiles still called the retired weight and history routes.

## Delivered

- Job family scoring column and Scoring tab with six server-defined pillars, live total, pass marks, weighting profile, required reason and history.
- Removed profile-level weight controls. Linked profiles point to the Scoring tab on their families.
- Reused the existing KSCR proxy and client, Sheet, Tabs, Input, Button and Skeleton.

## Verification

| Check | Result |
| --- | --- |
| R7-F1 | DEFERRED. Back end unreachable from this environment. |
| Axe at 390 and 1440 px | DEFERRED. Back end unreachable from this environment. |

The environment file pointed to `http://localhost:4000/kscr/job-families`. GET was refused. The backend controllers provide family scoring reads and writes but expose no public API to create and delete isolated job families and profiles. The Playwright spec requires a test-only provisioning route set in `E2E_R7_FIXTURE_PATH`, and rejects fixtures outside the `ZZ_E2E_R7` namespace.

Commit: `request-flow-ui: WU1 job family scoring`.
