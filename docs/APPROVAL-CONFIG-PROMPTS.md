# Approval configuration and requisition settings: prompts (20 Nov 2026)

Spec: `APPROVAL-CONFIG-AND-SETTINGS.md` (copy it to `oms-prod-dev/docs/` before AC0). SQL: `approval-config-07-drafts-and-settings.sql` (copy it to `oms-prod-dev/docs/sql/` so AC0 can read it; you run it, after AC0). Design canvas: "Approval Configuration Screens".

- **Back end: Antigravity**, prompts AC0 to AC5, in `oms-backend` (AC0 reads both checkouts). Paste: BACKEND RULES, then FAST TESTS, then the prompt.
- **Front end: Codex**, prompts UI1 to UI6, in `oms-prod-dev`. Paste: FRONTEND RULES, then the prompt. Codex has not seen any earlier prompt; its rules block is complete on its own.

These replace AH5 and AH6 of `APPROVALS-HUB-AND-ACTIONS.md`. They do not depend on MC1, AP1 or AP2, but C-2 and P-2 expect the revision 3 chain to be published (AP1); if AP1 has not run, those two tests compare with whatever is live and say so.

**25 Nov: AC0 is done and file 07 fits.** Run the **revised** `approval-config-07-drafts-and-settings.sql` (the escalation column is dropped), then AC1. Spec section 13 lists the changes from AC0 and wins over earlier sections. Paste FAST UI TESTS (below the frontend rules) into every Codex prompt.

## Order

| # | Who | Prompt | Needs | What |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Antigravity | AC0 🛑 | | Read-only audit. Send me the report |
| 2 | You | file 07 | AC0 says "File 07 fits: yes" | Draft columns, settings history, triggers |
| 3 | Antigravity | AC1 | file 07 | Requisition settings API |
| 4 | Codex | UI1 | AC1 | Requisition settings page (can run while AC2 runs) |
| 5 | Antigravity | AC2 | AC1 | Approval config: list, detail, catalog, lookups, sentences |
| 6 | Codex | UI2 | AC2 | Approvals list and the editor, read-only, with the route rail |
| 7 | Antigravity | AC3 | AC2 | Drafts: create, save, validate, discard; engine never reads a draft |
| 8 | Codex | UI3 | AC3 | Editing: step panel sentence builder, condition builder, autosave, add, move, remove |
| 9 | Antigravity | AC4 | AC3 | Test (preview) and changes / compare |
| 10 | Codex | UI4 | AC4 | Test panel |
| 11 | Antigravity | AC5 🛑 | AC4 | Publish, versions, restore, new process, bindings; end-to-end proof |
| 12 | Codex | UI5 | AC5 | Review and publish, History, Used for, Rules, New process |
| 13 | Codex | UI6 🛑 | UI5 | Accessibility, 390 px, full UI test run, clean-up |

Rows 4 and 5 can run at the same time; so can 6 and 7, 8 and 9, 10 and 11. Each Codex prompt needs only the back-end prompt named in "Needs".

---

## BACKEND RULES (Antigravity)

````
BACKEND RULES
1. Source of truth: oms-prod-dev/docs/APPROVAL-CONFIG-AND-SETTINGS.md. Section 6 is the API contract: field names, shapes, status codes and error codes are frozen. If the code or the database makes the contract impossible, STOP that item, write it under "Contract gaps" in the report with the exact reason, and continue with the rest. Never change the contract on your own: the front end is built by another agent against it.
2. NestJS, Controller -> Service -> Repository. Raw parameterised SQL in repository files only; each query written out in full, never assembled from fragments or concatenated. Follow NESTJS-STRUCTURE-SIMPLIFICATION.md: requisition settings stay in src/modules/requisition/settings/; approval configuration goes in src/modules/approval/config/ (controller, service, repository, dto, types, plus config.rules.ts for pure validation and config.texts.ts for sentences). Other modules only through their exported services.
3. Names: no prompt numbers (AC, UI), version words or "v2" in any file, class, table, column, route or test name. Allowed in commit messages and report titles only.
4. Money: integer fils on the wire, DECIMAL(18,2) in the database, no floating point on money.
5. The approval engine's RUNTIME behaviour must not change: how instances start, resolve, decide, time out and complete. Allowed engine changes, and only these: (a) an optional, additive adapter method describeContext(); (b) a status filter so that no runtime query can ever load a DRAFT version (AC3); (c) reusing the engine's preview and resolvers from the config service; (d) the existing publish code may be called or refactored so that there is ONE publish path. Anything else in the engine: STOP and tell me.
6. Credentials only from environment variables (E2E_ADMIN_USER, E2E_ADMIN_PASSWORD, E2E_PERSONA_PASSWORD, the DB_* settings, ALLOWED_DB_NAMES). Never write a password, key, token or invitation link into code, docs, reports, logs, test output or commits. Never sign a token in test code: log in through the API. Never print email addresses or employee numbers; users appear as displayName or code.
7. Database: DIEZ-BUILD-DB, a development database. You never create, alter or drop a table, column, constraint, index, view or trigger: the SQL files are mine and the user runs them. If the schema needs a change, stop and tell me. Data writes only through the application's services, a saved idempotent script with a restore that refuses to run unless DB_NAME() is in ALLOWED_DB_NAMES, or a test that cleans up after itself (rolled-back transaction, or its own ZZ_E2E rows removed in a finally block). Every data write is listed in the report.
8. Test data: everything a test creates has a code or name starting ZZ_E2E. The approval sandbox process ZZ_E2E_SANDBOX (subject REQUISITION_LINE, no active binding) is used by every test that edits or publishes, except U-2, which is the only test allowed to publish on the real "Requisition approval" process, and it publishes a revert immediately after (two versions with change notes starting "ZZ_E2E test:").
9. Tests: a feature is done when its spec section 7 tests exist and pass. Show the command and its summary line for every PASS. A test that cannot run is NOT RUN with the reason. A test with a mocked database is MOCKED and not evidence.
10. One commit per prompt: "approval-config: <prompt> <short title>". Do not push, do not amend.
11. Report: docs/reports/<prompt>-report.md, one page: what was built, files, a test table (PASS, FAIL, SLOW, NOT RUN, MOCKED), commands with trimmed output, Contract gaps, Differences, open questions, commit hash.
12. Type check (tsc --noEmit) at the start and the end: no new errors; zero errors in files you changed. State both counts.
13. HOW TO WORK: solve problems inside the item. Stop only for: a missing environment variable, the wrong database, a needed schema change, or a contract gap. Say which, and continue with the items that do not depend on it.
````

