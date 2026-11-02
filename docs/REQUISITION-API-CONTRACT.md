# Requisition API Contract

> **Source Spec:** `docs/REQUISITION-REBUILD-UI.md` Part 5 & §5.9
> **Currency & Monetary Unit:** UAE Dirham (AED), stored and transported strictly as **integers in minor units (fils)**.

## 🚨 Core Architectural Invariants

### Requirement 1: Fixed Sign Convention
* **Increases to cost are POSITIVE.**
* **Decreases to remaining budget are NEGATIVE.**
* **"Over by" (overrun) is ALWAYS a POSITIVE shortfall figure.**
* Applied identically everywhere (preview and detail), never inferred on the client.

### Requirement 3: Over budget FLAGS and never blocks
* When a requisition line's cost exceeds the available budget, it FLAGS the line (`over: true` and positive `overBy`).
* It NEVER BLOCKS submission or approval.

## Endpoints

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

## 5.1a List response

```jsonc
{
  "items": [ /* collapsed-row shape: requestNo, role, linesCount, positions,
                status, routeDots, amount, overBudget, waitingOn, daysLeft,
                allowedActions, lines: [{ lineNo, deployment, grade, positions,
                amount, status }] */ ],
  "page": 1, "pageSize": 10, "total": 12,
  "tabs": { "all": 12, "drafts": 2, "needsMyAction": 2, "inProgress": 6, "closed": 2 },
  "summary": {                       // reflects the current filters and tab
    "requests": 12, "ofTotal": 12,
    "positions": { "requested": 19, "filled": 4 },
    "estimatedBudget": 486000000,   // minor units, exact
    "overBudget": { "lines": 3, "overByTotal": 5200000 },
    "attention": { "forMe": 2, "closingSoon": 1 },
    "byStatus": [{ "group": "DRAFT", "label": "Draft", "count": 2 },
                 { "group": "WITH_APPROVERS", "label": "With approvers", "count": 5 },
                 { "group": "WITH_HR", "label": "With HR", "count": 2 },
                 { "group": "SENT_BACK", "label": "Sent back", "count": 1 },
                 { "group": "HANDED_OVER", "label": "Handed over", "count": 2 }]
  }
}
```

The summary is computed on the same filtered set as `items` and `tabs`, so the tiles never disagree with the rows. Status groups map from line statuses.

## 5.1 Request detail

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

## 5.2 Line status mapping (mock, to be replaced with tbl_Workflow_States codes)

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

## 5.3 Preview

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

## 5.4 Submit, decide, positions

```
POST …/submit      { lineIds?, idempotencyKey }
POST …/withdraw    { lineIds?, reason?, idempotencyKey }
POST /lines/{id}/decision   { action: "APPROVE"|"SEND_BACK"|"DECLINE", comment?, idempotencyKey }
PUT  /positions/{id}        { reportingManagerId, expectedStart, workLocation,
                              fundingBudgetLineId, fundingAmount, attachmentIds }
POST /lines/{id}/send-to-hr { idempotencyKey }
POST /hr-review/{id}/decision { action: "APPROVE"|"SEND_BACK"|"DECLINE", comment?, idempotencyKey }
```

## Server requirements

1. **Sign convention fixed and tested**: cost changes positive, remaining-budget changes negative, "over by" a positive shortfall. Identical in preview and detail responses, never inferred client-side.
2. **All figures pre-computed server-side.** No client arithmetic on money.
3. **Over budget flags, never rejects.** Submit succeeds and sets `over: true` on the line.
4. **Re-validate availability at submit and at each decision.** Preview figures are a preview.
5. **Budget lines are pre-filtered to the caller's scope** (department's open lines for the fiscal year). Never return a line the department cannot draw from.
6. **Idempotency key mandatory** on submit, withdraw and every decision.
7. **Unbudgeted accepts no `budgetLineId`.** Reject if present.
8. **Positions are created by the server** on HOD approval, one per person. `send-to-hr` is rejected while any position is incomplete (`REQUISITION_POSITIONS_INCOMPLETE`).
9. **Approval is per line.** Request status is derived server-side.
10. **Section Head is returned as `NOT_REQUIRED`** where the department has no section level, not omitted.
11. **Mixed funding routes are valid.** Each line carries its own route and its own chain; Finance is on the chain only for `UNBUDGETED` lines.
12. **Clock and material-field rules come from settings** (`/requests/config`), never from constants in the client or the service.
13. **Resend rule enforced server-side.** A resend to HR is accepted only if `isMaterialChange` is false; otherwise the line restarts at the Line Manager.
14. **Locked after hand-over.** Any edit to a `HR_APPROVED` line or its positions is rejected (`REQUISITION_LINE_LOCKED`).
15. **Work location and document type are validated against their masters** and inactive entries are rejected.
16. **The list summary is computed server-side** over exactly the filtered set the page shows, in minor units, with the same sign rules. The client never sums rows.

## 5.9 Schema changes this contract needs

1. New `requisition.tbl_Requisition_Lines`: `line_id`, `requisition_id`, `line_no`, `deployment_model_id`, `salary_grade_id` (the `tbl_Grade_Benifit` combination), `number_of_positions`, `salary_min`, `salary_max`, `engagement_start`, `engagement_end`, `estimated_budget`, `funding_route`, `candidate_route`, `budget_line_id`, `line_justification`, `status`, `over_budget`.
2. `line_id` on `tbl_Requisition_Approvals`, `_Budget_Allocations`, `_Positions`, `_Documents` (optional) and `_Amendments`.
3. Per-line columns move out of `tbl_Requisitions`.
4. `tbl_Requisition_Positions` gains: reporting manager, expected start, work location, funding line and amount.
5. `approval_type` values and `step_order` for the chain, with a "not required" outcome for Section Head and an HR → Finance branch for Unbudgeted.
6. **Decided: `tbl_Requisitions` and the lines reference the S&G registry** (`tbl_Grades`, `tbl_Designation`, `tbl_Deployment_Model`, `tbl_Dependency_Tier`, `tbl_Benefit`, `grade.tbl_Grade_Benifit`), not `vendor.tbl_Job_Grades` / `tbl_Grade_Benefits` / `tbl_Deployment_Models`. The vendor-schema equivalents stay for rate cards and are not used by requisition.
7. A settings store for the values in §3.11, because `auth.tbl_Security_Settings` is for security parameters. Either a new `requisition.tbl_Requisition_Settings` (code, value, type) or a general application settings table.
8. Work-location and document-type masters. **Neither appears in the table structure supplied** (`d5a41012-readme.md`); `work_location` and `document_type` are plain `varchar` columns today. They need a master table each (or the existing ones need pointing out, Part 7 Q5), and the columns need to become foreign keys.
9. A column or record to remember the last HR sent-back state so `isMaterialChange` can compare against the version HR saw.
