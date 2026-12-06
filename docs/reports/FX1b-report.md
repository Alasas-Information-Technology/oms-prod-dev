# FX1b draft backend and development fixtures

FX1b is partial. The source used was revision 1 in `oms-prod-dev/docs/REQUISITION-FLOW-V2-SPEC.md`. The older workspace-root spec was ignored. FX1 commit `8777f9f` and its report were present.

## Changes

- Added the checked-in readiness runner, npm commands, and an allow-list checked against the configured and connected development database. House rule 13 now runs `npm run check:readiness` with `DB_DATABASE=DIEZ-BUILD-DB` in this workspace. The local backend environment otherwise selects the rehearsal database.
- Added a transactional fixture load and cleanup and a dedicated Jest global setup that loads fixtures without cleaning up afterwards. Fixture inserts use reserved keys. Cleanup removes exact fixture keys and scopes the grade and benefit rows to the fixture creator marker.
- Wired PUT draft to a version-checked header/line write with an owner check, master validation and an explicit absent-versus-null patch. Wired POST validate to the saved master values and `{ ok, items }`.
- R13 detail rule implemented: draft cost uses the duration months when no route is selected, 12 months for F, and no estimate for AI. Submitted detail uses stored salary, months and estimated budget, with frozen brief text.
- Extracted and tested the existing designation limit rule. Updated the database rules helper to require a new connection and a zero count when the trigger already aborted the transaction.

## Readiness

`DB_DATABASE=DIEZ-BUILD-DB npm run check:readiness` before fixture load:

```text
> oms-backend@0.0.1 check:readiness
> node scripts/check-request-flow-readiness.cjs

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
INFO d request master fixture rows count=0
48 of 48 PASS
```

The same command after final reload:

```text
> oms-backend@0.0.1 check:readiness
> node scripts/check-request-flow-readiness.cjs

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
48 of 48 PASS
```

## Fixture writes and counts

The first load attempt failed with SQL 2628 because deployment codes exceeded VARCHAR(10). The transaction rolled back. After shortening the codes, the first load inserted 30 rows, and a repeat inserted 0. Cleanup failed with SQL 547 on `FK_tbl_Grade_Benifit_Grade` because two requested grade codes also belonged to the earlier pack. The cleanup transaction rolled back. New fixture grades now use the distinct `ZZ_E2E_RG1`–`ZZ_E2E_RG5` codes, and the recovery cleanup deletes only rows with this fixture's creator marker for the overlapping grade codes.

| Command sequence on the development database | Rows changed | Rows belonging to this fixture after command |
| --- | ---: | ---: |
| Recovery cleanup | 30 | 0 |
| Load | 32 | 32 |
| Load again | 0 | 32 |
| Cleanup | 32 | 0 |
| Final reload | 32 | 32 |

Commands were `DB_DATABASE=DIEZ-BUILD-DB npm run fixtures:load` and `DB_DATABASE=DIEZ-BUILD-DB npm run fixtures:clean`. The final reload left these rows in the development database. Active fixture choices will appear in the catalog until cleanup. Both focused Jest commands also ran `fixtures:load` and each reported `rows_changed: 0`.

