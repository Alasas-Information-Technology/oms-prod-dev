# Requisition Rebuild — UI

Routes: `/app/requests`, `/app/requests/mine`, `/app/requests/new`,
`/app/requests/mine/new`, `/app/requests/{requestId}`, `/app/approvals`,
`/app/approvals/{requestId}`, `/app/hr-review`,
`/app/hr-review/{requestId}/send-back`

**UI-only build, mock data.** Part 5 defines the API contract. Extends the
routes that already exist and replaces `docs/OMS_Requisition_Flow_Design_v3.md`
and `docs/requisition-design-guide.md`. Reuses components from
`APPROVAL-WORKFLOW-SPEC.md` (`ReapprovalRoute`, fund-state pills),
`BUDGET-SELECTED-LINE-PANEL.md`, `INTERVIEW-PLANNING-UX.md` (4px progress rail),
`CLARIFICATION-RESPONSE-UI.md` (`AttachmentList`), `DASHBOARD-VISUAL-LANGUAGE.md`
(`Amount`) and `BUDGET-API-CONTRACT.md`'s money rules. The amendment page
(`/app/requests/{id}/amendments/{amendmentId}`) is unchanged and is linked to
from the detail page.

Theme is the project's `globals.css` and nothing else. See §3.12.

---

## Part 1 — Gaps in the current screens

### 1.1 Status contradicts stage 🔴

Row OMS-2026-0139 shows the status chip **Department Approval** and the current
stage **HR Review (Returned)**. Those cannot both be true. A requester reading
this does not know whether to wait, act or call someone.

One source of truth: **each line has one status**; the request status is
derived from its lines; the chip, the stage text and the action button all read
from that one value. Never three independently written strings.

### 1.2 Two unexplained steppers

The expanded row shows a seven-stage lifecycle (Submitted → Active Engagement)
and, further down, a six-step approval route. They overlap for four steps and
say related but different things. The lifecycle also runs past Phase 1
(Procurement, Candidate Review, Onboarding, Active Engagement).

**Collapse the lifecycle to the 4px progress rail** from
`INTERVIEW-PLANNING-UX.md` Part 3. **Reuse `ReapprovalRoute`** for the
person-level chain; it already names approvers and renders variable-length
routes. Do not build a third stepper.

### 1.3 The expanded row shows twelve things

Resource count, organisation, location, department, period, budget, owner,
updated date, justification, lifecycle, a governance route and a link. Nothing
is wrong with the information; there is just no hierarchy. The essentials are
**role, status, positions, amount, who it is waiting on, and the one next
action**. The rest belongs behind a click.

### 1.4 The SLA chip contradicts the status

OMS-2026-0148 is **Onboarding** with a red **0d left**. A deadline only makes
sense while a decision is pending. Show the clock only on a line waiting for
someone, say what happens at zero, and escalate severity in one way throughout
(§3.11).

### 1.5 Clipped text on the primary action

The Next action button reads `…ify compliance docume` on three rows and Current
stage reads `Onboarding in progr…`. The button label must be a short verb (three
words maximum: "Review and approve", "Add positions", "Edit draft", "View"),
with any longer explanation in a tooltip.

### 1.6 Overlaps on the persona screens

On the persona-switcher list the **DEV PERSONA** bar covers the page title and
the primary button. On the review screen the sticky action bar covers the last
section ("FOR YOU TO CONFIRM"). The dev bar must sit **in the page flow** and
push content down. Every sticky bar needs matching bottom padding on the
content it overlays.

### 1.7 Raw codes and empty chips

`DIEZ_PREMISES` shows as a chip, `Unknown candidates` is a chip with no
information, and two chips both read `New`. Code values are never user-facing.
Map to labels. A chip with no value is not rendered.

### 1.8 Over budget is invisible on the list

The Budget column is a plain amount. Nobody can tell which requests are
exceeding their budget until they open one. A flag icon beside the amount, with
a tooltip, fixes this (§3.4).

### 1.9 Actions that do not belong here

`Approve as OMS` and `Convert to permanent hire` appear on a contingent-resource
approval. Neither is in this flow. The decisions are **Approve**, **Send back
for changes** and **Decline**. Nothing else.

### 1.10 The approval route has a blank step and an out-of-scope step

Step 4 (HOD) has no label under its name. Step 6 (Procurement) is shown as part
of the chain although Phase 1 ends at HR hand-over. Procurement stays on the
route, greyed, labelled "Next: Procurement", and is never actionable.

### 1.11 Only the budget route is a real decision

The funding route is a free-text column today (`funding_route`). The RFP gives
it three values with different consequences; the user has to see them when they
choose:

| Route | What happens |
| :--- | :--- |
| Budgeted | Allocate from the department's own open budget lines |
| Unallocated | Draw from funds not yet assigned to any line; department may select relevant unallocated line(s) |
| Unbudgeted | **Requires HR approval, then Finance approval**, before the request continues. Finance may add a new line or top up an existing one |

Selecting a route with no consequence shown is how a request ends up stuck in a
queue its owner did not know existed. *(Values and consequences taken from the
RFP as quoted in the amendment spec. Confirmed by DIEZ: the Unbudgeted HR →
Finance approval **extends** the standard department chain, Part 7 Q1.)*

### 1.12 Positions are buried in the title

`SOC Analyst (×2)` carries the quantity inside the role name. Positions are a
separate fact with their own column, their own icon and, later, their own cards.

### 1.13 Two data layers

`components/oms/requests/requisitions.*` and `components/oms/requests/foundation/requisition.*`
both define requisition types, mocks and rules. Two sources of truth is how the
two list screens already disagree. RQ1 picks one; RQ2 consolidates onto it.

### 1.14 The shape of a request does not match the table

`tbl_Requisitions` holds one grade, one deployment model, one quantity, one
estimate. The flow needs common role details plus several lines, each with its
own commercials. Decision: **lines are first-class** and need their own table
(Part 5 and §5.9). Positions need their own details too.

### 1.15 The listing layout is now finalized

DIEZ signed off the layout on 10 Oct 2026 (the requisition sketch), and it
matches the approved **Salary & Grade** page already in the product. It
**replaces** the summary strip, the status bar and the expandable rows from the
earlier draft of this spec:

- **Scope filters on top:** Organization, Department, Section.
- **Four clickable KPI cards** (Requisitions, Budget consumed, Resources,
  Average salary) plus an **Add new requisition** card, in the style of the
  Salary & Grade page.
- **The four statuses are tabs:** Approved, In process, Rejected, Require
  further action.
- **Every row is selectable.** Selecting one opens a **summary pane** on the
  right (status, level, budget, resources and designations, total budget range,
  approval route). The full request stays on its own screen (RQ7).

The sketch's yellow, green and terracotta blocks are placeholders. The theme
decides the colours.

### 1.16 Screens disagree about the same request, and a client sees it

The list, the review queue and the detail page each carry their own data, so one
request can show three different statuses or amounts, and actions taken on one
screen do not show on the others. In front of a client that reads as a broken
product. **One demo dataset, one store, every screen reads from it, every action
writes to it** (§3.13). Dates are relative to today, so the clocks and severities
look right on any demo day.

### 1.17 The sketch's numbers need a basis

Four things in the sketch can be read two ways. The spec picks a default for
each and lists them in Part 7:

1. **Budget 5M, consumed 2M, available 3M, approval process 1M.** The budget
   engine's formula (budget − reserved − locked − consumed) gives **available =
   2M** once 1M is in approval, not 3M. Default: use the engine's formula, so
   "Available" is what is left after what is in approval. Two different
   "available" figures in one product would be worse than either.
2. **Total budget 27,000–35,000 ("sum of min till sum of max").** The rows above
   it are salary bands, so this is a monthly range, and it cannot be compared
   with a budget of millions. Default: label it "per month", and show the
   engagement estimate (exact) beneath it.
3. **Several designations in one requisition.** So **designation belongs to each
   line**, not to the request. This moves it out of the Role step (§3.2, §3.3 and
   RQ5R).
4. **Four statuses only.** The sketch's first draft also listed On hold; the final
   lists Approved, In process, Rejected, Require further action. Drafts,
   withdrawn and auto-closed requests have no tab of their own, so §3.1 maps
   them.

---

## Part 2 — Layout

### 2.1 List (`/app/requests`, `/mine`), layout contract

This follows the signed-off sketch **exactly**: the same blocks, in the same
places, in the same order. Do not add, remove or move a block.

```
Requisitions                                  Organization ▾  Department ▾  Section ▾
┌────────────┐┌────────────┐┌────────────┐┌────────────┐┌────────────┐
│ Requisitions││ Budget      ││ Resources  ││ Average    ││ ＋ Add new  │   ONE row,
│ 46         ││ consumed    ││ 121        ││ salary     ││ requisition │   five equal
│ 3 over bud.││ AED 3.8M…   ││ 81 filled  ││ AED 27,322 ││          →  │   columns
└────────────┘└────────────┘└────────────┘└────────────┘└────────────┘
[Approved 23] [In process 19] [Rejected 0] [Require further action 4]   🔍 Search
┌─────────────────────────────────────────────┬──────────────────────────────┐
│ TRANSACTIONS                                │ ACTION SUMMARY               │
│ REQUEST            POSITIONS  AMOUNT  STATUS│ Status        ● In process   │
│ DevOps Engineer        3     750,000 ● In p…│ Level         2 of 5         │
│ OMS-2026-0152 · Digital Security            │ ──────────────────────────── │
│▌Security Architect     1     420,000 ● In p…│ Budget  Consumed Available   │
│ OMS-2026-0170 · PMO                         │ 5,000k  2,000k   2,000k      │
│ …                                           │ In approval 1,000k           │
│                                             │ ▓▓▓▓▓▒▒░░░░                  │
│ Showing 1–10 of 19      ‹ 1 2 ›             │ Resources                 3  │
│                                             │ Designations                 │
│                                             │ DSG-014 Office Assistant     │
│                                             │         5,000–10,000    ×1   │
│                                             │ DSG-021 Engineer             │
│                                             │         12,000–15,000   ×1   │
│                                             │ Total budget  27,000–35,000  │
│                                             │ Approval route  ①──②──③      │
│                                             │ [Review and approve]         │
│                                             │ [Open full request]          │
└─────────────────────────────────────────────┴──────────────────────────────┘
```

Rules of the contract:

1. **KPI row: five equal columns on one row** at 1280px and up (four KPI cards
   and the add card). It never wraps to a second row above 1024px. Height is set
   by content: label, value, one caption line.
2. **Tabs on the left, search on the right of the same row.** The search sits
   over the summary pane's column, as in the sketch. Tab order is fixed:
   Approved, In process, Rejected, Require further action.
3. **Two columns below it:** transactions (flexible) and the summary pane
   (440px), both always visible at 1280px and up. The pane is never hidden: on
   load the first row of the current tab is selected, so the right side is never
   blank. With zero rows the pane shows "Select a requisition to see its
   summary".
