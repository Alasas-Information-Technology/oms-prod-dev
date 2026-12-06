# Employee detail page: redesign and build prompts (31 Oct 2026)

Inputs: your screenshot of the current page (`/app/employees/<id>`, DEMO-EM9-002), the HR Review prompt suite (used here only as the **prompt style** reference), and the client's written Overview requirement (general details, approval hierarchy, organization chart, attendance, recent history, efficiency metrics, suggested as three zones 30/45/25).

Visual reference: the Design canvas **Employee Detail Redesign**, boards *1 · Overview* and *2 · Job & Assignment tab with section history*. Export both boards as images into `docs/design/employee-detail/` so the agent can see them. The boards use stand-in colours and font, a 40 px control height, and **sample people** (manager, peers, approvers, leave balances). Take structure, content, spacing rhythm and states from them. Take theme, fonts and control sizes from the app (`globals.css`).

---

## 0. Summary

1. **The current Overview repeats the tabs.** Its four cards are the first rows of four tabs with "+6 more fields" and an "Open" link. It adds nothing a tab does not already show, and it omits most of what the client asked for.
2. **The client's content list is right; the 3-zone grid does not fit as written.** At 1440 px with the 248 px section rail, 30/45/25 leaves zones of about 300, 450 and 250 px. That is too narrow for an org tree or an approval stepper. I kept the three zones and their order, and reflow them: **three columns at 1680 px and wider, two columns from 1280 px, one column below.**
3. **Three client items have no data behind them in this system today:** attendance, efficiency metrics, and approval-step SLA / backup delegate. I do not draw invented numbers for a government HR system. They are built as honest **"not connected"** states. Leave is real (leave module) and is shown when its backend is live.
4. **Approval hierarchy comes from the approval engine**, not from a hand-drawn chain. It shows what the engine will do for a leave request from this employee (line manager, department head when 5 days or more, HR when 10 days or more, over balance or back-dated), described in words.
5. **Completeness gets one definition.** Today the page shows 17%, 3/18 and "20 details still outstanding" with no explanation. The unit is **sections** (3 of 18). Specific gaps are listed as a to-do with a quick-fix link on each. The number comes from one engine (the UX1 progress engine) so create, edit and detail agree.
6. **The page works with the history and versioning work (HV0 to HV12):** version button, "view as of", scheduled-change chips, archived banner, per-section history. Those parts appear only when the backend supports them.
7. **Prompts DV0 to DV9 and DVL are in section 7.** Run order and dependencies are in 7.1.

---

## 1. What is wrong with the current page (from your screenshot)

| # | Finding | Why it matters | Fixed by |
| :--- | :--- | :--- | :--- |
| 1 | Overview shows Employment, Personal, Contact and Work Location cards that are the first rows of tabs, each with "+N more fields" (plain text, not clickable) and "Open" | Duplicates the tabs, forces a click for anything useful, wastes the first screen | 4.3 General details with in-place "Show N more fields" |
| 2 | Client's required items missing: org chart, approval hierarchy, attendance, efficiency. Recent Activity is below the fold | Fails the stated requirement | 4.3 cards |
| 3 | The same facts repeat: name three times (breadcrumb, header, Full Name row), status twice, department three times (header, Contact block, Work Location), email twice, code twice | Noise, and the page looks longer than it is | Header owns identity facts; Overview cards exclude them (4.1) |
| 4 | Three completeness numbers with two units and no explanation: "17%", "3/18", "20 details still outstanding"; the bar is drawn with `\|\|\|` characters | Nobody can tell what to do | 4.2 and 4.3 (sections, plus a to-do list) |
| 5 | "Edit employee", the Active badge and the "v4" chip sit in the top bar, away from the person | Actions far from the thing they act on; the app bar becomes page-specific | 4.1 header |
| 6 | Rail status icons (dashed orange, empty circle) have no label or count | Colour/shape alone, unexplained | 4.2 "2 of 4" text beside a state icon |
| 7 | A "Contact" block under the rail repeats email, department and location | Duplicate, and it scrolls away | Removed |
| 8 | "Not provided" appears 6+ times in plain grey with no action | The page lists problems and offers no fix | "Not provided · Add" when the viewer can edit |
| 9 | No slot for vendor, contract end or probation in the header | Core to an **outsourcing** system | 4.1 header chips |
| 10 | "v4" is unexplained and not clickable | HV adds real versions; this is where they surface | 4.1 version button |
| 11 | Mono, uppercase, low-contrast section labels ("RECORD COMPLETENESS", "CONTACT") | Inconsistent with the rest of the app, harder to read | Sentence-case labels |

---

## 2. The client's suggestion: keep, adapt, drop

| Client item | Decision | Reason |
| :--- | :--- | :--- |
| Content set: general details, approval hierarchy, org chart, attendance, recent history, efficiency | **Keep** | Explicit requirement |
| 3 zones, 30/45/25, order Identity & governance, Hierarchy, Operations | **Adapt** | Keep zones and order; columns at 1680+, two columns at 1280 to 1679 (4.6) |
| Compact org tree: manager, this employee highlighted, direct reports/peers; search; full-screen modal | **Keep** | Built as designed. Peers capped at 2 inline, "+N more peers" |
| "Outsourced" agency badge on the org node | **Keep** | Shown on any person who is outsourced, with vendor name |
| Horizontal approval stepper with hover details | **Adapt** | Steps come from the approval engine. Hover/focus shows name, designation, work email. **No SLA and no backup delegate** (no data, no feature) |
| Steps "Government HOD → Agency Coordinator → Entity HR", scopes "Timesheet" | **Drop** | The engine has no timesheet process and no vendor coordinator step. If the vendor wants an approval role later it is configured in the engine and appears automatically |
| Colour-coded approval scopes | **Adapt** | One scope today ("Leave requests"). Chip colour is never the only signal |
| Completeness ring with quick-fix links ("Missing Visa Copy, Upload Now") | **Keep** | To-do card, 5 next gaps, each with its action |
| 4 fields per card, "Show More (4 fields)" | **Keep** | In place; no navigation |
| Attendance: heatmap, attendance rate, late/early, approved leave | **Defer** | No attendance data source is known. Card says so. Leave days come from the leave module |
| Efficiency: task velocity ring, timesheet punctuality | **Defer, challenge** | Nothing in the system measures these, and the client has not defined them. Ask the client what is measured, by whom, from what |
| Recent activity with "View full history" | **Keep** | 4 events |
| RTL readiness | **Keep** | Logical CSS everywhere from the first line; translation later unless the app already has i18n |

---

## 3. Layout at a glance

**1440 px (two columns), as drawn in board 1**

```
+------------------------------------------------------------------------------------------+
| Breadcrumb (app bar: breadcrumb, search, alerts, user)                                   |
+------------------------------------------------------------------------------------------+
| HEADER  photo | Name | code · designation · department | chips | [Version 4] [Edit] [..] |
+---------------+--------------------------------------------------+-----------------------+
| RAIL 248      | LEFT (3 parts)                                   | RIGHT (2 parts)       |
| completeness  | Organization (tree, search, full chart)          | To do (ring + 5 gaps) |
| Overview      | Approval route (stepper)                         | Leave balance         |
| Record x6     | General details (4 cards, 2x2)                   | Attendance            |
| Audit x2      |                                                  | Efficiency            |
|               |                                                  | Recent activity       |
+---------------+--------------------------------------------------+-----------------------+
```

