/**
 * Requisition Mock Service (Stand-in for the Backend Service Layer)
 * 
 * THE ONLY PLACE MONEY ARITHMETIC LIVES IN THE REQUISITION DOMAIN.
 * Pure functions implementing business rules, state transitions,
 * budget math, route generation, and permission evaluations.
 * 
 * Architectural Invariants:
 * 1. Sign Convention: Cost changes POSITIVE, remaining-budget changes NEGATIVE,
 *    "over by" is ALWAYS a POSITIVE shortfall.
 * 2. Over budget FLAGS (over: true, positive overBy) and NEVER blocks.
 * 3. All monetary units are strictly integers in minor units (fils).
 */

import {
  ApprovalGateType,
  FundingRouteCode,
  LinePreviewResult,
  LineStatus,
  PreviewLineParams,
  ReapprovalRouteStep,
  RequisitionDetail,
  RequisitionLine,
  RequisitionPosition,
  RequestStatus,
} from "@/components/oms/requests/foundation/requisition.types";

export interface MockBudgetLineBalance {
  id: string;
  name: string;
  departmentId: string;
  budget: number;    // fils
  reserved: number;  // fils
  locked: number;    // fils
  consumed: number;  // fils
  available: number; // fils (budget - reserved - locked - consumed)
  isOpen: boolean;
}

// Canonical default mock budget lines for Digital Security (in fils)
export const DEFAULT_MOCK_BUDGET_LINES: MockBudgetLineBalance[] = [
  {
    id: "bgt-line-cs-01",
    name: "Cybersecurity Services FY2026",
    departmentId: "dept-digital-security",
    budget: 100000000,   // AED 1,000,000.00
    reserved: 14000000,  // AED 140,000.00
    locked: 20000000,    // AED 200,000.00
    consumed: 21000000,  // AED 210,000.00
    available: 45000000, // AED 450,000.00
    isOpen: true,
  },
  {
    id: "bgt-line-sec-infra-02",
    name: "Security Infrastructure Modernization",
    departmentId: "dept-digital-security",
    budget: 80000000,    // AED 800,000.00
    reserved: 10000000,
    locked: 15000000,
    consumed: 30000000,
    available: 25000000, // AED 250,000.00
    isOpen: true,
  },
  {
    id: "bgt-line-cloud-ops-03",
    name: "Cloud Security Operations Support",
    departmentId: "dept-digital-security",
    budget: 50000000,    // AED 500,000.00
    reserved: 5000000,
    locked: 10000000,
    consumed: 25000000,
    available: 10000000, // AED 100,000.00
    isOpen: true,
  },
];

// Grade ranges catalog in fils
export const MOCK_GRADE_RANGES_FILS: Record<string, { code: string; min: number; max: number }> = {
  "grd-g4": { code: "G4", min: 1400000, max: 1800000 }, // AED 14,000 - 18,000
  "grd-g5": { code: "G5", min: 1800000, max: 2400000 }, // AED 18,000 - 24,000
  "grd-g6": { code: "G6", min: 2500000, max: 3200000 }, // AED 25,000 - 32,000
  "grd-g7": { code: "G7", min: 3200000, max: 4200000 }, // AED 32,000 - 42,000
  "grd-g8": { code: "G8", min: 4200000, max: 5500000 }, // AED 42,000 - 55,000
};

// ============================================================================
// 1. Pure Function: deriveRequestStatus
// ============================================================================

/**
 * Derives the overall request status functionally from child line statuses.
 * Invariant: Request status is NEVER an independently assigned string.
 */
export function deriveRequestStatus(
  lines: { status: LineStatus }[]
): RequestStatus {
  if (!lines || lines.length === 0) {
    return "DRAFT";
  }

  const allDraft = lines.every((l) => l.status === "DRAFT");
  if (allDraft) {
    return "DRAFT";
  }

  const terminalStatuses = new Set<LineStatus>([
    "HR_APPROVED",
    "DECLINED",
    "WITHDRAWN",
    "REJECTED_BY_DEPT",
    "REJECTED_BY_HR",
  ]);

  const allTerminal = lines.every((l) => terminalStatuses.has(l.status));
  if (allTerminal) {
    const hasAnyApproved = lines.some((l) => l.status === "HR_APPROVED");
    return hasAnyApproved ? "COMPLETED" : "CLOSED";
  }

  return "IN_PROGRESS";
}

// ============================================================================
// 2. Pure Function: buildRoute
// ============================================================================

export interface BuildRouteOptions {
  orgUnitId?: string;
  hasSectionHead?: boolean;
  fundingRoute: FundingRouteCode;
  currentGate?: ApprovalGateType;
  approverNames?: Partial<Record<ApprovalGateType, string>>;
}

