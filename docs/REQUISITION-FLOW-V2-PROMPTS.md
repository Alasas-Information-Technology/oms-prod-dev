# Requisition flow v2: Antigravity prompts FR0 to FR12 (10 Nov 2026)

**How to use.** Paste one prompt at a time into Antigravity, in order. Where a prompt ends with 🛑, Antigravity stops and writes its report; send me the report before you paste the next one. I review it and, if needed, give you a corrected prompt.

**Files Antigravity needs in the repository docs folder before FR0** (copy them in once): `REQUISITION-FLOW-V2-SPEC.md`, `requisition-flow-01-tables.sql`, `requisition-flow-02-seed-views.sql`. The spec is the source of truth. If the code or the database differs from the spec, Antigravity reports it and does not guess.

**Nothing here has been run.** The SQL files have only been checked for structure. FR1 is the first time they meet SQL Server.

| # | Prompt | Stop |
| :--- | :--- | :--- |
| FR0 | Read-only audit | 🛑 |
| FR1 | Run and verify the database scripts | 🛑 |
| FR2 | Approval processes, adapter, budget owner, hand-over | |
| FR3 | Catalog, settings, brief reader, cost estimate | |
| FR4 | Request backend: create, autosave, validate, detail, preview | |
| FR5 | Advisor | 🛑 |
| FR6 | Submit, revision, resubmit, withdraw | 🛑 |
| FR7 | Wizard, start page, route explorer | |
| FR8 | Analysing and advice screens | |
| FR9 | Request page: routing, live, sent back | 🛑 |
| FR10 | List, hub and approver context | |
| FR11 | Test suites and integrity checker | |
| FR12 | Sign-off on a clean database | 🛑 |

---

## House rules (every prompt repeats these by reference)

The block below goes at the top of **every** prompt you paste. It is written once here to keep each prompt short; paste it as the first lines.

````
HOUSE RULES
1. Source of truth: docs/REQUISITION-FLOW-V2-SPEC.md. Follow it. If something in the code or the database differs from it, or the spec is unclear, STOP that item, note it in the report under "Differences", and continue with the rest. Do not invent behaviour.
2. Backend: NestJS, Controller -> Service -> Repository. Raw parameterised SQL in repository files only. Never build SQL by string concatenation. Follow NESTJS-STRUCTURE-SIMPLIFICATION.md: one module level (src/modules/requisition/request-flow/), the five-file pattern (controller, service, repository, dto, types), named sub-folders, no generic dto/ folders.
3. Names: no version numbers, phase names or "v2" in any file, class, table, column, route or test name (the lint rule fails them). "v2" is allowed only in document titles.
4. Money: integer fils on the wire, DECIMAL(18,2) in the database, no floating point arithmetic on money anywhere.
5. Front end: Next.js. Theme and tokens come from globals.css only; no new colours, no inline colour values. Controls at least 44 px. Colour is never the only signal. Keyboard operable. Works at 390 px and 1440 px with no horizontal page scroll. Respect prefers-reduced-motion.
6. No mock data, no hard-coded route facts, no placeholder people, no demo controls. Everything the screens show comes from the API.
7. Credentials: only from environment variables (E2E_ADMIN_USER, E2E_ADMIN_PASSWORD, the database settings the backend already uses, and ADVICE_API_KEY for the advisor). Never write a password, key, token or invitation link into code, specs, prompts, reports, logs, CSVs, test output or commits. Do not sign tokens in test code; log in through the API.
8. Database: development database only. Every change to data in this repository goes through a script that can be run twice with no harm. Never drop or rename anything. Never run the two SQL files twice with the expectation of changes: they are idempotent and print a message.
9. Tests: a feature is not done until its tests from section 12 of the spec exist and pass. Never mark a test as passed without showing the command and its output. A test that cannot run is reported as NOT RUN with the reason, never as passed.
10. One git commit per prompt, message "requisition-flow: FRn <short title>". Do not push. Do not amend earlier commits.
11. Report: write docs/reports/FRn-report.md with: what was done, files created or changed, commands run with their real output (trimmed), test results as a table, "Differences" from the spec, open questions, and the commit hash. Be factual. Do not call anything done that you did not run.
12. Do not change the approval engine core, the old create flow, or anything under dbo.*. The FLEXIS proof of concept is a separate application and is not part of this repository.
````

---

## FR0. Read-only audit 🛑

````
[HOUSE RULES]

TASK FR0: READ-ONLY AUDIT. Change nothing. No migrations, no commits except the report.

Goal: find out how the real system differs from what the spec assumes, before anything is built.
Read docs/REQUISITION-FLOW-V2-SPEC.md (all of it) and the two SQL files first.

Check each item below. For each, answer MATCHES SPEC, DIFFERS (say how, with the evidence: file and line, or the query and its result) or UNKNOWN (say what you tried).

DATABASE (use read-only queries, connection settings from the environment)
 1. The 8 new tables (masters.tbl_Contract_Routes, tbl_Request_Factors, tbl_Request_Factor_Options, tbl_Request_Level_Bands; requisition.tbl_Requisition_Factor_Values, tbl_Route_Advice, tbl_Route_Advice_Scores, tbl_Route_Choices) do NOT exist yet. The 8 new columns on requisition.tbl_Requisitions (preferred_route_code, chosen_route_code, recommended_route_code, advice_decision, wizard_step, brief_text, handler_user_id, approved_at) do NOT exist yet. List any that do.
 2. The tables the part 1 preflight needs exist: requisition.tbl_Requisitions, requisition.tbl_Requisition_Lines, masters.tbl_Org_Unit, masters.tbl_Job_Family, vendor.tbl_Job_Grades, auth.tbl_Users. If masters.tbl_Job_Family is missing, say whether the selection-engine scripts (selection-engine-01 and 02) have been run, and whether requisition.tbl_Requisition_Lines has a job_family_id column.
 3. Columns and constraints of requisition.tbl_Requisitions and tbl_Requisition_Lines (names, types, nullability, CHECKs, defaults). Confirm the line status CHECK list and that status on the header has no CHECK. Confirm job_title and business_justification lengths (spec assumes 500 for the justification).
 4. masters.tbl_Budget_Categories.expense_type: the distinct values with counts. The spec assumes values that map to CAPEX and OPEX. Say exactly what is stored.
 5. masters.tbl_Org_Unit.function_code: the distinct values with counts, and which units carry HR, FIN, PROC and IT (or whatever the real codes are). For each of the four functions, say whether a unit with that code exists and has an active primary head. The spec assumes HR, PROC and IT exist.
 6. Is there an organisation unit for "Flexible Workforce" (any spelling)? Who heads it?
 7. budget.tbl_Budget_Lines: for the current fiscal year, how many active, non-deleted lines have a non-empty owner_user_id, grouped by the category's expense_type. List the org units that have exactly one distinct owner for each type, and those that have more than one. (This tests the budget owner rule, spec section 7.3.)
 8. vendor.tbl_Job_Grades: code, name, salary_min, salary_max for all rows.
 9. tbl_Requisition_Positions: columns and constraints (the spec creates one row per resource at approval).
