/**
 * Resource Request Foundation Types
 * 
 * Defines comprehensive domain models, line status types, approval gates,
 * positions, and attachments for the DIEZ OMS Resource Request flow.
 */

// ============================================================================
// 1. Line & Request Lifecycle Statuses
// ============================================================================

/**
 * Exact 10 status values permitted for an individual RequestLine
 */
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

/**
 * Exact 4 status values for the overall ResourceRequest (always functionally derived)
 */
export type RequestStatus =
  | "DRAFT"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CLOSED";

// ============================================================================
// 2. Approval Gates & Route
// ============================================================================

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

// ============================================================================
// 3. Attachments (matching shape from existing upload component in P0)
// ============================================================================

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

// ============================================================================
// 4. Candidate Route & Position Models
// ============================================================================

export type CandidateRoute = "OPEN_SOURCING" | "NAMED_CANDIDATE";

export interface NamedCandidateInfo {
  name: string;
  contact?: string;
  agency?: string;
  email?: string;
}

export interface PositionDetails {
  workLocation: string;
  isRemoteOrHybrid: boolean;
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD
  jobGradeId: string;
  salaryMin: number; // in AED
  salaryMax: number; // in AED
  reportingTo: string;
  candidateRoute: CandidateRoute;
  namedCandidate?: NamedCandidateInfo;
}

export interface BudgetItemAllocation {
  budgetLineId: string;
  amount: number; // in AED
}

export interface PositionRoleFunding {
  roleTitle: string;
  keyResponsibilities: string;
  fundingRoute: string; // e.g. "APPROVED_BUDGET" | "SPECIAL_ALLOCATION"
  allocations: BudgetItemAllocation[];
}

export interface Position {
  positionNo: number; // 1..N
  details: PositionDetails;
  roleFunding: PositionRoleFunding;
  attachments: Attachment[];
  isComplete: boolean;
  sourcingStatus: "OPEN";
}

// ============================================================================
// 5. Audit Timeline & Status Events
// ============================================================================

export interface StatusEvent {
  id: string;
  lineNo: string | null; // e.g. "L1", "L2", or null for request-level events
  from: LineStatus | RequestStatus | null;
  to: LineStatus | RequestStatus;
  byName: string;
  byRole: string;
  comment?: string;
  at: string; // ISO-8601 timestamp
}

// ============================================================================
// 6. Role Details (Common to the Request)
// ============================================================================

export interface RoleDetails {
  jobTitle: string;
  category: string;
  roleType: string;
  experienceLevel: string;
  keySkills: string[]; // Minimum 3 required
  niceToHaveSkills: string[];
}

// ============================================================================
// 7. Request Line Components
// ============================================================================

export interface RequestLineAssignment {
  location: string;
  isRemoteOrHybrid: boolean;
  departmentOrgUnitId: string;
  projectOrInitiative: string;
  expectedStartDate: string; // YYYY-MM-DD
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

// ============================================================================
// 8. Top-Level Resource Request
// ============================================================================

export interface ResourceRequest {
  id: string; // e.g. "req-1718000000"
  requestNo: string; // e.g. "REQ-2026-0042"
  requestorId: string;
  requestorName: string;
  fiscalYearId: string;
  roleDetails: RoleDetails;
  lines: RequestLine[];
  createdAt: string;
  updatedAt: string;
  status: RequestStatus; // ALWAYS DERIVED FROM LINES
}
