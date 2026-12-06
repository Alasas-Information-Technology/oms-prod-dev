# OMS Resource Requisition: Flow and Screens (for approval)

Status: draft for your approval. No prompts yet. Once you approve this, or tell me what to change, I write the Antigravity prompts from it.
Scope: UI only, mock requisition data, masters read from the masters already built.

What changed from the last version: a requisition now has **common Role Details** and **several line items**. Each line item has its own assignment, commercials and justification. Every line then moves through approval and position details on its own.

---

## 1. The three levels

| Level | What it is | Holds | Example |
|---|---|---|---|
| **Requisition** | The request the requestor raises. One number, e.g. REQ-2026-0042. | Role Details common to all lines: job title, category, role type, experience level, key skills, nice-to-have skills | Oracle HCM Functional Consultant |
| **Line item** | One ask inside the requisition. Numbered L1, L2, L3. | Its own assignment (department, location, project, dates), commercials (deployment model, number of resources, monthly rate, cost centre) and justification | L1: 2 resources, HR department, Dubai, 12 months. L2: 1 resource, Finance department, Abu Dhabi, 6 months. |
| **Position** | One person to be hired. Created after the line is approved by the department. As many as the line's number of resources. | Details, roles and funding, attachments | L1 has Position 1 and Position 2. |

The line item is the unit that moves through approvals. One line can be returned or rejected without holding up the others.

---

## 2. End-to-end flow

```
REQUESTOR                 LINE MANAGER      DEPARTMENT HEAD         HR              FINANCE
---------                 ------------      ---------------         --              -------
A. Fill Role Details
   (common)
        |
B. Add line items
   L1, L2, L3 ...
   each: Assignment,
   Commercials,
   Justification
        |
C. Review + Submit  ---------> D. Review each line
   (all lines go at once)         Approve / Return / Reject
                                        |
                          (per line, in order)
                                        +-------------> E. Review the lines of
                                                           their department
                                                           Approve / Return / Reject
                                                                  |
                                       Line approved by dept -----+
        |<------------------------------------------------------------
F. Position details
   for each approved line,
   one form per resource:
   Details | Roles and funding | Attachments
        |
G. Submit line to HR  ---------------------------------------> H. Review line with
   (when all its positions                                         its positions
    are complete)                                                  Approve / Return / Reject
                                                                          |
                                                                  I. Line approved ---------> Notified
                                                                          |                   (information)
                                                                  Positions go to sourcing
                                                                  (status OPEN)

Return at D, E or H: the line goes back to the requestor with a comment.
   D or E: edit the line, resubmit it.   H: edit the positions, resubmit to HR.
Reject at D, E or H: the line is closed. The other lines carry on.
```

### How a line passes the gates

Every line has its own route, shown in the Approval step of the request:

| Gate | Who | Applies to | Mode |
|---|---|---|---|
| 1 | Line Manager | every line, same person | Required |
| 2 | Department Head of the line's department | the lines of that department | Required |
| 3 | HR | every line, after position details | Required |
| (info) | Finance | every line, after HR approval | For information only |

A requisition with lines in two departments therefore goes to two Department Heads, each seeing only their own lines.

---

## 3. Statuses

### Line item status (the one that drives the workflow)

| Status | Meaning | Who can act |
|---|---|---|
| DRAFT | Being filled | Requestor |
| PENDING_DEPT_APPROVAL | With Line Manager, then Department Head | Approver whose turn it is |
| RETURNED_BY_DEPT | Sent back with a comment | Requestor |
| REJECTED_BY_DEPT | Closed | Nobody |
| DEPT_APPROVED | Position details open | Requestor |
| PENDING_HR_APPROVAL | Positions submitted | HR |
| RETURNED_BY_HR | Sent back with a comment | Requestor |
| REJECTED_BY_HR | Closed | Nobody |
| HR_APPROVED | Positions open for sourcing | Nobody |
| WITHDRAWN | Requestor cancelled the line before HR approval | Nobody |

"How many positions are filled in" (for example 2 of 3) is a progress figure on a DEPT_APPROVED or RETURNED_BY_HR line. It is not a separate status.

### Requisition status (worked out from its lines, never set by hand)

| Status | Rule |
|---|---|
| DRAFT | No line has been submitted |
| IN_PROGRESS | At least one line is submitted and not finished |
| COMPLETED | Every line is finished, and at least one is HR_APPROVED |
| CLOSED | Every line is rejected or withdrawn |

---

## 4. Rules the screens must follow