4. **Pane order is fixed:** Action summary heading, Status, Level, the four
   budget figures with the bar, Resources, Designations, Total budget, Approval
   route, then the two buttons.
5. **Table columns:** Request (designation title, then number · department on
   a second line), Positions, Amount, Status, row menu. Nothing else.

(Amounts in the wireframe are abbreviated for space only. Real screens show
exact figures, §3.4.)

### 2.2 Builder (`/app/requests/new`), Lines step

```
New request                                            [ Save draft ] [ Continue ]
●─── Role ───●─── Lines ───○─── Review
────────────────────────────────────────────────────────────────────────────────
 Security team expansion · Digital Security · FY2026               [ Edit role ]
────────────────────────────────────────────────────────────────────────────────
┌───────────────────────┐ ┌───────────────────────┐ ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐
│ Senior Cyber. Analyst │ │ SOC Analyst  Needs    │   ＋  Add a line
│ ◉ Hybrid · G6      ✓  │ │ ▣ On-site    details  │
│ 👤👤  Sep 26 – Sep 27 │ │ 👤                     │
│ AED 310,000.00        │ │ AED —                 │
└───────────────────────┘ └───────────────────────┘ └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘
```

Each line carries **its own designation**, so one request can ask for an Office
Assistant, an Engineer and a Security Analyst together (as the approved summary
shows).

### 2.3 Line drawer

```
Line 1 · Senior Cyber. Analyst · Hybrid · G6 · 2 positions · AED 310,000.00 [ Close ]
────────────────────────────────────────────────────────────────────────────────
1 Designation     [ Senior Cybersecurity Analyst ▾ ]   Frequent: SOC Analyst · Engineer
                  Summary line from the designation master                    ✓
2 Deployment      [ On-site ] [•Hybrid] [ Remote ] [ Deliverable ]            ✓
3 Grade           G4    G5   [G6]   G7    G8     ← range bars, shared scale
                  ▂▂▂   ▃▃▃  ▄▄▄▄▄  ▅▅▅   ▆▆▆      Suggested: G6
4 Tier & benefits Tier ( A ) ( B )     Housing · Transport · Medical
5 Positions       👤 👤 ○ ○ ○
6 Period          [01 Sep 2026] ───────────▌──── [01 Sep 2027]   12 months
7 Routes          Funding: (•) Budgeted ( ) Unallocated ( ) Unbudgeted
                  Candidates: (•) … ( ) …
8 Budget          Cybersecurity Services   [ Suggested ]
                  ████████████░░░░░░░░░░  committed │ this line │ available
                  Estimate [AED 310,000.00]   [Use AED 306,000.00]
9 ▸ Add a note for this line
                                                 [ Cancel ]  [ Save line ]
```

### 2.4 Detail (`/app/requests/{requestId}`)

```
My Requests / OMS-2026-0148                       [ Withdraw ] [ Edit ]  [Action]
▬▬▬▬▬▬▬▬▬▬▬▬░░░░░░░░░░░  Approval · step 4 of 6
────────────────────────────────────────────────────────────────────────────────
Status        Positions   Budget                Period            Waiting on
With HOD      0 of 2      AED 620,000.00  ⚠     12 months         Khalid Al Suwaidi
────────────────────────────────────────────────────────────────────────────────
(✓)Requestor──(✓)Line Mgr──(✓)Section Head──(4)HOD──(5)HR──(6)Procurement
 Omar        Fatima        Sarah             Khalid   ·       Next: Procurement
              [ All lines ▾ ]
────────────────────────────────────────────────────────────────────────────────
Lines · Approvals · Budget · Positions · Documents · History
(tab content)
════════════════════════════════════════════════════════════════════════════════
 sticky action bar: only the actions this persona may take now
```

The detail header title is the request title, or the first designation "+n" when
the title is blank (designation is per line, 1.17).

Grids: detail single column, max 1280px; the list is the split view of 2.1. Approvals and HR review use
`320px 1fr` (queue, decision panel). Below 1024px the queue collapses above the
panel. The line drawer is a right-hand sheet, 560px, full screen below 768px.

---

## Part 3 — Panels

### 3.1 List (approved layout)

Built from the same components as the approved **Salary & Grade** page: page
title, raised KPI cards with the "add" card, a directory heading with search on
the right, segmented tabs, a table with a header band and a "⋯" row menu. RQ4's
first task is to **find and reuse** those components. Do not rebuild them or
create variants; use only the tones and states they already offer.

**Scope filters (top).** Organization, Department, Section: searchable
list-of-values selects fed by the org masters (`tbl_Org_Unit`,
`tbl_Org_Unit_Types`), "All" by default, cascading (an organisation limits the
departments, a department limits the sections). A persona restricted to one
organisation or department sees that value fixed, with the control disabled and
the caption "Your scope". Global roles (Global HR Manager) see everything. The
role and user name are already in the app header and are not repeated.

**KPI cards.** Four cards plus the add card in one row (two per row below
1024px). They follow the scope filters and search, **not** the tab. Values are
exact (use `Amount`; the figure may drop to 24px, never abbreviate).

| Card | Value | Caption |
| :--- | :--- | :--- |
| Requisitions | count in scope | "n over budget" with the flag |
| Budget consumed | AED consumed + locked on the budget lines used by requisitions in scope | "of AED x allocated" |
| Resources | positions requested (excluding Declined and Withdrawn lines) | "n filled" |
| Average salary | mean of grade-band midpoints over those positions, AED per month | "per month" |
| **Add new requisition** | (action card) | links to `/app/requests/new` |

Clicking a KPI card applies a **lens**: the table's emphasised column and sort
change, and the card shows its pressed state; clicking it again clears it.
Requisitions: no lens. Budget consumed: sort by consumed amount, descending.
Resources: by positions, descending. Average salary: by average band,
descending. *(Default behaviour; confirm, Part 7 I.)*

**Tabs.** Approved, In process, Rejected, Require further action, in that
order, each with its count, using the segmented-tab component. All labels use
`text-primary`; the active tab uses the component's selected state. Colour
appears only as a small dot (`success`, `accent`, `danger`, `warning`), never as
text colour. A request's tab comes from its lines through **one** function,
`deriveListStatus`:

| Tab | When |
| :--- | :--- |
| Require further action | any line is Sent back |
| In process | no line is Sent back and any line is still moving (Draft, with an approver, positions needed, with HR, with Finance) |
| Approved | every remaining line is Handed over (Declined or Withdrawn lines alongside do not change it) |
| Rejected | every line is Declined, Withdrawn or closed automatically |

Precedence is the order of the table. Drafts appear under In process with a
"Draft" chip; Withdrawn and auto-closed appear under Rejected with their own chip
(defaults; confirm, Part 7 J). Counts and rows come from the same function.

**Table.** Columns: **Request** (number, "submitted 9 days ago"), **Role /
Department** (first designation and "+2", then department), **Positions** (n,
and filled), **Amount** (exact estimate, flag icon when over budget),
**Status** (chip; while pending, a caption "waiting on Name · 3d left"),
**Updated**, **⋯**. Header band, sorting and look follow the approved page. The
selected row uses the `primary-tint` background. Footer: "Showing 1–10 of 41",
rows per page, pagination. The ⋯ menu holds **Open full request** plus whatever
`canAct` allows (Edit draft, Resend, Withdraw). **No action button in the row**;
the primary action lives in the pane.

**Selecting a row.** Click or ↑/↓ selects the row; the **summary pane** on the
right (440px, always visible, §2.1) shows it. The first row is selected on load.
Enter or double-click opens `/app/requests/{id}`. Selection, tab, filters, lens, sort
and page live in the URL query, so a link reproduces the screen.

**Requisition summary pane** (sections separated by hairlines, no nested cards):

1. **Header:** request number, title ("Senior Cybersecurity Analyst +2"), status
   chip, **Level 2 of 5** (the level of the line needing attention first), close.
2. **Budget:** four figures: **Budget**, **Consumed**, **Available**, **In
   approval**, exact, with one three-part bar (Consumed | In approval |
   Available) and the flag when this request pushes the line over. Figures are for
   the budget line(s) the request draws on, summed. An Unbudgeted request shows
   "No budget line (Unbudgeted)".
3. **Resources** (count) and **Designations**: one row per line with the
   designation code, name, monthly salary band and "× positions".
4. **Total budget:** a `primary-tint` band: sum of minimums to sum of maximums,
   labelled "per month", with the engagement estimate (exact) beneath.
5. **Approval route:** compact `ReapprovalRoute`: names, current step
   highlighted, upcoming greyed, Section Head "Not required" where it applies.
6. **Sticky footer:** primary action from `canAct` (Review and approve, Add
   positions, Edit draft, Resend) and "Open full request".

Every figure comes from `GET /requests/{id}/summary` (§5.1a). The pane does no
arithmetic.

**States.** No results: one
token-built graphic, "No requisitions match", and a Clear filters button.
Loading: skeleton cards and rows. **Responsive:** 1280px and up is the split
view; 1024–1279px the pane is a right sheet over the table; below 1024px it is
a full-screen sheet and the KPI cards are two per row. `/mine` is the same
component filtered to the requester; no second implementation.

### 3.2 Builder: Role