## FAST TESTS (Antigravity)

````
FAST TESTS (on top of the backend rules; where they differ, this block wins)
1. Write tests only for the IDs the prompt lists. One test per ID; two IDs with the same setup may share a test that names both.
2. Run only the test files you created or changed. Not whole folders.
3. Prefer service-level integration tests inside a rolled-back transaction. At most one full HTTP approval chain per prompt.
4. A test running longer than 2 minutes: stop it, report SLOW with what it waited for, move on.
5. A failing test: fix and re-run that test only (-t), not the file.
6. Report: one page; trim output to summary lines.
````

---

## AC0. Audit (read-only) 🛑

````
[BACKEND RULES]
[FAST TESTS]

TASK AC0: READ-ONLY AUDIT for oms-prod-dev/docs/APPROVAL-CONFIG-AND-SETTINGS.md. Change no code and no data. Read the whole spec first, then answer each point with file paths, line numbers and real query output (counts and codes only). "Not found" is an answer; a guess is not. Print DB_NAME() first.

1. FILE 07 FIT. For approval.tbl_Process_Definitions, tbl_Process_Versions, tbl_Step_Definitions, tbl_Process_Bindings and requisition.tbl_Requisition_Settings print every column (name, type, nullable, default), every CHECK and its definition, every unique key and index, every trigger. Then read oms-prod-dev/docs/sql/approval-config-07-drafts-and-settings.sql and answer: does every table and column it expects exist under that exact name; does any column it adds already exist under another name (for example who-changed or note columns); is there a CHECK on version_no that would refuse 0; do any rows today have status DRAFT (count per process). End this item with "File 07 fits: yes" or "File 07 fits: no, because ...".
2. WHO WRITES THE DEFINITION TABLES TODAY. Every code path (file, function, line) that inserts, updates or deletes rows of tbl_Process_Versions, tbl_Step_Definitions and tbl_Process_Bindings: the seed script, design.service.ts (BG0 found lines 93-300 publish version n+1), anything else. For each: does it ever UPDATE or DELETE a step of a PUBLISHED version, change settings_json or version_no of a PUBLISHED version, or change status other than DRAFT->PUBLISHED and PUBLISHED->RETIRED? (File 07's triggers will refuse those. If any path does, file 07 must not run yet: say so.)
3. WHO READS VERSIONS AT RUNTIME. Every engine query that loads a process version or its steps (start, resolve, activate, resubmit, preview, SLA job, inbox, route widget). For each: does it filter on status, or on a pinned process_version_id? List any that could pick up a DRAFT row.
4. RESOLVERS, CONDITIONS, PREVIEW. The registered resolver types (class, type code, config keys and their allowed values, e.g. ORG_HEAD level codes and the relative/absolute options; ORG_FUNCTION_HEAD function and within values; ROLE scope values; CONTEXT_USER and CONTEXT_USERS field). The condition evaluator: operators, depth limit, behaviour on an unknown field. The preview function: signature, whether it accepts a definition not stored in the database, whether it writes anything (show proof). How on_timeout ESCALATE finds its target today, if at all (the spec adds escalate_config; say whether the SLA job can use a target).
5. CONTEXT. The exact context snapshot the requisition adapter builds at submit (field names, types, an example with codes and amounts, nothing personal) and the function that builds it; can it be called for a draft or submitted request WITHOUT submitting (read-only)? Which fields are "material" today (settings_json.materialFields of the live process)?
6. CATALOG SOURCES. masters.tbl_Org_Unit_Types (code, name, depth); the distinct function codes on org units with names; active roles with holder counts; the subject types and which have an adapter.
7. LIVE PROCESSES. For every process: code, name, subject type, versions (number, status, published_at), steps of the live version (key, stage, name, kind, mode, resolver type and config, condition_json, actions, sla, on_timeout, on_unresolved), settings_json, bindings (priority, condition, dates, active), running instance counts per version. Is the revision 3 chain (spec 16 of the requisition flow) live?
8. PERMISSIONS. Do APPROVAL_DESIGN_VIEW, APPROVAL_DESIGN_MANAGE, REQUISITION_SETTINGS_VIEW, REQUISITION_SETTINGS_MANAGE exist in masters.tbl_Permissions, and which roles hold them? How a controller declares a permission (decorator name, file). Is there a persona (ZZ_E2E code) with only VIEW?
9. REQUISITION SETTINGS TODAY. The registry entries (key, group, type, default, min, max); the rows in the table (key, value, modified_date); the endpoints that exist (route, permission, response shape); every place in both checkouts that reads each key (file:line). Mark keys read by nothing. Confirm whether modified_by and the history table exist.
10. FRONT END TODAY (oms-prod-dev): the current approval viewer and settings pages (routes, files, line counts), the settings menu entries, the shared components that exist for: dialog/modal, toast, select, switch, segmented control, tabs, sticky save bar, table, breadcrumb; the theme tokens in globals.css (names only); how the front end calls the API (client file) and handles 401/403/409.

OUTPUT docs/reports/AC0-report.md with one section per item, then "File 07 fits", "Contract gaps" (each with the field or endpoint and why), "Risks", and "Safe to proceed to AC1 after file 07: yes or no". Commit only the report. STOP.
````
🛑 Send me the report. If file 07 needs a change I send a new version before you run it.

---

## AC1. Requisition settings API

````
[BACKEND RULES]
[FAST TESTS]

TASK AC1: REQUISITION SETTINGS (spec sections 3.8, 4, 6.1). First run a readiness check: file 07's columns and history table exist (the check query at the end of file 07); if not, STOP.

0. AFTER AC0 (spec section 13), do these first:
   a) Guards: GET /requisition/settings and history need REQUISITION_SETTINGS_VIEW; PUT needs REQUISITION_SETTINGS_MANAGE. These replace the current REQUISITION.CREATE guard. Create both permissions in item 6. Test that a requester without them gets 403 on PUT.
   b) Registry merge (corrects item 1): existing registry entries keep their current defaults and limits. Add the five keys the code reads but the registry lacks (max_months, min_justification_length, max_justification_length, deadline_amber_days, deadline_red_days) with section 4's values. Use the five groups of section 4. Print the final table.
   c) approval_include_finance: find every reader (file:line) and say what each does. If it only adds or skips the Finance step, which the live process now does with its budgetShortfallMinor condition, remove that reading code and retire the key (item 5). If it does anything else, keep the key and explain why in the report.
   d) Legacy seed scripts db/migrations/seed-process-req-flow-approval.sql, seed-process-req-line-standard.sql and lv1-leave-approval-setup.sql: add a guard at the top of each. When the process already has a PUBLISHED version, the script prints "This process is already published; change it through Approval settings" and stops without changing anything. Show each guard working once against the dev database (it must stop).