| Table | Code | Count after final reload |
| --- | --- | ---: |
| masters.tbl_Designation | ZZ_E2E_RF_BD | 1 |
| masters.tbl_Designation | ZZ_E2E_RF_IR | 1 |
| masters.tbl_Designation | ZZ_E2E_RF_NC | 1 |
| masters.tbl_Grade_Category | ZZ_E2E_RF_PRO | 1 |
| masters.tbl_Grade_Category | ZZ_E2E_RF_RET | 1 |
| masters.tbl_Deployment_Model | ZZ_E2E_RCL | 1 |
| masters.tbl_Deployment_Model | ZZ_E2E_RON | 1 |
| masters.tbl_Deployment_Model | ZZ_E2E_RRE | 1 |
| masters.tbl_Grades | ZZ_E2E_RG1 | 1 |
| masters.tbl_Grades | ZZ_E2E_RG2 | 1 |
| masters.tbl_Grades | ZZ_E2E_RG3 | 1 |
| masters.tbl_Grades | ZZ_E2E_RG4 | 1 |
| masters.tbl_Grades | ZZ_E2E_RG5 | 1 |
| masters.tbl_Job_Family | ZZ_E2E_RF_CLOSED | 1 |
| masters.tbl_Request_Work_Type | ZZ_E2E_OFF | 1 |
| masters.tbl_Request_Work_Type | ZZ_E2E_ON | 1 |
| masters.tbl_Request_Speed | ZZ_E2E_OFF | 1 |
| masters.tbl_Request_Speed | ZZ_E2E_ON | 1 |
| masters.tbl_Request_Hours | ZZ_E2E_OFF | 1 |
| masters.tbl_Request_Hours | ZZ_E2E_ON | 1 |
| masters.tbl_Request_Situation | ZZ_E2E_OFF | 1 |
| masters.tbl_Request_Situation | ZZ_E2E_ON | 1 |
| masters.tbl_Request_Duration | ZZ_E2E_OFF | 1 |
| masters.tbl_Request_Duration | ZZ_E2E_ON | 1 |
| masters.tbl_Request_Cost_Basis | ZZ_E2E_OFF | 1 |
| masters.tbl_Request_Cost_Basis | ZZ_E2E_ON | 1 |
| grade.tbl_Grade_Benifit | G1–G5 on-site plus G5 remote | 6 |

## Test people

The earlier pack's seed and cleanup exist under `oms-backend/test/e2e/`. A read-only query against the 13 seed usernames returned 0 rows. Its seed reads a hard-coded password, and `loginAs` can fall back to signing a JWT in the helper. I did not run that seed or use the helper. Replacement personas were not created.

## Tests

Focused command: `DB_DATABASE=DIEZ-BUILD-DB npm run test:request-flow -- master-fixtures.integration designation-limit old-design`.

```text
Test Suites: 1 failed, 2 passed, 3 total
Tests:       1 failed, 12 passed, 13 total
Ran all test suites matching master-fixtures.integration|designation-limit|old-design.
```

| Test | Result | Evidence |
| --- | --- | --- |
| Designation clamp undefined, 0, negative, non-numeric, 5, 50, 100, 101, 500 | PASS | 9 pure cases. Undefined and non-numeric use 50, 0 and negative clamp to 1, maximum is 100. |
| Designation limit 5 | PASS | Real SQL query returned exactly 5 rows. |
| Inactive master fixture filtering | PASS | Real SQL catalog excluded inactive fixture rows. W14 autosave rejection and post-save deactivation checks NOT RUN. |
| Fixture salary bands | PASS | Real query returned 10000.00–15000.00 on-site and null for remote. |
| Old design is gone | FAIL | The scan found obsolete symbols still in the module. Output below. |
| Designation SQL truncation at 50 and 100 | NOT RUN | Fewer than 50 designations. No bulk inserts. |
| W1 | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| W2 | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| W4 | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| W6 | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| W7 | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| W10 | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| W13 | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| W14 write and validation cases | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| E1 API | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| E2 | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| E3 | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| E4 | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| E5 | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| E6 | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| E7 | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| Two-minute reuse across personas | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| V1 service-level | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| Catalog headers through Supertest | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| FR8 browser carry-over | NOT RUN | Revised endpoint coverage or environment-backed personas were not completed. |
| Whole request-flow folder | NOT RUN | Discovery listed nine suites. Legacy suites still target dropped tables and include writes outside the approved fixture paths. |

### Database rules and rollback proof

Command: `DB_DATABASE=DIEZ-BUILD-DB npm run test:request-flow -- src/modules/requisition/request-flow/tests/request-flow-database-rules.integration.spec.ts`. An initial run failed in setup because it counted the new INFO row as a check. The corrected filter counts PASS and FAIL only.

```text
Suite fixture headers before / after: 0 0
Test Suites: 1 passed, 1 total
Tests:       37 passed, 37 total
Ran all test suites matching src/modules/requisition/request-flow/tests/request-flow-database-rules.integration.spec.ts.
```

Per-case fixture counts: 37 checks printed before and after counts. Distinct output: `Fixture header rows before / after: 0 0`. The trigger cases accept EABORT only after error 55611 and a zero count from a newly opened connection.

