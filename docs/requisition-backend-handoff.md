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

## 6. NR1 Adapter Gaps & Required Backend Endpoints (TODO)

The following backend endpoints were identified as missing during NR0/NR1 discovery and are currently bridged by client-side adapters:

1. **Budget Lines & Balances Query (TODO: BE-REQ-001)**:
   - **Endpoint**: `GET /api/v1/organization/units/:orgUnitId/budget-lines?fiscalYear=:year`
   - **Purpose**: Returns open departmental budget lines with live financial balances (`budget`, `reserved`, `locked`, `consumed`, `available`) in minor units (fils).
   - **Temporary Adapter**: `getBudgetLines()` in `lib/requisition/adapters.ts` queries `ALL_MOCK_BUDGET_LINES`.

2. **Draft Persistence API (TODO: BE-REQ-002)**:
   - **Endpoints**:
     - `POST /api/v1/requisition/drafts` (Create or update draft with version check)
     - `GET /api/v1/requisition/drafts` (List active user drafts, filtered by 60-day expiry)
     - `GET /api/v1/requisition/drafts/:id` (Fetch draft by ID or draft number)
     - `DELETE /api/v1/requisition/drafts/:id` (Discard draft)
   - **Temporary Adapter**: `LocalDraftRepository` in `lib/requisition/repository.ts` stores user drafts in browser localStorage.

3. **Candidate Routes Master (TODO: BE-REQ-003)**:
   - Currently standardized as 2 routes: `UNKNOWN` ("Unknown candidates") and `KNOWN` ("Known candidate") in `lib/requisition/settings.ts`.

4. **Single-Position Line Model Transition (TODO: BE-REQ-004)**:
   - Requisition lines now represent exactly **one position per line**.
   - The engagement period (`engagementStart`, `engagementEnd`) has migrated from individual lines to the root `Request` object.
   - `numberOfPositions` is deprecated; multiple positions of the same role are modeled as duplicated line items.

## 7. Client Adapters & Backend Status Matrix

| Adapter Function | Source File | Backend Endpoint | Status | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `getDeploymentModels()` | `lib/requisition/adapters.ts` | `GET /api/v1/deployment-models` | **Real** | Fetches active deployment models. |
| `getCategories(depId)` | `lib/requisition/adapters.ts` | `GET /api/v1/salary-grades/configurations` | **Real** | Filtered client-side identically to Salary & Grade page. |
| `getDesignations(depId, catId)` | `lib/requisition/adapters.ts` | `GET /api/v1/salary-grades/configurations` | **Real** | Filtered client-side identically to Salary & Grade page. |
| `getGrades(depId, catId, desId)` | `lib/requisition/adapters.ts` | `GET /api/v1/salary-grades/configurations` | **Real** | Derives band (min/max/midpoint), tier, benefits, and office setup. |
| `getBudgetLines(orgUnitId, fy)` | `lib/requisition/adapters.ts` | `GET /api/v1/organization/units/:orgUnitId/budget-lines` | **Mock** (`ALL_MOCK_BUDGET_LINES`) | Returns open lines with available balances in fils. |
| `localDraftRepository` | `lib/requisition/repository.ts` | `/api/v1/requisition/drafts` | **Mock** (localStorage) | Full CRUD + 60-day cleanup + optimistic concurrency version check. |
| `submitRequisition(request, key)` | `lib/requisition/adapters.ts` | `POST /api/v1/requisition/requests` | **Stubbed Adapter** | Deduplicates by idempotency key, saves to demo store, clears draft. |

## 8. Requisition Submission Contract (Stubbed Adapter Specification)

The UI submits requisitions through `submitRequisition(request, idempotencyKey)` with the following assumed REST contract:

### Request Specification
- **Method**: `POST`
- **Path**: `/api/v1/requisition/requests`
- **Headers**:
  - `Content-Type: application/json`
  - `Idempotency-Key: <UUID>` (generated once when confirmation modal opens, reused across submission retries)
- **Payload Schema**:
  ```typescript
  interface SubmitRequisitionPayload {
    id: string; // Draft ID or client UUID
    number: string; // e.g., "REQ-2026-0042"
    title: string; // 3-120 characters
    engagementStart: string; // ISO date "YYYY-MM-DD"
    engagementEnd: string; // ISO date "YYYY-MM-DD"
    justification: string; // 30-500 characters
    orgUnitName?: string;
    departmentName?: string;
    fiscalYear?: string;
    lines: Array<{
      id: string;
      lineNo: number; // 1-indexed
      deploymentId: string;
      categoryId: string;
      designationId: string;
      gradeId: string;
      packageId?: string | null;
      candidateRoute: "UNKNOWN" | "KNOWN";
      fundingRoute: "BUDGETED" | "UNALLOCATED" | "UNBUDGETED";
      allocations: Array<{
        budgetLineId: string;
        amount: number; // in minor units (fils)
      }>;
      amountOverride?: number | null; // in minor units (fils)
      status: "DRAFT" | "PENDING_LM" | "HR_APPROVED";
    }>;
    version: number;
    updatedAt: string;
  }
  ```

### Response Specification
- **Success (201 Created)**:
  ```json
  {
    "id": "req-2026-0042",
    "number": "REQ-2026-0042",
    "status": "IN_PROGRESS",
    "submittedAt": "2026-10-14T14:00:00.000Z"
  }
  ```
- **Idempotency Replay (200 OK)**:
  Returns previously created request object without duplicate processing.
- **Validation Failure (422 Unprocessable Entity)**:
  Returns structured errors matching readiness checklist.

### Contract Guarantees Assumed by UI:
1. **Unbudgeted Lines**: `fundingRoute === "UNBUDGETED"` sends `allocations: []` and no `budgetLineId`.
2. **All Currency in Minor Units**: All monetary values are integer fils. Zero float arithmetic.
3. **Approval Route Resolution**: The backend dynamically routes unbudgeted lines to Finance approval after HR.
4. **Draft Removal**: On successful submission, the client-side draft is automatically discarded.

