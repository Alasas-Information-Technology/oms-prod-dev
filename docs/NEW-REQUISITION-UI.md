# New Requisition: UI spec and prompts (v2, 14 Oct 2026)

Scope: the **create flow** at `/app/requests/new` and `/app/requests/mine/new`
(existing routes, no new routes). UI plus integration of the **read** APIs that
already exist (S&G masters, deployment models, org). Draft persistence sits behind
a repository interface. **Submission is stubbed behind an adapter**; wiring it to
the real API is the next phase (backend spec to be revised for v2).

This **replaces v1** of this file and the builder prompts RQ5, RQ5R and RQ6 in
`REQUISITION-REBUILD-UI.md`. Everything else in that file (list, detail,
approvals, HR, demo data, standing rules) still applies, except where "What this
changes elsewhere" (section 9) says otherwise.

## What changed from v1

| v1 | v2 |
| :--- | :--- |
| Title, engagement period, justification | **Requisition code (display only), Date created, Business justification** |
| One position per line | **Number of resources on each line** |
| One grade per line, estimate = band midpoint × months | **Salary range: several grades selectable.** The line uses the **maximum** of the selected ranges. **Cost = resources × maximum salary × months** |
| Engagement period on the request | **Number of months on each line** |
| Candidate route and Funding route per line | **Removed.** The request is approved for budget; funding is not chosen here |
| Per-line budget meter and allocation | Replaced by a **budget summary** on Step 2: total estimated cost of the requisition |
| Grade cards | **Graphical salary-range selector** (section 5.3) |

**Decided with DIEZ (14 Oct 2026)**
1. A new requisition is a form of basic information plus **requisition lines**, and it goes for **approval so that the budget gets approved**.
2. Step 1: code (unique, display only), date created (defaults to today), business justification.
3. Step 2: lines (many). Each line: working model, number of resources, category, designation, salary range (multi-select), number of months. Lines can be edited after they are added.
4. Step 2 also shows a **summary of the budget**: the total estimated cost of the requisition.
5. Step 3: review, then send for approval. Once sent, the requisition goes into approval.
6. Candidate route and funding route are **not** part of requisition creation.
7. Working model, category, designation and grade options come from the S&G masters and the cascade of the Salary & Grade page. Tier, benefit and office setup are not part of the combination any more.
8. Attachments and role assignments are out of this release. Large editors are near-full-screen modals. Autosave and drafts as before.

**Defaults I chose (change if wrong; section 10):** Date created is editable but cannot be in the future; cost is shown as an exact AED total for the stated months; resources 1 to 100; months 1 to 36; drafts kept 60 days; Continue is never disabled, it validates.

---

## 1. Theme and rules (unchanged, read first)

`globals.css` tokens only, never edited. Radius at most `rounded-lg`. Existing
`shadow-*` tokens only. Body 14px, labels 13px, captions 12px, Urbanist headings.
Primary controls at least 44px. Warning orange is for icons, borders and bars,
never text. Focus outlines are removed globally, so focus is shown by a border or
background change on every control. Money is exact (`Amount`, `lib/money.ts`),
integers in minor units inside the app, **no arithmetic in components**. Reuse
`ReapprovalRoute`, `Amount`, and the existing button, input, select, chip, toast
and modal components. Do not create variants or new tokens.

---

## 2. The flow at a glance

```
New requisition                     REQ-2026-0186 · ✓ Saved 14:32             ⋯
My Requests / New requisition
 (1)────────────────(2)────────────────(3)
 Details            Lines              Review
────────────────────────────────────────────────────────────────────────────────
 [step content]
────────────────────────────────────────────────────────────────────────────────
 Drafts are kept for 60 days            [ Cancel ] [ Save draft ] [ Back ] [ Continue ]
```

- One shell shared by all steps: header, stepper, step area, sticky footer.
- Stepper: visited steps are clickable; a step with a problem shows a warning icon
  (never colour alone); `aria-current="step"`.
- The footer is sticky with matching bottom padding so it never covers content.
- **Continue is never disabled.** It validates; on a problem the page scrolls to
  and focuses the first issue and shows "2 things to fix" with links. Save draft
  never validates.

