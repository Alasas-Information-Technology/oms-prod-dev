# Requisition end to end: draft to HR approval (21 Oct 2026)

Inputs: the final schema reference `7a9ca420-readme.md` (107 tables, 12 schemas), `REQUISITION-BACKEND-API.md` (create flow), `REQUISITION-LIST-API.md`, `APPROVAL-ENGINE-DESIGN.md`, `APPROVALS-HUB-AND-ACTIONS.md`, `OMS_Requisition_v4_Decisions.md`.

**Goal.** One requisition travels the whole path on live data, with no mock rows: **draft → autosave → resume → review → submit → Section Head → Department Head → BU head → President → HR → handed over**, with send back, reject, withdraw, expiry, delegation and notifications all working, and every screen showing the truth.

**Out of scope here** (stay as they are): Finance step (switched off for this run, section 3), Procurement information step, budget-line assignment (the Budget phase), position details, sourcing and vendors.

**How to use this document.** Most pieces already exist (create flow BE0 to BE6, listing LA0 to LA6, engine AE0 to AE8). So this is a **verify, fix and complete** pack: E0 audits the real system against the final schema, E1 builds a test world, E2 to E7 prove or fix one area each, E8 closes the gaps that do not exist yet, E9 runs everything as an automated suite, E10 is the sign-off. Run in order. Every prompt ends with a report you send me before the next one.

---

## 1. What the final schema tells us

| Finding | Consequence |
| :--- | :--- |
| `approval.*` (10 tables) and `notification.tbl_Notifications` are present, `tbl_Process_Versions` already has `change_note` | Engine and in-app notifications are in the live database |
| `requisition.*` tables are **identical** to the 16 Oct reference: lines, line grades, header with `draft_expires_at`, `submit_idempotency_key`, `submit_result`, `requisition_date`, `version` | The create flow's schema is complete; nothing to add for drafts |
| `requisition.tbl_Requisition_Approvals` (legacy, with `line_id`, `approver_org_unit_id`, `skipped_reason`) still exists | Must receive **zero** new rows once the engine flag is on (test I2). Dropped later in AE9 |
| `requisition.tbl_Requisition_Positions` has `line_id`, `position_no`, `status` default `OPEN` | Positions can be created at HR approval (decision 6) |
| No `tbl_Requisition_Settings_History` table, and `tbl_Requisition_Settings` has no `modified_by` | The Requisition Settings page changes were **not applied to the live database**. The flow reads the settings table with registry defaults; the settings page is a separate item |
| Money columns are `DECIMAL` (`line_cost` 18,2; `max_salary` 12,2) | Wire format stays integer fils; convert with decimal arithmetic. `76800000` fils = AED 768,000.00 |
| `masters.tbl_Deployment_Model`, `tbl_Grade_Category`, `tbl_Designation`, `tbl_Grades` use `is_active NVARCHAR(10)` and `is_deleted/is_delete BIT` | Catalog filters must use `LOWER(is_active)='true' AND is_deleted=0` (grades table spells it `is_delete`) |
| `masters.tbl_Org_Unit.function_code`, `tbl_Org_Unit_Manager` (primary, dated), `tbl_Org_Unit_Types.level` | Everything the chain needs exists; the **BU unit type code** is still unconfirmed (open item 1) |

## 2. The flow in one picture

```
 DRAFT ──(open form)──► header DRAFT, lines DRAFT, code assigned, expires in 60 days
   │ autosave (version++)            │ leave empty → deleted     │ discard → deleted     │ 60 days idle → purged
   ▼
 REVIEW ──(validate)──► SUBMIT (one transaction): lines WITH_APPROVER, header SUBMITTED, one engine instance per line
   ▼
 per line:  SECTION_HEAD → DEPT_HEAD → BU_HEAD → ORG_PRESIDENT → HR ──► APPROVED
            (WITH_APPROVER ............................ ) (WITH_HR)      line HANDED_OVER, positions created
 at any step:  SEND_BACK → line SENT_BACK → requester revises → resubmit (resume or restart)
               REJECT    → line DECLINED
 any time:     WITHDRAW (owner) → WITHDRAWN        no action for N days → AUTO_CLOSED (expiry)
 request is COMPLETED when every line is HANDED_OVER, DECLINED, WITHDRAWN or AUTO_CLOSED
```

State vocabulary (one place, used by every prompt):

| Thing | Values |
| :--- | :--- |
| Line `status` | `DRAFT`, `WITH_APPROVER`, `SENT_BACK`, `WITH_HR`, `WITH_FINANCE`, `POSITIONS_NEEDED`, `HANDED_OVER`, `DECLINED`, `WITHDRAWN`, `AUTO_CLOSED` (existing CHECK) |
| Header `status` (new rollup, 5.1) | `DRAFT`, `SUBMITTED`, `SENT_BACK`, `COMPLETED` |
| Line `budget_status` | stays `UNALLOCATED` for the whole run (assignment is the Budget phase) |
| Engine instance / task / step codes | exactly as `APPROVAL-ENGINE-DESIGN.md` section 4; prompts say "per the engine doc" rather than repeating them |
| Tab on the listing | one SQL CASE, rule in `REQUISITION-LIST-API.md` section 2; it reads line statuses |

## 3. Decisions and assumptions (change any of them)

