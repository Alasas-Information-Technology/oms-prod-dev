# DIEZ OMS — Requisition API Contract (v4)

> **Document:** `docs/REQUISITION-API-CONTRACT.md`  
> **Source Spec:** `docs/REQUISITION-REBUILD-UI.md` Part 5 & §5.9  
> **Status:** Authoritative API Contract & Server Requirements  
> **Currency & Monetary Unit:** UAE Dirham (AED), stored and transported strictly as **integers in minor units (fils)**. 1 AED = 100 fils. No floating-point numbers.

---

## ⚠️ Core Architectural Invariants

> ### 🚨 Requirement 1: Fixed Sign Convention
> * **Increases to cost are POSITIVE.**
> * **Decreases to remaining budget are NEGATIVE.**
> * **"Over by" (overrun) is ALWAYS a POSITIVE shortfall figure.**
> * This convention is applied identically across preview, detail, and submission endpoints. It is never inferred or inverted on the client.

> ### 🚨 Requirement 3: Over-Budget Flags and Never Blocks
> * When a requisition line's cost exceeds the available budget, the system **FLAGS** the line (`over: true`, with an exact positive `overBy` shortfall).
> * The system **NEVER BLOCKS** submission or approval due to budget overrun. Line creation, draft updates, and submissions succeed with the overrun flag intact for approver visibility.

---

## 1. Endpoints Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/requests?scope=all\|mine&tab=…&q=…&page=…` | List requisitions with summary counters and line badges |
| `GET` | `/api/v1/requests/{requestId}` | Full requisition detail (role, totals, lines, approval routes) |
| `POST` | `/api/v1/requests` | Create new requisition draft (initial role details) |
| `PUT` | `/api/v1/requests/{requestId}/draft` | Update requisition draft header or lines |
| `POST` | `/api/v1/requests/{requestId}/lines/{lineId}/preview` | Real-time preview: budget calculation, suggestions, route |
| `POST` | `/api/v1/requests/{requestId}/submit` | Submit completed requisition lines for approval |
| `POST` | `/api/v1/requests/{requestId}/withdraw` | Withdraw entire requisition or specific lines |
| `POST` | `/api/v1/lines/{lineId}/decision` | Approver action (`APPROVE`, `SEND_BACK`, `DECLINE`) for LM / Section Head / HOD |
| `GET` | `/api/v1/lines/{lineId}/positions` | List individual position cards for an approved line |
| `PUT` | `/api/v1/positions/{positionId}` | Update individual position details, manager, and funding |
| `POST` | `/api/v1/lines/{lineId}/send-to-hr` | Dispatch department-approved line with completed positions to HR |
| `POST` | `/api/v1/hr-review/{lineId}/decision` | HR decision (`APPROVE` and hand-over to Procurement, `SEND_BACK`, `DECLINE`) |

---

## 2. Request Detail Schema (`GET /api/v1/requests/{requestId}`)

All monetary fields are integers in fils (`100 fils = 1.00 AED`). All dates are ISO-8601 strings.