1. REGISTRY: rewrite src/modules/requisition/settings/settings.registry.ts to the table in spec section 4: group code, group name and description, key, label, help, type (INTEGER, DECIMAL, BOOLEAN, TEXT, ENUM), unit, min, max, step, pattern, options, default, dependsOn, note, and the cross rules with their sentences. Keep the existing defaults of the advice keys (print them). Remove approval_include_finance. Any key that AC0 found read by nothing: keep it and list it under open questions.
2. RULES: settings.rules.ts, pure functions: parse a raw value by type, validate one value (codes OUT_OF_RANGE, NOT_A_NUMBER, PATTERN, NOT_IN_LIST, UNKNOWN_KEY), validate the merged set (CROSS_RULE). Unit tests for each code (these are fast; they are not on the ID list but are required).
3. READ HELPER: one typed reader (getInt, getBool, getText, getDecimal) with a 30-second in-process cache cleared by a save. Replace every direct read of the settings table found in AC0 item 9 with it.
4. ENDPOINTS exactly as spec 6.1: GET /requisition/settings, PUT /requisition/settings, GET /requisition/settings/history. revision = the hex of MAX(row_ver) over the table ("0x" + 16 hex digits; an empty table gives "0x0000000000000000"). PUT order: check reason (400 REASON_REQUIRED), lock all rows WITH (UPDLOCK, HOLDLOCK) and recompute the revision (409 SETTINGS_CHANGED), validate all (422 SETTINGS_INVALID with every error), drop unchanged values, then in ONE transaction upsert each row (value, modified_date, modified_by) and insert one history row per change with one batch_id and the reason. Return the fresh GET plus saved[]. canManage from the caller's permissions. links: the processId of the process whose active binding covers REQUISITION (lowest priority number), as /app/settings/approvals/<processId>; omit when none. lastChange from the newest history row.
5. RETIRE SCRIPT: scripts/settings/retire-approval-include-finance (idempotent, ALLOWED_DB_NAMES guard, restore script): if the row exists, insert a history row (old value, new value NULL, reason "Retired: Finance is set in Approvals", changed_by NULL) and delete the row. Run it twice; show both outputs.
6. PERMISSIONS (data): if REQUISITION_SETTINGS_VIEW / _MANAGE or APPROVAL_DESIGN_VIEW / _MANAGE are missing, add them with the project's permission seed pattern and grant all four to the administrator role. Create a test persona ZZ_E2E_CFG_VIEWER (through the existing persona seed, password from E2E_PERSONA_PASSWORD) holding only the two VIEW permissions. List every row written.
7. TESTS: S-1 to S-6 (spec 7).

Report as the rules say; include the final registry as a table (key, group, type, default, min, max) and the real JSON of GET (values only, no user names).
````

