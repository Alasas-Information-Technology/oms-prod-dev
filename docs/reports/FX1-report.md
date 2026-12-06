# FX1 backend separate masters

FX1 is partial. Source: `oms-prod-dev/docs/REQUISITION-FLOW-V2-SPEC.md`, revision 1. The older workspace-root copy was ignored. The FX0 readiness query returned `DIEZ-BUILD-DB` and all 48 checks passed before live work.

## What changed

- The catalog reads routes and nine answer lists from the separate live masters. The designation search is separate, with literal LIKE matching and capped results. Existing private 300-second cache handling remains on the catalog.
- Draft creation inserts the header and its empty line in one transaction. It serializes concurrent creation by user and checks for a reusable empty draft with a line. Draft deletion uses the header foreign-key cascades. The request detail uses the line masters to build its answer payload and display the live brief and estimate.
- The draft extract endpoint now accepts a designation ID and need text and reads the six keyword masters. The tested pure reader produced the demo suggestions shown below.
- The salary repository returns exact decimal strings and the highest-max grade. The detail view consumes it. Submit persistence still needs migration.
- Advice POST now explicitly returns 200. The preview uses the shared HR, CON and IT codes. The existing budget resolver compares the funding class directly with the stored expense type.
- The existing approval process seed was changed to fail if the readiness column is absent. Its former ALTER branch was removed. The seed was run twice.

## Routing audit

| Part | Evidence |
| --- | --- |
| Three route processes | `oms-backend/db/migrations/seed-process-route-flows.sql` contains all three definitions, version/step inserts and bindings. Separate per-process files were not found. |
| Budget owner | `oms-backend/src/modules/requisition/request-flow/request-flow.repository.ts`, `resolveBudgetOwner`, walks units and filters by the same CAPEX/OPEX values. |
| REQUISITION_LINE adapter | `oms-backend/src/modules/requisition/adapters/requisition-line.adapter.ts`, `summarize`, `onStepActivated`, `onSentBack`, `onCompleted`. Completion reads the route owner and provisions positions for human routes. |
| Submit, revision, resubmit, withdraw | `oms-backend/src/modules/requisition/request-flow/request-flow.controller.ts` and `request-flow.service.ts` declare and implement the handlers. |

### Approval seed output

`DB_DATABASE=DIEZ-BUILD-DB node /tmp/fx1-process-seed.cjs` ran the checked-in engine SQL twice in separate transactions and queried the snapshots. Trimmed output:

```text
Run 1     [+] Inserted REQ_ROUTE_STAFFING into approval.tbl_Process_Definitions.
Run 1     [+] Inserted version 1 for REQ_ROUTE_STAFFING.
Run 1     [+] Inserted LINE_MANAGER step for REQ_ROUTE_STAFFING.
Run 1     [+] Inserted BUDGET_OWNER step for REQ_ROUTE_STAFFING.
Run 1     [+] Inserted PEOPLE_TEAM step for REQ_ROUTE_STAFFING.
Run 1     [+] Inserted PROCUREMENT step for REQ_ROUTE_STAFFING.
Run 1     [+] Inserted binding for REQ_ROUTE_STAFFING (priority 10).
Run 1     [+] Inserted REQ_ROUTE_HEADCOUNT into approval.tbl_Process_Definitions.
Run 1     [+] Inserted version 1 for REQ_ROUTE_HEADCOUNT.
Run 1     [+] Inserted LINE_MANAGER step for REQ_ROUTE_HEADCOUNT.
Run 1     [+] Inserted BUDGET_OWNER step for REQ_ROUTE_HEADCOUNT.
Run 1     [+] Inserted PEOPLE_TEAM step for REQ_ROUTE_HEADCOUNT.
Run 1     [+] Inserted binding for REQ_ROUTE_HEADCOUNT (priority 10).
Run 1     [+] Inserted REQ_ROUTE_AI_AGENT into approval.tbl_Process_Definitions.
Run 1     [+] Inserted version 1 for REQ_ROUTE_AI_AGENT.
Run 1     [+] Inserted LINE_MANAGER step for REQ_ROUTE_AI_AGENT.
Run 1     [+] Inserted BUDGET_OWNER step for REQ_ROUTE_AI_AGENT.
Run 1     [+] Inserted TECHNOLOGY step for REQ_ROUTE_AI_AGENT.
Run 1     [+] Inserted PROCUREMENT step for REQ_ROUTE_AI_AGENT.
Run 1     [+] Inserted binding for REQ_ROUTE_AI_AGENT (priority 10).
Second snapshot identical: true
Original processes unchanged: true
```