10. Permissions: do REQUISITION_CREATE, REQUISITION_VIEW_ALL and APPROVAL_VIEW_ALL exist, and who holds them.
11. The approval schema: the 10 tables, and the seeded processes and bindings (codes, versions, priorities, conditions). Is REQ_LINE_STANDARD at priority 100 as the spec assumes? Are there any bindings whose condition could match a request that has a routeCode?

CODE
12. The approval engine: where the idempotent process seed script and the seed JSON folder are; the process file format (copy one example, trimmed); the fallback_config format; the resolver names and config shapes actually implemented (ORG_HEAD, ORG_FUNCTION_HEAD, DIRECT_MANAGER, USER, ROLE, CONTEXT_USER); the exact signature of preview and submit and how a caller passes its own transaction; the adapter interface (summarize, onSubmitted, onStepActivated, onSentBack, onCompleted) and where the REQUISITION_LINE adapter lives; the outbox topic names (is there approval.instance.completed?).
13. How DIRECT_MANAGER behaves when the requester is the head of the unit. Does it go to the parent unit's head as the spec says (step LINE_MANAGER)?
14. The existing requisition module: what can be REUSED as is for create draft, autosave with version, request numbering, idempotency keys, draft retention and the empty-draft purge, the list endpoint, the detail endpoint, visibility rules, the settings registry (src/modules/requisition/settings/settings.registry.ts) and the nav badge. Give file paths and function names.
15. Is there any existing LLM or HTTP client, any ADVICE_* or OPENAI_* environment variable, a Node version that has global fetch, and an HTTP mocking library in the test setup?
16. The lint rule that rejects version numbers and phase names: where it lives and its pattern.
17. Front end: where the requests pages live now (app/(app)/requests?), the theme token names in globals.css, existing stepper, card, radio-group, banner and toast components, and the test tools (Playwright, Jest, Vitest) with their commands.
18. Which environment variable names the E2E and dev login use, and confirm they exist in the environment WITHOUT printing their values.
19. The earlier end-to-end pack (REQUISITION-E2E-DRAFT-TO-HR.md, prompts E1 to E10): which of its pieces exist in the code now. Specifically: the ZZ_E2E test world seed and cleanup scripts and the persona list; the test helpers (loginAs, asOf, the Dubai clock, the snapshot function); and whether these endpoints already exist and how they behave: GET /requisition/requests/:id, POST and PUT /requisition/requests/:id/revision, POST /requisition/requests/:id/resubmit, POST /requisition/requests/:id/withdraw. The new flow EXTENDS an existing endpoint of the same path (old requests keep the old behaviour); it never adds a second route with the same path.
20. Whether the integrity checker of that pack exists (E8) and where.

OUTPUT
Write docs/reports/FR0-report.md with: a table (item number, status, evidence), then "Spec changes needed" (a numbered list of exactly what in the spec or in the SQL files would have to change, with the reason), then "Safe to proceed to FR1: yes or no, and why".
Commit only the report. STOP after the report.
````

---

## FR1. Run and verify the database scripts 🛑

````
[HOUSE RULES]

TASK FR1: RUN AND VERIFY THE TWO SQL FILES.
Precondition: the user has made a dated copy of the development database. Ask for the name or date of the copy in your first message; if you get no answer, STOP. Also require the FR0 report to say "Safe to proceed: yes" (or the user said to go on). The SQL files may need changes from FR0 "Spec changes needed"; make only those, show the diff in the report, and keep the idempotent shape and the error numbers.

STEPS
1. Run docs/requisition-flow-01-tables.sql as one batch against the development database (no GO; the file is one batch and one transaction). Capture all messages and result sets. If SQL Server rejects anything, STOP, paste the exact error text (number, line, message) and the statement; propose the smallest fix; apply it only if it does not change meaning; re-run from a clean state (the script rolls back on error, so the database should be unchanged: prove it with the counts in step 3).
2. Run docs/requisition-flow-02-seed-views.sql the same way.
3. Verify with queries, and paste the results:
   a. The 8 tables exist; the 8 columns exist; every PK, FK, CK, UQ, DF and IX named in the scripts exists (compare names against sys.objects, sys.indexes, sys.foreign_keys, sys.check_constraints).
   b. Seeds: 7 routes (F L E X I S AI), 9 questions, 42 options (BRAIN_TYPE 4, BRAIN_LEVEL 4, BRAIN_AREA 9, LOCATION 4, SPEED 4, HOURS 4, SITUATION 6, DURATION 4, COST 3), 4 level bands with NULL monthly values.
   c. The trigger TR_Route_Choices_Append_Only exists and the three views (vw_Request_Brief, vw_Route_Advice_Latest, vw_Route_Overrides) can be selected from without error.
