/**
 * Resource Request Foundation Types (Consolidated Data Layer)
 * 
 * Defines domain models, line status types, approval gates, positions,
 * attachments, and financial calculation models per REQUISITION-REBUILD-UI.md Part 5.
 * Strictly uses integers in minor units (fils) for monetary values.
 */

import { NextActionDto, SecondaryActionDto } from "@/lib/approval/types";

// ============================================================================
// 1. Line & Request Lifecycle Statuses (Spec §5.2)
// ============================================================================

/**
 * Exact 12 status values for an individual Requisition Line per §5.2
 * plus legacy aliases for seamless backward-compatibility
 */
export type LineStatus =
  | "DRAFT"
  | "PENDING_LM"
  | "PENDING_SECTION_HEAD"
  | "PENDING_HOD"
  | "DEPT_APPROVED"
  | "POSITIONS_PENDING"
  | "PENDING_HR"
  | "PENDING_FINANCE"
  | "HR_APPROVED"
  | "SENT_BACK"
  | "DECLINED"
  | "WITHDRAWN"
  // Legacy aliases
  | "PENDING_DEPT_APPROVAL"
  | "RETURNED_BY_DEPT"
  | "REJECTED_BY_DEPT"
  | "PENDING_HR_APPROVAL"
  | "RETURNED_BY_HR"
  | "REJECTED_BY_HR";

/**
 * Exact 4 status values for the overall Requisition (always functionally derived)
 */
export type RequestStatus =
  | "DRAFT"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CLOSED";

/** Legacy requisition status type alias */
export type RequisitionStatus = LineStatus | RequestStatus;

/** Requisition actors for role-based access */
export type RequisitionRole = "Requestor" | "HOD" | "HR";

// ============================================================================
// 2. Funding & Candidate Routes
// ============================================================================

export type FundingRouteCode = "BUDGETED" | "UNALLOCATED" | "UNBUDGETED";

export interface FundingRoute {
  code: FundingRouteCode;
  label: string;
}

export type CandidateRouteCode = "OPEN_SOURCING" | "NAMED_CANDIDATE";

export interface CandidateRoute {
  code: CandidateRouteCode;
  label: string;
}

export interface NamedCandidateInfo {
  name: string;
  contact?: string;
  agency?: string;
  email?: string;
}

// ============================================================================
// 3. Approval Route & Stepper Shapes (Spec §5.1)
// ============================================================================

export type ApprovalGateType =
  | "REQUESTOR"
  | "LINE_MANAGER"
  | "SECTION_HEAD"
  | "HOD"
  | "DEPARTMENT_HEAD"
  | "HR"
  | "FINANCE"
  | "FINANCE_INFO"
  | "PROCUREMENT";

export type ApprovalGateMode = "REQUIRED" | "FOR_INFORMATION";

export type ApprovalStepState =
  | "DONE"
  | "CURRENT"
  | "UPCOMING"
  | "NOT_REQUIRED";

export type ApprovalGateDecision =
  | "WAITING"
  | "APPROVED"
  | "SENT_BACK"
  | "DECLINED"
  | "NOT_YET"
  | "NOT_NEEDED";

export interface ReapprovalRouteStep {
  stage?: ApprovalGateType;
  label?: string;
  role?: string;
  state?: ApprovalStepState;
  user?: {
    name: string;
    id?: string;
    role?: string;
  } | null;
  decidedAt?: string | null;
  rejectionConsequence?: string | null;
  informational?: boolean;

  // Legacy mappings for tests & mocks
  gate?: ApprovalGateType;
  decision?: string;
  comment?: string;
  approverId?: string;
  approverName?: string;
  mode?: string;
}

/** Legacy ApprovalGate alias */
export interface ApprovalGate {
  gate: ApprovalGateType;
  approverName: string;
  approverId: string;
  mode: ApprovalGateMode;
  decision: ApprovalGateDecision;
  comment?: string;
  decidedAt?: string | null;
}

export type ApprovalStage = "DEPARTMENT" | "HR";
export type ApprovalDecision = "PENDING" | "APPROVED" | "RETURNED" | "REJECTED";

