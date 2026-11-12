# FX0 read-only database check

## Readiness

`DB_NAME()` returned `DIEZ-BUILD-DB-rehearsal-20261109`. The readiness batch exited 0 and returned the following check results.

| Criterion | Item | Result | Detail |
| --- | --- | --- | --- |
| a | `masters.tbl_Contract_Routes` | PASS |  |
| a | `masters.tbl_Request_Work_Type` | FAIL |  |
| a | `masters.tbl_Request_Speed` | FAIL |  |
| a | `masters.tbl_Request_Hours` | FAIL |  |
| a | `masters.tbl_Request_Situation` | FAIL |  |
| a | `masters.tbl_Request_Duration` | FAIL |  |
| a | `masters.tbl_Request_Cost_Basis` | FAIL |  |
| a | `requisition.tbl_Route_Advice` | PASS |  |
| a | `requisition.tbl_Route_Advice_Scores` | PASS |  |
| a | `requisition.tbl_Route_Choices` | PASS |  |
| b | `masters.tbl_Request_Factors` | FAIL |  |
| b | `masters.tbl_Request_Factor_Options` | FAIL |  |
| b | `masters.tbl_Request_Level_Bands` | FAIL |  |
| b | `requisition.tbl_Requisition_Factor_Values` | FAIL |  |
| c | `tbl_Requisitions.preferred_route_code` | PASS |  |
| c | `tbl_Requisitions.chosen_route_code` | PASS |  |
| c | `tbl_Requisitions.recommended_route_code` | PASS |  |
| c | `tbl_Requisitions.advice_decision` | PASS |  |
| c | `tbl_Requisitions.wizard_step` | PASS |  |
| c | `tbl_Requisitions.brief_text` | PASS |  |
| c | `tbl_Requisitions.handler_user_id` | PASS |  |
| c | `tbl_Requisitions.approved_at` | PASS |  |
| c | `tbl_Requisition_Lines.work_type_code` | FAIL |  |
| c | `tbl_Requisition_Lines.speed_code` | FAIL |  |
| c | `tbl_Requisition_Lines.hours_code` | FAIL |  |
| c | `tbl_Requisition_Lines.situation_code` | FAIL |  |
| c | `tbl_Requisition_Lines.duration_code` | FAIL |  |
| c | `tbl_Requisition_Lines.cost_basis_code` | FAIL |  |
| c | `tbl_Requisition_Lines.job_family_id` | PASS |  |
| c | `FK_Requisition_Lines_Work_Type` | FAIL |  |
| c | `FK_Requisition_Lines_Speed` | FAIL |  |
| c | `FK_Requisition_Lines_Hours` | FAIL |  |
| c | `FK_Requisition_Lines_Situation` | FAIL |  |
| c | `FK_Requisition_Lines_Duration` | FAIL |  |
| c | `FK_Requisition_Lines_Cost_Basis` | FAIL |  |
| c | `FK_Requisition_Lines_Job_Family` | FAIL |  |
| c | `IX_Requisition_Lines_Job_Family` | FAIL |  |
| d | `masters.tbl_Contract_Routes` | PASS | 7 of 7 expected rows. Route codes matched. |
| d | `masters.tbl_Request_Work_Type` | FAIL | Invalid object name 'masters.tbl_Request_Work_Type'. |
| d | `masters.tbl_Request_Speed` | FAIL | Invalid object name 'masters.tbl_Request_Speed'. |
| d | `masters.tbl_Request_Hours` | FAIL | Invalid object name 'masters.tbl_Request_Hours'. |
| d | `masters.tbl_Request_Situation` | FAIL | Invalid object name 'masters.tbl_Request_Situation'. |
| d | `masters.tbl_Request_Duration` | FAIL | Invalid object name 'masters.tbl_Request_Duration'. |
| d | `masters.tbl_Request_Cost_Basis` | FAIL | Invalid object name 'masters.tbl_Request_Cost_Basis'. |
| e | `TR_Route_Choices_Append_Only` | PASS |  |
| e | `requisition.vw_Request_Brief` | PASS |  |
| e | `requisition.vw_Route_Advice_Latest` | PASS |  |
| e | `requisition.vw_Route_Overrides` | PASS |  |

## Files and commands

- `docs/sql/request-flow-readiness.sql` contains the read-only batch. Executed from the backend checkout using `node /tmp/fx0-readiness-run.cjs` with the existing database environment. Output is tabulated above.
- `docs/reports/FX0-report.md` records the result.
- `git diff --cached --check` returned exit 0 with no output before commit.

## Audit and test results

| Section | Result | Reason |
| --- | --- | --- |
| Seeds, masters and cost data | NOT RUN | Step 1 stop gate |
| Behaviour tests | NOT RUN | Step 1 stop gate |
| Impact table and carry-over | NOT RUN | Step 1 stop gate |
| Historical type-check baseline | NOT RUN | Step 1 stop gate. No temporary worktree or baseline files created. |
| Test hosting | NOT RUN | Step 1 stop gate |

## Type check

In each current checkout, `./node_modules/.bin/tsc --noEmit --incremental false` exited 2 both before and after the readiness work.

| Checkout | Before | After | First diagnostic |
| --- | ---: | ---: | --- |
| Backend | 179 | 179 | `user-validation.service.spec.ts(603,68): error TS2559` |
| Frontend | 461 | 461 | `app/app/test-detail/page.tsx(132,21): error TS2352` |

## Differences

The target database still has all four legacy tables and lacks all six new request masters, all six new line columns, all seven named line foreign keys, and the named job-family index. The route table passed its count and code check. The trigger and all three view availability probes passed. The probes did not inspect view definitions.

## Spec or SQL changes needed

1. Apply the revision 1 SQL through the user-managed process on the intended development target and rerun the readiness query. No schema or data changes were executed by FX0.

## Open questions

Confirm when the intended development target has received the revision 1 SQL files.

## Safe to proceed to FX1: no

Readiness failed in criteria a, b, c and d. FX0 stopped at Step 1.

## Commit

The containing commit hash is available with `git log -1 --format=%H -- docs/reports/FX0-report.md` in the frontend checkout.
