# Requisition Module Client Demo Guide
**Document Reference:** `docs/requisition-demo-guide.md`  
**Specification:** `docs/REQUISITION-REBUILD-UI.md` §1.16, §3.13, §4.1–§4.5  

This guide provides seven end-to-end scripted demo walkthroughs for executive and client presentations. Every story demonstrates live reactive state progression across the canonical personas without requiring a page refresh.

---

## Demo Controls & Persona Bar

Located directly in the page flow above the main content:
- **Live Persona Switcher:** Click any persona chip to instantly assume their authenticated identity, role scope, and see their live queue count.
- **Reset Demo Data:** Visible when `NEXT_PUBLIC_REQUISITION_DEMO=true`. Confirms once via an accessible modal, executes `resetDemoData()`, purges `localStorage`, restores all 46 requisitions, 63 lines, and 105 positions to pristine initial state, and navigates to the persona's home view.
- **Relative Dates:** All dates (deadlines, SLAs, submissions) are computed dynamically relative to the current local date. Severities (**AMBER**, **RED**) and days remaining are always current and never stale.

---

## Table of Demo Stories

1. [Story 1: Create and send an over-budget request with visual flagging](#story-1-create-and-send-an-over-budget-request-with-visual-flagging)
2. [Story 2: Line Manager decision with real-time reactive updates](#story-2-line-manager-decision-with-real-time-reactive-updates)
3. [Story 3: Section Head bypass for departments without section hierarchy](#story-3-section-head-bypass-for-departments-without-section-hierarchy)
4. [Story 4: HOD approval, position initialization, and hand-off to HR](#story-4-hod-approval-position-initialization-and-hand-off-to-hr)
5. [Story 5: HR send-back with material vs. non-material resubmission paths](#story-5-hr-send-back-with-material-vs-non-material-resubmission-paths)
6. [Story 6: Unbudgeted requisition dual-gate routing (HR then Finance)](#story-6-unbudgeted-requisition-dual-gate-routing-hr-then-finance)
7. [Story 7: Handed-over requisition lockdown & immutability](#story-7-handed-over-requisition-lockdown--immutability)

---

### Story 1: Create and send an over-budget request with visual flagging

**Persona:** `Omar Tariq` (Requester)  
**Starting Route:** `/app/requests`  
**Key Concept:** Over-budget lines are highlighted with high visual fidelity but **never block submission** (Spec §4.1).

#### Step-by-Step Clicks:
1. In the persona bar, click **Omar Tariq · Requester**.
2. Click the primary **New requisition** button in the header (navigates to `/app/requests/new`).
3. Complete the **Foundation** step:
   - **Requisition Title:** `Principal Cloud Security Architect`
   - **Job Family / Category:** `Technology`
   - **Department:** Select `Digital Security` (under `DAFZA`)
   - **Fiscal Year:** `FY2026`
   - **Justification:** `Urgent enterprise zero-trust cloud architecture audit and migration.`
4. Complete **Line 1** details:
   - **Designation:** `CSA-01 · Cloud Security Architect`
   - **Deployment Model:** `Hybrid`
   - **Grade:** `G6`
   - **Duration:** `12 months`
   - **Positions:** `1`
   - **Estimated Monthly Rate:** `AED 35,000` (Total Estimate: `AED 420,000`)
   - **Budget Line:** Select `Cloud Security Operations` (Available: `AED 350,000`)
5. Observe the **BudgetMeter**:
   - The meter shows **Over Budget by AED 70,000**.
   - An amber/red warning chip appears on the line card: `"Over budget by AED 70,000"`.
   - Notice that the **Send for approval** button remains active and unblocked.
6. Click **Send for approval**.
7. The **Confirmation Dialog** opens restating:
   - Total Lines: `1`, Total Positions: `1`
   - Total Estimate: `AED 420,000`
   - Funding Route: `Budgeted`
   - Prominent alert: *"Line 1 is over budget by AED 70,000"*
   - Next approver: *"It now goes to Fatima Al Hashimi for approval."*
8. Click **Confirm & Send**.

#### Expected Result:
- Success notification confirms submission.
- Requisition list displays the new record with status **With Line Manager** (`PENDING_LM`).
- Over-budget badge is visible on the row and in summary KPI cards.
- Line Manager (Fatima Al Hashimi) waiting counter in the persona bar increments reactively.

🏁 **End of Story:** In the persona bar, click **Reset demo data**, confirm in the modal, and observe the store restore to initial state.

---

### Story 2: Line Manager decision with real-time reactive updates

**Persona:** `Fatima Al Hashimi` (Line Manager)  
**Target Item:** Requisition `OMS-2026-0115` (`Application Security Specialist`)  
**Starting Route:** `/app/approvals`  
**Key Concept:** Real-time state ripple updates list row, KPI counters, summary pane, and persona bar without refreshing the page.

#### Step-by-Step Clicks:
1. In the persona bar, click **Fatima Al Hashimi · Line Manager · 3 waiting**.
2. On `/app/approvals`, observe `OMS-2026-0115`:
   - High urgency badge: **2 days remaining** (**RED** severity deadline).
   - Line is flagged **Over budget by AED 80,000**.
3. Click into `OMS-2026-0115` to view the **Decision Panel**:
   - **Essentials Strip:** Shows requester `Mariam Al Mansoori`, Org Unit `Digital Security`, and submission timestamp.
   - **BudgetMeter:** Clearly highlights the variance (`AED 28,000,000` estimate vs `AED 20,000,000` available).
   - **Action Bar:** Unified actions [Approve], [Send back for changes], [Decline].
4. Click **Approve**.
5. The confirmation dialog restates consequence:
   - *"Approving advances this line to Section Head (Sarah Connor) for approval."*
6. Click **Confirm Approval**.

#### Expected Result:
- Fatima's waiting count in the persona bar decrements from `3` to `2` instantly.
- Sarah Connor's waiting count increments to `3`.
- Line status advances to `PENDING_SECTION_HEAD` (`With Section Head`).
- Route step for Line Manager marks `DONE` with current ISO timestamp; Section Head marks `CURRENT`.
- Audit history appends `Fatima Al Hashimi (Line Manager)` approval event.

🏁 **End of Story:** Click **Reset demo data** in the persona bar and confirm.

---

### Story 3: Section Head bypass for departments without section hierarchy

**Persona:** `Sarah Connor` (Section Head) vs `Khalid Al Suwaidi` (HOD)  
**Target Item:** Requisition `OMS-2026-0065` (`Logistics / Supply Chain Specialist`)  
**Starting Route:** `/app/requests/req-0065`  
**Key Concept:** When a department has no section level (`requestorOrgUnitIsSection: false`), the Section Head stage is marked `NOT_REQUIRED` and bypassed automatically.

#### Step-by-Step Clicks:
1. In the persona bar, switch to **Sarah Connor · Section Head · 2 waiting**.
2. Review Sarah's approvals list on `/app/approvals`:
   - Only `OMS-2026-0105` and `OMS-2026-0030` are listed.
   - `OMS-2026-0065` is **not** in Sarah's queue, because Logistics has no section tier.
3. Switch persona to **Khalid Al Suwaidi · HOD · 3 waiting**.
4. Navigate to `/app/approvals`:
   - `OMS-2026-0065` is present and actionable in Khalid's queue.
5. Click `OMS-2026-0065` and inspect the **Route Strip**:
   - **Requestor:** `DONE`
   - **Line Manager:** `DONE`
   - **Section Head:** Explicitly displayed as **Not Required** (`NOT_REQUIRED`) with a subtle neutral style.
   - **Department Head:** `CURRENT` (Waiting on Khalid Al Suwaidi).

#### Expected Result:
- Route visually and logically reflects the organization unit structure.
- Sarah Connor was never asked to approve and her SLA was never triggered.

🏁 **End of Story:** Click **Reset demo data** in the persona bar and confirm.

---

### Story 4: HOD approval, position initialization, and hand-off to HR

**Persona:** `Khalid Al Suwaidi` (HOD) ➔ `Omar Tariq` (Requester)  
**Target Item:** Requisition `OMS-2026-0170` (`Cloud Security Architecture`, 2 positions)  
**Starting Route:** `/app/approvals`  
**Key Concept:** Position records are instantiated only **after** Department Head approval. The requester must complete all positions before the line can be handed over to HR.

#### Step-by-Step Clicks:
1. In the persona bar, switch to **Khalid Al Suwaidi · HOD**.
2. Open `OMS-2026-0170` on `/app/approvals`.
3. In the Decision Panel, click **Approve** and confirm.
   - Line transitions to `DEPT_APPROVED` (`Department Approved`).
   - Mock service generates 2 position placeholders via `createPositionsOnHodApproval`.
4. In the persona bar, switch to **Omar Tariq · Requester**.
5. Open `OMS-2026-0170` on `/app/requests/req-0170`.
6. Notice the alert banner:
   - *"Department approved. Complete position details to proceed to HR review."*
7. Click the **Positions** tab:
   - Shows **0 of 2 complete**.
   - Notice **Send to HR** button is disabled with tooltip *"All positions must be complete"*.
8. Click **Position 1**:
   - Work Location: `Dubai Silicon Oasis Campus`
   - Expected Start Date: Next month
   - Hiring Manager: `Omar Tariq`
   - Click **Save Position**.
9. Click **Copy details to all positions**:
   - Both positions now validate.
   - Header badge updates to **2 of 2 complete**.
10. The primary **Send to HR** button is now enabled. Click **Send to HR**.

#### Expected Result:
- Status advances to `PENDING_HR` (`With HR`).
- Waiting on `Aisha Al Nuaimi` (HR Reviewer).
- Aisha's persona chip waiting counter increments reactively.

🏁 **End of Story:** Click **Reset demo data** in the persona bar and confirm.

---

### Story 5: HR send-back with material vs. non-material resubmission paths

**Persona:** `Aisha Al Nuaimi` (HR Reviewer) ➔ `Omar Tariq` (Requester)  
**Target Item:** Requisition `OMS-2026-0148` (`Senior SOC Analyst`)  
**Starting Route:** `/app/hr-review`  
**Key Concept:** Spec §4.4 rules determine the resubmission path: non-material edits go straight back to HR; material changes restart department approvals.

#### Part A: HR Sends Back for Changes
1. Switch to **Aisha Al Nuaimi · HR Reviewer · 3 waiting**.
2. On `/app/hr-review`, select `OMS-2026-0148`.
3. Click **Send back for changes** (opens `/app/hr-review/req-0148/send-back`).
4. Select Line 1, enter reason (minimum 20 characters):
   - `"Security clearance certification must be specified and start date adjusted for Q4 intake."`
5. Click **Confirm Send Back**.
   - Line status becomes `SENT_BACK`.

#### Part B: Non-Material Resubmission (Straight to HR)
6. Switch to **Omar Tariq · Requester**.
7. Open `OMS-2026-0148` on `/app/requests/req-0148`.
8. The send-back reason is highlighted directly on the line card.
9. Click **Edit Line**, update the line note or add the security clearance certification document without altering grade, period, or rate.
10. Observe the dynamic guidance banner:
    - *"No material changes detected. Line will be resent directly to HR without restarting department approvals."*
    - Button reads **Resend to HR**.
11. Click **Resend to HR**. Line returns directly to `PENDING_HR` with note `"Resent, no material changes"`.

#### Part C: Material Resubmission (Restarts Line Manager)
12. Repeat send back as Aisha Al Nuaimi.
13. Return as Omar Tariq and edit a **material field** (e.g. increase Grade from `G4` to `G5` or change engagement duration from `6` to `12` months).
14. Observe the dynamic alert:
    - *"Grade and duration changed. This restarts approval from Line Manager."*
    - Button updates to **Resend for approval**.
15. Click **Resend for approval**. Line restarts at `PENDING_LM` with Fatima Al Hashimi.

🏁 **End of Story:** Click **Reset demo data** in the persona bar and confirm.

---

### Story 6: Unbudgeted requisition dual-gate routing (HR then Finance)

**Persona:** `Aisha Al Nuaimi` (HR Reviewer) ➔ `Hussain Al Marzooqi` (Finance)  
**Target Item:** Requisition `OMS-2026-0130` (`AI Risk & Governance Specialist`)  
**Starting Route:** `/app/hr-review`  
**Key Concept:** Budgeted lines hand over immediately upon HR approval. Unbudgeted lines insert a required **Finance** approval gate before procurement hand-over.

#### Step-by-Step Clicks:
1. Switch to **Aisha Al Nuaimi · HR Reviewer**.
2. Open `/app/hr-review` and select `OMS-2026-0130`.
3. Inspect the line details:
   - Funding Route chip: **Unbudgeted** (purple indicator).
   - Route Strip displays: `Requestor` ➔ `Line Manager` ➔ `Section Head` ➔ `HOD` ➔ `HR` ➔ **Finance** ➔ `Procurement`.
4. In the Decision Panel, click **Approve and hand over**.
5. Modal restates:
   - *"Because this line is Unbudgeted, approving routes it to Finance (Hussain Al Marzooqi) instead of immediate hand-over."*
6. Click **Confirm Approval**.
   - Notice the status updates to `PENDING_FINANCE` (`With Finance`), **not** handed over.
   - Persona bar shows **Hussain Al Marzooqi · Finance · 1 waiting**.
7. Switch to **Hussain Al Marzooqi · Finance**.
8. Navigate to `/app/approvals`, select `OMS-2026-0130`, review financial impact, and click **Approve**.

#### Expected Result:
- Status advances to `HR_APPROVED` (`Handed over to Procurement`).
- Procurement step displays `Next: Procurement` (`UPCOMING`).

🏁 **End of Story:** Click **Reset demo data** in the persona bar and confirm.

---

### Story 7: Handed-over requisition lockdown & immutability

**Persona:** `Omar Tariq` (Requester)  
**Target Item:** Requisition `OMS-2026-0090` (`Cloud Platform Engineer`)  
**Starting Route:** `/app/requests/req-0090`  
**Key Concept:** Spec §4.5 strict immutability. Once a line is handed over to procurement, Edit and Withdraw actions are completely inaccessible across all views.

#### Step-by-Step Clicks:
1. Switch to **Omar Tariq · Requester**.
2. Open `OMS-2026-0090` on `/app/requests/req-0090`.
3. Inspect Line 1:
   - Status badge: **Handed over to Procurement** (`HR_APPROVED`).
   - Route stage: All approval gates are marked `DONE`.
   - Procurement gate: Marked `UPCOMING` with label `"Next: Procurement"` (never actionable).
4. Verify UI Lockdown:
   - The **Edit** button is completely omitted.
   - The **Withdraw** button is completely omitted.
   - Explanatory banner reads: *"Approved by HR. Changes after approval are not part of this request."*
   - Allowed actions metadata is strictly `["VIEW"]`.
   - All positions, rates, and candidate specs are in read-only presentation.

#### Expected Result:
- Client sees a completely locked, audit-ready record that cannot be tampered with once HR has approved and handed over.

🏁 **End of Story:** Click **Reset demo data** in the persona bar and confirm.

---

## Technical Verification Summary

| Verification Category | Requirement | Validation Result |
| :--- | :--- | :--- |
| **Dataset Volume** | $\ge 40$ requests, $\ge 60$ lines, $\ge 100$ positions | **46 requests, 63 lines, 105 positions** |
| **Org Structure** | DAFZA, DSOA, DCC with section & non-section depts | Verified in `DEMO_ORG_UNITS` |
| **Designation Quality** | No "Test", "Lorem", "TBD", or raw codes | 100% domain designations (`CSA-01`, etc.) |
| **Multi-Designation Req** | $\ge 1$ request with 3 distinct designations | `OMS-2026-0152` (`ECA-01`, `SCD-02`, `ISA-03`) |
| **Table 3.13 Personas** | All 9 personas have exact required data | All unit assertions pass (82/82 tests) |
| **Reactive Ripple** | No page reloads required on state actions | Driven by Zustand `useRequisitionDemoStore` |
| **Reset Fidelity** | Exact restoration of baseline fixture set | `resetDemoData()` tested and verified |
| **Relative Timers** | Dynamic offsets from current date | `offsetDateStr` & `offsetDateYMD` validated |