export interface ApprovalStep {
  stage: ApprovalStage;
  approverName: string;
  decision: ApprovalDecision;
  comment?: string;
  decidedAt?: string | null;
}

// ============================================================================
// 4. Attachments & Verification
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
  name?: string;
  type?: string;
  documentType: string;
  fileName?: string;
  filename?: string;
  sizeKb?: number;
  size?: number;
  uploadedAt?: string;
  verificationStatus?: AttachmentVerificationStatus;
  scanStatus?: string;
}

// ============================================================================
// 5. Positions Model (Spec §3.8, §5.1, §5.9)
// ============================================================================

export interface PositionDetails {
  workLocation: string;
  isRemoteOrHybrid?: boolean;
  start?: string; // YYYY-MM-DD
  end?: string; // YYYY-MM-DD
  jobGradeId?: string;
  salaryMin: number; // in AED or fils
  salaryMax: number; // in AED or fils
  reportingTo?: string;
  candidateRoute?: CandidateRouteCode;
  namedCandidate?: NamedCandidateInfo;
}

export interface BudgetItemAllocation {
  budgetLineId: string;
  amount: number; // in AED or fils
}

export interface PositionRoleFunding {
  roleTitle: string;
  keyResponsibilities?: string;
  fundingRoute?: string;
  allocations: BudgetItemAllocation[];
  allocatedAmount?: number;
  costCentre?: string;
}

export interface RequisitionPosition {
  positionId?: string;
  lineId?: string;
  positionNo: number; // 1..N
  reportingManagerId?: string;
  reportingManagerName?: string;
  expectedStart?: string; // YYYY-MM-DD
  workLocation?: {
    id?: string;
    code: string;
    label: string;
  };
  fundingBudgetLineId?: string;
  fundingBudgetLineName?: string;
  fundingAmount?: number; // in fils
  attachmentIds?: string[];
  attachments: Attachment[];
  details?: PositionDetails;
  roleFunding?: PositionRoleFunding;
  isComplete: boolean;
  sourcingStatus?: "OPEN" | "OFFERED" | "PLACED" | "CLOSED";
}

/** Position alias for compatibility */
export type Position = RequisitionPosition;

// ============================================================================
// 6. Audit Timeline & Status Events
// ============================================================================

export interface StatusEvent {
  id: string;
  lineNo?: string | number | null;
  from: LineStatus | RequestStatus | null;
  to: LineStatus | RequestStatus;
  byName: string;
  byRole: string;
  actor?: string;
  role?: string;
  comment?: string;
  at: string; // ISO-8601
  timestamp?: string;
}

// ============================================================================
// 7. Role Details / Header (Common to the Requisition)
// ============================================================================

export interface RoleDetails {
  jobTitle: string;
  category: string;
  roleType: string;
  experienceLevel: string;
  keySkills: string[]; // Minimum 3 required
  niceToHaveSkills: string[];
}

export interface RequisitionRoleHeader {
  workLocation: {
    code: string;
    label: string;
  };
  justification?: string;
  orgUnit: {
    id: string;
    name: string;
  };
  fiscalYear: string;
  category?: string;
  roleType?: string;
  experienceLevel?: string;
  keySkills?: string[];
  niceToHaveSkills?: string[];
}

// ============================================================================
// 8. Requisition Line Models (Spec §5.1, §5.9)
// ============================================================================

export type DeadlineSeverity = "NEUTRAL" | "AMBER" | "RED";

export interface RequisitionLineBudget {
  lineId?: string;
  lineName?: string;
  estimate: number; // in fils
  committed: number; // in fils
  available: number; // in fils
  over: boolean;
  overBy: number; // POSITIVE shortfall in fils per Requirement 1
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
  estimatedMonthlyRate: number; // fils or AED
  budgetLineId: string;
}

export interface RequisitionLine {
  lineId?: string;
  lineNo: string | number; // "L1" or 1
  roleText?: string | null;
  assignment: RequestLineAssignment;
  commercials: RequestLineCommercials;
  justification: string;
  status: LineStatus;
  route: ReapprovalRouteStep[];
  positions: Position[];
  history: StatusEvent[];

