/**
 * Requisition Status Transition Rule Engine
 *
 * Implements strict state machine rules for the 2-stage approval workflow:
 * DRAFT -> PENDING_DEPT_APPROVAL -> (RETURNED_BY_DEPT | REJECTED_BY_DEPT | DEPT_APPROVED)
 *       -> PENDING_HR_APPROVAL -> (RETURNED_BY_HR | REJECTED_BY_HR | HR_APPROVED)
 *
 * Returned requisitions return to the Requestor and can be resubmitted to the same stage.
 */

import {
  RequisitionAction,
  RequisitionRole,
  RequisitionStatus,
} from "./requisitions.types";

/**
 * Normalizes input role string to canonical RequisitionRole ("Requestor" | "HOD" | "HR")
 */
export function normalizeRole(role: string): RequisitionRole | null {
  if (!role) return null;
  const upper = role.toUpperCase().trim();

  if (
    upper === "REQUESTOR" ||
    upper === "DEPARTMENT_REQUESTOR" ||
    upper.includes("REQUESTOR")
  ) {
    return "Requestor";
  }

  if (
    upper === "HOD" ||
    upper === "HEAD_OF_DEPARTMENT" ||
    upper === "LINE_MANAGER" ||
    upper === "SECTION_HEAD"
  ) {
    return "HOD";
  }

  if (
    upper === "HR" ||
    upper === "HR_SPECIALIST" ||
    upper === "HR_REVIEWER" ||
    upper.includes("HR_") ||
    upper.includes("HUMAN_RESOURCES")
  ) {
    return "HR";
  }

  return null;
}

/**
 * Determines whether a given status transition is legally permitted for a given role.
 */
export function canTransition(
  from: RequisitionStatus,
  to: RequisitionStatus,
  roleInput: RequisitionRole | string
): boolean {
  const role = normalizeRole(roleInput);
  if (!role) return false;

  // Terminal states cannot transition to anything
  if (isTerminalStatus(from)) {
    return false;
  }

  switch (from) {
    case "DRAFT":
      if (role === "Requestor") {
        return to === "PENDING_DEPT_APPROVAL" || to === "DRAFT";
      }
      return false;

    case "PENDING_DEPT_APPROVAL":
      if (role === "HOD") {
        return (
          to === "DEPT_APPROVED" ||
          to === "RETURNED_BY_DEPT" ||
          to === "REJECTED_BY_DEPT"
        );
      }
      return false;

    case "RETURNED_BY_DEPT":
      if (role === "Requestor") {
        return (
          to === "PENDING_DEPT_APPROVAL" ||
          to === "RETURNED_BY_DEPT" ||
          to === "DRAFT"
        );
      }
      return false;

    case "DEPT_APPROVED":
      // Dept approved moves to HR review
      if (role === "Requestor" || role === "HOD") {
        return to === "PENDING_HR_APPROVAL";
      }
      return false;

    case "PENDING_HR_APPROVAL":
      if (role === "HR") {
        return (
          to === "HR_APPROVED" ||
          to === "RETURNED_BY_HR" ||
          to === "REJECTED_BY_HR"
        );
      }
      return false;

    case "RETURNED_BY_HR":
      if (role === "Requestor") {
        return (
          to === "PENDING_HR_APPROVAL" ||
          to === "RETURNED_BY_HR"
        );
      }
      return false;

    case "REJECTED_BY_DEPT":
    case "REJECTED_BY_HR":
    case "HR_APPROVED":
    default:
      return false;
  }
}

/**
 * Returns available UI actions for a requisition based on its current status and actor role.
 */