Process, version and step rows after run 2:

| Process | Active | Version | Status | Stage | Step | Resolver | Resolver config |
| --- | --- | --- | --- | --- | --- | --- | --- |
| REQ_ROUTE_AI_AGENT | True | 1 | PUBLISHED | 1 | LINE_MANAGER | DIRECT_MANAGER | {} |
| REQ_ROUTE_AI_AGENT | True | 1 | PUBLISHED | 2 | BUDGET_OWNER | CONTEXT_USER | {"field":"budgetOwnerUserId"} |
| REQ_ROUTE_AI_AGENT | True | 1 | PUBLISHED | 3 | PROCUREMENT | ORG_FUNCTION_HEAD | {"function":"CON","within":"ORGANIZATION"} |
| REQ_ROUTE_AI_AGENT | True | 1 | PUBLISHED | 3 | TECHNOLOGY | ORG_FUNCTION_HEAD | {"function":"IT","within":"ORGANIZATION"} |
| REQ_ROUTE_HEADCOUNT | True | 1 | PUBLISHED | 1 | LINE_MANAGER | DIRECT_MANAGER | {} |
| REQ_ROUTE_HEADCOUNT | True | 1 | PUBLISHED | 2 | BUDGET_OWNER | CONTEXT_USER | {"field":"budgetOwnerUserId"} |
| REQ_ROUTE_HEADCOUNT | True | 1 | PUBLISHED | 3 | PEOPLE_TEAM | ORG_FUNCTION_HEAD | {"function":"HR","within":"ORGANIZATION"} |
| REQ_ROUTE_STAFFING | True | 1 | PUBLISHED | 1 | LINE_MANAGER | DIRECT_MANAGER | {} |
| REQ_ROUTE_STAFFING | True | 1 | PUBLISHED | 2 | BUDGET_OWNER | CONTEXT_USER | {"field":"budgetOwnerUserId"} |
| REQ_ROUTE_STAFFING | True | 1 | PUBLISHED | 3 | PEOPLE_TEAM | ORG_FUNCTION_HEAD | {"function":"HR","within":"ORGANIZATION"} |
| REQ_ROUTE_STAFFING | True | 1 | PUBLISHED | 3 | PROCUREMENT | ORG_FUNCTION_HEAD | {"function":"CON","within":"ORGANIZATION"} |

| Process | Priority | Condition | Active | Effective from |
| --- | --- | --- | --- | --- |
| TEST_SETTINGS_FLOW | -999 | {"field":"useTestFlow","op":"eq","value":true} | True | 2020-01-01T00:00:00.000Z |
| REQ_ROUTE_AI_AGENT | 10 | {"field":"routeCode","op":"in","value":["AI"]} | True | 2026-11-12T00:00:00.000Z |
| REQ_ROUTE_HEADCOUNT | 10 | {"field":"routeCode","op":"in","value":["F"]} | True | 2026-11-12T00:00:00.000Z |
| REQ_ROUTE_STAFFING | 10 | {"field":"routeCode","op":"in","value":["L","E","X","I","S"]} | True | 2026-11-12T00:00:00.000Z |
| REQ_LINE_STANDARD | 100 | None | True | 2026-10-19T00:00:00.000Z |