1. **Scope ends at HR.** The Finance step is switched off for this run (`approval_include_finance = false`); Procurement (information) is not run. Turning Finance on later changes nothing in the code: the line then ends at Finance, not HR (one extra test, S14 and E8).
2. **A line is approved when HR approves it.** Instance `APPROVED` → line `HANDED_OVER`, in the same transaction. The adapter maps steps to statuses: `HR` → `WITH_HR`, every earlier step → `WITH_APPROVER`.
3. **Budget is untouched.** `budget_status` stays `UNALLOCATED` after HR approval; no budget table changes. The line simply waits for the Budget phase to assign a budget line (decision 8).
4. **Header status** is derived by one pure function from the lines (5.1) and written by the module whenever a line changes.
5. **Per-line approvals.** Each line has its own engine instance and chain. The requester is notified per line ("Line 2 of REQ-2026-0186 was approved") and the request-level headline appears when the last line closes.
6. **Positions at HR approval (assumed, please confirm).** When a line reaches `HANDED_OVER`, the adapter creates one `tbl_Requisition_Positions` row per resource (`position_no` 1..n, `status` `OPEN`, `line_id`), in the same transaction. This is the minimal hand-over to Sourcing; details are the next phase.
7. **Edit after send back** reuses the draft document (same shape and autosave) under a "revision" of that line set; the owner may edit **lines and justification only**. Resubmit follows the process setting `RESUME_IF_UNCHANGED` with material fields = lines and total (engine open item 3).
8. **Withdraw** is by the owner, per line or for the whole request, until HR has acted (engine `allowWithdraw: UNTIL_FINAL`). A withdrawn or declined line releases nothing because nothing was reserved.
9. **Time zone.** "Today" is `Asia/Dubai` everywhere; the database stores UTC.
10. **Drafts are private.** Only the owner can read, edit or delete a draft; to everyone else it does not exist (`404`). Drafts appear in the owner's listing only.
11. **Auto-close** after the setting `auto_close_days` with no action by the approver; counted from the last action on the instance.

## 4. Personas and test data (E1 builds them)

All test rows carry the prefix `ZZ_E2E` so they can be removed in one script. Hierarchy under a test organization:

```
ZZ_E2E_ORG (Organization)               head: President      (P)
├── ZZ_E2E_BU (Business Unit)           head: BU head        (B)
│   ├── ZZ_E2E_DEPT_IT (Department)     head: Dept head      (D)
│   │   ├── ZZ_E2E_SEC_DIGI (Section)   head: Section head   (S)   requester: R1
│   │   │                               ZZ_E2E_SEC_NOHEAD (Section) no head → ROUTE_UNRESOLVED
│   │   └── requester R2 sits directly in the department
│   └── ZZ_E2E_HR (Department, function_code HR)   head: HR head (H)
```

Extra personas: **R3** (a Section Head raising for their own section, self-skip), **X** (delegate of D, delegation active for a date range), **A** (administrator with view-all and override), **O** (unrelated user, same role as R1 but different unit), **R4** (requester under a second branch where the Dept head and BU head are the same person, duplicate rule). Every persona needs a working login in the dev environment and the roles from `auth.tbl_User_Roles`.

Catalog fixture: at least two deployment models with active combinations, one **grade with no salary band** (to prove it cannot be chosen), and one combination you can deactivate during a test.

## 5. Gaps to close (these do not exist yet, E8 builds them)

The listing spec stated "Edit draft, Resend, Withdraw are later phases" and the detail page was "connected in the next phase". Without them a sent-back request cannot be fixed and a request cannot be withdrawn, so the flow is incomplete. Required:

### 5.1 Header rollup

Pure function `rollupHeaderStatus(lineStatuses)`: precedence **SENT_BACK > SUBMITTED > COMPLETED > DRAFT**.
- any line `SENT_BACK` → `SENT_BACK`
- else any line `WITH_APPROVER`, `WITH_HR`, `WITH_FINANCE`, `POSITIONS_NEEDED` → `SUBMITTED`
- else every line in `HANDED_OVER`, `DECLINED`, `WITHDRAWN`, `AUTO_CLOSED` → `COMPLETED`
- else `DRAFT`.
Called by submit, resubmit, withdraw and every adapter hook, inside the same transaction. Unit-tested.

### 5.2 Endpoints (module `requisition`, JWT, ownership enforced, ids as UUID)

| Method and path | Who | Behaviour |
| :--- | :--- | :--- |
| `GET /requisition/requests/:id` | owner, approvers, subtree heads, view-all (same rule as the listing) | Detail: header, lines (with grades, costs, `status`, `budgetStatus`), per-line `approval` summary (current step, waiting on), `nextAction` (AH2 if built), `canEdit`, `canWithdraw`. Others: `404` |
| `POST /requisition/requests/:id/revision` | owner | Opens the sent-back lines for edit: returns the draft-shaped document for the request; header `version` guards concurrent edits. Only when at least one line is `SENT_BACK` |
| `PUT /requisition/requests/:id/revision` | owner | Autosave of the revision (same rules as `PUT /drafts/:id`, restricted to lines currently `SENT_BACK` plus the justification) |
| `POST /requisition/requests/:id/resubmit` | owner | Header `Idempotency-Key`; validates like submit; recomputes costs; calls `engine.resubmit` per sent-back line with a fresh context; lines `WITH_APPROVER`; rollup; `ESTIMATE_CHANGED` and `VALIDATION_FAILED` as in submit |
| `POST /requisition/requests/:id/withdraw` and `/lines/:lineId/withdraw` | owner | Body `{ reason }` (3 to 500), `Idempotency-Key`; calls `engine.withdraw`; line `WITHDRAWN`; rollup; `409 CANNOT_WITHDRAW` after HR has acted |