**1680 px and wider (the client's three zones)**

| Zone (width) | Cards in order |
| :--- | :--- |
| 1 Identity & governance (30%) | To do, General details (single column) |
| 2 Hierarchy (45%) | Organization, Approval route |
| 3 Operations (25%) | Leave balance, Attendance, Efficiency, Recent activity |

Below 1280 px: one column in the order Organization, Approval route, To do, General details, Leave, Attendance, Efficiency, Recent activity. Below 1024 px the rail becomes a horizontal strip (4.6).

---

## 4. Page anatomy and rules

### 4.1 Header (one place for identity and actions)

| Part | Rule |
| :--- | :--- |
| Photo | 64 px, initials when none (Arabic and Latin initials both handled) |
| Name | One `h1`. The full name is **not** repeated in any Overview card (breadcrumb, header and the highlighted org node are the only places) |
| Line 2 | employee code (mono), designation, department. Wraps, never truncates the name |
| Chips | **Status** (icon dot + word, never colour alone), **Employment type**, **Work location**, **Joined 3 Aug 2025 · 1 yr 2 mo**. For outsourced staff add **Vendor name** and **Contract ends in N days** (amber when 60 days or fewer, text changes to "Contract ended" after the date). Add **Probation ends in N days** when on probation |
| Actions | **Version N** button (only when versioning exists), **Edit employee** (primary, absent when not permitted), **More** menu (Archive and similar, each permission-gated and absent when not permitted) |
| App bar | On this route it shows only the breadcrumb, search, alerts and user. Status, version and Edit are **moved out** of it |
| Scroll | After the header scrolls out, a **compact header** (photo 40 px, name, code, designation, status, version, Edit) sticks under the app bar. No layout jump |
| Banners (below header, only when true) | **As-of** (viewing version N), **Archived** (with Reinstate when permitted), **Scheduled change** chips (4.5) |

### 4.2 Section rail (248 px)

- Top: **Record completeness** with a real progress bar, percentage and text "3 of 18 sections complete · 15 left". No drawn characters.
- Groups: Overview; **Record** (Personal Information, Career & Records, Family & Sponsorship, Documents, Benefits & Assets, Job & Assignment); **Audit** (Activity, History).
- Each Record item shows **"n of m"** sections complete with its state icon (empty / half / check / locked); an amber count for partial. Icon and text, never colour alone.
- History shows the version number only when versions exist, and is **absent** without `EMPLOYEE_HISTORY_VIEW`.
- The old Contact block is removed.

### 4.3 Overview cards

| Card | Shows | Source | Not-OK states |
| :--- | :--- | :--- | :--- |
| **Organization** | Path (business unit › department › section). Manager, this employee (highlighted, "This employee"), up to 2 peers + "+N more peers", direct reports (dashed "No direct reports" when none). Outsourced people carry a vendor badge. **Find a person** search and **Open full organization chart** | `overview.organization` | No manager: tree starts at this employee with "No reporting manager" and an Assign link (only if permitted). Forbidden: card absent. Error: card-level retry |
| **Approval route** | Per process (one today: "Leave requests"): ordered steps with role, person, and the condition in words ("Every request", "5 days or more", "10 days or more, over balance, or back-dated"). Footnote: shown from today's structure, the route is fixed at submit | `overview.approvalRoute` | Not connected until the leave process exists. A step with nobody to resolve shows "No approver set" in amber with the reason ("This employee has no reporting manager") and a fix link when permitted |
| **General details** | Four cards (Employment, Personal, Contact, Work location), 4 fields each, **Show N more fields** in place, **Open** to the tab. Excludes what the header already shows: names, code, status, department, designation | Profile payload (as-of aware) | Missing value: "Not provided" and **Add** when the viewer can edit that field |
| **To do** | Ring with percent, "n sections to complete", "3 of 18 sections complete · 20 details missing", the **next 5 gaps** (label, section, action link), **See all N missing details** | The progress engine run on the profile payload | Complete: "This record is complete" success state, no list |
| **Leave balance** | Per plan: "22 of 30 days left" with a bar (text always present), "No leave booked in the next 30 days" or the next booking, Open leave | `overview.leave` | Not connected when the leave module is not live. Forbidden: card absent |
| **Attendance** | **Not connected** panel: what will appear and that an administrator must connect a source. A configure button appears **only if** a settings route exists and the viewer has its permission | `overview.attendance` | Always not connected until a data source is chosen (open item 1) |
| **Efficiency** | Same | `overview.efficiency` | Same (open item 2) |
| **Recent activity** | 4 events: sentence, actor, date and time, version chip `v4` (only if versions exist). **View full history** (to History when allowed, otherwise Activity) | `overview.activity` | None: "No changes recorded yet" |

Dates read `4 Aug 2026, 09:18` in the organization's time zone (not the browser's). Durations read `1 yr 2 mo`. No status codes, permission names, field keys, IDs or the words null/undefined anywhere.

### 4.4 Tabs (the six Record tabs, Activity, History)

Read-only **section cards** in the same pattern as the create page (title, status, fields), shown in view mode. Board 2 is the reference.

- Page title, "n of m sections complete", **History of this section** (toggle, only when versions exist) and **Edit this section** (absent when not permitted).
- A **missing details** banner at the top when required details are absent, with an action link per item.
- Each section card carries **In force since <date>** (effective-from of the current row) when versions exist. Collections show **From / To** columns; the open row shows a green **Current** chip. Nothing is ever shown as deleted: ended rows stay in the table.
- Restricted sections (for example Disciplinary) show a **locked** card, consistent with the create-page decision. Restricted cards on the Overview are **absent** instead.
- **History of this section** panel: only changes to that section, newest first: version, date and time, actor, one sentence, before → after chips for single values, **View as of vN**. A footer link opens the full History tab. A note says other sections are not listed.

### 4.5 Versions, view as of, scheduled changes, archive

| Element | Rule |
| :--- | :--- |
| Version button | "Version 4 · Current". Opens a menu: Current, the last 10 versions (number, date, who), **All versions** (History tab). Choosing one sets `?asOfVersion=N` |
| As-of mode | Banner: "Viewing version 2 as it was on 22 Oct 2026, 11:05. Read-only." with **Return to current version**. Every tab and card reads as of N. Edit, Archive and quick-fix links are **absent**. The progress engine runs on the as-of profile, so completeness is as of N too |
| Cards that are not part of the record (organization, approval route, leave, attendance, efficiency) | Stay visible with a **Today** tag and tooltip "Not stored in the employee's history" |
| Scheduled changes | Chips under the header: "Grade changes on 1 Nov 2026" with a popover (what changes, from when, who scheduled) and **Cancel** when permitted |
| Archived | Banner "Archived on 12 Oct 2026. This record is read-only." with **Reinstate** only for `EMPLOYEE_ROLLBACK`. Edit absent |
| Version conflict | Existing handling from HV10 is reused. The detail page adds none of its own |

### 4.6 Responsive, RTL and accessibility

