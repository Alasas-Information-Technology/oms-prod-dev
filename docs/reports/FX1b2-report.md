Backend environment database: `DIEZ-BUILD-DB`
Database explicitly selected by database commands: `DIEZ-BUILD-DB`

# FX1b2 test persona credentials

Source: revision 1 in `oms-prod-dev/docs/REQUISITION-FLOW-V2-SPEC.md`. The older workspace-root copy was ignored. FX1b commit `1c046f9` and its report were present.

## Changes

- `oms-backend/test/e2e/e2e-seed.ts`: requires `E2E_PERSONA_PASSWORD` before connecting, checks the configured and connected database against the development allow-list, removes the password from persona records and CLI output, and suppresses SQL error payloads at the CLI boundary.
- `oms-backend/test/e2e/e2e-helpers.ts`: `loginAs` calls the login endpoint and fails on an unsuccessful response. Removed local JWT signing, the test-secret fallback and the associated synthetic permission mapping.
- `oms-prod-dev/docs/reports/FX1b2-report.md`: this report.

## Readiness and commands

`DB_DATABASE=DIEZ-BUILD-DB npm run check:readiness` succeeded before editing. Trimmed output:
```text
DIEZ-BUILD-DB
INFO d request master fixture rows count=12
48 of 48 PASS
```

`DB_DATABASE=DIEZ-BUILD-DB E2E_PERSONA_PASSWORD= npm run seed:e2e` exited 1 before connecting:
```text
Persona seed failed: Set E2E_PERSONA_PASSWORD before seeding or logging in as a test persona.
```

The normal environment supplies the password. The blank override exercised the failure branch. Neither the normal seed nor a login ran.

## Test results

| Test or deliverable | Result | Evidence |
| --- | --- | --- |
| Existing readiness | PASS | 48 of 48, fixture INFO count 12 |
| Seed without password | PASS | Exit 1 with the environment-variable instruction, before connecting |
| No JWT signing or old password constant in the two changed helpers | PASS | Targeted search returned zero lines |
| Seed twice, persona table, two login and catalog status proofs | NOT RUN | Existing seed conflicts with the required scope and idempotency |
| Draft cases W1, W2, W4, W6, W7, W10, W13, W14, E1–E7, reuse, HTTP V1, catalog headers, and autosave cases | NOT RUN | Stopped at item 1 |
| Revision cases and leftover test-request count | NOT RUN | Stopped at item 1. No test request was created |
| Readiness with three new minimums | NOT RUN | Item 4 was not started |

## Differences

The earlier pack seed unconditionally updates shared requisition settings under ordinary production keys, including its timestamp. Its repeat runs also update existing fixture rows and regenerate password hashes. This conflicts with the required test-only write scope and the second-run result of zero changed rows. I stopped item 1 before running the seed with credentials. Items 2–4 were not started. No database data was changed.

The old literal was removed from the named seed and helper. It remains in Git history and in unrelated demo scripts, documentation and tests listed below. The scan printed file names and line numbers only. These other callers were left in place at the item 1 stop.

- `oms-backend/db/seeds/demo-users.seed.ts:5,26,46,763`
- `oms-backend/scripts/force-update-password.js:16`
- `oms-backend/scripts/setup-df-personas.ts:16`
- `oms-backend/scripts/setup-test-db.ts:229`
- `oms-prod-dev/SEEDED_USERS_CREDENTIALS.md:4,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,47,48,49,50,55,57,59,61,63,68,70,72,76,78,82,86,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112`
- `oms-prod-dev/components/oms/demo/PersonaSwitcher.tsx:8`
- `oms-prod-dev/docs/DEMO-WALKTHROUGH.md:17,23,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,60,70,83,92,100,120,136,159,209,227,255,293,329,377,430`
- `oms-prod-dev/docs/EMPLOYEE-DETAIL-AUDIT.md:404`
- `oms-prod-dev/docs/PORTAL-SEPARATION-AND-USERS.md:156,241,274,305`
- `oms-prod-dev/e2e/employee-detail-acceptance.spec.ts:42`
- `oms-prod-dev/hooks/docs/DEMO-WALKTHROUGH.md:17,23,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,60,70,83,92,100,120,136,159,209,227,255,293,329,377,430`
- `oms-prod-dev/hooks/docs/PORTAL-SEPARATION-AND-USERS.md:156,241,274,305`
- `oms-prod-dev/lib/docs/DEMO-WALKTHROUGH.md:17,23,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,60,70,83,92,100,120,136,159,209,227,255,293,329,377,430`
- `oms-prod-dev/lib/docs/PORTAL-SEPARATION-AND-USERS.md:156,241,274,305`
- `oms-prod-dev/scratch/test_real_login_rbac.ts:10`
- `oms-prod-dev/scratch/test_requests_reload.js:53`
- `oms-prod-dev/scratch/verify_personas.js:92`
- `oms-prod-dev/scripts/setup-dv10-personas.ts:14`

## Type check

`./node_modules/.bin/tsc --noEmit --incremental false` in both checkouts.

| Checkout | FX0 baseline | Before | After |
| --- | ---: | ---: | ---: |
| Backend | 138 | 179 | 179 |
| Frontend | 460 | 461 | 461 |

Both checks exited 2. The changed seed and helper had no diagnostics. `git diff --cached --check` returned no output.

## Open questions

The next persona seed run needs a test-only, idempotent write path that excludes shared settings and compares existing password hashes before updating credentials.

## Commits

Backend: `2a5f2c33ad28a1d8b2b5efc14327d6f18d1974a4`. The frontend report commit is available via `git log -1 --format=%H -- docs/reports/FX1b2-report.md`.