1. **Role Details are common.** Editing them after submission is blocked while any line is pending, to stop the approvers seeing a moving target. A returned line may need a change here; in that case the requestor sees a notice that it affects all lines and the change is recorded in the history.
2. **A requisition needs at least one complete line to submit.** Lines still in DRAFT at submit time are not sent; the requestor is asked to finish or remove them.
3. **Department list** shows only org units whose type allows requisitions, limited to the requestor's own unit and the units below it.
4. **Cost centre list** shows budget lines of the line's department for the current fiscal year. The list is empty until a department is chosen. Changing the department clears the cost centre.
5. **Total for a line** = monthly rate x months x number of resources. The per-resource figure is shown beside it.
6. **Budget check** compares the line total with the cost centre's available amount (budget less reserved, locked and consumed). The line warns when it exceeds. Nothing is reserved in this UI.
7. **Positions are created automatically** when a line is DEPT_APPROVED, one per resource. Their number cannot be changed after that. A change in the number of resources goes back through approval as a new line.
8. **Funding on a position** starts as 100 percent on the line's cost centre. It can be split across several budget lines. The amounts must equal the position's cost over its duration.
9. **A line can go to HR only when every one of its positions is complete.** Requestors can send several ready lines to HR in one action.
10. **Return and Reject need a comment** of at least 10 characters. Approve does not.
11. **Approvers can act on several lines at once** (select the lines, then Approve). Return and Reject can also be bulk, with one comment applied to all selected lines.
12. **After a decision it cannot be changed** by the approver. Only the next stage can send the line back.

---

## 5. Screens

| # | Screen | Who | Purpose |
|---|---|---|---|
| S1 | Resource Requests list | everyone | My Requests, Approvals queue, All tabs |
| S2 | Create / edit requisition: Role Details and line item table | Requestor | Steps 1 and 2 |
| S3 | Line item editor | Requestor | Assignment, Commercials, Justification for one line |
| S4 | Review and submit | Requestor | Step 3: route, totals, checklist, submit |
| S5 | Requisition detail | everyone | Tracking: lines, stages, history |
| S6 | Department approval | Line Manager, Department Head | Decide on lines |
| S7 | Position details | Requestor | One form per resource, funding, attachments |
| S8 | HR approval | HR | Decide on lines with their positions |
| S9 | Approved lines and sourcing hand-over | everyone | Read-only positions marked OPEN |

The stepper on S2 to S4 has **three** steps: Role Details, Line Items, Approval. The client's sample has five. Nothing is dropped: Assignment, Commercials and Justification sit inside the line item editor (S3), where they repeat for each line, in the same cards as the sample.

### S1 Resource Requests list

```
Workforce > Resource Requests
Resource Requests                                                    [+ Create Requisition]
[My Requests] [Approvals (7)] [All]            Search [__________]  Status [All v]  Dept [All v]

Req no         Job title                       Lines  Resources  Total (AED)  Status        Updated
REQ-2026-0042  Oracle HCM Functional Consult.  2      3          792,000      IN_PROGRESS   08 Oct
REQ-2026-0039  Data Engineer                   1      2          480,000      COMPLETED     02 Oct
REQ-2026-0041  QA Analyst                      3      3          216,000      DRAFT         07 Oct
```

Approvals tab shows lines waiting for the signed-in approver, not whole requisitions.

### S2 Create / edit requisition (steps 1 and 2)

```
Workforce > Resource Requests > Create Requisition
Create Resource Requisition                              [Save as Draft]  [Next ->]
(1 Role Details)---------(2 Line Items)---------(3 Approval)

+- Role Details (common to all lines) ------------------------+  +- AI Tip ----------------+
| Job Title*      [Oracle HCM Functional Consultant  v]       |  | Complete all sections.. |
| Category*       [IT & Digital v]   Role Type* [Consultant v]|  +-------------------------+
| Experience*     [7 - 10 Years v]                            |  +- AI Market Benchmark ---+
| Key skills* (min 3)  (Oracle HCM x) (Core HR x) (Fast Formula x) [+ Add Skill]            |
| Nice to have         (Payroll x) (Arabic (Preferred) x)  [+ Add Skill]                    |
+-------------------------------------------------------------+  | AED 18,000 - 26,000     |
                                                                  | ... trend, insights ... |
+- Line items ------------------------------------------------+  +-------------------------+
| [+ Add line item]                                           |  +- Requisition Summary ---+
| L  Department   Location  Start     Months Res. Model  Rate   |  | 2 lines, 3 resources    |
| L1 Human Res.   Dubai     01 Mar 26 12     2    T&M    22,000 |  | Total AED 792,000       |
|    Cost centre HR-TRF-001   Line total 528,000  [Within budget]|  | By department:          |
|    [Edit] [Duplicate] [Delete]                              |  |  HR 528,000             |
| L2 Finance      Abu Dhabi 01 Apr 26 6      1    T&M    44,000 |  |  Finance 264,000        |
|    Cost centre FIN-OPS-02   Line total 264,000  [Exceeds by 12,000]|  | [Save as Draft]         |
|    [Edit] [Duplicate] [Delete]                              |  | [Next: Review ->]       |
+-------------------------------------------------------------+  +-------------------------+
```

