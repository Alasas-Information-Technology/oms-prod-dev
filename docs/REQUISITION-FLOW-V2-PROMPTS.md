# Requisition flow v2: Antigravity prompts, revision 1 (12 Nov 2026)

**What changed.** FR0 to FR8 were run before the tables existed and before the questions became separate masters (spec, revision 1). So the code from FR3 to FR8 is built on the old generic-question design and has never met a database. This file keeps FR0 to FR2 as done, withdraws FR1, and adds **FX0 to FX3** (FX1 is split into FX1, FX1b, FX1b2, FX1b3, FX1c, FX1d and FX1e) to check the real database, rework the code, and run every test that could not run. Then **FR9 to FR12** continue as before, adjusted.

**How to use.** Paste one prompt at a time into Antigravity, in order. Where a prompt ends with 🛑, Antigravity stops and writes its report; send me the report before you paste the next one.

## Before FX0: what you do (not Antigravity)

**Before FX1b and again before FX3, make a fresh dated copy of the development database** (the same copy script as before). Those prompts write data: fixtures, test people and, in FX3, stand-in approvers on the real units. They write only through saved scripts that have a restore or cleanup script, but the copy is your backstop.

**Done on 12 Nov** (steps 1 to 7). If you have not yet, run `requisition-flow-03-seed-views.sql` once more so the view shows the level by `cat_code`; it is idempotent.

1. Make a dated copy of the development database.
2. Run `requisition-flow-02-masters-change.sql` as one batch. It drops the four empty tables of the first version, creates the six request masters and adds six columns to the requisition line. It stops with a clear message (55502) if the old tables hold rows; the header of the file tells you what to do.
3. Run `requisition-flow-03-seed-views.sql` as one batch (seeds, one rule, four views).
4. Run each of the two files a second time. Each must print an "already applied" message and change nothing.
5. **Do not run** `requisition-flow-02-seed-views.sql` (withdrawn; it seeds tables that no longer exist) and **do not run** `masters-selection-lookups.sql` in this database (its insert needs a `family_code` column that your `masters.tbl_Job_Family` does not have).
6. In the repository `docs/` folder keep exactly these four files: `REQUISITION-FLOW-V2-SPEC.md`, `requisition-flow-01-tables.sql`, `requisition-flow-02-masters-change.sql`, `requisition-flow-03-seed-views.sql`. Delete `requisition-flow-02-seed-views.sql` from `docs/` if it is there.
7. Send me the result sets of steps 2 and 3.

## Status

| # | Prompt | State | Stop |
| :--- | :--- | :--- | :--- |
| FR0 | Read-only audit | Done. Its database items were UNKNOWN; FX0 answers them | |
| FR1 | Run the SQL files | **Withdrawn.** You run files 02 and 03; FX0 verifies | |
| FR2 | Approval processes, adapter, budget owner, hand-over | Done. Its database tests are re-run in FX0 and FX3 | |
| FR3 | Catalog, settings, brief reader, cost | Reworked by FX1 to FX1c (settings part stays) | |
| FR4 | Request backend | Reworked by FX1 to FX1c | |
| FR5 | Advisor | Input builder reworked by FX1c; tests run by FX3 | |
| FR6 | Submit, revision, resubmit, withdraw | Cost and line handling reworked by FX1c | |
| FR7 | Wizard, start page, route explorer | Reworked by FX2 | |
| FR8 | Analysing and advice screens | Adjusted by FX2; tests run by FX3 | |
| FX0 | Database check and impact audit | Done 12 Nov. Schema ready; the rollback checks move to FX1 item 14 | |
| FX1 | Backend rework (also checks and loads the route processes) | Partial 12 Nov. Done: catalog, designation search, draft create and delete, extract, salary band, advice 200, the three route processes loaded, 37 database rules checks. The rest is FX1b to FX1d | |
| FX1b | Backend part 2: readiness gate, fixtures, old design out, autosave, validate, tests | Partial 12 Nov. Done: readiness runner (48 of 48), fixtures loaded (32 rows), PUT draft and validate wired, draft cost rule, designation limit, 37 database rules checks with rollback proof. Not done: test people, draft tests, revision, old design removal | |
| FX1b2 | Backend part 2 continued: test people credentials | Partial 12 Nov. Done: the seed and `loginAs` take the password from `E2E_PERSONA_PASSWORD`, no token signing. It stopped there (see FX1b3) | |
| FX1b3 | Backend part 2 finished: readiness minimums, test people (seed fixed), draft tests, revision | Done 12 Nov (3b35a1f). Readiness 51 of 51; people R1 and R2 sign in; 25 draft tests each passed in some run. A clean full run and three narrow cases are owed (FX1d item 0) | |
| FX1c | Backend part 3: advice input, submit and resubmit, old design out | Done 12 Nov (commit hash not in the report; FX1d item 0 checks). A1, A15, A20, S7 to S11, S16, resubmit, brief, one-line pass; scan finds zero old-design matches; zero type errors in the module | |
| FX1d | Backend part 4: gaps, route errors, status codes, closing checks | Partly done 12 Nov (9d7392f). Done: draft end-to-end 27 of 27 in one clean run, route error details with real preview shape, status codes, process seed re-run (3 definitions, 11 steps, identical twice). Not done: whole-folder run, renames, commit check, E5 provider proof, one type check method | |
| **FX1e** | Backend part 5: commit check, renames, E5 proof, whole-folder run, type method | **Next** | 🛑 |
| FX2 | Front-end rework | | |
| FX3 | Advisor test harness and the tests that did not run | | 🛑 |
| FR9 | Request page: routing, live, sent back | | 🛑 |
| FR10 | List, hub and approver context | | |
| FR11 | Test suites and integrity checker | | |
| FR12 | Sign-off on a clean database | | 🛑 |

## Answers to the open questions in your FR8 report

| Question | Answer | Where it is built |
| :--- | :--- | :--- |
| Advice endpoint: documented 200, Nest default 201 | `POST .../advice` returns **200** (also for a cached advice). Submit returns 201 | FX1 item 11 |
| Where does the unit name for `ROUTE_UNRESOLVED` come from | `error.details = { stepKey, stepName, orgUnitId, orgUnitName, reason }` (spec 9.4) | FX1 item 12 |
| Which app hosts Playwright, and how does a test reach the stub | FX0 finds where Playwright lives. FX3 starts a **dedicated test backend** (`NODE_ENV=test`, `ADVICE_PROVIDER=stub`) and points the front end at it; the stub is driven by a directive inside the need text | FX0 item 16, FX3 |
| The success route lacked the `/app` prefix | All request URLs are `/app/requests/...` (spec section 4). The front end was right | FX2, FR9 |
| 461 type errors in the front end | A baseline rule now applies to every prompt (house rule 14) | all |
| A2, A3, A4, A15, A17, U2, U3, A16, U4 NOT RUN | Run in FX3 | FX3 |

## What FX0 found (12 Nov) and what it changes

| Finding | Change |
| :--- | :--- |
| Schema is ready: 10 tables, 6 line columns plus `job_family_id`, foreign keys, seeds, trigger, views (48 of 48 checks) | None |
| Procurement units carry function code `CON`, not `PROC` (HR and IT as expected) | `CON` in spec 7.1 and FX1 item 0 |
| No active head for the HR, IT or procurement unit (DCC and DSOA units are inactive) | FX3 provides stand-in heads in this development database and proves routing; DIEZ provides the real heads before production (spec 14 item 21) |
| The one OPEX budget category is inactive; the only active budget line is a DAFZA CAPEX line with no owner | Same: stand-ins in development, DIEZ's answer before production (spec 14 item 22) |
| No FR2 or FR6 report, and no `REQ_ROUTE_*` process or binding in the database | FX1 item 0 audits the code and loads the processes |
| Level descriptions are long sentences; `cat_code` is the short name (Senior Staff, Office Staff, Eng. & Specialist) | Level label is `cat_code`, hint is `cat_details` (spec R38). Re-run file 03 once to update the view |
| No designation named Business Developer; 11 designations, 2 of them ZZ_E2E test rows | Tests use the fixture "ZZ_E2E Business Developer" |
| ZZ_E2E rows from the earlier pack already exist in the masters | FX1 item 13 describes the extra rows; FX1b item 2 builds them |
| 27 grade combinations with salaries for 10 designations; salaries up to 50,000; one grade from 0 | Spec 14 item 6 |
| Type errors: back end 138 to 179, front end 460 to 461. None in the request-flow back end code; 2 in `StepNeed.tsx`. The other back end errors are in users, employees and documents | Rule 14 stands |
| Playwright lives in the front end repository and does not start the back end (port 4000) | FX3 item 1 |
| Two checkouts: `oms-backend` and `oms-prod-dev`; docs and reports live in `oms-prod-dev/docs/` | Rules 1 and 10 |
| The rollback checks did not run, because FX0 was read-only | FX1 item 14 |

## What FX1 found (12 Nov) and what it changes

| Finding | Change |
| :--- | :--- |
| FX1 stopped partway: autosave and revision payloads, validate, advice input and hash, submit and resubmit line persistence and the route error details were not done | FX1b to FX1d |
| The live `masters.tbl_Job_Family` has no `description` column, so the area has no hint | The catalog sends a null hint; the screens show none (spec 5.4) |
| Persisting the test rows for the six request masters would change the seed counts the readiness gate checks exactly | Question answered: the gate counts only rows that do not start with `ZZ_E2E`, and reports those on an INFO line (FX1b item 1) |
| The readiness runner lived in `/tmp`; only the query was saved | The runner moves into the back end with an npm script (FX1b item 1) |
| The three route processes and bindings were loaded by the engine's own script, run twice, nothing changed the second time. The real engine selector picked the right process for all seven route codes | None. Routing to a real approver is still not proved (needs FX3 item 0) |
| The old generic-question code is still in the draft paths and its tests, and cannot run because the four tables are gone | Removed in FX1c item 3, with a test that scans for it |
| 37 database rules checks passed, but two failed on the first run because the test rolled back a transaction the trigger had already aborted | Helper fixed in FX1b item 7 |
| Revision, resubmit and withdraw (POST) return 201 by the Nest default; the docs say 200 | Decided: 200 for all three (FX1d item 2). Submit stays 201 |
| The seed script for the approval processes used to ALTER a table if a column was missing; FX1 removed that branch | FX1d item 3a asks which column it was |
| Type errors: back end 179 before and after (138 at the baseline), front end 461 before and after | Rule 14 stands. FX1c and FX1d bring the request-flow module to zero |

## What FX1b found (12 Nov) and what it changes

| Finding | Change |
| :--- | :--- |
| Readiness runner is in the repository (`npm run check:readiness`): 48 of 48 with and without the fixtures, plus an info line for the test rows. 32 fixture rows are loaded and left loaded; load twice changes 0 rows | None. The test rows show in the wizard lists until `npm run fixtures:clean` |
| The earlier pack's persona seed has a hard-coded password and its `loginAs` can sign its own token. None of its 13 test users exist now. So every owner-based test did not run | FX1b2 did the password and login part; FX1b3 item 2 fixes the seed and FX1b3 item 3 runs the draft tests |
| The backend's own environment selects the rehearsal database; the agent set `DB_DATABASE=DIEZ-BUILD-DB` on each command | You decide which database the app should use (see the reply). FX1b2 and later reports start with the database the app selects and the one the commands used |
| `number_of_positions` is NOT NULL, so resources cannot be cleared | Decided: `resources` and `wizardStep` cannot be null (400). Spec 9.3 |
| The revision opener has no "open" flag | Decided: a SENT_BACK request is open by definition; PUT revision uses the draft writer. Spec 9.1 |
| No minimum counts for designations, categories, deployments in the gate | Decided: at least 1 active each; job families may be empty (FX1b3 item 1) |
| The old-design scan still finds generic symbols in 13 files, because the advice and submit code still uses them | Moved to FX1c item 3, where those files are rewritten |
| The whole-folder run did not happen because legacy suites target the dropped tables | FX1d item 3 |

## What FX1b2 found (12 Nov) and what it changes

| Finding | Change |
| :--- | :--- |
| Nothing ran: the agent stopped after the credential part because the earlier pack's seed rewrites shared requisition settings (keys and timestamp) and regenerates every password hash on each run, so "test rows only" and "second run changes 0 rows" could not both hold. It also did not start the items that did not depend on the seed | That was an over-literal reading of my stop wording. FX1b3 tells it to fix the seed (settings behind an off-by-default option, compare before writing, `--only R1,R2`), to solve problems inside the item, and to do independent items regardless |
| The backend environment now selects `DIEZ-BUILD-DB` | None |
| The old password literal appears in older demo scripts, docs and tests in both repositories (about 20 files) | Not part of this flow. Listed for you in the reply; decide separately whether to scrub them |

## What FX1b3 found (12 Nov) and what it changes