4. Behaviour tests, each inside BEGIN TRAN ... ROLLBACK, each showing the expected failure:
   - A route with funding_class CAPEX and spend_type OUTSOURCE is rejected (CK).
   - A Requisition_Factor_Values row with an option code that is not in the options is rejected (composite FK).
   - A Route_Advice row with status OK and no recommended route, and one with status FAILED and no error_code, are rejected.
   - A Route_Advice_Scores row with a score and no rank, and one with a rank and no score, are rejected.
   - A Route_Choices row with decision FOLLOW_ADVICE and no recommended route is rejected; an UPDATE and a DELETE on an existing Route_Choices row each fail with error 55411 (insert one test row inside the transaction first).
   - tbl_Requisitions.wizard_step 0 and 9 are rejected; 1 and 8 are accepted; advice_decision 'X' is rejected.
   - Deleting a draft request in the transaction deletes its factor values and advice rows (cascade).
5. Run each of the two files a second time. Both must print their "already installed" message, change nothing, and finish without error. Show the output and prove no row counts changed.
6. Show that nothing else changed: the row count of every table in the requisition, approval and budget schemas before (from FR0 if recorded, otherwise take it now before step 1) and after.

Write docs/reports/FR1-report.md with the commands, the real output, a pass or fail table for every check, any SQL fix with its diff, and the commit hash. Commit the report and any SQL fix. STOP.
````

---

## FR2. Approval processes, adapter, budget owner, hand-over

````
[HOUSE RULES]

TASK FR2: ROUTE-SPECIFIC APPROVAL. Spec sections 3, 7 and 10; rules R24, R25, R27, R28, R31 to R34.
Precondition: FR1 passed.

1. PROCESS FILES. In the engine's seed/processes folder, in the existing file format, add three processes for subject type REQUISITION_LINE (parent REQUISITION) exactly as spec 7.1:
   - REQ_ROUTE_STAFFING: stage 1 LINE_MANAGER (DIRECT_MANAGER); stage 2 BUDGET_OWNER (CONTEXT_USER, field budgetOwnerUserId, on_unresolved BLOCK); stage 3 PEOPLE_TEAM (ORG_FUNCTION_HEAD, function HR, within ORGANIZATION) and PROCUREMENT (ORG_FUNCTION_HEAD, function PROC, within ORGANIZATION) in parallel.
   - REQ_ROUTE_HEADCOUNT: LINE_MANAGER, BUDGET_OWNER, PEOPLE_TEAM.
   - REQ_ROUTE_AI_AGENT: LINE_MANAGER, BUDGET_OWNER, then TECHNOLOGY (function IT) and PROCUREMENT in parallel.
   Use the REAL function codes found in FR0 (item 5) if they differ from HR, PROC and IT, and say so in the report. Step settings: step_kind APPROVAL, mode SINGLE, actions APPROVE, REJECT, SEND_BACK, sla_hours 48, on_timeout REMIND. Process settings: resubmitMode RESUME_IF_UNCHANGED, materialFields ["routeCode","resources","durationMonths","totalMinor"], skipSelf, skipDuplicates, resolveAt SUBMIT, allowWithdraw UNTIL_FINAL, commentRequiredOn ["REJECT","SEND_BACK"], autoCloseDays read from the setting auto_close_days (as the existing process does).
   Bindings at priority 10 with the conditions of spec 7.1 (routeCode in L,E,X,I,S / in F / in AI). Leave REQ_LINE_STANDARD at priority 100.
   Run the engine's idempotent seed script. Run it twice; the second run changes nothing. Show the resulting process, step and binding rows.

2. BUDGET OWNER. In request-flow/routing/ (five-file pattern where needed) implement the resolver of spec 7.3 with parameterised SQL: walk up from the requester's unit; at each unit take active, non-deleted lines of the current fiscal year whose category expense_type matches the chosen route's funding class (use the real expense_type values from FR0 item 4; keep the mapping CAPEX/OPEX -> stored values in ONE place); collect distinct non-empty owner_user_id; exactly one -> that user; more than one -> ROUTE_UNRESOLVED "More than one budget owner in {unit}"; none -> go up; nothing found -> ROUTE_UNRESOLVED "No {OPEX} budget owner is set up for {unit}. Ask Finance to assign one." The error carries the step key and the unit name. Nothing is reserved or written to budget.*.