Notes:
- Step 1 is the Role Details card. Step 2 is the line table. Next on step 2 opens S4.
- "Add line item" opens S3. "Duplicate" copies a line with its dates and commercials, so similar lines are quick to make.
- Each line row shows its budget chip (Within budget, Exceeds by AED x).
- The right-hand panels (benchmark, summary) are as in the client's screen. The summary adds the total by department.

### S3 Line item editor (opens as a full-width drawer over S2)

```
Line item L1                                                    [Cancel]  [Save line]
+- Assignment Details ------------------------------------------------------------+
| Location*  [Dubai, UAE v]  (o) Remote / Hybrid   Department* [Human Resources v]  |
| Project / Initiative* [HR Transformation Program v]                               |
| Expected start*  [01 Mar 2026]   Duration* [12 Months v]   [ ] Extendable         |
+----------------------------------------------------------------------------------+
+- Budget & Commercials -------------------------+ +- Business Justification ------+
| Engagement model*  [Time & Materials v]        | | [ Required to support the HR  |
| Number of resources* [ 2 ^v ]                  | |   transformation ...  ]       |
| Estimated monthly rate (AED)* [22,000]         | |                       184/500 |
| Total per resource  [264,000]                  | +-------------------------------+
| Total for line (x 2) [528,000]                 |
| Cost centre*  [HR-TRF-001 v]                   |
| Available AED 640,000   [Within available]     |
+------------------------------------------------+
```

The three cards are the client's cards, in the client's order. "Engagement model" is the Deployment Model master. The benchmark and summary panels stay on the right as on S2.

### S4 Review and submit (step 3)

```
(1 Role Details)---------(2 Line Items)---------(3 Approval)           [Back] [Save as Draft]
                                                                       [Submit for Approval]
+- Checklist ----------------------------+  +- Totals ------------------------------------+
| [x] Role details complete              |  | 2 lines, 3 resources, AED 792,000           |
| [x] Key skills: 5                      |  | HR 528,000   Finance 264,000                |
| [x] All lines complete (2 of 2)        |  +---------------------------------------------+
| [!] L2 exceeds cost centre by 12,000   |
+----------------------------------------+
+- Approval route (per line) -----------------------------------------------------------+
| L1  (1) Line Manager Sarah Ahmed -> (2) Dept Head Omar Hassan (HR) -> (3) HR  | Finance (info)
| L2  (1) Line Manager Sarah Ahmed -> (2) Dept Head Layla Noor (Finance) -> (3) HR | Finance (info)
|                                                                   [Edit Approval Route] |
+--------------------------------------------------------------------------------------+
+- Read-only summary: Role Details, then each line in the same cards, with Edit links ---+
```

Submit shows a confirmation with the lines, the total and the route. A line that exceeds its budget is allowed through with the warning shown to the approvers.

### S5 Requisition detail (tracking)

```
REQ-2026-0042  Oracle HCM Functional Consultant                    [IN_PROGRESS]
Role Details: IT & Digital | Consultant | 7-10 yrs | skills (...)         [Edit] (while allowed)
[Lines] [Positions] [Approvals] [Documents] [History] [Members]

Line  Dept     Res.  Total     Stage progress                                     Status
L1    HR       2     528,000   Request ok - Line Mgr ok - Dept Head ok - Positions 1/2 - HR -   DEPT_APPROVED
L2    Finance  1     264,000   Request ok - Line Mgr ok - Dept Head (Layla Noor) pending - ...  PENDING_DEPT_APPROVAL
```

- **Lines** tab is the default. Each row expands to show the line's cards read-only and its approval timeline (who, when, comment).
- **Positions** tab lists every position across lines with its completeness.
- **Approvals** tab is one timeline across lines.
- **Documents** tab lists attachments from all positions (document type, file, verification status).
- **History** tab lists every status change, who and when.
- **Members** tab lists the people on the requisition and their role (requestor, line manager, department head, HR). Read-only in this version.
- A returned line shows a banner with the comment and an **Edit line** button for the requestor.

### S6 Department approval (Line Manager and Department Head)