| Finding | Change |
| :--- | :--- |
| Seed fixed as asked: settings writes are opt-in, writes compare first, `--only R1,R2` works, second run changes 0 rows. The two people (R1 in unit ZZ_E2E_SEC_DIGI, R2 in ZZ_E2E_DEPT_IT, role REQUESTOR) sign in and reach the catalog | FX3 item 0 adds the other people with the same option |
| The live identity rules need an email as the username and, for a person with no employee record, an exception reason. The seed uses test-only values; no schema change | None. Test emails are at the `diez.ae` domain; make sure the development app sends no mail |
| Real bug found only because the tests hit the real database: the request detail for a SENT_BACK request failed with HTTP 500, because its approver query used a column name (`subject_type`) that the live table does not have (`subject_type_code`). Fixed | None |
| The last full run of the draft test file was not clean: timeouts, name-resolution errors and 500s, while a watch-mode server was rebuilding. Each test passed in some run (7 in the full run, 14 and 5 in two narrower runs) | New house rule 16 (test evidence); one clean full run of the file is FX1d item 0 |
| Three narrow cases did not run: the "saved answer deactivated later" check for the other eight masters (only Speed was done), the proof that the reader writes nothing and calls no model in under 50 ms, and the same line id on reuse | FX1d item 0 |
| The database rules file now expects 51 readiness checks in its setup; its 37 cases were not re-run | FX1d item 3 (whole folder) |
| Revision tests flip a test request to SENT_BACK with one UPDATE and restore it; the engine's send-back is not exercised | FX3 |

## What FX1c found (12 Nov) and what it changes

| Finding | Change |
| :--- | :--- |
| Advice input, hash, validation-before-call and the single `persistSubmission` are in; 14 submit tests pass inside rolled-back transactions with zero rows left; A1, A15 (13 changes, run 2 keeps run 1) and A20 pass | None |
| The report ends with "commit hash (filled below)" and nothing below | FX1d item 0a: check both checkouts are committed |
| The backend HEAD at the start was `866d8f1`, not FX1b3's `3b35a1f`, and the report says most of the 13 files that the FX1b scan flagged were already clean ("kept") | FX1d item 0f: list what changed between the two commits, so it is known who migrated them |
| Only A1, A15 and A20 of the 20 advice tests ran (17 skipped); the other 17 were "retained" but not run | FX1d item 3c runs the whole advice file |
| The describe names carry prompt ids ("FX1c", "FR5") which house rule 3 forbids | FX1d item 0e |
| Type counts 137 here against 179 in FX1b3: not comparable, the method differs. Zero errors in the request-flow module, which is what matters | FX1d item 4 states the method once |
| Line status stays as the engine path sets it; the guard against a second submit checks the header status (the line CHECK has no SUBMITTED value) | None |
| `E2E_PERSONA_PASSWORD` was not set in this session, though it was in the FX1b3 session. HTTP login tests need it | Set it where every agent session sees it (user environment), before FX1d and FX3 |

## What FX1d found (12 Nov) and what it changes

| Finding | Change |
| :--- | :--- |
| The draft end-to-end file passed 27 of 27 in one clean run (516 s) against a non-watch backend on port 4000 | None |
| Route error details are built by one pure function and used by submit, resubmit and the preview. The real preview for a route F draft by test person R1 showed: LINE_MANAGER NO_HEAD (unit "ZZ_E2E Digital Section"), BUDGET_OWNER NO_OWNER (unit "ZZ_E2E Organization", the walk reached the top), PEOPLE_TEAM NO_HEAD with null unit fields and a message naming HR. That is the expected shape. It also shows what FX3 item 0 must provision | Answers its open question 1: yes, the shape is the proof. FX3 item 0 provides the heads and owners |
| The ALTER branch FX1 removed from the process seed was for `requisition.tbl_Requisition_Lines.job_family_id`; the seed now stops with error 55620 if the column is missing. The column exists (length 20). No other file was touched | None |
| The process seed re-run twice: 3 definitions, 3 versions, 11 steps, 3 bindings, identical signature each time (saved script) | None |
| The status codes are asserted by handler metadata for six handlers; HTTP-level checks are FX3 | None |
| The report calls itself PENDING for the draft run and the whole-folder run, but also reports the draft run as passed, and the whole-folder run was never done | FX1e item 4 and 6 |
| The new test file is named `request-flow-fx1d.spec.ts`, a prompt id in a file name (rule 3) | FX1e item 2 |
| The agent said no stub capture folder exists. It does: `E2E_CAPTURE_DIR`, with `NODE_ENV=test` and `ADVICE_PROVIDER=stub`. It looked for a variable name that does not exist | FX1e item 3; answers its open question 3 |
| The type checks used only the plain method (137); the two-method comparison I asked for was not done. Front end: 461, two errors in `StepNeed.tsx` (old wizard component) | FX1e item 5; FX2 replaces the component |
| It did not report the commit check or the list of commits between 3b35a1f and 866d8f1 | FX1e item 1 |

---

## House rules

The block below goes at the top of **every** prompt you paste.

````
HOUSE RULES
1. Source of truth: oms-prod-dev/docs/REQUISITION-FLOW-V2-SPEC.md (revision 1); docs and reports live in oms-prod-dev/docs/. A copy of the spec anywhere else is older: ignore it and tell me. Follow the spec. If something in the code or the database differs from it, or the spec is unclear, STOP that item, note it in the report under "Differences", and continue with the rest. Do not invent behaviour.
2. Backend: NestJS, Controller -> Service -> Repository. Raw parameterised SQL in repository files only. Never build SQL by string concatenation, and never assemble a query from fragments: write each query out in full. Follow NESTJS-STRUCTURE-SIMPLIFICATION.md: one module level (src/modules/requisition/request-flow/), the five-file pattern (controller, service, repository, dto, types), named sub-folders, no generic dto/ folders.
3. Names: no version numbers, phase names, prompt numbers (FR, FX) or "v2" in any file, class, table, column, route or test name (the lint rule fails them). They are allowed only in document titles and commit messages.
4. Money: integer fils on the wire, DECIMAL(18,2) in the database, no floating point arithmetic on money anywhere.
5. Front end: Next.js. Theme and tokens come from globals.css only; no new colours, no inline colour values. Controls at least 44 px. Colour is never the only signal. Keyboard operable. Works at 390 px and 1440 px with no horizontal page scroll. Respect prefers-reduced-motion.
6. No mock data, no hard-coded route facts, no placeholder people, no demo controls. Every question, option and label the screens show comes from the API, which reads the masters. Tests may use codes.
7. Credentials: only from environment variables (E2E_ADMIN_USER, E2E_ADMIN_PASSWORD, E2E_PERSONA_PASSWORD for the test people, the database settings the backend already uses, and ADVICE_API_KEY for the advisor). Never write a password, key, token or invitation link into code, specs, prompts, reports, logs, CSVs, test output or commits. Do not sign tokens in test code; log in through the API.
8. Database: the development database (DIEZ-BUILD-DB). It is a development database: its data can be changed and rebuilt, and the user keeps dated copies. Data writes are allowed when they go through a saved script in the repository or through the application's own services, and every write is listed in the report with what it changed. A saved script is idempotent, has a restore or cleanup script, and refuses to run unless the database name is in ALLOWED_DB_NAMES (never any other database). Allowed: (a) the approval engine's own idempotent process seed script; (b) fixture scripts and the earlier pack's own seed for test rows (their names and codes start with ZZ_E2E so a cleanup can find them); (c) a dev seed script that provides what the real system needs and this database lacks (unit heads, budget owners, an active OPEX category and line, route owners; FX3 item 0), where the before and after values of every existing row it changes are in the report and its restore script puts them back; (d) a test transaction that is always rolled back; (e) requests that a test makes through the application's own services for a ZZ_E2E test person, removed by the test itself (a draft through the discard path, a submitted request through the withdraw path), a test that switches is_active on a master row and restores it in a finally block, and a test that sets the status of its own test request with a single UPDATE where the real path needs the approval engine (the real path is proved in FX3). The exceptions: the three SQL files (01, 02, 03) are mine and run by the user, never by you, and you never create, alter or drop a table, column, constraint, view or trigger (if the schema needs a change, stop and tell me, and I write the file); do not change the approval engine's code or the old create flow; approval rows of ZZ_E2E test requests are removed only by the earlier pack's cleanup helper, never by hand-written deletes.
9. Tests: a feature is not done until its tests from section 12 of the spec exist and pass. Never mark a test as passed without showing the command and its output. A test that cannot run is NOT RUN with the reason. A test that replaces the database with a mock or an in-memory fake is labelled MOCKED and is not database evidence.
10. One git commit per prompt in each checkout you changed (oms-backend and oms-prod-dev), with the same message "requisition-flow: FXn <short title>" (or FRn). Do not push. Do not amend earlier commits.
11. Report: write docs/reports/<prompt>-report.md with: what was done, files created or changed, commands run with their real output (trimmed), test results as a table, "Differences" from the spec, open questions, and the commit hash. Be factual. Do not call anything done that you did not run.
12. The FLEXIS proof of concept is a separate application and is not part of this repository.
13. Database ready? Before any task that reads or writes the database, run the readiness query of FX0 step 1. If a required object is missing, STOP and say which one. Never create the missing object, never fake the database, never skip a database test by mocking it.
14. Type check: run `tsc --noEmit` for the back end and for the front end before you change anything and again at the end. The baseline is the error count at the commit just before the first request-flow front-end commit, computed in a temporary git worktree that you remove afterwards, and saved in docs/reports/ (FX0 creates it). You may not add errors. Every file this flow created or changed must have zero errors. State the before and after counts in the report.
15. Earlier gaps: a test that an earlier report marked NOT RUN is re-run by the first prompt that makes it possible, and that prompt's report lists it with the real result.
16. Test evidence: a test result counts only from a complete run of its file (or of the filter you name) with no infrastructure failure. Do not run tests while a watch-mode dev server is rebuilding or while sharing it: stop it, or run the tests against a separate backend instance on its own port (FX3 sets one up for the UI tests). Put the Jest timeout in the Jest config once (30 seconds), not in each test. If a run fails with a connection or name-resolution error (ENOTFOUND, ECONNRESET, AggregateError, socket hang up), run the same command once more and report both outputs. A PASS in a table names the run it came from; at the end of a prompt, run each test file you changed once, in full, and print its summary line.
````

---

## FX0. Database check and impact audit 🛑

````
[HOUSE RULES]

TASK FX0: READ-ONLY DATABASE CHECK AND IMPACT AUDIT. Change nothing in the database and nothing in the code. You may write: docs/reports/FX0-report.md, docs/reports/tsc-baseline-backend.txt, docs/reports/tsc-baseline-frontend.txt. Commit only those.

Why: FR0 to FR8 were run without the tables. The questions are now separate masters (spec revision 1, sections 5.9 and 8). Find out what is true in the database and what code must change.
Read docs/REQUISITION-FLOW-V2-SPEC.md (all of it) and the three SQL files first.

STEP 1. READINESS QUERY (this is the query every later prompt runs first). Print DB_NAME() (no credentials). Then verify, by name, from sys.tables, sys.columns, sys.foreign_keys, sys.indexes, sys.triggers and sys.views:
 a. These 10 tables exist: masters.tbl_Contract_Routes, tbl_Request_Work_Type, tbl_Request_Speed, tbl_Request_Hours, tbl_Request_Situation, tbl_Request_Duration, tbl_Request_Cost_Basis; requisition.tbl_Route_Advice, tbl_Route_Advice_Scores, tbl_Route_Choices.
 b. These 4 do NOT exist: masters.tbl_Request_Factors, tbl_Request_Factor_Options, tbl_Request_Level_Bands; requisition.tbl_Requisition_Factor_Values.
 c. requisition.tbl_Requisitions has the 8 columns: preferred_route_code, chosen_route_code, recommended_route_code, advice_decision, wizard_step, brief_text, handler_user_id, approved_at. requisition.tbl_Requisition_Lines has the 6 columns: work_type_code, speed_code, hours_code, situation_code, duration_code, cost_basis_code, plus job_family_id (VARCHAR(20)), and foreign keys FK_Requisition_Lines_Work_Type, _Speed, _Hours, _Situation, _Duration, _Cost_Basis, plus FK_Requisition_Lines_Job_Family and index IX_Requisition_Lines_Job_Family.
 d. Seed counts: Contract_Routes 7 (F L E X I S AI), Work_Type 4, Speed 4, Hours 4, Situation 6, Duration 4, Cost_Basis 3.
 e. Trigger TR_Route_Choices_Append_Only exists; vw_Request_Brief, vw_Route_Advice_Latest, vw_Route_Overrides can be selected from (SELECT TOP 0).
 Save the query as docs/sql/request-flow-readiness.sql (read-only). If any of a to e fails: write the report with what failed and "Safe to proceed: no". STOP.

STEP 2. THE SEEDS. Print every row of the 7 seeded tables (code, name, hint, display_order, is_active; for Duration also planning_months; for Cost_Basis funding_hint; keywords as stored). I review these.