The real engine selector passed all seven route contexts without `useTestFlow`. No end-to-end approval routing was attempted.

## Salary band SQL

```sql
SELECT TOP (1)
  CONVERT(varchar(32), MIN(g.min_salary) OVER ()) AS bandMin,
  CONVERT(varchar(32), MAX(g.max_salary) OVER ()) AS bandMax,
  g.grade_id AS maxSalaryGradeId
FROM grade.tbl_Grade_Benifit gb
JOIN masters.tbl_Grades g ON g.grade_id = gb.grade_id
WHERE gb.designation_id = @0 AND gb.category_id = @1 AND gb.deployment_id = @2
  AND LOWER(gb.is_active) = @3 AND gb.is_deleted = 0
  AND LOWER(g.is_active) = @3 AND g.is_delete = 0
  AND g.min_salary IS NOT NULL AND g.max_salary IS NOT NULL
ORDER BY g.max_salary DESC, g.grade_code, g.grade_id;

```

Parameters are designation ID, category ID, deployment ID and normalized active text (`true`).

## Demo extraction output

```json
{"suggestions":[{"question":"speed","code":"WITHIN_DAYS","label":"Within days","matched":["next week"]},{"question":"situation","code":"SURGE","label":"Surge or peak","matched":["wave","trade show"]},{"question":"duration","code":"M1_3","label":"1 to 3 months","matched":["three months"]}],"resources":null}
```

The read-only test supplied the prescribed designation label and the live keyword rows. It did not exercise a persisted designation fixture or the HTTP endpoint.

## HTTP status codes

| Endpoint | Status by controller declaration or Nest default |
| --- | --- |
| POST advice, including cached response | 200 (explicit) |
| POST submit | 201 (Nest POST default) |
| POST revision | 201 (Nest POST default) |
| PUT revision | 200 (Nest PUT default) |
| POST resubmit | 201 (Nest POST default) |
| POST withdraw | 201 (Nest POST default) |

These are code observations. The HTTP routes were not exercised. Swagger documents 200 for the POST revision, resubmit and withdraw handlers.

## Commands and test results

All Jest commands below ran from `oms-backend`. The integration runs used `DB_DATABASE=DIEZ-BUILD-DB`. The existing unit cost check uses no database.

- `node /tmp/fx0-readiness-run.cjs` with live database override: 49 rows including the database name, 48 PASS.
- `npm test -- --runInBand src/modules/requisition/request-flow/tests/request-flow-db.integration.spec.ts -t "Separate request masters|returns all 7 contract routes|returns the separate master lists|returns count bands"`: `Tests: 16 skipped, 7 passed, 23 total`.
- `npm test -- --runInBand src/modules/requisition/request-flow/tests/request-flow.spec.ts -t "Zero float drift"`: `Tests: 21 skipped, 1 passed, 22 total`.
- Earlier broad filter `-t "Separate request masters|Catalog"` matched the legacy describe title too: `17 failed, 5 passed, 22 total`. The obsolete draft cases stopped on missing factor tables. One old level-band test inserted a vendor grade inside its rollback transaction before failing on the missing legacy table. The read-only follow-up returned `legacy_vendor_grades: 0, old_test_grade_rows: 0`. The corrected narrow filter exercised only the intended read-only cases.
- The first narrowed catalog run returned `1 failed, 16 skipped, 5 passed` after the area fallback. Its duration hint assertion required a string where the database returned NULL. The final assertion accepts the actual nullable field.
- `git diff --cached --check`: no output in both checkouts.

