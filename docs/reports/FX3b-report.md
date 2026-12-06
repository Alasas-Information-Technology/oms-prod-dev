# FX3b report — submission, routing and approval through the engine

Spec: `docs/REQUISITION-FLOW-V2-SPEC.md` (revision 1), sections 7, 9.1, 9.2, 12.4, 12.5.
Database: `DIEZ-BUILD-DB`. Readiness query (FX0 step 1) was run before FX3 and again at the
start of this prompt: **51 of 51 checks passed**.

## What was done

1. A new HTTP end-to-end suite, `oms-backend/test/e2e/request-submit.e2e-spec.ts`, drives the
   real API on the FX3 test back end (port 4100, `ADVICE_PROVIDER=stub`). It logs in as the
   seeded people with `loginAs`, creates and fills drafts over HTTP with
   `ZZ_E2E Business Developer`, and approves through the real inbox and decision endpoints.
   Helpers: `submitAs` (called `submit`), `approveAs`, `sendBackAs`, `rejectAs`, `withdraw`,
   and `afterAll` cleanup that withdraws or discards what the test made.
2. Full chains for routes X, F and AI, asserting the engine process, per-step approver and
   final header state.
3. The remaining section 12.4/12.5 cases: S5, S6, S12, S13, C4, C5, send back → revision →
   resubmit with a changed route, reject, withdraw, V1 and the HTTP status codes.
4. UI fidelity checks (U3, U4) and the autosave race in
   `oms-prod-dev/e2e/request-flow-approval.spec.ts`.
5. Front-end race fix in `Wizard.tsx` and `AdviceScreen.tsx` (see below).
6. Back-end defects found by the new tests were fixed in `request-flow.repository.ts` and
   `request-flow.service.ts`.
7. Fixture extension so `ORG_FUNCTION_HEAD` resolves inside the fixture organisation.

## Files created or changed

oms-backend

- `test/e2e/request-submit.e2e-spec.ts` (new)
- `scripts/measure-autosave-timings.cjs` (new)
- `test/jest-e2e.json` (test timeout 240 s, once in the config)
- `src/modules/requisition/request-flow/request-flow.repository.ts`
- `src/modules/requisition/request-flow/request-flow.service.ts`
- `db/fixtures/request-flow-routing-fixtures.sql`
- `db/fixtures/request-flow-routing-fixtures-cleanup.sql`

oms-prod-dev

- `e2e/request-flow-approval.spec.ts` (new)
- `components/request-flow/Wizard.tsx`
- `components/request-flow/AdviceScreen.tsx`
- this report

## Defects fixed

| Where | Defect | Fix |
| --- | --- | --- |
| `request-flow.repository.ts` `findApprovalRouteSteps` | ordered by `s.display_order`, a column that does not exist on `approval.tbl_Instance_Steps`; every instance read failed | order by `stage_no, step_key` |
| `request-flow.repository.ts` `findOpenApprovalInstanceForLine` | selected `process_id` from `tbl_Instances` (no such column) and ordered by `created_at` (no such column) | join `tbl_Process_Versions` for `process_id`, order by `submitted_at` |
| `request-flow.repository.ts` `findRequisitionLines` | alias `lineNo` without brackets is a T-SQL syntax error; withdraw returned 500 | `AS [lineNo]` |
| `request-flow.service.ts` submit/resubmit replay | compared the stored `uniqueidentifier` key case-sensitively with the header UUID, so a replay returned 409 instead of the stored answer | case-insensitive comparison |
| `Wizard.tsx` Get advice | debounce and retry timers could save after navigation, bumping the version the advice screen had been opened with | cancel both timers, flush the save queue, re-read the server version, suppress saves while navigating |
| `AdviceScreen.tsx` | treated any version change as "advice changed", although the version is not part of the advice hash | staleness now comes from the server's hash (`result.stale`) and the draft status |

## Test results

| Test | Command | Result |
| --- | --- | --- |
| Readiness | `npm run check:readiness` | PASS 51/51 |
| Submission/approval file | `npx jest --config ./test/jest-e2e.json test/e2e/request-submit.e2e-spec.ts --runInBand --verbose` (API on 4100) | PASS 13/13, 16.5 min |
| U3/U4/autosave | `npx playwright test e2e/request-flow-approval.spec.ts --project=chromium --reporter=list` | PASS 3/3, 4.4 min |
| Back-end type check | `npx tsc --noEmit --incremental false` | 137 errors, same as baseline; 0 in files of this flow |
| Front-end type check | `npx tsc --noEmit --incremental false` | 459 errors, same as baseline; 0 in files of this flow |

Full-file backend run summary line:

```
Test Suites: 1 passed, 1 total
Tests:       13 passed, 13 total
```

The UI file finished with:

```
✓ U3: ring, ranking and route facts equal the stored scores and route master (46.8s)
✓ U4: the approver list equals the engine preview; NO_OWNER disables submit with the reason (1.4m)
✓ Autosave race: filling the wizard and clicking Get advice at once never lands with adviceChanged (1.6m)
3 passed (4.4m)
```