- **Request title**: a short free-text name for the whole request ("Security
  team expansion"). Suggested from the first line's designation once a line
  exists; "Multiple roles" is offered when lines differ. **Designation is no
  longer chosen here**: each line has its own (§3.3), because the approved
  summary lists several designations inside one requisition.
- **Work location**: options come from the **work-location master**, never
  hard-coded. Up to six options render as icon choice cards; more than six
  render as a searchable list. Inactive master entries are not offered.
- **Why this is needed**: textarea, 500-character counter (matches the column),
  and 3–4 "Suggested starters" chips that insert editable text.
- Department and fiscal year pre-filled, read-only chips with a "change" link.
- Autosave to draft, debounced 2000ms. Indicator: "Saved 14:32".

### 3.3 Line drawer

All editing happens here, in the order of §2.3. The first section is open; the
next opens when the previous is complete. A summary strip at the top keeps
deployment, grade, positions and amount visible.

- **Designation** (first section): search with chips of frequent designations
  from `tbl_Designation`; choosing one sets the line's job profile code and shows
  `designation_summary` beneath. Changing it re-runs the grade suggestion and
  clears a grade that is no longer valid.
- **Deployment**: choice cards from `tbl_Deployment_Model`, `work_settings` as
  the caption.
- **Grade**: horizontal ladder from `tbl_Grades`. Each rung draws its
  `min_salary`–`max_salary` bar on **one shared scale**, so ranges can be compared
  at a glance. The suggested rung carries a "Suggested" marker. Rungs not valid
  for the chosen designation and deployment are greyed with the reason on hover.
- **Tier & benefits**: tier chips from `tbl_Dependency_Tier`. Matching benefits
  from `tbl_Benefit` as a read-only icon list. Only combinations present in
  `tbl_Grade_Benifit` are selectable.
- **Positions**: person icons 1–N. Clicking the n-th sets the count.
- **Period**: two dates over a timeline bar, duration in months, a marker at
  fiscal-year end with a quiet note when the period crosses it.
- **Routes**: funding route per §3.5 (chosen per line, with a "same route for
  all lines" shortcut); candidate route as choice cards (values still mock,
  Part 7 Q5).
- **Budget**: §3.4.
- **Note** (optional): collapsed behind "Add a note for this line".

### 3.4 Budget meter

One horizontal bar in three parts: **Already committed** (reserved + locked +
consumed + this request's other lines on the same budget line), **This line**,
**Still available**.

- Source is the budget-line availability response (mock now). Updates as the
  user types, debounced 500ms via the preview endpoint. **No arithmetic in
  components.**
- Suggested chips: **budget line** (the department's open line with the most
  available) and **estimate** ("Use AED x"). Both are server values, shown as
  suggestions, accepted or ignored.
- **Over budget is a flag, never a block.** The "This line" part extends past the
  end with a hatched overrun (a repeating pattern of two existing tokens) and the
  text: *"Over the available budget by AED 20,000.00. You can still send this. It
  will be flagged for review."* The same flag icon then appears on the line card,
  the list row, the detail strip and the approver's panel.
- **Sign rule, stated once and applied everywhere:** increases to cost are
  positive; decreases to what remains are negative. "Over by" is always shown as
  a positive shortfall figure. Never inferred per row.
- Every figure is exact via `lib/money.ts` and the `Amount` component. No
  abbreviations (this is a financial approval).

### 3.5 Funding route

Three radio cards per §1.11, each with its consequence sentence, revealing its
own form on selection.

- **Budgeted / Unallocated**: line picker filtered to the lines the department
  can draw from, with a live count ("3 open lines available to Digital
  Security"), then the budget meter. Unallocated uses a plain wallet icon, not a
  lock.
- **Unbudgeted**: no line picker, no meter. Text: *"HR reviews this first. If
  they approve, Finance selects or creates the funding line. Only then does this
  continue."* Selecting it adds an HR → Finance branch to that line's route in
  the preview.

**Per line, or the same for all (both are offered).** The route is a property of
each line, so one request can mix Budgeted, Unallocated and Unbudgeted lines.
Above the lines grid, a switch **"Use the same funding route for all lines"**
applies the route chosen on the first line to every line, and leaves each line
editable afterwards. Turning it off changes nothing already set. A request that
mixes routes shows each line's own route on its card, and only the Unbudgeted
lines show the extra Finance step.

### 3.6 Who approves

`ReapprovalRoute` reused, naming real approvers resolved from the org-unit
managers. Chain: Requestor → Line Manager → Section Head → HOD → HR →
Procurement (greyed). **Section Head is a step only when the department has a
section level**; otherwise it shows "Not required" and is skipped. The rule the
mock uses: the step is required when the requestor's org unit is a section (a
child of a department); the backend decides this from `tbl_Org_Unit` and
`tbl_Org_Unit_Types`. **Finance extends the chain** and appears only on
Unbudgeted lines, after HR: Requestor → Line Manager → Section Head → HOD → HR →
Finance → Procurement.

Beneath it, **every stage's rejection consequence**, from the API, not only HR's:
*"Declining at any stage closes this line and releases reserved funds. Sending
back returns it to you for changes."* A stage with a different consequence says
so specifically.

### 3.7 Detail page

- **Essentials strip** (five facts): Status, Positions (filled of total), Budget
  with flag, Period, Waiting on.
- 4px progress rail, then `ReapprovalRoute` full variant. With several lines a
  line switcher ("All lines" or one) sits above it.
- Tabs, only the active one renders: **Lines**, **Approvals**, **Budget**,
  **Positions** (appears once a line is department-approved), **Documents**
  (list plus link to `/app/requests/{id}/documents`), **History**.
- Sticky action bar showing only actions allowed now for this persona. Content
  has matching bottom padding (§1.6).

### 3.8 Positions

Appears once at least one line is approved by the HOD. One card per person,
grouped by line, with a completeness dot and "Fill details".

- **Position drawer**: reporting manager, expected start, work location (choice
  cards from the work-location master), funding (budget line and amount,
  defaulting to the line's, with the budget meter), attachments
  (`AttachmentList`, same scanning states) with the **document type chosen from
  the document-type master**, never a hard-coded list.
- **Copy to all positions on this line** for the common case.
- **Send to HR** is enabled per line only when all its positions are complete,
  and states what is missing when it is not.
- Only the requester (and delegates) can edit; everyone else sees read-only.

### 3.9 Approvals (`/app/approvals`)

Line Manager, Section Head and HOD use one screen.

- Left: queue of lines waiting for the persona (role, number, age, amount, flag,
  days left). Right: decision panel.
- Decision panel: essentials strip, read-only budget meter, justification, one
  action bar: **Approve**, **Send back for changes**, **Decline**. Send back and
  Decline require a comment (minimum 20 characters, live counter).
- Full line detail, trail and documents are collapsed sections.
- Approve moves the line on (Section Head skipped if not required). After the
  HOD approves, the line becomes **Department approved** and its positions are
  created, one per person.
- A persona with nothing waiting sees one plain empty state.

### 3.10 HR review (`/app/hr-review`)

The dedicated HR page stays.

- Queue holds only lines whose positions are complete.
- Decision panel: essentials strip, positions summary ("3 of 3 complete",
  expandable), attachments, budget meter, one action bar: **Approve and hand
  over**, **Send back for changes**, **Decline**.
- Approve and hand over sets the line to HR approved and shows "Handed over to
  Procurement". The Procurement step is upcoming and not actionable.
- `/send-back`: required reason, choose which lines go back. They return to the
  requester with the reason visible on the Lines tab.

### 3.11 Deadline

A line waiting for a decision shows *"3d left"* with one severity scale used
everywhere: neutral above the amber threshold, amber from there down to the red
threshold, red below it, wording **"closes automatically"**. Not shown on lines
that are not waiting on anyone (§1.4).

**Nothing about the clock is hard-coded.** All of it comes from one settings
object (`GET /api/v1/requests/config`, mocked now):

| Setting | Default | Meaning |
| :--- | :--- | :--- |
| `autoCloseDays` | 30 | Days a line may wait before it closes automatically |
| `amberDays` | 7 | Days left at which severity turns amber |
| `redDays` | 3 | Days left at which severity turns red |
| `clockStartsFrom` | `LAST_ACTION` | `SUBMISSION` or `LAST_ACTION` |
| `closeScope` | `LINE` | `LINE` or `REQUEST` |
| `materialFields` | see §4.3 | Fields whose change restarts department approvals |

Components read these values; none of the numbers 30, 7 or 3 appears in a
component. The defaults for `clockStartsFrom` and `closeScope` are assumptions
for DIEZ to confirm (Part 7 Q3).

### 3.12 Using the existing theme (hard rules)

- Colours **only** through existing tokens: `primary`, `secondary`, `accent` and
  their `-tint/-light/-dark`; `background`, `surface`, `surface-2`, `border`;
  `text-primary/secondary/muted`; `success`, `warning`, `danger`, `info`.
- Radii: `rounded-sm/md/lg` (max 6px). Shadows: only existing `shadow-*` tokens;
  most surfaces use a border.
- Type per `globals.css`: body 14px, labels 13px, captions 12px, headings by the
  existing h1–h3 rules. No new font.
- No gradients **in anything new**. The existing KPI card and add-card component
  from the approved Salary & Grade page is reused exactly as it is, including
  whatever styling it already carries; do not copy its styling into new
  components or create variants of it. Hatching uses a repeating pattern of two
  existing tokens.
- Graphics are inline SVG or CSS using tokens (`currentColor`, `var(--primary)`),
  plus the icon library already in the project.
- Primary controls 44px or taller (the large button token is 48px).
- `warning` (#ED6C02) is about 3:1 on white. Use it for icons, borders and bars
  only. Flag text is `text-primary` on a `warning` tint, or `danger` text on
  `surface`.
- The project removes focus outlines globally, so focus must show as a border or
  background change on every control.
- Dark mode must work because only tokens are used. **Do not edit
  `globals.css`.**

### 3.13 Demo data (for showing the product to clients)

Until the backend exists, the mock **is** the product on screen, so it has to
hold up in front of a client.

**One dataset, one store, everywhere.**
- One dataset in `lib/requisition/demo/` and one store (use the state library the
  repo already uses; RQ1 reports which). Every new screen reads from it through
  the hooks in `lib/requisition/api.ts` and nothing else: list, `/mine`, builder
  drafts, detail, approvals, positions, HR review, the budget meter, the
  KPI cards and the summary pane.
- **Every action writes to the store** and shows everywhere at once: sending,
  approving, sending back, declining, resending, filling positions, Send to HR,
  hand-over, withdrawing. After approving as Line Manager, switching to the
  requester shows the new status in the list, the summary, the detail strip and
  the route, with no refresh.
- **Budget behaves consistently:** sending reserves the line's estimate, decline,
  withdraw and auto-close release it, HR approval moves it from reserved to
  locked. The meter, the over-budget flag and the summary all move with it.
  *(Matches the budget engine's reserve, lock and release. Confirmed.)*
- Survives a page refresh (browser storage, versioned key). A **Reset demo data**
  button in the persona bar restores the original dataset in one click, so every
  client session starts clean. Shown only in demo mode
  (`NEXT_PUBLIC_REQUISITION_DEMO`, on by default until the backend lands).
- Swapping to the real API later changes the hooks only, not the screens.

**Realistic, and never stale.**
- Dates are **offsets from today** ("submitted 9 days ago"), not fixed dates, so
  the days-left clocks and amber/red severities look right on any day.
- Reuse the people already on your screens (Omar Tariq, Fatima Al Hashimi,
  Sarah Connor, Khalid Al Suwaidi, Layla Hassan, Aisha Al Nuaimi, Rashid Al
  Falasi) and the departments (Digital Security, Project Management Office, Data
  Management), AED amounts, and plausible justifications and attachment names.
- No "Test", "Lorem", "Unknown", "TBD", raw codes or empty chips anywhere in the
  data.
- Organisations: DAFZA, DSOA and DCC, each with two or three departments and, for
  some, sections (at least one department without a section level), so the
  scope filters cascade realistically.
- Volume: **at least 40 requests, 60 lines and 100 positions** across every
  status and organisation, so the KPI cards, four tabs, pagination and queues
  all look populated. At least one request carries three different designations.

**Every persona has something to show.**

| Persona | Must see |
| :--- | :--- |
| Requester (Omar Tariq) | A draft, a sent request, a sent-back line, a line needing positions, a handed-over line |
| Ahmed K. (requester) | **Nothing**, on purpose, for the empty-state demo |
| Line Manager (Fatima Al Hashimi) | 3 lines waiting, one over budget |
| Section Head (Sarah Connor) | 2 lines waiting; plus a department with no section level that skips her |
| HOD (Khalid Al Suwaidi) | 3 lines waiting, one Unbudgeted, one amber, one red |
| HR (Aisha Al Nuaimi) | 3 lines waiting: standard, resent with no material changes, resent after changes |
| Finance | 1 Unbudgeted line waiting |
| Global HR Manager (Deepak Kalra) | Everything in every organisation (scope filters unlocked) |
| Admin | Everything, so the KPI cards show the full picture |

**A demo guide.** `docs/requisition-demo-guide.md` with seven scripted stories,
each with persona, clicks and the expected result: (1) create and send a request
that goes over budget and is flagged; (2) Line Manager approves; (3) a department
with no section level skips the Section Head; (4) HOD approves, positions appear,
requester fills them and sends to HR; (5) HR sends back, then resend with and
without a material change; (6) Unbudgeted goes HR then Finance; (7) a handed-over
line is locked. Each story ends with "Reset demo data".

**Consistency is tested, not hoped for.** The summary totals equal the sum of the
visible rows; the same line has the same status, amount, flag and route on the
list, detail, queue and positions; and each action updates the summary.

---

## Part 4 — Send, decide, withdraw

### 4.1 Send for approval

- Allowed when the role has a designation and at least one line is complete.
  Nothing else blocks it. **Over budget never blocks.**
- Confirmation restates: number of lines and positions, total amount, funding
  route per line, **which lines are over budget and by how much**, who it goes to
  first **by name**, and the deadline.
- Idempotency key generated once when the confirmation opens, reused on retry.
- On success go to the detail page: *"Request sent. It now goes to Fatima Al
  Hashimi for approval."*

### 4.2 Decisions

- Approve, Send back and Decline each confirm once, restating the consequence.
- Errors, each with its own plain message and no codes visible:
  `REQUISITION_ALREADY_DECIDED` (name who decided and when),
  `REQUISITION_LINE_CLOSED` (the line was withdrawn or declined),
  `REQUISITION_BUDGET_LINE_CLOSED` (name the line, ask to reselect),
  `REQUISITION_POSITIONS_INCOMPLETE` (list what is missing).

### 4.3 Withdraw and send-back

A quiet always-visible note beside **Withdraw**: *"Withdrawing closes this line
and releases any reserved funds. You can create a new request."* Clicking
confirms once, restating it. A sent-back line returns to the requester as **Sent
back**, with the reason shown on the line card.

### 4.4 Resending a line that HR sent back

When a line sent back by HR is edited, the page decides what happens on resend
and **says so before the requester clicks**:

- **Nothing material changed** → the button reads **Resend to HR** and the line
  goes straight back to HR. Department approvals are not repeated.
- **A material field changed** → a notice lists the fields ("Grade and period
  changed. This restarts approval from Line Manager.") and the button reads
  **Resend for approval**. The line restarts at the Line Manager, and its
  positions are discarded and recreated after the HOD approves again.

Material fields are a **setting** (`materialFields`), not code. Default: designation,
deployment model, grade, tier, number of positions, engagement period, estimate,
funding route, budget line. Not material: line note, position details,
attachments. The comparison is made by one function (`isMaterialChange`) in the
mock service, never by a component.

### 4.5 After HR approval, a line is locked

Once a line is **Handed over**, **Edit** is not offered anywhere (list, detail,
positions, drawer). The line and its positions are read-only, and the detail page
says why: *"Approved by HR. Changes after approval are not part of this
request."* **Withdraw** is also not offered at this point (assumption, Part 7
Q7). The server rejects edits to a handed-over line as well; hiding the button
is not the control.

---

## Part 5 — API contract

Document as `docs/REQUISITION-API-CONTRACT.md`. Money in **integers, minor
units**. IDs are UUIDs.

```
GET  /api/v1/requests?scope=all|mine&tab=…&q=…&page=…
GET  /api/v1/requests/config                           settings, see §3.11
GET  /api/v1/masters/work-locations                    master options (name TBC, Part 7 Q5)
GET  /api/v1/masters/document-types                    master options (name TBC, Part 7 Q5)
GET  /api/v1/requests/{requestId}
POST /api/v1/requests                                  create draft
PUT  /api/v1/requests/{requestId}/draft
POST /api/v1/requests/{requestId}/lines/{lineId}/preview
POST /api/v1/requests/{requestId}/submit
POST /api/v1/requests/{requestId}/withdraw
POST /api/v1/lines/{lineId}/decision                   LM | SECTION_HEAD | HOD
GET  /api/v1/lines/{lineId}/positions
PUT  /api/v1/positions/{positionId}
POST /api/v1/lines/{lineId}/send-to-hr
POST /api/v1/hr-review/{lineId}/decision
```

### 5.1a List response

```jsonc
{
  "items": [ /* collapsed-row shape: requestNo, role, linesCount, positions,
                status, routeDots, amount, overBudget, waitingOn, daysLeft,
                allowedActions, lines: [{ lineNo, deployment, grade, positions,
                amount, status }] */ ],
  "page": 1, "pageSize": 10, "total": 41,
  "tabs": { "approved": 38, "inProcess": 41, "rejected": 2, "requireAction": 19 },
  "kpis": {                          // follow scope filters and search, not the tab
    "requisitions": { "count": 100, "overBudget": 3 },
    "budgetConsumed": { "amount": 3824000000, "allocated": 9000000000 },
    "resources": { "requested": 212, "filled": 48 },
    "averageSalary": { "amount": 1435000, "per": "MONTH" }
  }
}
```

`items[]`: `requestNo, title (first designation +n), department, positions
{requested, filled}, amount, overBudget, status {tab, code, label, chip},
waitingOn, daysLeft, updatedAt, allowedActions`. Query: `organizationId,
departmentId, sectionId, q, tab, lens, sort, page, pageSize`.

Tabs, kpis and items are computed on the same scope, so they never disagree. The
tab comes from `deriveListStatus` (§3.1). Money is in minor units.

### 5.1b Summary pane and org-unit lookup

`GET /requests/{id}/summary`:

```jsonc
{
  "requestNo": "OMS-2026-0148", "title": "Senior Cybersecurity Analyst +2",
  "status": { "tab": "IN_PROCESS", "label": "In process" },
  "level": { "current": 2, "of": 5 },
  "budget": { "budget": 500000000, "consumed": 200000000, "available": 200000000,
              "inApproval": 100000000, "over": false },  // available = budget - consumed - inApproval
  "resources": 3,
  "designations": [{ "code": "DSG-014", "name": "Office Assistant",
                     "salaryMin": 500000, "salaryMax": 1000000, "positions": 1 }],
  "totalBudget": { "min": 2700000, "max": 3500000, "basis": "PER_MONTH" },
  "estimate": 62000000,
  "route": [ /* same shape as 5.1 route */ ],
  "primaryAction": { "code": "REVIEW_AND_APPROVE", "label": "Review and approve" }
}
```

`GET /masters/org-units?type=ORGANIZATION|DEPARTMENT|SECTION&parentId=` returns
`[{ id, name, type }]`, limited by the caller's scope.

### 5.1 Request detail

```jsonc
{
  "requestId": "…", "requestNo": "OMS-2026-0148",
  "role": { "designationId": "…", "designationName": "Senior Cybersecurity Analyst",
            "jobProfileCode": "SCA-01", "workLocation": { "code": "…", "label": "DIEZ premises" },
            "justification": "…", "orgUnit": { "id": "…", "name": "Digital Security" },
            "fiscalYear": "FY2026" },
  "status": { "code": "IN_PROGRESS", "label": "In progress" },
  "canAct": true, "readOnlyReason": null,

  "totals": { "positions": 2, "positionsFilled": 0,
              "estimatedBudget": 62000000, "overBudgetLines": 1 },

  "lines": [{
    "lineId": "…", "lineNo": 1,
    "deployment": { "id": "…", "name": "Hybrid", "workSettings": "…" },
    "grade": { "id": "…", "code": "G6", "minSalary": 2500000, "maxSalary": 3200000 },
    "tier": { "id": "…", "code": "A" }, "benefits": [{ "id": "…", "name": "Housing" }],
    "numberOfPositions": 1,
    "engagement": { "start": "2026-09-01", "end": "2027-09-01", "months": 12 },
    "fundingRoute": { "code": "BUDGETED", "label": "Budgeted" },
    "candidateRoute": { "code": "…", "label": "…" },
    "budget": { "lineId": "…", "lineName": "Cybersecurity Services FY2026",
                "estimate": 31000000, "committed": 14000000, "available": 45000000,
                "over": false, "overBy": 0 },
    "status": { "code": "PENDING_HR", "label": "With HR" },
    "waitingOn": { "name": "Aisha Al Nuaimi", "role": "HR" },
    "deadline": { "closesAt": "…", "daysRemaining": 3, "severity": "AMBER" },
    "allowedActions": ["VIEW"]
  }],

  "route": [{ "stage": "LINE_MANAGER", "state": "DONE", "user": { "name": "Fatima Al Hashimi" },
              "decidedAt": "…", "rejectionConsequence": "Closes this line and releases reserved funds." },
            { "stage": "SECTION_HEAD", "state": "NOT_REQUIRED" },
            { "stage": "PROCUREMENT", "state": "UPCOMING", "informational": true }]
}
```

### 5.2 Line status mapping (mock, to be replaced with `tbl_Workflow_States` codes)

| Code | Label shown |
| :--- | :--- |
| `DRAFT` | Draft |
| `PENDING_LM` | With Line Manager |
| `PENDING_SECTION_HEAD` | With Section Head |
| `PENDING_HOD` | With Department Head |
| `DEPT_APPROVED` | Approved by department |
| `POSITIONS_PENDING` | Positions needed |
| `PENDING_HR` | With HR |
| `PENDING_FINANCE` | With Finance (Unbudgeted only) |
| `HR_APPROVED` | Handed over |
| `SENT_BACK` | Sent back |
| `DECLINED` | Declined |
| `WITHDRAWN` | Withdrawn |

Request status is derived: `DRAFT`, `IN_PROGRESS`, `COMPLETED`, `CLOSED`.

### 5.3 Preview

```
POST …/lines/{lineId}/preview
{ "deploymentId":"…", "designationId":"…", "gradeId":"…", "tierId":"…",
  "positions":2, "start":"2026-09-01", "end":"2027-09-01",
  "fundingRoute":"BUDGETED", "budgetLineId":"…", "estimate":31000000 }
```

```jsonc
{
  "suggestions": { "gradeId":"…", "estimate": 30600000, "budgetLineId":"…" },
  "validGrades": ["…"],
  "budget": { "committed": 14000000, "thisLine": 31000000, "available": 45000000,
              "over": false, "overBy": 0 },
  "route": [ /* same shape as §5.1, includes HR → Finance for UNBUDGETED */ ],
  "complete": true, "missing": []
}
```

### 5.4 Submit, decide, positions

```
POST …/submit      { lineIds?, idempotencyKey }
POST …/withdraw    { lineIds?, reason?, idempotencyKey }
POST /lines/{id}/decision   { action: "APPROVE"|"SEND_BACK"|"DECLINE", comment?, idempotencyKey }
PUT  /positions/{id}        { reportingManagerId, expectedStart, workLocation,
                              fundingBudgetLineId, fundingAmount, attachmentIds }
POST /lines/{id}/send-to-hr { idempotencyKey }
POST /hr-review/{id}/decision { action: "APPROVE"|"SEND_BACK"|"DECLINE", comment?, idempotencyKey }
```

### Server requirements

1. **Sign convention fixed and tested**: cost changes positive, remaining-budget
   changes negative, "over by" a positive shortfall. Identical in preview and
   detail responses, never inferred client-side.
2. **All figures pre-computed server-side.** No client arithmetic on money.
3. **Over budget flags, never rejects.** Submit succeeds and sets
   `over: true` on the line.
4. **Re-validate availability at submit and at each decision.** Preview figures
   are a preview.
5. **Budget lines are pre-filtered to the caller's scope** (department's open
   lines for the fiscal year). Never return a line the department cannot draw
   from.
6. **Idempotency key mandatory** on submit, withdraw and every decision.
7. **Unbudgeted accepts no `budgetLineId`.** Reject if present.
8. **Positions are created by the server** on HOD approval, one per person.
   `send-to-hr` is rejected while any position is incomplete
   (`REQUISITION_POSITIONS_INCOMPLETE`).
9. **Approval is per line.** Request status is derived server-side.
10. **Section Head is returned as `NOT_REQUIRED`** where the department has no
    section level, not omitted.
11. **Mixed funding routes are valid.** Each line carries its own route and its
    own chain; Finance is on the chain only for `UNBUDGETED` lines.
12. **Clock and material-field rules come from settings** (`/requests/config`),
    never from constants in the client or the service.
13. **Resend rule enforced server-side.** A resend to HR is accepted only if
    `isMaterialChange` is false; otherwise the line restarts at the Line Manager.
14. **Locked after hand-over.** Any edit to a `HR_APPROVED` line or its positions
    is rejected (`REQUISITION_LINE_LOCKED`).
15. **Work location and document type are validated against their masters** and
    inactive entries are rejected.
16. **The KPI cards, tab counts and pane summary are computed server-side** over
    exactly the scope the page shows, in minor units, with the same sign rules.
    The client never sums rows.

### 5.9 Schema changes this contract needs

1. New `requisition.tbl_Requisition_Lines`: `line_id`, `requisition_id`,
   `line_no`, `deployment_model_id`, `salary_grade_id` (the `tbl_Grade_Benifit`
   combination), `number_of_positions`, `salary_min`, `salary_max`,
   `engagement_start`, `engagement_end`, `estimated_budget`, `funding_route`,
   `candidate_route`, `budget_line_id`, `line_justification`, `status`,
   `over_budget`.
2. `line_id` on `tbl_Requisition_Approvals`, `_Budget_Allocations`, `_Positions`,
   `_Documents` (optional) and `_Amendments`.
3. Per-line columns move out of `tbl_Requisitions`.
4. `tbl_Requisition_Positions` gains: reporting manager, expected start, work
   location, funding line and amount.
5. `approval_type` values and `step_order` for the chain, with a "not required"
   outcome for Section Head and an HR → Finance branch for Unbudgeted.
6. **Decided: `tbl_Requisitions` and the lines reference the S&G registry**
   (`tbl_Grades`, `tbl_Designation`, `tbl_Deployment_Model`, `tbl_Dependency_Tier`,
   `tbl_Benefit`, `grade.tbl_Grade_Benifit`), not `vendor.tbl_Job_Grades` /
   `tbl_Grade_Benefits` / `tbl_Deployment_Models`. The vendor-schema equivalents
   stay for rate cards and are not used by requisition.
7. A settings store for the values in §3.11, because `auth.tbl_Security_Settings`
   is for security parameters. Either a new `requisition.tbl_Requisition_Settings`
   (code, value, type) or a general application settings table.
8. Work-location and document-type masters. **Neither appears in the table
   structure supplied** (`d5a41012-readme.md`); `work_location` and
   `document_type` are plain `varchar` columns today. They need a master table
   each (or the existing ones need pointing out, Part 7 Q5), and the columns need
   to become foreign keys.
9. A column or record to remember the last HR sent-back state so `isMaterialChange`
   can compare against the version HR saw.

---

## Part 6 — Prompts

Written for Antigravity. Run in order, one per session. Prompts marked 🛑 need
your approval before the next one.

**Status (10 Oct 2026):** RQ1–RQ7 are built. The listing layout was finalized
afterwards and designation moved to the line. **RQ5R and RQ4R have been run;
the results needed fixing: run RQ7F, then RQ4F, then RQ8 onward.** RQ4 and RQ5 below are kept as the target description; RQ4R and RQ5R are
the prompts to run on the existing code.

**Standing rules** (every prompt relies on them; do not skip):
existing routes only, no new top-level routes under `app/`; `globals.css` tokens
only and `globals.css` is never edited; no arithmetic on money in components;
masters, budget, vendor portal and administration are read-only; the persona
switcher keeps working; existing tests keep passing. Folder pattern follows the
repo (`lib/requisition/`, `components/oms/requests/`, `types/`), **not** `src/`.

### RQ1 — Discovery (read-only)

```
CONTEXT
Repo: OMS frontend (oms-prod-dev). Next.js 16, React 19, TypeScript, Tailwind 4,
shadcn/ui.
Read first:
  docs/REQUISITION-REBUILD-UI.md        (this spec)
  docs/OMS_Requisition_Flow_Design_v3.md   (superseded, for history)
  docs/requisition-design-guide.md         (superseded, for history)
  docs/APPROVAL-WORKFLOW-SPEC.md, docs/BUDGET-API-CONTRACT.md,
  docs/DASHBOARD-VISUAL-LANGUAGE.md, docs/INTERVIEW-PLANNING-UX.md,
  docs/CLARIFICATION-RESPONSE-UI.md
  CLAUDE.md, app/globals.css

TASK 1
Write NO code. Produce docs/requisition-v4-discovery.md containing:
  a) Route to component map for every route at the top of the spec: page file,
     main component, location.
  b) The two data layers: components/oms/requests/requisitions.* and
     components/oms/requests/foundation/requisition.*. For each: types defined,
     components using it, tests covering it, what it does that the other does not.
     Recommend ONE to keep and say why. The team's view is that the older screens
     are more functional and the persona screens are newer.
  c) Confirm these exist, with import paths, or say they do not: ReapprovalRoute,
     the fund-state pill, the 4px progress rail, Amount, AttachmentList,
     lib/money.ts, a drawer/sheet, tabs, badge/status chip, table, empty state.
     If any is missing, say what exists closest.
  d) The icon library in use.
  e) Where mock budget figures come from and whether they match
     tbl_Budget_Balance (budget, reserved, locked, consumed, available).
  f) Whether NewRequisitionDialog.tsx and CreateRequisitionWorkspace.tsx are used
     anywhere other than the two "new" routes.
  g) Any place the spec conflicts with what exists.
  h) WORK LOCATION and DOCUMENT TYPE masters: find where they live in the repo
     (page, mock, type, table name). They are not in the table structure I
     was given. If you cannot find them, say so plainly; do not invent them.
  i) How org units mark a "section" level (tbl_Org_Unit_Types), and whether the
     existing org mock lets me tell if a requestor sits in a section.
  j) Whether any existing settings mechanism (config file, settings page,
     tbl_Security_Settings usage) could hold the values in section 3.11.

End with a numbered list of questions for me. Do not answer them yourself.
```

🛑 Read the file. Note which data layer it recommends and which reusable
components are missing before moving on.

---

### RQ2 — Contract, types, rules, fixtures

```
CONTEXT
Read docs/REQUISITION-REBUILD-UI.md Part 1 (1.1, 1.11, 1.13, 1.14), 3.4,
Part 5, and docs/requisition-v4-discovery.md. Standing rules apply.

TASK 1
Write docs/REQUISITION-API-CONTRACT.md transcribing Part 5 in full: every
endpoint, payload (including the list response with its summary, 5.1a), the
status mapping, all sixteen server requirements with
rationale, and the schema changes in 5.9.
State requirement 1 prominently: cost changes POSITIVE, remaining-budget
changes NEGATIVE, "over by" a POSITIVE shortfall, applied identically
everywhere. State requirement 3 prominently: over budget FLAGS and never
blocks. Money stays integers in minor units per BUDGET-API-CONTRACT.md.

TASK 2
Consolidate onto the ONE data layer the discovery file recommends. Do not
create a third. Types from Part 5 shapes: Request (role), Line, Position,
ApprovalStep, statuses per 5.2. Field names align with the table structure
where a column exists. Remove the other layer's types only after moving
everything still imported; list every file before deleting.

TASK 3 — Mock service (this is the stand-in for the server)
Create lib/requisition/mock-service.ts as the ONLY place money arithmetic
lives. Pure functions, each unit-tested:
  deriveRequestStatus, previewLine (returns budget, validGrades, suggestions,
  route, complete, missing), buildRoute (Section Head NOT_REQUIRED unless the
  requestor's org unit is a section; Finance AFTER HR on UNBUDGETED lines only,
  extending the standard chain; Procurement UPCOMING and informational),
  canAct(persona, line, action) (nothing is editable once HR_APPROVED),
  positionsComplete, createPositionsOnHodApproval,
  isMaterialChange(before, after, settings.materialFields),
  daysLeft and severity(line, settings),
  deriveListStatus(lines) per 3.1, kpis(scopedItems) and requestSummary(id)
  producing the 5.1a / 5.1b shapes (tabs, kpis, pane summary).
  Test that tab counts sum to the scope and that kpis equal the sum of the rows
  for several scope filters.
Rules inside previewLine: available = budget - reserved - locked - consumed
- this request's other lines on the same budget line; over is a flag;
suggested estimate is ((min + max) / 2) x positions x months with a comment
marking it a PLACEHOLDER; suggested budget line is the open line with the
highest available; Unbudgeted ignores any budgetLineId.

TASK 4
Create lib/requisition/api.ts with hooks matching the existing pattern in this
repo, including a preview hook debounced 500ms and a draft hook debounced
2000ms, all backed by the mock service. Add:
  useRequisitionConfig()   returns the settings in 3.11 (autoCloseDays 30,
                           amberDays 7, redDays 3, clockStartsFrom LAST_ACTION,
                           closeScope LINE, materialFields per 4.4). Defined in
                           ONE file, lib/requisition/config.ts. The numbers 30,
                           7 and 3 appear nowhere else; grep to confirm.
  useMasterOptions(kind)   kind is "work-location" | "document-type". Reads
                           from the masters the discovery file found in
                           RQ1 task h. If RQ1 found none, back it with a
                           clearly marked mock list and a // TODO master
                           missing from table structure. Components NEVER
                           contain these option lists.

TASK 5 — Demo dataset and store (read 1.16 and 3.13 first; this is what clients
will see)
Create ONE dataset in lib/requisition/demo/ and ONE store using the state
library the repo already uses. All hooks in api.ts read and write ONLY through
this store. Persist it to browser storage under a versioned key. Add a
resetDemoData() action. Add the flag NEXT_PUBLIC_REQUISITION_DEMO (default on).
Dates are OFFSETS from today ("submittedDaysAgo: 9"), never fixed dates. Budget
side effects per 3.13 (send reserves, decline/withdraw/auto-close release, HR
approval moves reserved to locked). Volume: at least 40 requests, 60 lines and
100 positions. Use the people, departments and AED figures in 3.13; no "Test",
"Lorem", "Unknown", "TBD" or raw codes anywhere. Every persona in the 3.13 table
must have the items listed there; Ahmed K. has none.
The fixtures below are the MINIMUM scenarios the dataset must contain.

Fixtures (at least these)
  a) 8+ requests across every status, 3 with several lines.
  b) Two lines over budget (one by a small amount, one large).
  c) One line sent back by each gate.
  d) One requestor in a section (Section Head required) and one directly in a
     department with no section level (Section Head NOT_REQUIRED).
  e) One Unbudgeted line with the HR -> Finance route.
  f) One line with 2 days left (red), one with 5 days (amber).
  g) A requestor persona with ZERO requests (for the empty state).
  h) One request that MIXES a Budgeted, an Unallocated and an Unbudgeted line.
  i) Two lines sent back by HR: one where resending changes nothing material
     (goes straight to HR) and one where the requester changes the grade
     (restarts at Line Manager).
  j) One line already Handed over (locked, no Edit anywhere).
Reuse the existing masters mock data for designations, grades, deployment
models, tiers and benefits; do not duplicate it. Funding route values are
BUDGETED / UNALLOCATED / UNBUDGETED. Work location and document type come from
useMasterOptions. Candidate route values are clearly marked mock:
// TODO confirm with backend.

No UI in this task.
```

✅ `feat(requisition): contract, types, mock service and fixtures`

---

### RQ3 — UI kit

```
CONTEXT
Read docs/REQUISITION-REBUILD-UI.md 1.2, 1.6, 1.7, 3.3, 3.4, 3.12. Standing
rules apply.

TASK 1 — Components in components/oms/requests/ui/
Props only; no data fetching and no money arithmetic. Reuse project components
the discovery file listed. Build:
  ChoiceCard + ChoiceCardGroup   icon, title, caption, selected, disabled
                                 (with reason)
  SuggestionChips                "Suggested" label; visually different from a
                                 chosen value
  GradeLadder                    rungs with salary range bars on one shared
                                 scale; Suggested marker; disabled rungs
  PersonStepper                  person icons 1..N, click the n-th to set
  PeriodTimeline                 start/end over a bar, months, fiscal-year-end
                                 marker
  BudgetMeter                    three parts; overrun hatching; the exact
                                 sentence from 3.4
  EssentialsStrip                up to five label/value pairs
  LineCard                       compact line face with flag and completeness
  FlagBadge                      icon + short text, never colour only
Reuse, do NOT rebuild: ReapprovalRoute (add a "dots" variant if missing),
Amount, AttachmentList, the 4px progress rail.

TASK 2 — Kit page
Create ONE temporary page app/design-system/requisition-kit/page.tsx inside the
existing design-system area showing every component in every state, light and
dark.

TASK 3 — Self-check
No hex colours in the new code, no new CSS variables, no radius above
rounded-lg, controls 44px+, focus visible without an outline (border or
background change), every icon has a text label, grep for arithmetic on
amounts in components: none.
```

🛑 Open the kit page in light and dark. Approve before anything else is built.

✅ `feat(requisition): ui kit`

---

### RQ4 — List (target description; run RQ4R on the existing code)

```
CONTEXT
Read docs/REQUISITION-REBUILD-UI.md 1.1, 1.3, 1.4, 1.5, 1.8, 1.12, 1.15, 1.17,
2.1, 3.1, 3.11, 3.12. Standing rules apply.

TASK 0 — Find and reuse (before writing anything)
Locate the Salary & Grade page and list the components it uses: page title, KPI
card, add-card, directory heading with search, segmented tabs, table with header
band, row menu. Reuse them exactly. Do not create variants, and do not copy their
styling into new components. Report the file paths first.

TASK 1 — One list component
/app/requests and /app/requests/mine render ONE shared component. /mine only
changes the filter.

TASK 2 — Scope filters, KPI cards, tabs
Organization, Department, Section as cascading searchable selects fed by the
org-unit lookup; fixed with "Your scope" for restricted personas. Four KPI cards
plus the add card, from the response's kpis (follow scope and search, not the
tab). Clicking a KPI card applies a lens (sort and emphasised column, pressed
state); clicking again clears it. Four tabs with counts from the response, in
this order: Approved, In process, Rejected, Require further action.

TASK 3 — Table
Columns Request, Role / Department, Positions, Amount (Amount component, flag
icon when over budget), Status (chip and "waiting on Name · 3d left" while
pending), Updated, row menu. No action button in the row. Selected row uses
primary-tint. Footer with "Showing x–y of n", rows per page, pagination.

TASK 4 — Summary pane
Click or ↑/↓ selects a row and opens the 420px right pane; Enter or double-click
opens the detail; Esc closes. Sections per 3.1: header (with Level n of m),
Budget with the three-part bar, Resources and Designations, Total budget band,
compact ReapprovalRoute, sticky footer with the primary action and "Open full
request". All figures from requestSummary; no arithmetic in components.
Selection, tab, filters, lens, sort and page live in the URL query.

TASK 5 — States and responsive
No selection uses full width. Empty state with one token-built graphic and
"Clear filters". Skeletons while loading. 1280px and up split view; below that
a sheet; KPI cards two per row below 1024px.

TASK 6 — Tests
Tab counts sum to the scope for five filter combinations; kpis equal the rows;
chip, caption and pane action agree for each fixture; the URL reproduces the
screen; the lens toggles.
```

✅ `feat(requisition): list`

---

### RQ7F — Fix: detail page says "Request not found" (run FIRST)

```
CONTEXT
Read docs/REQUISITION-REBUILD-UI.md 2.4 and 3.13. Standing rules apply. Opening
a request from the list shows "Request not found". Find the real cause. Do not
hide it with a fallback or a catch.

TASK 1 — Reproduce and diagnose
Click a row's "Open full request" and load /app/requests/[id] directly. Print
the id in the link, the id the page looks up, and the ids in the store. Check, in
this order, and report which one it is:
 a. the list links with requestNo or a slug while the detail looks up by id;
 b. the detail still reads the old data layer (components/oms/requests/
    requisitions.* or foundation/requisition.*) instead of lib/requisition;
 c. the store hydrates after the first render (localStorage in an effect), so the
    first lookup is empty and is treated as not found;
 d. persisted demo data from before RQ5R or RQ4R has the old shape or old ids
    (bump the storage version and migrate or reseed);
 e. `params` is read without await in this Next.js version;
 f. the detail needs a field RQ5R moved (request designation, title).

TASK 2 — Fix at the root
One lookup function, used by list links, pane, detail, approvals and HR review.
The detail has three distinct states: loading (skeleton), not found (only when
the id truly does not exist), and not permitted. Never show not found while
loading.

TASK 3 — Console
The dev overlay shows "3 Issues". List them and fix them (hydration warnings,
key warnings, act warnings). The overlay must show 0.

TASK 4 — Tests
For EVERY request in the demo dataset: the href from the list resolves and the
detail renders; a direct load and a refresh work; it works as each persona that
can see it. An unknown id shows the proper not-found state.
```

✅ `fix(requisition): detail not found`

---

### RQ4F — Fix: list to the layout contract (run SECOND)

```
CONTEXT
Read docs/REQUISITION-REBUILD-UI.md 2.1 (layout contract), 3.1, 3.12, 3.13. The
page built by RQ4R does not follow the sketch and looks unfinished. Rework it.
Standing rules apply. Reuse the Salary & Grade components; no variants.

TASK 1 — Layout, exactly as 2.1
Five equal columns on ONE row (four KPI cards plus the add card). Tabs on the
left and search on the right of one row, tab order Approved, In process,
Rejected, Require further action. Below: transactions table and the summary pane
(440px) side by side, both always visible at 1280px and up. Select the first row
on load. Remove the Updated column and the separate Role / Department column;
the second line of the Request cell is "number · department".

TASK 2 — Visual quality (minimal, information at a glance)
- Scope filters: use the project's styled select component, not the browser
  <select>. A small caption label above each ("Organization", "Department",
  "Section"), "All" as the value. They are enabled for Admin and Global HR
  Manager; fixed with "Your scope" only for restricted personas.
- KPI cards: icon in a small tint square, 12px label, 24px value, one 12px
  caption. The Resources icon is a people icon (not a minus sign). No second
  caption line, no extra decoration.
- Tabs: all labels text-primary, active tab uses the segmented component's
  selected state, a small coloured dot per tab, counts in muted text.
- Table: 64px rows, header band in the approved style, designation as the bold
  title, number and department muted, Amount via Amount, a flag icon when over
  budget, status chip with a dot and a "waiting on Name · 3d left" caption, one
  ⋯ menu. Selected row uses primary-tint. Generous but even spacing; one
  hairline between rows; no zebra stripes.
- Status chips follow the tab (success, accent, danger, warning dot); not all
  grey.

TASK 3 — Summary pane, in the sketch's order (2.1 rule 4)
"Action summary" heading; Status; Level n of m; Budget, Consumed, Available, In
approval with one three-part bar; Resources; Designations (code, name, monthly
band, × positions); Total budget (sum of minimums to sum of maximums, per
month); Approval route (compact ReapprovalRoute); buttons "Review and approve"
(from canAct) and "Open full request". Section labels 12px muted uppercase,
figures 14–16px, hairlines between sections, no nested cards, no fill colours.
Everything from requestSummary.

TASK 4 — Data defects visible in the current screen
- Budget consumed shows "AED 0 of AED 0 allocated": seed the budget lines with
  allocated, consumed, reserved and locked amounts so every KPI and the pane show
  real figures.
- Resources says 81 filled while the rows show 0 filled: one definition of
  "filled" in the mock service, used by the KPI, the table and the pane.
- Add a test that KPI figures equal the sum of the rows in scope.

TASK 5 — Responsive and states
1280px and up: as above. 1024–1279px: pane becomes a right sheet opened by
selecting a row. Below 1024px: KPI cards two per row, add card full width, pane
as a full-screen sheet. Empty and loading states as in 3.1.

TASK 6 — Check
Take screenshots at 1440 and 1280 and compare them with the wireframe in 2.1
block by block. List any difference. Confirm the dev overlay shows 0 issues.
```

✅ `fix(requisition): list layout and polish`

---

### RQ5R — Rework: designation moves to the line (run FIRST)

```
CONTEXT
Read docs/REQUISITION-REBUILD-UI.md 1.17, 2.2, 2.3, 3.2, 3.3. Standing rules
apply. RQ5 and RQ6 are already built with designation on the request. Change it
without rebuilding the builder.

TASK 1 — Types and service
Add Line.designationId (with name, code and summary resolved by the service) and
Request.title (free text). Remove designation from Request. Update the fixtures
and mock service; migrate existing demo data so every line has a designation.
The material-fields setting already lists designation; it now applies per line.

TASK 2 — Role step
Keep request title, work location and "Why this is needed" (with starter chips),
and the read-only department and fiscal year chips. Remove the designation
search and job profile from this step.

TASK 3 — Line drawer
Designation becomes the FIRST section (search with frequent-designation chips and
the summary line from the master). The grade suggestion uses the line's
designation. Update the drawer header and summary strip.

TASK 4 — Line cards, review, detail
LineCard headline is the designation. Review shows the request title and one card
per line. Detail header: title from the request title, or the first designation
"+n" when blank.

TASK 5 — Continue rule
Continue is disabled ONLY when there is no line. A line missing a designation
shows "Needs details". Update the tests.

Do not touch the list; RQ4R follows.
```

✅ `refactor(requisition): designation per line`

---

### RQ4R — Rework: list to the approved layout (run SECOND)

```
CONTEXT
Read docs/REQUISITION-REBUILD-UI.md 1.15, 1.17, 2.1, 3.1, 3.12, 3.13, 5.1a,
5.1b and the RQ4 prompt above. RQ4 is already built with a summary strip,
status bar, expandable rows and old tabs. Replace those; keep the shared
component, route wiring and data layer.

TASK 1 — Remove
The summary strip, status bar, expandable row panel, row action button and the
old tabs (All, Drafts, Needs my action, In progress, Closed). Remove their code,
tests and the "Hide summary" preference.

TASK 2 — Data and service
Add organisations, departments and sections to the demo data (3.13: DAFZA, DSOA,
DCC; one department without a section level). Add the Global HR Manager persona
(Deepak Kalra). Raise volume to at least 40 requests, 60 lines and 100
positions, with at least one request of three designations. Add
deriveListStatus, kpis, requestSummary and the org-unit lookup to the mock
service, with tests. The demo guide and Reset keep working.

TASK 3 — Rebuild the list
Do RQ4 tasks 0 to 6 on the existing component.

TASK 4 — Check
Re-run the existing tests and list any that changed and why.
```

✅ `refactor(requisition): list to approved layout`

---

### RQ5 — Builder: Role and Lines

```
CONTEXT
Read docs/REQUISITION-REBUILD-UI.md 1.12, 1.14, 2.2, 3.2. Standing rules apply.

TASK 1
Replace the 3-step wizard behind /app/requests/new and /app/requests/mine/new
with one builder component (both routes render it). Left progress rail (Role,
Lines, Review); visited items clickable; autosave to draft, debounced 2000ms,
"Saved 14:32" indicator.

TASK 2 — Role
Request title, work location as ChoiceCards fed by
useMasterOptions("work-location") (card layout up to six options, searchable
list above six; no hard-coded options),
"Why this is needed" with a 500-character counter and 3 to 4 starter chips that
insert editable text, department and fiscal year as read-only chips with a
"change" link.

TASK 3 — Lines grid
A grid of LineCards plus a dashed "Add a line" card. Each card menu: Edit,
Duplicate, Remove. Opening a card or "Add a line" opens an EMPTY right-hand
sheet (560px) so the flow can be clicked through; RQ6 fills it.
A line missing mandatory fields shows "Needs details".
Above the grid add the switch "Use the same funding route for all lines" (3.5):
it copies the first line's route to every line, leaves each line editable, and
turning it off changes nothing already set. Test both directions.

Continue is disabled ONLY when there is no line. Nothing else blocks it. Test
that condition. (Designation is chosen per line, see RQ5R.)
```

✅ `feat(requisition): builder role and lines`

---

### RQ6 — Line drawer and Review

```
CONTEXT
Read docs/REQUISITION-REBUILD-UI.md 1.11, 2.3, 3.3, 3.4, 3.5, 3.6, 4.1. Standing
rules apply. This task contains the money behaviour.

TASK 1 — Drawer sections in the order of 2.3
Designation (per line), Deployment, Grade (GradeLadder with the suggested rung; invalid rungs disabled
with the reason), Tier and benefits (only combinations in tbl_Grade_Benifit),
Positions (PersonStepper), Period (PeriodTimeline), Routes, Budget, Note.
First section open; the next opens when the previous is complete. Summary strip
at the top.

TASK 2 — Funding route
Three radio cards per 1.11 with their consequence sentences and their own
forms. Unallocated uses a plain wallet icon, NOT a lock. Unbudgeted: no picker,
no meter, no budgetLineId sent. Test that the Unbudgeted payload has no
budgetLineId. The route is chosen PER LINE, so a request may mix routes (fixture
h); each LineCard shows its own route. Only Unbudgeted lines show the Finance
step in the route preview.

TASK 3 — Budget
BudgetMeter driven by the preview hook (debounced 500ms). Suggested budget line
chip and "Use AED x" chip, both from the preview response. Over budget shows
the hatched overrun, the sentence from 3.4 and FlagBadge, and NEVER blocks.
Money inputs are MASKED: digits only, thousands separators, two decimals,
prefixed AED, no native spinner arrows.
Compute NOTHING in components. Grep when done: no arithmetic on amounts.

TASK 4 — Review and send
Role card, one LineCard per line, the route preview (ReapprovalRoute) naming
approvers, and one flag summary line ONLY when a line is over budget. Buttons:
Save draft, Send for approval. The confirmation restates what 4.1 lists.
Idempotency key generated once when the confirmation opens, reused on retry.
On success go to /app/requests/[id] with the 4.1 message.

TASK 5 — Tests
Under, exactly equal and over the available amount; suggestion chips accepted
and ignored; over-budget send succeeds; double-click Send fires one request.
```

🛑 Confirm an over-budget request can be sent before moving on.

✅ `feat(requisition): line drawer, budget meter, review and send`

---

### RQ7 — Detail page

```
CONTEXT
Read docs/REQUISITION-REBUILD-UI.md 1.2, 1.3, 1.6, 1.10, 2.4, 3.7, 4.3, 4.4, 4.5.
Standing rules apply.

TASK 1
Rebuild /app/requests/[requestId]: EssentialsStrip (five facts), 4px progress
rail ("Approval · step 4 of 6"), then the full ReapprovalRoute with the line
switcher above it when there are several lines. Step 4 shows its label
(Head of Department). Procurement is greyed, labelled "Next: Procurement", and
never actionable. Do not build a second stepper.

TASK 2 — Tabs
Lines, Approvals, Budget, Positions (visible once a line is department
approved; RQ9 fills it, render a placeholder card now), Documents (list plus a
link to /app/requests/[id]/documents), History. Only the active tab renders.

TASK 3 — Action bar
Sticky, only actions canAct allows for this persona and state. Content gets
matching bottom padding so nothing is covered. Withdraw shows its consequence
note beside it, always visible, and confirms once.

TASK 4 — Resend and lock
Editing a line HR sent back shows, BEFORE the button is clicked, whether the
resend is straight to HR ("Resend to HR") or restarts approval ("Resend for
approval", listing the changed material fields), per 4.4. The decision comes
only from isMaterialChange and the materialFields setting. A material resend
restarts at the Line Manager and discards then recreates positions after HOD.
Once a line is Handed over, Edit and Withdraw are not offered anywhere (list,
detail, drawer, positions) and the page shows the 4.5 sentence. Tests: fixture
i both ways, fixture j locked.

Do not change /documents, /clarifications or /amendments routes. Link to the
amendment page from a line that has an open amendment.
```

✅ `feat(requisition): detail page`

---

### RQ8 — Approvals (Line Manager, Section Head, HOD)

```
CONTEXT
Read docs/REQUISITION-REBUILD-UI.md 1.1, 1.9, 3.6, 3.9, 4.2. Standing rules
apply.

TASK 1
Restyle /app/approvals and /app/approvals/[requestId]: queue left, decision
panel right (320px 1fr; queue collapses above below 1024px). Queue shows lines
waiting for the persona with role, number, age, amount, flag, days left.

TASK 2 — Decision panel
EssentialsStrip, read-only BudgetMeter, justification, then ONE action bar:
Approve, Send back for changes, Decline. REMOVE "Approve as OMS" and "Convert
to permanent hire". Send back and Decline require a comment, 20-character
minimum with a live counter. Each decision confirms once, restating its
consequence, and uses an idempotency key.

TASK 3 — Progression
Approve moves the line on; Section Head is a step only when the department has a
section level and is skipped when NOT_REQUIRED; Finance appears only on
Unbudgeted lines, after HR, extending the standard chain. After the HOD approves, the line becomes
Department approved and its positions are created (createPositionsOnHodApproval).
Send back returns the line to the requester. Decline ends the line.

TASK 4 — Rejection consequences
Show every stage's rejection consequence from the route data, not only HR's.

TASK 5 — Tests
Route progression for all three personas, Section Head skipped, Finance branch
only for Unbudgeted, positions created only after HOD, comment required on
send back and decline, a persona with nothing waiting sees the empty state.
```

✅ `feat(requisition): approvals`

---

### RQ9 — Positions

```
CONTEXT
Read docs/REQUISITION-REBUILD-UI.md 3.8, 4.2. Standing rules apply.

TASK 1
Build the Positions tab on /app/requests/[requestId]. No new route. One card per
person grouped by line, with position number, a completeness dot and "Fill
details".

TASK 2 — Position drawer
Reporting manager, expected start, work location (ChoiceCards from
useMasterOptions("work-location")), funding (budget line and amount, defaulting
to the line's, with the BudgetMeter), attachments via the existing
AttachmentList with its scanning states, and the document type chosen from
useMasterOptions("document-type"). No hard-coded option lists.

TASK 3 — Copy and send
"Copy to all positions on this line". "Send to HR" per line, enabled only when
positionsComplete, otherwise stating exactly what is missing. Sending moves the
line to With HR.

TASK 4 — Permissions
Only the requester (and delegates) edit. Other personas read-only. Everyone is
read-only once the line is Handed over (4.5).

TASK 5 — Tests
Completeness logic, copy to all, Send to HR gating and its message,
double-click fires one request.
```

✅ `feat(requisition): positions`

---

### RQ10 — HR review and hand-over

```
CONTEXT
Read docs/REQUISITION-REBUILD-UI.md 1.9, 1.10, 3.10. Standing rules apply.

TASK 1
Restyle /app/hr-review. The dedicated HR page stays. Queue holds only lines
whose positions are complete.

TASK 2 — Decision panel
EssentialsStrip, positions summary ("3 of 3 complete", expandable) with
attachments, BudgetMeter, ONE action bar: Approve and hand over, Send back for
changes, Decline. Comment required on send back and decline.

TASK 3 — Hand-over
Approve and hand over sets HR approved and shows "Handed over to Procurement".
Procurement is upcoming on the route and NEVER becomes actionable. For an
Unbudgeted line, HR approval moves it to With Finance, not to hand-over.

TASK 4 — Send back
/app/hr-review/[requestId]/send-back keeps its route: required reason, choose
which lines go back. They return to the requester with the reason visible on the
Lines tab. The requester then resends per 4.4: straight to HR when nothing
material changed, otherwise restarting at the Line Manager. HR's queue shows a
resent line with a "Resent, no material changes" or "Resent after changes" note.

TASK 5 — Tests
HR actions, Unbudgeted goes to Finance, Procurement never actionable, resend
straight to HR when no material field changed, locked after hand-over.
```

✅ `feat(requisition): hr review and hand-over`

---

### RQ11 — Demo mode and walkthrough

```
CONTEXT
Read docs/REQUISITION-REBUILD-UI.md 1.16 and 3.13. Standing rules apply. The
store and dataset were built in RQ2; this task makes them usable in front of a
client.

TASK 1 — Persona bar
In the persona bar (which sits in the page flow) show each persona with its
role and what is waiting, e.g. "Fatima Al Hashimi · Line Manager · 3 waiting".
Add a "Reset demo data" button, visible only when NEXT_PUBLIC_REQUISITION_DEMO
is on, that calls resetDemoData() after one confirmation and returns to the
list. Switching persona keeps the current route when it still makes sense and
otherwise goes to that persona's home screen.

TASK 2 — Cross-screen check
Walk every persona through every screen in the spec and confirm each shows
meaningful data (Ahmed K. is the one deliberate empty state). Fix any dataset
gap by adding data to the ONE dataset; never add data inside a screen.

TASK 3 — Action ripple
After each action (send, approve at every gate, send back, decline, resend with
and without material change, fill positions, Send to HR, hand-over, Finance
approval, withdraw) confirm the list row, KPI cards, summary pane, detail strip, route,
queue and budget meter all update without a refresh. Add tests for at least:
Line Manager approves then the requester sees the new status and summary;
HOD approves then positions exist; HR hands over then Edit disappears.

TASK 4 — Refresh and reset
A page refresh keeps the state. Reset restores the original dataset exactly.
Test both.

TASK 5 — Stale dates
Confirm the dataset uses offsets from today. Change the system date in a test
and confirm days-left and severities move correctly.

TASK 6 — Demo guide
Write docs/requisition-demo-guide.md with the seven stories in 3.13: persona,
clicks, expected result, each ending with Reset. Verify each story by actually
running it against the app and correct the guide where reality differs.
```

✅ `feat(requisition): demo mode and walkthrough`

---

### RQ12 — Verify

```
Verify. Report as a table: check | expected | actual | pass.

DEMO AND SUMMARY — client-facing, check first
D1. The four tab counts sum to the scope, and the KPI cards equal the sum of the
    rows, under at least five scope, search and tab combinations; zero results
    show zeros.
D2. Clicking a KPI card applies its lens and clicking again clears it; selecting a
    row opens the pane with figures equal to the detail page; a copied URL
    reopens the same tab, filters, sort and selected row; Esc closes the pane;
    the Salary & Grade components are reused, with no variants.
D3. Every persona in the 3.13 table sees its listed items; Ahmed K. sees the
    empty state; no other screen is empty.
D4. The same request shows identical status, amount, flag and route on list,
    detail, queue and positions.
D5. An action taken as one persona shows for the next persona with no refresh.
D6. Refresh keeps state; Reset restores the original dataset exactly.
D7. Dates are offsets from today; severities are correct on a changed date.
D8. No "Test", "Lorem", "Unknown", "TBD", raw codes or empty chips in the data.
D9. Every one of the seven demo-guide stories runs as written.

CONSISTENCY — highest priority
1. For every fixture, status chip, stage text and action button agree. OMS-2026-
   0139-style data no longer shows two different stages.
2. There is exactly ONE data layer for requisitions; the other is gone or
   re-exports it.
3. Positions appear only after HOD approval, one per person.

MONEY
4. Over-budget request can be sent. It shows the flag on the line card, list
   row, detail strip and approver panel.
5. Grep for arithmetic on amounts in components: none. All figures from the mock
   service.
6. Every figure exact via lib/money.ts and Amount; grep for abbreviated
   amounts: none.
7. Sign rule honoured: "over by" positive, committed and cost positive.
8. Unbudgeted payload carries no budgetLineId.
9. Money inputs masked; no native spinner arrows.

REUSE
10. ReapprovalRoute imported, not reimplemented. No second stepper beyond the 4px
    progress rail and the dots variant.
11. AttachmentList is the same component used on the clarification page.
12. No new CSS variable, no hex colour, no radius above rounded-lg, globals.css
    unchanged (git diff).

LAYOUT
13. Persona bar no longer covers the page title or New requisition button.
14. No sticky bar covers content; matching bottom padding present.
15. No clipped button labels; labels are three words or fewer.
16. No raw codes (e.g. DIEZ_PREMISES) and no empty chips anywhere.
17. "Approve as OMS" and "Convert to permanent hire" are gone.

FLOW
18. Section Head skipped where not required. Finance only on Unbudgeted lines.
19. Procurement is never actionable.
20. Every stage's rejection consequence is shown.
21. Withdraw consequence visible without opening a dialog.
22. Deadline severity follows the settings (default neutral above 7 days, amber
    3-7, red under 3); hidden when the line is not waiting on anyone. Changing
    amberDays, redDays or autoCloseDays in lib/requisition/config.ts changes the
    UI with no component edits; grep for 30, 7 and 3 as literals in components:
    none.
22a. Funding routes can be mixed on one request and "same route for all lines"
    works both ways; Finance shows only on Unbudgeted lines.
22b. Work location and document type options come only from useMasterOptions;
    grep components for hard-coded option lists: none.
22c. Resending a sent-back line: no material change goes straight to HR;
    changing the grade restarts at Line Manager; the button and notice say which
    BEFORE clicking.
22d. A Handed over line has no Edit and no Withdraw anywhere, and the lock
    message is shown.
23. Double-click on Send, any decision, or Send to HR fires exactly one request.
24. Every error renders its specific plain message.

QUALITY
25. Responsive at 1440, 1280, 1024, 768. Light and dark.
26. Focus visible on every control without outline rings.
27. Flags and states never rely on colour alone.
28. Lint, type-check and tests pass; list any unrelated pre-existing failures.
29. Write docs/requisition-backend-handoff.md: every type, every TODO mock value,
    the mock-service rules with formulas, the status mapping, the schema changes
    from 5.9 (adjusted for anything the build revealed).
```

🛑 Final gate. Items 1, 4 and 12 are the ones that matter most.

---

## Part 7 — Decisions and what is still open

### Decided (DIEZ, 10 Oct 2026)

1. **Unbudgeted HR → Finance extends the standard chain.** Line Manager → Section
   Head → HOD → HR → Finance (Unbudgeted only) → Procurement.
2. **Funding routes: both options are offered.** The route is per line, so one
   request may mix routes, and a "same route for all lines" switch applies one
   route to every line.
3. **The auto-close clock is parameterised.** Days, amber and red thresholds, where
   the clock starts, and what closes are settings (§3.11), not constants.
4. **Section Head only when the department has a section level.**
5. **Work location and document type come from masters** (see open item A).
6. **Resend straight to HR if nothing material changed;** otherwise restart at the
   Line Manager. "Material" is a setting (§4.4).
7. **No edits after HR approval** (§4.5).
8. **S&G registry** is the grade and deployment master for requisition.

### Still open (none of these blocks RQ1–RQ3)

A. **Which tables are the work-location and document-type masters?** Neither is in
   `d5a41012-readme.md`, the routes, or any other file supplied; `work_location`
   and `document_type` are plain `varchar` columns. Give me the table or route
   names, or confirm they still need to be created. RQ1 task h also searches the
   repo for them.
B. **Defaults I chose for the clock settings.** Clock starts from the **last
   action** and the **line** closes (not the whole request). Say if either should
   differ. Can an auto-closed line be reopened, or is a new request required?
C. **Section level rule.** The mock treats a requestor as needing a Section Head
   when their org unit is a section (a child of a department). Confirm that is
   how DIEZ defines "the department has a section level", or give the exact
   rule.
D. **Withdraw after HR approval.** The spec hides Withdraw as well as Edit once a
   line is handed over. Confirm, or say Withdraw should stay.
E. **Candidate route values.** Still mock.
F. **Material fields.** Defaults: designation, deployment model, grade, tier,
   number of positions, engagement period, estimate, funding route, budget line.
   Confirm or edit the list.
I. **KPI card click.** Default: applies a lens (sort and emphasised column), not
   a filter. Confirm.
J. **Where do Draft, Withdrawn and auto-closed requests go?** Default: Draft
   under In process, Withdrawn and auto-closed under Rejected, each with a chip.
K. **Available: 3M or 2M?** The sketch shows 3M with 1M in approval; the budget
   engine's formula gives 2M. Default: 2M (1.17).
L. **Total budget.** Default: monthly salary range (sum of minimums to sum of
   maximums) with the engagement estimate beneath. Confirm.
M. **Designation per line.** Implied by the sketch (three designations in one
   requisition). Confirm; RQ5R depends on it.
N. **KPI definitions.** Budget consumed, Resources and Average salary as in 3.1.
   Confirm or correct.
O. **Level n of m.** Default: the position of the step needing attention in the
   line's chain. Confirm.
G. ~~When is budget reserved?~~ **Confirmed (10 Oct 2026):** reserve on send,
   release on decline, withdraw or auto-close, lock on HR approval.
H. ~~Summary tiles.~~ **Superseded (10 Oct 2026)** by the finalized listing
   layout (1.15): KPI cards, tabs and a summary pane.