3. ADAPTER. Extend the REQUISITION_LINE adapter (do not touch the engine):
   - summarize: the summary of spec 7.2 (title, subtitle, amountMinor, currency AED, chips including "Advice overruled" when advice_decision is OVERRIDDEN). Refreshed after every revision.
   - onStepActivated: line status from the step (BUDGET_OWNER -> WITH_FINANCE, PEOPLE_TEAM -> WITH_HR, every other step -> WITH_APPROVER), header rollup per the E2E document.
   - onSentBack: line SENT_BACK, header SENT_BACK.
   - onCompleted(APPROVED): in the same transaction, line HANDED_OVER; header COMPLETED with approved_at; owner (R31: route default_owner_user_id, else the primary active head of owner_org_unit_id, else none) written to handler_user_id; positions (R32): one tbl_Requisition_Positions row per resource, position_no 1..n, status OPEN, line_id, created once only, none for route AI. Idempotent: calling it twice creates nothing new.
   - onCompleted(REJECTED, WITHDRAWN, EXPIRED): DECLINED, WITHDRAWN, AUTO_CLOSED, with the header rollup.
   - A subscriber on the outbox topic that carries the instance completion (use the real topic name from FR0 item 12) writes the in-app notification "New request assigned to you: {no}, {role}, {route name}, {n} people" to the owner (spec section 10). One notification per event per user. The requester must get exactly one "approved" notification (the engine's), not two.
   Visibility (R34): add handler_user_id = current user to the request visibility rule, for submitted requests only.

4. TESTS (add to the existing test suite): unit tests for the budget owner resolver with fixture units (one owner, two owners, none, owner above, OPEX versus CAPEX); integration tests for C1 to C9 of spec 12.5 using the real engine and fixture users: process chosen by route code, parallel stage, approve all, reject, hand-over writes (owner, positions, status), idempotency of onCompleted, one approved notification.
   Build the fixtures by EXTENDING the existing ZZ_E2E test world and its helpers (personas R1 to H, loginAs, asOf), or create them the same way if they are missing: an idempotent script that only touches rows with the prefix ZZ_E2E in the development database, plus the matching cleanup.

Report as FR2-report.md. Commit.
````

---

## FR3. Catalog, settings, brief reader, cost estimate

````
[HOUSE RULES]

TASK FR3: Spec sections 5.2 to 5.4, 9.1 (catalog), 9.5 (settings), 9.6 (layout).

1. SETTINGS. Add to the registry in code (src/modules/requisition/settings/settings.registry.ts) the six ADVICE settings of spec 9.5 with their defaults and ranges: advice_enabled (true), advice_cache_minutes (10, 0..120), advice_rate_per_minute (10, 1..60), advice_daily_limit_per_user (30, 1..500), advice_model_timeout_seconds (25, 5..60), advisor_display_name (FLEXIS, 2..20 chars). Do NOT seed rows in the database: a missing row means the default. Make sure the existing settings screen and API list them under group ADVICE and validate the ranges. Do not add approval_include_finance or min_justification_length to this flow.

2. CATALOG ENDPOINT. GET /requisition/request-catalog (permission REQUISITION_CREATE): active routes in display_order with all their facts; the nine questions in group order with their active options (code, label, hint, display order); the count bands (1; 2 to 5; 6 or more) with the limits (max_resources from settings, role 3..120, need 500); advisorName and adviceEnabled from settings. Cache-Control private, max-age 300. No route fact or label is written in code.

3. BRIEF FUNCTIONS (request-flow/brief/, pure functions with no database and no network, fully unit tested):
   a. extractFromText(role, need, options): rule-based per spec R7 to R9: for each question count option keyword hits (case-insensitive, whole words or phrases); the single best option is suggested, a tie suggests nothing; also a count ("3 developers", "two agents") and a duration ("about three months", "6 weeks", "18 months", "five days") turned into the DURATION band (up to 1 month, over 1 up to 3, over 3 up to 12, over 12); never touches the route in mind; returns the matched words. Input text is treated as plain data.
   b. estimateCost(resources, routeCode, durationOptionPlanningMonths, bandMonthlyMin, bandMonthlyMax) per R11 to R16 in integer fils with no floating point (parse DECIMAL strings to fils; multiply as integers or BigInt): route F uses 12 months, route AI returns not estimated, no band returns not estimated. Returns minMinor, maxMinor, months, estimated.
   c. buildBriefText(...) per the template of spec 5.4, with labels from the catalog.
   d. resolveLevelBand(levelOptionCode): reads masters.tbl_Request_Level_Bands (manual band first), else the linked job grade's salary_min and salary_max (missing salary_max uses salary_min), else none. This one is a repository function; keep the pure part separate.

4. TESTS: E1 (the demo text gives SURGE, WITHIN_DAYS, M1_3, BUSINESS_DEV, PROFESSIONAL and no HOURS), E2, E3, E4, E5 (under 50 ms for 500 characters), E6 of spec 12.2; S7, S8, S9, S10 of 12.4 for the cost function (band AED 10,000 to 15,000, 3 people, 3 months, route X -> 9000000 to 13500000 fils; route F uses 12 months; route AI not estimated; no band not estimated); a test that the brief text equals the template for the example in spec 5.4. Add property-style tests for the cost function (no float drift: 0.1 and 0.2 style values, large values).
   The level bands are empty after FR1; tests insert their own bands inside a transaction and roll back.

Report as FR3-report.md. Commit.
````

---

## FR4. Request backend: create, autosave, validate, detail, preview

````
[HOUSE RULES]

TASK FR4: Spec sections 4 (S3), 5.1, 8.3, 9.1, 9.3, 9.4, 11. Rules R1 to R6, R17.
Module: src/modules/requisition/request-flow/ with the five files; sub-folders brief/ (FR3) and routing/ (FR2) already exist. Where an endpoint of the same method and path already exists (FR0 item 19), EXTEND it: a request with a routeCode follows this spec, an older request keeps its old behaviour and its old tests still pass. REUSE the existing draft code from FR0 item 14 (numbering, version guard, retention, empty-draft purge, idempotency) rather than copying it; if reuse is not possible without touching the old create flow, wrap it and say so.

ENDPOINTS (all under /api/v1, JWT, the standard envelope and error filter, ids are UUID, plain-English messages that never contain SQL or column names)
1. POST /requisition/requests (REQUISITION_CREATE): creates a draft with number {request_no_prefix}-YYYY-NNNN, the requester's unit and current fiscal year, wizard_step 1, draft_expires_at from draft_retention_days. If the same user made an empty draft in the last 2 minutes, return that one instead. No unit -> 422 NO_ORG_UNIT.
2. GET /requisition/requests/:id: the request page payload: role, need, resources, preferred route, answers (factor, option code and label, source), brief text, chosen and recommended route, cost estimate, status label, advice summary (latest advice id, fit scores, stale flag), choice, approval summary when submitted, canEdit, canWithdraw, nextAction. Visibility: owner, current and past approvers, the owner after approval (handler_user_id), holders of REQUISITION_VIEW_ALL or APPROVAL_VIEW_ALL; a draft only to its owner; everything else 404 REQUEST_NOT_FOUND (the same answer for "not found" and "not yours").
3. PUT /requisition/requests/:id/draft (owner): partial autosave as spec 9.3. Absent field = unchanged, null = clear. factors is a list of {factorCode, optionCode or null, source USER or EXTRACTED}; each option must be an ACTIVE option of that question (422 OPTION_NOT_AVAILABLE); one row per question (replace). version guards it (409 DRAFT_VERSION_CONFLICT); returns the new version. Also keeps tbl_Requisitions.work_location equal to the LOCATION option code, number_of_positions equal to resources, and the line is NOT created here. A saved answer whose option was deactivated later is kept and reported by validate.
4. DELETE /requisition/requests/:id (owner, draft only): cascades factor values and advice.
5. POST /requisition/requests/:id/extract (owner): runs extractFromText on the posted role and need and returns the suggestions of spec 9.3. Writes NOTHING and calls no model.
6. POST /requisition/requests/:id/validate (owner): the list of missing or invalid items, each with its wizard step number (role 3..120 chars, resources 1..max_resources, required answers: BRAIN_TYPE, BRAIN_LEVEL, LOCATION, SPEED, HOURS, SITUATION, DURATION, COST; BRAIN_AREA optional; inactive options flagged).
7. GET /requisition/requests/:id/approval-preview?routeCode= (owner): the engine's read-only preview of the approvers for that route, using the budget owner resolver of FR2 for the context. If a step cannot be resolved, return the steps with the failing one marked and the plain-English reason (this is not an error response).

Every write checks ownership and status DRAFT (409 NOT_A_DRAFT otherwise, except where the spec says SENT_BACK). The need text is stored as text, never logged at info level.

TESTS: W1, W2 (server side), W4 (count bands), W6, W7, W8, W10 (extracted vs user source), V1, V2 (before approval parts) of spec 12.1 and 12.6; errors of spec 9.4 for this prompt's endpoints; a concurrency test (two tabs, version conflict); an authorisation test (user B gets 404 on user A's draft; an administrator also gets 404 on a draft).

