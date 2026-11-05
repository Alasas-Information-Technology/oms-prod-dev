# Approvals hub, next-action buttons and approval settings (20 Oct 2026)

Builds on `APPROVAL-ENGINE-DESIGN.md` (engine, AE0 to AE8 done) and the requisition specs. Three pieces of work:

1. **Approvals hub**: one page where every approval is consolidated (mine, in progress, completed, raised by me).
2. **Next-action button** on every requisition (list row, side pane, detail page): "Review & approve", "Revise & resubmit", "Track approval" and so on, decided by the server.
3. **Approval settings**: one admin screen to see the processes and tune what is safe to tune (SLA, reminders, escalation, optional steps).

Before any of it, **scan the old screens** (AH0). I cannot see your code from here, so the scan is the first prompt and it is read-only. Nothing below is built until you have looked at its report.

## 1. Decisions this document assumes (change any of them)

| # | Decision | Why |
| :--- | :--- | :--- |
| 1 | The hub is the existing route `/app/approvals`, extended with tabs. No new top-level route | Decision 2 (build on existing routes); the sidebar badge and the bell already link there |
| 2 | "Consolidated" means **everything I am allowed to see**, not only my own tasks. Tabs: **Needs my action · In progress · Completed · Raised by me** | A head or administrator needs to see where requests are stuck, not only their own queue |
| 3 | One row per approval instance (a requisition line). The parent request code is on every row; rows can be grouped by request | Approvals are per line (decision 1) |
| 4 | The next action is **computed by the server** and returned as `nextAction`. The screens only draw it | Role and state logic in one tested place; list, pane and detail can never disagree |
| 5 | Approving happens on the request's detail page (large decision panel) or from the hub card. Never from a bare icon in a table row | Approving a budget is a deliberate act; the person must see the lines |
| 6 | Old review screens are redirected, then removed after sign-off (AH4) | One way to approve |
| 7 | Approval settings: tune, do not redesign. Changing who approves, or the order of steps, stays in seed files until a designer exists (engine open item 7) | Keeps the screen safe for non-developers |

## 2. What the scan must find (AH0)

The likely candidates are `/app/approvals` (rewired in AE8), `/app/hr-review` (HR is now only a step in the engine), any approve or reject modal or button on `/app/requests/[id]`, `/app/requests/mine`, the list side pane, and any old approvals components or service calls that still hit `requisition.tbl_Requisition_Approvals`. The report decides, for each, **keep, redirect to the hub, or delete**.

## 3. Approvals hub

### 3.1 Tabs and what each shows

| Tab | Rows | Notes |
| :--- | :--- | :--- |
| **Needs my action** (default) | Tasks I can decide now, including those I hold by delegation | "Acting for Layla Hassan" badge; sorted by due date; overdue chip |
| **In progress** | Every active approval I may see | Shows the current step and who it is waiting on; this is the "where is it stuck" view |
| **Completed** | Approved, rejected, withdrawn, expired | Date range filter; outcome chip |
| **Raised by me** | Approvals I started, any status | Replaces hunting through the requests list |

Visibility (server side, same rule as the engine): I raised it; I am or was an assignee or delegate; I head a unit above the subject's unit; or I hold `APPROVAL_VIEW_ALL`. Anything else is not returned and a direct link gives `404`.

### 3.2 Layout contract

- Header: title "Approvals", one-line subtitle, the global search box (searches request code, title, requester).
- **KPI strip** (same figures as the list below, from one query): Waiting for me · Overdue · In progress (all I can see) · Approved this month · Rejected this month · Average turnaround (days).
- **Filter bar**: module (subject type), stage (step name), approver, organisation unit, status, overdue only, date range. Filters persist in the URL.
- **Row card** (one per instance): request code and title, line title ("3 × Software Engineer · 12 months"), requester and unit, cost (formatted from minor units), **stage chip** ("Department Head"), **waiting on** (up to 3 names, "+2"), age and due ("4 days, due tomorrow"), status chip, and the **next-action button**.
- **Group by request** toggle (default on for the first two tabs): lines of one request sit under one header row with "2 of 3 lines waiting for you".
- **Bulk approve** (Needs my action only): checkboxes, "Approve selected (n)" with one shared comment. Approve only; reject and send back are one at a time. Maximum 25.
- Empty states say what to do ("Nothing is waiting for you. Everything raised by your team is under In progress.").
- Uses `globals.css` tokens only, 44px controls, colour is never the only signal, large modal (not a drawer) for the confirm and for bulk.

### 3.3 API (additions to engine section 8)