```
Approvals > Department approval                                   Filter [Waiting for me v]
[ ] select all                                    [Approve selected] [Return selected] [Reject selected]

REQ-2026-0042  Oracle HCM Functional Consultant   requested by Ahmed K.  08 Oct 2026
Role: IT & Digital | Consultant | 7-10 yrs | Oracle HCM, Core HR, Fast Formula +2
 [ ] L1  HR  | Dubai | 01 Mar 2026 | 12 mo | 2 resources | T&M | 22,000/mo | Total 528,000
         HR-TRF-001: available 640,000 [Within]      Justification: Required to support...
         [Approve] [Return] [Reject]
```

- A Line Manager sees all lines of the requisition. A Department Head sees only the lines of their department, and only after the Line Manager has approved them.
- Return and Reject open a comment box.
- Each decision shows a toast and the line leaves the queue.

### S7 Position details (requestor, after a line is DEPT_APPROVED)

```
REQ-2026-0042 > L1 Position details              Line progress: 1 of 2 positions complete
                                                                      [Submit line to HR]
+- Position 1 of 2  [Complete] ---+  +- Position 2 of 2  [In progress] --+
| Oracle HCM Functional Consultant|  | Oracle HCM Functional Consultant  |
| Grade G4   Monthly 22,000       |  | Monthly -   Funding 0 of 264,000  |
| Funding 264,000 of 264,000      |  |            [Copy from Position 1] |
| [Open]                          |  | [Open]                            |
+---------------------------------+  +-----------------------------------+

Position drawer, three tabs:  Details | Roles and funding | Attachments
 Details:   Work location, Remote/Hybrid, start, end, Job grade* (shows salary band),
            salary min and max, Reporting to*, Candidate route (Open sourcing / Named candidate),
            Rate card estimate: salary + service charge + pension = monthly total
 Roles and funding: Role title, key responsibilities, Funding route,
            allocation table: budget line | available | amount     (+ add row)
            "Allocated 264,000 of 264,000"  [OK]
 Attachments: document type | file | verification status | remove     [+ Upload]
            Required: Job Description [ok]   Approved Headcount [missing]
```

The button "Submit line to HR" is disabled until every position of the line is complete. A "Submit all ready lines" button sits at the top of the requisition.

### S8 HR approval

```
Approvals > HR approval                                          Filter [Waiting for me v]
REQ-2026-0042  L1  HR dept  2 resources  528,000      Dept Head Omar Hassan approved 09 Oct
  > Position 1  Grade G4  22,000/mo   Funding: HR-TRF-001 264,000   Attachments 2 (1 pending verification)
  > Position 2  Grade G4  22,000/mo   Funding: HR-TRF-001 264,000   Attachments 2
  [Approve] [Return] [Reject]
```

- HR sees the full approval history of the line, every position, its funding and its attachments, all read-only.
- Approve shows "Ready for sourcing". Finance is shown as notified.

### S9 Approved lines and sourcing hand-over

Read-only tracker on the requisition detail. For each HR_APPROVED line it lists its positions with status OPEN and a note "Awaiting sourcing". Sourcing (inviting vendors, candidates, contracts) and amendments are separate modules and are not part of this work.

---

## 6. What each screen reads from the masters

| Screen | Master | Used for |
|---|---|---|
| S2, S3 | Org unit and org unit type | Department list: types that allow requisitions, limited to the user's unit and below |
| S2, S3 | Org unit manager | Approver names in the route |
| S3, S4, S7 | Fiscal year | The current year for cost centres |
| S3, S4, S7 | Budget line, budget balance | Cost centre list and available amount |
| S3 | Deployment model | Engagement model list (shows work setting) |
| S2, S3 | Job title, category, role type, experience level, project, location, skills | If a master exists, read it. If not, a temporary list that I flag. P0 will tell us which exist. |
| S7 | Job grade | Grade and salary band |
| S7 | Grade benefits, vendor service charges | Rate card estimate, shown as a range across vendors |
| S2, S3 | Rate card (same masters) | Benchmark panel range |

---

## 7. What this does to the database later (for information only)

Not part of this UI work, but it affects the mock types.

- Today one row in `requisition.tbl_Requisitions` holds one job title, one deployment model, one location, one budget and one justification. That is the shape of a **line item**.
- The simplest backend change: add a small header table for the requisition (number, requestor, common Role Details) and let each existing requisition row become a line item that points at it. The alternative is a new lines table. This is a backend decision for later.
- Approvals (`tbl_Requisition_Approvals`) need to point at the line, since each line has its own route.
- Positions need columns for grade, salary, reporting to, dates, and the candidate route. Funding rows (`tbl_Requisition_Budget_Allocations`) should point at the position, not only the requisition.
- Fields with no column today: key skills, nice-to-have skills, category, role type, experience level, project, extendable, remote or hybrid.
- The status values in section 3 are longer than the database has today.