Report as FR4-report.md. Commit.
````

---

## FR5. Advisor 🛑

````
[HOUSE RULES]

TASK FR5: THE ADVISOR. Spec section 6 and sections 9.1, 9.4, 9.5, 11. Rules R17 to R20. Tests A1 to A20.
Folder: request-flow/advice/ (five-file pattern), the normaliser as a pure file beside the advisor.

BUILD
1. Provider client: one small class that calls an OpenAI-compatible chat completions endpoint with a forced function call (tool_choice for recommend_contract_route), temperature 0.2, timeout from advice_model_timeout_seconds, using only ADVICE_PROVIDER, ADVICE_MODEL, ADVICE_BASE_URL, ADVICE_API_KEY from the environment. No SDK is required; use fetch. The key is never logged, never returned, never stored. Provider "stub" is allowed ONLY when NODE_ENV is test; it returns whatever the test sets. A missing key or provider (outside test) behaves as advice disabled.
2. Prompt builder: the system prompt "route-advice-1" and the function schema EXACTLY as spec 6.2. The enum of route codes is built from the active routes in the database at call time. The user message holds the request as a JSON object inside <manager_text> tags for the role and need, plus the answers (code and label), the count, the route in mind (code or null), and the route catalogue (code, name, funding class, spend type, cost model, start text, commitment text, description). NEVER include a requester, user, unit, employee or other request identifier (test A20).
3. Normaliser (pure, unit tested): the nine steps of spec 6.3 in order, returning the cleaned scores, the omitted routes, the dropped items, recommendationChanged, the reasons and the ranks. NULL score and NULL rank for an omitted route; never invent a number.
4. Service: check inputs (R17) -> input_hash (SHA-256 of the canonical JSON of role, need, resources, preferred route, the nine answers sorted by factor code, the prompt version and the sorted active route codes) -> cache lookup within advice_cache_minutes (same request, same hash, status OK -> return it with cached true, no call, no row, no limit used) -> per-user limits (advice_rate_per_minute and advice_daily_limit_per_user counted from tbl_Route_Advice including FAILED rows; 429 ADVICE_RATE_LIMITED with retryAfterSeconds) -> a per-request lock so two simultaneous calls make one model call and one row -> a global cap of 5 concurrent model calls -> call with ONE retry (after a short pause) on timeout, 429 or 5xx -> normalise -> in one transaction insert the tbl_Route_Advice row (run_no = max + 1 for the request) and one tbl_Route_Advice_Scores row for EVERY active route -> response of spec 9.3 with the headline built by the server (spec S5 wording) and facts from the route master. Failure paths store a FAILED row with error_code (TIMEOUT, PROVIDER_ERROR, MODEL_OUTPUT_INVALID) and answer 503 ADVICE_UNAVAILABLE with canChooseManually true; DISABLED stores no row.
5. Endpoints: POST /requisition/requests/:id/advice (owner, Idempotency-Key required; works on the SAVED request, so it first runs validate and returns 422 INCOMPLETE_REQUEST with the list), GET /requisition/requests/:id/advice (latest advice, stale flag = hash of the current saved input differs from the advice's input_hash). tbl_Route_Advice.input_json and output_json are stored but NEVER returned by any request endpoint (only the administrator audit read, if one exists; do not add one now).
6. Logging: ids and codes at info level; never the need text, the key or the model payload.

TESTS (all with the stub provider, no network): A1 to A20 of spec 12.3, each as its own test. A13 must assert on the CAPTURED outgoing payload. A19 needs two parallel calls. Add one OPTIONAL smoke test that calls the real provider only when ADVICE_API_KEY is present in the environment, prints only the status and the recommended route code, and is reported as NOT RUN otherwise.

REPORT FR5-report.md must include: the captured prompt and user message for the demo request with the need text shown (it is test data), the stub response, the stored rows (advice and 7 scores), the headline, and a table of A1 to A20 with the real test output. Also state which provider, model and base URL are configured WITHOUT printing the key. Commit. STOP.
````

---

## FR6. Submit, revision, resubmit, withdraw 🛑

````
[HOUSE RULES]

TASK FR6: Spec sections 5.6, 5.7, 7.2, 9.2, 9.3, 9.4. Rules R21 to R30. Tests S1 to S15, C10 to C14.
Precondition: FR2 and FR5 done. The paths /revision, /resubmit and /withdraw may already exist from the earlier end-to-end pack (FR0 item 19): extend those handlers so that a request with a routeCode follows this prompt and an old request (no routeCode) keeps its old behaviour. Do not register a second route for the same path.

1. POST /requisition/requests/:id/submit (owner, header Idempotency-Key required; body expectedVersion, adviceId or null, decision FOLLOW_ADVICE|KEEP_ASKED|CHOOSE_OTHER|NO_ADVICE, routeCode, reason or null up to 500) in ONE database transaction, in the order of spec 9.2:
   1) lock the header (UPDLOCK), caller must be the owner, status DRAFT, version equals expectedVersion;
   2) validate (all required answers, role, count, an active route) -> 422 INCOMPLETE_REQUEST or ROUTE_NOT_AVAILABLE;
   3) unless NO_ADVICE: the advice belongs to this request, is OK, and its input_hash equals the hash of the saved input NOW (else 409 ADVICE_STALE); the decision must agree with the advice (FOLLOW_ADVICE only when routeCode equals the recommended route; KEEP_ASKED only when routeCode equals the preferred route and differs from the recommended; otherwise CHOOSE_OTHER) - if the client's decision does not match, 422 INVALID_REQUEST;
   4) cost estimate (FR3) and job family from the Area option (null when unmapped);
   5) write the single line (line_no 1: resources, months, line_cost, max_salary, job_family_id, status DRAFT, budget_status UNALLOCATED) and the header fields (chosen, recommended, preferred, advice_decision, estimated_budget, salary_min and salary_max, brief_text frozen, draft_expires_at NULL, status SUBMITTED);
   6) resolve the budget owner (FR2) -> ROUTE_UNRESOLVED rolls everything back;
   7) insert the tbl_Route_Choices row (round_no 1);
   8) engine.submit with the line, the parent request, requester, unit, the context and summary of spec 7.2, using THIS transaction;
   9) header rollup, store submit_result under the idempotency key, commit.
   Replays with the same key return the stored result with the same status code. A different key on a submitted request -> 409 ALREADY_SUBMITTED. Advice rows stay when the transaction rolls back (they were committed earlier); the Route_Choices row does not.
   Response 201 as spec 9.3 (including the approval route).