```jsonc
{
  "requestId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "requestNo": "OMS-2026-0148",
  "role": {
    "designationId": "des-sec-01",
    "designationName": "Senior Cybersecurity Analyst",
    "jobProfileCode": "SCA-01",
    "workLocation": {
      "code": "DIEZ_HQ",
      "label": "DIEZ premises"
    },
    "justification": "Additional specialized capacity is required to deliver the approved operating plan and maintain service coverage.",
    "orgUnit": {
      "id": "org-dig-sec",
      "name": "Digital Security"
    },
    "fiscalYear": "FY2026"
  },
  "status": {
    "code": "IN_PROGRESS",
    "label": "In progress"
  },
  "canAct": true,
  "readOnlyReason": null,

  "totals": {
    "positions": 2,
    "positionsFilled": 0,
    "estimatedBudget": 62000000, // AED 620,000.00 in fils
    "overBudgetLines": 1
  },

  "lines": [
    {
      "lineId": "line-0148-01",
      "lineNo": 1,
      "deployment": {
        "id": "dep-hybrid",
        "name": "Hybrid",
        "workSettings": "3 days on-site / 2 days remote"
      },
      "grade": {
        "id": "grd-g6",
        "code": "G6",
        "minSalary": 2500000, // AED 25,000.00 in fils
        "maxSalary": 3200000  // AED 32,000.00 in fils
      },
      "tier": {
        "id": "tier-a",
        "code": "A"
      },
      "benefits": [
        { "id": "ben-housing", "name": "Housing" },
        { "id": "ben-transport", "name": "Transport" },
        { "id": "ben-medical", "name": "Medical" }
      ],
      "numberOfPositions": 1,
      "engagement": {
        "start": "2026-09-01",
        "end": "2027-09-01",
        "months": 12
      },
      "fundingRoute": {
        "code": "BUDGETED",
        "label": "Budgeted"
      },
      "candidateRoute": {
        "code": "OPEN_SOURCING",
        "label": "Open sourcing"
      },
      "budget": {
        "lineId": "bgt-line-cs-01",
        "lineName": "Cybersecurity Services FY2026",
        "estimate": 31000000,   // AED 310,000.00 in fils
        "committed": 14000000,  // AED 140,000.00 in fils
        "available": 45000000,  // AED 450,000.00 in fils
        "over": false,
        "overBy": 0
      },
      "status": {
        "code": "PENDING_HR",
        "label": "With HR"
      },
      "waitingOn": {
        "name": "Aisha Al Nuaimi",
        "role": "HR"
      },
      "deadline": {
        "closesAt": "2026-09-05T00:00:00Z",
        "daysRemaining": 3,
        "severity": "AMBER" // NEUTRAL (>7d) | AMBER (3-7d) | RED (<3d)
      },
      "allowedActions": ["VIEW"]
    }
  ],

  "route": [
    {
      "stage": "LINE_MANAGER",
      "state": "DONE",
      "user": { "name": "Fatima Al Hashimi" },
      "decidedAt": "2026-08-28T09:15:00Z",
      "rejectionConsequence": "Closes this line and releases reserved funds."
    },
    {
      "stage": "SECTION_HEAD",
      "state": "NOT_REQUIRED",
      "user": null,
      "decidedAt": null,
      "rejectionConsequence": null
    },
    {
      "stage": "HOD",
      "state": "DONE",
      "user": { "name": "Khalid Al Suwaidi" },
      "decidedAt": "2026-08-30T14:30:00Z",
      "rejectionConsequence": "Closes this line and releases reserved funds."
    },
    {
      "stage": "HR",
      "state": "CURRENT",
      "user": { "name": "Aisha Al Nuaimi" },
      "decidedAt": null,
      "rejectionConsequence": "Returns this line to you for changes."
    },
    {
      "stage": "PROCUREMENT",
      "state": "UPCOMING",
      "informational": true,
      "user": null,
      "decidedAt": null,
      "rejectionConsequence": null
    }
  ]
}
```

---

## 3. Line Status Mapping

| Line Status Code | Label Rendered | Semantic Meaning & State Transition |
| :--- | :--- | :--- |
| `DRAFT` | Draft | Initial creation, being edited by requestor |
| `PENDING_LM` | With Line Manager | Submitted; waiting on first-line manager approval |
| `PENDING_SECTION_HEAD` | With Section Head | Line manager approved; waiting on section head (where applicable) |
| `PENDING_HOD` | With Department Head | Section approved (or skipped); waiting on Head of Department |
| `DEPT_APPROVED` | Approved by department | HOD approved; positions generated; awaiting position completion |
| `POSITIONS_PENDING` | Positions needed | Intermediate flag: positions created but details/attachments missing |
| `PENDING_HR` | With HR | Positions completed and dispatched; awaiting HR review |
| `PENDING_FINANCE` | With Finance | HR endorsed unbudgeted line; awaiting Finance funding line creation |
| `HR_APPROVED` | Handed over | HR approved; handed over to Procurement (Phase 1 complete) |
| `SENT_BACK` | Sent back | Returned by an approver or HR to the requestor for revision |
| `DECLINED` | Declined | Rejected by approver; line permanently closed and funds released |
| `WITHDRAWN` | Withdrawn | Cancelled by requestor prior to completion; funds released |

### Derived Request-Level Status Rule
The overall `ResourceRequest` status is strictly derived from its constituent lines:
* **`DRAFT`**: All lines are `DRAFT`.
* **`IN_PROGRESS`**: At least one line is submitted and pending decisions (`PENDING_LM`, `PENDING_HOD`, `DEPT_APPROVED`, `PENDING_HR`, etc.).
* **`COMPLETED`**: All non-withdrawn lines have reached `HR_APPROVED`.
* **`CLOSED`**: All lines have ended in `DECLINED` or `WITHDRAWN`.

---

## 4. Real-Time Line Preview (`POST /api/v1/requests/{requestId}/lines/{lineId}/preview`)

Used by the Line Drawer to preview financial commitments, valid grades, and approval routes in real-time as inputs change (debounced 500ms on the client).

### Request Payload
```jsonc
{
  "deploymentId": "dep-hybrid",
  "designationId": "des-sec-01",
  "gradeId": "grd-g6",
  "tierId": "tier-a",
  "positions": 2,
  "start": "2026-09-01",
  "end": "2027-09-01",
  "fundingRoute": "BUDGETED", // BUDGETED | UNALLOCATED | UNBUDGETED
  "budgetLineId": "bgt-line-cs-01", // Ignored / omitted if fundingRoute === "UNBUDGETED"
  "estimate": 31000000 // In fils
}
```