---

## 3. Step 1: Details

Single column (max 720px) with a slim aside at 1280px and up.

```
Requisition code                          Date created
[ 🔒 REQ-2026-0186        ⧉ ]             [ 14 Oct 2026  📅 ]
  Assigned automatically                    Defaults to today

Business justification *                                                 146 / 500
[ Why is this needed?                                                    ]
  Starters: [Specialist skills not available in-house] [Short-term project demand]
            [Regulatory or audit requirement] [Cover for a vacancy]
```

Aside "Before you continue": a live two-row checklist (Justification written; at
least one line comes next) and the sentence "Next you add the roles you need.
The total cost is calculated for you." Informational only.

- **Requisition code:** read-only field with a lock icon and a copy button. The
  code is **unique and assigned when the form opens** (section 7). Tooltip: "Assigned
  automatically. It can't be changed."
- **Date created:** date input from the existing date component, **defaults to
  today**, cannot be in the future. Changing it saves to the draft.
- **Business justification:** 30 to 500 characters with a live counter. Starter
  chips append an editable sentence (cursor at the end, text selected so the user
  can overtype); a used chip shows as used.
- **Read-only context chips** under the page title: Department, Organization.
  Taken from the signed-in user.
- Validation on blur and on Continue only, never during the first entry. Error
  text is specific ("Write at least 30 characters. You have 12.").
- **If the user already has drafts**, a quiet banner above the form: "You have 2
  drafts. Resume one." opening a popover list (code, first role, last saved). Not
  a modal. Hidden when resuming a draft.

---

## 4. Step 2: Lines

The workspace for adding and editing lines, with the **budget summary** always
visible beside it.

```
Lines                                                      [ ＋ Add line ]
┌──────────────────────────────────────────────┬────────────────────────────┐
│  #  Designation          Model      Res. Range  Months Cost        ⋯      │ BUDGET SUMMARY
│  1  Senior Cyber. Analyst Hybrid     2  G5–G7     12  AED 768,000.00     │ Estimated cost
│     Cyber Security                       up to AED 32,000 / month         │ AED 1,248,000.00
│  2  SOC Analyst          On-site     3  G3–G4      6  AED 216,000.00     │ for 3 lines
│  3  Engineer       Needs details: Salary range, Months                     │ ──────────────────
│                                                                            │ Resources        7
│                                                                            │ Highest line     AED 768,000.00
│                                                                            │ Cost by line
│                                                                            │ ▓▓▓▓▓▓▓▓▒▒▒░░  (share bar)
│                                                                            │  ■ Senior Cyber… 62%
│                                                                            │  ■ SOC Analyst   17%
│                                                                            │ ──────────────────
│                                                                            │ 2 lines need details
└──────────────────────────────────────────────┴────────────────────────────┘
```

- **Empty state:** one token-built graphic (stacked line cards), "Add the roles you
  need, one line per role", a primary **Add your first line** button.
- **Lines table** (cards below 768px): number; designation (title) with category
  beneath; working model; **resources**; **salary range** (the grade codes picked
  and, under them, "up to AED 32,000 / month", the maximum used); months; line cost
  (`Amount`); row menu. A line missing required values shows **"Needs details:
  Salary range, Months"**, naming exactly what is missing, with a warning icon.
- **Row click** or Enter opens the line editor (lines can always be edited until
  the request is sent). **Row menu:** Edit, Duplicate, Remove. **Duplicate** opens
  a small popover "How many copies? [1] [Duplicate]" (1 to 20) with a toast "3 copies
  added. Edit". **Remove** has no confirmation; toast "Line 3 removed. Undo" for 8
  seconds.
- **Budget summary** (right, sticky, 340px at 1280px and up; below that it becomes a
  bar fixed above the footer that expands upward). All figures come from the
  service. Contents, top to bottom: **Estimated cost** (large, exact AED, "for 3
  lines"); **Resources** (total); **Highest line**; **Cost by line** (one stacked bar
  and a legend of up to five lines with their share, the rest grouped as "Others"); and
  a caption "n lines need details" that scrolls to and highlights the first. Lines
  that cannot be costed yet are excluded from the total and the caption says so
  ("Total excludes 1 line that needs details").