STEP 3. WHAT THE EXISTING MASTERS REALLY HOLD (read-only; counts and codes only, nothing personal).
 3.1 masters.tbl_Designation, tbl_Grade_Category, tbl_Deployment_Model: SELECT is_active, is_deleted, COUNT(*) GROUP BY both. Same for grade.tbl_Grade_Benifit (is_active, is_deleted) and masters.tbl_Grades (is_active, is_delete). For masters.tbl_Job_Family and the 6 request masters: is_active counts. Then: how many rows each of the nine masters would OFFER under the filter of spec R35 (LOWER(is_active)='true' AND is_deleted=0 for the three; is_active=1 for the rest). If the stored text values are not 'true' and 'false' in some case, say exactly what they are; the filter must use the real values (FX1 keeps them in one place).
 3.2 List all rows (code, name or details, active) of masters.tbl_Grade_Category, masters.tbl_Deployment_Model (also work_settings) and masters.tbl_Job_Family (id, family_name). List the first 30 designations by name with their summary, and every designation whose name contains "Business" or "Develop".
 3.3 The cost data (spec 5.3, R11). In grade.tbl_Grade_Benifit joined to masters.tbl_Grades: how many distinct (designation, category, deployment) combinations exist among active, not deleted rows; how many of them have at least one active, not deleted grade with BOTH min_salary and max_salary; how many designations have at least one combination; the smallest and largest min_salary and max_salary; rows where min_salary > max_salary. Show 8 sample combinations as (designation name, category details, deployment name, band_min, band_max, grade_code of the highest max_salary). Say whether the figures look monthly (spec open item 6): report the numbers, do not decide.
 3.4 requisition.tbl_Requisitions and tbl_Requisition_Lines: compare columns, types, nullability, defaults, CHECKs and foreign keys with the catalog and the spec. List the header columns that are NOT NULL without a default (these are what creating a draft must supply). Confirm the line columns designation_id, category_id, deployment_id, job_family_id, resources, months and the six new codes are all nullable (the empty draft depends on it). Confirm the line has ON DELETE CASCADE from the header. Note: job_family_id is VARCHAR(20), not a UUID.
 3.5 The FR0 database items that were UNKNOWN: FR0 items 3 to 11 (header and line constraints; budget category expense_type values with counts; org function_code values and which units carry HR, PROC (or the real code) and IT with an active primary head; a Flexible Workforce unit and its head; owners per unit and expense type in budget.tbl_Budget_Lines for the current fiscal year; tbl_Requisition_Positions; the permissions; the approval schema and bindings). Answer each with the real result.

STEP 4. BEHAVIOUR TESTS, each inside BEGIN TRAN ... ROLLBACK, each showing the expected failure or success. Build a minimal header and line inside the transaction with only the columns step 3.4 says are required (show the INSERT text in the report). Test:
 - masters.tbl_Contract_Routes: funding_class CAPEX with spend_type OUTSOURCE is rejected.
 - tbl_Request_Duration planning_months 0 and 121 rejected, 1 and 120 accepted; tbl_Request_Cost_Basis funding_hint 'X' rejected; a duplicate name in any request master rejected.
 - Line: each of the six code columns rejects an unknown code and accepts a seeded code; job_family_id rejects an unknown key and accepts NULL; designation_id, category_id, deployment_id reject an unknown UUID.
 - Route_Advice: status OK with no recommended route rejected; FAILED with no error_code rejected. Route_Advice_Scores: a score with no rank, and a rank with no score, rejected.
 - Route_Choices: decision FOLLOW_ADVICE with no recommended route rejected; UPDATE and DELETE on an existing row fail with error 55611 (insert one test row first).
 - Header: wizard_step 0 and 9 rejected, 1 and 8 accepted; advice_decision 'X' rejected.
 - Deleting the header deletes its line and its advice rows (cascade).
Paste each statement and its error text or "OK".

STEP 5. CODE IMPACT AUDIT. Search the back end, front end, tests, seed files and docs for every use of the old design: masters.tbl_Request_Factors, tbl_Request_Factor_Options, tbl_Request_Level_Bands, tbl_Requisition_Factor_Values, Factor, FactorOption, factorCode, optionCode, optionName, source USER/EXTRACTED, BRAIN_TYPE, BRAIN_LEVEL, BRAIN_AREA, level band, resolveLevelBand, bandMonthly, example chips (any text that starts the wizard from an example), a free-text role field, work_location written from an answer, and the 55411 error number. Produce a table: file and line, symbol, what must change, and which prompt does it (FX1 back end, FX2 front end, FX3 tests). Also list the tests that cover them.

STEP 6. REPORT CARRY-OVER. Read docs/reports/FR0 to FR8 reports. List every item marked NOT RUN, UNKNOWN, Differences, or open question, and for each say: resolved by the new design, fixed by FX1/FX2/FX3, or needs my answer. For every test reported as passed in FR2 to FR8, say whether it touched the real database or was MOCKED. Give the totals.

STEP 7. TYPE CHECK BASELINE (house rule 14). Find the commit just before the first request-flow front-end commit (FR7). In a temporary git worktree of that commit run `tsc --noEmit` for the front end and for the back end; remove the worktree afterwards. Save the error lists (file, line, code, message) in docs/reports/tsc-baseline-frontend.txt and tsc-baseline-backend.txt. Then run both on HEAD and report: baseline count, HEAD count, and the errors that exist on HEAD in files created or changed by FR2 to FR8 (these are ours; list them by file with counts).

STEP 8. TEST HOSTING. Report where Playwright is configured (config file path, package, base URL, port, any webServer block), how the back end is started for UI tests today, the npm scripts for unit, API and UI tests, and where the request pages live in the front end (folder path and the URL they serve). Report environment variable NAMES used for the test login and the database (never the values).

OUTPUT: docs/reports/FX0-report.md with sections: Readiness (table), Seeds, Masters as they are, Cost data, Behaviour tests (table), Impact table, Carry-over table, Type check, Test hosting, "Spec or SQL changes needed" (numbered, with the reason), "Safe to proceed to FX1: yes or no, and why". Commit the report, the readiness query and the two baseline files. STOP.
````

---

## FX1. Backend rework

**Status (12 Nov): partial. Do not paste this prompt again.** FX1 did the catalog, designation search, draft create and delete, the extract reader, the salary band query, advice returning 200, the route processes and the database rules tests. The rest is in FX1b to FX1d. It stays here as the work list those two refer to.

````
[HOUSE RULES]

TASK FX1: BACK END ON THE SEPARATE MASTERS. Spec revision 1: sections 5.1 to 5.4, 5.9, 6.2, 7.2, 8.3, 9.1 to 9.4, 12.1 to 12.4.
Precondition: the FX0 report says "Safe to proceed: yes" and house rule 13 passes. Use the FX0 impact table as your work list.
This replaces the catalog, brief, cost and draft parts of FR3 and FR4 and the question parts of FR5 and FR6. Keep what is still right: the six ADVICE settings (FR3), the provider client, normaliser, cache, limits and locks (FR5), the submit transaction order (FR6), the approval processes and adapter (FR2). Change only what is listed here.

0. APPROVAL ROUTING CHECK AND LOAD. FX0 found no FR2 or FR6 report, no route-specific binding in the database, and that procurement units carry function code CON (HR and IT are as expected).
 a. Audit what exists in code and report it with file paths: the three process seed files (REQ_ROUTE_STAFFING, REQ_ROUTE_HEADCOUNT, REQ_ROUTE_AI_AGENT), the budget owner resolver, the REQUISITION_LINE adapter extension (summarize, onStepActivated, onSentBack, onCompleted with owner and positions), and the submit, revision, resubmit and withdraw handlers. If a part is missing, do not build it here: list it under Differences with what you looked at, and carry on.
 b. Use function CON for the PROCUREMENT step in the process files, the resolver and the tests (spec 7.1). Keep the three function codes (HR, CON, IT) and the funding-class to expense_type mapping (CAPEX and OPEX are stored as they are) each in one place.
 c. Run the engine's idempotent seed script to load the three processes and their priority 10 bindings (the one allowed approval write, house rule 8; use the engine's script, never hand-written SQL). Run it twice; the second run changes nothing. Show the process, version, step and binding rows afterwards. REQ_LINE_STANDARD (priority 100) and TEST_SETTINGS_FLOW (priority -999, condition useTestFlow) stay as they are; prove that a request context without useTestFlow never selects the test process.
 d. Do not try to route a real request end to end here: the database has no active head for the HR, procurement or IT unit and no active OPEX budget line (FX0). Routing is proved in FX3 with fixture people.

1. REMOVE the generic-question design completely: every repository, service, DTO, type and test that touches the four dropped tables, factorCode, optionCode, source, level bands, and resolveLevelBand. No dead code, no commented-out code. Stop writing work_location from an answer; header work_location, job_grade_id and deployment_model_id stay NULL in this flow.