### Response Schema
```jsonc
{
  "suggestions": {
    "gradeId": "grd-g6",
    "estimate": 30600000, // Suggested formula placeholder: ((min + max) / 2) * positions * months
    "budgetLineId": "bgt-line-cs-01" // Department open line with highest available balance
  },
  "validGrades": ["grd-g5", "grd-g6", "grd-g7"],
  "budget": {
    "committed": 14000000,
    "thisLine": 31000000,
    "available": 45000000,
    "over": false,
    "overBy": 0
  },
  "route": [
    // Previews the exact chain including HR -> Finance if UNBUDGETED
  ],
  "complete": true,
  "missing": []
}
```

---

## 5. Decision & Lifecycle Payloads

### Submit Requisition Lines
```http
POST /api/v1/requests/{requestId}/submit
Content-Type: application/json

{
  "lineIds": ["line-0148-01", "line-0148-02"],
  "idempotencyKey": "9f8b2c1a-5b4d-4e3f-8a1c-7b6a5d4e3f2a"
}
```

### Withdraw Line or Request
```http
POST /api/v1/requests/{requestId}/withdraw
Content-Type: application/json

{
  "lineIds": ["line-0148-01"],
  "reason": "Business requirements revised; project scope deferred to Q4.",
  "idempotencyKey": "1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d"
}
```

### Approver Decision (Line Manager / Section Head / HOD)
```http
POST /api/v1/lines/{lineId}/decision
Content-Type: application/json

{
  "action": "APPROVE", // "APPROVE" | "SEND_BACK" | "DECLINE"
  "comment": "Approved within operating envelope.", // Required (min 20 chars) for SEND_BACK and DECLINE
  "idempotencyKey": "2b3c4d5e-6f7a-8b9c-0d1e-2f3a4b5c6d7e"
}
```

### Update Position Details (Post-HOD Approval)
```http
PUT /api/v1/positions/{positionId}
Content-Type: application/json

{
  "reportingManagerId": "usr-fatima",
  "expectedStart": "2026-09-01",
  "workLocation": { "code": "DIEZ_HQ", "label": "DIEZ premises" },
  "fundingBudgetLineId": "bgt-line-cs-01",
  "fundingAmount": 31000000, // fils
  "attachmentIds": ["att-cv-01", "att-cert-01"]
}
```

### Send Completed Positions to HR
```http
POST /api/v1/lines/{lineId}/send-to-hr
Content-Type: application/json

{
  "idempotencyKey": "3c4d5e6f-7a8b-9c0d-1e2f-3a4b5c6d7e8f"
}
```

### HR Review Decision
```http
POST /api/v1/hr-review/{lineId}/decision
Content-Type: application/json

{
  "action": "APPROVE", // "APPROVE" | "SEND_BACK" | "DECLINE"
  "comment": "Candidate specifications verified. Handing over to Procurement.",
  "idempotencyKey": "4d5e6f7a-8b9c-0d1e-2f3a-4b5c6d7e8f9a"
}
```

---

## 6. Ten Mandatory Server Requirements & Rationale

1. **Sign Convention Fixed and Tested**:
   * *Rule*: Cost changes are positive; remaining-budget changes are negative; "over by" is always a positive shortfall.
   * *Rationale*: Prevents UI inversion bugs where shortfall appears negative or double-subtracted. Must be identical in preview and detail responses.
2. **All Figures Pre-Computed Server-Side**:
   * *Rule*: The client performs zero floating-point arithmetic on currency. All totals, overruns, and commitments are returned as integers in minor units.
   * *Rationale*: Guarantees mathematical integrity across different browsers and client runtimes in high-stakes financial approvals.
3. **Over Budget Flags and Never Blocks**:
   * *Rule*: Submission and approval endpoints never return HTTP 400/422 solely due to budget overrun. Instead, `over: true` is set on the line.
   * *Rationale*: Business rules explicitly permit out-of-budget requisitions to be reviewed, justified, and approved under executive discretion.
4. **Re-Validate Availability at Submit and Each Decision**:
   * *Rule*: Live ledger balances are re-verified on `POST /submit` and `POST /decision`.
   * *Rationale*: Preview calculations are non-blocking snapshots; concurrent commitments from other users must be checked at the exact moment of state transition.
5. **Budget Lines Pre-Filtered to Caller's Scope**:
   * *Rule*: Budget line lookups only return active lines assigned to the requestor's department for the current fiscal year.
   * *Rationale*: Prevents accidental unauthorized encumbrance of external department funds.
6. **Mandatory Idempotency Keys**:
   * *Rule*: `submit`, `withdraw`, `decision`, and `send-to-hr` must require a UUID `idempotencyKey`.
   * *Rationale*: Prevents accidental double-submissions, duplicate position creation, or conflicting double-approvals caused by network retries or double-clicks.