- Cost per line is `resources × maximum salary × months`. The per-line working is
  shown on hover or focus of the cost cell: "2 × AED 32,000.00 × 12 months".
- Sorting is by line number. No filters. No reordering in this release.
- A line whose designation or grade no longer exists in the masters (draft opened
  later) shows **"No longer available, choose again"** and opens the editor on that
  section.

---

## 5. Line editor (near-full-screen modal)

Size `min(1240px, 96vw)` by `92vh`, radius `rounded-lg`, scrim behind. Below 1024px
a full-screen sheet. Header: "Line 3" (or "New line"), close. Footer: **Cancel**,
**Save and add another**, **Save line** (primary).

Two columns at 1024px and up: the form (flexible) and a sticky **Line summary**
(340px). Below 1024px the summary becomes a collapsed bar at the bottom that
expands upward.

### 5.1 The six sections, in this order

Sections open **progressively**: the first is open; completing one collapses it to
a one-line summary with an Edit link and opens the next. Any completed section can
be reopened. Locking is only by **dependency** (5.2).

**1. Working model.** Source: the deployment-model master. **Choice cards** (icon,
name, one-line description) up to six, a searchable list above six. Only models
with at least one active S&G combination appear.

**2. Number of resources.** A stepper (minus, number, plus) with typed entry, 1 to
100, default 1. Caption: "How many people do you need in this role?" Never
locked.

**3. Category.** Source: S&G categories. Choice cards up to six, searchable list
above. Only categories that have a combination with the chosen working model.

**4. Designation.** Source: S&G designations. A searchable list showing name and
code, plus **"Recently used"** chips (the user's last five designations, hidden if
none). Only designations with a combination for the model and category. The master's
summary line shows under the selected one.

**5. Salary range** (multi-select, graphical, 5.3). Options are the **grades** allowed
for working model + category + designation, exactly as the Salary & Grade page
filters them (reuse its query). The user can select **one or several**. The line
uses the **highest maximum salary** among those selected.

**6. Number of months.** A stepper 1 to 36 with quick chips **6 · 12 · 24**, default
empty (must be chosen). Caption: "How long do you need them for?" Never locked.

### 5.2 Cascading behaviour (must be exact)

- Section 4 stays locked until 1 and 3 are chosen; section 5 until 1, 3 and 4 are
  chosen; each with its reason ("Choose a category first"). Sections 2 and 6 are
  never locked.
- **Changing an upstream choice clears the choices that depended on it**, with a
  toast naming what was cleared and an **Undo**: "Designation and salary range
  cleared because the category changed. Undo".
- Option counts are shown ("12 designations available"). When a list is empty: "No
  designations are configured for Hybrid · Cyber Security. Ask an administrator to
  add one." with a way back one step.
- While options load: skeleton rows. If the request fails: an inline message with
  the specific reason and **Retry**; the rest of the modal stays usable.

### 5.3 Salary range selector (the graphical one)

A horizontal chart: every allowed grade is a **column card**, left to right in
grade order. All cards share **one monthly AED scale** drawn as light gridlines with
labels at the left, so bands can be compared at a glance.

```
 Monthly salary (AED)                       ▒ highest selected: AED 32,000
 32,000 ┤ - - - - - - - - - - - - - - - - -┬- - - - - - - - - - - - - - - ━
 28,000 ┤                              ┌───┐│     ┌───┐
 24,000 ┤              ┌───┐           │▓▓▓││     │   │
 20,000 ┤       ┌───┐  │▓▓▓│  ┌───┐    │▓▓▓││     │   │
 16,000 ┤ ┌───┐ │   │  │▓▓▓│  │   │    └───┘│     └───┘
 12,000 ┤ └───┘ └───┘  └───┘  └───┘
        └─ G3 ─── G4 ───── G5 ───── G6 ──── G7 ──── G8
           ☐       ☑        ☑        ☐       ☑        ☐
```