Errors extend the create-flow set: `NOT_SENT_BACK` 409, `CANNOT_WITHDRAW` 409, `REVISION_VERSION_CONFLICT` 409.

### 5.3 Adapter completion (REQUISITION_LINE)

`onStepActivated`: `HR` → `WITH_HR`, other steps → `WITH_APPROVER`. `onSentBack`: line `SENT_BACK`. `onCompleted(APPROVED)`: line `HANDED_OVER` + positions (decision 6). `onCompleted(REJECTED)` → `DECLINED`, `(WITHDRAWN)` → `WITHDRAWN`, `(EXPIRED)` → `AUTO_CLOSED`; all call the header rollup and refresh the engine `summary_json` (title, subtitle, amount) so the inbox is right after a revision.

## 6. The acceptance matrix (every aspect, with expected results)

Each row is a scenario the suite (E9) automates and the screens (E2 to E7) must show. "DB" means a query result, not a screenshot. Money uses fils on the wire.

### 6.1 Drafts (D)

| ID | Scenario | Expected |
| :--- | :--- | :--- |
| D1 | Open **New requisition** | Exactly one `tbl_Requisitions` row for the user: `status DRAFT`, `requisition_no` = `REQ-2026-NNNN` unique, `requisition_date` = today (Dubai), `org_unit_id` = user's unit, `fiscal_year_id` set, `version 1`, `draft_expires_at` = now + `draft_retention_days`. No lines, no instances |
| D2 | React strict mode / double mount / quick back-forward | Still **one** draft (client guard plus server reuse of the user's newest empty draft created in the last 2 minutes) |
| D3 | Two users open the form at the same moment | Two different codes, no gaps beyond one, no duplicate-key error (`tbl_Requisition_Number_Sequence` updated under lock) |
| D4 | Type justification, pause | Autosave after the debounce (about 800 ms); indicator goes **Saving… → Saved 10:42**; `version` increments by one per save; `modified_date` set |
| D5 | Autosave fails (server stopped) | Indicator **Couldn't save. Retrying**, local state kept, retry with back-off; leaving the page warns; no data loss once the server returns |
| D6 | Slow response arrives after a newer one | Older response ignored; screen shows the latest values |
| D7 | Two tabs edit the same draft | Second save gets `409 DRAFT_VERSION_CONFLICT`; screen offers **Load latest** (default) and never overwrites silently |
| D8 | Add a line, choose deployment → category → designation → grades | Each dropdown offers only existing combinations; after grades are chosen `max_salary`, `max_salary_grade_id`, `line_cost` are filled in the DB; `Requisition_Line_Grades` rows match the selection with band snapshots |
| D9 | Change designation after grades were picked | Grades that no longer fit are cleared, the line shows what is missing; no stale `line_cost` |
| D10 | Delete the middle of three lines, reorder, swap two lines | `line_no` renumbered 1..n **without** violating `UQ(requisition_id, line_no)`; no orphan grade rows |
| D11 | Refresh or close the tab mid-edit, come back | Draft intact; **Drafts** list (and listing row) offers **Continue draft**; the form reopens at the step the user left with every field and the budget summary recomputed |
| D12 | Leave an **empty** draft (no justification, no lines) | Draft deleted on leave (and by the purge job after `empty_draft_purge_hours`); not listed |
| D13 | **Discard** a non-empty draft | Confirm dialog; hard delete of header, lines, grades; list updated; `409 NOT_A_DRAFT` if already submitted |
| D14 | Draft idle past `draft_expires_at` (set into the past) | Purge job deletes it; opening its old link shows "This draft no longer exists" with a way back, never a blank page or a 500 |
| D15 | Someone else GETs, PUTs or DELETEs your draft | `404 DRAFT_NOT_FOUND` for all three; not in their listing; admin also gets `404` |
| D16 | A selected combination is deactivated after saving | Line shows `NO_LONGER_AVAILABLE`; submit blocked with `COMBINATION_NOT_AVAILABLE` and a message naming the line |
| D17 | Future `dateCreated` | Rejected on save with a clear message; default and "today" follow Dubai time (test at 21:00 UTC, which is already tomorrow in Dubai) |
| D18 | Limits | Autosave accepts partial data; resources above `max_resources`, months above `max_months`, short or long justification are reported by **validate** and **submit**, not by autosave |
| D19 | Grade with no salary band | Cannot be selected (`bandSet=false`), message explains why |
| D20 | Draft with 20 lines and long text | Autosave payload and time stay small (under 300 ms server time); no truncation |

### 6.2 Review and submit (S)

| ID | Scenario | Expected |
| :--- | :--- | :--- |
| S1 | Submit R1's valid two-line request (2 × max 32,000.00 × 12 = 768,000.00; 3 × max 20,000.00 × 6 = 360,000.00) | `201`; total `112800000` fils; header `SUBMITTED`, `submitted_at`, `number_of_positions = 5`, `estimated_budget = 1128000.00`, `draft_expires_at` NULL, `submit_result` stored; both lines `WITH_APPROVER`, `budget_status UNALLOCATED` |
| S2 | Review step before submit | Shows the same route the engine will use (preview) and the total; each blocking issue links back to its step and line |
| S3 | **Validate** with every defect: no justification, 12-character justification, no lines, line missing a field, resources 0 or 101, months 0 or 37, no grade | One message per problem, in plain English, with step and line; submit button disabled with a reason |
| S4 | A band changes between review and submit | `409 ESTIMATE_CHANGED` with the new preview; nothing saved; screen shows old versus new total and asks to confirm |
| S5 | Double click Submit / network retry (same `Idempotency-Key`) | One result: second call `200` with the stored body; exactly one instance per line in `approval.tbl_Instances` |
| S6 | Submit again with a different key | `409 ALREADY_SUBMITTED` |
| S7 | Submit with the key header missing | `400 IDEMPOTENCY_KEY_REQUIRED` |
| S8 | Requester in `ZZ_E2E_SEC_NOHEAD` | `422 ROUTE_UNRESOLVED` naming the unit and step; draft stays `DRAFT`; nothing written |
| S9 | HR department has no head | `422 ROUTE_UNRESOLVED` naming HR; nothing written |
| S10 | Force the engine to fail inside submit (test flag) | Whole transaction rolls back: still `DRAFT`, no instances, steps, tasks, events, outbox or notifications, no sequence side effects other than the burned code |
| S11 | After submit: `PUT` or `DELETE` the old draft id | `409 NOT_A_DRAFT` |
| S12 | Route preview before submit equals the route after submit | Same steps, same people (names), same skipped markers |
| S13 | After submit, legacy and budget tables | `requisition.tbl_Requisition_Approvals` row count unchanged; no row changed in `budget.*` |
| S14 | Submit when `approval_include_finance` is changed to `true` | A Finance step appears in the route (E8) |

### 6.3 Approval chain (A)

R1 raises from the section; instances are per line. Expected shape after each action; "notify" means one row in `notification.tbl_Notifications` for the named user, once.

| ID | Action | Expected |
| :--- | :--- | :--- |
| A1 | Right after submit | Per line: instance `ACTIVE`, `round_no 1`, pinned to the published `REQ_LINE_STANDARD` version; steps SECTION_HEAD (active), DEPT_HEAD, BU_HEAD, ORG_PRESIDENT, HR (waiting); one `PENDING` task for S with `due_at`; events `SUBMITTED`, `ROUTE_RESOLVED`, `STEP_ACTIVATED`; notify S "needs your approval" |
| A2 | S approves line 1 (comment optional) | Task decided with actor and time; D's task `PENDING`; line 1 still `WITH_APPROVER`; line 2 untouched; notify D; S gets nothing |
| A3 | D, then B, then P approve line 1 | Each hands to the next; each next approver notified once; line status stays `WITH_APPROVER` |
| A4 | P approves | HR step active; line 1 `WITH_HR`; notify H; header still `SUBMITTED` |
| A5 | H approves line 1 | Instance `APPROVED`, `completed_at` set; line 1 `HANDED_OVER`; **n position rows** created (`position_no` 1..resources, `OPEN`, `line_id`); `budget_status UNALLOCATED`; notify R1 "Line 1 approved"; header still `SUBMITTED` (line 2 open) |
| A6 | Line 2 goes through the same chain | After H approves: header `COMPLETED`; R1 notified "REQ-… completed: 2 of 2 lines approved" |
| A7 | R2 (department, no section) submits | No SECTION_HEAD task; step recorded as not required; first task is D's |
| A8 | R3 (section head raising for own section) | SECTION_HEAD skipped with reason `SELF`; first task is D's |
| A9 | R4 where D and B are the same person | Asked once; the second step skipped with `DUPLICATE`; route screen says so |
| A10 | A person who is not the current assignee tries to decide (B before D, O, R1 themselves, S after S already decided) | `404`, nothing changes, no information about the task leaks |
| A11 | Same decision sent twice (same key) / two approvers click at once | One decision recorded; the second caller gets the stored result or `409 TASK_CHANGED`; screen reloads the task |
| A12 | Comment rules | Approve: optional. Reject and Send back: required (min 3 characters); client and server both enforce |
| A13 | Approver opens a request that is not at their step | Sees the route and history, no decision buttons |
| A14 | Approver decides from the inbox and from the request detail page | Same result either way; the task disappears from **Needs my action** immediately |

### 6.4 Send back, reject, withdraw, expire (X)

| ID | Scenario | Expected |
| :--- | :--- | :--- |
| X1 | B sends back line 1 with a comment | Task `SENT_BACK`; other pending tasks cancelled; instance `SENT_BACK`; line 1 `SENT_BACK`; header `SENT_BACK`; notify R1 with the comment; R1's next action is **Revise & resubmit** |
| X2 | R1 revises line 1 (change nothing material, edit justification text only) and resubmits | `RESUME_IF_UNCHANGED`: round 2, steps already approved stay approved, continues at B; line `WITH_APPROVER`; header `SUBMITTED`; notify B; history shows round 1 under **Earlier rounds** |
| X3 | Same, but R1 changes resources or grades (total changes) | Restart: round 2 from SECTION_HEAD; previous approvals visible as round 1, not counted; total and summary updated everywhere (listing, pane, inbox) |
| X4 | Resubmit with an invalid line or a changed band | `422 VALIDATION_FAILED` or `409 ESTIMATE_CHANGED`, same screens as submit |
| X5 | Only the owner can open a revision | Others `404`; revision refused when no line is `SENT_BACK` (`NOT_SENT_BACK`) |
| X6 | D rejects line 1 with a comment | Instance `REJECTED`; later tasks cancelled; line `DECLINED`; no positions; `budget_status UNALLOCATED`; notify R1; line 2 keeps going; header `COMPLETED` only when line 2 also closes |
| X7 | All lines declined | Header `COMPLETED`, listing tab **Rejected** |
| X8 | R1 withdraws line 2 at the BU step | Pending tasks cancelled; instance `WITHDRAWN`; line `WITHDRAWN`; notify the pending approver "withdrawn"; the task leaves their queue |
| X9 | Withdraw after HR has approved that line | `409 CANNOT_WITHDRAW` with a clear message |
| X10 | Approver does nothing (set `due_at` and `expires_at` into the past, run the SLA job) | Reminder notification once per 24 h; escalation task for the superior if configured; past `expires_at`: instance `EXPIRED`, line `AUTO_CLOSED`, requester notified |
| X11 | HR sends back (not only earlier approvers) | Same as X1; on resubmit the request resumes at HR when unchanged |

### 6.5 Delegation and security (P)

| ID | Scenario | Expected |
| :--- | :--- | :--- |
| P1 | X holds an active delegation from D; a task is waiting for D | Shows for X as **Acting for D**; X approves; task `decided_by_user_id = X`, `delegation_id` set; event `ACTED_AS_DELEGATE`; D is notified that X acted |
| P2 | Delegation ends (set `end_date` into the past) or is inactive | X no longer sees or can decide the task (`404`) |
| P3 | X is also the requester of the request | Cannot approve their own request even by delegation |
| P4 | Administrator A | Can view everything and cancel; can decide only with the override permission and it is logged |
| P5 | Visibility | O (unrelated) gets `404` for the request, its instance, its route and its notifications |
| P6 | Listing | R1 sees own requests; S, D, B see requests of their subtree; H sees requests that reached or passed HR and those assigned to H; drafts of others never appear |
| P7 | SQL injection and oversized input in search, filters, justification | Parameterised; no 500; text trimmed and limited to 500 characters |
| P8 | Idempotency keys and ids from the client | Treated as untrusted: wrong format `400`, someone else's id `404` |

### 6.6 Notifications (N)

| ID | Scenario | Expected |
| :--- | :--- | :--- |
| N1 | Every row of A1 to A6 and X1 to X11 that says "notify" | One notification per event per user (unique on `source_event_id` and `user_id`), correct title, body, deep link opening the right request, `is_read 0` |
| N2 | Header bell | Unread count equals the DB; updates within 30 seconds or on window focus; **Mark read** and **Mark all read** work; own rows only (other user's id gives `404`) |
| N3 | Dispatcher restart or a crash between decision and delivery | Outbox row retried; no duplicate notification; `FAILED` after 5 attempts and visible |
| N4 | Two backend instances | Never process the same outbox row twice |

### 6.7 Screens (L)

| ID | Scenario | Expected |
| :--- | :--- | :--- |
| L1 | Listing shows **live rows only** | Every row traces to the database; no demo or cached rows; empty state when nothing exists |
| L2 | Tab placement through the journey | Draft: owner's drafts. After submit: **In process**. Waiting for me: **Require further action** for the approver. Sent back: **Require further action** for R1. After HR: **Approved**. Declined / withdrawn / auto-closed: **Rejected** |
| L3 | KPIs and pane figures | Equal the rows (Resources, Budget by stage, Average salary basis as the listing spec); closed lines excluded |
| L4 | One status chip and one **next action** button per request | Draft → Continue draft; sent back → Revise & resubmit; mine to decide → Review & approve; in approval → Track approval; finished → View |
| L5 | Detail page | Header, lines, route stepper (names, states, who decided), timeline (including earlier rounds), decision panel only for the current approver |
| L6 | Approval inbox / hub | Needs my action matches the tasks assigned (and delegated); counts equal the sidebar badge |
| L7 | HR experience | H sees the line only when it reaches HR; the old `/app/hr-review` route redirects to the inbox; approving from there equals approving from the detail page |
| L8 | Accessibility and quality | Keyboard path through the whole create flow and decision panel; 44px controls; colour never the only signal; no console errors or warnings; no horizontal scroll at 390 px |

### 6.8 Integrity (I)

| ID | Check | Expected |
| :--- | :--- | :--- |
| I1 | Header `estimated_budget` and `number_of_positions` | Always equal the sum of **open** lines' cost and resources; closed lines excluded where the listing spec says so |
| I2 | `tbl_Requisition_Approvals` | Zero new rows from any scenario above |
| I3 | No orphans | No lines without header, grades without line, instances without a subject, tasks without a step |
| I4 | Transactions | Every multi-table write is one transaction; a thrown hook leaves no partial state |
| I5 | Audit | Every decision, send back, withdraw and expiry has an `approval.tbl_Events` row with actor and time; no event has been updated or deleted |
| I6 | Rollup | After every scenario, header status equals `rollupHeaderStatus(lines)` |
| I7 | Counts | `approval` task counts per user equal the inbox and the sidebar badge |

---

## 7. Prompts

Put these documents in `docs/` of the backend and frontend repositories first: this file, `REQUISITION-BACKEND-API.md`, `REQUISITION-LIST-API.md`, `APPROVAL-ENGINE-DESIGN.md`, `APPROVALS-HUB-AND-ACTIONS.md`, and the schema reference `7a9ca420-readme.md`. House rules for every prompt: raw parameterised SQL through the DataSource, Controller → Service → Repository, DTOs with class-validator, the existing envelope and error filter, theme from `globals.css` only, controls at least 44px, no mock data anywhere. Commit once per prompt with the message shown.

### E0 — Audit against the final schema (read-only) 🛑
```
Read-only audit. Change nothing. Compare the code and the live database with docs/7a9ca420-readme.md and docs/REQUISITION-E2E-DRAFT-TO-HR.md
section 1.
1. Database: for every table in schemas requisition, approval, notification, masters.tbl_Org_*, auth.tbl_Delegations, auth.tbl_User_Roles,
   report any column, type, nullability, default, constraint or index that differs from the readme. Report the live CHECK constraints on
   requisition lines status, budget_status, the header status (if any) and masters.tbl_Org_Unit_Types.level.
2. Seeds: confirm rows exist for approval.tbl_Subject_Types (REQUISITION, REQUISITION_LINE), a published REQ_LINE_STANDARD version with the
   steps SECTION_HEAD, DEPT_HEAD, BU_HEAD, ORG_PRESIDENT, HR (and FINANCE conditional), a binding, requisition settings keys, permissions
   (REQUISITION_CREATE, REQUISITION_VIEW_OWN, APPROVAL_VIEW_OWN, APPROVAL_VIEW_ALL, APPROVAL_OVERRIDE) and their role grants. Print the
   org_unit_code of every row in masters.tbl_Org_Unit_Types with its level (I need the Business Unit code).
3. Code: list every place that still reads or writes requisition.tbl_Requisition_Approvals; the state of the flag APPROVAL_ENGINE_REQUISITION
   and every place it is read; any mock, fixture, localStorage or in-memory data used by the requisition screens (listing, pane, create flow,
   detail, approvals); any "TODO", "mock", "demo", "dummy" or hard-coded id under the requisition and approval modules (frontend and backend).
4. Existing endpoints: a table of every requisition and approval route with method, path, permission, and whether it has tests. Mark which of
   these from docs section 5.2 already exist: GET /requisition/requests/:id, revision, resubmit, withdraw.
5. Login: how can a script log in as a given user in dev (local credentials, a dev token endpoint, AD)? Give the exact way.
Output: a table of differences, a table of missing seeds, a list of risks, and a recommendation per item (fix now / ignore / ask me).
```
🛑 Send me the report. ✅ no commit

### E1 — Test world: personas, fixtures, helpers
```
Read docs/REQUISITION-E2E-DRAFT-TO-HR.md section 4 and the E0 report. Create an idempotent, dev-only seed script (refuses to run when
NODE_ENV=production) and a matching cleanup script, both keyed on the prefix ZZ_E2E:
- the org tree in section 4 with correct unit types (use the real Business Unit code from the E0 report), org_unit_manager rows (primary,
  active, effective today), HR department with function_code HR, a section with no head;
- users R1 R2 R3 R4 S D B P H X A O with auth.tbl_Users, user org assignment, roles and permissions so each can do what the matrix needs;
- an active delegation from D to X (start yesterday, end in 7 days), configurable by a helper;
- catalog fixtures: two deployment models with active combinations including grade bands, one grade without a band, one combination
  that tests can deactivate and restore;
- settings: approval_include_finance=false, auto_close_days=14, draft_retention_days=60, empty_draft_purge_hours=24.
Add test helpers (not part of the app build): loginAs(persona), asOf(time) helpers that rewrite draft_expires_at, due_at, expires_at,
a clock for Asia/Dubai, a db snapshot function for the checks in section 6.8, and a cleanup that deletes only ZZ_E2E data.
Print the persona table with usernames. Run seed twice to prove idempotency, then cleanup, then seed again.
```
✅ `test(requisition): e2e fixtures and helpers`

### E2 — Drafts: backend and front end (D1 to D20) 🛑
```
Read docs/REQUISITION-E2E-DRAFT-TO-HR.md sections 5.1 and 6.1 and docs/REQUISITION-BACKEND-API.md section 4.3.
Make every scenario D1 to D20 true, fixing what fails. Specifically check and fix:
- creating a draft is idempotent against double mount (React strict mode) and the server reuses the user's newest empty draft from the last 2
  minutes; code assignment uses a locked update on tbl_Requisition_Number_Sequence;
- autosave: ~800 ms debounce, one request in flight, latest-wins, version carried, 409 handling with "Load latest", offline/failed state with
  back-off retry, beforeunload guard only when unsaved, indicator text (Saving… / Saved hh:mm / Couldn't save. Retrying);
- PUT /requisition/drafts/:id replaces lines and line grades in one transaction without violating UQ(requisition_id, line_no) when lines are
  deleted, reordered or swapped; derived fields (max_salary, max_salary_grade_id, line_cost, salary band snapshots) recomputed on every save with
  decimal arithmetic; changing designation clears grades that no longer match;
- retention job: expired drafts and empty drafts removed with children; a deleted draft link shows a friendly page;
- ownership: other users and administrators get 404 DRAFT_NOT_FOUND on GET, PUT, DELETE;
- today = Asia/Dubai (test the 21:00 UTC case); future date rejected;
- the owner's Drafts list and the listing row offer Continue draft and resume at the saved step.
Write a Jest/supertest test per ID (D1.. D20) using the E1 helpers, and a Playwright test for D2, D4, D5, D7, D11, D12, D13, D14 with
screenshots. Report as a table: ID, pass/fail, evidence (query result or screenshot path), fix applied.
```
🛑 Review the table. ✅ `fix(requisition): drafts complete`

### E3 — Create flow, review and submit (S1 to S14) 🛑
```
Read sections 5.1, 6.2 and docs/REQUISITION-BACKEND-API.md sections 4.4 to 4.7, 5, 6 and docs/APPROVAL-ENGINE-DESIGN.md 5.1 and 12.
Make S1 to S14 true on live data with APPROVAL_ENGINE_REQUISITION on:
- validate returns one plain-English message per issue with step and line; the review step lists them with links back; the submit button is
  disabled with a reason until ready;
- submit: one transaction (lock draft, validate, recompute from current bands, ESTIMATE_CHANGED check, engine.submit per line using the
  caller's EntityManager, line and header updates, number_of_positions and estimated_budget, submit_result), idempotent by header key,
  header key required, stored result returned on replay;
- ROUTE_UNRESOLVED names the unit and step; nothing written;
- implement rollupHeaderStatus (docs section 5.1) as a pure function with unit tests and call it from submit;
- the preview route on the review step equals the route created by submit;
- ESTIMATE_CHANGED screen shows old and new totals and asks to confirm;
- no write to requisition.tbl_Requisition_Approvals and no budget table touched.
Tests per ID plus a Playwright run of the whole create flow as R1 (three steps, live API, no mock) with screenshots of every state including
each error. Report as a table: ID, pass/fail, evidence, fix applied.
```
🛑 Review before any approver action is tested. ✅ `fix(requisition): create and submit complete`

### E4 — Adapter and chain to HR (A1 to A14) 🛑
```
Read sections 5.3 and 6.3 and docs/APPROVAL-ENGINE-DESIGN.md sections 5 and 7.
Complete the REQUISITION_LINE adapter: onStepActivated (HR→WITH_HR, others→WITH_APPROVER), onSentBack, onCompleted for all outcomes, the
header rollup after every hook, summary refresh, and at APPROVED creating one tbl_Requisition_Positions row per resource (position_no 1..n,
status OPEN, line_id) in the same transaction (idempotent: running onCompleted twice creates no duplicates). budget_status stays UNALLOCATED.
Seed/verify process REQ_LINE_STANDARD: SECTION_HEAD (ORG_HEAD level SECTION), DEPT_HEAD (DEPARTMENT), BU_HEAD (the real BU level code),
ORG_PRESIDENT (ORGANIZATION), HR (ORG_FUNCTION_HEAD HR), FINANCE conditional on includeFinance, skipSelf, skipDuplicates,
resubmitMode RESUME_IF_UNCHANGED, on_unresolved BLOCK, comment required on reject and send back.
Then drive scenarios A1 to A14 end to end through the HTTP API as the personas, asserting rows in approval.tbl_Instances, tbl_Instance_Steps,
tbl_Tasks, tbl_Events, tbl_Outbox, notification.tbl_Notifications and the requisition tables after every step. Add the Playwright run of the
whole happy path through the UI: R1 submits, S, D, B, P, H each log in and approve from the inbox, then once more from the detail page.
Report as a table: ID, pass/fail, evidence, fix applied.
```
🛑 This is the core. ✅ `feat(requisition): chain to HR complete`

### E5 — Send back, reject, withdraw, expire (X1 to X11) — build the missing endpoints 🛑
```
Read sections 5.2 and 6.4 and docs/APPROVAL-ENGINE-DESIGN.md 5.4 and 5.5.
Build what is missing (use the E0 list): GET /requisition/requests/:id, POST and PUT /requisition/requests/:id/revision,
POST /requisition/requests/:id/resubmit, POST /requisition/requests/:id/withdraw and /lines/:lineId/withdraw, with ownership checks,
version guards, Idempotency-Key, DTO validation, Swagger examples and the error codes in section 5.2. Resubmit calls engine.resubmit with a fresh
context (material fields: lines and total) so RESUME_IF_UNCHANGED works; withdraw calls engine.withdraw. Update the request summary after a
revision so the inbox shows the new figures.
Front end: on the detail page add the sent-back banner with the approver's comment, an Edit lines action that opens the create-flow lines step on the
revision document (autosave included), Resubmit with the same review and ESTIMATE_CHANGED handling, and Withdraw (line or request) with a
confirm modal and reason. Same components as the create flow; no new design language.
Drive X1 to X11 through the API and the UI, including the SLA job for X10 (use the E1 time helpers). Report as a table: ID, pass/fail, evidence,
fix applied.
```
🛑 ✅ `feat(requisition): send back, resubmit, withdraw, expiry`

### E6 — Delegation, visibility, notifications (P1 to P8, N1 to N4)
```
Read sections 6.5 and 6.6 and docs/APPROVAL-ENGINE-DESIGN.md 5.7, 8, 9, 10.
Make P1 to P8 and N1 to N4 true. Check specifically: delegate sees "Acting for D" and decides with delegation_id and ACTED_AS_DELEGATE;
expired or inactive delegation gives 404; self-approval blocked for delegates; administrators view-all and override logged; 404 (not 403) for anything
invisible, on requests, instances, routes, notifications; one notification per event per user (unique index on source_event_id, user_id);
bell count equals the database and refreshes every 30 seconds and on window focus; mark read and mark all read own rows only;
dispatcher retry, give-up after 5 attempts, and two dispatcher instances never handling one row (UPDLOCK, READPAST).
Tests per ID and a Playwright run for P1, P2, N2 with screenshots. Report table: ID, pass/fail, evidence, fix applied.
```
✅ `fix(approval): delegation, visibility, notifications verified`

### E7 — Listing, pane, detail, inbox truth (L1 to L8)
```
Read section 6.7 and docs/REQUISITION-LIST-API.md.
Walk one request through the whole journey and, after every state change, check the listing (tab, chip, amount, resources, next action), side pane,
KPI strip, detail page (route stepper, timeline with earlier rounds, decision panel only for the current approver), approvals inbox and sidebar badge
as the right persona. Fix any screen that disagrees with the database. Remove every remaining mock, demo or cached source (L1), and redirect
/app/hr-review to the inbox so HR uses one path (L7). Next-action button per docs/APPROVALS-HUB-AND-ACTIONS.md section 4 if AH2 is built; if not, the
detail page and listing show the plain status chip and the existing primary action.
Accessibility pass for L8: keyboard through create flow and decision panel, 44px controls, focus order, contrast, 390 px width, console clean.
Screenshots for each persona at each state in a folder docs/evidence/e7/. Report table: ID, pass/fail, evidence, fix applied.
```
✅ `fix(requisition-ui): screens match the data`

### E8 — Integrity and the Finance switch (I1 to I7, S14)
```
Read section 6.8. Write a reusable integrity checker (SQL + TypeScript) that runs after each automated scenario: totals vs open lines, zero new rows
in requisition.tbl_Requisition_Approvals, no orphans, header status equals rollupHeaderStatus(lines), events append-only (no update or delete
statements on approval.tbl_Events anywhere in the code), task counts equal inbox counts. Then run one scenario with approval_include_finance=true:
the route gains a FINANCE step after HR, the line ends WITH_FINANCE then HANDED_OVER at Finance (not at HR); switch the setting back to false.
Report which invariants passed on which scenarios.
```
✅ `test(requisition): integrity checker`

### E9 — The full automated suite
```
Assemble every test from E2 to E8 into two suites: (1) API suite (Jest + supertest) covering all IDs in section 6, runnable with one command and
a clean database (seed → run → cleanup); (2) UI suite (Playwright, desktop 1440 and mobile 390) for the journeys: draft and resume, create and
submit, approve through to HR as five personas, send back and resubmit, reject, withdraw, delegation, notifications. Both write an HTML report with
pass/fail per ID, the screenshots, and the integrity checker result. Add them to the CI workflow if one exists. Time budget: API suite under
5 minutes, UI suite under 15.
```
✅ `test(requisition): end-to-end suites`

### E10 — Sign-off report 🛑
```
Run both suites on a clean database and produce docs/evidence/REQUISITION-E2E-REPORT.md: one table of all IDs with pass/fail and evidence links,
every defect found and its fix (commit), what was changed outside the requisition and approval modules, anything knowingly left (with a reason), and
the exact commands to rerun. Do not mark a row passed without evidence. List any scenario you could not run and why.
```
🛑 When this is all green: turn the flag on in staging and ask the business users to repeat the journey once (AE9 clean-up comes after that sign-off).

---

## 8. Go / no-go checklist

- Every ID in section 6 passes with evidence, none skipped without a reason.
- No mock or cached data source remains under the requisition and approval screens.
- `requisition.tbl_Requisition_Approvals` has no new rows; budget tables unchanged.
- A request can be created, autosaved, resumed, submitted, sent back, revised, resubmitted, approved by all five approvers, rejected, withdrawn, auto-closed and delegated, each with the right notifications.
- The listing, pane, detail, inbox and bell agree with the database after every step.

## 9. Open items for DIEZ

1. Business Unit unit-type code (E0 prints it) and the confirmation of "President, then HR" as the top of the chain.
2. **Positions at HR approval** (decision 6): create them now (default), or leave positions for the Sourcing phase?
3. After a send back, which edits are allowed: lines and justification only (default), or also the date?
4. Notifications per line (default) or one per request?
5. Should HR be able to **send back** to any earlier approver, or only to the requester (default)?
6. Auto-close period: 14 days (assumed) without an approver action. Correct value?
7. The Requisition Settings page: its history table and `modified_by` column are not in the live database. Build it next (guide ready) or after this flow?