2. POST /requisition/requests/:id/revision (owner, status SENT_BACK): reopens for editing; PUT /requisition/requests/:id/revision autosaves with a version check (409 REVISION_VERSION_CONFLICT). All answers, the role, the need and the count are editable (spec R26). Advice may be asked again (FR5 endpoint works on a SENT_BACK request).
3. POST /requisition/requests/:id/resubmit (owner, Idempotency-Key, same body as submit; status SENT_BACK): same nine steps; a new Route_Choices row with round_no + 1. Then:
   - the chosen route binds the SAME process as the running instance: call the engine's resubmit; RESUME_IF_UNCHANGED applies with the material fields of spec 5.7 (route, count, duration, estimate). Unchanged -> resumes at the step that sent it back; changed -> restarts from the first step, round 2 (C10, C11);
   - the chosen route binds a DIFFERENT process (R28, C12): withdraw the sent-back instance and engine.submit a new one in the SAME transaction; the old instance stays in the history; the new one starts at round 1.
4. POST /requisition/requests/:id/withdraw (owner, Idempotency-Key, body reason 3..500): only while the instance is ACTIVE or SENT_BACK and the last approver has not acted (409 CANNOT_WITHDRAW otherwise); uses the engine's withdraw; header and line follow through the adapter.
5. The nav and list payloads (GET /requisition/requests) gain routeCode, routeName, fundingClass, adviceDecision, fitPct (from the advice the choice used) and a route filter. Keep the existing fields.

TESTS: S1 to S15 and C10 to C14 of spec 12.4 and 12.5, one test each, plus: the replay test (same key twice returns the same body), the rollback test S12 (use a test flag or a failing stub of the engine call that exists only in test code), idempotent withdraw, two-tab race S14. Integration tests use the real database and the real engine; only the advisor is the stub.

REPORT FR6-report.md: a table of S1 to S15 and C10 to C14 with real output; the SQL of the submit transaction in order (from the repository file names and method names, not pasted secrets); a before and after of rows for S1 (header, line, choice, instance, task). Commit. STOP.
````

---

## FR7. Wizard, start page, route explorer

````
[HOUSE RULES]

TASK FR7: Spec section 4 (S1, S2, S3), rules R1 to R10, tests W1 to W12, U1.
Front end only; use the endpoints of FR3 and FR4. Folders: app/(app)/requests/{start,routes,new,[id]/edit} and components/request-flow/, lib/request-flow/ (types, api client, catalog hook). No colours outside globals.css tokens. If the video look (pale background, navy and teal, serif headings) is wanted, it comes later as a token change (open item 12); build the PATTERNS now.

1. START PAGE: hero "Expertise on demand" with the button New request; "From need to hire in four moves" (Tell us the need, Get advice, Track it live, Meet your hire; the last two carry the tag Coming soon and link nowhere); a strip of My open requests (up to 3, from the list API); the seven route cards.
2. ROUTE EXPLORER ("the allocation model"): seven cards from the catalog endpoint (letter, name, tagline, funding chip CAPEX or OPEX, start text, cost model, commitment). Button Start a request.
3. WIZARD (8 steps exactly as the table in spec section 4, S3): left rail on desktop, progress bar with the step name at 390 px. Back and Continue; Continue off until the step is valid, with a plain message saying what is missing. Cards are a radio group: arrow keys move, Space or Enter selects, focus visible, 44 px targets, nothing that works on hover only.
   - Step 1: role (3..120), need (500 with a counter and the hint not to type personal data), five example chips, how many people (1 / 2 to 5 / 6 or more with an exact-number box for the last two; a typed number moves the card to the right band), what did you have in mind (seven routes and Not sure). Live box "{advisorName} picked up from your description": calls /extract after the user pauses typing (debounce about 600 ms), shows the suggestions with the matched words, and each suggestion can be accepted with one click. Suggested answers carry the tag "Suggested from your description" until the manager clicks a card (even the same one), which makes it theirs (source USER). Never overwrite an answer the manager gave.
   - Steps 2 to 7: the questions and cards from the catalog (no labels in code), required rules as spec; Area optional.
   - Step 8 Review: the brief text (computed on the server or by the same template; do not duplicate the template, call the server) and six summary cards each with Edit that returns to its step and then back to Review; a list of missing items with links; the button Get {advisorName} advice (off until valid).
   - Autosave: debounce about 800 ms, PUT /draft with the version; indicator Saving..., Saved HH:MM, Couldn't save. Retrying; on 409 DRAFT_VERSION_CONFLICT reload the latest and tell the user plainly. Saves wizardStep so a refresh resumes at the same step with the same answers (W6). A deactivated option shows "No longer available" and blocks advice (W8).
   - Leaving: a draft stays; a Discard draft action calls DELETE after an in-page confirmation (no browser dialogs).