| Width | Layout |
| :--- | :--- |
| 1680 and up | Rail + three zones |
| 1280 to 1679 | Rail + two columns |
| 1024 to 1279 | Rail collapses to a horizontal strip of section tabs with a completeness popover; one column |
| Under 1024 | Header wraps (actions below), strip scrolls horizontally, one column; org tree stacks (manager, this employee, peers list) |

- **Logical CSS only** in all new files: `ms-/me-/ps-/pe-/start-/end-/text-start/text-end/rounded-s/e`, never `ml/mr/pl/pr/left/right`. Chevrons and the approval arrows mirror in RTL. Tree connectors use logical offsets.
- Layout is tested with `dir="rtl"` on the English strings. Translation itself waits for the app's i18n (open item 5).
- Cards are `section` elements with `aria-labelledby`; the tree is a labelled list with `aria-current` on the selected node; the stepper is an ordered list; progress bars have text equivalents; focus is visible on every control; Esc closes the org modal and returns focus to its opener; reduced motion removes transitions.
- Controls: the board draws buttons at 40 px for density. In the app follow the existing control sizes and keep every interactive target at **44 px or more** (visually smaller icon buttons get padding for the hit area).

---

## 5. API contract

Base `/workforce/employees`. The profile (`GET /:id`, with `asOfVersion` from HV3) already carries everything the details cards and the progress engine need. Add **one** read endpoint for what the profile cannot give.

`GET /:id/overview?asOfVersion=N` (optional)

```
{
  employeeId: string,
  version: { current: number, viewing: number, isCurrent: boolean } | null,   // null until HV exists
  archived: { on: ISO date, byName: string, reason: string | null } | null,
  scheduledChanges: [ { id, sectionLabel, summary, effectiveFrom: ISO date } ],   // [] until HV exists
  organization:  Section<OrgPosition>,
  approvalRoute: Section<{ routes: Route[] }>,
  leave:         Section<LeaveSummary>,
  attendance:    Section<AttendanceSummary>,
  efficiency:    Section<EfficiencySummary>,
  activity:      Section<ActivityEvent[]>
}

Section<T> =
  | { status: "OK", data: T }
  | { status: "NOT_CONNECTED", reason: string }      // human sentence, shown on the card
  | { status: "FORBIDDEN" }                          // card is absent
  | { status: "ERROR", requestId: string }           // card shows a retry

Person        = { employeeId, displayName, initials, designation, photoUrl | null,
                  isOutsourced, vendorName | null, canOpen }
OrgPosition   = { path: [{ id, name }], manager: Person | null, self: Person,
                  peers: { total, items: Person[] },        // up to 4
                  directReports: { total, items: Person[] } } // up to 4
Route         = { processLabel, scopeLabel, steps: [ { order, roleLabel, approver: Person | null,
                  conditionText, state: "RESOLVED" | "NO_APPROVER", note: string | null } ] }
LeaveSummary  = { balances: [ { planName, entitled, used, pending, available, unit: "days" | "hours" } ],
                  upcoming: [ { from, to, days, statusLabel } ] }       // next 30 days
ActivityEvent = { id, at: ISO instant, actorName, summary, versionNo: number | null, tab: string | null }
```

Rules:
1. **Each section resolves on its own.** One failing section returns `ERROR` for that section only and is logged with the employee id and a request id.
2. **No raw codes in any display string.** `conditionText`, `summary`, `reason`, `statusLabel` are finished sentences produced on the server from label maps. Unknown input becomes a neutral sentence, never JSON.
3. **Visibility is the same as `GET /:id`.** An employee the actor cannot see returns 404. A section the actor may not see returns `FORBIDDEN`.
4. **As-of:** `activity` is filtered to versions up to N. The other sections describe today.
5. **Contributors.** Leave, attendance, efficiency and approval routes are supplied by the modules that own them, through a registry the employees module exports (same pattern as the approval adapters: register in `onModuleInit`, duplicate keys refused). The employees module never imports leave or attendance. A section with no contributor is `NOT_CONNECTED`.
6. **Org chart for the full-screen view:** `GET /:id/org-chart?up=3&down=2&limit=40` returns nodes with `parentId`, only people the actor may see in the directory.
7. Dates are ISO in the API; the UI formats them.

Completeness is **not** an API field. The frontend runs the progress engine from UX1 on the profile payload, so create, edit and detail agree and as-of works without extra backend code.

---

## 6. Decisions and my defaults (tell me which is wrong)

| ID | Decision | Default |
| :--- | :--- | :--- |
| D1 | The Overview shows only what tabs do not, plus General details (client requirement) | Yes |
| D2 | Columns | 3 at 1680+, 2 at 1280 to 1679, 1 below |
| D3 | Completeness unit and source | Sections (18 today), UX1 engine on the profile; "details missing" shown as a secondary number |
| D4 | Attendance and efficiency | "Not connected" cards, no numbers, until a source is chosen |
| D5 | Leave | From the leave module through a contributor; not connected until the leave backend is live |
| D6 | Approval route | The engine's leave route in words; no timesheet, vendor, SLA or delegate |
| D7 | Contract warning | Amber text chip at 60 days or fewer, "Contract ended" after |
| D8 | Time zone for displayed times | The organization's (Asia/Dubai), not the browser's |
| D9 | As-of mode | Record cards as of N; non-record cards tagged "Today" |
| D10 | Forbidden on Overview | Card absent. Restricted section inside a tab: locked card |
| D11 | RTL | Logical CSS now, layout tested with `dir="rtl"`, translation when i18n exists |
| D12 | Configure buttons on not-connected cards | Only when a settings route exists and the viewer has its permission |
| D13 | Who can see the Overview | Same visibility as the profile. History, rollback and archive follow the HV permissions |
| D14 | Connected attendance/efficiency designs | Designed when the data source is chosen, not before (no untestable UI) |

---

## 7. Prompts (for Antigravity)

### 7.1 Order and dependencies

| Prompt | Needs | Notes |
| :--- | :--- | :--- |
| DV0 | nothing | Read-only audit. Run any time |
| DV1 to DV6 | EM0 to EM10 done | Work without HV. Version, scheduled, archive and section-history parts appear only when the backend provides them |
| DV7 | HV3, HV7, HV10 done | Stops with a report if they are not |
| DV8, DV9 | DV1 to DV7 | |
| DVL | LV3 (leave requests API) done | Small. Run after DV2 when leave is ready |

Run DV0 first and send me the audit. Order: DV0, DV1, DV2, DV3, DV4, DV5, DV6, (DVL), DV7, DV8, DV9, then DV10 (section 10) if the DV9 report has gaps.

### 7.2 House rules for every prompt

Put this file in `docs/EMPLOYEE-DETAIL-REDESIGN.md` and the two board images in `docs/design/employee-detail/`.

