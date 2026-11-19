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
| FX1e | Backend part 5: closing checks | Done 12 Nov. Request-flow suites 12 of 12, 119 tests pass (all 20 advice tests); draft end-to-end 27 of 27; names clean; one type method (137, zero in the module). E5 provider proof NOT RUN: the capture folder I described does not exist (capture is in memory). **The back end is closed** | |
| FX2 | Front-end rework | Done 12 Nov. Wizard suite 15 of 15 in one full run (W1 to W14, U1) against the real back end; zero type errors in the flow (front end 461 to 459); 16 screenshots. The advice screens were type-checked but not exercised (FX3). Decided: the "Suggested" tag is session-only; the suggested count stays a pre-filled band; the app shell's duplicate-key warning and missing photo are separate housekeeping | |
| FX3 | Advisor test harness and the tests not yet run | Partly done 13 Nov. Done: test advisor (fail-closed, capture folder), own test servers (4100 and 3100), people and routing data (test world and dev seed, second run 0 rows), all 20 advice API tests, advice UI tests, E5 proof, a real defect fixed (advice read used wrong column names). Not done: any submit through the engine (S1 to S14, C1 to C5), V1 and status codes over HTTP, U3, U4 | |
| FX3b | Submit and approval through the real engine, the remaining checks, the autosave race | Done. 13 of 13 through the real engine (X, F, AI chains, S5, S6, S12, S13, C4, C5, send back and resubmit, reject, withdraw, V1, status codes); U3, U4 and the autosave race pass. The provider account has no credits, so the real model has never answered | |
| FR9 | Request page: routing, live, sent back | Run by you; I never received its report. BG0 point 9 checks it. BG4 redesigns the page | 🛑 |
| FR10 | List, hub and approver context | After BG5. The approver panel also shows the funding type, the lines with amounts and the grades (spec 15.6) | |
| FR11 | Test suites and integrity checker | After FR10. Runs the older UI files BG3 and BG4 did not run; adds the budget integrity checks | |
| FR12 | Sign-off on a clean database: the video scenario on four steps with budget, then the failure paths | After FR11 | 🛑 |

## Revision 3 (19 Nov): one approval chain for every route

**Current path.** Order: you run `requisition-flow-06-approval-chain.sql`, then AP1 (back end), then AP2 (front end), then FR10, FR11, FR12. Each prompt: house rules, then FAST TESTS, then the prompt. Spec: section 16.

**Before AP1, what you do:**
1. Finish MC1 first if it is still open (it reloads the unit heads and routing data AP1 relies on).
2. Take a dated copy of the database.
3. Run `requisition-flow-06-approval-chain.sql` in one go. It adds 4 columns and prints "Done". I have not run it on SQL Server; send me any error as it is.
4. Copy the new spec and prompts into `oms-prod-dev/docs/`.

| Prompt | Checkout | What | Status |
| :--- | :--- | :--- | :--- |
| **AP1** (next) | oms-backend | The new chain, shortfall, Finance assigns the shortfall | 🛑 |
| AP2 | oms-prod-dev | Budget step shortfall, Finance panel, approvers on the advice screen and request page | |

### AP1. Back end: one chain, shortfall, Finance allocation 🛑

````
[HOUSE RULES]
[FAST TESTS]

TASK AP1: THE APPROVAL CHAIN OF SPEC SECTION 16. Back end only. Run npm run check:readiness first; add the 4 columns of file 06 to the readiness query.

0. FACTS (report, then continue). (a) The resolver config of the SECTION_HEAD and DEPT_HEAD steps of the earlier REQ_LINE_STANDARD process (unit type codes used), and what ORG_HEAD returns when the requester's unit has no section above it. (b) For test person R1, the units and heads the chain will find: section, department, HR, FIN; if one is missing, add it to the routing fixtures or dev seed (house rule 8) and say so. (c) Whether the engine lets an adapter refuse a step completion inside the decision transaction (an exception from the hook rolls the decision back); if it does not, STOP and tell me, because 16.3's guard depends on it. (d) Where the engine's decide function can be called from the module within the module's own transaction.