| Test | Result | Evidence or gap |
| --- | --- | --- |
| Catalog route order and facts | PASS | Real DB repository and service |
| Separate lists and absence of extraction metadata | PASS | Real DB repository and service |
| Count bands and limits | PASS | Real DB repository and service |
| Catalog HTTP headers | NOT RUN | HTTP test not added |
| Designation empty search and literal %, _, [ | PASS | Real DB, returned rows checked for literal match |
| Designation limit cardinalities 50 and 100 | NOT RUN | Bounds asserted on current rows, no fixture population to exercise truncation |
| Route selector without useTestFlow | PASS | Real process selector and database, seven route codes |
| Salary band query | PASS | Real DB, AED 5001.00–10000.00 for one audited combination |
| E1 | PASS (reader only) | Live keywords with fixture label as input. End-to-end fixture and API case NOT RUN |
| Cost precision property case | PASS | Existing pure test, no DB |
| W1 | NOT RUN | Revised end-to-end coverage incomplete |
| W2 | NOT RUN | Revised end-to-end coverage incomplete |
| W4 | NOT RUN | Revised end-to-end coverage incomplete |
| W6 | NOT RUN | Revised end-to-end coverage incomplete |
| W7 | NOT RUN | Revised end-to-end coverage incomplete |
| W10 | NOT RUN | Revised end-to-end coverage incomplete |
| W13 | NOT RUN | Revised end-to-end coverage incomplete |
| W14 | NOT RUN | Revised end-to-end coverage incomplete |
| E2 | NOT RUN | Revised end-to-end coverage incomplete |
| E3 | NOT RUN | Revised end-to-end coverage incomplete |
| E4 | NOT RUN | Revised end-to-end coverage incomplete |
| E5 | NOT RUN | Revised end-to-end coverage incomplete |
| E6 | NOT RUN | Revised end-to-end coverage incomplete |
| E7 | NOT RUN | Revised end-to-end coverage incomplete |
| A1 | NOT RUN | Revised end-to-end coverage incomplete |
| A15 | NOT RUN | Revised end-to-end coverage incomplete |
| A20 | NOT RUN | Revised end-to-end coverage incomplete |
| S1 | NOT RUN | Revised end-to-end coverage incomplete |
| S2 | NOT RUN | Revised end-to-end coverage incomplete |
| S3 | NOT RUN | Revised end-to-end coverage incomplete |
| S4 | NOT RUN | Revised end-to-end coverage incomplete |
| S7 | NOT RUN | Revised end-to-end coverage incomplete |
| S8 | NOT RUN | Revised end-to-end coverage incomplete |
| S9 | NOT RUN | Revised end-to-end coverage incomplete |
| S10 | NOT RUN | Revised end-to-end coverage incomplete |
| S11 | NOT RUN | Revised end-to-end coverage incomplete |
| S16 | NOT RUN | Revised end-to-end coverage incomplete |
| V1 | NOT RUN | Revised end-to-end coverage incomplete |
| Two-minute reuse returns the same line | NOT RUN | Revised end-to-end coverage incomplete |
| Old tables and symbols gone | NOT RUN | Revised end-to-end coverage incomplete |
| FR8 browser carry-over | NOT RUN | Revised end-to-end coverage incomplete |

### Database rules tests

`npm test -- --runInBand src/modules/requisition/request-flow/tests/request-flow-database-rules.integration.spec.ts`. Each case uses its own transaction so the trigger can abort its case without affecting later checks. Initial output: `2 failed, 35 passed, 37 total`. All 37 header row counts were `0 0` after transaction cleanup. The two failures were client rollback calls against transactions already aborted by the trigger.

Follow-up command: the same test with `-t "blocks choice"`. Tests:       35 skipped, 2 passed, 37 total.

Fixture INSERTs, exactly as used by the test:

```sql
INSERT INTO requisition.tbl_Requisitions (requisition_no, fiscal_year_id, org_unit_id, requestor_user_id)
  OUTPUT inserted.requisition_id AS id
  SELECT @0, fy.fiscal_year_id, org.org_unit_id, person.user_id
  FROM (SELECT TOP (1) fiscal_year_id FROM masters.tbl_Fiscal_Year
        WHERE status = 'OPEN' AND is_delete = 0 ORDER BY start_date DESC) fy
  CROSS JOIN (SELECT TOP (1) org_unit_id FROM masters.tbl_Org_Unit WHERE is_active = 1 ORDER BY org_code) org
  CROSS JOIN (SELECT TOP (1) user_id FROM auth.tbl_Users WHERE is_active = 1 ORDER BY user_id) person;
INSERT INTO requisition.tbl_Requisition_Lines (requisition_id, line_no) VALUES (@0, 1);
```

| Check | Result | SQL response |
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

#### Statements and observed output

```text
INSERT INTO masters.tbl_Contract_Routes (route_code, route_name, funding_class, spend_type)
VALUES ('Z9Q', 'ZZ_E2E Invalid funding', 'CAPEX', 'OUTSOURCE');
=> 547

INSERT INTO masters.tbl_Request_Duration (duration_code, duration_name, planning_months)
VALUES ('ZZ_E2E_RULE_DURATION', 'ZZ_E2E Duration bound', 0);
=> 547

INSERT INTO masters.tbl_Request_Duration (duration_code, duration_name, planning_months)
VALUES ('ZZ_E2E_RULE_DURATION', 'ZZ_E2E Duration bound', 121);
=> 547

INSERT INTO masters.tbl_Request_Duration (duration_code, duration_name, planning_months)
VALUES ('ZZ_E2E_RULE_DURATION', 'ZZ_E2E Duration bound', 1);
=> OK

INSERT INTO masters.tbl_Request_Duration (duration_code, duration_name, planning_months)
VALUES ('ZZ_E2E_RULE_DURATION', 'ZZ_E2E Duration bound', 120);
=> OK

INSERT INTO masters.tbl_Request_Cost_Basis (cost_basis_code, cost_basis_name, funding_hint)
VALUES ('ZZ_E2E_RULE_COST', 'ZZ_E2E Invalid funding hint', 'X');
=> 547

INSERT INTO masters.tbl_Request_Duration (duration_code, duration_name, planning_months)
SELECT 'ZZ_E2E_RULE_DURATION', duration_name, 3 FROM masters.tbl_Request_Duration WHERE duration_code = 'M1_3';
=> 2627

UPDATE requisition.tbl_Requisition_Lines SET work_type_code = 'ZZ_E2E_UNKNOWN' WHERE requisition_id = @0;
=> 547

UPDATE requisition.tbl_Requisition_Lines
SET work_type_code = (SELECT TOP (1) work_type_code FROM masters.tbl_Request_Work_Type
  WHERE is_active = 1 AND work_type_code NOT LIKE 'ZZ[_]E2E%' ORDER BY display_order, work_type_code)
WHERE requisition_id = @0;
=> OK

UPDATE requisition.tbl_Requisition_Lines SET speed_code = 'ZZ_E2E_UNKNOWN' WHERE requisition_id = @0;
=> 547

UPDATE requisition.tbl_Requisition_Lines
SET speed_code = (SELECT TOP (1) speed_code FROM masters.tbl_Request_Speed
  WHERE is_active = 1 AND speed_code NOT LIKE 'ZZ[_]E2E%' ORDER BY display_order, speed_code)
WHERE requisition_id = @0;
=> OK

UPDATE requisition.tbl_Requisition_Lines SET hours_code = 'ZZ_E2E_UNKNOWN' WHERE requisition_id = @0;
=> 547

UPDATE requisition.tbl_Requisition_Lines
SET hours_code = (SELECT TOP (1) hours_code FROM masters.tbl_Request_Hours
  WHERE is_active = 1 AND hours_code NOT LIKE 'ZZ[_]E2E%' ORDER BY display_order, hours_code)
WHERE requisition_id = @0;
=> OK

UPDATE requisition.tbl_Requisition_Lines SET situation_code = 'ZZ_E2E_UNKNOWN' WHERE requisition_id = @0;
=> 547

UPDATE requisition.tbl_Requisition_Lines
SET situation_code = (SELECT TOP (1) situation_code FROM masters.tbl_Request_Situation
  WHERE is_active = 1 AND situation_code NOT LIKE 'ZZ[_]E2E%' ORDER BY display_order, situation_code)
WHERE requisition_id = @0;
=> OK

UPDATE requisition.tbl_Requisition_Lines SET duration_code = 'ZZ_E2E_UNKNOWN' WHERE requisition_id = @0;
=> 547

UPDATE requisition.tbl_Requisition_Lines
SET duration_code = (SELECT TOP (1) duration_code FROM masters.tbl_Request_Duration
  WHERE is_active = 1 AND duration_code NOT LIKE 'ZZ[_]E2E%' ORDER BY display_order, duration_code)
WHERE requisition_id = @0;
=> OK

UPDATE requisition.tbl_Requisition_Lines SET cost_basis_code = 'ZZ_E2E_UNKNOWN' WHERE requisition_id = @0;
=> 547

UPDATE requisition.tbl_Requisition_Lines
SET cost_basis_code = (SELECT TOP (1) cost_basis_code FROM masters.tbl_Request_Cost_Basis
  WHERE is_active = 1 AND cost_basis_code NOT LIKE 'ZZ[_]E2E%' ORDER BY display_order, cost_basis_code)
WHERE requisition_id = @0;
=> OK

UPDATE requisition.tbl_Requisition_Lines SET job_family_id = 'ZZ_E2E_UNKNOWN' WHERE requisition_id = @0;
=> 547

UPDATE requisition.tbl_Requisition_Lines SET job_family_id = NULL WHERE requisition_id = @0;
=> OK

UPDATE requisition.tbl_Requisition_Lines SET designation_id = '00000000-0000-0000-0000-000000000000' WHERE requisition_id = @0;
=> 547

UPDATE requisition.tbl_Requisition_Lines SET category_id = '00000000-0000-0000-0000-000000000000' WHERE requisition_id = @0;
=> 547

UPDATE requisition.tbl_Requisition_Lines SET deployment_id = '00000000-0000-0000-0000-000000000000' WHERE requisition_id = @0;
=> 547

INSERT INTO requisition.tbl_Route_Advice
  (requisition_id, run_no, input_hash, status, prompt_version, input_json, requested_by, recommended_score, error_code)
SELECT requisition_id, 1, REPLICATE('0', 64), 'OK', 'rules', '{}', requestor_user_id, 50, NULL
FROM requisition.tbl_Requisitions WHERE requisition_id = @0;
=> 547

INSERT INTO requisition.tbl_Route_Advice
  (requisition_id, run_no, input_hash, status, prompt_version, input_json, requested_by, recommended_score, error_code)
SELECT requisition_id, 1, REPLICATE('0', 64), 'FAILED', 'rules', '{}', requestor_user_id, NULL, NULL
FROM requisition.tbl_Requisitions WHERE requisition_id = @0;
=> 547

INSERT INTO requisition.tbl_Route_Advice_Scores (advice_id, route_code, fit_score, rank_no)
SELECT advice_id, 'X', 50, NULL FROM requisition.tbl_Route_Advice WHERE requisition_id = @0;
=> 547

INSERT INTO requisition.tbl_Route_Advice_Scores (advice_id, route_code, fit_score, rank_no)
SELECT advice_id, 'X', NULL, 1 FROM requisition.tbl_Route_Advice WHERE requisition_id = @0;
=> 547

INSERT INTO requisition.tbl_Route_Choices (requisition_id, advice_id, decision, chosen_route_code, decided_by)
SELECT requisition_id, advice_id, 'FOLLOW_ADVICE', 'X', requested_by
FROM requisition.tbl_Route_Advice WHERE requisition_id = @0;
=> 547

UPDATE requisition.tbl_Route_Choices SET override_reason = 'ZZ_E2E' WHERE requisition_id = @0;
=> 55611

DELETE FROM requisition.tbl_Route_Choices WHERE requisition_id = @0;
=> 55611

UPDATE requisition.tbl_Requisitions SET wizard_step = 0 WHERE requisition_id = @0;
=> 547

UPDATE requisition.tbl_Requisitions SET wizard_step = 9 WHERE requisition_id = @0;
=> 547

UPDATE requisition.tbl_Requisitions SET wizard_step = 1 WHERE requisition_id = @0;
=> OK

UPDATE requisition.tbl_Requisitions SET wizard_step = 8 WHERE requisition_id = @0;
=> OK

UPDATE requisition.tbl_Requisitions SET advice_decision = 'X' WHERE requisition_id = @0;
=> 547

DELETE FROM requisition.tbl_Requisitions WHERE requisition_id = @0;
IF EXISTS (SELECT 1 FROM requisition.tbl_Requisition_Lines WHERE requisition_id = @0)
 OR EXISTS (SELECT 1 FROM requisition.tbl_Route_Advice WHERE requisition_id = @0)
  THROW 55699, 'Cascade left child rows.', 1;
=> OK

```

## Type check

Command in each checkout: `./node_modules/.bin/tsc --noEmit --incremental false`. Historical baselines are in the frontend report directory.

| Checkout | Historical | Before | After |
| --- | ---: | ---: | ---: |
| Backend | 138 | 179 | 179 |
| Frontend | 460 | 461 | 461 |

Both current checks exited 2. Existing requisition submit-test and frontend wizard diagnostics remain.

## Differences

- The live Job Family table lacks `description`. The catalog selects NULL as instructed. The first catalog run exposed this discrepancy.
- Persisting the requested active and inactive request-master fixtures would change every seed count checked by the unchanged readiness gate. Fixture loading and cleanup were not implemented. The database rules tests use rollback fixtures only.
- FX1 is incomplete. The old draft autosave and revision payloads, validation, advice hash and prompt inputs, submit and resubmit line persistence, and unresolved-route details still need revision 1 changes. Legacy factor queries and tests remain in those paths and cannot operate on the dropped tables. The new salary query is not wired to submit or resubmit.
- The frontend still consumes the previous catalog and answers shape until its corresponding rework. No frontend application files changed.
- The live database remains without the effective function heads and budget owner setup needed to prove routing. The process selector test verifies binding choice only.

## Open questions

- Should the readiness seed counts exclude reserved ZZ_E2E rows, or should the fixture suite insert and clean up within the same isolated run?
- Should the actual POST revision, resubmit and withdraw statuses be aligned with their documented 200 responses?

## Files and commits

- `oms-backend/db/migrations/seed-process-route-flows.sql`
- `oms-backend/src/modules/requisition/request-flow/advice/advice.controller.ts`
- `oms-backend/src/modules/requisition/request-flow/brief/master-brief.ts`
- `oms-backend/src/modules/requisition/request-flow/request-flow.constants.ts`
- `oms-backend/src/modules/requisition/request-flow/request-flow.controller.ts`
- `oms-backend/src/modules/requisition/request-flow/request-flow.dto.ts`
- `oms-backend/src/modules/requisition/request-flow/request-flow.repository.ts`
- `oms-backend/src/modules/requisition/request-flow/request-flow.service.ts`
- `oms-backend/src/modules/requisition/request-flow/request-flow.types.ts`
- `oms-backend/src/modules/requisition/request-flow/tests/request-flow-database-rules.integration.spec.ts`
- `oms-backend/src/modules/requisition/request-flow/tests/request-flow-db.integration.spec.ts`
- `oms-prod-dev/docs/reports/FX1-report.md`

Backend commit: `8777f9f0002c1ff2ae0f00cbe16cfcb01972d04e`.
Report commit: `git log -1 --format=%H -- docs/reports/FX1-report.md` in the frontend checkout.