1. Read `CLAUDE.md`, this spec, `docs/EMPLOYEE-CREATE-REDESIGN.md` (section 4 rules, UX1 engine), `docs/EMPLOYEE-HISTORY-AND-VERSIONING.md` (sections 7 and 10), `docs/APPROVAL-ENGINE-DESIGN.md`, `docs/LEAVE-APPROVAL-ENGINE-INTEGRATION.md`, and for backend work `docs/NESTJS-STRUCTURE-SIMPLIFICATION.md`.
2. Theme, fonts and control sizes from `globals.css` and the existing components. The boards use stand-in values; **do not copy hex colours or the board font**.
3. No mock or placeholder data in shipped code. Sample people exist only in test files (component fixtures) and in end-to-end data created through the real APIs.
4. Never show status codes, permission names, field keys, IDs, `null`, `undefined`.
5. Dates via the shared date util in the organization's time zone (`4 Aug 2026, 09:18`). Money via `lib/money.ts` (none on this page). Numbers `tabular-nums`.
6. Not permitted means **absent**, not disabled (a locked card in a tab for a restricted section is the one exception).
7. Logical CSS properties only in new files.
8. No new library without reporting it first and waiting. Reuse components found in DV0.
9. Backend: Controller → Service → Repository, raw parameterised SQL through the existing DataSource, class-validator DTOs, one module folder level, other modules called only through their exported services, no table reads across modules.
10. **Evidence rules (from the HV11 review).** Real SQL Server dev database, never production. Real logins with real permissions (no token with `*`). A skipped test counts as FAIL. No illustrative output: paste the actual command and its actual output. If something could not be proven write NOT PROVEN, never PASS.
11. Finish every prompt with a verify table: `check | expected | actual | pass`. One commit per prompt.

### DV0: Discovery (read-only) 🛑

```
CONTEXT
OMS frontend (Next.js, React, TypeScript, Tailwind, shadcn/ui) and backend (NestJS, raw SQL, SQL Server).
Read docs/EMPLOYEE-DETAIL-REDESIGN.md fully, CLAUDE.md, and the images in docs/design/employee-detail/.
Change nothing. Write docs/EMPLOYEE-DETAIL-AUDIT.md.

TASK — answer each point with file paths and line numbers. "Not found" is an acceptable answer; a guess is not.
1) Current page: route files, layout, every component, hooks and the requests made by /app/employees/[id]. How the app bar gets the Active badge, the "v4" chip and the Edit employee button. What "v4" means today (a column? computed?). What the Activity and History tabs show now and from which source.
2) Completeness: where 17%, 3/18 and "20 details still outstanding" come from; the list of the 18 sections and the tab each belongs to; how "details" are counted. Does the UX1 progress engine exist (lib/employees/form/...), and can it take a full profile payload as input?
3) Profile endpoint: GET /workforce/employees/:id response shape, masking, permission checks, and whether asOfVersion is supported.
4) Organization: the queries and services that give the unit path, department head, reporting manager, peers and direct reports; any org-chart component or library already in the repo; the directory search endpoint (params, permission scope, response).
5) Approval engine: the exported services. Can a route for subject LEAVE_REQUEST be described for a given employee without creating a request? What does engine.preview need as context? Is process LEAVE_STANDARD seeded? Which processes are bound to employee-related subjects?
6) Leave: which of LV0 to LV8 are done; does GET /leave-balances/me?employeeId= exist. Attendance: any table, API, machine-code integration or summary (search machine_code, punch, attendance). Efficiency: any table or API. State exists / does not exist for each.
7) HV status: which of HV0 to HV12 are done. Do these exist: GET /:id/versions, /history/:section, ?asOfVersion, scheduled changes, archive, reinstate, and the frontend History tab?
8) Reusable UI: Card, Tabs, Chip/Badge, Avatar, Dialog, Popover, Tooltip, Combobox, Skeleton, EmptyState, Progress, date/time util (which time zone does it use?), permission hook, toast. Is there an i18n library or locale files? Count physical vs logical Tailwind classes (ml- mr- pl- pr- left- right- text-left text-right vs ms- me- ps- pe- start- end- text-start text-end) under components/oms/employees. Any dir handling?
9) Tests: Playwright config; how personas and logins are created; how to run against the real backend and a real dev DB; existing employee detail tests.
10) Every file of the current detail page classified KEEP / REBUILD / DELETE with the reason, and which other routes import it.

FINISH with: questions the spec does not answer, risks, and a table "need | exists? | path | reuse or build".
```
🛑 Send me the audit.

### DV1: Overview API: module, envelopes, header facts, activity

```
CONTEXT
Read spec sections 4.1, 4.3, 5, 6, the DV0 audit, NESTJS-STRUCTURE-SIMPLIFICATION.md, and HV doc sections 3 and 7 (only what exists per the audit).

TASK 1 — Module. Add an overview sub-feature to the employees module (follow the layout the audit found: module, controller, service, repository, dto, types). Route GET /workforce/employees/:id/overview with optional asOfVersion. Reuse the visibility and permission checks of GET /:id (call them, do not copy them). An id the actor cannot see returns 404, same as GET /:id.
TASK 2 — Section envelope helper: { status: OK | NOT_CONNECTED | FORBIDDEN | ERROR, data?, reason?, requestId? }. Every section resolves in its own try/catch. An exception becomes ERROR with a requestId and is logged with the employee id. It never fails the whole response.
TASK 3 — Header facts: version { current, viewing, isCurrent }, archived { on, byName, reason }, scheduledChanges. Each is null / empty exactly when the versioning tables do not exist (detect from the audit result; no TODO flags in code).
TASK 4 — Activity: last 8 events as { id, at, actorName, summary, versionNo, tab }. Source is the version tables when HV exists, else the existing audit log. The summary is a finished sentence built from a label map (section and field to human label), never a column name or code; an unknown field becomes "Details updated". With asOfVersion N only versions up to N.
TASK 5 — Organization, approvalRoute, leave, attendance, efficiency return NOT_CONNECTED with a one-sentence reason for now. DV2 replaces the first two.
TASK 6 — Contributor registry exported by the employees module: register({ key, resolve }), keys approvalRoute | leave | attendance | efficiency, duplicates refused (approvalRoute may be registered by several modules and their routes are concatenated). The overview service calls registered contributors; none registered means NOT_CONNECTED. Unit tests.
TASK 7 — Swagger DTOs with envelope types.
TASK 8 — Tests against the real dev database: actor in scope, out of scope (404), asOfVersion, ERROR isolation (force one contributor to throw; the rest still return), no GUID or snake_case key inside any display string.
Do not touch GET /:id.
```
✅ `feat(employee-overview): endpoint, envelopes, header facts, activity, contributor registry`

### DV2: Overview API: organization, org chart, approval route support