2. CATALOG (request-flow/catalog/, five-file pattern if it needs it). Repository queries write the active filter out in full (spec R35) using the real stored values found by FX0 step 3.1, and keep those values in ONE constants file.
 GET /requisition/request-catalog (REQUISITION_CREATE) returns, with no label typed in code:
  - routes (active, display_order, all facts);
  - levels from masters.tbl_Grade_Category: { id, code, name = cat_code, hint = cat_details }; ordered by name;
  - locations from masters.tbl_Deployment_Model: { id, code, name = deployment_name, hint = work_settings }; ordered by name;
  - areas from masters.tbl_Job_Family: { id (the text key), name = family_name, hint = description when that column exists in the table (FX0 reports), else null }; ordered by name;
  - workTypes, speeds, hours, situations, durations, costBases from the six request masters: { code, name, hint, displayOrder }, ordered by display_order. Do NOT expose keywords, planning_months or funding_hint;
  - countBands (1; 2 to 5; 6 or more), limits (max_resources from settings, need 500), advisorName, adviceEnabled.
  Designations are NOT in it. Cache-Control: private, max-age=300.
 GET /requisition/request-catalog/designations?q=&limit= (REQUISITION_CREATE): active designations whose name or code contains q (parameterised LIKE; escape % _ [ so they match literally), ordered by name, limit default 50, clamp to 100: { id, code, name, summary = designation_summary }. Empty q returns the first rows by name. No cache header.

3. DRAFT LIFECYCLE (extend the existing paths; old requests keep their behaviour).
 - POST /requisition/requests: in ONE transaction create the header (number, unit, fiscal year, wizard_step 1, draft_expires_at) AND its one line (line_no 1, status DRAFT, budget_status UNALLOCATED, every answer NULL). If the same user made an empty draft in the last 2 minutes, return that request (with its line) instead.
 - DELETE (draft only): removes the header; the line goes by the foreign key cascade (FX0 step 3.4 confirmed it). Advice rows go with it.
 - GET /requisition/requests/:id: add role { id, code, name }, needText, resources, preferredRouteCode, and answers: level, location, area, workType, speed, hours, situation, duration, costBasis, each { id or code, name } or null (join the masters; vw_Request_Brief may be used). Keep the rest of FR4 item 2 (visibility, canEdit, canWithdraw, nextAction).

4. AUTOSAVE: PUT /requisition/requests/:id/draft with the payload of spec 9.3. Absent = unchanged, null = clear. One transaction updates header and line; the version increments once; version mismatch = 409 DRAFT_VERSION_CONFLICT.
 - designationId -> line.designation_id and header.job_title (the designation name). needText -> header.business_justification (max 500). resources -> header.number_of_positions AND line.resources (1 to max_resources setting). preferredRouteCode -> header (an active route or null). wizardStep 1 to 8.
 - answers.categoryId -> line.category_id; deploymentId -> line.deployment_id; jobFamilyId -> line.job_family_id; workTypeCode, speedCode, hoursCode, situationCode, durationCode, costBasisCode -> the six line columns.
 - Every answer must be an ACTIVE row of its master, else 422 OPTION_NOT_AVAILABLE with details.question set to the question name. A saved answer whose row was deactivated later is kept and reported by validate (W14). Writes only while the header is DRAFT (409 NOT_A_DRAFT). Ownership checked.

5. EXTRACT: POST /requisition/requests/:id/extract with { designationId, needText } (owner). Pure functions in request-flow/brief/ that receive the master rows as data (no database, no network inside them):
 - Text searched = designation name + " " + needText, case-insensitive. For each of the six request masters split keywords on "|"; a keyword counts when it appears as a whole word or phrase (word boundaries on both sides). The row with the most distinct keyword hits is suggested; a tie suggests nothing; zero hits suggests nothing. Return the matched keywords.
 - Duration: first look for a duration as a number or number word ("3 months", "three months", "6 weeks", "five days", "about 18 months", "2 years", "a week"). Convert to months (days / 30, weeks x 7 / 30, years x 12). If found, suggest the Duration row with the smallest planning_months that is at least that value (above the largest, the row with the largest). Only when no such duration is found do the Duration keywords decide.
 - Count: "3 developers", "two agents" give resources and the matching count band. A number that is part of a duration ("3 months") is not a count.
 - Never suggests a role, level, location or area. Never touches the route in mind. Writes nothing. Under 50 ms for 500 characters.
 - Response as spec 9.3: { suggestions: [{ question, code, label, matched }], resources }.

6. VALIDATE: POST .../validate returns { ok, items: [{ question, step, code, message }] }. Required: designation (step 1), resources (1), level and type of work (2), location (3), speed (4), working hours (5), situation and duration (6), cost (7). Area is optional. An answer whose master row is no longer active is reported as NO_LONGER_AVAILABLE.

7. COST ESTIMATE (spec R11 to R16).
 - Repository findSalaryBand(designationId, categoryId, deploymentId): one parameterised query on grade.tbl_Grade_Benifit gb joined to masters.tbl_Grades g on grade_id, where gb.designation_id, gb.category_id and gb.deployment_id match; gb is active and gb.is_deleted = 0; g is active and g.is_delete = 0 (note: the grades table calls it is_delete); g.min_salary and g.max_salary are NOT NULL. Use the real active values from FX0. Returns bandMin = MIN(min_salary), bandMax = MAX(max_salary), maxSalaryGradeId = the grade with the highest max_salary (tie: lower grade_code), or none.
 - Pure estimateCost(resources, routeCode, planningMonths, bandMin, bandMax) in integer fils (parse DECIMAL strings to fils; BigInt; no floating point): route F uses 12 months; route AI = not estimated; no band = not estimated; otherwise months = planning_months of the Duration answer. Returns { estimated, months, minMinor, maxMinor }.
 - Where the cost is stored at submit: header salary_min, salary_max, estimated_budget (the maximum); line months, max_salary, max_salary_grade_id, line_cost. No estimate leaves them NULL and the screens say "Cost not estimated". It never blocks submit. tbl_Requisition_Line_Grades is not written.

8. BRIEF TEXT: pure buildBriefText per the template of spec 5.4 with the names from the masters (level = cat_code). GET request returns it live; submit freezes it in header.brief_text.

9. ADVISOR INPUT (FR5 changes only here). The input_hash is SHA-256 of the canonical JSON of: designationId, needText, resources, preferredRouteCode, the nine answers (categoryId, deploymentId, jobFamilyId, workTypeCode, speedCode, hoursCode, situationCode, durationCode, costBasisCode), the prompt version and the sorted active route codes. The payload sent to the model holds: the role NAME, the need text inside <manager_text> tags, the count, the route in mind (code or null), the nine answers as { question, label } (plus the code for the six request masters), and the route catalogue. NEVER an id of the designation, category, deployment, job family, request, requester, user or unit (A20). The advice endpoint first runs validate (422 INCOMPLETE_REQUEST). The rest of FR5 is unchanged.

10. SUBMIT and RESUBMIT (FR6 changes only here). Step 5 of spec 9.2 UPDATES the existing line (line_no 1, must be DRAFT or SENT_BACK); it does not insert a line. Compute the cost from the line's designation, category and deployment. The context JSON is the one in spec 7.2 (designationId, categoryId, deploymentId, jobFamilyId, no factor values). The summary subtitle is "{route name} . {n} people . {duration name}" using the names from the masters, with the same separator as the existing summaries. Resubmit re-runs the cost and updates the line. Everything else in FR6 stays.

11. HTTP STATUS: POST /requisition/requests/:id/advice returns 200 (use @HttpCode(200); a cached advice is also 200). Submit returns 201. In the report list the status code returned by revision, resubmit and withdraw so I can decide.

12. ROUTE_UNRESOLVED: 422 with error.details = { stepKey, stepName, orgUnitId, orgUnitName, reason } where reason is NO_OWNER, MANY_OWNERS or NO_HEAD. For a budget-owner failure the unit is the unit where the walk stopped. For an organisation-wide function step (HR, CON, IT) orgUnitId and orgUnitName are null and the message names the function. The same shape is returned by approval-preview when it marks a step as failing.

13. FIXTURES: FX0 found ZZ_E2E rows from the earlier pack already in the masters: grade category ZZ_E2E_CAT1, deployment models ZZ_E2E_DM1 and ZZ_E2E_DM2, designations ZZ_E2E_DS1 and ZZ_E2E_DS2, and some grade and grade-benefit rows. Reuse them where they fit and add only what is missing; never change what the earlier pack relies on. All ZZ_E2E rows are active, so they show in the role, level and location lists of the development database until cleanup; that is expected. Extend the ZZ_E2E world with one idempotent script and its cleanup (all names and codes start with ZZ_E2E): designations "ZZ_E2E Business Developer" (active), "ZZ_E2E No Combination" (active), "ZZ_E2E Inactive Role" (inactive); grade categories "ZZ_E2E Professional" (active) and "ZZ_E2E Retired" (inactive); deployment models "ZZ_E2E On-site", "ZZ_E2E Remote" and "ZZ_E2E Closed" (inactive); grades G1 (min 10000, max 12000), G2 (min 11000, max 15000), G3 inactive (max 99000), G4 deleted (max 88000), G5 with no salary; grade_benifit rows: Business Developer x Professional x On-site -> G1, G2, G3, G4, G5 (expected band 10000 to 15000, max grade G2); Business Developer x Professional x Remote -> G5 only (no salary); nothing for No Combination. For each of the six request masters one active row ZZ_E2E_ON and one inactive row ZZ_E2E_OFF; one inactive job family. Run the script twice and show it changes nothing the second time. The cleanup removes only these rows (children first).

14. TESTS (real database, ZZ_E2E fixtures, advisor stub; no MOCKED tests for database behaviour). Exactly these from spec section 12: W1, W2 (server side), W4, W6, W7, W10 (server side), W13, W14 (for each of the nine masters: an inactive row is not in the catalog and is rejected with OPTION_NOT_AVAILABLE when sent), E1 to E7 (E1: the fixture role "ZZ_E2E Business Developer", because the live list has no Business Developer, with the demo need text gives exactly SURGE, WITHIN_DAYS, M1_3 and nothing else; use the seeded rows), A1, A15 (change each of the nine answers, the designation, the need, the count and the route in mind: the advice becomes stale), A20, S1 to S4, S7 to S11, S16, V1. Plus: catalog headers; designation search (limit 50 and 100, % and _ literal, empty q); estimateCost property tests (0.1 and 0.2 style values, large values, no float drift); one test that the old tables and symbols are gone (a grep test is fine); the 2-minute reuse returns the same line.

14b. DATABASE RULES TEST (FX0 could not run these because it was read-only): one back end integration test file that opens its own connection, begins a transaction, runs each check and ALWAYS rolls back, also on failure (prove it with a row count before and after). Build a minimal header and line inside the transaction with only the columns FX0 found required (requisition_no, fiscal_year_id, org_unit_id, requestor_user_id; the rest has defaults), using an existing fiscal year, unit and user found by query; create no users. Checks, each showing the statement and the error number or OK: masters.tbl_Contract_Routes funding_class CAPEX with spend_type OUTSOURCE rejected; tbl_Request_Duration planning_months 0 and 121 rejected, 1 and 120 accepted; tbl_Request_Cost_Basis funding_hint 'X' rejected; a duplicate name in a request master rejected; each of the six line code columns rejects an unknown code and accepts a seeded one; job_family_id rejects an unknown key and accepts NULL; designation_id, category_id and deployment_id reject an unknown UUID; Route_Advice status OK with no recommended route and FAILED with no error_code rejected; Route_Advice_Scores a score with no rank and a rank with no score rejected; Route_Choices FOLLOW_ADVICE with no recommended route rejected, and UPDATE and DELETE on an inserted row fail with error 55611; header wizard_step 0 and 9 rejected, 1 and 8 accepted; advice_decision 'X' rejected; deleting the header deletes its line and its advice rows.

Report as FX1-report.md: table of every test with real output; the SQL of findSalaryBand; the extract result for the demo text (printed); the HTTP codes list; type check before and after (house rule 14). Commit.
````

---

## FX1b. Back end rework, part 2: drafts, validation, old code out, fixtures

**Status (12 Nov): partial. Do not paste this prompt again.** FX1b did the readiness runner, the fixtures, PUT draft and validate (wired, not yet tested), the draft cost rule, the designation limit and the 37 database rules checks. It could not do the test people (the earlier pack's seed has a hard-coded password), so the owner-based tests did not run. What is left moved: test people, draft tests and revision to FX1b2 and then FX1b3; the old design removal to FX1c; the whole-folder run and the type check to FX1d. It stays here as the work list those prompts refer to (FX1b3 uses the test definitions of item 7).

````
[HOUSE RULES]

TASK FX1b: FINISH THE DRAFT SIDE OF THE BACK END. Spec revision 1: sections 5.1 to 5.4, 8.3, 9.1 to 9.4, 12.1, 12.2.
Precondition: FX1 is committed (oms-backend 8777f9f) and docs/reports/FX1-report.md exists. Read that report first. Then run house rule 13 and take the type check counts of house rule 14 before you change anything.

ALREADY DONE BY FX1, DO NOT REDO: catalog and designation search, draft create with its line and the 2-minute reuse, draft delete, GET request with answers, the pure extract reader, findSalaryBand, advice POST returns 200, the three route processes and their bindings (loaded, run twice), the database rules test file (37 checks). If one of these turns out to be wrong, say so in "Differences" and fix only that.

ANSWERS TO THE TWO QUESTIONS IN THE FX1 REPORT. (1) The readiness seed counts are about the rows the SQL files seed; they exclude every row whose code or name starts with ZZ_E2E (item 1). (2) POST revision, resubmit and withdraw return 200: that is built in FX1c.

1. READINESS GATE. Today the runner lives in /tmp (node /tmp/fx0-readiness-run.cjs) and only the query is in docs/sql/request-flow-readiness.sql, so house rule 13 depends on a file that disappears.
 a. Keep the query in oms-prod-dev/docs/sql/request-flow-readiness.sql. Change its seed counts: for the routes and the six request masters the exact count applies to rows whose code does NOT start with ZZ_E2E (7 routes; work type 4, speed 4, hours 4, situation 6, duration 4, cost basis 3). Rows that start with ZZ_E2E are counted on a separate INFO line and never fail. The counts of designations, grade categories, deployment models and job families become "at least" (they are real masters that people edit).
 b. Put the runner in the back end repository: oms-backend/scripts/check-request-flow-readiness.cjs and the npm script check:readiness. It reads the query file from a path given by the environment variable READINESS_SQL (default ../oms-prod-dev/docs/sql/request-flow-readiness.sql), uses the same database settings the backend uses, prints the database name (never credentials) and one PASS or FAIL line per check, and exits non-zero on any FAIL. Update house rule 13 in your report to say "run npm run check:readiness". Show the output twice: with no fixtures loaded and (after item 2) with them loaded. Both must be 48 of 48 PASS (plus the INFO line).

2. FIXTURES. Implement exactly the script and cleanup described in FX1 item 13, now as real files: oms-backend/db/fixtures/request-flow-fixtures.sql (idempotent: checks by code or name before each insert, one transaction, only rows whose name or code starts with ZZ_E2E) and request-flow-fixtures-cleanup.sql (children first, removes only the rows the first script adds; it must never touch the earlier pack's ZZ_E2E_CAT1, ZZ_E2E_DM1, ZZ_E2E_DM2, ZZ_E2E_DS1, ZZ_E2E_DS2). Use the real column lists from the DB catalog and from FX0; if a NOT NULL column has no known value, STOP that part and say which column. npm scripts fixtures:load and fixtures:clean run them. These scripts are the writes house rule 8 (b) allows here; nothing else writes except what rule 8 (e) allows for the tests. Show: load twice (the second run reports "0 rows changed"), a row count of every fixture row, cleanup, a row count of zero, then load again. After this prompt the fixtures stay loaded in the development database until you run fixtures:clean; say so in the report, because they show in the wizard lists meanwhile.
 Jest: a global setup that runs fixtures:load (idempotent) and does NOT clean afterwards, so a failed run leaves nothing half-done. The tests assert on the fixture rows by code or name, never on "the first row".

2b. TEST PEOPLE. A draft made by a test belongs to a person, and the 2-minute reuse returns that person's newest empty draft, so tests run as dedicated test people and never as the person who is using the development app by hand. Find the earlier pack's test world (docs/REQUISITION-E2E-DRAFT-TO-HR.md section 4 and its prompt E1): the idempotent seed and cleanup scripts, the personas (R1 to R4, S, D, B, P, H, X, A, O) and the loginAs helper. Run its seed (house rule 8 b), twice, and report which personas exist (the usernames are test names; print no password or token). Check that the helper logs in through the real login endpoint with credentials from the environment; if it signs a token itself, do not use it and say so. Tests from item 7 run as two of these personas (an owner and another person). If the seed script is gone, or its people were removed by the identity clean-up, recreate the personas with a seed script of the same kind (ZZ_E2E names, credentials from the environment as the earlier pack did, nothing secret in any file; this is a development database) and say so in the report.
 Requests made by a test through the application belong only to these personas and are removed by the test itself (a draft through the discard path, a submitted request through the withdraw path); leftovers are found by the ZZ_E2E marker the tests put at the start of the need text and removed by the earlier pack's cleanup (house rule 8 e).

3. OLD DESIGN OUT (completes FX1 item 1). FX1 left the old generic-question code in the draft paths and its tests, and they cannot run because the four tables are gone.
 a. Find every file under src/modules/requisition (and anywhere else in oms-backend) that mentions the four dropped tables, factorCode, optionCode, factor value, answer source, level band or resolveLevelBand. List them in the report with what you did to each: delete, or rewrite on the separate masters. No dead code and no commented-out code. The older POST /requisition/drafts family belongs to the end-to-end pack and stays; if it uses one of the dropped tables, report it under "Differences" and do not touch it.
 b. A test "old design is gone": one Jest test that scans the source and test folders of the request-flow module and the repository SQL for these exact symbols and fails with the file and line if one is found. The test file itself is excluded from the scan.
 c. Run the whole requisition test folder (not a filter) and show the totals. Failures caused by the old design are fixed or deleted with their code; any other failure is reported as it is.

4. AUTOSAVE AND REVISION (FX1 item 4, not done by FX1). PUT /requisition/requests/:id/draft exactly as spec 9.3 and FX1 item 4, with these rules: absent = unchanged, null = clear; one transaction updates header and line; version increments once; a stale version = 409 DRAFT_VERSION_CONFLICT; only while the header is DRAFT (409 NOT_A_DRAFT); owner only (404 for anyone else, spec V1); every answer must be an ACTIVE row of its master (422 OPTION_NOT_AVAILABLE with details.question); resources 1 to max_resources and need text 500 (422 INVALID_REQUEST with the field name); wizardStep 1 to 8; preferredRouteCode an active route or null. designationId sets line.designation_id and header.job_title; needText sets header.business_justification; resources sets header.number_of_positions AND line.resources. No other header column is written; work_location, job_grade_id and deployment_model_id stay NULL.
 PUT /requisition/requests/:id/revision (a SENT_BACK request opened for editing by POST .../revision) takes the SAME payload and calls the SAME repository write function; only the status it requires (the revision must be open: 409 NOT_SENT_BACK otherwise) and the version error (REVISION_VERSION_CONFLICT) differ. One writer, two entry points; do not copy the code.
 Each repository write is one query written out in full (house rule 2). No SQL is built from the payload's keys.

5. VALIDATE (FX1 item 6, not done). POST .../validate returns { ok, items: [{ question, step, code, message }] } exactly as FX1 item 6: required designation (step 1), resources (step 1), level and type of work (step 2), location (step 3), speed (step 4), hours (step 5), situation and duration (step 6), cost basis (step 7); area optional; code is MISSING or NO_LONGER_AVAILABLE; plain-English message with the question name. It reads the saved request, never the request body.

6. REQUEST DETAIL. GET /requisition/requests/:id returns the live brief (buildBriefText) and the live cost estimate with `costEstimated`. For a draft the estimate is indicative: it is computed from findSalaryBand with the months of the Duration answer, for the route in mind if one is set (route F uses 12 months, route AI has no estimate), and with the Duration months when no route is in mind. Submit computes it again for the chosen route (FX1c). For a request that has been submitted the cost comes from the stored columns and the brief from the frozen brief_text. Report these rules in one line so I can check them against spec R13.

7. TESTS (real database, fixtures from item 2, no mocks for database behaviour). Add and run, each as its own named test, with the SQL or API result in the report: W1, W2 (server side), W4, W6, W7, W10 (server side: the extract endpoint writes nothing, and a suggestion is stored only when a later autosave sends it), W13 (role search server side, at most 50 rows, designation name copied to job_title), W14 (all nine masters: the inactive fixture row is absent from the catalog and is rejected with OPTION_NOT_AVAILABLE; a saved answer whose fixture row is switched to inactive afterwards is kept and shows NO_LONGER_AVAILABLE in validate; the test restores the row in a finally block, rule 8 e), E2 to E7 (E1 reader-only already passed; add E1 end to end with the fixture role "ZZ_E2E Business Developer" through POST .../extract), the 2-minute reuse (the same request and the same line come back; a request from another user does not), V1 at service level with the second persona (HTTP-level V1 is run in FX3), catalog headers through Supertest (Cache-Control private, max-age=300 on the catalog; none on the designation search), designation search limits (a pure clampLimit function tested for undefined, 0, negative, non-numeric, 5, 50, 100, 101 and 500, reporting the rule FX1 implemented for 0, negative and non-numeric values; and a database test that limit=5 returns exactly 5 rows. The truncation at 50 and 100 cannot be shown against the database because there are fewer than 50 designations: report that part as NOT RUN with this reason and do not insert 100 designations).
 Re-run the whole database rules test file once (all 37) and fix its helper: the two earlier failures were client rollback calls on transactions the trigger had already aborted. A rollback that fails with "already aborted" is accepted only if a second, fresh connection then reads 0 rows for the test's requisition number; any other rollback error fails the test. Print the row counts before and after the whole file.

8. TYPE CHECK. Zero type errors in every file of src/modules/requisition/request-flow, tests included (FX0 found none in the module code; FX1 reports remaining diagnostics in the requisition submit tests: fix those that are in files we own). Report counts before and after for both checkouts (house rule 14). The other back end errors are not ours; do not touch them.

Report FX1b-report.md: the readiness output (no fixtures, with fixtures), the fixture row counts, the list of removed files and symbols with the scan test output, one table with every test and its real output, the whole-folder test totals, the rollback proof, the type check numbers, "Differences", and open questions. Commit (one commit per checkout you changed). STOP.
````

---

## FX1b2. Back end rework, part 2 continued: test people credentials

**Status (12 Nov): partial. Do not paste this prompt again.** FX1b2 did only the credential part of the test people: the seed and `loginAs` in `oms-backend/test/e2e/` now take the password from `E2E_PERSONA_PASSWORD` and `loginAs` no longer signs a token (backend commit 2a5f2c3). It then stopped, because the earlier pack's seed also rewrites shared settings and regenerates every password hash on each run, which clashed with the "test rows only" and "second run changes 0 rows" rules. The tests, revision and readiness minimums were not started. FX1b3 carries all of that, with the seed fixed as part of the work.

---

## FX1b3. Back end rework, part 2 finished: readiness minimums, test people, draft tests, revision

**Status (12 Nov): done, with small gaps. Do not paste this prompt again.** Backend commit 3b35a1f. Readiness 51 of 51; the seed no longer writes settings and a second run changes 0 rows; test people R1 and R2 sign in through the real login; 25 draft, extract, reuse, V1, header and revision tests exist and each passed in some run. No single clean full run of the file exists yet, and three narrow cases were not run; both are in FX1d item 0.

````
[HOUSE RULES]

TASK FX1b3: FINISH THE DRAFT SIDE OF THE BACK END. Spec revision 1: sections 9.1 to 9.4, 12.1, 12.2.
Precondition: FX1b2 is committed (oms-backend 2a5f2c3). Read the FX1b and FX1b2 reports first. Run house rule 13 (npm run check:readiness) and take the type check counts of house rule 14 before you change anything. Set DB_DATABASE=DIEZ-BUILD-DB explicitly on every command that touches the database, and start your report with two lines: the database the backend's own environment selects and the database your commands used.

HOW TO WORK. Do the items in the order given and do all of them. The previous prompt stopped after its first item because it found a conflict between the old seed and the rules; that was the wrong call, because the conflict is a defect in the seed that the item tells you to fix. So: a problem inside an item is solved inside that item. An item that does not depend on a blocked item is still done. You stop the whole prompt for only three reasons: E2E_PERSONA_PASSWORD is not set; the connected database is not DIEZ-BUILD-DB; the schema would need a change (tell me, and I write the file). If you are running out of room, finish the current item cleanly, commit, and list in the report what is not done and why.

ALREADY DONE, DO NOT REDO: the readiness runner (48 of 48, fixtures loaded), PUT draft and POST validate wired, the draft cost rule, the designation limit, the 37 database rules checks, and in the seed and the login helper: the password from E2E_PERSONA_PASSWORD and loginAs through the real login endpoint with no token signing. If one of these is wrong, say so under "Differences" and fix only that.

DECISIONS ON THE OPEN QUESTIONS IN THE FX1b REPORT.
 - Clearing resources: not possible. The header column number_of_positions is NOT NULL and the wizard always sends a count. In the autosave payload resources and wizardStep cannot be null: null gives 400 INVALID_REQUEST naming the field. All other fields keep "absent = unchanged, null = clear". validate reads the LINE (line.resources NULL = not answered); the header count only mirrors it once the wizard has saved one. A new draft has line.resources NULL (spec W1); if the live schema gives it a default instead, say so under "Differences".
 - Revision: no new column and no "open" flag. A SENT_BACK request is open for editing by its owner, by definition. POST revision is idempotent: it returns the request (and moves wizard_step to 8, the review step, as it does today). PUT revision takes the same payload as the draft autosave and calls the SAME repository write; it requires status SENT_BACK (else 409 NOT_SENT_BACK), the owner (else 404), and the version (stale: 409 REVISION_VERSION_CONFLICT). Resubmit closes the revision (status SUBMITTED, FX1c).
 - Readiness minimums for the four editable masters: at least 1 active designation, at least 1 active grade category and at least 1 active deployment model; job families may be empty (the area is optional).

1. READINESS MINIMUMS. (This item needs nothing else, so it comes first.) As decided above: change docs/sql/request-flow-readiness.sql (and the runner if needed) to add the three minimum checks, then show the readiness output with the fixtures loaded: 51 of 51 PASS plus the info line.

2. TEST PEOPLE. FX1b2 found two defects in the earlier pack's seed (oms-backend/test/e2e/e2e-seed.ts): it writes shared requisition settings under the ordinary keys (with a timestamp) on every run, and it rewrites existing rows and regenerates every password hash on every run, so a second run never changes 0 rows. Fix both in the seed itself; this prompt names the file, so you may change it:
 a. The settings writes leave the default path. They run only with an explicit option --with-settings, which is off by default and which nothing in this prompt uses.
 b. Every insert or update first compares with what is there and writes only when something differs. For the password, check the stored hash against E2E_PERSONA_PASSWORD with the same compare function the login uses and update the hash only when it fails. Print "rows changed: n" per table and in total.
 c. Add an option --only R1,R2 (persona keys). It creates just those personas and what they need to create a request: the user, its role and permissions (REQUISITION_CREATE and what the request pages need), the user org unit assignment and the org units from the earlier tree that those assignments point to. No other persona or unit is touched. Without --only the seed behaves as before, minus the settings.
 d. Run npm run seed:e2e -- --only R1,R2 twice in DIEZ-BUILD-DB. The second run must say "rows changed: 0". Print the persona table (usernames are test names; print no password, hash or token). Then show loginAs working for both: login returns 200 and GET /requisition/request-catalog returns 200 for each (status codes only).
 e. Do not rewrite git history. The report may list where else the old password literal still appears (file and line only); do not change those other files, they are not part of this prompt.

3. DRAFT TESTS (now possible). Run, each as its own named test, as persona R1 (owner) and persona R2 (another person), with the API or SQL result in the report: W1, W2 (server side), W4, W6, W7, W10 (server side), W13, W14 (all nine masters, including the write rejection OPTION_NOT_AVAILABLE and a saved answer whose fixture row is switched to inactive afterwards, which stays and shows NO_LONGER_AVAILABLE in validate; restore the row in a finally block), E1 end to end with the fixture role "ZZ_E2E Business Developer", E2 to E7, the 2-minute reuse (same request and line for the same persona, not for another), V1 over HTTP (persona 2 gets 404 for persona 1's draft), and the catalog headers through Supertest (Cache-Control private, max-age=300 on the catalog; none on the designation search). Each test is defined as in FX1b item 7.
 Plus these autosave checks: absent is unchanged and null clears (for a field that can be cleared); resources null and wizardStep null give 400; wizardStep 0 and 9, resources 0 and above max_resources, need text of 501 characters give 400 or 422 with the field name; an inactive designation (the fixture "ZZ_E2E Inactive Role") and an unknown option give 422 OPTION_NOT_AVAILABLE with details.question; a stale version gives 409 DRAFT_VERSION_CONFLICT; one save increments the version once; another persona gets 404.
 Every request a test makes is removed by the test itself through DELETE (rule 8 e). At the end print the count of requests that still carry the ZZ_E2E marker (it must be 0).

4. REVISION as decided above: wire PUT revision on the same writer as the draft autosave and make POST revision idempotent. A test may set the status of its own test request to SENT_BACK with one UPDATE statement (the real send-back through the engine is proved in FX3; rule 8 e). Tests: PUT on a SENT_BACK request writes the same fields as the draft autosave; on a DRAFT it gives 409 NOT_SENT_BACK; a stale version gives 409 REVISION_VERSION_CONFLICT; another persona gets 404; POST revision twice returns the same result.

5. TYPE CHECK. Both checkouts, before and after (house rule 14). No new diagnostics in any file you changed.

Report FX1b3-report.md: the two database lines, the readiness output, the seed change (what it did before and now) with the two runs and the persona table, the login proof, one table with every test and its real output, the leftover count, the type check numbers, "Differences", open questions. Commit (one commit per checkout you changed). STOP.
````

---

## FX1c. Back end rework, part 3: advice input, submit, resubmit, old design out

**Status (12 Nov): done, with small gaps. Do not paste this prompt again.** A1, A15, A20, S7 to S11, S16, resubmit, brief and one-line passed against the real database, the scan test finds zero old-design matches, and the request-flow module has no type errors. What is left is in FX1d item 0 and the other FX1d items.

````
[HOUSE RULES]

TASK FX1c: FINISH THE ADVICE AND SUBMIT SIDE OF THE BACK END AND REMOVE THE OLD DESIGN. Spec revision 1: sections 5.3, 7.2, 7.3, 8.3, 9.1 to 9.4, 12.3, 12.4.
Precondition: FX1b3 is committed (oms-backend 3b35a1f): the test people R1 and R2 sign in and the draft tests exist. Read FX1-report.md, FX1b-report.md, FX1b2-report.md and FX1b3-report.md. HOW TO WORK: do all the items, in order. A problem inside an item is solved inside that item; it is not a reason to stop. An item that does not depend on a blocked item is still done. Stop the whole prompt only if E2E_PERSONA_PASSWORD is not set, the connected database is not DIEZ-BUILD-DB, or the schema would need a change (tell me, I write the file). If you run out of room, finish the current item cleanly, commit, and list in the report what is not done and why. Run house rule 13 (npm run check:readiness) and take the type check counts of house rule 14 before you change anything.

DO NOT REDO anything from FX1, FX1b, FX1b2 or FX1b3. The test people and the fixtures are the ones they set up (the ZZ_E2E personas and the ZZ_E2E rows); reuse them.

1. ADVICE INPUT (FX1 item 9, not done).
 a. The advice endpoint first runs the same validation as POST .../validate on the SAVED request. A missing answer gives 422 INCOMPLETE_REQUEST with the list; no model call, no Route_Advice row.
 b. One pure function buildAdviceInput(savedRequest, names, routes, promptVersion) returns { payload, hashInput }. hashInput holds exactly: designationId, needText, resources, preferredRouteCode, categoryId, deploymentId, jobFamilyId, workTypeCode, speedCode, hoursCode, situationCode, durationCode, costBasisCode, promptVersion, and the sorted codes of the active routes. input_hash is the SHA-256 of its canonical JSON (keys sorted, null for an empty value, no spaces). There is ONE hash function and it is used by POST advice (cache), GET advice (stale flag) and submit (step 3 of spec 9.2); a test proves the three call it.
 c. payload (what the model receives) holds: the role NAME, the need text inside <manager_text> tags, the count, the route in mind (code or null), the nine answers as { question, label } (plus the code for the six request masters), and the route catalogue. It never holds an id or a key of the designation, level, location, area, request, requester, user, unit or employee (A20).
 d. Tests (real database for the saved request, the advisor stub in process as in FR5, ZZ_E2E personas and fixtures; remove each draft at the end through the discard path and show that its advice rows went with it by cascade):
  - A1: a request with one required answer missing: 422 INCOMPLETE_REQUEST, the capture folder has no new file, the Route_Advice row count is unchanged.
  - A15: after one OK advice, change in turn each of the nine answers, the designation, the need text, the count and the route in mind (13 changes; restore between them or use a fresh request): GET advice shows stale each time; submit with that advice would give ADVICE_STALE (assert on the shared check, the engine is not called here); a new advice call gives run_no 2 and the first row stays. Also prove that two requests with the same input but different request ids give the same hash (the request id is not part of it) and that the key order of the input does not change the hash.
  - A20: take the captured payload of the stub for an advice call through the endpoint, parse it and walk every string and every key: it contains none of the ids of the test's own request (designation, category, deployment, job family, request, requester persona, unit) and no UUID-shaped string at all; the role name, the need text inside <manager_text>, and the labels are present.

2. SUBMIT AND RESUBMIT PERSISTENCE (FX1 item 10, not done). Steps 4 and 5 of spec 9.2 are ONE function, persistSubmission(tx, ...), which takes the open transaction as its first parameter and never opens, commits or rolls back one. Submit and resubmit both call it; they differ only in the checks before it (DRAFT or SENT_BACK, version, advice) and in the decision row after it. No copied code.
 persistSubmission: reads the line (line_no 1; its status must be DRAFT or SENT_BACK, else 409 NOT_A_DRAFT or NOT_SENT_BACK); calls findSalaryBand and estimateCost with the line's designation, category and deployment and the CHOSEN route; UPDATES the same line (months, max_salary, max_salary_grade_id, line_cost, and the context JSON of spec 7.2 with designationId, categoryId, deploymentId, jobFamilyId, no factor values); updates the header (salary_min, salary_max, estimated_budget, brief_text frozen from buildBriefText, draft_expires_at NULL, status SUBMITTED); never inserts a line and never writes tbl_Requisition_Line_Grades. A request without an estimate leaves those cost columns NULL. The summary subtitle is "{route name} . {n} people . {duration name}" with the names from the masters and the same separator as the existing summaries; it is rebuilt on resubmit.
 Keep the order of steps 1 to 3 and 6 to 9 of spec 9.2 as FR6 built them; only steps 4 and 5 change. Do not call the engine in these tests.
 Tests (real database; each test opens a transaction itself, runs persistSubmission or the shared check inside it on a header and line built in that transaction as in the database rules test, and ALWAYS rolls back; show the row counts of the header, line, advice and choice tables before and after the whole file):
  - S7: fixture role "ZZ_E2E Business Developer", level "ZZ_E2E Professional", location "ZZ_E2E On-site", 3 people, Duration M1_3 (3 months), route X: band 10,000.00 to 15,000.00, estimate 90,000.00 to 135,000.00, header estimated_budget 135000.00, salary_min 10000.00, salary_max 15000.00, line months 3, line_cost 135000.00; on the wire 9000000 and 13500000 fils.
  - S8: the same with route F: months 12, estimate 360,000.00 to 540,000.00 (36000000 and 54000000 fils).
  - S9: route AI: no estimate, the cost columns stay NULL, costEstimated false.
  - S10: role "ZZ_E2E No Combination", and the role with the "ZZ_E2E Remote" location (grade G5 has no salary): persistence works, the cost columns are NULL, costEstimated false.
  - S11: an area chosen (use an existing active job family found by query; no row is created): line job_family_id set; with no area it is NULL.
  - S16: the grades G1 to G5 of the fixture: max_salary_grade_id is G2, line max_salary 15000.00; the inactive G3 (99000), the deleted G4 (88000) and G5 (no salary) change nothing.
  - Resubmit: a SENT_BACK line with a changed duration and route: the line is updated, the cost recalculated, the line count stays 1, the summary subtitle changes.
  - The brief frozen at submit equals the template of spec 5.4 and does not change when a master name is changed afterwards (change a fixture master name inside the same transaction, read the header, roll back).
  - One line only: after persistSubmission on a DRAFT line the request has exactly one line; calling it on a SUBMITTED line is refused with 409 and changes nothing.
3. OLD DESIGN OUT (moved here from FX1b item 3, because the files that still hold it are the advice and submit files this prompt rewrites). FX1b left generic-question symbols (factorCode, optionCode and the like) in 13 files: request-flow.dto.ts, request-flow.service.ts, request-flow.types.ts, request-flow.controller.ts, request-flow.repository.ts, brief/brief-reader.ts, brief/cost-estimate.ts, advice/prompt-builder.ts, advice/advice.service.ts, and the tests advice.integration.spec.ts, request-flow-db.integration.spec.ts, request-flow.spec.ts and request-flow-submit.integration.spec.ts. Items 1 and 2 replace the advice and submit parts. For everything else: delete the old generic code (for example the older generic brief reader if master-brief.ts has replaced it and nothing else uses it; the legacy parts of cost-estimate.ts) and rewrite or delete each legacy test. A legacy test is rewritten on the separate masters when its scenario is in spec section 12; otherwise it is deleted with a one-line reason. No dead code, no commented-out code. Then the scan test old-design.spec.ts must find ZERO matches: show its output. Report a table: file | tests before | tests after | action.
 The older POST /requisition/drafts family belongs to the end-to-end pack and stays; if it uses a dropped table, list it under "Differences" and do not touch it.

4. TYPE CHECK. Zero errors in every file of src/modules/requisition/request-flow, tests included (the remaining diagnostics are in the legacy submit tests you just rewrote). Report counts before and after for both checkouts (house rule 14).

Report FX1c-report.md: one table with every test and its real output (A1, A15, A20, S7, S8, S9, S10, S11, S16, resubmit, brief, one line), the row counts before and after, the old-design table and the scan output, the type check numbers, "Differences", open questions. Commit (one commit per checkout you changed). STOP.
````

---

## FX1d. Back end rework, part 4: gaps, route errors, status codes, closing checks

**Status (12 Nov): partly done. Do not paste this prompt again.** FX1d built the route error details, the status codes, the process seed re-run and the draft test gaps (27 of 27 in one clean run). Its report is an unfinished draft; the whole-folder run, the renames, the commit check, the E5 provider proof and the single type check method are in FX1e.

````
[HOUSE RULES]

TASK FX1d: CLOSE THE BACK END REWORK. Spec revision 1: sections 9.1, 9.4, 12.3, 12.4.
Precondition: FX1c is done: its report shows the scan test with zero matches. Its report has no commit hash, so item 0a checks that first. Read the FX1 to FX1c reports. Run house rule 13 (npm run check:readiness) and take the type check counts of house rule 14 before you change anything. HOW TO WORK: do all the items, in order. A problem inside an item is solved inside that item; it is not a reason to stop. An item that does not depend on a blocked item is still done. Stop the whole prompt only if E2E_PERSONA_PASSWORD is not set, the connected database is not DIEZ-BUILD-DB, or the schema would need a change (tell me, I write the file). If you run out of room, finish the current item cleanly, commit, and list in the report what is not done and why.
DO NOT REDO anything from the earlier parts.

0. GAPS LEFT BY FX1b3 AND FX1c (small; do them first). (a) Run git status and git log -1 in both checkouts. If the FX1c work is not committed, commit it first with the same message style (one commit per checkout) and report the hashes. (a2) Run oms-backend's request draft end-to-end file in full, as one run, with no watch-mode server running (house rule 16), and print the summary line: all 25 tests must pass in that single run; fix whatever fails (a failure caused by the test setup, such as timeouts or the shared server, is fixed in the setup). (b) The W14 check that a saved answer whose master row is deactivated later is kept and shows NO_LONGER_AVAILABLE: make it table-driven over all nine masters (the fixture row of each master, restored in a finally block), not only Speed. (c) E5: a pure test that the reader returns in under 50 ms for 500 characters of text, and a test that the extract endpoint makes no call to the advice provider (assert on the stub capture folder) and writes nothing. (d) The 2-minute reuse test also asserts that the same LINE id comes back. (e) House rule 3: search every test file under src/modules/requisition and test/ for prompt ids (FR, FX) in describe, it, test and file names, and rename them to plain subject names (for example "Request flow submission persistence", "Advisor integration"); list the renames. (f) List the commits between 3b35a1f and 866d8f1 in oms-backend (hash, subject, and the files they changed under src/modules/requisition/request-flow), so it is clear what happened between FX1b3 and FX1c; only list, change nothing.

1. ROUTE_UNRESOLVED (FX1 item 12, not done). A failure to resolve an approver gives 422 ROUTE_UNRESOLVED with error.details = { stepKey, stepName, orgUnitId, orgUnitName, reason }, reason one of NO_OWNER, MANY_OWNERS, NO_HEAD. For a budget owner failure the unit is the one where the walk stopped. For a step that is organisation-wide (people team HR, procurement CON, technology IT) orgUnitId and orgUnitName are null and the message names the function. GET .../approval-preview returns the same shape for a step that fails. One pure function builds details from a resolver failure; the controller, the submit path and the preview all use it.
 Tests: a pure test of that function for the three reasons, for a unit step and for a function step; and a real database read through approval-preview on a ZZ_E2E draft with route F: the live database has no active head for the HR function (FX0), so the people team step is expected to fail with NO_HEAD and null unit fields. Assert the shape of whatever failure comes back and print it. If the live data now resolves every step (DIEZ has provided heads), say so and leave the real-database proof to FX3.

2. HTTP STATUS. POST revision, POST resubmit and POST withdraw return 200 (use @HttpCode(200)); PUT revision stays 200; POST advice stays 200; POST submit stays 201. Update the Swagger decorators to say the same. Test it by reading the handler metadata of the five handlers (this is a metadata test, not an HTTP test; FX3 exercises the codes over HTTP) and print the table.

3. LEFTOVERS FROM FX1. (a) In oms-backend/db/migrations/seed-process-route-flows.sql FX1 removed an ALTER branch for a "readiness column". Say which table and column it was, whether the column exists in the live database, and list every other seed or migration file in the repository that still contains ALTER, CREATE or DROP of a table, column or constraint (list only; edit nothing). Rule 8 forbids this prompt to run such a file. (b) Re-run the process seed script twice more and show that nothing changes (the check FX1 made, as a saved test or script, not an ad hoc /tmp file). (c) Run the whole requisition test folder, not a filter, and show the totals. That includes the whole advice integration file (20 tests; FX1c ran only A1, A15 and A20): fix or report A2 to A14 and A16 to A19 as they come out; every failure is fixed if it is in code we own, and reported as it is if it is not.

4. TYPE CHECK. Zero errors in every file of src/modules/requisition/request-flow, tests included. FX1b3 reported 179 for the back end with `tsc --noEmit --incremental false` and FX1c reported 137 with `npx tsc --noEmit | grep -c "error TS"`: run both once, say why they differ, and from now on use ONE method (the one that matches the saved baseline file) and name it in every report. Report counts before and after for both checkouts (house rule 14).

5. WHAT MOVES TO FX3. Close the report with a table of every scenario of spec section 12 that needs the real approval engine or HTTP and was therefore not run here (S1 to S6, S12 to S14, C1 to C5, HTTP V1, the status codes over HTTP) and say what each needs.

Report FX1d-report.md: the summary line of the clean full run of item 0, one table with every test and its real output (item 0 b to d, ROUTE_UNRESOLVED, the HTTP status table, the process seed re-run), the answer to item 3a, the whole-folder totals, the type check numbers, the table of item 5, "Differences", open questions. Commit (one commit per checkout you changed). STOP.
````

---

## FX1e. Back end rework, part 5: closing checks 🛑

````
[HOUSE RULES]

TASK FX1e: CLOSE THE BACK END REWORK. This is the last back end prompt. FX1d did the route error details, the status codes, the process seed re-run and the draft test gaps (27 of 27 draft end-to-end tests in one clean run), but its report is a draft: it still says PENDING for work that finished, the whole-folder run was never done, and several items of FX1d item 0 and 4 are missing. This prompt finishes them. It changes no behaviour.
Precondition: read the FX1c and FX1d reports. Run house rule 13 (npm run check:readiness). Set DB_DATABASE=DIEZ-BUILD-DB explicitly on every database command and start your report with the two database lines of FX1b2. HOW TO WORK: do all the items, in order; a problem inside an item is solved inside that item; stop the whole prompt only if E2E_PERSONA_PASSWORD is not set, the connected database is not DIEZ-BUILD-DB, or the schema would need a change. If you run out of room, finish the current item cleanly, commit, and list what is not done and why. Nothing is written as PENDING or TBD in a report: it is a result, NOT RUN with a reason, or it is not in the report.

1. COMMIT STATE. In both checkouts run git status and git log --oneline -15. In oms-backend also list, for each commit from 3b35a1f to HEAD: hash, subject, and the files it changed under src/modules/requisition/request-flow (list only). Say which commit holds the FX1c work and which holds the FX1d work (the FX1d report says some of it is in "prior branch commits" d184d89 and 32d90cd). Commit anything uncommitted, one commit per checkout.

2. NAMES (house rule 3). The FX1d spec file is called request-flow-fx1d.spec.ts. Rename it by its subject (for example route-unresolved.spec.ts, and put the handler status test in its own file if it fits better). Then search every test file under oms-backend/src/modules/requisition and oms-backend/test for FX or FR followed by a digit, "v2" and phase words in file names and in describe, it and test titles (known: "(FX1c)" and "(FR5: ...)" in advice and submit describe titles), and rename them to plain subject names. List every rename. Run the repository lint and print its result.

3. E5 PROVIDER PROOF. FX1d looked for a capture folder variable called ADVICE_STUB_CAPTURE_DIR and concluded none exists. It does exist under another name: the advisor stub of the advice module works only when NODE_ENV=test and ADVICE_PROVIDER=stub, and writes each captured model request into the folder named by E2E_CAPTURE_DIR (the A20 test already reads it). Start the non-watch test backend with those three variables (house rule 16), then: POST extract on a draft leaves the capture folder with no new file and the draft unchanged; a POST advice on the same draft then adds exactly one file (this proves the capture works). Add this to the draft end-to-end file as the E5 check and delete the fallback that only logs. Remove the capture files the test made.

4. WHOLE FOLDER RUN (FX1d item 3c, never done). Scope, so there is no doubt: (i) every Jest suite under oms-backend/src/modules/requisition with the request-flow Jest config; (ii) the draft end-to-end file test/e2e/request-draft.e2e-spec.ts with the e2e config against a non-watch backend (house rule 16); (iii) any other spec under test/e2e or src that touches requisition tables: list them. Run each suite as its own command (the advice file in full, all 20 tests, because FX1c ran only A1, A15 and A20) and print every summary line. Failures in (i) and (ii) are fixed if the cause is in code or tests we own. A failure in a suite of the earlier end-to-end pack that tests the older create flow is not fixed: list it with the one-line reason and the suite name.

5. TYPE CHECK, ONE METHOD. FX1b3 reported 179 for the back end with tsc --noEmit --incremental false; FX1c and FX1d report 137 with tsc --noEmit. Run both once now, both counting lines that contain "error TS", say why they differ, then name the one method that matches the saved baseline file (docs/reports/tsc-baseline-backend.txt) and use only it. Zero errors in src/modules/requisition/request-flow and in the test files you touched. Front end: report the count and the two errors in components/request-flow/StepNeed.tsx; do not fix them (FX2 replaces that component).

6. REPORT. Write docs/reports/FX1e-report.md as the single source of truth for the back end: the two database lines, the commit table of item 1, the renames, the E5 proof, one table of every suite with its summary line and the command, the failures list of item 4, the type check, "Differences", open questions. Add one line at the top of docs/reports/FX1d-report.md pointing to FX1e-report.md. Commit (one commit per checkout). STOP.
````

---

## FX2. Front-end rework

````
[HOUSE RULES]

TASK FX2: WIZARD AND ADVICE SCREENS ON THE NEW CATALOG. Spec revision 1: section 4 (S1 to S5b), 5.2, 5.9, 9.3, rules W1 to W14, U1.
Precondition: FX1 to FX1e done and committed. The back end must be running against the real database; no mock data anywhere (house rule 6).
Work in the front end only (the folders FX0 step 8 found; URLs are /app/requests/...). Keep the start page, route explorer and advice screens that are still right; change what is listed.

1. TYPES AND API CLIENT (lib/request-flow/): rewrite types.ts and api.ts from the real responses of FX1 (catalog, designations, draft, extract, validate, advice, submit, request). Remove FactorOption, factorCode, optionCode, optionName and everything that belongs to the generic design. No `any` and no non-null assertions to silence the compiler; fix the optional fields properly (for example matchedKeywords). The catalog hook caches the catalog for the page lifetime.

2. STEP 1, THE NEED. 
 - Role or task: an accessible searchable list (combobox pattern: role, aria-expanded, aria-activedescendant, arrow keys, Enter to pick, Escape to close). It calls the designations endpoint after about 300 ms of typing, shows name and summary, handles loading, empty ("No role matches. Ask HR to add it.") and error states. No free text: only a picked designation counts. The picked role shows as a chip with a Change action.
 - The need (optional, 500 characters, counter, the hint not to type personal data), how many people (1 / 2 to 5 / 6 or more, with an exact-number box for the last two; a typed number moves the card), what did you have in mind (the seven routes and Not sure).
 - REMOVE the example chips and any "Start from example" behaviour, their copy, styles and tests (W3).
 - Live box "{advisorName} picked up from your description": calls /extract about 600 ms after typing stops, when a role is picked. Suggestions are held in the browser only. A suggested card is pre-selected with the tag "Suggested from your description". It is saved only when the manager clicks a card (even the same one) or presses Continue on that step. A suggestion never replaces an answer already given, and one that was never confirmed is never saved. A suggested count works the same way.

3. STEPS 2 TO 7 from the catalog (cards as a radio group: arrow keys move, Space or Enter selects, visible focus, 44 px targets, nothing hover-only):
 - Step 2 Brain, three questions on one screen: Type of work (workTypes), Level (levels: the name is the short code such as Senior Staff, the hint is a long description; wrap long hints, never cut them off), Area (areas, optional, with a "No specific area" card).
 - Step 3 Location: one card per deployment model, name with its hint.
 - Step 4 Speed. Step 5 Working hours. Step 6 Situation AND How long is it needed (both required). Step 7 Cost.
 - Continue is off until the step is valid, with a plain message saying what is missing. Back keeps answers.
 - A saved answer that is no longer in the catalog shows "No longer available", blocks Get advice, and appears in the Review list (W8).

4. STEP 8, REVIEW: the brief text from the server (do not duplicate the template), six summary cards (Brain, Location, Speed, Working hours, Situation, Cost) each with Edit that returns to its step and then back to Review; the list of missing items from /validate with links; the button Get {advisorName} advice (off until valid).

5. AUTOSAVE: about 800 ms after a change, PUT /draft with the version and wizardStep, in the payload shape of spec 9.3. Indicator "Saving...", "Saved HH:MM", "Couldn't save. Retrying". On 409 DRAFT_VERSION_CONFLICT reload the latest and say so plainly. A refresh resumes at the same step with the same answers (W6). Discard draft calls DELETE after an in-page confirmation (no browser dialogs).

6. ADVICE SCREENS (FR8 work): change only what the new payloads need. All numbers and texts come from the response. Submit success goes to /app/requests/{id}. Errors of spec 9.4 in plain words; ROUTE_UNRESOLVED shows the message and, from error.details, the step name and the unit name when there is one. On 409 ADVICE_STALE return to Review.

7. TYPE CHECK. Zero errors under components/request-flow, lib/request-flow and the request pages. The project-wide count may not go above the FX0 baseline. Report both counts.

8. QUALITY: no console errors or warnings; keyboard path through all 8 steps; 390 px and 1440 px screenshots of every step saved under docs/reports/FX2-screens/ (ZZ_E2E data only).

TESTS (Playwright, real back end and database, ZZ_E2E fixtures from FX1; the advisor is not involved yet): W1, W2, W3 (no example chips), W4, W5, W6, W7, W8 (deactivate the ZZ_E2E_ON speed row inside the test and restore it), W9, W10, W11, W12, W13 (typing filters the list; only an existing designation can be picked), W14 (UI side), U1 (route facts equal the database rows; rename a route in the test database inside the test and see the new name after reload, then restore it).

Report as FX2-report.md with the type check numbers and the real test output. Commit.
````

---

## FX3. Advisor test harness and the tests that did not run 🛑

````
[HOUSE RULES]

TASK FX3: GIVE THE UI TESTS A STUB ADVISOR AND RUN EVERYTHING THAT WAS NOT RUN. Spec section 12.3 and 12.4, FR5 and FR8.
Precondition: FX2 done (which needs FX1 to FX1e). FX0 told you where Playwright lives. Run house rule 13 (npm run check:readiness) first.

0. ROUTING DATA AND HELPERS. S1 to S6, S12 to S14 and C1 to C5 need a real approver for every step, and the database has none (FX0, spec 14 items 21 and 22). This is the development database, so provide them here and now; DIEZ's own answers are needed only for production. Two sets of scripts in oms-backend/db/, each idempotent with its cleanup or restore script, guarded and reported as house rule 8 says (rows changed, with before and after values for any existing row):
 a. TEST WORLD (db/fixtures/request-flow-routing-fixtures.sql and request-flow-routing-fixtures-cleanup.sql; npm scripts fixtures:routing-load and fixtures:routing-clean), on the earlier pack's ZZ_E2E world (E1 seed, personas, loginAs; FX1b3 item 2), ZZ_E2E rows only, children first on cleanup: a requester unit whose active primary head is the line manager, under a parent unit with its own head (for C4, where the requester heads the unit and the line manager is the head of the parent); a unit with no head (NO_HEAD); in the open fiscal year, for the requester unit, an active OPEX category with a line and ONE owner and a CAPEX line with ONE owner (the columns FX0 found); one unit with TWO owners (MANY_OWNERS) and one with NONE (NO_OWNER). People: R1 and R2 already exist (roles REQUESTOR, units ZZ_E2E_SEC_DIGI and ZZ_E2E_DEPT_IT, FX1b3). Add the others (line manager, budget owners, HR, procurement and technology heads) with the same seed option (--only), keeping its rules: compare before writing, no settings writes, the test-only identity values the live constraints need (email username, identity exception reason), the password from E2E_PERSONA_PASSWORD.
 b. DEV PROVISIONING (db/dev-seed/request-flow-dev-seed.sql and request-flow-dev-seed-restore.sql; npm scripts dev-seed:load and dev-seed:restore), so that a request made by hand in the development app also routes end to end: active primary heads on the real people (DAFZA_HR), technology (DAFZA_IT_SEC) and procurement (DAFZA_PROC) units; an active OPEX category with a budget line and an owner, and an owner on the active CAPEX line, for each unit that will request; the owner of each contract route (and a Flexible Workforce unit if the routes need one). The people are the ZZ_E2E personas (so the test helper can sign in as them) or existing active users that the dev seed names in its header; never the development administrator login as the approver of its own requests. Report every person used. DIEZ replaces them later by editing data in the app; the restore script puts the previous values back.
 First report, with the engine's read-only preview on a fixture draft, which units the ORG_FUNCTION_HEAD step finds for HR, CON and IT, and how it chooses when more than one unit carries the same function code (the earlier pack's ZZ_E2E HR unit and the real DAFZA_HR unit). If a step fails because of data, fix the data (set the head, deactivate the duplicate); change the engine's code only if it is wrong, and say so in the report.
 Helpers (test code, not shipped): submitAs(persona, request, choice), approveAs(persona, task) through the real inbox endpoints, and removeTestRequests() that withdraws what a test submitted (the real withdraw path) and discards its drafts (rule 8 e). Leftover rows are listed in the report with their ZZ_E2E marker. Load each script twice (the second run changes 0 rows), then show the approvers the engine previews for a request made by hand in the dev app and for a fixture request, on routes X, F and AI.

PROBLEM. The advisor stub from FR5 lives inside the back end process and works only when NODE_ENV is test. Playwright runs against a different back end, so it cannot reach the stub. Solve it like this, without weakening the rule that the stub never runs outside tests:

1. TEST BACK END. FX0 found: Playwright is configured in the front end repository (oms-prod-dev/playwright.config.ts: Chromium, one worker, base URL http://localhost:3000, a webServer block that runs npm run dev and reuses a running server). It does not start the back end, which is a separate checkout (oms-backend, started with npm run start:dev on port 4000; the Next proxy reads BACKEND_BASE_URL). Change the config so the UI tests start their own pair of servers and never touch the developer's: (a) the back end from the oms-backend checkout (path from E2E_BACKEND_DIR, default ../oms-backend) on E2E_API_PORT (default 4100) with NODE_ENV=test and ADVICE_PROVIDER=stub and the same database settings from the environment; (b) the front end with npm run dev on E2E_WEB_PORT (default 3100) with BACKEND_BASE_URL pointing at (a), and the tests' base URL set to it. reuseExistingServer is false for both. Add an npm script start:test-api in the back end and scripts test:unit and test:ui in the front end (there are none today). Do not print any environment values.

2. FAIL CLOSED. The stub provider can start only when NODE_ENV is exactly "test" AND ADVICE_PROVIDER is "stub". In any other case ADVICE_PROVIDER=stub is ignored, advice behaves as disabled, and one warning is logged (no secrets). Add a unit test that proves it for NODE_ENV production and development.

3. DETERMINISTIC STUB. The stub reads the manager text it is given and applies directives written inside the need text, for example "[[stub:top=F]]". With no directive it returns the video scenario: X 94, I 39, F 22, L 20, E 6, S 6, AI 6, recommended X, three reasons, a one-line reason per route. Directives (several may be combined; unknown directives are ignored):
   [[stub:video]] (default); [[stub:top=<ROUTE>]] (that route 94, the others as in the video order below it); [[stub:timeout]] (raises the same error the real client raises on timeout); [[stub:rate429-once]] (HTTP 429 on the first call for that request, success after); [[stub:invalid]] (an answer that is not an object); [[stub:unknown-route]] (adds a route code that does not exist); [[stub:omit2]] (omits E and S); [[stub:out-of-range]] (scores -5, 140 and "high"); [[stub:pick-mismatch]] (the model's pick is F, the highest score is X); [[stub:tie]] (two routes tie); [[stub:reasons]] (six reasons, one with a currency amount, one with markup); [[stub:delay=<ms>]] (waits that long, for the analysing screen and for parallel calls).
   The stub stores each payload it receives as a JSON file under E2E_CAPTURE_DIR (default .test-output/advice-captures/, ignored by git) so UI and API tests can assert on what would have been sent (A13, A20). The capture holds test data only.

4. SETTINGS FROM TESTS. Tests change advice_enabled and the rate limits through the existing settings API, logged in as the E2E admin (E2E_ADMIN_USER, E2E_ADMIN_PASSWORD from the environment), and restore them in finally blocks. A global setup raises advice_rate_per_minute to 60 and advice_daily_limit_per_user to 500 and a global teardown restores the previous values; the A16 test lowers them inside the test and restores them.

5. RUN. Run, with real output:
   a. Everything that FR2 to FR8 reported as NOT RUN or MOCKED (list them from the FX0 carry-over table), now against the real database.
   b. A1 to A20 of spec 12.3 at API level against the real database (stub in process, as FR5), each as its own test, including A13 and A20 on the captured payload and A19 with two parallel calls.
   c. UI: A2, A3, A4, A15, A16, A17, U2 (at least 2.5 s; ends when the call ends; failure shows the unavailable panel; reduced motion), U3 (ring, ranking, comparison and metrics equal the database rows), U4 (approvers line equals the engine preview; buttons off with a reason when it cannot be resolved; use a fixture unit with no budget owner), S1 to S6 and S12 to S14 through HTTP with the real engine and the item 0 fixtures (S5: same key twice, missing key, new key later; S6: the unit with no budget owner and the unit with two; S12: the test flag that makes the engine throw), C1 to C5 (process by route, requester heads the unit, requester is also the budget owner), V1 over HTTP (a second persona gets 404 for a draft and for a submitted request that is not theirs), and the status codes over HTTP (advice 200, submit 201, revision, resubmit and withdraw 200).
   d. The optional smoke test against the real provider only if ADVICE_API_KEY is in the environment; otherwise NOT RUN with the reason. Print only status and the recommended route code.

6. SCREENSHOTS at 390 px and 1440 px under docs/reports/FX3-screens/: analysing, advice (asked route differs), advice (asked route equal), advice (no route in mind), advice unavailable, rate limited.

Report FX3-report.md: the test back end setup (ports, env variable NAMES, no values), the stub directive table, a table of EVERY previously NOT RUN item with PASS, FAIL or NOT RUN and the real output, the type check numbers, and "Differences". Commit. STOP.
````

---

## FR9. Request page: routing, live, sent back 🛑

````
[HOUSE RULES]

TASK FR9: Spec section 4 (S6) and 5.7, 5.8. Tests U5, U6, U7, C7 to C9, C12, C13 from the screen side.
Precondition: FX3 passed. Page: the request page folder found by FX0, serving /app/requests/{id}. Data: GET /requisition/requests/:id and the engine's GET /approval/subjects/REQUISITION_LINE/{lineId}.

1. ROUTING PANEL: eyebrow "Built-in governance", title "Routing your request for approval". One row per stage from the engine route; steps of the same stage share a row (for example "People team and Procurement"). Each row: step name, a caption, who it is waiting on, status (Reviewing, Waiting, Approved, Not needed). Captions come from ONE small table in the front end keyed by step key (LINE_MANAGER "Confirms the need"; BUDGET_OWNER "OPEX budget check", and "CAPEX headcount check" when the chosen route is F; PEOPLE_TEAM and PROCUREMENT "Vendor and policy check"; TECHNOLOGY "Technology and vendor check"); a step with no entry shows no caption. Refresh every 10 s while the page is visible, stop when the instance has ended. Status is also written as text, not colour only.
2. LIVE: when the request is approved, the banner "{request no} Your request is live. {owner name} from {team} now owns it." with Track it, using handler_user_id and the route's owner team; if there is no owner, "Your request is live. The {team} team now owns it."
3. TRACKING PLACEHOLDER: the 6-step stepper Approved, Brief to vendors, Shortlist, Interviews, Contract, Hired. Only Approved is real: it lists each approver with the date and "{advisorName} advice logged: {route} at {fit}% fit" (and "Advice overruled" when so). The other five are greyed with "Next release" and are not links.
4. RIGHT RAIL: "Your {advisorName} contact" (the owner after approval; before approval the route's owner team) and the Activity timeline (engine events, advice run, route choice) in time order.
5. SENT BACK: banner with the approver's name and comment and the button Edit request, which calls POST /revision and opens the wizard at Review on the same request; after editing, the Review step offers Get advice again and the advice screen offers Resubmit (the same screens as submit, calling /resubmit). Show the round number.
6. WITHDRAW: secondary action while in approval or sent back, with an in-page confirmation and a reason box (3 to 500). Hidden when canWithdraw is false.
7. END STATES: Rejected (rejecting step and comment), Withdrawn, Closed with no action. A draft opens the wizard instead.
8. APPROVER VIEW is FR10. Do not build it here.
9. Type check: zero errors in the files you create or change; project total not above the baseline.

TESTS (Playwright, test back end of FX3, real engine, fixture users with the ZZ_E2E prefix, advisor stub): U5, U6, U7; C7 (parallel stage), C8 (the live banner and owner after approval), C9 (reject), C12 (route changed on resubmit: history shows both instances), C13 (withdraw before and after the last approval) through the UI.

Report as FR9-report.md with 390 and 1440 screenshots of: in approval (step 1 reviewing), parallel stage, live, sent back, rejected, withdrawn. Commit. STOP.
````

---

## FR10. List, hub and approver context

````
[HOUSE RULES]

TASK FR10: Spec section 4 (S7, S8) and 10. Tests U8, C15, and the notification rows.

1. MY REQUESTS: extend the existing list (no second list): Route chip, status chip with the labels of spec section 3, fit or "Overruled" mark, the existing next-action button, filter by route. The nav item My requests shows a badge with the number of open requests (DRAFT, SUBMITTED, SENT_BACK) equal to the database count (U8). Old requests (created before this flow, with no routeCode) still render with an empty route chip and no error.
2. APPROVALS HUB AND INBOX: show the route chip and an "Advice overruled" chip from the engine summary chips; no extra queries per row.
3. DECISION PANEL for approvers (engine's decision UI, extended through the adapter's detail hook or the existing extension point found in FR0): the brief text, the route and its facts, the advice (recommended route and fit, chosen route and fit, the manager's note), the indicative cost or "Cost not estimated". For BUDGET_OWNER add the available budget of the matching type for the unit (budget.tbl_Budget_Balance.available_amount of the same lines the resolver used), read only; for PEOPLE_TEAM, PROCUREMENT and TECHNOLOGY add the route's start text and commitment. Reject and Send back need a comment (engine rule). Raw model input and output are never shown (V3).
4. NOTIFICATIONS: confirm in the test that each event of spec section 10 creates exactly one in-app notification per user (unique on source_event_id and user_id), with the texts of that table.
5. Type check: zero errors in the files you create or change; project total not above the baseline.

TESTS: U8; C15 (the approver's panel for each of the three processes); V2 (the owner after approval and an unassigned request visible to REQUISITION_VIEW_ALL); V3; notification texts and counts; list rendering of an old request.

Report as FR10-report.md. Commit.
````

---

## FR11. Test suites and integrity checker

````
[HOUSE RULES]

TASK FR11: COMPLETE AND ORGANISE THE TESTS. Spec section 12 is the checklist.

1. COVERAGE MATRIX: create docs/reports/FR11-coverage.md: every row ID of spec section 12 (W1 to W14, E1 to E7, A1 to A20, S1 to S16, C1 to C15, V1 to V3, U1 to U9) with the test file and test name that proves it, or NOT COVERED with the reason. Fill every gap that can be automated. The inherited draft, inbox, delegation, notification and integrity scenarios of REQUISITION-E2E-DRAFT-TO-HR.md must still pass: run that suite and show the result.
2. COMMANDS: npm scripts (or the repository's equivalent) so a developer can run: unit tests, API integration tests, UI tests (which start the test back end of FX3 themselves), and all of them; each exits non-zero on failure. Document the commands in docs/REQUISITION-FLOW-TESTING.md (no secrets in it), including the stub directive table of FX3.
3. FIXTURES: the scripts already exist: the grade combinations and request master rows (FX1b item 2), and the test world and dev provisioning (FX3 item 0 a and b, which includes the route owners). Do not build a second set. Add only what this prompt's tests still lack, in the same way (idempotent, with a cleanup or restore script, ZZ_E2E rows for test data), and show that the second run changes 0 rows.
4. INTEGRITY CHECKER: a read-only SQL script docs/sql/requisition-flow-integrity-check.sql (and a test that runs it) that returns zero rows when everything is consistent and otherwise lists the problem. If the earlier pack already has an integrity checker (FR0 item 20), ADD these checks to it and keep its own (header status equals the rollup of the line, no rows in the legacy approvals table, events never updated) instead of making a second checker. The new checks:
   - a header COMPLETED with approved_at set but a line not HANDED_OVER, or an instance not APPROVED;
   - a SUBMITTED header without a line, a Route_Choices row, an instance, or a chosen_route_code;
   - a request that has left DRAFT whose line lacks the designation, level, location, or any of the six request-master codes;
   - a line code or key that points to a row of its master that does not exist (should be impossible by the foreign keys; the check proves it);
   - advice_decision OVERRIDDEN with no recommended_route_code, or chosen equal to recommended;
   - positions count not equal to resources for an approved non-AI request, or any positions for route AI;
   - a Route_Advice OK row without exactly one score row for every route that was active at the time, or a score without a rank;
   - a Route_Choices row count different from the number of submits and resubmits for that request;
   - two active instances for one line;
   - a header with a wrong job_title (not equal to the designation name at submit), reported as a warning;
   - a DRAFT past wizard_step 8 with a missing required answer, reported as a warning (a submitted request keeps answers whose master row was deactivated later: that is history, not a problem).
5. SECRET SCAN: a script that searches the repository (code, docs, reports, test output, logs and .test-output folders) for password-like and key-like strings and for the values of the environment variables named in the house rules (without printing the values; print only file and line). It must find nothing.
6. LINT AND TYPES: run the repository lint and the name rule; run the type check and compare with the baseline (house rule 14). Show the output.

Report as FR11-report.md with the real output of every command. Commit.
````

---

## FR12. Sign-off on a clean database 🛑

````
[HOUSE RULES]

TASK FR12: SIGN-OFF. Prove the whole flow on a clean state.

1. CLEAN STATE: run the cleanup script of FR11; confirm no ZZ_E2E rows remain; confirm the new tables hold only their seeds (7 routes; request masters 4, 4, 4, 6, 4, 3) plus whatever the user changed (list it). Confirm the four old tables do not exist.
2. THE VIDEO SCENARIO, end to end through the real UI with the advisor stub returning the video's figures (X 94, I 39, F 22, L 20, E 6, S 6, AI 6): a manager starts a request, picks the role "Business Developer" from the list (the live list has none, so use the fixture "ZZ_E2E Business Developer" and say so), writes the demo need text, picks 1 person and Full Time in mind, accepts the suggestions (Surge or peak, Within days, 1 to 3 months), answers the rest, reviews, gets advice ("You asked for Full Time. You actually need Seasonal."), goes with Seasonal; the request goes to the line manager, the budget owner, then people team and procurement; each approves through the real inbox; the request is live with an owner; positions exist. The cost line shows the estimate from the grade combination (or "Cost not estimated" with the reason). Take 390 and 1440 screenshots at: step 1, step 8, analysing, advice, routing (step 1 reviewing), routing (parallel stage), live. Then repeat with Keep Full Time anyway and show the headcount chain and the Advice overruled chip.
3. FAILURE PATHS through the UI: advice disabled; rate limit; a budget owner missing; reject; send back and resubmit with a changed route; withdraw.
4. RUN EVERYTHING: unit, API, UI, the inherited E2E suite, the integrity checker, the secret scan, lint, the type check against the baseline. Paste the commands and the real summary lines. Anything not run is NOT RUN with the reason.
5. DATABASE REPORT: row counts of every new table and of the approval tables before and after; the result of the integrity check (must be empty).
6. FINAL TABLE: every ID of spec section 12 with PASS, FAIL or NOT RUN. No PASS without evidence; no MOCKED test counts for database behaviour.
7. DIFFERENCES AND OPEN ITEMS: every difference from the spec found during the build, and the status of each open item of spec section 14 (decided, assumed, still open).

Write docs/reports/FR12-signoff.md. Commit. STOP. Do not delete the test data of the sign-off run; the user wants to look at it. Say exactly how to remove it (the cleanup script).
````