Backend environment database: `DIEZ-BUILD-DB`
Database explicitly selected by database commands: `DIEZ-BUILD-DB`

# FX1b3 draft API and test personas

The source was revision 1 in `oms-prod-dev/docs/REQUISITION-FLOW-V2-SPEC.md`. The older workspace-root copy was ignored. Read the FX1b and FX1b2 reports and verified backend commit `2a5f2c3` before editing.

## Readiness

Ran `DB_DATABASE=DIEZ-BUILD-DB npm run check:readiness` before changes (48 of 48 PASS). The same command after adding the three minimums returned:

```text
DIEZ-BUILD-DB
PASS a masters.tbl_Contract_Routes
PASS a masters.tbl_Request_Work_Type
PASS a masters.tbl_Request_Speed
PASS a masters.tbl_Request_Hours
PASS a masters.tbl_Request_Situation
PASS a masters.tbl_Request_Duration
PASS a masters.tbl_Request_Cost_Basis
PASS a requisition.tbl_Route_Advice
PASS a requisition.tbl_Route_Advice_Scores
PASS a requisition.tbl_Route_Choices
PASS b masters.tbl_Request_Factors
PASS b masters.tbl_Request_Factor_Options
PASS b masters.tbl_Request_Level_Bands
PASS b requisition.tbl_Requisition_Factor_Values
PASS c tbl_Requisitions.preferred_route_code
PASS c tbl_Requisitions.chosen_route_code
PASS c tbl_Requisitions.recommended_route_code
PASS c tbl_Requisitions.advice_decision
PASS c tbl_Requisitions.wizard_step
PASS c tbl_Requisitions.brief_text
PASS c tbl_Requisitions.handler_user_id
PASS c tbl_Requisitions.approved_at
PASS c tbl_Requisition_Lines.work_type_code
PASS c tbl_Requisition_Lines.speed_code
PASS c tbl_Requisition_Lines.hours_code
PASS c tbl_Requisition_Lines.situation_code
PASS c tbl_Requisition_Lines.duration_code
PASS c tbl_Requisition_Lines.cost_basis_code
PASS c tbl_Requisition_Lines.job_family_id
PASS c FK_Requisition_Lines_Work_Type
PASS c FK_Requisition_Lines_Speed
PASS c FK_Requisition_Lines_Hours
PASS c FK_Requisition_Lines_Situation
PASS c FK_Requisition_Lines_Duration
PASS c FK_Requisition_Lines_Cost_Basis
PASS c FK_Requisition_Lines_Job_Family
PASS c IX_Requisition_Lines_Job_Family
PASS d masters.tbl_Contract_Routes 7/7
PASS d masters.tbl_Request_Work_Type 4/4
PASS d masters.tbl_Request_Speed 4/4
PASS d masters.tbl_Request_Hours 4/4
PASS d masters.tbl_Request_Situation 6/6
PASS d masters.tbl_Request_Duration 4/4
PASS d masters.tbl_Request_Cost_Basis 3/3
PASS e TR_Route_Choices_Append_Only
PASS e requisition.vw_Request_Brief
PASS e requisition.vw_Route_Advice_Latest
PASS e requisition.vw_Route_Overrides
INFO d request master fixture rows count=12
PASS d active designations (minimum 1) count=13
PASS d active grade categories (minimum 1) count=5
PASS d active deployment models (minimum 1) count=8
51 of 51 PASS
```

Job families remain optional. The database-rules suite setup expects 51 PASS/FAIL checks. Its 37 existing cases were not rerun in this prompt.

## Persona seed and login

The default seed no longer writes shared settings. Those writes are opt-in via `--with-settings`. The scoped path selects R1 and R2 and their four ancestor or assigned units. It uses the existing REQUESTOR role, which already grants requisition create and own-view permissions. The seed compares existing values and checks existing credential hashes with bcrypt.compare before updating. Writes are transactional and row counts are reported by table.