| Method and path | Permission | Purpose |
| :--- | :--- | :--- |
| `GET /approval/instances` | `APPROVAL_VIEW_OWN` | The hub list. Query: `tab=mine|progress|completed|raised`, `subjectType`, `stepKey`, `approverUserId`, `orgUnitId`, `status`, `overdue`, `q`, `from`, `to`, `groupBy=request|none`, `sort=due|submitted|updated`, `page`, `pageSize` (10, 20, 50) |
| `GET /approval/instances/summary` | `APPROVAL_VIEW_OWN` | KPI strip and tab counts; takes the same filters (except `tab`) so figures equal the list |
| `POST /approval/tasks/bulk-decision` | assignee or delegate | `{ taskIds[], action: 'APPROVE', comment }`; header `Idempotency-Key`; per-task result array (`OK`, `TASK_CHANGED`, `NOT_ALLOWED`) so one failure does not undo the others; each task decided in its own transaction; maximum 25 |

Row shape (all fields come from the instance `summary` the module supplied plus engine data; the hub never queries a module):

```jsonc
{ "instanceId": "…", "subjectType": "REQUISITION_LINE", "subjectId": "…",
  "parent": { "type": "REQUISITION", "id": "…", "code": "REQ-2026-0186" },
  "title": "REQ-2026-0186 · Software Engineer", "subtitle": "3 resources · 12 months",
  "amountMinor": 1260000000, "currency": "AED",
  "requester": { "userId": "…", "name": "…", "orgUnit": "Digital Services" },
  "status": "ACTIVE", "round": 1,
  "currentStep": { "key": "DEPT_HEAD", "label": "Department Head", "stage": 2 },
  "waitingOn": [ { "userId": "…", "name": "Layla Hassan", "actingFor": null } ],
  "submittedAt": "…", "dueAt": "…", "ageDays": 4, "overdue": false,
  "myTask": { "taskId": "…", "allowedActions": ["APPROVE","REJECT","SEND_BACK"], "actingFor": null } | null,
  "link": "/app/requests/<id>" }
```

Performance: one CTE shared by list and summary, index on `approval.tbl_Tasks(assignee_user_id, status, due_at)` and `(instance_id, status)`; 100,000 instances under 200 ms for a page.

## 4. Next-action button

### 4.1 The contract

Every requisition returned by the listing, the pane summary and the detail endpoint carries:

```jsonc
"nextAction": {
  "code": "REVIEW_AND_APPROVE",
  "label": "Review & approve",          // already the right words; the client does not build labels
  "href": "/app/requests/<id>?review=1",
  "tone": "primary",                     // primary | secondary | neutral
  "count": 2,                            // lines that need this person, when more than one
  "stageLabel": "In Department Head approval",
  "waitingOn": "Layla Hassan · 2 days",  // for TRACK_APPROVAL
  "actingFor": null
},
"secondaryActions": [ { "code": "WITHDRAW", "label": "Withdraw", "danger": true } ]
```

### 4.2 Resolution table (first match wins, for the person looking)

| # | Viewer and state | `code` | Label | Tone | Opens |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Has a pending task (own or by delegation) on any line | `REVIEW_AND_APPROVE` | Review & approve (n lines) | primary | Detail page, decision panel focused (`?review=1`) |
| 2 | Owner, any line sent back | `REVISE_AND_RESUBMIT` | Revise & resubmit | primary | The edit view with the send-back comment on top |
| 3 | Owner, request is a draft | `CONTINUE_DRAFT` | Continue draft | primary | The create flow at the saved step |
| 4 | In approval, no task for me | `TRACK_APPROVAL` | Track approval | secondary | Detail page, route tab; hint shows who it is waiting on |
| 5 | Approved | `VIEW_OUTCOME` | View approval | neutral | Detail page |
| 6 | Rejected | `VIEW_DECISION` | View decision | neutral | Detail page at the rejecting step's comment |
| 7 | Withdrawn, expired, auto-closed | `VIEW` | View | neutral | Detail page |