Per test (same run):

```
✓ Full chain, route X ... 122631 ms
✓ Full chain, route F ... 93155 ms
✓ Full chain, route AI ... 110142 ms
✓ S5 ... 58533 ms
✓ S6 ... 55555 ms
✓ S12 ... 38667 ms
✓ S13 ... 44114 ms
✓ C4 ... 16106 ms
✓ C5 ... 47123 ms
✓ Send back, revision and resubmit ... 110268 ms
✓ Reject ... withdraw ... 110058 ms
✓ V1 ... 48201 ms
✓ Status codes ... 101984 ms
```

### Chain evidence

Printed by the passing X run:

```
R1 submit | HTTP 201 | request SUBMITTED
line manager | HTTP 200 | request SUBMITTED
budget owner | HTTP 200 | request SUBMITTED
people team | HTTP 200 | request SUBMITTED
procurement | HTTP 200 | request COMPLETED
```

The database row then has `approved_at` set and `handler_user_id` equal to the route owner
(procurement head), asserted in the test. F resolves to `REQ_ROUTE_HEADCOUNT`; AI resolves to
`REQ_ROUTE_AI_AGENT` with technology and procurement in the same stage.

## Autosave race and the 31.8 s PUT

- The version is not part of the advice hash: `buildAdviceInput` hashes designation, need,
  resources, preferred route, the nine answers, prompt version and the active route codes
  (`prompt-builder.ts`). Staleness is therefore decided only by those inputs; the UI no longer
  redirects on a version change alone.
- Get advice now cancels the debounce/retry timers, waits for the queued save and navigates
  with the version that save returned.
- Measured autosave on the test back end (`scripts/measure-autosave-timings.cjs`, five
  sequential saves of one draft):
  `samples_ms=[4178,4386,3850,3888,3867]`, max 4.4 s. **The 31.8 s PUT of FX3 was not
  reproduced.** No single SQL statement over one second was identified: the save is a
  transaction of lock + two updates + one select, plus master validation queries. This remains
  an open question rather than a fixed defect.

## Real provider

Direct provider call with the configured key (returned the same result 60 s later):

```
{"status":429,"error":{"type":"insufficient_quota","code":"credit_balance_exhausted",
"message":"You have no credits remaining. Add credits to continue using the API at
https://platform.openai.com/settings/organization/billing/."}}
```

The 429 is a billing/quota limit, not a rate limit. Because the account has no credits, the
second call also failed, so **one advice through the normally started development back end is
NOT RUN**: there is no successful provider response to store a model name from.

## Data writes

- `fixtures:routing-load` added three `ZZ_E2E_FN_*` departments inside the fixture
  organisation, with the HR, procurement and technology heads (3 units + 3 manager rows,
  reported by the script as 6 rows changed). The cleanup script removes them.
- The suite raises `advice_daily_limit_per_user` to 1000 in `beforeAll` and restores the
  previous value (30) in `afterAll`.
- Test requests were created through the API for the `zz_e2e_*` people and withdrawn or
  discarded by the test. Interrupted runs left 26 active/sent-back test requests; these were
  then withdrawn through the API (`POST /requests/:id/withdraw`, 26 × HTTP 200), which ends
  them as `COMPLETED` per the spec's header status list. 2 DRAFT rows could not be discarded
  because one persona login failed during cleanup. Remaining test data: 60 COMPLETED and 2
  DRAFT requests for `zz_e2e_*` requesters (REQ-2026-05xx/06xx); no non-test row was changed.
  Completed requests cannot be withdrawn; the earlier pack's cleanup helper removes their
  approval rows.

## Differences from the spec / requirements

- The approved header status is **`COMPLETED`** (spec 7 and R31, "Live = COMPLETED with
  approved_at"), not `APPROVED`. The request text said APPROVED; the tests assert the spec.
- `tbl_Route_Choices.decision` stores **`KEEP_ASKED`**; `OVERRIDDEN` is only the screen label.
  There is no `advice_decision` column on that table.
- The advice screen preview resolves function heads globally, while the engine resolves
  `ORG_FUNCTION_HEAD` within the requester's organisation. The fixture now provides the three
  function departments inside the fixture organisation, so both agree; the two lookups are
  still different code paths and this should be unified in the preview.
- The request asked for the submit replay to be verified with the same key twice; the replay
  returns the stored body with HTTP 201 (the route's default code), not 200.

## Open questions

- The 31.8 s draft PUT seen in FX3 was not reproducible; a fresh measurement shows 3.85–4.4 s.
  If it recurs, SQL timing on the shared development server is needed (the save itself is one
  transaction with two updates and a select).
- The provider account has no credits, so the real-model path could not be exercised.

## Commits

- oms-backend: `56bd601`
- oms-prod-dev: the commit that adds this report (hash in the final message).