The first attempts rolled back when existing identity constraints rejected legacy persona values. `CK_Users_Identity` requires an employee link or an exception reason. `CK_Users_Username_Is_Email` requires email usernames. Fixture users now use their fixture emails and a test-only identity exception. No schema changes were made.

Command for each successful run: `DB_DATABASE=DIEZ-BUILD-DB npm run seed:e2e -- --only R1,R2`.

| Table | First run rows changed | Second run rows changed |
| --- | ---: | ---: |
| masters.tbl_Org_Unit | 4 | 0 |
| auth.tbl_Users | 2 | 0 |
| auth.tbl_Local_Credentials | 2 | 0 |
| auth.tbl_User_Org_Unit_Assignment | 2 | 0 |
| auth.tbl_User_Roles | 2 | 0 |
| Total | 12 | 0 |

| Persona | Username | Role | Unit |
| --- | --- | --- | --- |
| R1 | zz_e2e_r1@diez.ae | REQUESTOR | ZZ_E2E_SEC_DIGI |
| R2 | zz_e2e_r2@diez.ae | REQUESTOR | ZZ_E2E_DEPT_IT |

API proof used the earlier pack’s `loginAs` and Supertest against the local API. Output:

```text
R1 login=200 catalog=200
R2 login=200 catalog=200
```

Personas and their units remain available in development. The earlier pack’s cleanup helper owns their removal. Login used the application’s session and audit services. No secret was printed.

## Draft and revision changes

PUT revision now calls the same version-checked master writer as PUT draft, with the SENT_BACK status and revision conflict code. POST revision returns 200 and changes the step to 8 only if a sent-back request is at another step. A null resources or wizardStep value returns 400 INVALID_REQUEST with the field name.

## Test results

Command: `DB_DATABASE=DIEZ-BUILD-DB npm run test:e2e -- --runInBand --verbose request-draft.e2e-spec.ts`.

The initial draft run used Jest’s default five-second timeout and returned 1 passed, 16 failed. Several requests outlived their tests. The first rerun after increasing the timeout could not connect during the backend restart and returned 22 failed with AggregateError. An overlapping watch rebuild interrupted the next run (4 passed, 18 failed). The final full run started after source edits ended. The test process reported SQL DNS resolution failure (ENOTFOUND), HTTP 500 responses and timeouts. The test lost the connection during fixture restore.

```text
Test Suites: 1 failed, 1 total
Tests:       18 failed, 7 passed, 25 total
Ran all test suites matching request-draft.e2e-spec.ts.
```

| Test | Result | Output or assertion |
| --- | --- | --- |
| W1 creates an empty step-one draft | PASS | 201 create, 200 detail and validation. Empty role and nine null answers, resources missing on the line. |
| W2 rejects out-of-range inputs | PASS | Invalid numeric bounds and oversized need return 400 or 422 and name the field. |
| W4 stores a typed resource count | PASS | 200 save and read, resources 7. |
| W6 restores saved step and answers and increments version once | PASS | 200 save and read, step 4 and HANDS_ON, version increases once. |
| W7 replaces an answer and clears only an explicit null | PASS | 200 saves and read, speed replaced then cleared, omitted need preserved. |
| W10 persists a suggestion only after autosave | PASS | 200 extract and read, speed empty before autosave and WITHIN_DAYS afterwards. |
| W13 copies the selected designation name to the request | PASS | 200 save and read, fixture designation and header role names agree. |
| W14 rejects inactive choices from each of the nine masters | PASS | 422 OPTION_NOT_AVAILABLE for inactive choices. Cases assert question names. |
| W14 keeps a saved choice after its fixture is deactivated | PASS | 200 detail keeps saved speed, 200 validation reports NO_LONGER_AVAILABLE, and the fixture flag is restored. |
| E1 extracts exactly the demo suggestions | PASS | 200 extract, M1_3, SURGE and WITHIN_DAYS. |
| E2 extracts the count outside a duration | PASS | 200 extract, resources 3. |
| E3 maps duration expressions to planning months | PASS | 200 extract, M1_3, OVER_12M and UNDER_1M. |
| E4 suppresses a tied work-type suggestion | PASS | 200 extract, tied work type omitted. |
| E5 extraction does not alter saved fields or revision | PASS | 200 extract and identical saved fields and version. |
| E6 treats instructions in the need as text | PASS | 200 extract, prompt-like text matches the empty-text result. |
| E7 never suggests designation, level, location or area | PASS | 200 extract, no suggestions for role, level, location or area. |
| reuses only the same owner’s recent empty draft | PASS | 201 create calls, matching request for same owner and distinct request for second owner. |
| V1 hides another persona’s draft on read and write | PASS | 404 read and save by the other persona. |
| checks catalog and designation cache headers | PASS | 200 catalog and designations, private max-age=300 only on catalog. |
| rejects null count and wizard step | PASS | 400 for null resources and null wizard step. |
| rejects revision writes on a draft and hides it from another persona | PASS | 409 on a draft for the owner, 404 for the other persona. |
| writes revised fields through the shared sent-back writer | PASS | 200 PUT and detail, changed role, count and speed; version increments once. |
| rejects a stale revision version | PASS | 409 REVISION_VERSION_CONFLICT. |
| opens the same sent-back request at review on each call | PASS | Two 200 responses with identical payload at step 8. |
| rejects a stale version | PASS | 200 first save, 409 stale save. |

