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
