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

## 6. Adapter Architecture & Backend Endpoints

The requisition create module is built on an adapter architecture separating UI from persistence and APIs:

1. **Working Models (`getDeploymentModels`)**:
   - **Real API**: `GET /api/v1/deployment-models` (via `salaryGradeApi.deploymentModels.getAll()`).
   - Fetches active deployment models (On-site, Hybrid, Remote) sorted by standard display priority.

2. **Categories (`getCategories`)**:
   - **Real API**: `GET /api/v1/salary-grades/configurations` (via `salaryGradeApi.configurations.getAll({ page: 1, pageSize: 200, isActive: true })`).
   - Narrowed client-side using the identical query and master-data relationships as the Salary & Grade page.

3. **Designations (`getDesignations`)**:
   - **Real API**: `GET /api/v1/salary-grades/configurations`.
   - Narrowed by chosen `deploymentId` and `categoryId`. Tracks recently used designations for quick chip selection.

4. **Grades & Salary Bands (`getGrades`)**:
   - **Real API**: `GET /api/v1/salary-grades/configurations`.
   - Returns all active grades for `(deploymentId, categoryId, designationId)`. Converts all decimal currency to minor-unit integers (fils) at this boundary.

5. **Draft Persistence (`localDraftRepository`)** — *Mock / Local Implementation*:
   - Stores drafts in browser `localStorage` keyed per signed-in user.
   - Enforces 60-day retention, optimistic concurrency via integer `version`, and automatic discard of empty drafts on page leave.
   - Backend target endpoint: `POST/GET/DELETE /api/v1/requisition/drafts`.

6. **Approval Route Preview (`buildRoute`)** — *Mock / Rule-based*:
   - Generates the sequential approval route: Line Manager → (Section Head if section) → Head of Department → HR → (Finance if unbudgeted) → Next: Procurement.

7. **Requisition Submission (`submitRequisition`)** — *Stubbed Adapter*:
   - Enforces idempotency via client-generated UUID header.
   - Saves submitted requisition directly to the demo store (`useRequisitionDemoStore`) with status `IN_PROGRESS`.
   - Automatically purges client-side draft on success.
   - Backend target endpoint: `POST /api/v1/requisition/requests`.

---

## 7. Client Adapters & Backend Status Matrix

| Adapter Function | Source File | Backend Endpoint | Status | Description |
| :--- | :--- | :--- | :--- | :--- |
| `getDeploymentModels()` | `lib/requisition/adapters.ts` | `GET /api/v1/deployment-models` | **Real API** | Active deployment models. |
| `getCategories(depId)` | `lib/requisition/adapters.ts` | `GET /api/v1/salary-grades/configurations` | **Real API** | Cascades from deployment model. |
| `getDesignations(depId, catId)` | `lib/requisition/adapters.ts` | `GET /api/v1/salary-grades/configurations` | **Real API** | Cascades from model + category. |
| `getGrades(depId, catId, desId)` | `lib/requisition/adapters.ts` | `GET /api/v1/salary-grades/configurations` | **Real API** | Grade bands, benefits, and tiers converted to fils. |
| `localDraftRepository` | `lib/requisition/repository.ts` | `/api/v1/requisition/drafts` | **Mock (Local)** | Full CRUD, 60-day expiry, version conflict detection. |
| `buildRoute(params)` | `lib/requisition/mock-service.ts`| `/api/v1/requisition/routes/preview` | **Mock (Rule)** | Route progression with persona approvers. |
| `submitRequisition(req, key)` | `lib/requisition/adapters.ts` | `POST /api/v1/requisition/requests` | **Stubbed Adapter**| Idempotent submission to demo store with `IN_PROGRESS`. |

---

## 8. Requisition Submission Contract (v2 Specification)

The UI submits requisitions through `submitRequisition(request, idempotencyKey)` with the following assumed REST contract:

### Request Specification
- **Method**: `POST`
- **Path**: `/api/v1/requisition/requests`
- **Headers**:
  - `Content-Type: application/json`
  - `Idempotency-Key: <UUID>` (generated once when confirmation modal opens, reused across retries)
- **Payload Schema**:
  ```typescript
  interface SubmitRequisitionPayload {
    id: string; // Draft ID or client UUID
    code: string; // e.g. "REQ-2026-0186"
    dateCreated: string; // ISO date "YYYY-MM-DD"
    justification: string; // 30-500 characters
    lines: Array<{
      id: string;
      lineNo: number; // 1-indexed
      deploymentId: string;
      resources: number; // 1 to 100
      categoryId: string;
      designationId: string;
      gradeIds: string[]; // multi-select grade IDs
      months: number; // 1 to 36
      status: "PENDING_APPROVAL" | "COMPLETE";
    }>;
    version: number;
    updatedAt: string;
  }
  ```

### Response Specification
- **Success (201 Created)**:
  ```json
  {
    "id": "req-2026-0186",
    "number": "REQ-2026-0186",
    "status": "IN_PROGRESS",
    "submittedAt": "2026-10-15T10:00:00.000Z"
  }
  ```
- **Idempotency Replay (200 OK)**:
  Returns previously created request record without duplicate creation.
- **Validation Failure (422 Unprocessable Entity)**:
  Returns structured errors matching readiness checklist (`issues: [{ step, fieldId, message }]`).

### Contract Guarantees Assumed by UI:
1. **Simplified Create Model**: There is no request title, no engagement period, and no candidate/funding route selection during create. Funding and candidate sourcing are assigned during approval.
2. **All Currency in Minor Units**: All monetary values are integer fils. Zero float arithmetic.
3. **Line Cost Calculation**: `lineCost = resources × maxSalary(gradeIds) × months`. Total budget is the exact sum of line costs.
4. **Draft Removal**: On successful submission, client-side draft is automatically discarded.
5. **Approval Initiation**: Request immediately appears under `In process` on the list and detail pages with `status: "IN_PROGRESS"`.