Reserved, **not returned yet**: `ASSIGN_BUDGET_LINE` (approved request, viewer may assign budget, line still Unallocated). It switches on when the Budget phase delivers its permission and endpoint. Secondary actions now: `WITHDRAW` (owner, while in approval, subject to the engine's withdraw rule) and `CANCEL` (administrators).

If a request has both a pending task for me and lines elsewhere in the chain, rule 1 still wins and `count` says how many lines are mine.

### 4.3 How it is built

- A **pure function** `resolveNextAction(facts)` in the requisition module (no database, no Nest), fully unit tested against the table above. Facts: viewer id, ownership, request status, per-line instance status and current step, my pending task count and delegator, withdraw eligibility.
- The listing and detail queries join `approval.tbl_Tasks` once for the viewer (own tasks plus active delegations) and pass facts to the function. No per-row queries.
- Never computed in React. A change to a rule is a change in one file.
- The button on the **list row**, the **side pane** and the **detail sticky bar** are the same component, `NextActionButton`, fed by the same object. Clicking it never decides anything by itself; it navigates (or opens the decision modal). The detail page reads `?review=1` and scrolls to the `ApprovalPanel` with the comment box focused.
- When several lines need me, the decision panel lists them with checkboxes and "Approve selected" (the bulk endpoint); reject and send back stay per line.
- After a decision the response is used immediately: the button re-resolves (the next stage may now be someone else's, so it becomes `TRACK_APPROVAL`).

## 5. Approval settings screen

Needed, but small. Route: `/app/settings/approvals` (placed beside Requisition Settings; the Requisition Settings page links to it, and shows "Finance step: managed in Requisition settings").

### 5.1 Tabs

| Tab | Content | Who |
| :--- | :--- | :--- |
| **Processes** | One card per process: subject type, bindings (when it applies), current version, steps drawn as the route stepper in plain words ("Department Head of the requester's department"), conditions in words | `APPROVAL_DESIGN_VIEW` |
| **Step settings** | Per step: SLA hours, reminder after, escalate after, escalate to (a user or role), optional steps on or off, comment required on (approve, reject, send back). Per process: resubmit mode (restart, resume, resume if unchanged), skip self, skip duplicates, behaviour when a head is missing (block, skip, fallback) | `APPROVAL_DESIGN_MANAGE` |
| **Versions** | History of versions (number, who, when, change note), a side-by-side compare of any two | view |
| **Health** | SLA job last run and result, outbox counts (new, failed), overdue approvals, a "Retry" on failed outbox rows | `APPROVAL_DESIGN_VIEW` |

### 5.2 Rules

- **Editing never changes a running approval.** Save creates **version n+1** (a clone of the latest published with the allowed changes) and publishes it. New submissions use it; running instances stay pinned to their own version (engine rule).
- Allowed: the fields in the Step settings tab. **Not allowed on this screen:** resolvers, step order, adding or removing steps, conditions (seed files until a designer; engine open item 7). Mandatory steps have no switch.
- Validation: SLA hours 1 to 720; escalate after must be greater than reminder after; escalate-to must be an active user or a role that has holders; a change note is required (3 to 300 characters).
- Preview before publish: "Run this process for: requester in Section X" calls `engine.preview` against the **draft** values and shows the route. Uses the existing preview endpoint with an optional `versionDraft` body, read-only.
- Concurrency: the form carries the version number it started from; if someone published meanwhile, `409 VERSION_CHANGED` and the screen reloads.
- Every publish is its own audit record (the version row: who, when, note).

### 5.3 API

| Method and path | Permission | Purpose |
| :--- | :--- | :--- |
| `GET /approval/processes` | `APPROVAL_DESIGN_VIEW` | exists |
| `GET /approval/processes/:id/versions/:n` | `APPROVAL_DESIGN_VIEW` | exists |
| `POST /approval/processes/:id/versions` | `APPROVAL_DESIGN_MANAGE` | Body `{ basedOnVersion, changeNote, process: {…allowed fields}, steps: [{ stepKey, …allowed fields }] }`; server clones and publishes; returns the new version |
| `POST /approval/processes/:id/preview` | `APPROVAL_DESIGN_VIEW` | Route for a sample requester using the draft values; writes nothing |
| `GET /approval/health` | `APPROVAL_DESIGN_VIEW` | SLA job status, outbox counts, overdue count |
| `POST /approval/outbox/:id/retry` | `APPROVAL_DESIGN_MANAGE` | Re-queue a failed outbox row |

New permission `APPROVAL_DESIGN_MANAGE` (seed in `masters.tbl_Permissions`, grant to the administrator role). If `approval.tbl_Process_Versions` has no `change_note` column, add `change_note NVARCHAR(300) NULL` (AH5 checks).

## 6. Build order and prompts

Run each in order; each is a stop-and-check point.

### AH0 — Scan the old screens (read-only) 🛑
```
Read-only scan, change nothing. In the Next.js app list every screen, component, hook and service that reviews, approves, rejects or
shows approvals: at minimum /app/approvals, /app/hr-review, any approve/reject buttons or modals on /app/requests, /app/requests/mine,
/app/requests/[id] and the list side pane, the sidebar badge, the header bell. For each give: file path, route, what it shows, which API
it calls (flag any call to requisition.tbl_Requisition_Approvals or old /requisition/approvals endpoints), whether it already uses
lib/approval, and a verdict: KEEP, REDIRECT TO HUB, or DELETE. Also report: the current nextAction-like logic (any "can approve" checks
in React), the existing detail-page layout (sticky bar? tabs?), and the exact route and query for resuming a draft. Output a table plus a
list of risks. Do not edit files.
```
🛑 Send me the report before AH1; I will adjust the later prompts to what you actually have.

### AH1 — Hub backend
```
Read docs/APPROVALS-HUB-AND-ACTIONS.md section 3 and APPROVAL-ENGINE-DESIGN.md section 8. Implement GET /approval/instances,
GET /approval/instances/summary and POST /approval/tasks/bulk-decision in the approval module. One shared CTE for list and summary;
visibility exactly as 3.1 (invisible = 404 on direct read, absent from lists); add the two indexes if missing. DTOs with class-validator;
Swagger examples. Tests: each tab, each filter, group by request, visibility for five personas (requester, section head, department head,
BU head, administrator), KPI figures equal list figures, bulk result per task including one TASK_CHANGED, idempotency key reuse.
```
✅ `feat(approval): hub endpoints`

### AH2 — nextAction in the requisition APIs 🛑
```
Read section 4. Add resolveNextAction(facts) as a pure function with a unit test for every row of the table in 4.2 and for delegation,
multiple lines, and precedence. Join the viewer's pending tasks once (own + active delegations) in the requisition listing, the pane
summary and the detail endpoint; return nextAction and secondaryActions. No per-row queries. Do not return ASSIGN_BUDGET_LINE.
Show the SQL and one JSON sample per persona.
```
🛑 Check the personas' samples. ✅ `feat(requisition): next action`

### AH3 — Hub page
```
Read section 3.2 and the AH0 report. Build the four tabs, KPI strip, filter bar (URL-persisted), grouped and flat row cards, bulk approve
modal, empty states, on the existing /app/approvals route. Use lib/approval types and api; add the new calls there. Row cards render only
the row shape from 3.3. Theme from globals.css only; 44px controls. Verify as five personas with screenshots of each tab and the bulk modal;
console clean.
```
✅ `feat(approval-ui): hub`

### AH4 — Next-action buttons and retiring old screens
```
Read section 4 and the AH0 report. Build NextActionButton and use it in the requisition list row, the side pane and the detail sticky bar;
no role or status logic in React. Detail page: handle ?review=1 (scroll to ApprovalPanel, focus the comment box), multi-line selection with
Approve selected. Then apply the AH0 verdicts: redirect old review routes to /app/approvals with the right tab, remove dead components and
services, remove any client-side can-approve checks. Verify every row of 4.2 as the right persona with screenshots.
```
✅ `feat(requisition-ui): next action; chore: retire old review screens`

### AH5 — Approval settings backend
```
Read section 5. Add APPROVAL_DESIGN_MANAGE; POST /approval/processes/:id/versions (clone latest, apply only the allowed fields, validate,
publish as n+1, require change note, 409 VERSION_CHANGED), POST /approval/processes/:id/preview, GET /approval/health,
POST /approval/outbox/:id/retry. Add change_note to tbl_Process_Versions if missing. Tests: running instance stays on its version, rejected
edits to resolvers/order/conditions, validation limits, concurrent publish, preview does not write.
```
✅ `feat(approval): settings api`

### AH6 — Approval settings page
```
Read section 5 and docs/REQUISITION-SETTINGS-GUIDE.md for the page pattern. Build /app/settings/approvals with the four tabs, the
dirty-form save bar, the change note dialog, compare versions, preview, health. Link from Requisition Settings. Hide the Step settings
tab without APPROVAL_DESIGN_MANAGE. Screenshots for viewer and manager; console clean.
```
✅ `feat(approval-ui): settings`

## 7. Done when

- Every old review screen is either redirected or deleted, and nothing calls the legacy approvals table.
- A Department Head sees "Review & approve" on exactly the requests waiting at their step, in the list, the pane and the detail page, and nowhere else.
- The hub's KPI numbers equal the row counts for the same filters.
- A published settings change affects the next submission and not the ones already running.

## 8. Open items

1. Should **bulk approve** exist, or one line at a time only? (Default: yes, approve only.)
2. Should the hub's **In progress** tab be visible to heads for their whole subtree (default), or only to administrators?
3. **Reminder channel**: in-app only for now (decided). Add email later?
4. Should `Raised by me` also appear on the requests list as a filter, or only here? (Default: only here; the list already has "My requests".)
5. Who gets `APPROVAL_DESIGN_MANAGE`? (Default: the administrator role only.)