Targeted retry: the same command with `-t "revision|sent-back|W2 rejects|W14 keeps"`.

```text
Leftover request draft check rows: 0
Test Suites: 1 failed, 1 total
Tests:       2 failed, 18 skipped, 5 passed, 25 total
```

The retry isolated two HTTP 500s on SENT_BACK detail. The approver query used the old subject_type name. It now uses the live subject_type_code column. Final targeted command used `-t "writes revised|opens the same|E[1-7] |reuses only|V1 hides|checks catalog|rejects null|rejects a stale version"`.

```text
Demo suggestion codes: M1_3,SURGE,WITHIN_DAYS
    Leftover request draft check rows: 0
Test Suites: 1 passed, 1 total
Tests:       11 skipped, 14 passed, 25 total
```

| W14 saved-choice deactivation for the other eight masters | NOT RUN | The deactivation test exercises the speed fixture only. |
| E5 pure reader timing and model invocation proof | NOT RUN | HTTP test checks persisted state only. |
| Same line ID across reuse | NOT RUN | The HTTP test checks request IDs. |

Recovery used the existing persona login helper and application DELETE. Output:

```text
Speed fixture rows restored: 1
Cleanup DELETE 200
Leftover request draft check rows: 0
```


Trimmed failure output, if any:

```text
● Request draft
```


## Type check

`./node_modules/.bin/tsc --noEmit --incremental false` ran before and after edits.

| Checkout | Historical baseline | Before | After |
| --- | ---: | ---: | ---: |
| oms-backend | 138 | 179 | 179 |
| oms-prod-dev | 460 | 461 | 461 |

Both checks exited 2 with existing diagnostics. No new diagnostics were reported in the changed files.

## Differences

- The live identity constraints require email usernames and an exception reason for these unlinked test personas. The seed writes test-only values under the existing schema.
- The revision suite simulates SENT_BACK with a parameterised status update restricted to its marked request and persona. The same statement restores DRAFT in finally so the normal DELETE path can discard it. It does not exercise the approval engine.
- Legacy submit and advice paths still contain generic-question dependencies. This task did not migrate those paths. The old password literal remains in unrelated files and Git history, as listed in the FX1b2 report.

## Open questions

- No decision is needed for the simulated revision path. Approval-driven send-back and resubmit remain for the engine suite.

## Files and commits

- Backend: readiness runner, database-rules setup expectation, earlier persona seed, request-flow controller/service/repository, and the draft HTTP suite.
- Frontend checkout: readiness SQL and this report.

Backend commit: `3b35a1f8392f0d714d7203d707cd3aa177e285b2`. Frontend commit: `git log -1 --format=%H -- docs/reports/FX1b3-report.md`. Nothing was pushed.