---

## 8. Decisions I need from you

Each has my recommendation. I will build the flow as recommended unless you say otherwise.

1. **Approval per line, not per requisition.** Recommended, because lines can sit in different departments and have different Department Heads. The alternative is one decision for the whole requisition, which means one department only.
2. **Department is chosen per line**, as in the sample's Assignment card. If every line always belongs to the requestor's own department, I can move it to Role Details and simplify the route to one Department Head. Which is it?
3. **Line Manager stays as gate 1**, as in the sample, for every line. If the client does not want it, the route is Department Head then HR.
4. **Business justification is per line.** The alternative is one justification for the whole requisition.
5. **Lines go to HR separately**, as soon as that line's positions are complete. The alternative is to hold all lines and send them to HR together once every approved line is ready.
6. **Position details after approval.** I took your flow as: after the department approves a line, the requestor fills in each position. Confirm this is right, and that nothing in the position forms needs to happen before department approval.
7. **Number of resources per line**, not once on the requisition.
8. **Attachments** are on positions (as your flow said). They are the upload-with-verification-status pattern the requisition already has.
9. **Replacement requests.** The database lets a requisition replace an existing contract. I have left this out of the screens. Say so if the client uses it and I will add a "Replaces contract" field to the line.
10. **Budget reservation** happens in the backend later. The UI only shows availability and warnings.

---

## 9. The prompts that will follow (once you approve)

| # | Prompt | Result |
|---|---|---|
| P0 | Discover the existing requisition UI and masters | Report only, nothing changes |
| P1 | Types, status rules, line routing, mock store, role switcher | Foundation, with tests |
| P2 | Shell: list page (S1), stepper, side panels | Matches the client's layout |
| P3 | S2: Role Details and line table | Common details, add and edit lines |
| P4 | S3: Line item editor | Assignment, Commercials, Justification, budget check, benchmark |
| P5 | S4: Review and submit | Checklist, route, submit |
| P6 | S5 and S6: Detail page and department approval | Per-line decisions, bulk actions |
| P7 | S7: Position details | Positions, funding, attachments |
| P8 | S8 and S9: HR approval and hand-over | Per-line HR decisions |
| P9 | Polish, tests, backend hand-off notes | Test checklist, field mapping |

Tell me which decisions to change, or say "approved", and I write the prompts.





# OMS Resource Requisition Flow — Design Specification v3
**Scope:** Architecture, Domain Models, Master Adapters, Financial Calculations & Routing Rules (Sections 1 to 4)

---

## 1. Architecture & System Overview

