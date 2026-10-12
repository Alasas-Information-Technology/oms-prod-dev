/**
 * Line Lifecycle State Machine & Request Status Derivation
 * 
 * Implements strict business rules for line-level transitions and request-level
 * status aggregation per OMS v3 requirements.
 */

import {
  ApprovalGate,
  LineStatus,
  Position,
  RequestLine,
  RequestStatus,
  StatusEvent,
} from "./requisition.types";
import { calculateLineTotal, calculatePerPersonCost } from "./cost-helpers";

export interface LineAction {
  id: string;
  label: string;
  targetStatus: LineStatus;
  variant?: "default" | "destructive" | "outline" | "secondary";
  commentRequired?: boolean;
  description?: string;
}

export type NormalizedActorRole =
  | "REQUESTOR"
  | "LINE_MANAGER"
  | "DEPARTMENT_HEAD"
  | "HR"
  | "FINANCE"
  | "SUPER_ADMIN";

/**
 * Normalizes input role string to a canonical actor role
 */
export function normalizeRole(roleInput?: string | null): NormalizedActorRole {
  if (!roleInput) return "REQUESTOR";
  const upper = roleInput.toUpperCase().trim().replace(/\s+/g, "_");

  if (
    upper === "ADMIN" ||
    upper === "SUPERADMIN" ||
    upper === "SUPER_ADMIN" ||
    upper === "*"
  ) {
    return "SUPER_ADMIN";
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

  if (
    upper === "DEPARTMENT_HEAD" ||
    upper === "HOD" ||
    upper === "HEAD_OF_DEPARTMENT"
  ) {
    return "DEPARTMENT_HEAD";
  }

  if (
    upper === "LINE_MANAGER" ||
    upper === "MANAGER" ||
    upper === "SECTION_HEAD"
  ) {
    return "LINE_MANAGER";
  }

  if (
    upper === "FINANCE" ||
    upper === "FINANCE_MANAGER" ||
    upper === "BUDGET_CONTROLLER"
  ) {
    return "FINANCE";
  }

  return "REQUESTOR";
}

/**
 * Determines whether a line-level status transition is legally permitted
 * 
 * Rules:
 * - DRAFT to PENDING_DEPT_APPROVAL (Requestor)
 * - Inside the department stage, Line Manager must approve before Department Head can act
 * - PENDING_DEPT_APPROVAL to RETURNED_BY_DEPT, REJECTED_BY_DEPT or DEPT_APPROVED
 * - DEPT_APPROVED to PENDING_HR_APPROVAL only when every position is complete
 * - PENDING_HR_APPROVAL to RETURNED_BY_HR, REJECTED_BY_HR or HR_APPROVED
 * - A returned line goes back to the requestor and may be resubmitted to the same stage
 * - WITHDRAWN allowed before HR approval
 * - A decision cannot be changed by the person who made it
 */
export function canTransition(
  from: LineStatus,
  to: LineStatus,
  roleInput: string,
  line?: RequestLine
): boolean {
  const role = normalizeRole(roleInput);

  const isSuperAdmin = role === "SUPER_ADMIN";

  // Terminal line states cannot transition to anything
  if (
    from === "HR_APPROVED" ||
    from === "REJECTED_BY_DEPT" ||
    from === "REJECTED_BY_HR" ||
    from === "WITHDRAWN"
  ) {
    return false;
  }

  // WITHDRAWN is allowed for Requestor any time before HR approval
  if (to === "WITHDRAWN") {
    return role === "REQUESTOR" || isSuperAdmin;
  }

  switch (from) {
    case "DRAFT":
      if (role === "REQUESTOR" || isSuperAdmin) {
        return to === "PENDING_DEPT_APPROVAL" || to === "DRAFT";
      }
      return false;

    case "PENDING_DEPT_APPROVAL": {
      // Check gate progression within department stage
      const lmGate = line?.route?.find((g: any) => g.stage === "LINE_MANAGER" || g.gate === "LINE_MANAGER");
      const dhGate = line?.route?.find((g: any) => g.stage === "DEPARTMENT_HEAD" || g.gate === "DEPARTMENT_HEAD" || g.stage === "HOD" || g.gate === "HOD");

      // Line Manager stage
      if (role === "LINE_MANAGER" || isSuperAdmin) {
        // Can only act if Line Manager gate is WAITING and not yet approved
        if (lmGate && lmGate.decision !== "WAITING" && !isSuperAdmin) {
          return false; // Decision cannot be changed once made
        }
        return (
          to === "PENDING_DEPT_APPROVAL" || // intermediate gate 1 sign-off
          to === "RETURNED_BY_DEPT" ||
          to === "REJECTED_BY_DEPT"
        );
      }

      // Department Head stage
      if (role === "DEPARTMENT_HEAD" || isSuperAdmin) {
        // Line Manager must approve before Department Head can act!
        if (lmGate && lmGate.decision !== "APPROVED" && !isSuperAdmin) {
          return false; // BLOCKED: Line Manager has not yet approved
        }
        if (dhGate && (dhGate as any).decision && (dhGate as any).decision !== "WAITING" && (dhGate as any).decision !== "NOT_YET" && !isSuperAdmin) {
          return false; // Decision cannot be changed once made
        }
        return (
          to === "DEPT_APPROVED" ||
          to === "RETURNED_BY_DEPT" ||
          to === "REJECTED_BY_DEPT"
        );
      }

      return false;
    }

    case "RETURNED_BY_DEPT":
      if (role === "REQUESTOR" || role === "SUPER_ADMIN") {
        return to === "PENDING_DEPT_APPROVAL" || to === "RETURNED_BY_DEPT";
      }
      return false;

    case "DEPT_APPROVED":
      // Can transition to PENDING_HR_APPROVAL ONLY when every position is complete
      if (role === "REQUESTOR" || role === "DEPARTMENT_HEAD" || role === "SUPER_ADMIN") {
        if (to === "PENDING_HR_APPROVAL") {
          if (!line || !line.positions || line.positions.length === 0) {
            return false;
          }
          const allComplete = line.positions.every((p) => p.isComplete === true);
          return allComplete;
        }
      }
      return false;

    case "PENDING_HR_APPROVAL":
      if (role === "HR" || role === "SUPER_ADMIN") {
        const hrGate = line?.route?.find((g) => g.stage === "HR");
        if (hrGate && hrGate.decision !== "WAITING" && role !== "SUPER_ADMIN") {
          return false; // Decision cannot be changed
        }
        return (
          to === "HR_APPROVED" ||
          to === "RETURNED_BY_HR" ||
          to === "REJECTED_BY_HR"
        );
      }
      return false;

    case "RETURNED_BY_HR":
      if (role === "REQUESTOR" || role === "SUPER_ADMIN") {
        return to === "PENDING_HR_APPROVAL" || to === "RETURNED_BY_HR";
      }
      return false;

    default:
      return false;
  }
}

/**
 * Returns permissible actions for an actor on a specific request line
 */
export function nextActions(
  line: RequestLine,
  user?: { id?: string; role?: string; isSuperAdmin?: boolean }
): LineAction[] {
  const role = user?.isSuperAdmin
    ? "SUPER_ADMIN"
    : normalizeRole(user?.role);

  const actions: LineAction[] = [];
  const status = line.status;

  // 1. Withdrawn is allowed prior to HR approval for the Requestor
  if (
    (role === "REQUESTOR" || role === "SUPER_ADMIN") &&
    status !== "HR_APPROVED" &&
    status !== "REJECTED_BY_DEPT" &&
    status !== "REJECTED_BY_HR" &&
    status !== "WITHDRAWN" &&
    status !== "DRAFT"
  ) {
    actions.push({
      id: "withdraw-line",
      label: "Withdraw Line",
      targetStatus: "WITHDRAWN",
      variant: "outline",
      commentRequired: true,
      description: "Withdraw this requisition line before HR approval.",
    });
  }

  switch (status) {
    case "DRAFT":
      if (role === "REQUESTOR" || role === "SUPER_ADMIN") {
        actions.push({
          id: "submit-line",
          label: "Submit for Department Approval",
          targetStatus: "PENDING_DEPT_APPROVAL",
          variant: "default",
          description: "Submit line for departmental review and authorization.",
        });
      }
      break;

    case "PENDING_DEPT_APPROVAL": {
      const lmGate = line.route?.find((g) => g.stage === "LINE_MANAGER");
      const dhGate = line.route?.find((g) => g.stage === "DEPARTMENT_HEAD");

      // Check if Line Manager needs to act
      if (
        (role === "LINE_MANAGER" || role === "SUPER_ADMIN") &&
        lmGate?.decision === "WAITING"
      ) {
        actions.push(
          {
            id: "lm-approve",
            label: "Approve (Line Manager)",
            targetStatus: "PENDING_DEPT_APPROVAL",
            variant: "default",
            description: "Endorse requirement and pass to Department Head.",
          },
          {
            id: "lm-return",
            label: "Send Back for Revision",
            targetStatus: "RETURNED_BY_DEPT",
            variant: "outline",
            commentRequired: true,
            description: "Return to Requestor with instructions.",
          },
          {
            id: "lm-decline",
            label: "Decline Line",
            targetStatus: "REJECTED_BY_DEPT",
            variant: "destructive",
            commentRequired: true,
            description: "Decline this requisition line permanently.",
          }
        );
      }

      // Check if Department Head can act (ONLY after Line Manager approved)
      if (
        (role === "DEPARTMENT_HEAD" || role === "SUPER_ADMIN") &&
        (lmGate?.decision === "APPROVED" || role === "SUPER_ADMIN") &&
        dhGate?.decision === "WAITING"
      ) {
        actions.push(
          {
            id: "dh-approve",
            label: "Authorize (Department Head)",
            targetStatus: "DEPT_APPROVED",
            variant: "default",
            description: "Formally approve headcount and budget allocation.",
          },
          {
            id: "dh-return",
            label: "Send Back for Revision",
            targetStatus: "RETURNED_BY_DEPT",
            variant: "outline",
            commentRequired: true,
            description: "Return to Requestor for updates.",
          },
          {
            id: "dh-decline",
            label: "Decline Line",
            targetStatus: "REJECTED_BY_DEPT",
            variant: "destructive",
            commentRequired: true,
            description: "Permanently decline this requirement.",
          }
        );
      }
      break;
    }

    case "RETURNED_BY_DEPT":
      if (role === "REQUESTOR" || role === "SUPER_ADMIN") {
        actions.push({
          id: "resubmit-dept",
          label: "Resubmit to Department",
          targetStatus: "PENDING_DEPT_APPROVAL",
          variant: "default",
          description: "Resubmit revised line for department review.",
        });
      }
      break;

    case "DEPT_APPROVED": {
      const allPositionsComplete =
        Boolean(line.positions && line.positions.length > 0) &&
        line.positions.every((p) => p.isComplete === true);

      if (
        (role === "REQUESTOR" || role === "DEPARTMENT_HEAD" || role === "SUPER_ADMIN") &&
        allPositionsComplete
      ) {
        actions.push({
          id: "submit-to-hr",
          label: "Submit to HR for Final Review",
          targetStatus: "PENDING_HR_APPROVAL",
          variant: "default",
          description: "Forward completed positions and candidate specs to HR.",
        });
      }
      break;
    }

    case "PENDING_HR_APPROVAL": {
      const hrGate = line.route?.find((g) => g.stage === "HR");
      if (
        (role === "HR" || role === "SUPER_ADMIN") &&
        hrGate?.decision === "WAITING"
      ) {
        actions.push(
          {
            id: "hr-approve",
            label: "Endorse & Approve (HR)",
            targetStatus: "HR_APPROVED",
            variant: "default",
            description: "Endorse grading, compliance, and release for sourcing.",
          },
          {
            id: "hr-return",
            label: "Return to Requestor",
            targetStatus: "RETURNED_BY_HR",
            variant: "outline",
            commentRequired: true,
            description: "Return for salary band or qualification adjustments.",
          },
          {
            id: "hr-decline",
            label: "Decline Requisition Line",
            targetStatus: "REJECTED_BY_HR",
            variant: "destructive",
            commentRequired: true,
            description: "Decline requisition during HR review.",
          }
        );
      }
      break;
    }

    case "RETURNED_BY_HR":
      if (role === "REQUESTOR" || role === "SUPER_ADMIN") {
        actions.push({
          id: "resubmit-hr",
          label: "Resubmit to HR",
          targetStatus: "PENDING_HR_APPROVAL",
          variant: "default",
          description: "Resubmit updated candidate specs to HR.",
        });
      }
      break;

    default:
      break;
  }

  return actions;
}

/**
 * Functional Projection: Derives Request-Level Status from child lines.
 * 
 * Rules:
 * - DRAFT: when no line has been submitted (all lines in DRAFT, or lines is empty).
 * - IN_PROGRESS: when any submitted line is unfinished.
 * - COMPLETED: when every line is finished and at least one is HR_APPROVED.
 * - CLOSED: when every line is declined or withdrawn (zero HR_APPROVED).
 */
export function deriveRequestStatus(lines?: RequestLine[] | null): RequestStatus {
  if (!lines || lines.length === 0) {
    return "DRAFT";
  }

  // 1. If every line is in DRAFT -> request is DRAFT
  const allDraft = lines.every((line) => line.status === "DRAFT");
  if (allDraft) {
    return "DRAFT";
  }

  // Active / in-progress line statuses
  const inProgressStatuses: LineStatus[] = [
    "PENDING_DEPT_APPROVAL",
    "RETURNED_BY_DEPT",
    "DEPT_APPROVED",
    "PENDING_HR_APPROVAL",
    "RETURNED_BY_HR",
  ];

  // 2. If ANY line is in progress, the whole request is IN_PROGRESS
  const hasInProgressLine = lines.some((line) =>
    inProgressStatuses.includes(line.status)
  );
  if (hasInProgressLine) {
    return "IN_PROGRESS";
  }

  // Also if any line is still DRAFT while other lines were finished, request is IN_PROGRESS
  const hasDraftRemaining = lines.some((line) => line.status === "DRAFT");
  if (hasDraftRemaining) {
    return "IN_PROGRESS";
  }

  // 3. At this point, ALL lines are finished (terminal: HR_APPROVED, REJECTED_BY_DEPT, REJECTED_BY_HR, WITHDRAWN)
  const hasAtLeastOneApproved = lines.some(
    (line) => line.status === "HR_APPROVED"
  );

  if (hasAtLeastOneApproved) {
    return "COMPLETED";
  }

  // 4. All lines are declined or withdrawn without any approved
  return "CLOSED";
}

/**
 * Automatically creates individual Position items when a line becomes DEPT_APPROVED.
 * Pre-fills:
 * - Location, dates, remote/hybrid from line assignment
 * - Role title from jobTitle
 * - Funding allocated 100% to the line's budget line
 * - Position count = line.commercials.numberOfPeople
 */
export function createPositionsForApprovedLine(
  line: RequestLine,
  jobTitleOrRole?: string | { jobTitle?: string }
): Position[] {
  const jobTitle =
    typeof jobTitleOrRole === "string"
      ? jobTitleOrRole
      : jobTitleOrRole?.jobTitle || "Specialist";

  const peopleCount = Math.max(1, line.commercials.numberOfPeople || 1);
  const durationMonths = Math.max(1, line.assignment.durationMonths || 12);
  const monthlyRate = line.commercials.estimatedMonthlyRate || 22000;
  const perPersonCost = calculatePerPersonCost(monthlyRate, durationMonths);

  // Calculate engagement end date
  const startDateStr = line.assignment.expectedStartDate || new Date().toISOString().slice(0, 10);
  const startDate = new Date(startDateStr);
  const endDate = new Date(startDate);
  endDate.setMonth(endDate.getMonth() + durationMonths);
  const endDateStr = endDate.toISOString().slice(0, 10);

  const positions: Position[] = [];

  for (let i = 1; i <= peopleCount; i++) {
    positions.push({
      positionNo: i,
      details: {
        workLocation: line.assignment.location || "DIEZ Headquarters (Dubai Airport Freezone)",
        isRemoteOrHybrid: Boolean(line.assignment.isRemoteOrHybrid),
        start: startDateStr,
        end: endDateStr,
        jobGradeId: "G7",
        salaryMin: Math.round(monthlyRate * 0.85),
        salaryMax: Math.round(monthlyRate * 1.15),
        reportingTo: "Department Section Head",
        candidateRoute: "OPEN_SOURCING",
      },
      roleFunding: {
        roleTitle: jobTitle,
        keyResponsibilities:
          line.justification ||
          "Execute project objectives and functional deliverables as defined in operating plan.",
        fundingRoute: "APPROVED_BUDGET",
        allocations: [
          {
            budgetLineId: line.commercials.budgetLineId || "line-cs-dig-001",
            amount: perPersonCost,
          },
        ],
      },
      attachments: [],
      isComplete: false,
      sourcingStatus: "OPEN",
    });
  }

  return positions;
}