/**
 * Builds the person-level multi-stage approval chain.
 * Rules:
 * - Section Head is returned as NOT_REQUIRED when the department has no section level.
 * - UNBUDGETED funding route inserts an HR -> Finance gate after HR.
 * - Procurement is always upcoming and informational.
 */
export function buildRoute(options: BuildRouteOptions): ReapprovalRouteStep[] {
  const {
    hasSectionHead = true,
    fundingRoute,
    currentGate = "REQUESTOR",
    approverNames = {},
  } = options;

  const names: Record<ApprovalGateType, string> = {
    REQUESTOR: approverNames.REQUESTOR || "Omar Al Hashmi",
    LINE_MANAGER: approverNames.LINE_MANAGER || "Fatima Al Hashimi",
    SECTION_HEAD: approverNames.SECTION_HEAD || "Sarah Al Zarooni",
    HOD: approverNames.HOD || "Khalid Al Suwaidi",
    DEPARTMENT_HEAD: approverNames.HOD || "Khalid Al Suwaidi",
    HR: approverNames.HR || "Aisha Al Nuaimi",
    FINANCE: approverNames.FINANCE || "Hussain Al Marzooqi",
    FINANCE_INFO: approverNames.FINANCE_INFO || "Finance Operations",
    PROCUREMENT: approverNames.PROCUREMENT || "Procurement Team",
  };

  const steps: ReapprovalRouteStep[] = [
    {
      stage: "REQUESTOR",
      state: "DONE",
      user: { name: names.REQUESTOR },
      decidedAt: "2026-08-25T10:00:00Z",
      rejectionConsequence: "Releases reserved funds and closes line.",
    },
    {
      stage: "LINE_MANAGER",
      state: "UPCOMING",
      user: { name: names.LINE_MANAGER },
      decidedAt: null,
      rejectionConsequence: "Closes this line and releases reserved funds.",
    },
  ];

  if (!hasSectionHead) {
    steps.push({
      stage: "SECTION_HEAD",
      state: "NOT_REQUIRED",
      user: null,
      decidedAt: null,
      rejectionConsequence: null,
    });
  } else {
    steps.push({
      stage: "SECTION_HEAD",
      state: "UPCOMING",
      user: { name: names.SECTION_HEAD },
      decidedAt: null,
      rejectionConsequence: "Closes this line and releases reserved funds.",
    });
  }

  steps.push({
    stage: "HOD",
    state: "UPCOMING",
    user: { name: names.HOD },
    decidedAt: null,
    rejectionConsequence: "Closes this line and releases reserved funds.",
  });

  steps.push({
    stage: "HR",
    state: "UPCOMING",
    user: { name: names.HR },
    decidedAt: null,
    rejectionConsequence: "Returns this line to you for changes.",
  });

  // HR -> Finance gate branch for UNBUDGETED
  if (fundingRoute === "UNBUDGETED") {
    steps.push({
      stage: "FINANCE",
      state: "UPCOMING",
      user: { name: names.FINANCE },
      decidedAt: null,
      rejectionConsequence: "Creates new funding line or allocates reserve.",
    });
  }

  steps.push({
    stage: "PROCUREMENT",
    state: "UPCOMING",
    informational: true,
    user: null,
    decidedAt: null,
    rejectionConsequence: null,
  });

  // Calculate gate states based on currentGate
  let reachedCurrent = false;
  for (const step of steps) {
    if (step.state === "NOT_REQUIRED") continue;

    if (!reachedCurrent) {
      if (step.stage === currentGate) {
        step.state = "CURRENT";
        reachedCurrent = true;
      } else {
        step.state = "DONE";
      }
    } else {
      step.state = "UPCOMING";
    }
  }

  return steps;
}

// ============================================================================
// 2b. Pure Function: computeBudgetMeterSegments
// ============================================================================

export interface BudgetMeterSegments {
  committedPct: number;
  thisLinePct: number;
  remainingPct: number;
}

/**
 * Computes visual CSS percentage widths for the 3-part BudgetMeter.
 * Keeps money arithmetic strictly inside mock-service.ts.
 */
export function computeBudgetMeterSegments(
  committed: number,
  thisLine: number,
  available: number
): BudgetMeterSegments {
  const totalEnvelope = Math.max(1, committed + Math.max(thisLine, available));
  const committedPct = Math.min(100, (committed / totalEnvelope) * 100);
  const thisLinePct = Math.min(100 - committedPct, (thisLine / totalEnvelope) * 100);
  const remainingPct = Math.max(0, 100 - committedPct - thisLinePct);
  return { committedPct, thisLinePct, remainingPct };
}