### 1.1 Scope & Domain Boundaries
The Resource Requisition Subsystem governs operational and specialized workforce requisitioning within the Dubai Integrated Economic Zones Authority (DIEZ). It connects departmental staffing needs with established financial allocations, salary scales, and vendor rate cards.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        DIEZ OMS Presentation Layer                     │
│                                                                        │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │                      Resource Request UI                       │   │
│   │   (Step 1: Role Details ➔ Step 2: Commercial Lines ➔          │   │
│   │    Step 3: Department Approvals ➔ Step 4: Position Details ➔   │   │
│   │    Step 5: HR Endorsement)                                     │   │
│   └───────────────────────┬────────────────────────────────────────┘   │
│                           │                                            │
│   ┌───────────────────────▼────────────────────────────────────────┐   │
│   │              Resource Request Foundation Layer                 │   │
│   │  • Types & Invariants            • Route Configuration Engine │   │
│   │  • Dual Status Engine            • Cost & Shortfall Helpers   │   │
│   │  • Validation Engine             • Position Generator         │   │
│   └───────────────────────┬────────────────────────────────────────┘   │
│                           │                                            │
│   ┌───────────────────────▼────────────────────────────────────────┐   │
│   │                   Master Adapters Layer                        │   │
│   │  • Org Units (Hierarchy/Managers) • Fiscal Year & Budget Lines │   │
│   │  • Grade Bands & Benefits         • Rate Cards & Vendors       │   │
│   │  • Temporary Lookups Fallback (Job Profile, Skills, Location)  │   │
│   └───────────────────────┬────────────────────────────────────────┘   │
│                           │                                            │
│   ┌───────────────────────▼────────────────────────────────────────┐   │
│   │                 Mock Client Storage Engine                     │   │
│   │  • LocalStorage Persistence (`oms_resource_requests_v3`)      │   │
│   │  • 30-Second Background Autosave Engine                        │   │
│   │  • Offline Simulated Latency (60–120ms)                        │   │
│   └────────────────────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────────────────────┘
```

### 1.2 Dual-Level Lifecycle Model: Line vs. Request
Unlike legacy requisition forms that treat an entire document as a monolithic entity, OMS v3 decouples the **Request Header** from its **Request Lines**:
1. **Request Line Level (Execution Unit)**:
   - Each line represents a distinct assignment profile (department, location, engagement model, duration, headcount, and budget line).
   - Each line maintains its own independent status, approval gate route, and positions.
   - Statuses: `DRAFT`, `PENDING_DEPT_APPROVAL`, `RETURNED_BY_DEPT`, `REJECTED_BY_DEPT`, `DEPT_APPROVED`, `PENDING_HR_APPROVAL`, `RETURNED_BY_HR`, `REJECTED_BY_HR`, `HR_APPROVED`, `WITHDRAWN`.
2. **Request Header Level (Aggregation Unit)**:
   - Contains common role details (job title, category, role type, experience level, skill set).
   - **The request status is strictly derived from its lines and is never stored manually**.
   - Derived Statuses: `DRAFT`, `IN_PROGRESS`, `COMPLETED`, `CLOSED`.

### 1.3 Offline-First Storage & Non-Disruptive Extensibility
All state operations are managed through an asynchronous service layer backed by browser `localStorage`. Real NestJS backend API routes will replace this layer in future sprints with zero presentation-tier refactoring.

---

## 2. Domain Data Models & State Machine

### 2.1 Complete TypeScript Domain Model

```ts
// Status Definitions
export type LineStatus =
  | "DRAFT"
  | "PENDING_DEPT_APPROVAL"
  | "RETURNED_BY_DEPT"
  | "REJECTED_BY_DEPT"
  | "DEPT_APPROVED"
  | "PENDING_HR_APPROVAL"
  | "RETURNED_BY_HR"
  | "REJECTED_BY_HR"
  | "HR_APPROVED"
  | "WITHDRAWN";

export type RequestStatus =
  | "DRAFT"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CLOSED";

export type ApprovalGateType =
  | "LINE_MANAGER"
  | "DEPARTMENT_HEAD"
  | "HR"
  | "FINANCE_INFO";

export type ApprovalGateMode = "REQUIRED" | "FOR_INFORMATION";

export type ApprovalGateDecision =
  | "WAITING"
  | "APPROVED"
  | "SENT_BACK"
  | "DECLINED"
  | "NOT_YET"
  | "NOT_NEEDED";

export interface ApprovalGate {
  gate: ApprovalGateType;
  approverName: string;
  approverId: string;
  mode: ApprovalGateMode;
  decision: ApprovalGateDecision;
  comment?: string;
  decidedAt?: string | null;
}

export type AttachmentVerificationStatus =
  | "Verified"
  | "Required"
  | "Recommended"
  | "Optional"
  | "Attached"
  | "Pending";

export interface Attachment {
  id?: string;
  documentType: string;
  fileName: string;
  sizeKb: number;
  uploadedAt: string;
  verificationStatus: AttachmentVerificationStatus;
}

export type CandidateRoute = "OPEN_SOURCING" | "NAMED_CANDIDATE";

export interface PositionDetails {
  workLocation: string;
  isRemoteOrHybrid: boolean;
  start: string;
  end: string;
  jobGradeId: string;
  salaryMin: number;
  salaryMax: number;
  reportingTo: string;
  candidateRoute: CandidateRoute;
  namedCandidate?: {
    name: string;
    contact?: string;
    agency?: string;
  };
}

export interface PositionRoleFunding {
  roleTitle: string;
  keyResponsibilities: string;
  fundingRoute: string;
  allocations: Array<{
    budgetLineId: string;
    amount: number; // in AED
  }>;
}

export interface Position {
  positionNo: number; // 1..N
  details: PositionDetails;
  roleFunding: PositionRoleFunding;
  attachments: Attachment[];
  isComplete: boolean;
  sourcingStatus: "OPEN";
}

export interface StatusEvent {
  id: string;
  lineNo: string | null;
  from: LineStatus | RequestStatus | null;
  to: LineStatus | RequestStatus;
  byName: string;
  byRole: string;
  comment?: string;
  at: string;
}

export interface RoleDetails {
  jobTitle: string;
  category: string;
  roleType: string;
  experienceLevel: string;
  keySkills: string[]; // Minimum 3 required
  niceToHaveSkills: string[];
}