```
CONTEXT
Read spec 4.3, 5 (organization, approvalRoute, org-chart) and the DV0 audit points 4 and 5.

TASK 1 — organization. Path from the organization unit hierarchy of the employee's placement (names only). Manager = current reporting manager or null. Peers = active employees with the same reporting manager, excluding this employee, ordered by name, total plus the first 4. Direct reports = active employees whose reporting manager is this employee, total plus first 4. Person.canOpen follows the viewer's visibility; people the viewer cannot open still appear with name and designation if the directory shows them. Archived and ended employees are excluded. Use the current-state views when HV exists, else the current tables.
TASK 2 — GET /:id/org-chart?up=3&down=2&limit=40: nodes with parentId and the same Person shape, hard limit, only people the actor may see in the directory.
TASK 3 — approvals module: add an exported read-only method describeSteps({ processKey, resolveContext }) that returns for each active step: order, roleLabel, resolved approver (or none with a reason) ignoring conditions, and conditionText. Write conditions-to-words.ts: a pure formatter for the conditions JSON (all/any, eq ne gt gte lt lte in nin exists) with a phrase table for known fields (requestedDays, hrApprovalRequired, exceedsBalance, isRetroactive, forceHr, lineManagerResolved). Unknown shape or field gives "Depends on the request". It never returns JSON. Unit tests for every operator, nested all/any, and the LEAVE_STANDARD seed.
TASK 4 — approvalRoute section: the overview service stays generic; modules that own subjects register a contributor (see DVL for leave). If the leave module is already merged, run DVL now. Otherwise the section stays NOT_CONNECTED.
TASK 5 — Tests on the real dev DB: employee with manager, peers and reports; employee with no manager (manager null, tree still valid); top of organization; employee with 40 peers (only 4 returned, total correct); archived peer excluded; out-of-scope viewer; org-chart limit enforced.
```
✅ `feat(employee-overview): organization, org chart, route description`

### DVL: Leave contributor (after LV3; run with or right after DV2)

```
CONTEXT
Read LEAVE-APPROVAL-ENGINE-INTEGRATION.md sections 4, 5 and the DV2 result.

TASK — In the leave module register two contributors from onModuleInit, importing only the registry exported by the employees module:
 a) leave: balances per plan for the employee (entitled, used, pending, available, unit) and bookings in the next 30 days (approved and pending, with a finished statusLabel). Visible to the employee, their approvers by hierarchy, and LEAVE_REQUEST_VIEW_ALL; otherwise FORBIDDEN.
 b) approvalRoute: one route "Leave requests" built from the leave module's context builder (line manager resolved from the employee, department) and approvals.describeSteps; scopeLabel "Leave requests". A step with no approver returns state NO_APPROVER and a note in words.
Tests on the real dev DB with real logins: employee, their line manager, HR admin, an unrelated user (FORBIDDEN), an employee with no manager (step 1 NO_APPROVER), an employee who is the department head (the step is explained, not hidden).
```
✅ `feat(leave): overview contributors`

### DV3: Frontend foundation: data, header, rail, banners

```
CONTEXT
Read spec 4.1, 4.2, 4.5, the DV0 audit, the board images. This replaces the current detail shell.

TASK 1 — Data. Types for the overview response. Hooks useEmployeeProfile(id, asOf) (reuse the existing one) and useEmployeeOverview(id, asOf), fetched in parallel, both keyed by asOfVersion from the URL (?asOfVersion=N). A failed overview never blocks the profile and the reverse.
TASK 2 — Header per 4.1: photo or initials, name, code / designation / department, chips (status with dot, employment type, location, joined + tenure; outsourced: vendor and contract-ends chip; probation chip), actions (Version button only if overview.version is not null; Edit employee; More menu items by permission). Contract rule: amber text chip at 60 days or fewer, "Contract ended" after the date. Move Active, version and Edit out of the app bar for this route; the app bar keeps the breadcrumb.
TASK 3 — Compact header that sticks under the app bar once the header scrolls out (IntersectionObserver sentinel, no layout shift).
TASK 4 — Rail per 4.2: completeness bar and text from the UX1 progress engine on the profile (if that engine does not exist or cannot take a profile payload, STOP and report; do not write a second rule set); groups; per-tab "n of m" with state icon and text; History item absent without EMPLOYEE_HISTORY_VIEW or when versions do not exist; the Contact block removed.
TASK 5 — Banners (as-of, archived, scheduled-change chips) as presentational components fed by props, shown only when the data says so. Behaviour comes in DV7.
TASK 6 — Skeletons at final height; the page must not reflow when data arrives.
TASK 7 — Component tests and screenshots at 1920, 1440, 1024 and 390 px for: complete employee, 17% employee, outsourced with contract ending in 38 days, long name, no photo, archived.
```
✅ `feat(employee-detail): header, rail, banners and data layer`

### DV4: Overview left zone: organization, approval route, general details

```
CONTEXT
Read spec 4.3 (first, second and third rows), 4.6 and the board 1 image.

TASK 1 — Organization card. CSS-only tree (grid with logical offsets): manager, this employee highlighted ("This employee"), up to 2 peers and "+N more peers", direct reports or the dashed "No direct reports". Vendor badge on outsourced people. Nodes are links only when canOpen. aria: labelled list, aria-current on the selected node. No manager: start at this employee, show "No reporting manager" and an Assign link only when permitted.
TASK 2 — Find a person: the existing combobox, directory search endpoint, debounce 250 ms, minimum 2 characters; choosing a result opens the full chart centred on that person.
TASK 3 — Full chart dialog: existing Dialog, focus trap, Esc closes and returns focus, nodes from /org-chart, expand and collapse, "Center on this employee", keyboard arrows between nodes. No new library unless DV0 found none usable; report first.
TASK 4 — Approval route card: ordered list with arrows (mirrored in RTL), role, person, condition text exactly as the API sends it, state NO_APPROVER in amber with the note and a fix link when permitted. Several routes: segmented control. Not connected: the reason sentence.
TASK 5 — General details: four cards from config lib/employees/detail/overview-fields.ts (card, ordered field keys, 4 shown by default). Excluded keys: names, code, status, department, designation. "Show N more fields" expands in place with aria-expanded. Missing value: "Not provided" and an Add link only if the viewer can edit that field; the link target comes from one function employeeFixLink(employeeId, gap) that opens the existing edit experience at the right step and section and focuses the field (report how the edit flow works first). Open goes to the tab.
TASK 6 — FORBIDDEN section: render nothing. ERROR: card with a retry that refetches the overview only.
TASK 7 — Tests: tree states (full, no manager, no reports, 40 peers), keyboard path, search, dialog focus handling, show more, forbidden and error.
```
✅ `feat(employee-detail): organization, approval route, general details`

### DV5: Overview right zone: to-do, leave, attendance, efficiency, activity

```
CONTEXT
Read spec 4.3 (to-do, leave, attendance, efficiency, activity rows) and the board 1 image.

TASK 1 — To do card: ring with percent, "n sections to complete", "3 of 18 sections complete · 20 details missing", the next 5 gaps ordered by: required-to-create items, then identity documents, then tab order; each with a human label, its section and an action word (Add, Upload, Choose) linking through employeeFixLink. "See all N missing details" opens a dialog with every gap grouped by section. When nothing is missing: "This record is complete". The counts come from the progress engine only; the numbers here, in the rail and in the dialog must be equal.
TASK 2 — Leave card from overview.leave: one row per plan (available of entitled, bar plus text), next booking or "No leave booked in the next 30 days", Open leave link. Not connected: the reason sentence.
TASK 3 — Attendance and Efficiency cards: the not-connected panel from the board with the reason sentence from the API. No numbers, no placeholder charts. A configure button only when DV0 found a settings route and the viewer has its permission, otherwise none.
TASK 4 — Recent activity: 4 events, date `4 Aug 2026, 09:18` in the organization time zone, actor, version chip only when versionNo is present, "View full history" to History when allowed, otherwise to Activity. Empty: "No changes recorded yet".
TASK 5 — Zones: assemble the Overview so the cards sit in the three-zone order at 1680 px and wider and the two-column order below (spec section 3).
TASK 6 — Tests: counts equal across rail, card and dialog for four employees (17%, 50%, 100%, outsourced); fix link opens the right place and, after saving, the item leaves the list and the numbers update; not-connected cards contain no digits.
```
✅ `feat(employee-detail): to-do, leave, attendance, efficiency, activity`

