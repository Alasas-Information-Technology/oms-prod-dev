# New Requisition: UI spec and prompts (v1, 14 Oct 2026)

Scope: the **create flow** at `/app/requests/new` and `/app/requests/mine/new`
(existing routes, no new routes). UI plus integration of the **read** APIs that
already exist (S&G masters, deployment models, budget lines, org). Draft
persistence sits behind a repository interface. **Submission is stubbed behind an
adapter**; wiring it to the real API is the next phase.

This **replaces** the builder prompts RQ5, RQ5R and RQ6 in `REQUISITION-REBUILD-UI.md`.
Everything else in that file (list, detail, approvals, HR, positions, demo data,
standing rules) still applies.

**Decided with DIEZ (14 Oct 2026)**
1. Three steps: **Details, Lines, Review**.
2. **One position per line.** To ask for three engineers, duplicate a line.
3. **Line amount** is suggested from the grade (band midpoint × months of the
   request's engagement period), shown with its working, and editable.
4. **Attachments are out of this release.**
5. **Roles** (reporting manager, interviewers, work completion assignees) are
   **not part of requisition**; they are assigned later. The approval route comes
   from the org chart.
6. Engagement period moves from the line to the **request** (Step 1).
7. Funding route stays **per line** with the "same route for all lines" switch.
8. Large editors are **near-full-screen modals**, never narrow drawers.

**Defaults I chose (change if wrong, list in section 9):** two candidate routes
(Unknown candidates, Known candidate); drafts kept 60 days (a setting); engagement
period capped at 36 months (a setting); Continue is never disabled, it validates.

---

## 1. Theme and rules (unchanged, read first)

`globals.css` tokens only, never edited. Radius at most `rounded-lg`. Existing
`shadow-*` tokens only. Body 14px, labels 13px, captions 12px, Urbanist headings.
Primary controls at least 44px. Warning orange is for icons, borders and bars,
never text. Focus outlines are removed globally, so focus is shown by a border or
background change on every control. Money is exact (`Amount`, `lib/money.ts`),
integers in minor units inside the app, **no arithmetic in components**. Reuse
`ReapprovalRoute`, `Amount`, the existing button, input, select, chip, toast and
modal components. Do not create variants or new tokens.

---

## 2. The flow at a glance

```
New requisition                       Draft REQ-2026-0186 · ✓ Saved 14:32      ⋯
My Requests / New requisition
 (1)────────────────(2)────────────────(3)
 Details            Lines              Review
────────────────────────────────────────────────────────────────────────────────
 [step content]
────────────────────────────────────────────────────────────────────────────────
 Drafts are kept for 60 days            [ Cancel ] [ Save draft ] [ Back ] [ Continue ]
```

- The header, stepper and footer are one shell shared by all steps.
- Stepper: visited steps are clickable; a step with a problem shows a small
  warning icon (never colour alone); `aria-current="step"` on the current one.
- Footer is part of the page flow at the bottom of the viewport (sticky) with
  matching bottom padding so it never covers content.
- **Continue is never disabled.** Clicking it validates; if something is missing
  the page scrolls to the first issue, focuses it, and shows a short summary
  "2 things to fix" with links. Save draft never validates.

---

## 3. Step 1: Details

Single column, readable width (max 720px) with a slim aside on the right (320px)
at 1280px and up. Below that the aside moves under the form.

```
Requisition title *                                                     0 / 120
[ Senior security team expansion                                  ]
  Suggestions: [Security team expansion] [Data platform support] [Project surge]

Engagement period *
 Start [ 01 Sep 2026 ]      End [ 31 Aug 2027 ]      ⏱ 12 months (calculated)
 Quick set:  [ 6 months ] [ 12 months ] [ 24 months ]
 ───────────────●━━━━━━━━━━━━━━━━━━━●─────────  Sep 2026 → Aug 2027 · FY2026–FY2027
 ⓘ This period spans two fiscal years. Budget is checked against the start year.

Business justification *                                                 146 / 500
[ Why is this needed?                                                    ]
  Starters: [Specialist skills not available in-house] [Short-term project demand]
            [Regulatory or audit requirement] [Cover for a vacancy]
```

Aside **"Before you continue"**, a live checklist with three rows (Title, Period,
Justification), each a check or an empty circle, plus one line: "Next: add your
lines." The aside is informational only.

Behaviour and rules:

- **Title:** 3 to 120 characters, counter shown, trimmed. Suggestion chips insert
  the text if the field is empty, otherwise do nothing (no overwrite).
- **Period:** native-feeling date inputs from the existing date component. Start
  cannot be before today. End must be after start. Duration is **calculated**
  (full months, with remaining days shown as "12 months 5 days"), read-only.
  Quick-set chips set end from start (if start is empty they set start to the
  first of next month). Maximum 36 months (setting). Spanning fiscal years shows
  the informational note, never an error.
- **Justification:** 30 to 500 characters, live counter. Starter chips append an
  editable sentence (cursor placed at the end, text selected so the user can
  overtype). A chip already used is shown as used.
- **Read-only context chips** under the page title: Department, Organization,
  Fiscal year, taken from the signed-in user. Not editable here.
- Inline validation on blur and on Continue, never while the user is still typing
  their first entry. Error text is specific ("End date must be after 01 Sep
  2026").
- **If the user already has drafts**, a quiet banner above the form: "You have 2
  drafts. Resume one." with a link that opens a small popover list (title, last
  saved). Not a modal. It is hidden when resuming a draft.
- Changing the period **after lines exist** recalculates the suggested estimate of
  every line that has not been overridden, then shows a toast: "Estimates updated
  for 3 lines." Overridden amounts are untouched.

---

## 4. Step 2: Lines

A line is **one position**. The page is a workspace for managing many lines
quickly.

```
Lines                                                      [ ＋ Add line ]
Same funding route for all lines  (○ off)                ← switch
┌──────────────────────────────────────────────────────────────────────────────┐
│ 6 lines · AED 1,032,000.00 estimated · 1 over budget ⚠ · 2 need details       │
└──────────────────────────────────────────────────────────────────────────────┘
 #  Designation              Working model  Grade        Candidate   Funding     Amount          ⋯
 1  Senior Cyber. Analyst    Hybrid         G6 · 2.5–3.2k Unknown     Budgeted    AED 172,200.00  ⋯
    Cyber Security
 2  SOC Analyst              On-site        G4           Known       Unbudgeted  AED 96,000.00   ⋯
 3  Engineer          Needs details: Grade, Funding                                              ⋯
```

- **Empty state:** one token-built graphic (stacked line cards), the sentence
  "Add the roles you need, one line per person", a primary **Add your first
  line** button, and a muted note "Need three engineers? Add one and duplicate
  it."
- **Summary band** (the figures come from the service, never added in the
  component): line count, total estimate, over-budget count with the flag, and
  how many lines need details (clicking it scrolls to and highlights the first).
- **Table** (cards below 768px): number, designation (title) with category
  beneath, working model, grade chip with the band, candidate route, funding
  chip, amount (`Amount`, flag icon when over budget), row menu. A line missing
  required values shows a **"Needs details: Grade, Funding"** caption naming
  exactly what is missing, with the row marked by a warning icon.
- **Row menu:** Edit, Duplicate, Remove. **Duplicate** opens a small popover "How
  many copies? [1] [Duplicate]" (1 to 20); copies carry every value including
  funding, then a toast "3 copies added. Edit". **Remove** has no confirmation;
  it shows a toast "Line 3 removed. Undo" for 8 seconds.
- **Row click** opens the line editor. Keyboard: Enter on a row opens it; the row
  menu opens with Space.
- **Add line** and Edit open the **Line editor modal** (section 5).
- **Same route for all lines** switch: when turned on, the funding route type
  chosen on the first line is applied to every line, and any new line starts with
  it. Each line stays editable. Turning it off changes nothing already set.
  Budgeted lines still need their own budget line and allocation; the editor
  pre-selects the same budget line as the previous line when it can.
- Sorting is by line number only (creation order). No filters on this page.
- Reordering is not supported in this release.
- A line whose designation, grade or combination no longer exists in the masters
  (draft opened later) shows **"No longer available, choose again"** and opens the
  editor on that section.

---

## 5. Line editor (near-full-screen modal)

Size: `min(1240px, 96vw)` by `92vh`, radius `rounded-lg`, a scrim behind. Below
1024px it is a full-screen sheet. Header: "Line 3" (or "New line"), close. Footer:
**Cancel**, **Save and add another**, **Save line** (primary).

Two columns at 1024px and up: the form (flexible) and a sticky **Line summary**
(340px). Below 1024px the summary becomes a collapsed bar at the bottom of the
modal that expands upward.

### 5.1 The six sections, in this order

Sections open **progressively**: the first is open; completing a section collapses
it to a one-line summary with an Edit link and opens the next. The user may
re-open any completed section. Every section has a number, a title, a one-line
help sentence and a completion check.

**1. Working model.** Source: the deployment-model API/table. Shown as **choice
cards** (icon, name, one-line description) up to six options, a searchable list
above six. Only models that have at least one active S&G combination are shown.

**2. Category.** Source: S&G masters (`tbl_Grade_Category`). Shown as choice cards
up to six, a searchable list above. Only categories that have a combination with
the chosen working model.

**3. Designation.** Source: S&G masters (`tbl_Designation`). A searchable list
with the designation name and code, plus **"Recently used"** chips (the user's
last five designations, from their own previous requests and drafts; hidden if
none). Only designations with a combination for the chosen working model and
category. Selecting one shows its summary line from the master under the field.

**4. Grade.** Options depend on **working model + category + designation**
exactly as on the Salary & Grade page
(`/app/administration/master-data/salary-grade`). Reuse that page's query and
filtering, do not re-implement it. Shown as **grade cards on a shared scale**:
code, monthly band (min to max) as a horizontal range bar on one scale across all
options, and the tier. If only one grade exists, it is **pre-selected** with the
note "Only one grade is configured for this combination". The tier, benefits and
office setup that belong to the selected combination appear as read-only chips in
the summary (they are not asked). If a combination has several packages for the
same grade, show a **Package** selector under the grade cards.

**5. Candidate route.** Two choice cards: **Unknown candidates** ("Vendors will
source candidates for this role") and **Known candidate** ("You already have a
candidate in mind"). No upload in this release.

**6. Funding route.** Three choice cards with their consequence sentences, each
revealing its own form (section 6).

### 5.2 Cascading behaviour (the part that must be exact)

- Sections 2, 3 and 4 stay **locked** until the previous one is chosen, with the
  reason ("Choose a working model first").
- **Changing an upstream choice clears the choices that depended on it**, and a
  toast says what was cleared with an **Undo**: "Designation and grade cleared
  because the category changed. Undo".
- Option counts are shown ("12 designations available"). When a list is empty:
  "No designations are configured for Hybrid · Cyber Security. Ask an
  administrator to add one." with the option to go back one step.
- While options load: skeleton rows. If the request fails: an inline message with
  the specific reason and **Retry**; the rest of the modal stays usable.
- Choice order is stable; most-used first is not applied.

### 5.3 Line summary (right column, live)

Top to bottom: designation title (or "New line"), the six selections as a
checklist (value or a muted "Not chosen yet"), tier and benefit chips (derived),
**Estimated cost** (section 5.4), funding result (the budget meter in compact
form, or the Unbudgeted note), and the **approval route chip** ("Includes
Finance"). Missing items are named: "To save this line: Grade, Funding route".
**Save line is never disabled**; if something is missing it saves as "Needs
details" and says so. A line can always be saved incomplete, because autosave
must never lose work.

### 5.4 Estimate

`estimate = midpoint of the grade band × months of the request's engagement
period.` The service returns the figure and its working
(`{ midpoint, months, total }`); the component shows "AED 14,350.00 × 12 months =
AED 172,200.00" and a masked input pre-filled with the total. The user may
overwrite it; then a link **"Use suggested AED 172,200.00"** appears. If the
suggestion later changes and the user had overridden it, keep the override and show
"Suggested amount is now AED 180,000.00". Over budget never blocks; it flags.

### 5.5 Unsaved changes

Closing the modal (X, Esc, scrim click) with changes shows an **inline bar inside
the modal**: "Discard changes? [Keep editing] [Discard]". Never a browser alert.
Without changes it closes immediately.

---

## 6. Funding route forms (inside section 6)

| Route | Meaning shown on the card |
| :--- | :--- |
| Budgeted | "Charged to your department's open budget lines." |
| Unallocated | "Charged to funds not yet assigned to a line." |
| Unbudgeted | "No budget yet. HR reviews first, then Finance sets the funding." |

- **Budgeted and Unallocated:** a list of budget lines (from the budget API,
  limited to the requestor's organisation unit and the fiscal year of the
  engagement start), each with name, **Available**, an **Allocate** masked amount
  and the period status. The count is stated ("3 open lines for Digital
  Security"). Selecting a line fills Allocate with the line's estimate. A line may
  be split across several budget lines. Below the list an **Allocation summary**:
  line amount, allocated, remaining to allocate, and a "Balanced" check. The
  budget meter (committed, this line, still available) updates from the preview
  call (debounced 500ms) with one hatched overrun segment when over.
  **Over budget is a flag, never a block**: "Over the available budget by AED
  20,000.00. You can still send this. It will be flagged for review." Unallocated
  uses a plain wallet icon.
- **Unbudgeted:** no list, no meter. Text: "HR reviews this first. If they
  approve, Finance selects or creates the funding line. Only then does this
  continue." The summary route chip shows the extra Finance step.
- If the amount allocated differs from the line amount the line shows
  "Allocation doesn't match" and saves as Needs details.
- Suggested budget line chip: the open line with the most available, as a
  suggestion the user accepts or ignores.

---

## 7. Step 3: Review and send

```
Review                                              Everything is ready ✓
┌ Request ─────────────────────────────────────────────── [ Edit ] ┐
│ Senior security team expansion · 01 Sep 2026 – 31 Aug 2027 · 12 months │
│ Justification (first 2 lines…) [ Show all ]                            │
└────────────────────────────────────────────────────────────────────────┘
┌ Lines (6) ───────────────────────────────────────────────── [ Edit ] ┐
│ read-only table, same columns as Step 2, grouped by funding route       │
│ Totals: AED 1,032,000.00 · Budgeted 4 · Unallocated 1 · Unbudgeted 1    │
└────────────────────────────────────────────────────────────────────────┘
┌ Budget impact ─────────────────────────────────────────────────────────┐
│ Cybersecurity Services FY2026   Reserves AED 400,000.00  ░░░▓▓▓ of 850,000│
│ ⚠ 1 line is over budget. It will be flagged, not blocked.                │
└────────────────────────────────────────────────────────────────────────┘
┌ Who approves ──────────────────────────────────────────────────────────┐
│ ReapprovalRoute with names; Finance shown for Unbudgeted lines          │
│ Declining at any stage closes the line and releases reserved funds.     │
└────────────────────────────────────────────────────────────────────────┘
                                            [ Back ] [ Save draft ] [ Send for approval ]
```

- **Readiness list** at the top: "Request details complete", "All 6 lines
  complete", "Funding allocated". If anything is missing the header shows "2
  things to fix" with links that jump to the step and open the right line and
  section. **Send for approval** stays enabled and shows these same links when
  pressed with problems; it never sends an incomplete request.
- Each card has an **Edit** link that goes to the step (and opens the line).
- **Send** opens a confirmation modal (not full screen) restating exactly: what is
  sent (title, n lines, total), that **budget is reserved on send** and released
  if declined or withdrawn, the route in one sentence, and that **requests cannot
  be edited after HR approval**. Buttons: Cancel, **Send request**. The
  idempotency key is created once when the modal opens and reused on retry.
  Double-click sends once. In this phase the confirm calls the stubbed
  `submitRequisition` adapter, which resolves with a request id; then go to
  `/app/requests/[id]` with the message "Sent for approval. You can track it
  here."
- Leaving Step 3 never loses anything: all edits write to the draft.

---

## 8. Draft and autosave

- A draft is **created on the first meaningful change** (not on page open), so no
  empty drafts accumulate. It gets a number (`REQ-2026-0186`) shown in the header.
- **Autosave** triggers: 1,500ms after the last change (debounced), on field blur,
  on step change, on Save line, and on closing the tab (best effort).
  The header indicator is a polite live region: **Saving…**, **Saved 14:32**,
  **Couldn't save. Retry**. Hovering or focusing it explains "Drafts are kept for
  60 days, then deleted."
- **Save draft** forces a save, shows a toast "Draft saved", and stays on the
  page. **Cancel** with unsaved changes asks "Keep as draft / Discard / Keep
  editing" in a small modal; if everything is already saved it leaves with a toast
  "Draft saved".
- **Resume:** a draft opens at `/app/requests/new?draft={id}` (and
  `/mine/new?draft=`). The list shows drafts under In process with a Draft chip;
  its row menu has **Edit draft** and **Discard draft**. Opening a draft restores
  the step the user left on.
- **Discard draft** (header menu) asks once, then deletes it.
- If a save fails the data stays in memory, the indicator turns to the error
  state, and saving is retried with backoff; a banner explains. A browser
  "leave page?" prompt appears **only** when there is unsaved data.
- Two tabs on one draft: the draft carries a `version`; if a save finds a newer
  version a banner says "This draft was changed elsewhere. Reload".
- Persistence goes through a `DraftRepository` interface
  (`create, get, list, save, discard`). This release ships a local implementation
  (per signed-in user, stored in the browser) and, if a drafts API already exists,
  the API implementation. The UI does not know which.

---

## 9. Edge cases, accessibility, content

**States to build for every step:** loading (skeletons), empty, error with retry,
saving, saved, offline-ish error, validation error, "no longer available".

**Accessibility:** the modal is `role="dialog"` `aria-modal`, labelled by its title,
traps focus, returns focus to the control that opened it, closes on Esc (with the
unsaved guard). Choice cards are a `radiogroup` with arrow-key navigation. Error
summaries are linked to fields (`aria-describedby`). Autosave and toasts use
`aria-live="polite"`. Every state is conveyed by icon or text as well as colour.
Targets at least 44px. Works at 1440, 1280, 1024, 768 and 390 widths, light and dark.

**Content:** plain sentences, sentence case, no jargon, no codes shown to the user
(no `DIEZ_PREMISES`), no abbreviations of money. Buttons are three words or fewer.

**Not in this release:** attachments, roles assignment, reorder lines, bulk edit,
submission to the real API, line-level comments.

**Open items for DIEZ:**
1. Candidate route values (two defaults used).
2. Maximum engagement period (36 months default) and draft retention (60 days).
3. Estimate: midpoint (default) or the maximum of the band.
4. For a grade with several tier/benefit packages: should the user choose, or is
   the package fixed by the combination?
5. Which fiscal year governs budget when the period spans two (default: start).

---

## 10. Prompts

Run in order, one per session. 🛑 means stop for approval. **Standing rules** apply
to every prompt: existing routes only; `globals.css` tokens only and never edited;
no arithmetic on money in components; masters, budget and admin screens are
read-only; the persona switcher keeps working; existing tests keep passing; reuse
before create. Repo folder pattern: `lib/requisition/`, `components/oms/requests/`,
`types/` (not `src/`).

### NR0 — Discovery (read-only) 🛑

```
CONTEXT
Read docs/NEW-REQUISITION-UI.md fully. Do not change any file in this task.

TASK 1 — What is live behind /app/requests/new and /app/requests/mine/new?
List the page files, the components they render (including
CreateRequisitionWorkspace.tsx and anything built by RQ5/RQ6), and the data layers
they import. Say which parts are dead.

TASK 2 — Existing APIs and hooks. For each, give the file, the HTTP method and
path, request and response shape, and whether it is real or mock:
 a. deployment models
 b. S&G masters: categories, designations, grades, tiers, benefits
 c. the S&G combinations (salary_grade_id rows) and the exact filtering the
    Salary & Grade page (/app/administration/master-data/salary-grade) uses to
    narrow grades from deployment + category + designation
 d. budget lines and balances for an organisation unit and fiscal year
 e. org units, the signed-in user's department and organisation, approvers
 f. drafts (any create/save/list/delete API)
 g. fiscal year and budget period
 h. candidate route values, if any master exists
 i. any "unallocated funds" source

TASK 3 — Reusable pieces. Find and list the component files for: stepper, choice
cards, searchable select, masked money input, date input, chips, toast, modal,
ReapprovalRoute, Amount, budget meter, table with row menu. Say which already
match the spec and which need work.

TASK 4 — Gaps. A table: what the spec needs | exists? | where | what is missing.
Mark anything that would need a new backend endpoint.

Report as tables. No code. Stop for approval.
```

🛑 Review the gap table with me before NR1.

### NR1 — Model, adapters, services

```
CONTEXT
Read docs/NEW-REQUISITION-UI.md sections 4 to 8 and the NR0 gap table. Standing
rules apply. No UI in this task.

TASK 1 — Types
Request { id, number, title, engagementStart, engagementEnd, justification,
  lines[], version, updatedAt, status }.
Line { id, lineNo, deploymentId, categoryId, designationId, gradeId, packageId?,
  candidateRoute, fundingRoute, allocations[{budgetLineId, amount}],
  amountOverride?, status }. One position per line: remove numberOfPositions and
the per-line period; engagement lives on the Request. Remove any request-level
designation. Update fixtures and the demo data so the list, pane and detail still
render (positions = number of lines).

TASK 2 — Adapters over the real APIs found in NR0
deploymentModels(), categories(deploymentId), designations(deploymentId,
categoryId), grades(deploymentId, categoryId, designationId) returning band,
tier, benefits, office setup, packages. The cascade must use the same query as
the Salary & Grade page. budgetLines(orgUnitId, fiscalYear). Convert decimals to
minor-unit integers at this boundary. Where an API is missing, implement the
adapter against the mock service and list it as TODO in
docs/requisition-backend-handoff.md.

TASK 3 — Services (all arithmetic lives here)
estimate(gradeBand, months) returning { midpoint, months, total };
months(start, end) with remaining days; allocationSummary(line);
budgetPreview(line) (debounced by the caller); lineStatus(line) returning missing
items by name; requestReadiness(request); cascade invalidation function returning
what a change clears.

TASK 4 — DraftRepository
Interface per section 8 and a local implementation (per user). Version field,
retention setting (60 days), cleanup of expired drafts on read.

TASK 5 — Settings
One settings object: maxEngagementMonths 36, draftRetentionDays 60,
suggestionStarters, candidateRoutes (two).

TASK 6 — Tests
Cascade clears dependants; estimate and months (including leap years and
month-end); allocation balance; lineStatus names the missing items; readiness;
repository versions and expiry; adapters convert money exactly.
```

✅ `feat(requisition): model, adapters, services`

### NR2 — Shell and Step 1

```
CONTEXT
Read docs/NEW-REQUISITION-UI.md sections 1, 2, 3, 8, 9. Standing rules apply.

TASK 1 — One builder shell
/app/requests/new and /app/requests/mine/new render ONE component: header (title,
draft number, autosave indicator, ⋯ menu with Discard draft), the three-step
stepper (visited steps clickable, warning icon on a step with problems), the step
area, and the sticky footer (Cancel, Save draft, Back, Continue). Remove the old
wizard code that NR0 marked dead.

TASK 2 — Autosave
Wire the DraftRepository exactly as section 8: create on first meaningful change,
1500ms debounce, save on blur, step change and Save line; indicator states and
tooltip; retry with backoff; the unsaved-data leave prompt; version conflict
banner. Resume with ?draft=, restoring the step.

TASK 3 — Step 1
Title with counter and suggestion chips; engagement period with start, end,
calculated duration, quick-set chips, timeline strip and the fiscal-year note;
justification with counter and starter chips; read-only context chips; the "Before
you continue" aside; the drafts banner. Validation as in section 3.

TASK 4 — Continue and Cancel
Continue validates, scrolls to and focuses the first issue and shows the "n
things to fix" summary. Cancel uses the Keep / Discard / Keep editing modal.

TASK 5 — Tests
Autosave timing, resume, validation messages, period rules, chips do not
overwrite, Cancel paths, double-click Save draft saves once.
```

✅ `feat(requisition): builder shell and details step`

### NR3 — Step 2: Lines workspace

```
CONTEXT
Read docs/NEW-REQUISITION-UI.md sections 4 and 9. Standing rules apply. The line
editor is built in NR4: here "Add line" and Edit open the modal shell with an
empty body.

TASK 1 — Lines table
Empty state graphic and CTA; the summary band; the table (cards below 768px) with
the columns in section 4; "Needs details: …" captions from lineStatus; flag icon
on over-budget lines; the "No longer available" state.

TASK 2 — Row actions
Edit, Duplicate (popover with copies 1 to 20, toast with Edit), Remove (no
confirmation, 8 second Undo toast). Keyboard access as specified.

TASK 3 — Same route for all lines
The switch with the behaviour in section 4, both directions tested.

TASK 4 — Modal shell
The near-full-screen modal (size, header, footer buttons Cancel, Save and add
another, Save line), focus trap, focus return, Esc and scrim with the inline
discard bar. Responsive: full-screen sheet below 1024px.

TASK 5 — Tests
Add, duplicate n copies, remove and undo, needs-details captions, the switch,
the summary band equals the service figures, focus return.
```

✅ `feat(requisition): lines step`

### NR4 — Line editor, sections 1 to 5

```
CONTEXT
Read docs/NEW-REQUISITION-UI.md sections 5.1 to 5.5. Standing rules apply. Reuse the
Salary & Grade filtering through the NR1 adapters. Funding (section 6) is NR5:
show section 6 as a locked placeholder here.

TASK 1 — Sections and progressive disclosure
Numbered sections that open in order, collapse to a one-line summary with Edit,
and can be reopened. Locked sections state the reason.

TASK 2 — Working model, Category, Designation
Choice cards up to six options and a searchable list above; counts; "Recently
used" chips for designation; the master's summary line under the selected
designation. Only options with an active combination are shown.

TASK 3 — Grade
Grade cards on one shared scale with the band bar, tier chip, and pre-selection
with the note when only one exists; Package selector when several; derived tier,
benefits and office setup shown as chips in the summary.

TASK 4 — Cascade
Locked until the previous choice; changing an upstream choice clears dependants and
shows the Undo toast naming what was cleared; empty, loading and error states with
the exact messages in 5.2.

TASK 5 — Candidate route
Two choice cards from the settings object.

TASK 6 — Line summary and estimate
The live right column (checklist, derived chips, estimate with working and masked
override, "Use suggested" link, missing items, approval route chip). Save line
saves even if incomplete and says "Needs details". Responsive summary bar below
1024px.

TASK 7 — Tests
Each cascade path including Undo; one-grade pre-selection; estimate and override
behaviour when the period changes; saving incomplete; combinations with no options.
```

✅ `feat(requisition): line editor`

### NR5 — Funding route

```
CONTEXT
Read docs/NEW-REQUISITION-UI.md section 6 and 1.11, 3.4, 3.5 of
REQUISITION-REBUILD-UI.md. Standing rules apply. This task contains the money
behaviour.

TASK 1 — Route cards
Three cards with their consequence sentences. Unallocated uses a plain wallet icon,
not a lock.

TASK 2 — Budgeted and Unallocated
Budget line list from the adapter with count, Available, masked Allocate input and
period status; selecting fills Allocate; splitting across lines; allocation
summary with the Balanced check; suggested budget line chip.

TASK 3 — Budget meter
Committed, this line, still available; debounced 500ms preview; hatched overrun
(repeating pattern of two existing tokens); the over-budget sentence; the flag.
Over budget NEVER blocks.

TASK 4 — Unbudgeted
No list, no meter, no budget line sent; the HR then Finance sentence; the
summary route chip gains Finance.

TASK 5 — Money inputs
Masked: digits only, thousands separators, two decimals, AED prefix, no spinner.
Compute nothing in components; grep when done for arithmetic on amounts.

TASK 6 — Tests
Under, equal and over the available amount; split allocation balance; Unbudgeted
payload has no budgetLineId; masked input behaviour; switching route clears the
other route's data with an Undo toast.
```

🛑 Confirm an over-budget line can be saved and sent before NR6.

✅ `feat(requisition): funding route`

### NR6 — Review and send

```
CONTEXT
Read docs/NEW-REQUISITION-UI.md section 7. Standing rules apply. Submission is
stubbed: build `submitRequisition(request, idempotencyKey)` as an adapter that
resolves with a request id and also writes the request into the demo store so the
list and detail show it.

TASK 1 — Review cards
Request, Lines (grouped by route, totals from the service), Budget impact per
budget line, Who approves (ReapprovalRoute with names, Finance on Unbudgeted
lines, the rejection sentence). Each card has Edit that jumps to the step and
opens the line.

TASK 2 — Readiness
The readiness list and "n things to fix" links; Send stays enabled and shows the
links when pressed with problems and never sends an incomplete request.

TASK 3 — Confirmation and send
Modal restating the five points in section 7; idempotency key created once when it
opens; double-click sends once; on success go to /app/requests/[id] with the
message.

TASK 4 — Drafts in the list
Drafts appear under In process with a Draft chip; row menu Edit draft opens
?draft=; Discard draft works. Sending removes the draft.

TASK 5 — Tests
Readiness blocks send, links jump correctly, one request on double-click, the sent
request shows on the list and the detail with matching status, amount and flag.
```

✅ `feat(requisition): review and send`

### NR7 — Verify

```
Verify. Report as a table: check | expected | actual | pass.

FLOW
1. Three steps only; no attachments, no roles.
2. A line is one position; duplicate creates n copies.
3. Engagement period is on the request; no per-line period anywhere.
4. Estimate = midpoint × months, with working shown; override and "Use suggested".
5. Changing the period updates un-overridden estimates and shows the toast.

APIs
6. Working model, category, designation and grade lists come from the real
   adapters; grade options equal what the Salary & Grade page shows for the same
   combination (test five combinations).
7. No hard-coded options in components (grep).
8. List every adapter still on a mock and confirm it is in the handoff doc.

CASCADE
9. Locked until the previous choice; reasons shown.
10. Changing an upstream choice clears dependants and offers Undo.
11. Empty, loading and error states show the specific messages.

DRAFT AND AUTOSAVE
12. No draft exists until a meaningful change.
13. Autosave at 1500ms, on blur, step change and Save line; indicator states.
14. Resume restores data and step; Cancel paths; discard.
15. Failed save keeps data, shows the error, retries.
16. Leave-page prompt only with unsaved data.

MONEY
17. Over budget flags and never blocks.
18. Unbudgeted payload carries no budgetLineId and adds Finance to the route.
19. Grep for arithmetic on amounts in components: none. Every figure exact.
20. Masked inputs; no spinner arrows.

UX AND ACCESSIBILITY
21. Modal: focus trap, focus return, Esc with the inline discard bar.
22. Choice cards are radiogroups with arrow keys.
23. Continue is never disabled and takes the user to the first problem.
24. Every state has icon or text, not colour alone. Focus visible without outline rings.
25. Responsive at 1440, 1280, 1024, 768, 390. Light and dark.
26. No new CSS variable, no hex colour, no radius above rounded-lg; globals.css
    unchanged.
27. No raw codes in the UI; buttons three words or fewer.
28. Lint, type-check and tests pass.
29. Update docs/requisition-backend-handoff.md with every adapter, mock value and
    the submission contract the stub assumes.
```

🛑 Final gate before the submission API work.
