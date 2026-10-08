/**
 * Requisition Types & Domain Models
 *
 * Foundation types for the 2-stage approval requisition workflow.
 * Strictly implements the 9 exact statuses:
 * DRAFT -> PENDING_DEPT_APPROVAL -> (RETURNED_BY_DEPT | REJECTED_BY_DEPT | DEPT_APPROVED)
 *       -> PENDING_HR_APPROVAL -> (RETURNED_BY_HR | REJECTED_BY_HR | HR_APPROVED)
 */

export type RequisitionStatus =
  | "DRAFT"
  | "PENDING_DEPT_APPROVAL"
  | "RETURNED_BY_DEPT"
  | "REJECTED_BY_DEPT"
  | "DEPT_APPROVED"
  | "PENDING_HR_APPROVAL"
  | "RETURNED_BY_HR"
  | "REJECTED_BY_HR"
  | "HR_APPROVED";

export type RequisitionRole = "Requestor" | "HOD" | "HR";

export type ApprovalStage = "DEPARTMENT" | "HR";

export type ApprovalDecision = "PENDING" | "APPROVED" | "RETURNED" | "REJECTED";

export interface ApprovalStep {
  stage: ApprovalStage;
  approverName: string;
  decision: ApprovalDecision;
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
  fileSize?: string;
  uploadedAt: string;
  verificationStatus: AttachmentVerificationStatus;
}

export interface PositionDetails {
  workLocation: string;
  engagementStart: string;
  engagementEnd: string;
  salaryMin: number;
  salaryMax: number;
  jobDescription: string;
}

export interface PositionRoleFunding {
  roleTitle: string;
  reportingTo: string;
  fundingSource: string; // budget line name or code
  allocatedAmount: number; // in AED
  costCentre: string;
}

export interface Position {
  positionNo: number; // 1..n
  details: PositionDetails;
  roleFunding: PositionRoleFunding;
  attachments: Attachment[];
  isComplete: boolean;
}

export interface StatusEvent {
  id: string;
  timestamp: string;
  fromStatus: RequisitionStatus | null;
  toStatus: RequisitionStatus;
  actor: string;
  role?: RequisitionRole | string;
  comment?: string;
}

export interface Requisition {
  id: string;
  requisitionNo: string; // REQ-YYYY-####
  requestorName: string;
  orgUnitName: string;
  numberOfEmployees: number;
  jobTitle: string;
  deploymentModel: string;
  estimatedBudget: number; // in AED
  status: RequisitionStatus;
  approvals: ApprovalStep[];
  positions: Position[];
  createdAt: string;
  updatedAt: string;
  statusEvents?: StatusEvent[];
}

export interface BudgetLineItem {
  id: string;
  code: string;
  name: string;
  availableAmount: number; // in AED
  costCentre: string;
}

export interface RequisitionAction {
  id: string;
  label: string;
  targetStatus: RequisitionStatus;
  variant?: "default" | "destructive" | "outline" | "secondary";
  commentRequired?: boolean;
  description?: string;
}