### DV6: Record tabs and section history

```
CONTEXT
Read spec 4.4 and the board 2 image. Reuse the create page's section components in view mode (UX4 to UX6); do not rebuild field rendering.

TASK 1 — Shared parts: SectionCard (title, status chip, optional "In force since" chip), FieldRow (label, value, Not provided + Add), CollectionTable (From and To columns, green Current chip on the open row), MissingBanner, LockedSectionCard.
TASK 2 — The six Record tabs in view mode using those parts. Page header: title, "n of m sections complete", History of this section (toggle, only when versions exist), Edit this section (absent when not permitted; opens the existing edit experience at that section).
TASK 3 — Missing banner from the progress engine for that tab, with an action link per item.
TASK 4 — In force since: from effective_from of the current row when the profile payload provides it; otherwise omit the chip. Collections show ended rows too; nothing is shown as deleted.
TASK 5 — Section history panel from GET /:id/history/:section: version chip, date and time, actor, sentence, before → after chips for single values, View as of vN (sets ?asOfVersion=N), footer link to the History tab, note that other sections are not listed. Panel is a side column at 1280 px and wider, a bottom sheet below. Absent entirely when the endpoint does not exist.
TASK 6 — Restricted sections: LockedSectionCard with one sentence of explanation, no field keys.
TASK 7 — Tests: each tab for a populated and an empty employee; locked section for a low-privilege user; panel with 0, 1 and 30 entries.
```
✅ `feat(employee-detail): record tabs and section history`

### DV7: Versions, view as of, scheduled changes, archive 🛑

```
CONTEXT
Read spec 4.5, HV doc sections 7 and 10, and the DV0 audit point 7. If GET /:id/versions, ?asOfVersion, scheduled changes or archive/reinstate are missing, STOP and report which; do not mock them.

TASK 1 — Version button menu: Current, the last 10 versions (number, date, actor), All versions (History tab). Choosing sets ?asOfVersion=N; Current clears it.
TASK 2 — As-of mode: banner "Viewing version 2 as it was on 22 Oct 2026, 11:05. Read-only." with "Return to current version". Every tab, the rail counts and the completeness read as of N. Edit, Archive, quick-fix links and Add links are absent. Non-record cards (organization, approval route, leave, attendance, efficiency) get a Today tag with a tooltip.
TASK 3 — Scheduled changes: chips under the header, popover with what changes, from when, who scheduled, and Cancel when permitted (reuse the HV10 call).
TASK 4 — Archived: banner and Reinstate (EMPLOYEE_ROLLBACK only, reuse the HV10 confirmation); Edit absent.
TASK 5 — Deep links: a URL with ?asOfVersion=N opens directly in as-of mode on any tab; an unknown N shows a not-found message with a link back to current.
TASK 6 — Tests with real data: change two sections, view as of the first version and prove header, tabs and counts match that version; scheduled change create and cancel; archive and reinstate; low-privilege user sees no version menu, no Reinstate.
```
🛑 Send me the report.
✅ `feat(employee-detail): versions, as-of, scheduled changes, archive`

### DV8: Responsive, RTL, accessibility, states and cleanup

```
CONTEXT
Read spec 4.6 and the DV0 classification list.

TASK 1 — Responsive: 1680 and up three zones, 1280 to 1679 two columns, 1024 to 1279 rail as a horizontal strip with a completeness popover, under 1024 header wraps, strip scrolls, org tree stacks. Screenshots at 1920, 1680, 1440, 1280, 1024, 768, 390.
TASK 2 — RTL: run the pages with dir="rtl" on English strings. Mirror chevrons and approval arrows, tree connectors via logical offsets, rail on the inline start. Write scripts/check-logical-css.sh that fails on ml- mr- pl- pr- left- right- text-left text-right rounded-l rounded-r in every file added by DV3 to DV7 and run it. Screenshots in RTL at 1440 and 390.
TASK 3 — States: loading skeletons at final height (measure layout shift with a PerformanceObserver; report the number), per-card error with retry, empty states with the copy from spec 4.3, long names and long department names wrap, 0 and 40 peers, no photo, Arabic name.
TASK 4 — Accessibility: axe on every state above (serious and critical must be 0), full keyboard path through header, rail, tree, dialogs, to-do links; focus visible; reduced motion removes transitions; screen reader names on icon buttons.
TASK 5 — Copy and display audit: a Playwright test that reads the DOM text of every Overview state and fails on UPPER_SNAKE words, camelCase or snake_case tokens, GUIDs, null, undefined, NaN, [object Object]; and fails when the employee's full name appears more than three times (breadcrumb, header, highlighted org node) or the employee code more than twice.
TASK 6 — Cleanup: delete the files classified DELETE or REBUILD in DV0 only after the new page is live; prove with grep that nothing imports them; the old routes and tests still pass.
```
✅ `feat(employee-detail): responsive, rtl, accessibility, cleanup`

### DV9: End-to-end verification and report 🛑

```
CONTEXT
Read spec section 8 (acceptance) and the House rules, especially rule 10 (evidence).

TASK 1 — Seed through the real APIs on the dev DB, in a clearly marked set (employee numbers prefixed DV-): a 17% employee, a 100% employee, an outsourced employee with a contract ending in 38 days, an employee with no manager, a manager with 6 reports, an archived employee, an employee with a scheduled change, an employee with an Arabic name, an employee with 40 peers. Record how they were created. Never touch other data.
TASK 2 — Real logins: HR admin, line manager of one seeded employee, a low-privilege user (no EMPLOYEE_HISTORY_VIEW, no EMPLOYEE_ROLLBACK, no sensitive-section permission), and a user with no access to the employee. No token carries *.
TASK 3 — Run every check in section 8 against the real backend. For each check: the command or Playwright test name, the actual output, the screenshot path. Save screenshots in docs/evidence/employee-detail/. Skipped tests count as FAIL.
TASK 4 — Report docs/EMPLOYEE-DETAIL-ACCEPTANCE.md with the table "id | check | evidence | pass". Use NOT PROVEN where something could not be proven. List deviations from the spec and open risks. State total tests, skipped (must be 0), and console errors (must be 0).
```
🛑 Send me the report.
✅ `test(employee-detail): end-to-end verification`

---

## 8. Acceptance (used by DV8 and DV9)