  // Spec Part 5 fields
  designationId?: string;
  designation?: {
    id: string;
    code: string;
    name: string;
    summary?: string;
  };
  deployment?: {
    id: string;
    name: string;
    workSettings?: string;
  };
  grade?: {
    id: string;
    code: string;
    minSalary: number; // in fils
    maxSalary: number; // in fils
  };
  tier?: {
    id: string;
    code: string;
  };
  benefits?: {
    id: string;
    name: string;
  }[];
  numberOfPositions?: number;
  engagement?: {
    start: string; // YYYY-MM-DD
    end: string; // YYYY-MM-DD
    months: number;
  };
  fundingRoute?: FundingRoute;
  candidateRoute?: CandidateRoute;
  budget?: RequisitionLineBudget;
  lineJustification?: string;
  waitingOn?: {
    name: string;
    role: string;
  } | null;
  deadline?: {
    closesAt: string;
    daysRemaining: number;
    severity: DeadlineSeverity;
  } | null;
  allowedActions?: string[];
  resendNote?: string;
  sentBackReason?: string;
}

/** RequestLine alias for compatibility */
export type RequestLine = RequisitionLine;

// ============================================================================
// 9. Top-Level Resource Request (Spec §5.1)
// ============================================================================

export interface RequisitionTotals {
  positions: number;
  positionsFilled: number;
  estimatedBudget: number; // in fils
  overBudgetLines: number;
}

export interface RequisitionDetail {
  id: string;
  requestId?: string;
  requestNo: string;
  title?: string;
  requestorId: string;
  requestorName: string;
  fiscalYearId?: string;
  roleDetails?: RoleDetails;
  role?: RequisitionRoleHeader;
  lines: RequestLine[];
  createdAt: string;
  updatedAt: string;
  status: RequestStatus; // ALWAYS DERIVED FROM LINES

  // Spec Part 5 extensions
  canAct?: boolean;
  readOnlyReason?: string | null;
  totals?: RequisitionTotals;
  route?: ReapprovalRouteStep[];
  nextAction?: NextActionDto | null;
  secondaryActions?: SecondaryActionDto[] | null;
}

/** ResourceRequest alias for compatibility */
export type ResourceRequest = RequisitionDetail;

// ============================================================================
// 10. Preview Payload & Response Types (Spec §5.3)
// ============================================================================

export interface PreviewLineParams {
  deploymentId?: string;
  designationId?: string;
  gradeId?: string;
  tierId?: string;
  positions: number;
  start: string;
  end: string;
  fundingRoute: FundingRouteCode;
  budgetLineId?: string;
  estimate: number; // in fils
  departmentId?: string;
  otherLinesOnSameBudgetLine?: number; // in fils
}

export interface LinePreviewResult {
  suggestions: {
    gradeId?: string;
    estimate: number; // in fils
    budgetLineId?: string;
  };
  validGrades: string[];
  budget: {
    committed: number; // in fils
    thisLine: number; // in fils
    available: number; // in fils
    over: boolean;
    overBy: number; // positive shortfall in fils per Requirement 1
  };
  route: ReapprovalRouteStep[];
  complete: boolean;
  missing: string[];
}

// ============================================================================
// 11. Helper Interfaces
// ============================================================================

export interface BudgetLineItem {
  id: string;
  code: string;
  name: string;
  availableAmount: number; // in fils or AED
  costCentre: string;
}

export interface RequisitionAction {
  id: string;
  label: string;
  targetStatus: LineStatus;
  variant?: "default" | "destructive" | "outline" | "secondary";
  commentRequired?: boolean;
  description?: string;
}

export interface Requisition {
  id: string;
  requisitionNo: string;
  requestorName: string;
  orgUnitName: string;
  numberOfEmployees: number;
  jobTitle: string;
  deploymentModel: string;
  estimatedBudget: number;
  status: LineStatus;
  approvals: ApprovalStep[];
  positions: Position[];
  createdAt: string;
  updatedAt: string;
  statusEvents?: StatusEvent[];
}