export interface RequestLineAssignment {
  location: string;
  isRemoteOrHybrid: boolean;
  departmentOrgUnitId: string;
  projectOrInitiative: string;
  expectedStartDate: string;
  durationMonths: number;
  isExtendable: boolean;
}

export interface RequestLineCommercials {
  engagementModelId: string;
  numberOfPeople: number;
  estimatedMonthlyRate: number; // in AED
  budgetLineId: string;
}

export interface RequestLine {
  lineNo: string; // "L1", "L2", etc.
  assignment: RequestLineAssignment;
  commercials: RequestLineCommercials;
  justification: string; // Max 500 characters
  status: LineStatus;
  route: ApprovalGate[];
  positions: Position[];
  history: StatusEvent[];
}

export interface ResourceRequest {
  id: string;
  requestNo: string; // REQ-YYYY-####
  requestorId: string;
  requestorName: string;
  fiscalYearId: string;
  roleDetails: RoleDetails;
  lines: RequestLine[];
  createdAt: string;
  updatedAt: string;
  status: RequestStatus; // Always derived
}
```

### 2.2 Line Status State Machine
Transitions are governed by strict actor-permission barriers:

| From Status | Permitted Action | To Status | Required Role / Actor | Condition / Guard |
| :--- | :--- | :--- | :--- | :--- |
| `DRAFT` | Submit Line | `PENDING_DEPT_APPROVAL` | Requestor | Line validation passes, at least 1 person, monthly rate > 0. |
| `PENDING_DEPT_APPROVAL` | Gate 1 Approve | `PENDING_DEPT_APPROVAL` | Line Manager | Gate 1 becomes `APPROVED`; Gate 2 becomes `WAITING`. |
| `PENDING_DEPT_APPROVAL` | Gate 2 Approve | `DEPT_APPROVED` | Department Head | Gate 1 must be `APPROVED` first. Auto-creates line positions. |
| `PENDING_DEPT_APPROVAL` | Send Back | `RETURNED_BY_DEPT` | LM or Dept Head | Requires non-empty review comment. |
| `PENDING_DEPT_APPROVAL` | Decline | `REJECTED_BY_DEPT` | LM or Dept Head | Requires non-empty review comment. Terminal for this line. |
| `RETURNED_BY_DEPT` | Resubmit | `PENDING_DEPT_APPROVAL` | Requestor | Resets department gates to `WAITING` / `NOT_YET`. |
| `DEPT_APPROVED` | Submit to HR | `PENDING_HR_APPROVAL` | Requestor | **Every position in the line must be marked `isComplete === true`**. |
| `PENDING_HR_APPROVAL` | HR Approve | `HR_APPROVED` | HR Reviewer | Final authorization. Gate 4 (Finance) notified. |
| `PENDING_HR_APPROVAL` | HR Return | `RETURNED_BY_HR` | HR Reviewer | Returns to Requestor for salary/document revisions. |
| `PENDING_HR_APPROVAL` | HR Reject | `REJECTED_BY_HR` | HR Reviewer | Terminal. |
| `RETURNED_BY_HR` | Resubmit to HR | `PENDING_HR_APPROVAL` | Requestor | Resubmits revised positions to HR. |
| *Any non-terminal* | Withdraw | `WITHDRAWN` | Requestor | Allowed any time before final `HR_APPROVED`. |

### 2.3 Request-Level Status Derivation Formula
The top-level request status is determined purely as a functional projection of child lines:
```
deriveRequestStatus(lines) =
  if lines is empty OR all lines are DRAFT:
      --> DRAFT
  else if any line is in {PENDING_DEPT_APPROVAL, RETURNED_BY_DEPT, DEPT_APPROVED, PENDING_HR_APPROVAL, RETURNED_BY_HR}:
      --> IN_PROGRESS
  else if every line is terminal ({HR_APPROVED, REJECTED_BY_DEPT, REJECTED_BY_HR, WITHDRAWN}) AND at least one line is HR_APPROVED:
      --> COMPLETED
  else if every line is terminal AND zero lines are HR_APPROVED:
      --> CLOSED