4. NAV: add New request and My requests (existing) under the requests entry; the badge arrives in FR10.
5. QUALITY: no console errors or warnings; keyboard path through all 8 steps; 390 px and 1440 px screenshots of every step saved under docs/reports/FR7-screens/ (no real personal data in them: use ZZ_E2E test data).

TESTS: Playwright tests for W1 to W12 and U1 (U1: route facts equal the database rows; a test that renames a route in the test database inside the test and sees the new name after reload, then restores it). Use the real backend and the real database; the advisor is not involved in this prompt.

Report as FR7-report.md. Commit.
````

---

## FR8. Analysing and advice screens

````
[HOUSE RULES]

TASK FR8: Spec section 4 (S4, S5, S5b), rules R17 to R21, tests A2 to A4, A15, A17, U2, U3, U4.
Use the advice and submit endpoints of FR5 and FR6 and the preview of FR4.

1. ANALYSING (S4): full-width "Reading your need" screen, shown for at least 2.5 s and until the call ends (up to the timeout). It is real: it ends when POST /advice returns. Six factors flow into the advisor core (animation); with reduced motion, a static message and a plain progress line. Uses a fresh Idempotency-Key per attempt.
2. ADVICE (S5): the server-built headline; the comparison card only when a route was asked and differs (two columns with fit and Starts in, Commitment, Budget from the route facts); "Why {route}" with the fit ring (the number is also written as text), funding and spend tag, 2 to 4 reasons, and the metrics strip (Time to start, Cost model, Commitment, Handled by with the name when there is one, else the team only); "How the seven routes compare" as a ranked list with fit bars and "Not scored" last for NULL scores; tapping a route shows it in the panel and the primary button becomes Go with {that route}; the optional note for approvers appears only while the selected route is not the recommended one (500 characters). Buttons: Go with {route}, Keep {asked route} anyway (only when asked differs), Edit request (back to Review). Decision mapping by rule R21 (FOLLOW_ADVICE, KEEP_ASKED, CHOOSE_OTHER). All numbers and texts come from the response; nothing typed in the front end.
3. WHO WILL APPROVE: under the buttons, from GET approval-preview for the SELECTED route; it changes when another route is tapped; if a step cannot be resolved the buttons are off and the line says what to fix (U4).
4. STALE: if the saved request changed after the advice (Edit request, then a change), the advice screen is not shown; the user is sent through Review and Get advice again (A15). On 409 ADVICE_STALE from submit, show a plain message and return to Review.
5. ADVICE UNAVAILABLE (S5b): for 503 (DISABLED, TIMEOUT, PROVIDER_ERROR, MODEL_OUTPUT_INVALID) and 429: a plain message, Try again (with the retry-after countdown for 429, off while counting), and Choose a route yourself: the seven routes with their facts and no scores; choosing one submits with decision NO_ADVICE (S4).
6. Submit: one click, disabled while pending (no double submit); success goes to /requests/{id} (FR9). Errors from spec 9.4 are shown in plain words; ROUTE_UNRESOLVED names the step and the unit.
7. QUALITY as FR7 (390 and 1440 screenshots of: analysing, advice with asked route differing, advice with asked route equal, advice with no route in mind, unavailable, rate limited).

TESTS: Playwright with the stub provider (set by the test through the test-only mechanism of FR5, not by editing code): A2, A3, A4, A15, A17 (setting advice_enabled false inside the test and restoring it), A16 (rate limit message), U2, U3 (ring, ranking, comparison and metrics equal the database rows), U4.

Report as FR8-report.md. Commit.
````

---

## FR9. Request page: routing, live, sent back 🛑

````
[HOUSE RULES]

TASK FR9: Spec section 4 (S6) and 5.7, 5.8. Tests U5, U6, U7, C7 to C9, C12, C13 from the screen side.
Page: app/(app)/requests/[id]. Data: GET /requisition/requests/:id and the engine's GET /approval/subjects/REQUISITION_LINE/{lineId}.

