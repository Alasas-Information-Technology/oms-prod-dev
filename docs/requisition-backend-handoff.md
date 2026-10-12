# Requisition Backend Handoff

This document details the backend requirements, data types, mock formulas, and schema transitions derived from the UI rebuild of the requisition module.

## 1. Types and API Payload Shapes (Part 5)

```typescript
// Roles and Request level
export interface RoleDetails {
  jobTitle: string;
  category: string;
  roleType: string;
  experienceLevel: string;
  keySkills: string[];
  niceToHaveSkills: string[];
}

export interface RequisitionRole {
  designationId?: string;
  designationName: string;
  jobProfileCode?: string;
  workLocation: { code: string; label: string };
  justification?: string;
  orgUnit?: { id: string; name: string };
  fiscalYear?: string;
}

// Line level
export interface RequisitionLine {
  lineId: string;
  lineNo: number;
  deployment?: { id: string; name: string; workSettings: string };
  grade?: { id: string; code: string; minSalary: number; maxSalary: number };
  tier?: { id: string; code: string };
  benefits?: Array<{ id: string; name: string }>;
  numberOfPositions: number;
  engagement: { start: string; end: string; months: number };
  fundingRoute?: { code: string; label: string };
  candidateRoute?: { code: string; label: string };
  budget?: BudgetInfo;
  lineJustification?: string;
  
  status: string; // e.g., "PENDING_HOD", "HR_APPROVED"
  waitingOn?: { name: string; role: string } | null;
  deadline: { closesAt: string; daysRemaining: number; severity: "NEUTRAL" | "AMBER" | "RED" } | null;
  
  allowedActions: string[];
  assignment?: any;
  commercials?: any;
  justification?: string;
  positions?: RequisitionPosition[];
  route?: ReapprovalRouteStep[];
  history?: StatusEvent[];
}

// Position level
export interface RequisitionPosition {
  positionId?: string;
  lineId?: string;
  positionNo: number; // 1..N
  reportingManagerId?: string;
  reportingManagerName?: string;
  expectedStart?: string; // YYYY-MM-DD
  workLocation?: { code: string; label: string };
  fundingBudgetLineId?: string;
  fundingAmount?: number; // in fils
  attachmentIds?: string[];
  attachments: Attachment[];
  details: PositionDetails;
  roleFunding: PositionRoleFunding;
  isComplete: boolean;
  sourcingStatus: "OPEN" | "OFFERED" | "PLACED" | "CLOSED";
}

// Approvals & Workflow
export interface ReapprovalRouteStep {
  gate: string;
  label: string;
  state: "WAITING" | "CURRENT" | "COMPLETED" | "SKIPPED" | "UPCOMING";
  outcome?: "APPROVED" | "SENT_BACK" | "DECLINED" | "NOT_REQUIRED";
  assignedTo?: string | null;
  decidedBy?: string | null;
  decidedAt?: string | null;
  comment?: string | null;
}
```

## 2. TODO Mock Values Identified

The following mock values were left as `// TODO confirm with backend` in the codebase:
- `candidateRoute: { code: "OPEN_SOURCING", label: "Open sourcing" }` — Need exact codes from the master data.
- `workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" }` — Master data mapping for `workLocation`.
- `budgetLineId: ""` (Empty string) — Standard representation for unbudgeted lines on the API layer.

## 3. Mock-Service Rules & Formulas

- **Cost Calculations**: The UI makes **zero** arithmetic calculations on amounts. All monetary attributes (`estimate`, `committed`, `available`, `overBy`) are provided fully calculated by the backend in minor units (fils).
- **Over Budget**: A line is evaluated as `overBudget` strictly when `available` - `estimate` < 0.
- **Sign Rules**:
  - Cost changes are strictly positive.
  - Remaining-budget changes are strictly negative.
  - `overBy` (shortfall) is presented as a **positive** integer in the API response.
- **Positions Generation**: `createPositionsOnHodApproval(lineId, count)`: Spawned lazily exactly when a line reaches `DEPT_APPROVED` state by the HOD.
- **HR -> Finance Routing**: Standard flow directs `HR -> HR_APPROVED (Procurement)`. For lines mapped with `UNBUDGETED`, approval routes explicitly fork to `PENDING_FINANCE` instead of Procurement.

## 4. Status Mapping

| Backend Line Status | Display Label |
| :--- | :--- |
| `DRAFT` | Draft |
| `PENDING_LM` | With Line Manager |
| `PENDING_SECTION_HEAD` | With Section Head |
| `PENDING_HOD` | With Department Head |
| `DEPT_APPROVED` | Approved by department |
| `POSITIONS_PENDING` | Positions needed |
| `PENDING_HR` | With HR |
| `PENDING_FINANCE` | With Finance |
| `HR_APPROVED` | Handed over |
| `SENT_BACK` | Sent back |
| `DECLINED` | Declined |
| `WITHDRAWN` | Withdrawn |

Request status is dynamically computed server-side directly from line statuses (`DRAFT`, `IN_PROGRESS`, `COMPLETED`, `CLOSED`).

## 5. Schema Changes

Adapted from specification 5.9 for backend migration:
1. **`tbl_Requisition_Lines`**: Creation of distinct line table containing `line_id`, `requisition_id`, `line_no`, `deployment_model_id`, `salary_grade_id`, `number_of_positions`, `engagement_start`, `engagement_end`, `estimated_budget`, `funding_route`, `candidate_route`, `budget_line_id`, `status`, `over_budget`.
2. **Per-line Isolation**: Foreign keys pointing to `line_id` applied on `tbl_Requisition_Approvals`, `_Budget_Allocations`, `_Positions`, and `_Amendments`.
3. **`tbl_Requisition_Positions` Expansion**: Adds `reporting_manager_id`, `expected_start`, `work_location`, `funding_budget_line_id`, and `funding_amount`.
4. **Approval Enhancements**: Adds `NOT_REQUIRED` mapping outcome for the `Section Head` gate, and enables `PENDING_FINANCE` dynamic branching for `UNBUDGETED` entries.