// ============================================================================
// 3. Pure Function: previewLine
// ============================================================================

/**
 * Calculates budget status, suggestions, and routes for a line item in real-time.
 * Strictly adheres to Requirement 1 (positive shortfall) and Requirement 3 (flag overruns).
 */
export function previewLine(
  params: PreviewLineParams,
  budgetLines: MockBudgetLineBalance[] = DEFAULT_MOCK_BUDGET_LINES
): LinePreviewResult {
  const {
    deploymentId,
    designationId,
    gradeId = "grd-g6",
    positions = 1,
    start,
    end,
    fundingRoute,
    budgetLineId,
    estimate = 0,
    otherLinesOnSameBudgetLine = 0,
  } = params;

  // 1. Resolve Available Budget
  let committed = 0;
  let available = 0;

  if (fundingRoute === "UNBUDGETED") {
    // Unbudgeted ignores any budgetLineId and draws no current funds
    committed = 0;
    available = 0;
  } else {
    const selectedLine = budgetLines.find((b) => b.id === budgetLineId && b.isOpen);
    if (selectedLine) {
      committed = selectedLine.reserved + selectedLine.locked + selectedLine.consumed + otherLinesOnSameBudgetLine;
      available = Math.max(0, selectedLine.budget - committed);
    }
  }

  // 2. Budget Overrun Calculation (Requirement 1 & 3)
  const thisLine = estimate;
  let over = false;
  let overBy = 0;

  if (fundingRoute !== "UNBUDGETED" && budgetLineId) {
    if (thisLine > available) {
      over = true;
      overBy = thisLine - available; // ALWAYS POSITIVE shortfall
    }
  }

  // 3. Suggested Estimate Calculation
  // PLACEHOLDER: ((min + max) / 2) x positions x durationMonths
  const gradeRange = MOCK_GRADE_RANGES_FILS[gradeId] || { min: 2500000, max: 3200000 };
  const avgMonthlyRate = Math.round((gradeRange.min + gradeRange.max) / 2);

  // Compute duration in months from start/end
  let months = 12;
  if (start && end) {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const diffMonths = (endDate.getFullYear() - startDate.getFullYear()) * 12 + (endDate.getMonth() - startDate.getMonth());
    months = Math.max(1, diffMonths || 12);
  }

  // PLACEHOLDER suggested estimate formula per spec §3.4
  const suggestedEstimate = avgMonthlyRate * Math.max(1, positions) * months;

  // 4. Suggested Budget Line: Open line with the highest available balance
  const openDeptLines = budgetLines.filter((b) => b.isOpen);
  openDeptLines.sort((a, b) => b.available - a.available);
  const suggestedBudgetLineId = openDeptLines[0]?.id;

  // 5. Valid Grades catalog
  const validGrades = Object.keys(MOCK_GRADE_RANGES_FILS);

  // 6. Approval Route Preview
  const route = buildRoute({
    fundingRoute,
    currentGate: "REQUESTOR",
  });

  // 7. Completeness validation
  const missing: string[] = [];
  if (!deploymentId) missing.push("deployment");
  if (!gradeId) missing.push("grade");
  if (!positions || positions < 1) missing.push("positions");
  if (!start) missing.push("start");
  if (!end) missing.push("end");
  if (!fundingRoute) missing.push("fundingRoute");
  if (fundingRoute !== "UNBUDGETED" && !budgetLineId) missing.push("budgetLineId");

  return {
    suggestions: {
      gradeId,
      estimate: suggestedEstimate,
      budgetLineId: suggestedBudgetLineId,
    },
    validGrades,
    budget: {
      committed,
      thisLine,
      available,
      over,
      overBy,
    },
    route,
    complete: missing.length === 0,
    missing,
  };
}

// ============================================================================
// 4. Pure Function: canAct
// ============================================================================

/**
 * Evaluates whether a given persona role can take a specific action on a line.
 * Replaces hardcoded string matches with authoritative authorization gating.
 */