| ID | Check |
| :--- | :--- |
| A1 | Overview loads with the profile request and one overview request; no per-card request |
| A2 | Forcing one overview section to throw returns ERROR for that section only; the other cards render |
| A3 | Rail percent, rail text, To-do headline and the See-all dialog agree for four employees; per-tab "n of m" adds up to the total; "details missing" equals the number of rows in See all |
| A4 | Full name appears at most 3 times on the Overview (breadcrumb, header, highlighted org node); code at most 2; no Overview card repeats status or department |
| A5 | DOM scan finds no UPPER_SNAKE words, camelCase or snake_case tokens, GUIDs, null, undefined, NaN or [object Object] in any state |
| A6 | Attendance and Efficiency contain no digits and no chart while not connected; Leave numbers equal the leave API response; Leave is not connected when its backend is absent |
| A7 | Low-privilege user: no Edit, no Version menu, no History item, no Reinstate in the DOM (absent, not disabled); a restricted section shows a locked card; forbidden Overview cards are absent |
| A8 | `?asOfVersion=2` shows the record as at version 2 (header, tabs, counts), the read-only banner, no edit or fix links, Today tags on non-record cards, and Return to current works |
| A9 | Archived employee: banner, Reinstate only for EMPLOYEE_ROLLBACK, Edit absent |
| A10 | Scheduled change chip appears with the right text and Cancel removes it |
| A11 | Org card states: full, no manager, no direct reports, 40 peers (2 shown, "+38 more peers", total correct), outsourced badge, archived peer excluded |
| A12 | Org dialog: focus moves in, trap holds, Esc closes and restores focus, arrows move between nodes, search centres on the chosen person |
| A13 | Approval route: steps equal the engine's route in words; no JSON; employee with no manager shows NO_APPROVER with the reason; employee who is the department head shows the explained step |
| A14 | Header: outsourced chips with vendor and contract days; amber at 60 days or fewer; "Contract ended" after; probation chip when on probation |
| A15 | Quick fix: a to-do link opens the right place focused on the field; after saving, the item leaves the list and all counts update |
| A16 | Dates use `4 Aug 2026, 09:18` in the organization time zone for events created at known instants; durations read `1 yr 2 mo` |
| A17 | Layout screenshots at 1920, 1680, 1440, 1280, 1024, 768, 390 show the specified columns and no horizontal page scroll |
| A18 | RTL screenshots at 1440 and 390 show a mirrored layout with no overflow; scripts/check-logical-css.sh passes |
| A19 | axe: 0 serious and 0 critical on all states; keyboard-only run completes header, rail, tree, dialogs and to-do |
| A20 | Layout shift while loading is below 0.05 and the number is reported |
| A21 | Console is clean and no request fails in any test |
| A22 | Old detail files are gone, nothing imports them, existing employee routes and tests still pass |
| A23 | The overview endpoint response time is reported for the 40-peer employee; it must not grow with the number of peers |
| A24 | Evidence rules met: real DB, real logins, 0 skipped, no illustrative output |

---

## 9. Open items for you

Reply with the number and your answer; anything you do not answer keeps the default.

1. **Attendance source.** The create page has a "machine code" field under Work setup, which suggests a time and attendance device. Is there a punch table or an integration planned? DV0 will report what exists. Until you choose, the card stays "not connected".
2. **Efficiency metrics.** What exactly does the client want measured, by whom, from what? My advice is to ask the client before any metric appears; showing a made-up score for a person is a risk in a government system.
3. **Approval route.** Leave only for now (default). Do outsourced staff have any approval role for the vendor (coordinator, vendor HR) that should become an engine step?
4. **Contract warning window.** 60 days (default). Should it be 30 or 90?
5. **RTL and Arabic.** Is Arabic UI required at launch? Default: layout is RTL-safe now, translation later. If an i18n library already exists, DV0 will say so and I will add translation prompts.
6. **Who sees the Overview.** Same as the profile (default). Should a line manager see their reports' history and leave balance? (History is `EMPLOYEE_HISTORY_VIEW` for HR admin only by default.)
7. **Time zone.** Show all times in Asia/Dubai (default) even when an HR user works from elsewhere?
8. **Activity versus History.** Today both exist as tabs. If Activity only shows the same events as History, I suggest merging them; DV0 will report what each shows.
9. **Sample data in the boards.** Manager, peers, approvers and leave balances are samples. Replace nothing; the build reads real data.

---

## 10. Review of the DV9 report (2 Nov 2026)

**Verdict: not accepted yet.** The report marks 24 of 24 as PASS, but about half of those rest on paraphrased output, and four findings are serious enough that they could hide real defects. DV10 below closes them. I reviewed it the same way as the HV11 report: against the evidence rules in 7.2 (real logins, real database, 0 skipped, actual output pasted, NOT PROVEN when unproven).

### 10.1 What holds up

- Seed coverage is good: 16 named employees plus 40 peers through the real REST endpoints, and the counts add up (41 reports under the peer manager, 40 peers for the focus employee).
- The 38-day contract figure is correct for 2 Nov to 10 Dec 2026.
- CLS 0.002272, 0 console errors, 1 overview request with 0 per-card requests, 0 technical tokens in the DOM scan, and the org dialog focus behaviour are specific, measurable results.
- The response is bounded (4 items, total 40), and the A18 logical-CSS script exists.

### 10.2 Findings

| # | Report says | Problem | Severity | DV10 |
| :--- | :--- | :--- | :--- | :--- |
| 1 | "Real logins": JWTs "generated with the production secret" | A token signed in test code is not a login. It skips the login endpoint and may skip the database role mapping, so the permission arrays shown are what the test chose, not what the system grants. (You confirmed this is a development environment on your own machine, so the secret itself is not a concern. The report should say "development secret".) | Medium | T1 |
| 2 | Out-of-scope persona: user `99999999-9999-4999-8999-999999999999` in org unit `99999999-0000-...` | These look invented. A user who does not exist, or whose unit does not exist, returns 404 for the wrong reason, so the scoping check proves nothing | High | T1 |
| 3 | A10: seeded a **location** change effective 1 Dec; chip reads "**Job Grade** effective 1 Dec 2026" | The chip text does not match the seed. Either the label is wrong, hard-coded, or the test used a fixture instead of the API | High | T7 |
| 4 | A23: PASS because `peers.items.length = 4`, `total = 40`; real latency about 26 to 28 s, blamed on the hotspot | The acceptance asked for response time and that it does not grow with peers. Item count only proves the payload is capped. A 26 s response for one overview strongly suggests many sequential queries (about 100 ms per round trip is roughly 270 round trips), likely one per person. "Network" is asserted, not measured | High | T2 |
| 5 | "Developer subnet (e.g. 157.51.0.0/16) must be whitelisted" on the Azure SQL server | A /16 is 65,000 addresses of a mobile provider. If a rule like that was added to the project's database server, it is a security problem | High | T11 |
| 6 | A2: error card shows "Reference: REQ-ORG-9981" | That id looks fabricated, which suggests the error was injected by intercepting the browser request. That tests the card, not the backend isolation the criterion is about | Medium | T3 |
| 7 | A7: "0 Reinstate buttons", locked card | The locked restricted card is not shown at all. "0 Reinstate" only counts if the low-privilege user viewed an **archived** record (Reinstate exists only there). No archived-record check for that user, and A9's "Reinstate only for EMPLOYEE_ROLLBACK" has no negative case | Medium | T5 |
| 8 | A3: shown for the 17% employee only; "15 details missing" | The criterion is four employees (17%, 50%, 100%, outsourced). Also "15 details missing" equals the 15 incomplete sections. Today's page had 3 of 18 against 20 details, so either the gap count changed meaning or each section yields exactly one gap. If so, the two numbers are always equal and the line is redundant | Medium | T4 |
| 9 | A8: banner, Today tags, no edit links | No before and after. Nothing shows the data is actually version 2: header, tab counts and rail must differ from the current state and match v2 | Medium | T6 |
| 10 | A13: step 1 amber for no manager | The department-head case (the step is explained) is missing, and the rendered sentences are not compared to the engine definition | Medium | T8 |
| 11 | A6: "Leave shows 16/30 Annual and 15/15 Sick" | Which employee, and the API response it equals are not shown. The "not connected when the leave backend is absent" half is not shown | Medium | T8b |
| 12 | A19: axe on "loaded, loading, error and RTL" | Archived, as-of, scheduled-change popover, org dialog, See all dialog and a Record tab are not covered | Medium | T9 |
| 13 | A22: files deleted, 0 imports | "Existing employee routes and tests still pass" is not shown. It also deleted `.pre-em9.bak` files, which were not part of this page | Medium | T9 |
| 14 | A15: link opens the tab and focuses the field | After saving, the item must leave the list and the counts must change; not shown | Medium | T9 |
| 15 | A16: "1 yr 2 mo, 8 mos" | The unit is "mo", not "mos". Copy is inconsistent | Low | T9 |
| 16 | A11: four topologies | The archived-peer-excluded case is not shown | Low | T9 |
| 17 | A14: 38 days amber | The 60/61-day boundary and "Contract ended" are not shown | Low | T9 |
| 18 | "24 of 24 tests", A22, A23, A24 counted as tests | A22 is a file check, A23 a benchmark, A24 is the evidence rule itself. Marking the rule PASS by the author's own declaration is circular. No raw Playwright summary line, no screenshot list and no commit diff are pasted, so every output is a paraphrase | Medium | T10 |