1. ROUTING PANEL: eyebrow "Built-in governance", title "Routing your request for approval". One row per stage from the engine route; steps of the same stage share a row (for example "People team and Procurement"). Each row: step name, a caption, who it is waiting on, status (Reviewing, Waiting, Approved, Not needed). Captions come from ONE small table in the front end keyed by step key (LINE_MANAGER "Confirms the need"; BUDGET_OWNER "OPEX budget check", and "CAPEX headcount check" when the chosen route is F; PEOPLE_TEAM and PROCUREMENT "Vendor and policy check"; TECHNOLOGY "Technology and vendor check"); a step with no entry shows no caption. Refresh every 10 s while the page is visible, stop when the instance has ended. Status is also written as text, not colour only.
2. LIVE: when the request is approved, the banner "{request no} Your request is live. {owner name} from {team} now owns it." with Track it, using handler_user_id and the route's owner team; if there is no owner, "Your request is live. The {team} team now owns it."
3. TRACKING PLACEHOLDER: the 6-step stepper Approved, Brief to vendors, Shortlist, Interviews, Contract, Hired. Only Approved is real: it lists each approver with the date and "{advisorName} advice logged: {route} at {fit}% fit" (and "Advice overruled" when so). The other five are greyed with "Next release" and are not links.
4. RIGHT RAIL: "Your {advisorName} contact" (the owner after approval; before approval the route's owner team) and the Activity timeline (engine events, advice run, route choice) in time order.
5. SENT BACK: banner with the approver's name and comment and the button Edit request, which calls POST /revision and opens the wizard at Review on the same request; after editing, the Review step offers Get advice again and the advice screen offers Resubmit (the same screens as submit, calling /resubmit). Show the round number.
6. WITHDRAW: secondary action while in approval or sent back, with an in-page confirmation and a reason box (3 to 500). Hidden when CANNOT_WITHDRAW would apply (use canWithdraw from the API).
7. END STATES: Rejected (rejecting step and comment), Withdrawn, Closed with no action. Draft opens the wizard instead.
8. APPROVER VIEW is FR10. Do not build it here.

TESTS (Playwright, real backend, real engine, fixture users with the ZZ_E2E prefix, advisor stub): U5, U6, U7; C7 (parallel stage), C8 (the live banner and owner after approval), C9 (reject), C12 (route changed on resubmit: history shows both instances), C13 (withdraw before and after the last approval) through the UI.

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

TESTS: U8; C15 (the approver's panel for each of the three processes); V2 (the owner after approval and an unassigned request visible to REQUISITION_VIEW_ALL); V3; notification texts and counts; list rendering of an old request.

Report as FR10-report.md. Commit.
````

---

## FR11. Test suites and integrity checker

````
[HOUSE RULES]

TASK FR11: COMPLETE AND ORGANISE THE TESTS. Spec section 12 is the checklist.

1. COVERAGE MATRIX: create docs/reports/FR11-coverage.md: every row ID of spec section 12 (W1 to W12, E1 to E6, A1 to A20, S1 to S15, C1 to C15, V1 to V3, U1 to U9) with the test file and test name that proves it, or NOT COVERED with the reason. Fill every gap that can be automated. The inherited draft, inbox, delegation, notification and integrity scenarios of REQUISITION-E2E-DRAFT-TO-HR.md must still pass: run that suite and show the result.
2. COMMANDS: add npm scripts (or the repository's equivalent) so a developer can run: unit tests, API integration tests, UI tests, and all of them; each exits non-zero on failure. Document the commands in docs/REQUISITION-FLOW-TESTING.md (no secrets in it).
3. FIXTURES: extend the existing ZZ_E2E world (personas R1 to H and helpers from the earlier pack) with one idempotent script that builds what this flow needs (units with a head, a budget owner per unit for OPEX and CAPEX, a unit with two owners, a unit with none, HR, procurement and technology heads, level bands for the four levels, a route owner for X) using only ZZ_E2E prefixed rows, and the matching cleanup that removes only those rows. Run each twice.
4. INTEGRITY CHECKER: a read-only SQL script docs/sql/requisition-flow-integrity-check.sql (and a test that runs it) that returns zero rows when everything is consistent and otherwise lists the problem. If the earlier pack already has an integrity checker (FR0 item 20), ADD these checks to it and keep its own (header status equals the rollup of the line, no rows in the legacy approvals table, events never updated) instead of making a second checker. The new checks:
   - a header COMPLETED with approved_at set but a line not HANDED_OVER, or an instance not APPROVED;
   - a SUBMITTED header without a line, a Route_Choices row, an instance, or a chosen_route_code;
   - advice_decision OVERRIDDEN with no recommended_route_code, or chosen equal to recommended;
   - positions count not equal to resources for an approved non-AI request, or any positions for route AI;
   - a Route_Advice OK row without exactly one score row for every route that was active at the time (compare score row count with the routes), or a score without a rank;
   - a Route_Choices row count different from the number of submits and resubmits for that request;
   - two active instances for one line;
   - factor values whose option is not active and whose request is submitted are allowed (history), but a DRAFT with a missing required answer after wizard_step 8 is reported as a warning.
5. SECRET SCAN: a script that searches the repository (code, docs, reports, test output, logs folder) for password-like and key-like strings and for the values of the environment variables named in the house rules (without printing the values; print only file and line). It must find nothing.
6. LINT: run the repository lint and the name rule; show the output.

Report as FR11-report.md with the real output of every command. Commit.
````

---

## FR12. Sign-off on a clean database 🛑

````
[HOUSE RULES]

TASK FR12: SIGN-OFF. Prove the whole flow on a clean state.

1. CLEAN STATE: run the cleanup script of FR11; confirm no ZZ_E2E rows remain; confirm the eight new tables hold only their seeds (7 routes, 9 questions, 42 options, 4 bands) plus whatever the user filled (list it). If the level bands are still empty, fill them with ZZ_E2E test values only inside the test fixtures, and say so.
2. THE VIDEO SCENARIO, end to end through the real UI with the advisor stub returning the video's figures (X 94, I 39, F 22, L 20, E 6, S 6, AI 6): a manager starts a request, writes "Business Developer" and the demo need text, picks 1 person and Full Time in mind, accepts the suggestions, answers the rest, reviews, gets advice ("You asked for Full Time. You actually need Seasonal."), goes with Seasonal; the request goes to the line manager, the budget owner, then people team and procurement; each approves through the real inbox; the request is live with an owner; positions exist. Take 390 and 1440 screenshots at: step 1, step 8, analysing, advice, routing (step 1 reviewing), routing (parallel stage), live. Then repeat with Keep Full Time anyway and show the headcount chain and the Advice overruled chip.
3. FAILURE PATHS through the UI: advice disabled; rate limit; a budget owner missing; reject; send back and resubmit with a changed route; withdraw.
4. RUN EVERYTHING: unit, API, UI, the inherited E2E suite, the integrity checker, the secret scan, lint. Paste the commands and the real summary lines. Anything not run is NOT RUN with the reason.
5. DATABASE REPORT: row counts of every new table and of the approval tables before and after; the result of the integrity check (must be empty).
6. FINAL TABLE: every ID of spec section 12 with PASS, FAIL or NOT RUN. No PASS without evidence.
7. DIFFERENCES AND OPEN ITEMS: a list of every difference from the spec found during the build, and the status of each open item of spec section 14 (decided, assumed, still open).

Write docs/reports/FR12-signoff.md. Commit. STOP. Do not delete the test data of the sign-off run; the user wants to look at it. Say exactly how to remove it (the cleanup script).
````