export function nextActions(
  requisition: { status: RequisitionStatus },
  roleInput: RequisitionRole | string
): RequisitionAction[] {
  const role = normalizeRole(roleInput);
  if (!role) return [];

  const { status } = requisition;

  switch (status) {
    case "DRAFT":
      if (role === "Requestor") {
        return [
          {
            id: "submit-dept",
            label: "Submit for Dept Approval",
            targetStatus: "PENDING_DEPT_APPROVAL",
            variant: "default",
            description: "Submit requisition to the Department Head for review and authorization.",
          },
          {
            id: "save-draft",
            label: "Save Draft",
            targetStatus: "DRAFT",
            variant: "outline",
            description: "Save changes to local draft without notifying approvers.",
          },
        ];
      }
      return [];

    case "PENDING_DEPT_APPROVAL":
      if (role === "HOD") {
        return [
          {
            id: "dept-approve",
            label: "Approve Requisition",
            targetStatus: "DEPT_APPROVED",
            variant: "default",
            description: "Authorize headcount and allocated departmental budget line.",
          },
          {
            id: "dept-return",
            label: "Return for Revision",
            targetStatus: "RETURNED_BY_DEPT",
            variant: "outline",
            commentRequired: true,
            description: "Send back to Requestor with instructions for clarification or updates.",
          },
          {
            id: "dept-reject",
            label: "Reject Requisition",
            targetStatus: "REJECTED_BY_DEPT",
            variant: "destructive",
            commentRequired: true,
            description: "Permanently decline this requisition request.",
          },
        ];
      }
      return [];

    case "RETURNED_BY_DEPT":
      if (role === "Requestor") {
        return [
          {
            id: "resubmit-dept",
            label: "Resubmit to Department",
            targetStatus: "PENDING_DEPT_APPROVAL",
            variant: "default",
            description: "Resubmit revised requisition to Department Head for approval.",
          },
          {
            id: "save-changes",
            label: "Save Updates",
            targetStatus: "RETURNED_BY_DEPT",
            variant: "outline",
            description: "Save in-progress revisions without resubmitting.",
          },
        ];
      }
      return [];

    case "DEPT_APPROVED":
      if (role === "Requestor" || role === "HOD") {
        return [
          {
            id: "submit-hr",
            label: "Submit for HR Approval",
            targetStatus: "PENDING_HR_APPROVAL",
            variant: "default",
            description: "Forward departmentally approved requisition to Human Resources.",
          },
        ];
      }
      return [];

    case "PENDING_HR_APPROVAL":
      if (role === "HR") {
        return [
          {
            id: "hr-approve",
            label: "Approve & Endorse",
            targetStatus: "HR_APPROVED",
            variant: "default",
            description: "Endorse compliance, grading, and release requisition for talent acquisition.",
          },
          {
            id: "hr-return",
            label: "Return to Requestor",
            targetStatus: "RETURNED_BY_HR",
            variant: "outline",
            commentRequired: true,
            description: "Send back to Requestor for candidate documentation or salary band adjustments.",
          },
          {
            id: "hr-reject",
            label: "Reject Requisition",
            targetStatus: "REJECTED_BY_HR",
            variant: "destructive",
            commentRequired: true,
            description: "Decline requisition during HR review.",
          },
        ];
      }
      return [];

    case "RETURNED_BY_HR":
      if (role === "Requestor") {
        return [
          {
            id: "resubmit-hr",
            label: "Resubmit for HR Review",
            targetStatus: "PENDING_HR_APPROVAL",
            variant: "default",
            description: "Resubmit updated documentation to HR for final sign-off.",
          },
          {
            id: "save-changes-hr",
            label: "Save Updates",
            targetStatus: "RETURNED_BY_HR",
            variant: "outline",
            description: "Save updates to returned requisition.",
          },
        ];
      }
      return [];

    case "REJECTED_BY_DEPT":
    case "REJECTED_BY_HR":
    case "HR_APPROVED":
    default:
      return [];
  }
}

/**
 * Checks if a status is terminal (cannot progress or transition further)
 */
export function isTerminalStatus(status: RequisitionStatus): boolean {
  return (
    status === "HR_APPROVED" ||
    status === "REJECTED_BY_DEPT" ||
    status === "REJECTED_BY_HR"
  );
}

/**
 * Checks if a status represents a return state requiring Requestor revision
 */
export function isReturnedStatus(status: RequisitionStatus): boolean {
  return status === "RETURNED_BY_DEPT" || status === "RETURNED_BY_HR";
}

/**
 * Checks if a status is pending active review by an approver
 */
export function isPendingStatus(status: RequisitionStatus): boolean {
  return status === "PENDING_DEPT_APPROVAL" || status === "PENDING_HR_APPROVAL";
}

/**
 * Returns a human-friendly display label for any status
 */
export function getStatusLabel(status: RequisitionStatus): string {
  switch (status) {
    case "DRAFT":
      return "Draft";
    case "PENDING_DEPT_APPROVAL":
      return "Pending Dept Approval";
    case "RETURNED_BY_DEPT":
      return "Returned by Dept";
    case "REJECTED_BY_DEPT":
      return "Rejected by Dept";
    case "DEPT_APPROVED":
      return "Dept Approved";
    case "PENDING_HR_APPROVAL":
      return "Pending HR Approval";
    case "RETURNED_BY_HR":
      return "Returned by HR";
    case "REJECTED_BY_HR":
      return "Rejected by HR";
    case "HR_APPROVED":
      return "HR Approved";
    default:
      return status;
  }
}