7. **Unbudgeted Route Rejects `budgetLineId`**:
   * *Rule*: If `fundingRoute === "UNBUDGETED"`, any provided `budgetLineId` is rejected with an error.
   * *Rationale*: Unbudgeted requisitions have no initial line assignment; Finance creates or assigns the line later after HR approval.
8. **Server-Generated Positions on HOD Approval**:
   * *Rule*: When HOD approval executes, the server immediately initializes $N$ rows in `tbl_Requisition_Positions` (where $N = \text{numberOfPositions}$).
   * *Rationale*: Positions are strictly spawned by the governance gate, preventing requestors from manually adding rogue positions prematurely.
9. **Approval is Evaluated Per Line**:
   * *Rule*: Approver decisions update individual `RequestLine` rows. Request-level status is computed as a pure derived function.
   * *Rationale*: Multi-line requisitions must allow Line 1 to progress to HR while Line 2 is returned for revisions without deadlock.
10. **Section Head Returned as `NOT_REQUIRED`**:
    * *Rule*: For departments with no section hierarchy, the Section Head step is included in the route array with `state: "NOT_REQUIRED"`, never omitted.
    * *Rationale*: Ensures UI steppers and progress rails render consistent, predictable routes without shifting layout shapes.

---

## 7. Database Schema Changes Required (Section 5.9)

To support this contract in `oms-backend` and SQL Server:

1. **New Table `requisition.tbl_Requisition_Lines`**:
   * `line_id` (`uniqueidentifier`, PK)
   * `requisition_id` (`uniqueidentifier`, FK to `tbl_Requisitions`)
   * `line_no` (`smallint`)
   * `deployment_model_id` (`uniqueidentifier`, FK to `masters.tbl_Deployment_Model`)
   * `salary_grade_id` (`uniqueidentifier`, FK to `grade.tbl_Grade_Benifit`)
   * `number_of_positions` (`smallint`)
   * `salary_min` (`decimal(18,2)`)
   * `salary_max` (`decimal(18,2)`)
   * `engagement_start` (`date`)
   * `engagement_end` (`date`)
   * `estimated_budget` (`decimal(18,2)`)
   * `funding_route` (`varchar(20)`) — `BUDGETED` \| `UNALLOCATED` \| `UNBUDGETED`
   * `candidate_route` (`varchar(20)`) — `OPEN_SOURCING` \| `NAMED_CANDIDATE`
   * `budget_line_id` (`uniqueidentifier`, NULL, FK to `budget.tbl_Budget_Lines`)
   * `line_justification` (`nvarchar(1000)`)
   * `status` (`varchar(30)`) — Status codes per Section 3
   * `over_budget` (`bit`)
2. **Add `line_id` Foreign Keys**:
   * Add `line_id` column to:
     * `requisition.tbl_Requisition_Approvals`
     * `requisition.tbl_Requisition_Budget_Allocations`
     * `requisition.tbl_Requisition_Positions`
     * `requisition.tbl_Requisition_Documents` (optional)
     * `requisition.tbl_Requisition_Amendments`
3. **Decouple `tbl_Requisitions`**:
   * Remove single-line columns (`salary_min`, `salary_max`, `deployment_model_id`, `number_of_positions`, `estimated_budget`, `funding_route`) from `tbl_Requisitions`.
   * `tbl_Requisitions` retains: `requisition_id`, `requisition_no`, `fiscal_year_id`, `org_unit_id`, `requestor_user_id`, `job_title`, `job_profile_code`, `work_location`, `status`, `submitted_at`.
4. **Extend `tbl_Requisition_Positions`**:
   * Add `reporting_manager_id` (`uniqueidentifier`, FK to `auth.tbl_Users`)
   * Add `expected_start` (`date`)
   * Add `work_location` (`varchar(50)`)
   * Add `funding_budget_line_id` (`uniqueidentifier`, FK to `budget.tbl_Budget_Lines`)
   * Add `funding_amount` (`decimal(18,2)`)
5. **Approval Chain Configuration**:
   * Add `step_order` (`tinyint`) and `approval_type` (`LINE_MANAGER`, `SECTION_HEAD`, `HOD`, `HR`, `FINANCE`) to `tbl_Requisition_Approvals`, supporting `NOT_REQUIRED` outcomes and dynamic `HR → FINANCE` branches for Unbudgeted lines.
6. **Authoritative Masters Alignment**:
   * All foreign keys strictly target the unified Salary & Grade registry:
     `masters.tbl_Grades`, `masters.tbl_Designation`, `masters.tbl_Deployment_Model`, `masters.tbl_Dependency_Tier`, `masters.tbl_Benefit`, and `grade.tbl_Grade_Benifit`.