---

## AC2. Approval config: reading, catalog, sentences

````
[BACKEND RULES]
[FAST TESTS]

TASK AC2: APPROVAL CONFIGURATION, READ SIDE (spec sections 5.4, 6.2, 13). Module src/modules/approval/config/. Use the engine's real codes everywhere (spec 13): subject types with an adapter (REQUISITION_LINE, LEAVE_REQUEST); ORG_HEAD levels = active unit types; ORG_FUNCTION_HEAD within = ORGANIZATION or a unit type; ROLE scope = ORGANIZATION, UNIT, GLOBAL. Function names (CON, FIN, HR, IT) come from a small map in config.texts.ts. ESCALATE is offered as 'pass it to the head of the unit above'; it has no target.

1. ADAPTER: add the optional describeContext(): ContextField[] to the adapter interface (additive; adapters without it return []). Implement it in the requisition LINE adapter with exactly the snapshot fields AC0 listed (spec 13; ids not offered), and in the leave request adapter if its snapshot is simple (else return [] and say so): path, label, shortLabel, type (MONEY, NUMBER, TEXT, ENUM, BOOLEAN, DATE, USER, USER_LIST), options for ENUM read from the masters (route codes from masters.tbl_Contract_Routes, funding types from the code's single list), example value, material flag, userField flag. requesterUnitId-like technical ids are declared with offerInBuilder false and are not returned to the front end.
2. CATALOG: GET /approval/config/catalog?subjectType= as spec 6.2: resolverTypes from the engine's resolver registry with plain labels and parameter kinds (the labels are in config.texts.ts, one place), orgLevels, functions, scopes, roles with holder counts, fields, operators per type with labels, actions, modes, onTimeout (leave ESCALATE out if AC0 item 4 says the SLA job cannot use a target), onUnresolved, settingsOptions, subjectTypes. Use the engine's real codes; print the real catalog JSON in the report (codes only).
3. SENTENCES: config.texts.ts makes every sentence the front end shows: who (spec 2.5 table), mode, condition (full and short), time limit, unresolved, binding summaries, the usedFor summary ("All 7 routes" when the binding is unconditional and the subject is REQUISITION: count the active routes in masters.tbl_Contract_Routes; otherwise the condition sentence). Money in sentences as "AED 37,000" (no decimals when whole). Unit test the sentences for every resolver type and every operator.
4. MAPPING: one mapper between database rows and the contract's Definition (steps from tbl_Step_Definitions incl. resolver_config, condition_json, allowed_actions CSV, fallback_config, escalate_config; settings from settings_json; bindings from tbl_Process_Bindings for live, from draft_bindings_json for a draft). Round-trip unit test: rows -> Definition -> rows gives the same values.
5. ENDPOINTS exactly as spec 6.2: GET /approval/config/processes, GET /approval/config/processes/:processId (draft part returns null until AC3), GET /approval/config/lookup/users, GET /approval/config/lookup/subjects. Permission APPROVAL_DESIGN_VIEW. runningCount and runningByVersion from approval.tbl_Instances with an active status. routePills from the live version (or the draft for a never-published process). canManage from the caller.
6. SANDBOX FIXTURE: scripts/approval/sandbox (idempotent, ALLOWED_DB_NAMES guard, restore): creates process ZZ_E2E_SANDBOX ("ZZ_E2E Approval sandbox", subject REQUISITION_LINE) with one PUBLISHED version 1 copied from the live requisition process's steps and settings, and NO binding. Run it twice.
7. TESTS: C-1, C-2 (spec 7), plus the unit tests of items 3 and 4.

Report the real responses of the list and the detail for the requisition process (codes and sentences; user names replaced by "<name>").
````

---

## AC3. Drafts

````
[BACKEND RULES]
[FAST TESTS]

TASK AC3: DRAFTS (spec 5.1, 5.3, 6.3 draft endpoints except preview, changes and publish).

1. ENGINE GUARD: AC0 found every runtime query already safe. The two old viewer endpoints, hub.service getProcessVersions and getProcessVersion, get a status <> 'DRAFT' filter so version 0 is never served there. Show the diff. Test D-4.
2. CREATE: POST /approval/config/processes/:id/draft as spec 6.3 (fromVersionNo null = live; existing draft returned with existing true; DRAFT_EXISTS / replace). The draft is a tbl_Process_Versions row with status DRAFT, version_no 0, based_on_version_no, draft_revision 1, settings_json copied, draft_bindings_json = the process's current bindings, created_by, modified_by, modified_at; step rows copied. One transaction.
3. SAVE: PUT .../draft {revision, definition}. Shape check (400 DEFINITION_MALFORMED for wrong types or missing keys only). Lock the draft row; revision check (409 DRAFT_CHANGED with current revision and modifiedBy). Normalise: renumber stages 1..n keeping order; generate stepKey for steps without one from the name (upper case, underscores, unique by suffix _2, _3). Replace the draft's step rows (delete draft steps, insert), update settings_json and draft_bindings_json, draft_revision + 1, modified_by, modified_at. Return revision, definition (normalised), texts, validation.
4. VALIDATION: config.rules.ts with E1 to E13 and W1 to W5 of spec 5.3, as pure functions over (definition, catalog, live definition, other processes' bindings). Messages in plain words, one per issue, with stepKey, bindingIndex and path. Unit tests: one per code, both the failing and the passing case.
5. DISCARD: DELETE .../draft?revision= (409 on stale). Deletes the draft version row (steps cascade). Never touches another row.
6. DETAIL: GET /approval/config/processes/:id now returns the draft with texts and validation.
7. TESTS: D-1, D-2, D-3, D-4, D-5 (D-5: in a rolled-back transaction, UPDATE a step of the PUBLISHED version of ZZ_E2E_SANDBOX and show error 55911). All draft tests use ZZ_E2E_SANDBOX and discard their draft in a finally block.
````

---

## AC4. Test (preview) and changes

````
[BACKEND RULES]
[FAST TESTS]

TASK AC4: PREVIEW AND CHANGES (spec 3.3, 6.3 preview and changes, 6.4 compare).

1. PREVIEW: POST .../draft/preview and POST .../versions/:n/preview as spec 6.3. Use the engine's own preview and resolvers (AC0 item 4) with the given or stored definition held in memory; never insert a draft, instance, task or outbox row. SUBJECT: AC0 found no read-only builder. Extract a pure buildApprovalContext(requestId, em?) from the submit path in request-flow.service.ts (persistSubmission, submitRequest, resubmitRequest), so submit, resubmit and preview all use it. Submit behaviour must not change: run the existing submit and resubmit test files once and print their summary lines. Preview never writes. Build preview on the existing read-only ApprovalSettingsService.previewProcess and routeBuilder; do not write a second route builder. CONTEXT: validate the given values against the catalog field types (422 SAMPLE_INVALID per field); requester from requesterUserId. Apply skipSelf and skipDuplicates as the engine does. Each step gets status, approvers (max 5) and approverCount, reason and consequence sentences from config.texts.ts. summary and wouldBlock. Mask nothing else; never return emails.
2. CHANGES: GET .../draft/changes and GET .../compare?from=&to= (to may be "draft"). One diff function over two Definitions: steps matched by stepKey (ADDED, REMOVED, CHANGED per field, MOVED when stageNo or position changes), settings per key (area RULES), bindings matched by bindingId, new ones by index (area USED_FOR). Each item gets its sentence. impact: newVersionNo = live + 1, running counts per version. Unit tests for every kind.
3. TESTS: P-1, P-2, P-3, P-4, X-1, X-2. P-3 counts the rows of every approval runtime table and the definition tables before and after five previews. P-4 uses a ZZ_E2E unit with no head (create it in the test through the fixture helper and remove it in finally, or use one the fixtures already have; say which).
````

---

## AC5. Publish, versions, restore, new process 🛑

````
[BACKEND RULES]
[FAST TESTS]

TASK AC5: PUBLISH AND VERSIONS (spec 5.2, 6.3 publish and create, 6.4).

1. PUBLISH: POST .../draft/publish exactly as spec 5.2, ONE publish path: the existing ApprovalSettingsService.createProcessVersion (design.service.ts 106-438, behind POST /approval/processes/:id/versions) and the draft publish must end up calling one shared function that turns a definition into version live+1 and retires the old one. Keep the old endpoint working, now built on the shared function, until UI6 removes its last caller. Prove both with one test each. Steps 1 to 8 of 5.2 in one SERIALIZABLE transaction. change_summary_json = the Changes items. Errors 409 DRAFT_CHANGED, 409 LIVE_CHANGED, 422 DRAFT_INVALID, 400 CHANGE_NOTE_REQUIRED, 422 NO_CHANGES.
2. VERSIONS: GET .../versions, GET .../versions/:n, restore through POST .../draft with fromVersionNo (and replace).
3. NEW PROCESS: POST /approval/config/processes (409 PROCESS_CODE_TAKEN), creating the process and an empty draft (no steps; validation reports E1).
4. PERMISSIONS: every write route requires APPROVAL_DESIGN_MANAGE; test U-5 with ZZ_E2E_CFG_VIEWER.
5. TESTS: U-1, U-3, U-4, U-5 on ZZ_E2E_SANDBOX; U-2 is the one HTTP chain: submit a ZZ_E2E requisition (instance on live version n), then through the API create a draft of "Requisition approval" changing only the HR step's SLA hours, publish it (note "ZZ_E2E test: SLA change"), approve the running request to completion and show its instance kept version n; submit a second ZZ_E2E request and show it is on n+1; then publish a revert draft (note "ZZ_E2E test: revert") and withdraw or complete the second request; finally remove both test requests with the earlier pack's cleanup helper. Print the version numbers at each step.
6. REGRESSION, once: run the approval engine's existing test files and the requisition submit/approval test files once each and print their summary lines (this is the one full run of this series).
7. Write docs/api/approval-config.http (or the project's equivalent) with one example call per endpoint, using variables for the token (never a real one), so the front-end agent can try each call.

Report: also list every endpoint of spec 6 with "built, matches the contract" or the gap. STOP.
````
🛑 Send me the report before UI5.

---

## FRONTEND RULES (Codex)

````
FRONTEND RULES (read all of this before you start)
PROJECT. DIEZ Outsource Management System (OMS). Next.js app in this repository (oms-prod-dev). The back end is a separate NestJS service (oms-backend) built by another agent; you do not change it. Spec: docs/APPROVAL-CONFIG-AND-SETTINGS.md. Sections 2 and 3 are the design and behaviour; section 6 is the API contract you code against; section 7 lists the test IDs. Read the spec fully before the first prompt and re-read the sections each prompt names.

1. The contract is fixed. Type it once in lib/approval-config/types.ts and lib/requisition-settings/types.ts from section 6, and call it through one client file per area that uses the app's existing API client (find it; do not add a second HTTP layer). If the running back end answers differently from section 6, do not adapt the UI to the difference: write it under "Contract gaps" in your report with the request and the real response (no tokens), and continue with what works.
2. Server sentences: every sentence about a route, step, condition, binding or change comes from the API (texts, sentence, reason, summary fields). Never compose them in the browser. Labels of controls come from the catalog. The only copy you write is the fixed UI copy in spec section 2.5 and section 3 (use it word for word).
3. No mock data in the app, no placeholder people, no hard-coded steps, routes, roles, functions or settings. Tests may use ZZ_E2E codes.
4. Theme: colours, spacing, radius and fonts only from the existing tokens in globals.css (and the existing Tailwind or CSS setup that uses them). No new colours, no hex values, no inline colour styles. Reuse the existing components (dialog, toast, select, switch, tabs, table, breadcrumb, buttons); list which you reused in the report. Build a new shared component only when none exists, in the existing components folder, and say so.
5. Accessibility: every control at least 44 px high and wide; colour is never the only signal (chips have words, conditional steps have a dashed outline and a written condition); all of it works by keyboard with visible focus; dialogs trap focus and return it to the trigger; Escape closes dialogs that have no unsaved input (and asks when they do); live regions announce "Draft saved", test results and save results; respect prefers-reduced-motion (no animation then). Works at 390 px and 1440 px with no horizontal page scroll (wide tables scroll inside their own box).
6. Words: sentence case, no all-caps labels, no labels above headings. One action keeps one name (Publish -> "Published"; Save -> "Saved").
7. Credentials only from environment variables: E2E_ADMIN_USER, E2E_ADMIN_PASSWORD (administrator), E2E_PERSONA_PASSWORD (the viewer persona ZZ_E2E_CFG_VIEWER), and the API base URL variable the project already uses (find it; also E2E_API_BASE_URL if Playwright needs it). Never write a password, token or link with a token into code, tests, screenshots, reports or commits. Log in through the API in test setup; never sign a token.
8. Tests: Playwright, Chromium, 1440 px unless the prompt says 390 px. Set data up through the API (never click through other screens to prepare data). Approval tests use only the process ZZ_E2E_SANDBOX: find it through GET /approval/config/processes; if it is missing, create it through POST /approval/config/processes with code ZZ_E2E_SANDBOX, name "ZZ_E2E Approval sandbox", subjectType REQUISITION_LINE, and give it a step through the draft API and publish it. Discard any draft it has before and after each test (finally). Settings tests read the current values first and put them back after (one PUT with reason "ZZ_E2E test: restore"). Write tests only for the IDs a prompt lists; run only your new or changed test files; a test that runs over 2 minutes is SLOW, stop it and move on; on failure re-run only that test. At most 4 screenshots per prompt, saved under docs/evidence/approval-config/, only those named.
9. Before you change anything and at the end: the project's type check and lint for the files you changed (zero errors in those files; state the before and after totals).
10. One git commit per prompt: "approval-config-ui: <prompt> <short title>". Do not push, do not amend. No prompt numbers in file, component, route or test names.
11. Report docs/reports/<prompt>-report.md, one page: what was built, files, components reused, a test table (PASS, FAIL, SLOW, NOT RUN), commands with summary lines, Contract gaps, Differences from the spec, open questions, commit hash.
12. HOW TO WORK: solve problems inside the item. Stop only for a missing environment variable, a back end that is not running (say what you tried), or a contract gap that blocks the item; continue with the other items.
````

## FAST UI TESTS (Codex)

````
FAST UI TESTS (wins over anything else about tests, including rule 8 of the frontend rules)
Budget: the whole test step of a prompt takes at most 10 minutes. Code first, tests last.
1. One Playwright spec file per prompt, at most 2 tests (the IDs the prompt lists; merge where setup is shared; any other listed ID moves to UI6).
2. Run exactly: npx playwright test <that file> --project=chromium --workers=1 --retries=0 --trace=off --reporter=line. Never the whole suite.
3. Reuse one running dev server (reuseExistingServer true); open each tested page once first so it compiles.
4. Log in once through the API in global setup; save storageState and reuse it.
5. Data through the API in beforeAll; no waitForTimeout above 500 ms; wait for roles, text or responses. 15 s per expect, 60 s per test; over that is SLOW.
6. On failure re-run only that test with -g, at most twice, then FAIL and move on.
7. At most 2 screenshots, inside the tests. Lint only changed files; tsc once at the end.
8. Accessibility and 390 px checks only in UI6 (UI6 runs the whole series once, 20-minute budget). Over budget: commit, report what ran.
````

---

## UI1. Requisition settings page (needs AC1)

````
[FRONTEND RULES]

TASK UI1: REQUISITION SETTINGS PAGE. Spec 2.4 (settings layout), 2.5 (words), 3.8, 4, 6.1. Canvas artboards 6 and 7 show the look.

1. The existing page is /app/settings/requisitions (app/app/settings/requisitions/page.tsx, 1,314 lines). Keep the route and rebuild the page. Reuse components/ui/ApprovalSaveBar.tsx for the save bar if it fits. Remove dead components it leaves behind and list them.
2. Types and client for GET, PUT and history (6.1).
3. Page: breadcrumb, title, intro with "Last changed …", View history button; the link panel to Approvals from links[]; group navigation (anchors, "n changed" per group; on 390 px it becomes a select at the top); one panel per group; one row per item: label, help, note, control by type (number with unit, switch with On/Off text, select, text), "Default x", "Changed, was y" with Undo, "Reset to default" when the saved value is not the default; dependent rows disabled with the note "Used only when <label of the parent> is on." Client checks of min, max, pattern for instant messages; the server's 422 messages shown on the rows.
4. Save bar (sticky, only when dirty), review dialog (Setting / Now / New, reason 3 to 300 with counter, "Save n changes"), toast "Settings saved.", 409 handling exactly as 3.8 (reload, re-apply the user's edits, show the sentence), leave-page guard.
5. History dialog: filter by setting, pages of 20, each save with date, who, reason and its changes.
6. Read-only when canManage is false.
7. TESTS: F-1, F-2, F-3 (spec 7). Screenshots: settings with two changes and one error (1440 px), the review dialog, the history dialog, the page at 390 px.
````

---

## UI2. Approvals list and read-only editor (needs AC2)

````
[FRONTEND RULES]

TASK UI2: APPROVALS LIST AND THE ROUTE RAIL. Spec 2.2 (the rail), 2.4, 3.1, 3.2 (read-only parts), 6.2. Canvas artboards 1, 2, 3.

1. The current pages are /app/settings/approvals (page.tsx plus components/approval/settings/*, 9 files, 2,625 lines, built by the earlier AH6). Replace them: the new home is /app/settings/approvals (list) and /app/settings/approvals/[processId] with ?tab=route|used-for|rules|history and ?step=<stepKey>. Redirect the old viewer routes there; remove dead code and list it. Add or move the menu entry under Settings, shown with APPROVAL_DESIGN_VIEW (use the app's existing permission check).
2. Types (Definition, Texts, Validation, Changes, catalog, preview) and the client for all of section 6.2 now, plus stubs typed for 6.3 and 6.4 that later prompts fill.
3. RouteRail component: built exactly as spec 2.2 from Definition + Texts: start node, numbered stops, parallel steps side by side under "Step n · these run at the same time", conditional steps with a dashed outline and the conditionShort chip, selected step outlined, a warning chip per step with errors (later), "+ Add a step here" points (hidden when read-only), end node. It is an ordered list; each step is a button (aria-pressed for the selected one). A compact variant (pills) for the list page. Unit tests of the component with a fixture Definition are allowed (component tests only; no fake API in the app).
4. List page as 3.1 (table with pills, dashed pill = conditional, the legend sentence under the table). "New approval process" button shown only with canManage; it is wired in UI5.
5. Editor page in read-only mode: header (title, status line "Live now: version n, published …"), tabs, the rail, and the step panel showing the selected step's sentences as text (no controls yet), and the banner "This is the live route. To change it, start a draft." with "Edit route" (wired in UI3, hidden without canManage). Layout at 1440 px: rail 400 px, step panel, and an empty slot for the test panel (UI4). At 390 px: stacked; selecting a step opens the step panel as a full-screen dialog.
6. TESTS: F-4, plus F-10 for the read-only editor (390 px). Screenshots: list (1440), editor read-only with Finance selected (1440), editor at 390 px.
````

---

## UI3. Editing the route (needs AC3)

````
[FRONTEND RULES]

TASK UI3: EDIT THE ROUTE IN A DRAFT. Spec 3.2 in full, 6.3 (create, save, discard), 5.3 (what the validation codes mean).

1. Edit route -> POST draft (toast "Draft started from version n."). The page now holds the draft Definition in one state store for the editor; the header shows "Editing a draft", the save status, "Discard draft" (confirm dialog, DELETE with revision) and "Review and publish (n changes)" (n from the last save's validation is not enough: call GET draft/changes after each successful save; the button opens a placeholder that UI5 replaces).
2. AUTOSAVE: 1.5 s after the last change, on tab change, on step change and before leaving the page: PUT with the revision; one request in flight, queue the latest; on success replace the draft with the returned normalised definition, texts and validation (keep the selected step by stepKey); status line "Draft saved hh:mm" / "Saving…" / "Not saved: <message>. Retry"; on 409 DRAFT_CHANGED show the sentence from 2.5 with "Reload draft". Announce status changes in a polite live region.
3. STEP PANEL with controls, sentence style as the canvas artboard 2: name; Who approves (kind of approver from catalog.resolverTypes, then one control per param by kind: ORG_LEVEL, FUNCTION, SCOPE, ROLE as selects from the catalog; USER as a search box over lookup/users with 2+ characters; FIELD as a select of catalog fields with userField true); How many must agree (segmented, plus a number 2 to 20 for "A number of them"); When this step runs (Always / Only when…, the condition builder: all/any select, rule rows [fact][comparison][value] by field type, MONEY typed in AED and stored in fils, ENUM single or multi select for in/nin, "+ Add a rule" up to 10, "+ Add a group" one level deep, remove buttons with aria-labels; a stored condition deeper than the builder shows its text read-only with "Replace with a simpler rule"); "In words:" with texts.steps[key].condition; What the approver can do (checkboxes from catalog.actions, Approve locked for approval steps; hidden for INFORM); Time limit; If nobody can be found (with the fallback sentence builder for FALLBACK; ESCALATE has no target and reads 'pass it to the head of the unit above'); step kind switch "Decides" / "Only told" (APPROVAL / INFORM).
4. ROUTE CHANGES: "+ Add a step here" (new stop) and "Add beside" in each stop's menu (parallel step), with the defaults of 3.2; Move dialog (list of destinations as radio buttons); Remove step with confirm, disabled for the last approval step with the reason as visible text.
5. ERRORS: validation errors shown as a warning chip in the rail (words, not colour) and next to the field in the panel (by path); warnings shown in a quiet list at the top of the step panel.
6. TESTS: F-5, F-6 (without the test panel part: check the rail and the "In words" sentence), F-9 (keyboard: select a step, change who approves, move it, open and close the discard dialog). Screenshots: Finance selected with the condition builder (1440), the Move dialog.
````

---

## UI4. Test panel (needs AC4)

````
[FRONTEND RULES]

TASK UI4: TEST THIS ROUTE. Spec 3.3, 6.3 preview.

1. Panel beside the step panel at 1440 px (340 px), under it from 1024 to 1279 px, and a "Test this route" button that opens it as a full-screen dialog at 390 px.
2. Modes: "A real request" (search lookup/subjects, 3+ characters, pick one) and "Describe one" (requester picker defaulting to me; one input per catalog field used by the draft's conditions and resolvers, typed by field type, default from example; "Show all facts" reveals the rest).
3. Run test: POST draft/preview with the CURRENT unsaved definition in the body (or versions/:n/preview when viewing a published version). Show summary, then one row per step: number, name, status chip in words (Asks n, Only told, Skipped, Nobody found), approvers (max 5 names, then "and n more"), reason, consequence. Mark the result stale ("The draft changed since this test. Run again.") after any edit. Keep the last result per process in sessionStorage (wrapped in try/catch) so the publish dialog can show "Tested" (UI5).
4. In the step panel under Who approves: "For the sample on the right this finds n people." when a fresh result exists.
5. TESTS: F-6 in full (the test panel shows Finance as Asks and as Skipped when the shortfall changes between 37,000 and 0 on the sandbox draft that has the Finance-like conditional step). Screenshots: the panel with a result (1440), the panel at 390 px.
````

---

## UI5. Publish, history, used for, rules, new process (needs AC5)

````
[FRONTEND RULES]

TASK UI5: Spec 3.4, 3.5, 3.6, 3.7, 3.1 (new process), 6.3 publish, 6.4.

1. REVIEW AND PUBLISH dialog (large modal, 760 px; full screen at 390 px) as 3.4 and canvas artboard 4: problems first (links that close the dialog and select the step), changes with word chips, who this affects, Tested / "You haven't tested this draft.", change note 3 to 300 with counter, "Publish version n". Errors: 409 DRAFT_CHANGED and LIVE_CHANGED with the 2.5 sentences and their buttons; 422 DRAFT_INVALID re-renders the problems; 422 NO_CHANGES as "Nothing to publish: the draft is the same as version n." After success: toast "Version n published.", editor shows the live version read-only.
2. HISTORY tab as 3.7: table, View (read-only editor of that version with the banner), Compare (dialog, two selects, change sentences), Restore into a draft (confirm sentences of 3.7).
3. USED FOR tab as 3.5: binding rows as sentences, add/edit dialog with the condition builder of UI3 (shared component), priority, from/until dates, on/off switch, warnings W1 and W5 shown under the list. Edits change the draft (bindings in Definition) and autosave like steps.
4. RULES tab as 3.6 and canvas artboard 5: radio cards for resubmit mode, important-changes chips with an edit dialog (fields with material true), switches, segmented "Find approvers", number for auto-close days, select for withdraw, checkboxes for comment required. Edits change the draft and autosave.
5. NEW APPROVAL PROCESS dialog on the list page: name, what it approves (catalog.subjectTypes with hasAdapter), description, code generated from the name and shown editable; on success open the editor on the new draft.
6. TESTS: F-7, F-8, F-11. Screenshots: the publish dialog (1440), History with compare open, Rules tab.
````

---

## UI6. Finish: accessibility, 390 px, full run 🛑

````
[FRONTEND RULES]

TASK UI6: FINISH.
1. Run an automated accessibility check (axe through Playwright, if the project has it or it installs with one dev dependency; say which) on: settings page, list, editor (route tab with a draft), publish dialog, history. Fix every serious or critical issue; list the rest.
2. Check every screen at 390 px and 1440 px for horizontal page scroll (document.scrollingElement.scrollWidth equals the viewport width) and fix any.
3. prefers-reduced-motion: confirm no animation runs with it set.
4. Run every test file this series created (F-1 to F-11) once, in full, and print each summary line. Then run the project's existing UI test files that touch settings or approvals once and print their summary lines.
5. Remove any leftover old approval viewer or settings components, dead routes and unused types; the type check and lint at zero errors for every file this series touched.
6. Report with: a table of F-1 to F-11, the accessibility results, a screenshot list, Contract gaps still open. STOP.
````
🛑 Send me the UI6 report and the AC5 report together; I check both against the spec.

---

## What to tell me after each step

AC0 report → I confirm or change file 07 → you run it → AC1 and onwards. If an agent writes a "Contract gap", send me the report: I change spec section 6 and the matching prompts for both agents, so the two never drift apart.