| Database rule | Result | Expected SQL result |
| --- | --- | --- |
| rejects incompatible route funding | PASS | 547 |
| checks duration bounds at 0 | PASS | 547 |
| checks duration bounds at 121 | PASS | 547 |
| checks duration bounds at 1 | PASS | OK |
| checks duration bounds at 120 | PASS | OK |
| rejects invalid funding hint | PASS | 547 |
| rejects duplicate master name | PASS | 2627 |
| rejects unknown work_type code | PASS | 547 |
| accepts seeded work_type code | PASS | OK |
| rejects unknown speed code | PASS | 547 |
| accepts seeded speed code | PASS | OK |
| rejects unknown hours code | PASS | 547 |
| accepts seeded hours code | PASS | OK |
| rejects unknown situation code | PASS | 547 |
| accepts seeded situation code | PASS | OK |
| rejects unknown duration code | PASS | 547 |
| accepts seeded duration code | PASS | OK |
| rejects unknown cost_basis code | PASS | 547 |
| accepts seeded cost_basis code | PASS | OK |
| rejects unknown job family | PASS | 547 |
| accepts null job family | PASS | OK |
| rejects unknown designation_id | PASS | 547 |
| rejects unknown category_id | PASS | 547 |
| rejects unknown deployment_id | PASS | 547 |
| rejects successful advice without route | PASS | 547 |
| rejects failed advice without error | PASS | 547 |
| rejects score without rank | PASS | 547 |
| rejects rank without score | PASS | 547 |
| rejects follow advice without recommended route | PASS | 547 |
| blocks choice update | PASS | 55611 |
| blocks choice delete | PASS | 55611 |
| checks wizard bounds at 0 | PASS | 547 |
| checks wizard bounds at 9 | PASS | 547 |
| checks wizard bounds at 1 | PASS | OK |
| checks wizard bounds at 8 | PASS | OK |
| rejects invalid advice decision | PASS | 547 |
| cascades line and advice on header delete | PASS | OK |

## Old design scan

The HTTP draft autosave and validate paths no longer call the legacy draft writer or validator. No legacy files were deleted. Remaining files and disposition:

| File | Disposition |
| --- | --- |
| `src/modules/requisition/request-flow/request-flow.dto.ts` | Legacy flow remains. Rewrite or retire with its callers and tests. |
| `src/modules/requisition/request-flow/request-flow.service.ts` | Legacy flow remains. Rewrite or retire with its callers and tests. |
| `src/modules/requisition/request-flow/request-flow.types.ts` | Legacy flow remains. Rewrite or retire with its callers and tests. |
| `src/modules/requisition/request-flow/brief/brief-reader.ts` | Legacy flow remains. Rewrite or retire with its callers and tests. |
| `src/modules/requisition/request-flow/brief/cost-estimate.ts` | Legacy flow remains. Rewrite or retire with its callers and tests. |
| `src/modules/requisition/request-flow/request-flow.controller.ts` | Legacy flow remains. Rewrite or retire with its callers and tests. |
| `src/modules/requisition/request-flow/advice/prompt-builder.ts` | Legacy advice or submit caller remains. Needs revision 1 migration. |
| `src/modules/requisition/request-flow/advice/advice.service.ts` | Legacy advice or submit caller remains. Needs revision 1 migration. |
| `src/modules/requisition/request-flow/request-flow.repository.ts` | Legacy flow remains. Rewrite or retire with its callers and tests. |
| `src/modules/requisition/request-flow/advice/tests/advice.integration.spec.ts` | Legacy advice or submit caller remains. Needs revision 1 migration. |
| `src/modules/requisition/request-flow/tests/request-flow-db.integration.spec.ts` | Legacy flow remains. Rewrite or retire with its callers and tests. |
| `src/modules/requisition/request-flow/tests/old-design.spec.ts` | New scanner. It excludes itself. |
| `src/modules/requisition/request-flow/tests/request-flow.spec.ts` | Legacy flow remains. Rewrite or retire with its callers and tests. |
| `src/modules/requisition/request-flow/tests/request-flow-submit.integration.spec.ts` | Legacy advice or submit caller remains. Needs revision 1 migration. |