1. THE PROCESS. One new process (for example REQ_FLOW_APPROVAL) with the four steps of spec 16.1: SECTION_HEAD and DEPARTMENT_HEAD with the ORG_HEAD config of item 0a, HR and FINANCE with ORG_FUNCTION_HEAD (functions HR and FIN) in stage 3, FINANCE with condition budgetShortfallMinor > 0; mode SINGLE each; the process settings of the three route processes (skipSelf, skipDuplicates, resubmit, withdraw, comment rules, auto-close). One binding for every route code. Retire the three route bindings so they never match a new request (the engine's way: a new version or deactivating the binding; never delete rows). Published by the engine's own idempotent seed script, run twice. Running instances keep their version.

2. ADAPTER: line status from 16.1 (WITH_APPROVER, WITH_HR while HR is open, else WITH_FINANCE). Remove the budget-owner context (budgetOwnerUserIds) and its resolution from submit and the preview; put budgetShortfallMinor and fundingType in the context.

3. SHORTFALL (16.2). validate and the request detail: the lines' total may be below the requested amount; above it is LINES_TOTAL_MISMATCH; a shortfall above 0 needs the reason (REASON_MISSING); covered is true only at shortfall 0; the detail returns shortfallMinor. Submit and resubmit store budget_shortfall_amount. Requester allocations are saved with allocation_source REQUESTER.

4. FINANCE ALLOCATION (16.3). GET /requisition/requests/:id/finance-options for the holder (or delegate) of the open FINANCE task: the shortfall, the reason, the requester's lines, and the offered lines (active, not deleted, open fiscal year, any unit of the organisation, not already on the request) with available amounts. POST /requisition/requests/:id/finance-approval exactly as spec 16.3, in one transaction with the engine decision; 200; Idempotency-Key required; 404 for anyone else; 409 when the task is no longer open; 422 when the lines do not add up to the shortfall or one is above its available amount (details name the line). The adapter guard: when a FINANCE step is completed as approved and the Finance allocations do not cover the shortfall, throw so the decision rolls back with 422 FINANCE_ALLOCATION_REQUIRED.

5. RELEASE, LOCK, RESUBMIT: release and lock cover both sources; resubmit releases and deletes FINANCE allocations before working out the shortfall again.

6. PREVIEW: GET .../approval-preview returns the new chain, with FINANCE present and the shortfall when short.

7. TESTS (FAST TESTS): AP-2, AP-5, AP-6, AP-10 at service level in rolled-back transactions or from the preview; ONE HTTP chain against the test back end covering AP-3, AP-4 and the lock (R1, lines short by 37,000.00; section head, department head approve; HR approves; Finance approves through finance-approval with two lines; request approved; every allocation locked), restoring the balances in a finally block; AP-1 and AP-7 from the preview; AP-8 by calling the reject hook. Delete or rewrite the tests of the withdrawn rules (B-11, owner parts of B-12, C1 to C3, C5, C6) and say which.

Report AP1-report.md (one page). Commit. STOP.
````

### AP2. Front end: shortfall, Finance panel, the new approvers

````
[HOUSE RULES]
[FAST TESTS]

TASK AP2: SCREENS OF SPEC 16.4. Front end only. Precondition: AP1 committed.

1. BUDGET STEP: the lines footer shows "Covered AED x" and, when short, "Not covered AED y"; a shortfall shows the reason box and the sentence "AED y is not covered by your budget lines. Finance will be asked to allocate it."; Continue is not blocked by a total below the requested amount (it is by a total above it). Unbudgeted keeps its reason box.
2. ADVICE SCREEN "Who will approve" and REQUEST PAGE stages: Section Head, Department Head, then HR, and Finance beside HR when short (with the amount). Remove every budget-owner and Procurement or Technology label, caption and code path; one step table keyed by step key holds the captions (SECTION_HEAD "Confirms the need", DEPARTMENT_HEAD "Department approval", HR "People and policy check", FINANCE "Allocates the missing budget").
3. REQUEST PAGE budget card: requester allocations and Finance allocations in two groups ("Allocated by Finance", with who and when); the shortfall line while Finance is pending.
4. FINANCE PANEL in the approvals decision view, only for the FINANCE task of this flow: the shortfall, the reason, the requester's lines read-only, and a picker of offered lines (search by code or name; type, owner, available; an amount box per picked line); "Assigned x of y"; Approve calls finance-approval and is enabled only when the amounts add up exactly to the shortfall and none is above its available; Reject and Send back as today (comment required). Money from the server in fils with the existing helper; no float arithmetic.
5. TESTS (FAST TESTS; data set up over the API): the Budget step with a shortfall (sentence and reason box shown; Continue enabled); the request page stages for a short request (Finance beside HR); the Finance panel: Approve stays off until the amounts add up, then approves (check the request API shows Finance allocations). Screenshots at 1440 px: Budget step short, Finance panel, request page with Finance pending.

Report AP2-report.md (one page). Commit.
````

---

## Revision 2 (16 Nov): four-step wizard, Budget step with reservation, floating suggestions, redesigned screens

**This is the current path.** Order: you run the SQL file, then BG0, BG1, BG2, BG3, BG4, BG5. BG3 can start once BG1 is done (it needs the budget options and save); BG4 needs BG2 and BG3. Each prompt starts with the house rules block. Spec: section 15 (revision 2).

**Before BG0, what you do:**
1. Take a dated copy of the database.
2. `requisition-flow-04-budget-step.sql`: done (the 16 Nov catalog shows its 7 columns).
3. Run `requisition-flow-05-cleanup.sql` in one go, after the code search its header describes. It drops the nine proof-of-concept tables in `dbo`, drops `employee_id` and `password_hash` from `auth.tbl_Users`, and re-checks the budget line to org unit foreign key. Its last result set says DONE, NOTHING TO DO or STOPPED for each part; send it to me. I have not run it on SQL Server.
4. Copy the new spec and prompts into `oms-prod-dev/docs/`.
5. Optional: export the five artboards of the canvas "Requisition Flow Screens" as images into `oms-prod-dev/docs/design/requisition-flow/` (Budget, Brain, Review, Advice, Request).
6. Add credit to the OpenAI account, or the advisor stays "unavailable" outside the tests.

**Decided 16 Nov:** the wizard has four steps (The need, Brain, Budget, Review); Budget stays before the advice; funds are reserved on submit and locked on final approval; the whole duration is reserved, with a setting to cap the months; Unbudgeted goes to Finance and reserves nothing.

| Prompt | Checkout | What | Status |
| :--- | :--- | :--- | :--- |
| BG0 | both, read-only | Audit | Done 16 Nov. Findings and my decisions are in "What BG0 found" below |
| BG1 | oms-backend | Budget options, save, validate, cost | Mostly done 16 Nov: options endpoint, save, validate, cost function, setting, four-step resume; 25 new tests and the 14 submit tests pass; readiness 60 of 60. Gaps are in BG2 item 0 |
| BG2 | oms-backend | BG1 gaps, then reserve, release and lock, line owners and Finance in the route | Run by you; I have not seen its report. BG5 item 0 checks it |
| BG3 | oms-prod-dev | Four-step wizard: Brain as one step, step 3 Budget, the floating suggestions panel | Run by you; I have not seen its report. BG5 item 0 checks it |
| **BG3b** (next, before FR10) | oms-prod-dev | The floating advisor: a blob in the corner that opens to the suggestions panel; it was not built by BG3 | |
| BG4 | oms-prod-dev | Review, Advice and Request page redesign | Done 17 Nov: the three screens rebuilt, R-1 to R-3 and the 390 px check pass (4 of 4). No commit hash, type check or command lines in the report; two details to fix (BG5 item 0) |
| BG5 | both | Revision 2 tests end to end | 🛑 |

### What BG0 found (16 Nov) and what I decided

| Finding | Decision |
| :--- | :--- |
| `budget.tbl_Budget_Balance` and `budget.tbl_Budget_Transactions` are empty and no code writes them. The budget line itself has `annual_budget` | **The year's budget of a line is `tbl_Budget_Lines.annual_budget`.** Balance rows hold only the movements (reserved, locked, consumed) per period. Available = annual budget minus those three, summed over the line's balance rows. Spec B6 |
| The report lists balance columns `allocated_amount`, `committed_amount`, `utilized_amount`. The catalog of 16 Nov has `budget_amount`, `reserved_amount`, `locked_amount`, `consumed_amount` and a computed `available_amount` | I trust the catalog. BG1 item 0 prints the real columns from `sys.columns` before any query is written |
| FY2026 has periods for January and March only (February is deleted). Nothing covers today | A reservation needs a period row. BG1 item 2 adds the missing months of the open fiscal year with a saved dev seed (and its restore); the readiness check gains "a period covers today". In production Finance creates periods; without one, submit answers `BUDGET_PERIOD_MISSING` |
| The engine's `ALL` mode works as needed: one task per person, the step completes when all approve, one reject rejects the step, the requester is skipped. Step conditions work: a false condition skips the step | Use them as written |
| The `CONTEXT_USER` resolver accepts one user id only | **Add a new resolver `CONTEXT_USERS`** (a new class beside the others, registered the way the engine registers resolvers; no existing engine file changes behaviour). It reads a list of user ids from the context. This is the engine's own extension point |
| No `FIN` unit in the fixture organisation; `DAFZA_FIN` has no head | BG2 item 4 seeds both (already in the prompt) |
| The fixture grade G2 is 11,000 to 15,000, not 12,000 to 15,000 | Test B-2 expects 93,000.00 to 117,000.00 |
| The old create flow writes `tbl_Requisition_Line_Grades` and the adapter reads it (line 251); the adapter sets `budget_status` to `UNALLOCATED` on every completion | BG1 checks the adapter's read still works with the new `resources` column. BG2 changes the completion only for requests of this flow (they have a route); older requests keep their behaviour |
| FR9 was never committed (`RequestDetailPage.tsx`, its test file and screenshots are untracked), and its Playwright file could not run because the Chromium binary is not installed | BG3 item 0: install the browser, run the FR9 file, commit FR9 as it is |
| 71 test requests are left in the database (60 completed, 7 drafts, 4 in approval); the UI tests do not clean up | BG1 item 2b removes them with the earlier pack's cleanup helper and adds an npm script; BG3 and BG4 tests must remove what they create |
| File 05: `dbo` is empty and the foreign key is trusted with no orphan lines, but `employee_id` and `password_hash` are still on `auth.tbl_Users`. No code reads them | Part 2 stopped because the columns hold values. Set `@drop_filled_user_columns = 1` and run the file again |
| `GET /budget-lines` is marked public: it answers without a login | Not part of this flow, and our own options endpoint is owner-only. Worth fixing separately |

### What BG1 found (16 Nov) and what it changes

| Finding | Change |
| :--- | :--- |
| Built and tested against the real database: budget options (grades G1 and G2 only, lines of the unit and its parents, available from `annual_budget`), save, validate, the cost function (93,000.00 to 117,000.00 for the fixture case), the months cap setting, the four-step resume rule, advice unaffected by budget choices | None |
| The report gives no commit hash, no type check, no whole-folder run and no "Differences" for what it skipped | BG2 item 0 |
| Item 0 printed the file 04 columns again, not the budget balance, transaction, line and period columns, nor the 12 real lines with their annual budget. The queries work, so the catalog's column names are right | BG2 item 0 prints the 12 lines |
| The fixture load reports 2 budget lines and 2 balance rows. I asked for eight lines (two owners, CAPEX, no owner, another unit, no annual budget, the B-17 line) and no balance rows except B-17. B-17 has no test | BG2 item 0 |
| The readiness check "open period holds today" passes, but the report does not say how the periods were added, by which script, or that a restore exists | BG2 item 0 |
| The request clean-up printed "Total 11, ZZ_E2E 0, Real 4" before and after, so it shows a second run. 11 requests remain, which matches the 11 real drafts BG0 counted | BG2 item 0 shows the count by requester (codes only) to confirm no real draft was removed |
| Changing the people, role, level, location or duration also clears the funding type and the typed reason. The prompt said to keep the funding type | BG2 item 0: keep funding type and reason; clear only grades and amounts |
| The older cost tests still carry the band wording ("9000000/13500000", "G2 wins", "cost columns NULL and costEstimated false") and pass. Either only the titles are stale or the band estimate still runs somewhere | BG2 item 0: one cost path only, tests renamed, the "not estimated" path removed (an incomplete Budget step refuses submit) |
| Validation codes `LINES_MISSING` and `LINE_AMOUNT_INVALID` are not in the list; the summary names only BUDGETED and UNBUDGETED | BG2 item 0 confirms all three funding types and the missing codes |

**Faster prompts (decided 17 Nov).** Each remaining prompt (BG2 to BG5, FR10, FR11) is pasted as: the house rules block, then the FAST TESTS block below, then the prompt. The prompts' test lists are already cut down; the full regression runs once, in BG5.

````
FAST TESTS (applies on top of the house rules; where it differs from rules 9, 11, 15 and 16, this block wins)
1. Write tests only for the IDs this prompt lists. One test per ID; where two IDs share the same setup, one test may cover both and says so in its title.
2. Run only the test files you created or changed in this prompt. Do not run whole folders or older suites; BG5 does that once.
3. Back end: prefer service-level integration tests inside a rolled-back transaction. At most one full HTTP approval chain per prompt.
4. UI (Playwright): set the data up through the API (create and fill the draft over HTTP), then open the screen under test directly. Never click through earlier steps to reach it. Chromium only, 1440 px, except where the prompt asks for one 390 px check.
5. A test that runs longer than 2 minutes: stop it, report it as SLOW with what it was waiting for, and move on.
6. When a test fails, fix it and re-run that test only (with -t or --grep), not the file.
7. Screenshots: at most 4 per prompt, only those the prompt names.
8. Type check: once at the end, both checkouts; zero errors in the files you changed.
9. Report: one page. What was built, a table of the tests with PASS, FAIL, SLOW or NOT RUN, the commands, Differences, open questions, commit hashes. No long output pastes; trim to the summary lines.
````

For these prompts, house rule 1 reads "revision 2: section 15 wins over sections 1 to 14", rule 13's readiness query gains the checks BG1 item 1 adds, and rule 8 gains: "the SQL files 04 and 05 are also mine and run by the user; schema dbo no longer holds anything".

### BG0. Revision 2 audit 🛑

````
[HOUSE RULES]

TASK BG0: READ-ONLY AUDIT FOR SPEC SECTION 15 (revision 2). Change no code and no data. Run npm run check:readiness first. Answer each point with file paths, line numbers and real query output (counts and codes; no personal data). "Not found" is an answer; a guess is not.

1. SQL FILES 04 AND 05: confirm the 7 columns and the index of requisition-flow-04-budget-step.sql exist (COL_LENGTH and sys.indexes); if one is missing, STOP. Then report the state file 05 should have left: no table in schema dbo; auth.tbl_Users without employee_id and password_hash; FK_tBL_org_unit enabled and trusted (sys.foreign_keys is_disabled, is_not_trusted); the count of budget lines whose unit does not exist. If file 05 has not been run, say so and continue. Search both checkouts for any code that reads the dropped dbo tables or those two columns and list the files.
2. LIVE ENDPOINTS AND QUERIES that already serve this data, in both the older create flow and elsewhere: grades for a designation + category + deployment (the old catalog), budget lines, budget balance, fiscal year and periods. For each: route, permission, repository function, the SQL, the response shape. Say which repository queries BG1 can call or copy from (other modules only through exported services, house rule 2).
3. BUDGET DATA in DIEZ-BUILD-DB (say whether balances are held per month or once per year, because the available amount is the year's total and the reservation is booked in today's period): per fiscal year the count of active budget lines, how many have an owner, how many have balance rows; for the open fiscal year the periods (code, dates, status) and whether a period holds today; for each ZZ_E2E and DAFZA line of the FX3 seeds: its balance rows and available amount. Does any line have no balance row at all? What does the code do today with budget.tbl_Budget_Transactions: list every writer, and the distinct values of bucket, txn_type and source_doc_type in the data and in the code. Is there an existing reserve or release function?
4. GRADE DATA: for the fixture role "ZZ_E2E Business Developer" with level "ZZ_E2E Professional" and location "ZZ_E2E On-site", and for one real designation: the rows the grade query returns (grade code, min, max). Which columns of requisition.tbl_Requisition_Line_Grades does the older flow write, and does anything still read that table?
5. ALLOCATIONS: who reads or writes requisition.tbl_Requisition_Budget_Allocations today? Row count. Any constraint on allocated_amount?
6. LINE budget_status: the CHECK values, and who writes it.
7. APPROVAL ENGINE, the question that decides the design of BG2. The step definition has mode (SINGLE, ANY, ALL, QUORUM), quorum_count and condition_json. Prove from the engine code and one read-only trace what they do: with mode ALL and a resolver that returns two users, are two tasks created and does the step complete only when both approve? What does a reject by one do? What does skipSelf do when the requester is one of them? Is condition_json on a STEP evaluated against the instance context (so a step can be required only when fundingType is UNBUDGETED), and what status does a step whose condition is false get? Does CONTEXT_USER accept a list? Can a step have a condition on the context (for example fundingType equals UNBUDGETED), and can a new process version be published by the seed script without breaking running instances? Is there an active head for the unit with function code FIN in the fixture organisation and in DAFZA?
8. RELEASE AND LOCK HOOKS: where the adapter handles approved (BG2 locks there), rejected, withdrawn and expired, and where resubmit starts (BG2 releases there). Who writes the line's budget_status today? Is each inside a transaction that the module controls?
9. FRONT END: the wizard shell and rail (how the eight steps are defined and how wizard_step is used to resume), the files of steps 2 to 7, the in-form suggestion code in step 1 and StepCards, the Review step, the advice screen and the request page (FR9), with line counts; and whether FR9 was committed and its tests pass (run its Playwright file once and print the summary line; the user never received its report).
10. TEST DATA LEFT BEHIND: FX3b reported 60 completed and 2 draft test requests. Count them now and say how the earlier pack's cleanup removes them (do not run it).

Report docs/reports/BG0-report.md: one section per point, then a table "what section 15 assumes | what is true | what must change". No commit except the report. STOP and send me the report.
````

### BG1. Budget back end 1: options, save, validate, cost 🛑

````
[HOUSE RULES]

TASK BG1: THE DRAFT SIDE OF THE BUDGET STEP AND THE FOUR-STEP WIZARD ON THE SERVER. Spec section 15.2a, 15.2, 15.3, 15.4 (rules B1 to B8), tests B-1 to B-5, B-14, B-16, B-17.
Precondition: BG0 report read, and my answers to it (in the prompts file under "What BG0 found") applied. Run npm run check:readiness.
HOW TO WORK: do all the items, in order; a problem inside an item is solved inside that item; stop only if E2E_PERSONA_PASSWORD is not set, the database is not DIEZ-BUILD-DB, or the schema would need a change (tell me; I write the file). Nothing is PENDING in the report.

0. FACTS FIRST. Print from sys.columns the real columns of budget.tbl_Budget_Balance, budget.tbl_Budget_Transactions, budget.tbl_Budget_Lines and masters.tbl_Budget_Period (name, type, nullable, computed). The BG0 report named balance columns that the catalog does not have; every query in this prompt uses the names you print here. Also print annual_budget, owner and unit code for the 12 active lines of the open fiscal year (codes and amounts only).
1. READINESS: add to docs/sql/request-flow-readiness.sql the 7 columns and the index of file 04, and one check that an open, not deleted period of the open fiscal year holds today's date (Asia/Dubai). Show the new total passing after item 2.
2. DATA. (a) PERIODS, as a saved dev seed with its restore (house rule 8 c; db/dev-seed/budget-periods-dev-seed.sql; npm scripts dev-seed:periods-load and dev-seed:periods-restore): for every month of the open fiscal year that no active period covers, add one OPEN period (take period_code, period_name and period_num from the pattern of the existing rows and say what you chose; never touch the existing rows). Second run changes 0 rows. (b) LEFTOVER TEST REQUESTS: BG0 counted 71 requests of the zz_e2e test people. Add an npm script fixtures:requests-clean that removes the requests of the zz_e2e people with the earlier pack's cleanup helper (children and approval rows included, nothing of any other user), run it, and show the counts before and after. Requests of real users are not touched. (c) FIXTURES (house rule 8 b; idempotent, with cleanup, second run changes 0 rows). First fix the existing fixture script: masters.tbl_Job_Family now requires family_code (unique, up to 30 characters) and has no created_at; give the fixture family a ZZ_E2E code and prove a clean, load, load cycle works. Then: make sure the fixture world has, for the unit of test person R1 and for its parent, budget lines in the open fiscal year with annual_budget set and NO balance rows (a line starts with none): two OPEX lines with owner BO (annual budget 500,000.00 and 60,000.00), one OPEX line with owner BO2, one CAPEX line with owner BO, one line with no owner, one line of an unrelated unit, one OPEX line (owner BO, annual budget 200,000.00) with one balance row in an earlier period holding 150,000.00 reserved (for B-17: available 50,000.00), and one line with annual_budget NULL (available 0). Grades stay as they are (G1 10,000 to 12,000 and G2 11,000 to 15,000 active with salaries; G3 inactive, G4 deleted, G5 no salary). If G1's salaries differ from this, report it and use the real ones in the expected figures.
3. GET /requisition/requests/:id/budget-options exactly as spec 15.4: owner only (404 otherwise), grades by rule B (15.2 A), lines by B5, available by B6 (annual_budget minus reserved, locked and consumed over the line's balance rows; NULL annual budget is 0), months from the Duration answer (null when not answered), fullCostMonths and reserveMonths by rule B2, no Cache-Control. Each repository query written out in full, in the request-flow module's own repository (a new sub-folder request-flow/budget/ for the budget queries; no other module exposes them, and BG0 found no reader of the balance table).
4. SAVE: the draft and revision autosave accept the `budget` block of spec 15.4 through the one shared writer. In one transaction: funding type and reason on the header; grades replace the rows of tbl_Requisition_Line_Grades (resources, salary_grade_id, salary_min, salary_max copied from the masters at that moment); lines replace the rows of tbl_Requisition_Budget_Allocations (allocated_amount; reservation columns untouched; a row that holds a reservation is never deleted here: 409 NOT_A_DRAFT guards it). Reject with 422 and details: a grade that is not offered for this request, a line that is not offered, resources outside 1 to 1000, amount not above zero, an unknown funding type. The save does NOT require the block to be complete (that is validate's job). The server never accepts a cost from the client.
5. RULE B4: when the designation, level, location, number of people or duration changes in a save, the same transaction clears grades and allocations (not the funding type) and the response says `budgetCleared: true`.
6. COST: add the setting budget_reserve_max_months to the settings registry (group BUDGET, int, default 0, 0 to 120). One pure function budgetCost(grades, months, reserveMaxMonths) in integer fils returning per-grade min and max, the full cost min and max, and the requested amount (rule B2: the full cost, or the same sum over the capped months when the setting is above 0 and below the months). It replaces the band estimate everywhere: request detail, submit persistence (line months, max_salary, line_cost; header salary_min, salary_max, estimated_budget), brief. Remove the route-dependent months (F = 12, AI none) and the "Cost not estimated" paths. The brief text template adds nothing about budget.
7. VALIDATE AND STEPS: the Budget items of spec 15.4, each with a plain message; `covered` on the request detail. Step numbers in validate items become 1 (the need), 2 (Brain: level, type of work, area, location, speed, hours, situation, duration), 3 (Budget). wizardStep accepts 1 to 4 (400 above 4). The request detail returns `resumeStep`: the saved step, capped at 4, and never past the first incomplete step (spec 15.2a); a draft saved at step 5 to 8 by the old wizard gets a valid resumeStep. POST revision moves a sent-back request to step 4.
8. ADVICE: prove the budget block is not in the advice payload or hash (B-14).
9. TESTS (real database, test people, fixtures; each its own named test with real output; remove what a test creates): B-1, B-2 (93,000.00 to 117,000.00; 11700000 fils requested), B-3, B-4, B-5, B-14, B-16 (set the setting to 12 in the test and restore it), B-17 (options side), resumeStep for drafts at old steps 3, 6 and 8, the new step numbers in validate, and one check that the adapter's existing read of tbl_Requisition_Line_Grades (requisition-line.adapter.ts, about line 251) still returns what it did for a line that now has resources, a property test for budgetCost (integer arithmetic, sum of parts equals the total, no floating point), the 422 cases of item 4, V1 for the new endpoint. Rewrite the earlier cost tests (S7 to S10, S16 and the cost unit tests) on the new rule, or delete them with a one-line reason. Run every test file you changed once in full (rule 16) and the whole request-flow folder; print the summary lines.
10. Type check (rule 14): zero errors in the module.

Report BG1-report.md. Commit (one per checkout). STOP.
````

### BG2. Budget back end 2: reserve, release, approvers 🛑

````
[HOUSE RULES]

TASK BG2: RESERVATION, LOCK AND THE BUDGET APPROVERS (only for requests of this flow, which have a route; requests of the older create flow keep their behaviour in the adapter). Spec 15.5 and 15.6 (rules B9 to B17), tests B-6 to B-13, B-15, B-17.
Precondition: BG1 committed. Read BG0-report.md point 7 and my decision on it in the prompts file. Run npm run check:readiness. Same HOW TO WORK as BG1.

0. CLOSE BG1 FIRST (small; see "What BG1 found" in the prompts file). (a) git status and git log -3 in both checkouts; commit anything of BG1 that is uncommitted; report the hashes. (b) Print code, unit code, expense type, owner present (yes or no) and annual_budget of the 12 active lines of the open fiscal year. (c) PERIODS: say how the periods that now cover the year were added; if not by a saved, idempotent dev seed with a restore script (db/dev-seed/budget-periods-dev-seed.sql, npm scripts dev-seed:periods-load and dev-seed:periods-restore), make it so now, list the period rows it owns, and run it twice (0 rows the second time). (d) FIXTURE LINES exactly as BG1 item 2 asked, because the tests below need them: for R1's unit and its parent, with annual_budget and no balance rows: OPEX 500,000.00 owner BO; OPEX 60,000.00 owner BO; OPEX owner BO2; CAPEX owner BO; one line with no owner; one line of an unrelated unit; one line with annual_budget NULL; and the B-17 line (annual 200,000.00, one balance row in an earlier period with 150,000.00 reserved). Remove the 2 balance rows BG1 added to other lines. Load twice, clean, load. Add the B-17 options test (available 50,000.00; the NULL line offers 0). (e) REQUEST CLEAN-UP: print the count of requests by requester type (zz_e2e or other) and status, to confirm the 11 that remain are the real drafts BG0 counted. (f) RULE B4: a change of people, role, level, location or duration clears grades and line amounts only; funding_type and additional_budget_reason are kept. Fix and test. (g) ONE COST PATH: find every remaining use of the salary band estimate (findSalaryBand, estimateCost, costEstimated false) in the request flow; remove it, so cost comes only from budgetCost over the saved grades; a request whose Budget step is incomplete cannot be submitted (item 3), so there is no "not estimated" state after submit. Rename or rewrite the submit tests whose titles still describe the band rule. (h) Confirm with tests: the three funding types BUDGETED, UNALLOCATED and UNBUDGETED are accepted; validate returns LINES_MISSING (Budgeted or Unallocated with no line) and LINE_AMOUNT_INVALID. (i) Run only the files you changed in item 0 (FAST TESTS 2).

1. RESERVE (B9, B12): one function reserveBudget(tx, requisitionId) that takes the open transaction and never commits. Called by submit and resubmit after persistSubmission and before the engine. Per allocation, in line-code order (so two requests always lock in the same order): find the period of the line's fiscal year that holds today in Asia/Dubai and is open (none: 422 BUDGET_PERIOD_MISSING naming the line); lock the budget line row and ALL its balance rows WITH (UPDLOCK, HOLDLOCK) (the line row is locked too, because a line may have no balance row yet); available = annual_budget minus reserved, locked and consumed over those rows (spec B6); if it is below the amount: 409 BUDGET_NOT_AVAILABLE with details { lineCode, availableMinor, askedMinor }; add to reserved_amount of the balance row for today's period, creating that row with budget_amount 0 when it does not exist; insert one budget transaction row (requisition id, line, period, amount, the bucket, type and source values BG0 found in use for a reservation, otherwise bucket RESERVED, type RESERVE, source REQUISITION); stamp the allocation (reserved_amount, reserved_period_id, reserved_at, released_at NULL). Unbudgeted: nothing.
2. RELEASE (B10, B11): releaseBudget(tx, requisitionId), idempotent: for each allocation with reserved_amount above zero, lower the balance row of reserved_period_id, insert a release transaction row, set reserved_amount 0 and released_at. Call it from the adapter when the instance ends rejected, withdrawn or expired, and at the start of resubmit. Not on send back. Not on approval. A locked allocation is never released here.
2b. LOCK (B11a): lockBudget(tx, requisitionId), idempotent, called by the adapter in the same transaction as the final approval: for each allocation with reserved_amount above zero and not yet locked, on the balance row of reserved_period_id lower reserved_amount and raise locked_amount by that amount, insert one lock transaction row, and set the line's budget_status to INITIATION. Decide from BG0 how to tell "already locked" without a new column (the presence of the lock transaction row for that requisition and line) and say so. Unbudgeted: nothing, the line stays UNALLOCATED. If the adapter hook is outside a transaction the module controls (BG0 point 8), open one for the release and say so.
3. VALIDATION AT SUBMIT: submit and resubmit run validate first, so an incomplete Budget step gives 422 INCOMPLETE_REQUEST. Budgeted and Unallocated need lines; Unbudgeted needs the reason.
4. APPROVERS (B14 to B16). BG0 found the CONTEXT_USER resolver takes one id only. Add a NEW resolver CONTEXT_USERS as its own class beside the existing resolvers, registered the same way: config { "field": "budgetOwnerUserIds" }; the context field is a list of user ids; it returns USERS with one entry per distinct id, and UNRESOLVED when the list is missing or empty; inactive or locked users are left out as the other resolvers do. Do not change CONTEXT_USER or any other existing engine file's behaviour; unit-test the new class. The budget step of the three route processes uses it with mode ALL and goes to the distinct owners of the picked lines, so it completes only when every one of them has approved; a line with no owner gives 422 ROUTE_UNRESOLVED (NO_OWNER, stepKey BUDGET_OWNER, the line code in the message). For Unbudgeted the budget step is not required and a FINANCE step (head of the unit with function code FIN, resolved the way the other function heads are) takes its place. Put fundingType and the owner ids in the engine context; publish the change as a new version of the three processes with the engine's own seed script (idempotent, run twice); running instances keep their version. The approval preview shows the same people. Unify the preview's function-head lookup with the engine's (FX3b found they are two code paths): the preview must call the same resolver logic.
 Fixtures: a FIN unit with an active head in the fixture organisation, and in the dev seed for DAFZA (a new test person FINH through the persona seed, --only).
5. SUMMARY AND DETAIL: the engine summary gains the funding type and, when B17 applies, "Budget type differs from the route". The request detail returns per line: owner, requested, reserved, released, and that owner's decision (from the engine tasks).
6. ACTIVITY: reserve and release appear in the request's activity list with the line code and amount.
7. TESTS (FAST TESTS block applies).
 a. Service level, each in a rolled-back transaction on the fixture lines (no engine call unless named): B-6 (reserve two lines), B-7 (two reservations racing for the last funds of the 60,000.00 line: run the two reserveBudget calls on two connections), B-8 (release after reject and after withdraw, by calling the adapter hooks; expiry is the same hook and is NOT RUN here), B-9 (resubmit releases then reserves), B-10 (engine throws inside submit: nothing reserved), B-15 (lock after final approval by calling the hook; a second call changes nothing), B-17 (the line with 50,000.00 available: 50,000.00 passes, 50,000.01 is refused).
 b. The approval route, from the engine's read-only preview (no approvals): B-11 (two lines with different owners: one budget step in ALL mode with both owners), B-12 (Unbudgeted: budget step skipped by its condition, Finance step present), B-13 (OPEX lines with route F: the warning in the summary). Plus the unit test of the new CONTEXT_USERS resolver.
 c. ONE full HTTP chain against the test back end: route X, Budgeted, two lines with owners BO and BO2; line manager approves, both owners approve, people team and procurement approve; assert reserved then locked, budget_status INITIATION. Restore the balance rows in a finally block with the saved restore statements.
 d. Save the integrity query as docs/sql/request-flow-budget-integrity.sql (per line and period, reserve minus release minus lock transactions equal what the allocations hold as reserved, and lock transactions equal what they hold as locked) and run it once at the end: no row.
8. Type check once at the end (FAST TESTS 8).

Report BG2-report.md. Commit (one per checkout). STOP.
````

### BG3. Four-step wizard: Brain, Budget and the floating suggestions panel

````
[HOUSE RULES]

TASK BG3: FRONT END FOR SPEC 15.2a, 15.2 AND THE FLOATING PANEL OF 15.7. Tests W-B, B-1 to B-5 and B-16 from the screen side, and F-1.
Precondition: BG1 committed and the test back end runs. If docs/design/requisition-flow/ holds the images Budget and Brain, match their layout with the OMS theme tokens (house rule 5; the colours in the images are placeholders); otherwise follow the spec text. Same HOW TO WORK as BG1.

0. FR9 FIRST. BG0 found the FR9 work untracked (components/request-flow/RequestDetailPage.tsx, e2e/request-flow-page.spec.ts, docs/reports/FR9-screens/) and its tests not run because the Playwright Chromium binary is missing. Run npx playwright install chromium, run that test file once (FAST TESTS 5 and 6 apply), print the summary line, and commit FR9 as it stands, failing or not (list failures in the report; they are fixed in BG4) ("requisition-flow: FR9 request page") before any other change. Every UI test in this prompt removes the requests it creates (discard a draft, withdraw a submitted one) in afterEach.
1. TYPES AND CLIENT: add budget-options and the budget block to lib/request-flow types and api, from the real responses. No cache for the options.
1b. FOUR STEPS. The rail and the phone progress bar show The need, Brain, Budget, Review. One step definition list drives the rail, the titles, validation and the Edit links; delete the per-question step components that are no longer steps (no dead files). The wizard opens at resumeStep from the request detail and saves wizardStep 1 to 4.
1c. STEP 2 "Brain": the eight questions of spec 15.2a on one screen, each a labelled radio card group under its own heading, in the given order, with the same cards, hints and "No longer available" behaviour as before. A short index at the top lists the eight questions with a tick when answered and moves focus to that group; on a phone it is the line "n of 7 answered". Continue is off until the seven required are answered and its message names the first missing one; pressing it then scrolls to that group. Keyboard: Tab moves between groups, arrows inside a group. Autosave as today, one save per change.
2. STEP 3 "Budget" replaces the Cost step (rail label, step title, validation, Review's Edit link):
 A. Grades table: one row per offered grade with a checkbox, the monthly salary range, a people box (enabled when ticked) and the cost for the months. Below it "n of N people placed" and the estimated cost range; when the server returns reserveMonths below the months, both figures in words ("Full cost AED x for 24 months. AED y is reserved now for 12 months."). Ticking the only offered grade pre-fills all the people. The B3 message when none is offered.
 B. Funding type: three radio cards (Budgeted, Unallocated, Unbudgeted) with the one-line meanings of spec 15.2. For the first two, the lines table: checkbox, code and name, type chip, owner, available, and an amount box. The first line ticked is pre-filled with the requested amount; a line cannot take more than its available amount (inline message); a footer shows "Assigned x of y" and "Fully covered" or what is missing. For Unbudgeted the table is replaced by the reason box (20 to 1000, counter).
 C. Cost basis: the existing radio cards.
 Money: display from fils with the existing money helper, no arithmetic on floats in components (house rule 4): the amounts shown come from the server after each save; while a save is in flight show the last server figures. Amount boxes accept digits, commas and up to two decimals.
 Continue is off until validate has no step 3 item, with the first plain message. When a save answers budgetCleared, say so in a banner ("You changed the people, so the grades and amounts were cleared").
 Tables scroll inside their own box at 390 px; every control at least 44 px; labels on every input.
3. FLOATING SUGGESTIONS PANEL (spec 15.7): remove the in-form suggestion behaviour everywhere (pre-selected cards, the "Suggested from your description" tag, the box in step 1, the suggested count pre-fill) and its tests. Build one component mounted by the wizard shell on steps 1 to 3: the pill with the count, the panel with Apply, Dismiss, Replace (when the question already has an answer), Apply all, minimise. Apply goes through the same answer setter and autosave as a click on a card. A suggestion for a Brain question shows which question it is for and, when clicked, opens step 2 at that group. Extract still runs about 600 ms after typing stops in the need box. Dismissed and applied states live for the session (in memory, keyed by request id). The panel never overlaps the Back and Continue buttons at 1440 px; at 390 px it is a bottom sheet that opens over the page and closes on Escape or its close button, focus returned to the pill. role and aria-label on the region; the count change is announced politely.
4. TESTS (FAST TESTS block applies; one new file e2e/request-flow-four-steps.spec.ts; drafts created and filled over the API, then the step opened directly):
 - W-B: the Brain step: Continue off until the seven are answered and names the first missing; the index ticks follow the answers. One test.
 - Budget, Budgeted: tick G1 x 2 and G2 x 1 and two lines; the figures on screen equal the budget-options and request API; refresh keeps grades and lines. One test.
 - Budget, Unbudgeted: the lines table is replaced by the reason box; Continue needs 20 characters. One test.
 - F-1: the panel shows the suggestions; Apply saves; Replace is needed over an existing answer; Dismiss hides it. One test.
 - One 390 px check of step 3: no sideways page scroll.
 The older wizard file (W5, W6, W8, W9, W11, W12) is written for eight steps: delete the cases that no longer apply and fix only selectors in the rest, but do NOT run that file here; FR11 runs it. Screenshots, 1440 px: step 2, step 3 Budgeted, the panel open; and step 3 at 390 px.
5. Type check: zero errors in the flow's files.

Report BG3-report.md. Commit.
````

### BG3b. The floating FLEXIS advisor (missing after BG3)

````
[HOUSE RULES]
[FAST TESTS]

TASK BG3b: BUILD THE FLOATING ADVISOR. The user ran BG3 and the app has no floating advisor: suggestions still show inside the form, or not at all. Spec 15.7 "Floating suggestions". Front end only (oms-prod-dev); the extract endpoint already exists.

0. FIND WHAT IS THERE. Search components/request-flow and lib/request-flow for the suggestions code: the in-form tag "Suggested from your description", pre-selected cards, the live box in step 1, and any panel or pill component BG3 made. Report each file and line, and say whether a panel component exists and where (if anywhere) it is mounted. Then build or finish it as below; do not keep two suggestion systems.

1. ONE COMPONENT, components/request-flow/AdvisorDock.tsx, mounted once by the wizard shell so it stays on screen on steps 1, 2 and 3 and is not shown on step 4, the advice screen or the request page. Fixed to the bottom-right corner of the viewport (with the safe-area insets), above the page content, never inside the form's layout.
 a. MINIMISED (the default): a round blob, 56 px, with the advisor's mark and name from the catalog's advisorName (never a fixed "FLEXIS" in code) as its accessible name, and a small count badge of open suggestions. When new suggestions arrive the badge changes and the blob pulses once (no pulse when the person prefers reduced motion). With no suggestions it stays visible, quiet, with no badge, and opens to a short line: "Describe the need in step 1 and {advisorName} will pick up answers for you."
 b. OPEN: clicking the blob opens a panel (about 360 px wide, up to 70% of the viewport height, scrolling inside) anchored to the same corner. Header: the advisor name, "Picked up from your description", and a minimise button that turns it back into the blob. Body: one card per suggestion: the question, the suggested answer, the phrase it came from, and Apply and Dismiss. A suggestion for a question already answered with something else shows "You answered {x}" and Replace instead of Apply. Footer: Apply all (applies the open suggestions that do not replace an answer). A suggestion for a Brain question, when its question name is clicked, opens step 2 and scrolls to that question.
 c. Apply and Replace go through the same answer setter and autosave as a click on a card; the card then shows "Applied". Dismiss removes it. Applied and dismissed states, and whether the dock is open, are kept for the session per request in memory. Nothing is ever pre-selected in the form.
 d. Extract runs about 600 ms after typing stops in the need box (step 1), as today; the dock's count updates from it.
 e. The open panel never covers the Back and Continue buttons at 1440 px: the wizard's content area keeps a right margin equal to the panel width while it is open at widths of 1280 px and more. Below 768 px the open panel is a bottom sheet over the page, with a close button; Escape closes it at any width and returns focus to the blob.
 f. Accessibility: the blob is a real button with aria-expanded; the panel is a labelled region (role complementary or dialog for the bottom sheet); the count change is announced politely; every control at least 44 px; theme tokens only.

2. REMOVE the in-form suggestion code everywhere (the tag, the pre-selection, the live box in step 1, the suggested count pre-fill) and its old tests.

3. TESTS (one file e2e/request-flow-advisor-dock.spec.ts; draft created over the API with a need text that gives three suggestions, then step 1 opened directly): the blob shows with badge 3 and no card in the form is pre-selected; open, Apply one (the answer is saved: check the request API), Dismiss one, Replace over an existing answer; minimise and reopen keeps those states; go to step 2 and step 3: the blob is still there; step 4: it is gone; one 390 px check: the bottom sheet opens and Escape closes it. Screenshots, 1440 px: blob with badge, panel open on step 2; 390 px: bottom sheet.

Report BG3b-report.md (one page) with the item 0 findings. Commit.
````

### BG4. Review, Advice and Request page redesign

````
[HOUSE RULES]

TASK BG4: REBUILD THE LAYOUT OF THREE SCREENS. Spec 15.7; tests R-1 to R-3. Behaviour and data rules do not change except where 15.7 says so.
Precondition: BG2 and BG3 committed. If docs/design/requisition-flow/ holds the images Review, Advice and Request, match their layout with the OMS theme tokens; otherwise follow the spec text. Same HOW TO WORK as BG1.

1. REVIEW (step 4): the brief card; three sections with Edit (The work; Where and when; Budget with funding type, grades as "G1 x 2", cost basis, each line with its amount, the requested amount and covered or not); the side column with the checklist from /validate (each missing item links to its step), the requested amount, Get advice (off until valid), Back, Discard draft. On a phone the side column goes under the sections and Get advice stays reachable at the bottom.
2. ADVICE: the verdict header with the request number; the selected route panel (ring, reasons, four facts); the asked-versus-advised table with the rows Starts in, Commitment, Your budget lines (match, or the B17 warning in words and an icon, not colour alone); the ranking; "Who will approve" as a row of stages from the preview (budget line owners named with their line codes, or Finance for Unbudgeted); the action bar. Remove every per-route cost: the requested amount is shown once. ROUTE_UNRESOLVED, BUDGET_NOT_AVAILABLE and BUDGET_PERIOD_MISSING show their message and a link "Edit budget" to step 3. The advice-unavailable screen keeps its behaviour in the new frame.
3. REQUEST PAGE: the header with chips (status with step count, route, advice followed or overruled with fit, funding type) and Withdraw; the row of stages (engine stages, parallel steps in one stage, then Live), current stage marked, each with who and when; left column: brief, Budget (per line: owner, requested, then its state in words: reserved, locked after approval, or released; owner decision; grades table; for Unbudgeted the reason), the other answers; right column: contact card and activity. Sent back, rejected, withdrawn and closed states keep their banners and actions in the new frame; the tracking placeholder stays below, collapsed by default.
4. Keep one source for step captions and status labels; delete the layouts you replace (no dead components).
5. TESTS (FAST TESTS block applies; one new file e2e/request-flow-screens.spec.ts; data set up over the API, screens opened directly): R-1 Review: every figure equals the request API. R-2 Advice: ring, ranking and the budget-lines row equal the advice and request APIs. R-3 Request page in approval: stages, budget lines with reserved amounts and owner decisions equal the API. One test each, at 1440 px, plus one 390 px check of the request page (no sideways scroll). The older FR9 and advice UI files: fix selectors that the new layout breaks, but do NOT run them here; FR11 runs them. Screenshots, 1440 px: Review, Advice, Request page; and the Request page at 390 px.
6. Type check: zero errors in the flow's files.

Report BG4-report.md. Commit.
````

### BG5. Revision 2 tests end to end 🛑

````
[HOUSE RULES]

TASK BG5: PROVE REVISION 2 AS A WHOLE. Spec 15.8.
Precondition: BG1 to BG4 done. Run npm run check:readiness. Same HOW TO WORK as BG1.

0. CHECK BG2 TO BG4 FIRST (small). (a) git status and git log --oneline -10 in both checkouts: list the commit of FR9, BG2, BG3 and BG4; commit anything uncommitted with the matching message. (b) From the BG2 and BG3 reports, list every test or item reported FAIL, SLOW, NOT RUN or not done, and fix those that block the scenario of item 1. (c) BG4 details: the last stage on the request page is labelled "Live" (spec 15.7), not "Live in Market"; the contact card's team name comes from the chosen route's owner_team_name in the route master (house rule 6), never a fixed "Flexible Workforce" in code: search the front end for that string and fix it. (d) Confirm the older FR9 and advice UI files had their selectors updated for the new layout (FR11 runs them); list what was changed. (e) Open the app as test person R1 and walk one request through the four steps by hand (no test): note anything broken in the report.

1. One Playwright scenario through the real UI (the only click-through test of revision 2; FAST TESTS 4 does not apply to it), test back end, real engine, stub advisor: R1 starts a request for the fixture role, types the need, applies two suggestions from the floating panel and dismisses one, answers the Brain step, picks G1 x 2 and G2 x 1 and two budget lines (80,000 and 37,000), reviews, gets advice, goes with Seasonal; the line manager approves; both line owners approve; people team and procurement approve; the request is live and the two amounts are locked (budget_status INITIATION). Assert at each step what the database holds: grades rows, allocations, reserved amounts, the reserve and lock transactions, the tasks. Then the same request type rejected by the second owner: the reservation is released.
2. The Unbudgeted path over the API (submit, Finance approves, nothing reserved). The mismatch path is covered by BG2 B-13; do not repeat it.
3. This is the one full regression of revision 2 (FAST TESTS 2 does not apply to this item). Run once, each as its own command, and print each summary line: the request-flow Jest folder, the HTTP end-to-end files of this flow, npm run test:ui for the request-flow files, the budget integrity query (no rows), readiness, type check against the baseline. A test that fails: fix it and re-run that test only. Anything not run is NOT RUN with the reason.
4. A table of every ID of spec 15.8 with PASS, FAIL or NOT RUN and the file that proves it; the IDs of section 12 that revision 2 replaced, and the status of the rest.
5. Clean up: remove the test requests of this run through the application, show that the fixture balances equal their starting values, and count leftover ZZ_E2E requests.

Report BG5-report.md with the differences from the spec and the open items 23 to 26. Commit. STOP.
````

---

## Demo path (optional shortcut; decided 12 Nov: the full build comes first, the demo last)

**Not the current path.** The order is FX2, FX3, FR9, FR10, FR11, FR12; FR12 is the demo run. Use D1 to D3 only if you need a demo before the full build is finished. If FX3 has already run, skip D1 items 1 and 2 (FX3 item 0 does the same work).

The back end is closed. For a working demo in a few hours, paste **D1 and D2 at the same time** (two agent sessions: D1 works in oms-backend, D2 in oms-prod-dev), then **D3**. They build the real thing against the real database; what they skip is the long test suites, screenshots and long reports, which stay in FX2, FX3 and FR9 to FR12 for after the demo. Each starts with the house rules block and then this override.

```
DEMO OVERRIDE (applies on top of the house rules, for this prompt only)
- Goal: a working demo today. Build the real behaviour against DIEZ-BUILD-DB; no mock data (rule 6 stands).
- Rules 9, 11, 15 and 16 are relaxed: do not write or run the section 12 test suites, take no screenshots, and keep the report to one page: what works, what does not, how to run it, commit hash. The proof is the smoke check each prompt names.
- Do not stop for a problem you can solve. If data is missing, add it with a saved idempotent script (rule 8). If something small blocks the demo, fix it and say so. Stop only if the schema would need a change.
- Do the items in order. If time runs short, the earlier items matter most. Commit when done.
```

### D1. Demo data, approvers and advisor (oms-backend)

````
[HOUSE RULES]
[DEMO OVERRIDE]

TASK D1: MAKE A REQUEST ROUTE AND GET APPROVED END TO END IN THE DEVELOPMENT DATABASE. Spec sections 7 and 8.6. Run npm run check:readiness first. DB_DATABASE=DIEZ-BUILD-DB on every command.

1. PEOPLE. With the persona seed (npm run seed:e2e -- --only ..., its rules unchanged: compare before writing, no settings, password from E2E_PERSONA_PASSWORD, the identity values the live constraints need) make sure these people exist and can sign in: the requester R1 (exists), a line manager, a budget owner, a people team head, a procurement head, a technology head. Use the earlier personas where they fit. Give each the role and permissions needed to see the approvals inbox and decide.

2. ROUTING DATA, as one saved idempotent script db/dev-seed/request-flow-dev-seed.sql with a restore script (npm scripts dev-seed:load, dev-seed:restore). The target is defined by the result: GET /requisition/requests/:id/approval-preview for a draft of R1 is fully resolvable for routes X, F and AI, and every step resolves to one person who is not R1. FX1d showed what is missing today: no head on R1's unit ("ZZ_E2E Digital Section"), no budget owner up to "ZZ_E2E Organization", no active head for the HR function. So: the line manager heads R1's unit; in the open fiscal year R1's unit (or its parent) has an active OPEX category with a budget line and one owner, and a CAPEX line with one owner; one unit each carries function_code HR, CON and IT with an active primary head (use the real DAFZA units if they are the ones the resolver finds, otherwise the ZZ_E2E ones; if two units carry the same code and that breaks the step, fix the data); each contract route has its owner set (use the people team head or a route owner persona). Report every row changed.

3. A ROLE THAT MATCHES THE DEMO. Add to the same dev seed a designation "Business Developer" (not a ZZ_E2E name) with active grade combinations and salaries for at least one level and one location, so the cost shows (for example level Office Staff or Eng. & Specialist, an on-site location, salaries 10,000 to 15,000). Reuse existing grades where possible.

4. ADVISOR ON A RUNNING BACK END. Check whether advice works on the normally started back end (settings enabled, ADVICE_API_KEY set). If it does, use it. If there is no key, add a provider "rules" selected by ADVICE_PROVIDER=rules: one file with a plain table that scores the seven routes from the saved answers (for example surge or peak + within days + 1 to 3 months favours Seasonal X; permanent + over 12 months favours Full Time F), returning the same structure the model returns, with short reasons. It refuses to start when NODE_ENV=production, and the advice row records the provider name so nobody mistakes it for the model. Say in the report which provider the demo uses.

5. SMOKE CHECK, as a saved script scripts/request-flow-demo-smoke.cjs against the running back end over HTTP, logging in through the real login: R1 creates a request (Business Developer, a need text, 1 person, Full Time in mind, all answers), validate, advice, submit following the advice; then each approver in turn signs in, finds the task in the inbox and approves through the real endpoints; the request ends approved with its owner. Print one line per step with the HTTP status and who acted. Run it a second time choosing "keep Full Time anyway" (route F, advice overruled). Fix whatever fails until both runs pass. Leave the two requests in the database for the demo.

6. ONE-PAGE REPORT docs/reports/D1-report.md: the people (username, role in the demo; no passwords), the provider used, the smoke output, how to restore the data. Commit. STOP.
````

### D2. Wizard and advice screens on the new catalog (oms-prod-dev)

````
[HOUSE RULES]
[DEMO OVERRIDE]

TASK D2: THE EIGHT-STEP WIZARD AND THE ADVICE SCREENS WORK IN THE BROWSER AGAINST THE REAL BACK END. This is FX2 items 1 to 6 exactly as written in the FX2 prompt in docs/REQUISITION-FLOW-V2-PROMPTS.md (types and API client, step 1, steps 2 to 7, review, autosave, advice screens), without its item 8 screenshots and without its Playwright tests. Read that prompt and spec section 4 and 9.3 and build those six items. The real API shapes: read them from the back end code in ../oms-backend/src/modules/requisition/request-flow (dto, types, controller) rather than guessing.
Order of importance if time is short: (1) types and client with FactorOption and the generic design removed, (2) step 1 with the role search and count, (3) steps 2 to 7 from the catalog, (4) review and Get advice, (5) the advice screen with the scores, Go with the advice and Keep my choice, submit and redirect to /app/requests/{id}, (6) autosave indicator and resume after refresh, (7) the live "picked up from your description" suggestions.
Type check: zero errors under components/request-flow and lib/request-flow.
SMOKE CHECK (do it yourself in a browser against the running back end, signed in as the test person R1, and fix what fails): start a request, pick a role by typing, answer all steps, refresh in the middle and land on the same step, reach Review, get advice, submit, land on the request page. No console errors.
One-page report docs/reports/D2-report.md. Commit. STOP.
````

### D3. Request page and approver path (oms-prod-dev, after D1 and D2)

````
[HOUSE RULES]
[DEMO OVERRIDE]

TASK D3: AFTER SUBMIT THE MANAGER SEES THE ROUTING, AND EACH APPROVER CAN APPROVE IN THE BROWSER. Read D1-report.md (people and data) and the FR9 prompt in docs/REQUISITION-FLOW-V2-PROMPTS.md.
1. REQUEST PAGE /app/requests/{id} (FR9 items 1, 2 and 4 as written there): the routing panel with one row per stage (parallel steps share a row), who it is waiting on and the status; the "Your request is live" banner with the owner when approved; the activity timeline. The tracking stepper of FR9 item 3 only if time allows. Sent back, withdraw and end states: show the status and the comment plainly; the full edit and resubmit path can wait.
2. APPROVER PATH: sign in as each approver from D1 and approve from the existing approvals inbox. Check that the row and the decision view show the request summary (role, route, people, duration) and, if the engine's extension point makes it cheap, the brief text, the advice (recommended and chosen route, fit, "Advice overruled") and the cost. Do not rebuild the inbox.
3. MY REQUESTS: the list opens the new request page for requests of this flow and shows the route and status; nothing else.
4. Type check: zero errors in the files you change.
SMOKE CHECK in the browser, fixing what fails: as R1 create and submit a request through the wizard; watch the routing panel; sign in as each approver in turn and approve; back as R1 see the live banner. Then a second request with "Keep my choice" and see the overruled mark. No console errors.
5. DEMO SHEET docs/reports/DEMO-SHEET.md: the click path for the demo, which person to sign in as at each step (usernames, no passwords), what to say is not built yet (tracking after approval, full sent-back editing, notifications check, the test suites). Commit. STOP.
````

---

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

## FX1e. Back end rework, part 5: closing checks

**Status (12 Nov): done. Do not paste again.** One item NOT RUN (E5 provider proof): my prompt described a capture folder (`E2E_CAPTURE_DIR`) that was never built; the stub captures in memory and only inside tests. It moves to FX3. Answers to its questions: the earlier pack's personas are retired in favour of the ones the fixed seed creates; the failures in the older create-flow suites and in `requisition-engine.integration.spec.ts` are outside this flow and stay listed.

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
 E5 PROVIDER PROOF (moved from FX1e): the advisor stub captures the model request only in memory and only inside tests. In the test back end of item 1, make the stub selectable (NODE_ENV=test and ADVICE_PROVIDER=stub, refused otherwise) and write each captured request to the folder named by E2E_CAPTURE_DIR; then the draft end-to-end E5 check asserts that POST extract adds no file and a following POST advice adds exactly one, and its logging fallback is deleted.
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

## FX3b. Submit and approval through the real engine 🛑

````
[HOUSE RULES]

TASK FX3b: PROVE THAT A REQUEST IS SUBMITTED, ROUTED AND APPROVED THROUGH THE REAL APPROVAL ENGINE, and close what FX3 left. Spec sections 7, 9.1, 9.2, 12.4, 12.5.
Precondition: FX3 committed; read FX3-report.md. Run npm run check:readiness. The people and routing data of FX3 are loaded (fixtures:routing-load and dev-seed:load); load them if not. Use the test back end of FX3 (npm run start:test-api, port 4100, stub advisor).
HOW TO WORK: do all the items, in order; a problem inside an item is solved inside that item; stop only if E2E_PERSONA_PASSWORD is not set, the database is not DIEZ-BUILD-DB, or the schema would need a change. Nothing is PENDING in the report.
IMPORTANT: FX3 tried to run the earlier pack's submit-s1-s14 suite. That suite tests the OLDER create flow and is not ours. Do not run or repair it. Write NEW tests for this flow.

1. NEW FILE test/e2e/request-submit.e2e-spec.ts (HTTP against the test back end, real logins through loginAs, people from the persona seed, drafts created and filled over HTTP with the fixture role "ZZ_E2E Business Developer"). Helpers in test code: submitAs(persona, requestId, choice), approveAs(persona, requestId) which finds that person's open task for the request in the real inbox endpoint and approves it, sendBackAs, rejectAs, and removeTestRequests() that withdraws or discards what the test made. First test, before anything else, THE FULL CHAIN: R1 creates, gets advice (stub video scenario, recommends X), submits following the advice (201), the preview and the instance show REQ_ROUTE_STAFFING; the line manager approves, the budget owner approves, the people team head and the procurement head approve (parallel stage, either order); the request is approved, approved_at and handler_user_id are set, the route owner is the handler. Print one line per step: who, HTTP status, request status. If a step fails, fix the cause (data or our code) until this test passes. Then the same for route F with "keep my choice" (REQ_ROUTE_HEADCOUNT, advice_decision OVERRIDDEN) and for route AI (REQ_ROUTE_AI_AGENT, technology and procurement in parallel).

2. THE REST OF SECTION 12.4 AND 12.5 in the same file, each its own test: S1 to S6 (S5 same Idempotency-Key twice, missing key, new key later; S6 the NO_OWNER unit and the MANY_OWNERS unit give 422 ROUTE_UNRESOLVED with the details), S12 (engine failure rolls everything back: use the test flag if the engine has one, otherwise say NOT RUN with the reason), S13, S14, C1 to C5 (C4: R3 heads its unit, the line manager step goes to the parent head; C5: requester is also the budget owner), send back then revision then resubmit with a changed route (history shows both instances), reject, withdraw before the last approval. V1 over HTTP (R2 gets 404 for R1's draft and submitted request). Status codes over HTTP: advice 200, submit 201, revision, resubmit and withdraw 200.

3. UI CHECKS FX3 skipped (Playwright, npm run test:ui): U3 (the ring, ranking, comparison and metrics on the advice screen equal the Route_Advice_Scores rows and the route master rows) and U4 (the approver list on the advice screen equals the engine preview; for the NO_OWNER requester submit is disabled with the reason).

4. THE AUTOSAVE RACE FX3 found. Opening Review runs an extract and an autosave; clicking Get advice with the older version sends the manager back with adviceChanged=1, and one PUT took 31.8 seconds. Fix both: (a) Get advice waits for any save in flight and uses the version that save returns; a pending save can never make the advice stale by itself (the version is not part of the advice hash: check that only the 14 hashed inputs decide staleness); (b) find why a draft PUT can take 31 seconds (log the SQL timings of one autosave on the test back end, name the slow statement, fix it if it is ours: a missing index hint, a lock, repeated master lookups; report the before and after times). Add a Playwright test: fill the wizard by hand to Review, click Get advice at once, land on the advice screen with no adviceChanged.

5. REAL PROVIDER. The smoke call returned HTTP 429 from the provider. Say what the response body's error type was (rate limit or quota or billing; print the error code and message only, never the key), and whether one call 60 seconds later succeeds. If it succeeds, run one advice through the normally started development back end (not the test one) and show the recommended route and the model name stored on the advice row.

6. Type check both checkouts (rule 14). Run each test file you created or changed once in full (rule 16) and print the summary lines. Report FX3b-report.md. Commit (one per checkout). STOP.
````

---

## FR9. Request page: routing, live, sent back 🛑

````
[HOUSE RULES]

TASK FR9: Spec section 4 (S6) and 5.7, 5.8. Tests U5, U6, U7, C7 to C9, C12, C13 from the screen side.
Precondition: FX3b passed (item 1, the full chain, at least). Page: the request page folder found by FX0, serving /app/requests/{id}. Data: GET /requisition/requests/:id and the engine's GET /approval/subjects/REQUISITION_LINE/{lineId}.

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

TASK FR10: Spec section 4 (S7, S8), 10, 15 and 16 (revision 3: one chain for every route). Tests U8, C15, and the notification rows. Revision 2 applies (four steps, budget lines, reservation).

1. MY REQUESTS: extend the existing list (no second list): Route chip, funding type, requested amount, status chip with the labels of spec section 3, fit or "Overruled" mark, the existing next-action button, filter by route. The nav item My requests shows a badge with the number of open requests (DRAFT, SUBMITTED, SENT_BACK) equal to the database count (U8). Old requests (created before this flow, with no routeCode) still render with an empty route chip and no error.
2. APPROVALS HUB AND INBOX: show the route chip and an "Advice overruled" chip from the engine summary chips; no extra queries per row.
3. DECISION PANEL for approvers (engine's decision UI, extended through the adapter's detail hook or the existing extension point found in FR0): the brief text, the route and its facts, the advice (recommended route and fit, chosen route and fit, the manager's note), the funding type, the requested amount, the grades with people, and each budget line with its amount and state (reserved, locked or released); for Unbudgeted the requester's reason; the "Budget type differs from the route" mark when it applies (B17). (revision 3: there is no budget owner step; the Finance step has its own panel, built in AP2); for SECTION_HEAD, DEPARTMENT_HEAD and HR the budget card is read-only; for PEOPLE_TEAM, PROCUREMENT and TECHNOLOGY add the route's start text and commitment. Reject and Send back need a comment (engine rule). Raw model input and output are never shown (V3).
4. NOTIFICATIONS: confirm in the test that each event of spec section 10 creates exactly one in-app notification per user (unique on source_event_id and user_id), with the texts of that table.
5. Type check: zero errors in the files you create or change; project total not above the baseline.

TESTS (FAST TESTS block applies): U8; C15 (the approver's panel for Section Head, Department Head and HR of the one process; Finance is tested in AP2); V2 (the owner after approval and an unassigned request visible to REQUISITION_VIEW_ALL); V3; notification texts and counts; list rendering of an old request.

Report as FR10-report.md. Commit.
````

---

## FR11. Test suites and integrity checker

````
[HOUSE RULES]

TASK FR11: COMPLETE AND ORGANISE THE TESTS. Spec sections 12 and 15.8 are the checklist. BG5 already ran the full regression of revision 2; this prompt fills gaps, runs the older UI files that BG3 and BG4 only fixed (the eight-step wizard file, FR9, the advice UI file: rewrite or delete each case for four steps), and organises the commands.

1. COVERAGE MATRIX: create docs/reports/FR11-coverage.md: every row ID of spec section 12 (W1 to W14, E1 to E7, A1 to A20, S1 to S16, C1 to C15, V1 to V3, U1 to U9) and of section 15.8 (B-1 to B-17, W-B, F-1, R-1 to R-3), marking the section 12 IDs that revision 2 replaced with the test file and test name that proves it, or NOT COVERED with the reason. Fill every gap that can be automated. The inherited draft, inbox, delegation, notification and integrity scenarios of REQUISITION-E2E-DRAFT-TO-HR.md must still pass: run that suite and show the result.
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
   - the budget checks of docs/sql/request-flow-budget-integrity.sql (BG2), included as they are;
   - a submitted Budgeted or Unallocated request whose allocations do not add up to its requested amount, or that has no allocation; an Unbudgeted request with an allocation or with no reason;
   - an approved request of this flow whose line is not INITIATION while it has locked allocations;
   - a DRAFT past wizard_step 4 with a missing required answer, reported as a warning (a submitted request keeps answers whose master row was deactivated later: that is history, not a problem).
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
2. THE VIDEO SCENARIO, end to end through the real UI with the advisor stub returning the video's figures (X 94, I 39, F 22, L 20, E 6, S 6, AI 6): a manager starts a request, picks the role "Business Developer" (the fixture "ZZ_E2E Business Developer"; say so), writes the demo need text, picks 1 person and Full Time in mind; on the Brain step applies the suggestions from the floating panel (Surge or peak, Within days, 1 to 3 months) and answers the rest; on the Budget step picks a grade and a Budgeted OPEX line; reviews, gets advice ("You asked for Full Time. You actually need Seasonal."), goes with Seasonal; the request goes to the section head, the department head, then HR; each approves through the real inbox; the request is live with an owner, positions exist, the amount is locked. Take 390 and 1440 screenshots at: step 1, step 2, step 3, step 4 (Review), analysing, advice, request page in approval, live. Then repeat with Keep Full Time anyway and lines that cover only part of the cost: the same chain with Finance beside HR, Finance assigns the rest, the Advice overruled chip and the "Budget type differs from the route" mark.
3. FAILURE PATHS through the UI: advice disabled; rate limit; a missing section or department head (ROUTE_UNRESOLVED); a line without enough funds left (BUDGET_NOT_AVAILABLE); an Unbudgeted request where Finance assigns the whole amount; reject (reservation released); send back and resubmit with a changed route; withdraw (reservation released).
4. RUN EVERYTHING: unit, API, UI, the inherited E2E suite, the integrity checker, the secret scan, lint, the type check against the baseline. Paste the commands and the real summary lines. Anything not run is NOT RUN with the reason.
5. DATABASE REPORT: row counts of every new table and of the approval tables before and after; the result of the integrity check (must be empty).
6. FINAL TABLE: every ID of spec sections 12 and 15.8 with PASS, FAIL or NOT RUN (replaced section 12 IDs marked as replaced). No PASS without evidence; no MOCKED test counts for database behaviour.
7. DIFFERENCES AND OPEN ITEMS: every difference from the spec found during the build, and the status of each open item of spec sections 14 and 15.9 (decided, assumed, still open).

Write docs/reports/FR12-signoff.md. Commit. STOP. Do not delete the test data of the sign-off run; the user wants to look at it. Say exactly how to remove it (the cleanup script).
````