- Each card holds a **checkbox**, the grade code, its details, and a vertical
  **floating bar** from its minimum to its maximum with both figures under it ("AED
  16,000 to 20,000"). Selected cards use the primary fill and a check icon;
  unselected are neutral. State never relies on colour alone.
- A **dashed line across the chart** marks the highest maximum among the selected
  grades, labelled "Highest selected: AED 32,000.00". The card that sets it shows a
  small "Used for cost" tag.
- Above the chart: **Select all** and **Clear** links and the count ("3 of 6
  selected").
- Hover or focus a card for a tooltip with the exact band. Click or Space toggles.
  Arrow keys move between cards; the group is a labelled `group` of checkboxes.
- A grade with no band in the master shows a hatched, disabled card "Band not set"
  and cannot be selected.
- If only one grade exists it is **pre-selected** with "Only one grade is
  configured for this combination".
- Below 640px the cards stack as rows with a horizontal range bar on the same
  shared scale.
- The maximum and every figure come from the service. The component draws; it does
  not compute.

### 5.4 Line summary (right column, live)

Top to bottom: designation title (or "New line"); a checklist of the six sections
(value or a muted "Not chosen yet"); **Cost working** shown as three lines: `2
resources`, `Highest salary AED 32,000.00 per month`, `12 months`, then the
**Line cost** in large exact AED (`AED 768,000.00`); the heading of the whole
request beneath ("Request total with this line: AED 1,248,000.00"). Missing items
are named: "To cost this line: Salary range, Months". **Save line is never
disabled**; an incomplete line saves as "Needs details", because autosave must never
lose work.

### 5.5 Unsaved changes

Closing the modal (X, Esc, scrim) with changes shows an **inline bar inside the
modal**: "Discard changes? [Keep editing] [Discard]". Never a browser alert. Without
changes it closes immediately. Editing an existing line follows the same rule.

---

## 6. Step 3: Review and send

```
Review                                              Everything is ready ✓
┌ Request ─────────────────────────────────────────────────── [ Edit ] ┐
│ REQ-2026-0186 · Created 14 Oct 2026 · Dubai Airport Free Zone Authority │
│ Justification (first 2 lines…) [ Show all ]                              │
└──────────────────────────────────────────────────────────────────────────┘
┌ Lines (3) ───────────────────────────────────────────────── [ Edit ] ┐
│ read-only table, same columns as Step 2                                   │
└──────────────────────────────────────────────────────────────────────────┘
┌ Budget for approval ─────────────────────────────────────────────────┐
│ Estimated cost  AED 1,248,000.00     Resources 7     Lines 3             │
│ Cost by line  ▓▓▓▓▓▓▓▓▒▒▒░░                                              │
└──────────────────────────────────────────────────────────────────────────┘
┌ Who approves ───────────────────────────────────────────────────────┐
│ ReapprovalRoute with names (from the service); step and Procurement      │
│ Declining at any stage closes the request.                               │
└──────────────────────────────────────────────────────────────────────────┘
                                           [ Back ] [ Save draft ] [ Send for approval ]
```

- **Readiness** at the top: "Justification written", "All 3 lines complete". If
  anything is missing the header shows "2 things to fix" with links that jump to the
  step and open the right line and section. **Send for approval** stays enabled and
  shows the same links when pressed with problems; it never sends an incomplete
  request.
- Each card has an **Edit** link to the step (and opens the line).
- **Send** opens a confirmation modal (not full screen) restating: what is sent
  (code, n lines, total estimated cost), that **the budget is requested for
  approval**, who it goes to first, and that **a requisition cannot be edited once
  HR has approved it**. Buttons: Cancel, **Send request**. The idempotency key is
  created once when the modal opens and reused on retry; a double-click sends once.
  In this phase the confirm calls the stubbed `submitRequisition`, which resolves
  with a request id; then go to `/app/requests/[id]` with the message "Sent for
  approval. You can track it here."
- Leaving Step 3 never loses anything: edits write to the draft.

---

## 7. Draft and autosave

- **The code is unique and displayed from the moment the form opens**, so the draft
  is **created when the page opens** (not on first change). Drafts that stay empty
  (no justification and no lines) are **discarded when the user leaves** the page
  and, if that fails, purged by the retention job within one day. Resuming never
  creates a new draft.
- **Autosave** triggers: 1,500ms after the last change, on blur, on step change, on
  Save line, and on closing the tab (best effort). The header indicator is a polite
  live region: **Saving…**, **Saved 14:32**, **Couldn't save. Retry**. Hover or
  focus explains "Drafts are kept for 60 days, then deleted."
- **Save draft** forces a save, toast "Draft saved", stays on the page. **Cancel**
  with unsaved changes asks "Keep as draft / Discard / Keep editing" in a small
  modal; if all is saved it leaves with a toast "Draft saved".
- **Resume:** `/app/requests/new?draft={id}` (and `/mine/new?draft=`). The list shows
  drafts under In process with a Draft chip; the row menu has **Edit draft** and
  **Discard draft**. Opening a draft restores the step.
- **Discard draft** (header menu) asks once, then deletes it.
- A failed save keeps the data in memory, turns the indicator to the error state,
  retries with backoff and shows a banner. A browser "leave page?" prompt appears
  **only** with unsaved data.
- Two tabs on one draft: the draft carries a `version`; a stale save shows "This
  draft was changed elsewhere. Reload".
- Persistence goes through a `DraftRepository` interface (`create, get, list, save,
  discard`): a local implementation now (per signed-in user), the API implementation
  later. The UI does not know which.

---

## 8. States, accessibility, content

**States for every step:** loading (skeletons), empty, error with retry, saving,
saved, offline-ish error, validation error, "no longer available".

**Accessibility:** the modal is `role="dialog"` `aria-modal`, labelled by its title,
traps focus, returns focus to the opener, closes on Esc (with the unsaved guard).
Choice cards are a `radiogroup` with arrow keys. The salary range selector is a
labelled group of checkboxes with arrow-key movement and a text alternative for the
chart ("Grade G5, AED 20,000 to 28,000, selected"). Error summaries link to fields
(`aria-describedby`). Autosave and toasts are `aria-live="polite"`. Every state is
conveyed by icon or text as well as colour. Targets at least 44px. Works at 1440,
1280, 1024, 768 and 390 widths, light and dark.

**Content:** plain sentences, sentence case, no codes shown to the user, no
abbreviated money. Buttons are three words or fewer.

**Not in this release:** attachments, role assignment, candidate and funding route,
reorder lines, bulk edit, submission to the real API, line comments.

---

## 9. What this changes elsewhere

- **List and pane** (`REQUISITION-REBUILD-UI.md` 3.1): "Resources" is the sum of
  **number of resources** across lines; the row title is **the first designation
  "+n"** (there is no request title); the pane's designations show the salary range
  as the highest maximum; "Total budget" is the sum of line costs. The budget
  consumed / available figures need a budget line, which this flow no longer picks:
  they appear only after a budget line is assigned. Each line has a **budget status**
  that follows its progress: Unallocated (default), Initiation (initial approval),
  In Process (vendor selection and interview), Allocated (contract signed), Locked
  (person joins), Consumed (salary disbursed). The pane shows it as a chip with
  icon and text; until Initiation it also shows "No budget line yet". Each status is
  also the budget bucket holding the money. The budget line is assigned after the
  whole approval chain finishes, which moves the line to Initiation. A declined or
  withdrawn line returns to Unallocated. A newly sent requisition is **Unallocated**. Details in `REQUISITION-BACKEND-API.md` section 13.
- **Detail and approvals** show the same line fields; funding and candidate route
  columns are hidden until a later phase assigns them.
- **Backend spec** (`REQUISITION-BACKEND-API.md`) is v2 and matches this flow.

---

## 10. Open items for DIEZ

1. Date created: editable (default) or fully read-only?
2. Cost basis: monthly maximum salary × months, as decided. Confirm it should also
   include no allowances or service charges at this stage.
3. Which approvers see a budget-only request: the earlier chain (Section Head,
   Department Head, VP, Organization President, HR) with **Finance added** because
   the budget is what is being approved?
4. Where is funding (budget line) assigned after approval, and by whom?
5. Maximum resources per line (100) and months (36).
6. What the list's budget figures show before funding exists.

---

## 11. Prompts

Run in order, one per session. 🛑 means stop for approval. **Standing rules** for
every prompt: existing routes only; `globals.css` tokens only and never edited; no
arithmetic on money in components; masters and admin screens are read-only; the
persona switcher keeps working; existing tests keep passing; reuse before create.
Folders: `lib/requisition/`, `components/oms/requests/`, `types/` (not `src/`).

### NR0 — Discovery (read-only) 🛑

```
CONTEXT
Read docs/NEW-REQUISITION-UI.md fully. Change nothing in this task.

TASK 1 — What is live behind /app/requests/new and /app/requests/mine/new?
List the page files, the components they render (including
CreateRequisitionWorkspace.tsx and anything built by RQ5/RQ6 or an earlier NR
prompt), and the data layers they import. Say which parts are dead.

TASK 2 — Existing APIs and hooks. For each, the file, method and path, request and
response shape, real or mock:
 a. deployment models
 b. S&G categories, designations, grades (with min and max salary)
 c. the S&G combinations (grade.tbl_Grade_Benifit rows: deployment, category,
    designation, grade) and the exact filtering the Salary & Grade page
    (/app/administration/master-data/salary-grade) uses to narrow grades
 d. the signed-in user's department and organization
 e. drafts (any create/save/list/delete API)
 f. approvers for a route preview

TASK 3 — Reusable pieces. Component files for: stepper, choice cards, searchable
select, number stepper, date input, chips, toast, modal, ReapprovalRoute, Amount,
table with row menu, any range or bar chart component. Say which match the spec.

TASK 4 — Gaps. A table: what the spec needs | exists? | where | what is missing.
Mark anything that would need a new backend endpoint.

Report as tables. No code. Stop for approval.
```

🛑 Review the gap table before NR1.

### NR1 — Model, adapters, services

```
CONTEXT
Read docs/NEW-REQUISITION-UI.md sections 3 to 7, 9 and the NR0 gap table. Standing
rules apply. No UI in this task.

TASK 1 — Types
Request { id, code, dateCreated, justification, lines[], version, updatedAt,
  status }. There is no request title and no engagement period.
Line { id, lineNo, deploymentId, resources, categoryId, designationId,
  gradeIds[], months, status }. Derived by the service, never stored by the UI:
  maxSalary, maxSalaryGradeId, cost. Remove candidateRoute, fundingRoute,
  allocations, amountOverride and any per-line period or position count.
Update fixtures and the demo data so the list, pane and detail still render
(resources = sum of resources; row title = first designation + n).

TASK 2 — Adapters over the real APIs found in NR0
deploymentModels(), categories(deploymentId), designations(deploymentId,
categoryId), grades(deploymentId, categoryId, designationId) returning each grade
with code, details and min and max salary. The cascade must use the same query as
the Salary & Grade page. Convert decimals to minor-unit integers at this boundary.
Where an API is missing, implement the adapter against the mock service and list it
as TODO in docs/requisition-backend-handoff.md.

TASK 3 — Services (all arithmetic lives here)
maxSalary(gradeIds) = highest max salary among selected grades;
lineCost(line) = resources x maxSalary x months, with the working returned
({ resources, maxSalary, months, cost });
requestSummary(request) returning total, lines costed, lines excluded, resources,
highest line, share per line;
lineStatus(line) naming the missing items; requestReadiness(request); the cascade
invalidation function returning what a change clears.

TASK 4 — DraftRepository
Interface per section 7 and a local implementation per user: create on open,
version field, retention (60 days), discard of empty drafts on leave, cleanup of
expired and empty drafts on read. Code generator for REQ-YYYY-NNNN unique per
user store in the mock.

TASK 5 — Settings
One object: maxResources 100, maxMonths 36, draftRetentionDays 60, starter
sentences.

TASK 6 — Tests
Cascade clears dependants; maxSalary with one, several and no-band grades;
lineCost including large figures (no float errors); request summary excluding
incomplete lines; repository versions, empty-draft discard and expiry; adapters
convert money exactly.
```

✅ `feat(requisition): model, adapters, services`

### NR2 — Shell and Step 1

```
CONTEXT
Read docs/NEW-REQUISITION-UI.md sections 1, 2, 3, 7, 8. Standing rules apply.

TASK 1 — One builder shell
/app/requests/new and /app/requests/mine/new render ONE component: header (code,
autosave indicator, ⋯ menu with Discard draft), the three-step stepper (visited
steps clickable, warning icon on a step with problems), the step area, and the
sticky footer (Cancel, Save draft, Back, Continue). Remove old wizard code NR0
marked dead.

TASK 2 — Draft on open and autosave
Create the draft when the page opens (or load ?draft=); show the code. Autosave
exactly as section 7 (1500ms debounce, blur, step change, Save line), indicator
states and tooltip, retry with backoff, leave prompt only with unsaved data, version
conflict banner, empty drafts discarded on leave.

TASK 3 — Step 1
Requisition code (read-only, lock icon, copy button, tooltip); Date created
(defaults to today, not in the future); Business justification with counter and
starter chips; context chips; the aside; the drafts banner. Validation per section 3.

TASK 4 — Continue and Cancel
Continue validates, scrolls to and focuses the first issue, shows "n things to fix".
Cancel uses the Keep / Discard / Keep editing modal.

TASK 5 — Tests
Draft created once on open, autosave timing, resume, validation messages, chips do
not overwrite, Cancel paths, empty draft discarded, double-click Save draft saves
once.
```

✅ `feat(requisition): builder shell and details step`

### NR3 — Step 2: Lines and budget summary

```
CONTEXT
Read docs/NEW-REQUISITION-UI.md sections 4 and 8. Standing rules apply. The line
editor is NR4: here "Add line" and Edit open the modal shell with an empty body.

TASK 1 — Lines table
Empty state and CTA; the table (cards below 768px) with the columns in section 4:
designation and category, working model, resources, salary range (grade codes and
"up to AED x / month"), months, line cost with the working on hover and focus, row
menu. "Needs details: ..." captions from lineStatus. The "No longer available"
state.

TASK 2 — Row actions
Edit, Duplicate (popover, 1 to 20 copies, toast with Edit), Remove (no
confirmation, 8 second Undo).

TASK 3 — Budget summary
The sticky aside (and the bar above the footer below 1280px) per section 4:
estimated cost, resources, highest line, cost by line (stacked bar from existing
tokens, text legend, at most five entries plus Others), the "needs details" caption
and the exclusion note. All figures from requestSummary; no arithmetic in
components.

TASK 4 — Modal shell
Near-full-screen modal (size, header, footer buttons), focus trap and return, Esc
and scrim with the inline discard bar, full-screen sheet below 1024px.

TASK 5 — Tests
Add, edit, duplicate n copies, remove and undo, captions, the summary equals the
service for several line sets, excluded lines noted, focus return.
```

✅ `feat(requisition): lines step and budget summary`

### NR4 — Line editor

```
CONTEXT
Read docs/NEW-REQUISITION-UI.md section 5 (all). Standing rules apply. Reuse the
Salary & Grade filtering through the NR1 adapters.

TASK 1 — Sections and progressive disclosure
Six numbered sections that open in order, collapse to a one-line summary with Edit,
and can be reopened. Locking only by dependency, with the reason text.

TASK 2 — Working model, Category, Designation
Choice cards up to six options and a searchable list above; counts; "Recently used"
chips on designation; the master's summary line under the selected designation.

TASK 3 — Number of resources and Number of months
Steppers with typed entry and limits from settings; months quick chips 6, 12, 24;
months starts empty.

TASK 4 — Salary range selector (5.3)
The graphical multi-select: grade columns on one shared monthly scale with
gridlines, floating min-to-max bars, checkboxes, the dashed "Highest selected" line
and its label, the "Used for cost" tag, Select all and Clear with the count,
disabled hatched "Band not set" cards, one-grade pre-selection note, tooltips,
arrow-key movement, text alternative per card, and the stacked row layout below
640px. Draw only; every figure from the service.

TASK 5 — Cascade
Downstream clearing with the Undo toast naming what was cleared; empty, loading and
error states with the exact messages in 5.2.

TASK 6 — Line summary
The live right column per 5.4 with cost working, line cost and the request total
with this line; responsive bar below 1024px. Save line saves even if incomplete and
says "Needs details".

TASK 7 — Tests
Each cascade path including Undo; selecting one, several and all grades changes the
highest maximum and the cost correctly; deselecting the highest moves the marker;
band-not-set cards cannot be selected; saving incomplete; no-options states.
```

✅ `feat(requisition): line editor`

### NR5 — Review and send

```
CONTEXT
Read docs/NEW-REQUISITION-UI.md section 6. Standing rules apply. Submission is
stubbed: build `submitRequisition(request, idempotencyKey)` as an adapter that
resolves with a request id and writes the request into the demo store so the list
and detail show it with status In process.

TASK 1 — Review cards
Request, Lines (same columns, read-only), Budget for approval (estimated cost,
resources, lines, cost by line), Who approves (ReapprovalRoute with names from the
service). Each card has Edit that jumps to the step and opens the line.

TASK 2 — Readiness
The readiness list and "n things to fix" links; Send stays enabled and shows the
links when pressed with problems and never sends an incomplete request.

TASK 3 — Confirmation and send
Modal per section 6; idempotency key created once when it opens; double-click sends
once; on success go to /app/requests/[id] with the message.

TASK 4 — Drafts in the list
Drafts appear under In process with a Draft chip (row title: first designation or
"Untitled draft"); row menu Edit draft opens ?draft=; Discard draft works. Sending
removes the draft. Update the list pane per section 9.

TASK 5 — Tests
Readiness blocks send, links jump correctly, one request on double-click, the sent
request shows on the list and detail with matching resources, total and status.
```

✅ `feat(requisition): review and send`

### NR6 — Verify

```
Verify. Report as a table: check | expected | actual | pass.

FLOW
1. Three steps; Step 1 has exactly: code (read-only), date created (today), justification.
2. No title, no engagement period, no candidate route, no funding route anywhere.
3. Each line has working model, resources, category, designation, salary range
   (multi), months; lines can be edited and duplicated.
4. Line cost = resources x highest selected maximum x months; summary equals the sum.
5. Step 2 shows the budget summary and it updates as lines change.
6. Send puts the request into approval (stub) and it appears on the list and detail.

APIS
7. Working model, category, designation and grade lists come from the real adapters;
   grade options equal what the Salary & Grade page shows for the same combination
   (test five).
8. No hard-coded options in components (grep). List every adapter still on a mock.

CASCADE
9. Locked by dependency with reasons; resources and months never locked.
10. Changing an upstream choice clears dependants and offers Undo.

SALARY RANGE
11. Multi-select works with mouse, keyboard and touch; the highest-selected line and
    tag move correctly; band-not-set cards disabled; no colour-only states.

DRAFT AND AUTOSAVE
12. Code shown on open and unique; empty drafts discarded on leave.
13. Autosave at 1500ms, blur, step change, Save line; indicator states.
14. Resume restores data and step; Cancel paths; failed save keeps data and retries;
    leave prompt only with unsaved data.

MONEY
15. Grep for arithmetic on amounts in components: none. Every figure exact.

UX AND ACCESSIBILITY
16. Modal focus trap, return, Esc with the inline discard bar.
17. Continue never disabled, goes to the first problem.
18. Responsive at 1440, 1280, 1024, 768, 390; light and dark.
19. No new CSS variable, hex colour or radius above rounded-lg; globals.css unchanged.
20. No raw codes; buttons three words or fewer.
21. Lint, type-check and tests pass.
22. Update docs/requisition-backend-handoff.md with every adapter, mock and the
    submission contract the stub assumes.
```

🛑 Final gate before the backend work.