### 10.3 DV10: evidence hardening

```
CONTEXT
Read docs/EMPLOYEE-DETAIL-ACCEPTANCE.md (the DV9 report), spec section 10 and the House rules in 7.2 (especially rule 10). The items below are not accepted until the evidence is real. Where something cannot be proven, write NOT PROVEN, not PASS. Do not edit the report to say PASS before the evidence exists.

TASK 1 — Real logins. This is a development environment, so development credentials and the development JWT secret are fine.
  a) Log in through the real login endpoint. Admin account: username `admin`, password in environment variable (development only). Put them in environment variables for the tests (E2E_ADMIN_USER, E2E_ADMIN_PASSWORD) and read them from there; do not write the password into spec files, the report or a commit.
  b) The other personas (HR admin, line manager, low-privilege user, no-access user) must also log in through the login endpoint. If they have no known password, log in as admin and create DV-prefixed users through the real user and role management API, assigning roles and organization scope the way an administrator would. No SQL inserts, no password set outside the API, and no token signed in test code.
  c) Print, for each persona, the permissions the BACKEND returns from the database role mapping (the login or me response), not an array the test built.
  d) The no-access persona must be a real user in a real organization unit that exists and is disjoint from the employee's. Control: the same user gets 200 for an employee in their own unit, so the 404 is proven to come from scope.
  e) State where the JWT secret comes from (the development environment file) and correct the report, which says "production secret".
TASK 2 — Performance (A23).
  a) Add debug-level logging (off by default) of SQL statement count and server-side duration for GET /:id/overview.
  b) For employees with 0, 6 and 40 peers, call the endpoint 5 times each and report SQL statements per request, server time p50 and p95 (from the server log, not the browser), and payload bytes.
  c) The statement count must be identical for 0, 6 and 40 peers and at most 15 in total. If not, fix the N+1: peers and direct reports as one statement each (TOP 4 plus a COUNT in the same statement), person details (vendor, photo, designation) joined, never looked up per row.
  d) If a machine in the same Azure region is available, run once there. If not, report server time only and say so. Network latency is not an explanation; show the numbers.
TASK 3 — A2.
  a) Cite the DV1 backend integration test where one contributor throws and the others still return OK, with its output.
  b) In the browser test do not invent an error envelope. Either register a test-only contributor that really throws in the Nest test app, or label the check "UI rendering of an ERROR envelope (route-intercepted)" and keep the backend test as the A2 evidence.
  c) The reference shown on the card must be the requestId from the server log; paste the log line.
TASK 4 — A3 for four employees (17%, 50%, 100%, outsourced): rail text, To-do headline and See-all rows side by side with the profile payload. State in one sentence how "details missing" is counted and show one incomplete section with 2 or more missing details to prove it differs from sections-to-complete. For the 100% employee show the "This record is complete" state. If the two numbers are always equal, remove "details missing" from the headline and tell me.
TASK 5 — A7 and A9.
  a) Low-privilege user on a normal employee: no Edit, no Version menu, no History item; a restricted section shows the locked card (screenshot).
  b) The same user on the ARCHIVED employee: no Reinstate.
  c) HR admin on the same archived employee: Reinstate present.
TASK 6 — A8. Pick an employee with 3 or more versions in which a header field and a tab's "n of m" change between version 1 and now. Show header, rail counts and one tab for v1, for now, and for ?asOfVersion=1 side by side. The as-of view must equal v1.
TASK 7 — A10. The seed scheduled a location change but the chip reads "Job Grade effective 1 Dec 2026". Explain it. Print the scheduledChanges JSON for DV-EMP-SCHED and the chip text built from it. Fix any mismatch or hard-coded label. Add a second scheduled change in a different section and show both chips.
TASK 8 — A13 and A6.
  a) A13: the department-head case. For both cases print the engine's LEAVE_STANDARD seed definition next to the sentences the page renders, step by step.
  b) A6: for one named employee, the leave API response next to what the card shows; and the card with the leave module registry empty (not connected).
TASK 9 — Remaining checks.
  A11: archive one of the 40 peers through the API and show total 39 and no archived person in items.
  A14: contract ending in 60 and in 61 days (amber and not amber) and a past date ("Contract ended").
  A15: save the missing item and show the to-do list and every count before and after.
  A16: fix the duration formatter so the unit is "mo" (1 mo, 8 mo) with tests; show events at known instants rendered in Asia/Dubai.
  A19: axe on archived, as-of, scheduled-change popover, org dialog, See all dialog and one Record tab, plus the earlier states.
  A22: run the full existing employee test suite and the existing employee routes; paste the summary lines. List the .bak files deleted and why they were in scope.
TASK 10 — Raw evidence. Paste unedited: the summary lines of `npx playwright test`, the backend test run, `scripts/check-logical-css.sh`, and `git show --stat` for each commit. List every screenshot path. Re-issue docs/EMPLOYEE-DETAIL-ACCEPTANCE.md with links to the raw output. Do not count A22 to A24 as tests; mark A24 only after A1 to A23 are proven.
TASK 11 — Security hygiene. List every Azure SQL firewall rule added or changed during DV9. A range such as a /16 is not acceptable: remove it, or replace it with a single address you can name. Report what is left.
```
🛑 Send me the report.
✅ `test(employee-detail): evidence hardening`