export function canAct(
  personaRole: string,
  line: { status: LineStatus; waitingOn?: { role?: string } | null },
  action: string
): boolean {
  const normRole = personaRole
    .replace(/([a-z])([A-Z])/g, "$1_$2")
    .toUpperCase()
    .replace(/\s+/g, "_");
  const act = action.toUpperCase();

  // Requestor actions
  if (normRole === "REQUESTOR") {
    if (act === "EDIT" || act === "SAVE_DRAFT" || act === "SUBMIT") {
      return (
        line.status === "DRAFT" ||
        line.status === "SENT_BACK" ||
        line.status === "RETURNED_BY_DEPT" ||
        line.status === "RETURNED_BY_HR"
      );
    }
    if (act === "WITHDRAW") {
      return (
        line.status !== "HR_APPROVED" &&
        line.status !== "DECLINED" &&
        line.status !== "WITHDRAWN"
      );
    }
    if (act === "FILL_POSITIONS" || act === "SEND_TO_HR") {
      return line.status === "DEPT_APPROVED" || line.status === "POSITIONS_PENDING";
    }
    if (act === "VIEW") return true;
    return false;
  }

  // Line Manager actions
  if (normRole === "LINE_MANAGER") {
    if (act === "APPROVE" || act === "SEND_BACK" || act === "DECLINE") {
      return line.status === "PENDING_LM";
    }
    return act === "VIEW";
  }

  // Section Head actions
  if (normRole === "SECTION_HEAD") {
    if (act === "APPROVE" || act === "SEND_BACK" || act === "DECLINE") {
      return line.status === "PENDING_SECTION_HEAD";
    }
    return act === "VIEW";
  }

  // Department Head (HOD) actions
  if (normRole === "HOD" || normRole === "DEPARTMENT_HEAD") {
    if (act === "APPROVE" || act === "SEND_BACK" || act === "DECLINE") {
      return (
        line.status === "PENDING_HOD" ||
        line.status === "PENDING_DEPT_APPROVAL"
      );
    }
    return act === "VIEW";
  }

  // HR Reviewer actions
  if (normRole === "HR" || normRole === "HR_REVIEWER") {
    if (act === "APPROVE" || act === "SEND_BACK" || act === "DECLINE") {
      return (
        line.status === "PENDING_HR" ||
        line.status === "PENDING_HR_APPROVAL"
      );
    }
    return act === "VIEW";
  }

  // Finance actions
  if (normRole === "FINANCE") {
    if (act === "APPROVE" || act === "DECLINE") {
      return line.status === "PENDING_FINANCE";
    }
    return act === "VIEW";
  }

  // Super Admin can inspect everything
  if (normRole === "SUPER_ADMIN" || normRole === "ADMIN") {
    return true;
  }

  return act === "VIEW";
}

// ============================================================================
// 5. Pure Function: positionsComplete
// ============================================================================

/**
 * Checks whether all position cards for a line have mandatory details filled.
 * Prerequisite for dispatching line from DEPT_APPROVED to PENDING_HR.
 */
export function positionsComplete(positions?: RequisitionPosition[]): boolean {
  if (!positions || positions.length === 0) {
    return false;
  }

  return positions.every((p) => {
    const hasManager = Boolean(p.reportingManagerId || p.reportingManagerName);
    const hasLocation = Boolean(p.workLocation?.code || p.workLocation?.label);
    const hasFunding = Boolean(p.fundingAmount && p.fundingAmount > 0);
    return hasManager && hasLocation && hasFunding && p.isComplete === true;
  });
}

// ============================================================================
// 6. Pure Function: createPositionsOnHodApproval
// ============================================================================

/**
 * Spawns N position rows when HOD approves a line item.
 * Requirement 8: Positions are created strictly server-side on HOD approval.
 */
export function createPositionsOnHodApproval(
  lineId: string,
  numberOfPositions: number,
  defaults: Partial<RequisitionPosition> = {}
): RequisitionPosition[] {
  const count = Math.max(1, numberOfPositions);
  const positions: RequisitionPosition[] = [];

  for (let i = 1; i <= count; i++) {
    positions.push({
      positionId: `pos-${lineId}-${i}`,
      lineId,
      positionNo: i,
      reportingManagerId: defaults.reportingManagerId || "usr-fatima",
      reportingManagerName: defaults.reportingManagerName || "Fatima Al Hashimi",
      expectedStart: defaults.expectedStart || "2026-09-01",
      workLocation: defaults.workLocation || { code: "DIEZ_HQ", label: "DIEZ premises" },
      fundingBudgetLineId: defaults.fundingBudgetLineId || "bgt-line-cs-01",
      fundingAmount: defaults.fundingAmount || 31000000,
      attachmentIds: defaults.attachmentIds || [],
      attachments: defaults.attachments || [],
      details: defaults.details || {
        workLocation: "DIEZ premises",
        salaryMin: 2500000,
        salaryMax: 3200000,
      },
      roleFunding: defaults.roleFunding || {
        roleTitle: "Cybersecurity Specialist",
        allocations: [{ budgetLineId: "bgt-line-cs-01", amount: 31000000 }],
      },
      isComplete: false,
      sourcingStatus: "OPEN",
    });
  }

  return positions;
}