```

---

## 3. Masters Integration & Adapter Layer

### 3.1 Live Master Bridges
The adapter layer reads existing application master sources without creating duplicate stores:
1. **Organization Master (`org-master.adapter.ts`)**:
   - Queries `useOrgUnits()` / `src/lib/demo-data/queries.ts` (`listOrgUnits()`).
   - Filters units that have `allowsRequisition !== false`.
   - Resolves department manager from `managerId` or `head` record.
2. **Fiscal Year & Periods**:
   - Queries `useBudgetPeriod()` / `lib/fixtures/budget.fixtures.ts` to retrieve the active open period (e.g. `FY 2026`).
3. **Budget Lines & Balances**:
   - Queries `useBudgetLines()` / `listBudgetLines(departmentId)`.
   - Exposes balance in AED (`availableFils / 100`) and validates funding availability.
4. **Job Grades & Salary Bands**:
   - Reads from `grade-configuration.ts` (`readMasters().grades`) and `RATE_CARDS` in `src/lib/demo-data/seed.ts`.
5. **Vendor Rate Cards**:
   - Reads `getVendorRateCards()` from `src/lib/demo-data/queries.ts` to compute rate ranges across registered suppliers.

### 3.2 Temporary Lookups Consolidation (`temporary-lookups.ts`)
Where master tables do not exist in the platform, lookups are strictly consolidated into one single file:
- `TEMPORARY_JOB_TITLES`: Standardized roles (e.g. "Oracle HCM Functional Consultant", "Principal Cyber Defense Engineer").
- `TEMPORARY_CATEGORIES`: "Technology", "Corporate Strategy", "Human Resources", "Finance & Accounting", "Procurement & Supply Chain", "Operations".
- `TEMPORARY_ROLE_TYPES`: "Time & Materials", "Staff Augmentation", "Full-Time Contract", "Deliverable-based Statement of Work".
- `TEMPORARY_EXPERIENCE_LEVELS`: "Junior (1-3 yrs)", "Mid-level (3-6 yrs)", "Senior (6-10 yrs)", "Lead / Principal (10+ yrs)".
- `TEMPORARY_LOCATIONS`: "DIEZ Headquarters (DAFZ)", "Dubai Silicon Oasis Campus", "Offsite / Client Facility", "Remote (UAE)".
- `TEMPORARY_PROJECTS`: "HR Transformation Program", "Cloud Modernization Initiative", "Cyber Defense SOC Expansion".
- `TEMPORARY_SKILL_SUGGESTIONS`: Categorized functional & technical competencies.
- `TEMPORARY_DOCUMENT_TYPES`: Standard documentation requirements.

---

## 4. Financial Calculations, Rate Ranges & Routing Rules

### 4.1 Cost Calculations
All cost calculations are deterministic:
$$\text{Cost Per Person} = \text{estimatedMonthlyRate} \times \text{durationMonths}$$
$$\text{Line Total} = \text{Cost Per Person} \times \text{numberOfPeople}$$
$$\text{Request Grand Total} = \sum_{\text{line} \in \text{lines}} \text{Line Total}(\text{line})$$

### 4.2 Budget Shortfall Checker
$$\text{shortfall} = \max(0, \text{requestedAmount} - \text{availableAmount})$$
$$\text{status} = \begin{cases} \text{"WITHIN"}, & \text{if requestedAmount} \le \text{availableAmount} \\ \text{"EXCEEDS"}, & \text{if requestedAmount} > \text{availableAmount} \end{cases}$$

### 4.3 Vendor Rate Range Aggregator
`calculateRateRange(jobGradeId, engagementModelId)` scans all published vendor rate cards:
- Matches grade code (e.g. `G8`, `G9`).
- Adds supplier service charges ($12\%\text{--}18\%$) to base grade salary bands.
- Returns `{ minMonthlyRate, maxMonthlyRate, hasData: boolean }`.

### 4.4 Configurable Approval Route Engine
The routing sequence is defined in [`route-config.ts`](file:///Users/aait/Documents/Development/DIEZ-OMS/oms-prod-dev/components/oms/requests/foundation/route-config.ts) as a declarative pipeline:
```ts
export const DEFAULT_APPROVAL_ROUTE_PIPELINE: RouteGateDefinition[] = [
  {
    gate: "LINE_MANAGER",
    label: "Line Manager Review",
    mode: "REQUIRED",
    resolveApprover: (ctx) => ctx.requestorManager,
  },
  {
    gate: "DEPARTMENT_HEAD",
    label: "Department Head Authorization",
    mode: "REQUIRED",
    resolveApprover: (ctx) => ctx.lineDepartmentHead,
  },
  {
    gate: "HR",
    label: "Human Resources Endorsement",
    mode: "REQUIRED",
    resolveApprover: (ctx) => ctx.hrReviewer,
  },
  {
    gate: "FINANCE_INFO",
    label: "Finance Control Notification",
    mode: "FOR_INFORMATION",
    resolveApprover: (ctx) => ctx.financeController,
  },
];
```
This guarantees that approval gates can be re-ordered, added, or made optional in a single configuration file without altering line state machine logic.