Scan output, trimmed to the first 14 matches:

```text
advice/advice.service.ts:136: factorCode
advice/advice.service.ts:137: optionCode
advice/advice.service.ts:253: factorCode
advice/advice.service.ts:255: optionCode
advice/advice.service.ts:453: factorCode
advice/advice.service.ts:454: optionCode
advice/prompt-builder.ts:77: factorCode
advice/prompt-builder.ts:79: optionCode
advice/prompt-builder.ts:103: factorCode
advice/prompt-builder.ts:105: optionCode
advice/prompt-builder.ts:125: factorCode
advice/prompt-builder.ts:132: factorCode
advice/prompt-builder.ts:138: factorCode
advice/prompt-builder.ts:139: optionCode
```

## Type check

`./node_modules/.bin/tsc --noEmit --incremental false` ran in each checkout before edits and after edits.

| Checkout | FX0 historical baseline | Before | After |
| --- | ---: | ---: | ---: |
| oms-backend | 138 | 179 | 179 |
| oms-prod-dev | 460 | 461 | 461 |

Both type checks exited 2. Existing request-flow submit test diagnostics remain. No new diagnostics were reported in the changed request-flow files.

## Differences

- `number_of_positions` is NOT NULL in the live schema. Clearing resources cannot update both header and line to NULL. The draft endpoint rejects a null count as INVALID_REQUEST. A null wizard step is rejected because the task requires 1–8 and the wizard step participates in request-flow classification.
- The existing revision opener sets a wizard step while leaving status SENT_BACK. It has no separate open flag, and wizard steps can subsequently be edited. PUT revision was left on the existing path pending a defined revision-open condition.
- The live seed checks now exclude reserved fixture codes. The FX0 query had no cardinality checks for the four editable masters, and this task specifies no minimum values for them. No new minimum was imposed.
- Legacy advice, revision and submit dependencies still use generic symbols. The scan fails and the whole-folder run and requested persona tests remain outstanding.
- No old-create or approval-engine code changed. No schema changes or user SQL files ran.

## Open questions

- How should an open sent-back revision be represented and closed?
- Should resource clearing keep the header count at its default or should a user-managed schema change make it nullable?
- What minimum counts should readiness require for the four editable masters?

## Files and commits

- `oms-backend/package.json`
- `oms-backend/src/modules/requisition/request-flow/brief/cost-estimate.ts`
- `oms-backend/src/modules/requisition/request-flow/request-flow.constants.ts`
- `oms-backend/src/modules/requisition/request-flow/request-flow.controller.ts`
- `oms-backend/src/modules/requisition/request-flow/request-flow.dto.ts`
- `oms-backend/src/modules/requisition/request-flow/request-flow.repository.ts`
- `oms-backend/src/modules/requisition/request-flow/request-flow.service.ts`
- `oms-backend/src/modules/requisition/request-flow/request-flow.types.ts`
- `oms-backend/src/modules/requisition/request-flow/tests/request-flow-database-rules.integration.spec.ts`
- `oms-backend/db/fixtures/request-flow-fixtures-cleanup.sql`
- `oms-backend/db/fixtures/request-flow-fixtures.sql`
- `oms-backend/scripts/check-request-flow-readiness.cjs`
- `oms-backend/scripts/setup-request-flow-fixtures.cjs`
- `oms-backend/src/modules/requisition/request-flow/tests/designation-limit.spec.ts`
- `oms-backend/src/modules/requisition/request-flow/tests/master-fixtures.integration.spec.ts`
- `oms-backend/src/modules/requisition/request-flow/tests/old-design.spec.ts`
- `oms-backend/test/jest-request-flow.config.cjs`
- `oms-prod-dev/docs/sql/request-flow-readiness.sql`
- `oms-prod-dev/docs/reports/FX1b-report.md`

Backend commit: `1c046f9d94b9b55653fc2dfab7c366478a0fb01a`.
Frontend report and readiness commit: `git log -1 --format=%H -- docs/reports/FX1b-report.md`.

`git diff --cached --check` returned no output in either checkout before commit.
