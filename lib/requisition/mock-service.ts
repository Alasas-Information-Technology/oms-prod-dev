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

// Seeded catalog of all departmental budget lines used by demo dataset (in fils)
export const ALL_MOCK_BUDGET_LINES: MockBudgetLineBalance[] = [
  ...DEFAULT_MOCK_BUDGET_LINES,
  {
    id: "bgt-line-dept-digital-security-01",
    name: "Digital Security Operational Budget",
    departmentId: "dept-digital-security",
    budget: 500000000,    // AED 5,000,000.00
    reserved: 100000000,  // AED 1,000,000.00 (in approval)
    locked: 100000000,    // AED 1,000,000.00
    consumed: 100000000,  // AED 1,000,000.00
    available: 200000000, // AED 2,000,000.00 (budget - reserved - locked - consumed)
    isOpen: true,
  },
  {
    id: "bgt-line-dept-procurement-01",
    name: "Procurement & Logistics Operational Budget",
    departmentId: "dept-procurement",
    budget: 400000000,    // AED 4,000,000.00
    reserved: 80000000,   // AED 800,000.00
    locked: 70000000,     // AED 700,000.00
    consumed: 100000000,  // AED 1,000,000.00
    available: 150000000, // AED 1,500,000.00
    isOpen: true,
  },
  {
    id: "bgt-line-dept-hr-01",
    name: "Human Resources Operational Budget",
    departmentId: "dept-hr",
    budget: 350000000,    // AED 3,500,000.00
    reserved: 60000000,   // AED 600,000.00
    locked: 50000000,     // AED 500,000.00
    consumed: 90000000,   // AED 900,000.00
    available: 150000000, // AED 1,500,000.00
    isOpen: true,
  },
  {
    id: "bgt-line-dept-data-mgmt-01",
    name: "Data Management Operational Budget",
    departmentId: "dept-data-mgmt",
    budget: 450000000,    // AED 4,500,000.00
    reserved: 90000000,   // AED 900,000.00
    locked: 80000000,     // AED 800,000.00
    consumed: 110000000,  // AED 1,100,000.00
    available: 170000000, // AED 1,700,000.00
    isOpen: true,
  },
  {
    id: "bgt-line-dept-no-section-01",
    name: "Special Projects Operational Budget",
    departmentId: "dept-no-section",
    budget: 300000000,    // AED 3,000,000.00
    reserved: 50000000,   // AED 500,000.00
    locked: 60000000,     // AED 600,000.00
    consumed: 70000000,   // AED 700,000.00
    available: 120000000, // AED 1,200,000.00
    isOpen: true,
  },
  {
    id: "bgt-line-dept-facilities-01",
    name: "Facilities Management Operational Budget",
    departmentId: "dept-facilities",
    budget: 400000000,    // AED 4,000,000.00
    reserved: 70000000,   // AED 700,000.00
    locked: 60000000,     // AED 600,000.00
    consumed: 110000000,  // AED 1,100,000.00
    available: 160000000, // AED 1,600,000.00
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
  requestorOrgUnitIsSection?: boolean;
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
    requestorOrgUnitIsSection = false,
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

  if (!requestorOrgUnitIsSection) {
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
    label: "Next: Procurement",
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

  // 4.5 Handed over lock: Edit, Withdraw, and position actions are never allowed on HR_APPROVED lines
  if (
    line.status === "HR_APPROVED" &&
    (act === "EDIT" || act === "WITHDRAW" || act === "FILL_POSITIONS" || act === "SEND_TO_HR")
  ) {
    return false;
  }

  // Requestor and Delegate actions
  if (normRole === "REQUESTOR" || normRole === "DELEGATE") {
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

export function extractMaterialValue(obj: any, field: string): any {
  if (!obj) return undefined;
  switch (field) {
    case "grade":
    case "gradeId":
      return obj.grade?.id || obj.grade?.code || obj.gradeId || obj.grade;
    case "positions":
    case "numberOfPositions":
      return obj.numberOfPositions ?? obj.positions ?? obj.commercials?.numberOfPeople;
    case "estimate":
      return obj.budget?.estimate ?? obj.commercials?.estimatedMonthlyRate ?? obj.estimate;
    case "budget":
      return obj.budget?.estimate ?? obj.commercials?.estimatedMonthlyRate ?? obj.budget;
    case "budgetLineId":
      return obj.budget?.lineId ?? obj.commercials?.budgetLineId ?? obj.budgetLineId;
    case "fundingRoute":
      return typeof obj.fundingRoute === "object" ? obj.fundingRoute?.code : obj.fundingRoute;
    case "start":
      return obj.engagement?.start || obj.assignment?.expectedStartDate || obj.start;
    case "end":
      return obj.engagement?.end || obj.end;
    case "engagement":
    case "period":
      return obj.engagement ? `${obj.engagement.start}-${obj.engagement.end}-${obj.engagement.months}` : (obj.assignment?.durationMonths ?? obj.period);
    case "deployment":
    case "deploymentModel":
    case "deploymentId":
      return obj.deployment?.id || obj.deployment?.name || obj.deploymentId || obj.deployment;
    case "designation":
    case "designationId":
      return obj.designation?.id || obj.designationId || obj.designation?.name || obj.designation;
    case "tier":
    case "tierId":
      return obj.tier?.id || obj.tier?.code || obj.tierId || obj.tier;
    case "department":
      return obj.assignment?.departmentOrgUnitId || obj.departmentId || obj.department;
    default:
      return obj[field];
  }
}

export function formatMaterialFieldLabel(field: string): string {
  switch (field) {
    case "grade":
    case "gradeId":
      return "Grade";
    case "positions":
    case "numberOfPositions":
      return "Positions";
    case "estimate":
    case "budget":
      return "Budget";
    case "budgetLineId":
      return "Budget line";
    case "fundingRoute":
      return "Funding route";
    case "start":
    case "end":
    case "engagement":
    case "period":
      return "Period";
    case "deployment":
    case "deploymentModel":
      return "Deployment model";
    case "designation":
    case "designationId":
      return "Designation";
    case "tier":
    case "tierId":
      return "Tier";
    case "department":
      return "Department";
    default:
      return field.charAt(0).toUpperCase() + field.slice(1);
  }
}

export function isMaterialChange(
  before: any,
  after: any,
  materialFields: string[]
): boolean {
  return getChangedMaterialFields(before, after, materialFields).length > 0;
}

export function getChangedMaterialFields(
  before: any,
  after: any,
  materialFields: string[]
): string[] {
  const changed: string[] = [];
  for (const field of materialFields) {
    const valBefore = extractMaterialValue(before, field);
    const valAfter = extractMaterialValue(after, field);
    if (JSON.stringify(valBefore) !== JSON.stringify(valAfter)) {
      changed.push(field);
    }
  }
  return Array.from(new Set(changed));
}

export function resendLine(
  line: any,
  originalSnapshot: any,
  materialFields: string[]
): {
  resendType: "TO_HR" | "RESTART_APPROVAL";
  changedFields: string[];
  updatedLine: any;
} {
  const changed = getChangedMaterialFields(originalSnapshot, line, materialFields);
  const isMaterial = changed.length > 0;
  const updated = JSON.parse(JSON.stringify(line));

  if (isMaterial) {
    // Restarts at Line Manager, discards positions per 4.4
    updated.status = "PENDING_LM";
    updated.waitingOn = { name: "Fatima Al Hashimi", role: "Line Manager" };
    updated.positions = []; // Discard positions
    updated.resendNote = "Resent after changes";
    if (updated.route) {
      updated.route = updated.route.map((step: any) => {
        if (step.stage === "REQUESTOR") return { ...step, state: "DONE" };
        if (step.stage === "LINE_MANAGER") return { ...step, state: "CURRENT" };
        if (step.state !== "NOT_REQUIRED") return { ...step, state: "UPCOMING" };
        return step;
      });
    }
    return {
      resendType: "RESTART_APPROVAL",
      changedFields: changed,
      updatedLine: updated,
    };
  } else {
    // Resend to HR directly without repeating dept approvals
    updated.status = "PENDING_HR";
    updated.waitingOn = { name: "Aisha Al Nuaimi", role: "HR Reviewer" };
    updated.resendNote = "Resent, no material changes";
    if (updated.route) {
      updated.route = updated.route.map((step: any) => {
        if (step.stage === "HR") return { ...step, state: "CURRENT" };
        if (step.stage === "PROCUREMENT" || step.stage === "FINANCE") return { ...step, state: "UPCOMING" };
        if (step.state !== "NOT_REQUIRED") return { ...step, state: "DONE" };
        return step;
      });
    }
    return {
      resendType: "TO_HR",
      changedFields: [],
      updatedLine: updated,
    };
  }
}

// ============================================================================
// 8. Pure Function: SLA Calculations (daysLeft, severity)
// ============================================================================

export function daysLeft(
  line: any,
  settings: { autoCloseDays?: number; clockStartsFrom?: string } = { autoCloseDays: 30, clockStartsFrom: "SUBMITTED" }
): number | null {
  if (!line) return null;
  const now = Date.now();
  if (line.deadline?.closesAt) {
    const closes = new Date(line.deadline.closesAt).getTime();
    return Math.max(0, Math.ceil((closes - now) / (1000 * 60 * 60 * 24)));
  }
  if (!line.lastActionAt) return null;
  const lastAction = new Date(line.lastActionAt).getTime();
  const autoClose = settings?.autoCloseDays ?? 30;
  const elapsedDays = Math.floor((now - lastAction) / (1000 * 60 * 60 * 24));
  return Math.max(0, autoClose - elapsedDays);
}

export function severity(
  line: any,
  settings: { autoCloseDays?: number; amberDays?: number; redDays?: number; clockStartsFrom?: string } = { autoCloseDays: 30, amberDays: 7, redDays: 3, clockStartsFrom: "SUBMITTED" }
): "NEUTRAL" | "AMBER" | "RED" | null {
  const dLeft = daysLeft(line, settings);
  if (dLeft === null) return null;
  const red = settings?.redDays ?? 3;
  const amber = settings?.amberDays ?? 7;
  if (dLeft <= red) return "RED";
  if (dLeft <= amber) return "AMBER";
  return "NEUTRAL";
}

// ============================================================================
// 9. Pure Function: summarize (Spec 5.1a)
// ============================================================================

export function summarize(
  filteredItems: any[],
  persona: string,
  settings: any
) {
  const summary = {
    requests: filteredItems.length,
    ofTotal: filteredItems.length, // Typically would pass total requests separately if paging
    positions: { requested: 0, filled: 0 },
    estimatedBudget: 0,
    overBudget: { lines: 0, overByTotal: 0 },
    attention: { forMe: 0, closingSoon: 0 },
    byStatus: [
      { group: "DRAFT", label: "Draft", count: 0 },
      { group: "WITH_APPROVERS", label: "With approvers", count: 0 },
      { group: "WITH_HR", label: "With HR", count: 0 },
      { group: "SENT_BACK", label: "Sent back", count: 0 },
      { group: "HANDED_OVER", label: "Handed over", count: 0 },
    ],
  };

  const statusMap: Record<string, number> = {
    DRAFT: 0, WITH_APPROVERS: 1, WITH_HR: 2, SENT_BACK: 3, HANDED_OVER: 4
  };

  for (const item of filteredItems) {
    if (item.totals) {
      summary.positions.requested += item.totals.positions || 0;
      summary.positions.filled += item.totals.positionsFilled || 0;
      summary.estimatedBudget += item.totals.estimatedBudget || 0;
    }

    // Process lines for overBudget and attention
    const lines = item.lines || [];
    for (const line of lines) {
      if (line.budget?.over) {
        summary.overBudget.lines += 1;
        summary.overBudget.overByTotal += line.budget.overBy || 0;
      }
      if (line.waitingOn?.role === persona) {
        summary.attention.forMe += 1;
      }
      
      const sev = severity(line, settings);
      if (sev === "RED" || sev === "AMBER") {
        summary.attention.closingSoon += 1;
      }

      // Map line status to group
      const s = line.status?.code || line.status;
      if (s === "DRAFT") {
        summary.byStatus[0].count += 1;
      } else if (s === "PENDING_HR" || s === "PENDING_HR_APPROVAL" || s === "POSITIONS_PENDING") {
        summary.byStatus[2].count += 1;
      } else if (s === "SENT_BACK" || s === "RETURNED_BY_DEPT" || s === "RETURNED_BY_HR") {
        summary.byStatus[3].count += 1;
      } else if (s === "HR_APPROVED") {
        summary.byStatus[4].count += 1;
      } else {
        summary.byStatus[1].count += 1;
      }
    }
  }

  return summary;
}



export type ListTabStatus = "requireAction" | "inProcess" | "approved" | "rejected";

export function deriveListStatus(request: RequisitionDetail): ListTabStatus {
  if (!request.lines || request.lines.length === 0) return "inProcess";

  const hasSentBack = request.lines.some(l => l.status === "SENT_BACK" || l.status === "RETURNED_BY_DEPT" || l.status === "RETURNED_BY_HR");
  if (hasSentBack) return "requireAction";

  // Check if every remaining line is Handed over (HR_APPROVED). Declined/Withdrawn lines are ignored.
  const activeLines = request.lines.filter(l => l.status !== "DECLINED" && l.status !== "REJECTED_BY_DEPT" && l.status !== "REJECTED_BY_HR" && l.status !== "WITHDRAWN");
  
  if (activeLines.length > 0 && activeLines.every(l => l.status === "HR_APPROVED")) {
    return "approved";
  }

  // If every line is Declined, Withdrawn
  if (request.lines.every(l => l.status === "DECLINED" || l.status === "REJECTED_BY_DEPT" || l.status === "REJECTED_BY_HR" || l.status === "WITHDRAWN")) {
    return "rejected";
  }

  return "inProcess";
}

// ============================================================================
// Unified Position & Budget Calculation Helpers
// ============================================================================

export function countPositions(r: RequisitionDetail | RequisitionLine | any): { requested: number; filled: number } {
  if (!r) return { requested: 0, filled: 0 };

  // If r is a line (does not have lines array, and has line attributes)
  if (!Array.isArray(r.lines)) {
    const l = r as RequisitionLine;
    const requested =
      (typeof (l as any).resources === "number" && (l as any).resources > 0 ? (l as any).resources : undefined) ??
      l.commercials?.numberOfPeople ??
      l.numberOfPositions ??
      1;
    let filled = 0;
    if (l.positions && l.positions.length > 0) {
      filled = l.positions.filter(p => 
        p.sourcingStatus === "PLACED" || (p as any).status === "FILLED" || (p as any).status === "ONBOARDED" || (p as any).status === "OFFER_ACCEPTED" || (p as any).status === "ACTIVE"
      ).length;
    }
    if (filled === 0 && l.status === "HR_APPROVED") {
      filled = requested;
    }
    return { requested, filled };
  }

  // If r is a RequisitionDetail
  const req = r as RequisitionDetail;
  let requested = 0;
  let filled = 0;

  if (Array.isArray(req.lines) && req.lines.length > 0) {
    for (const l of req.lines) {
      if (l.status === "DECLINED" || l.status === "REJECTED_BY_DEPT" || l.status === "REJECTED_BY_HR" || l.status === "WITHDRAWN") continue;
      const pos = countPositions(l);
      requested += pos.requested;
      filled += pos.filled;
    }
  }

  if (req.totals) {
    if (requested === 0 && typeof req.totals.positions === "number") {
      requested = req.totals.positions;
    }
    if (typeof req.totals.positionsFilled === "number" && req.totals.positionsFilled > filled) {
      filled = req.totals.positionsFilled;
    }
  }

  return { requested, filled };
}

export function getRequestAmount(r: RequisitionDetail): number {
  if (!r) return 0;
  let est = 0;
  for (const l of r.lines || []) {
    if (l.status === "DECLINED" || l.status === "REJECTED_BY_DEPT" || l.status === "REJECTED_BY_HR" || l.status === "WITHDRAWN") continue;
    est += l.budget?.estimate || 0;
  }
  if (est === 0 && r.totals?.estimatedBudget) {
    est = r.totals.estimatedBudget;
  }
  return est;
}

export function isRequestOverBudget(r: RequisitionDetail): boolean {
  if (!r) return false;
  if (r.totals && r.totals.overBudgetLines > 0) return true;
  return (r.lines || []).some(l => 
    l.status !== "DECLINED" && l.status !== "REJECTED_BY_DEPT" && l.status !== "REJECTED_BY_HR" && l.status !== "WITHDRAWN" && Boolean(l.budget?.over)
  );
}

export function computeKpis(requests: RequisitionDetail[], budgetLines?: any[]) {
  const reqCount = requests.length;
  if (reqCount === 0) {
    return {
      requisitions: { count: 0, overBudget: 0 },
      budgetConsumed: { amount: 0, allocated: 0 },
      resources: { requested: 0, filled: 0 },
      averageSalary: { amount: 0, per: "MONTH" as const }
    };
  }

  let overBudgetReqs = 0;
  let totalRequested = 0;
  let totalFilled = 0;
  let salarySum = 0;
  let salaryCount = 0;

  for (const r of requests) {
    const pos = countPositions(r);
    totalRequested += pos.requested;
    totalFilled += pos.filled;

    if (isRequestOverBudget(r)) {
      overBudgetReqs++;
    }

    for (const l of r.lines || []) {
      if (l.status === "DECLINED" || l.status === "REJECTED_BY_DEPT" || l.status === "REJECTED_BY_HR" || l.status === "WITHDRAWN") continue;
      const numPos = l.commercials?.numberOfPeople || l.numberOfPositions || 1;
      if (l.grade?.minSalary && l.grade?.maxSalary) {
        const mid = (l.grade.minSalary + l.grade.maxSalary) / 2;
        salarySum += mid * numPos;
        salaryCount += numPos;
      }
    }
  }

  // Budget calculations
  let linesToAggregate: any[] = [];
  if (budgetLines && budgetLines.length > 0) {
    linesToAggregate = budgetLines;
  } else {
    // Collect from ALL_MOCK_BUDGET_LINES for the requests in scope
    const reqBudgetLineIds = new Set<string>();
    const reqDeptIds = new Set<string>();
    for (const r of requests) {
      if (r.role?.orgUnit?.id) reqDeptIds.add(r.role.orgUnit.id);
      for (const l of r.lines || []) {
        if (l.budget?.lineId) reqBudgetLineIds.add(l.budget.lineId);
        if (l.commercials?.budgetLineId) reqBudgetLineIds.add(l.commercials.budgetLineId);
      }
    }
    const matched = ALL_MOCK_BUDGET_LINES.filter(b => reqBudgetLineIds.has(b.id) || reqDeptIds.has(b.departmentId));
    linesToAggregate = matched.length > 0 ? matched : ALL_MOCK_BUDGET_LINES;
  }

  const totalAllocated = linesToAggregate.reduce((acc, b) => acc + (b.budget || 0), 0);
  const totalConsumed = linesToAggregate.reduce((acc, b) => acc + (b.consumed || 0) + (b.locked || 0), 0);

  return {
    requisitions: { count: reqCount, overBudget: overBudgetReqs },
    budgetConsumed: { amount: totalConsumed, allocated: totalAllocated },
    resources: { requested: totalRequested, filled: totalFilled },
    averageSalary: { amount: salaryCount > 0 ? Math.round(salarySum / salaryCount) : 0, per: "MONTH" as const }
  };
}

export function requestSummary(
  request: RequisitionDetail, 
  budgetLines?: any[],
  personaRole?: string,
  personaId?: string
) {
  const tab = deriveListStatus(request);
  
  let tabLabel = "In process";
  if (tab === "requireAction") tabLabel = "Require action";
  if (tab === "approved") tabLabel = "Approved";
  if (tab === "rejected") tabLabel = "Rejected";

  const pos = countPositions(request);
  const totalEst = getRequestAmount(request);
  const isOver = isRequestOverBudget(request);

  let minBudget = 0;
  let maxBudget = 0;
  const designations: {
    code: string;
    name: string;
    salaryMin: number;
    salaryMax: number;
    positions: number;
  }[] = [];

  const relatedBudgetIds = new Set<string>();
  let hasUnbudgetedLine = false;

  for (const l of request.lines || []) {
    if (l.status === "DECLINED" || l.status === "REJECTED_BY_DEPT" || l.status === "REJECTED_BY_HR" || l.status === "WITHDRAWN") continue;
    const lPos = countPositions(l).requested;
    
    if (l.grade?.minSalary && l.grade?.maxSalary) {
      minBudget += l.grade.minSalary * lPos;
      maxBudget += l.grade.maxSalary * lPos;
    }
    if (l.fundingRoute?.code === "UNBUDGETED") {
      hasUnbudgetedLine = true;
    }
    if (l.budget?.lineId) relatedBudgetIds.add(l.budget.lineId);
    if (l.commercials?.budgetLineId) relatedBudgetIds.add(l.commercials.budgetLineId);

    designations.push({
      code: l.designation?.code || `DSG-${l.lineNo || 1}`,
      name: l.designation?.name || "Role",
      salaryMin: l.grade?.minSalary || 0,
      salaryMax: l.grade?.maxSalary || 0,
      positions: lPos
    });
  }

  // Budget figures
  const linesToSearch = budgetLines && budgetLines.length > 0 ? budgetLines : ALL_MOCK_BUDGET_LINES;
  let budgetSummary = {
    budget: 0,
    consumed: 0,
    available: 0,
    inApproval: 0,
    over: isOver,
    isUnbudgeted: hasUnbudgetedLine && relatedBudgetIds.size === 0
  };

  if (!budgetSummary.isUnbudgeted) {
    let matchedLines = linesToSearch.filter(b => relatedBudgetIds.has(b.id));
    if (matchedLines.length === 0 && request.role?.orgUnit?.id) {
      matchedLines = linesToSearch.filter(b => b.departmentId === request.role?.orgUnit?.id);
    }
    if (matchedLines.length === 0) {
      matchedLines = [linesToSearch[0]];
    }

    for (const b of matchedLines) {
      budgetSummary.budget += b.budget || 0;
      budgetSummary.consumed += (b.consumed || 0) + (b.locked || 0);
      budgetSummary.inApproval += b.reserved || 0;
      budgetSummary.available += b.available || (b.budget - ((b.consumed || 0) + (b.locked || 0)) - (b.reserved || 0));
    }
  }

  // Route & Level calculation
  const activeLine = request.lines?.find(l => 
    l.status !== "DECLINED" && l.status !== "REJECTED_BY_DEPT" && l.status !== "REJECTED_BY_HR" && l.status !== "WITHDRAWN"
  ) || request.lines?.[0];

  const routeSteps: ReapprovalRouteStep[] = activeLine?.route && activeLine.route.length > 0 
    ? activeLine.route 
    : buildRoute({
        fundingRoute: activeLine?.fundingRoute?.code || "BUDGETED",
        requestorOrgUnitIsSection: false
      });

  const nonInfoSteps = routeSteps.filter(s => s.stage !== "PROCUREMENT" && !s.informational);
  const currentStepIdx = nonInfoSteps.findIndex(s => s.state === "CURRENT");
  const currentLevel = currentStepIdx >= 0 ? currentStepIdx + 1 : (routeSteps.every(s => s.state === "DONE") ? nonInfoSteps.length : 1);
  const totalLevels = nonInfoSteps.length || routeSteps.length || 5;

  const userCanAct = personaRole && activeLine 
    ? (canAct(personaRole, activeLine, "APPROVE") || Boolean(request.canAct)) 
    : Boolean(request.canAct);

  const primaryAction = userCanAct 
    ? { code: "REVIEW_AND_APPROVE", label: "Review and approve" }
    : request.status === "DRAFT"
    ? { code: "EDIT_DRAFT", label: "Edit draft" }
    : null;

  return {
    requestNo: request.requestNo,
    title:
      request.title ||
      (request.lines && (request.lines[0]?.designation?.name || (request.lines[0] as any)?.designationName)
        ? `${request.lines[0]?.designation?.name || (request.lines[0] as any)?.designationName}${
            request.lines.length > 1 ? " +" + (request.lines.length - 1) : ""
          }`
        : "Untitled Request"),
    status: {
      tab: tab === "requireAction" ? "REQUIRE_ACTION" : tab === "inProcess" ? "IN_PROCESS" : tab === "approved" ? "APPROVED" : "REJECTED",
      label: tabLabel,
      code: tab
    },
    level: { current: currentLevel, of: totalLevels },
    budget: budgetSummary,
    resources: pos.requested,
    resourcesFilled: pos.filled,
    designations,
    totalBudget: { min: minBudget, max: maxBudget, basis: "PER_MONTH" as const },
    estimate: totalEst,
    route: routeSteps,
    primaryAction,
    canAct: Boolean(userCanAct)
  };
}

export const DEMO_ORG_UNITS = [
  { id: "org-dafza", name: "DAFZA", type: "ORGANIZATION" },
  { id: "org-dsoa", name: "DSOA", type: "ORGANIZATION" },
  { id: "org-dcc", name: "DCC", type: "ORGANIZATION" },
  
  // DAFZA departments
  { id: "dept-digital-security", name: "Digital Security", type: "DEPARTMENT", parentId: "org-dafza" },
  { id: "dept-procurement", name: "Procurement & Logistics", type: "DEPARTMENT", parentId: "org-dafza" },

  // DSOA departments
  { id: "dept-hr", name: "Human Resources", type: "DEPARTMENT", parentId: "org-dsoa" },
  { id: "dept-data-mgmt", name: "Data Management", type: "DEPARTMENT", parentId: "org-dsoa" },

  // DCC departments
  { id: "dept-no-section", name: "Special Projects", type: "DEPARTMENT", parentId: "org-dcc" }, // Department without a section level
  { id: "dept-facilities", name: "Facilities Management", type: "DEPARTMENT", parentId: "org-dcc" },
  
  // Sections
  { id: "sec-sec-ops", name: "Security Operations", type: "SECTION", parentId: "dept-digital-security" },
  { id: "sec-sec-arch", name: "Security Architecture", type: "SECTION", parentId: "dept-digital-security" },
  { id: "sec-cargo", name: "Cargo Logistics", type: "SECTION", parentId: "dept-procurement" },
  { id: "sec-contracts", name: "Vendor Contracts", type: "SECTION", parentId: "dept-procurement" },
  { id: "sec-hr-recruitment", name: "Recruitment", type: "SECTION", parentId: "dept-hr" },
  { id: "sec-hr-talent", name: "Talent Operations", type: "SECTION", parentId: "dept-hr" },
  { id: "sec-data-gov", name: "Data Governance", type: "SECTION", parentId: "dept-data-mgmt" },
  { id: "sec-bi", name: "Business Intelligence", type: "SECTION", parentId: "dept-data-mgmt" },
  { id: "sec-prop-ops", name: "Property Operations", type: "SECTION", parentId: "dept-facilities" },
  { id: "sec-eng-serv", name: "Engineering Services", type: "SECTION", parentId: "dept-facilities" },
];

export function lookupOrgUnits(type?: string, parentId?: string) {
  let units = DEMO_ORG_UNITS;
  if (type) {
    const types = type.split("|");
    units = units.filter(u => types.includes(u.type));
  }
  if (parentId !== undefined) {
    units = units.filter(u => u.parentId === parentId);
  }
  return units;
}

// ============================================================================
// 10. Progression Helpers & decideLineApproval (RQ8 / Approvals Spec 3.6, 3.9)
// ============================================================================

export function getGateFromLineStatus(status: LineStatus | string | any): ApprovalGateType {
  const code = typeof status === "object" ? status?.code || status : status;
  switch (code) {
    case "PENDING_LM":
      return "LINE_MANAGER";
    case "PENDING_SECTION_HEAD":
      return "SECTION_HEAD";
    case "PENDING_HOD":
    case "PENDING_DEPT_APPROVAL":
      return "HOD";
    case "PENDING_HR":
    case "PENDING_HR_APPROVAL":
    case "POSITIONS_PENDING":
      return "HR";
    case "PENDING_FINANCE":
      return "FINANCE";
    default:
      return "LINE_MANAGER";
  }
}

export function isSectionHeadRequired(line: any, req?: any): boolean {
  const route = line?.route || req?.route;
  if (Array.isArray(route) && route.length > 0) {
    const shStep = route.find((s: any) => s.stage === "SECTION_HEAD");
    if (shStep) {
      return shStep.state !== "NOT_REQUIRED";
    }
  }
  if (typeof line?.requestorOrgUnitIsSection === "boolean") return line.requestorOrgUnitIsSection;
  if (typeof req?.requestorOrgUnitIsSection === "boolean") return req.requestorOrgUnitIsSection;

  const orgUnitId = req?.role?.orgUnit?.id || req?.assignment?.departmentOrgUnitId || line?.assignment?.departmentOrgUnitId;
  if (orgUnitId === "dept-no-section") return false;

  const unit = DEMO_ORG_UNITS.find((u) => u.id === orgUnitId);
  if (unit && unit.type === "DEPARTMENT") {
    const hasSections = DEMO_ORG_UNITS.some((u) => u.parentId === unit.id);
    if (!hasSections) return false;
  }
  return true;
}

export function getStageRejectionConsequence(
  route?: ReapprovalRouteStep[],
  stage?: ApprovalGateType
): string {
  if (Array.isArray(route) && route.length > 0) {
    const step = stage
      ? route.find((s) => s.stage === stage)
      : route.find((s) => s.state === "CURRENT");
    if (step?.rejectionConsequence) {
      return step.rejectionConsequence;
    }
  }
  return "Declining at any stage closes this line and releases reserved funds. Sending back returns it to you for changes.";
}

export interface DecideLineApprovalParams {
  req: RequisitionDetail;
  lineId: string;
  action: "APPROVE" | "SEND_BACK" | "DECLINE";
  comment?: string;
  idempotencyKey?: string;
  personaRole?: string;
}

export function decideLineApproval(params: DecideLineApprovalParams): {
  updatedReq: RequisitionDetail;
  updatedLine: any;
} {
  const { req, lineId, action, comment, personaRole } = params;

  // 1. Comment validation: 20-char minimum for SEND_BACK and DECLINE
  if (action === "SEND_BACK" || action === "DECLINE") {
    if (!comment || comment.trim().length < 20) {
      throw new Error("Comment must be at least 20 characters");
    }
  }

  const updatedReq: RequisitionDetail = JSON.parse(JSON.stringify(req));
  const lineIdx = updatedReq.lines.findIndex((l) => l.lineId === lineId);
  if (lineIdx < 0) {
    throw new Error(`Line ${lineId} not found in requisition`);
  }

  const line = updatedReq.lines[lineIdx];
  const currentGate = getGateFromLineStatus(line.status);
  const nowIso = new Date().toISOString();

  // Ensure line.route exists
  const hasSection = isSectionHeadRequired(line, updatedReq);
  const fundingCode = typeof line.fundingRoute === "object" ? line.fundingRoute?.code : line.fundingRoute;
  const isUnbudgeted = fundingCode === "UNBUDGETED" || line.budget?.lineName === "Unbudgeted";

  if (!line.route || !Array.isArray(line.route) || line.route.length === 0) {
    line.route = buildRoute({
      fundingRoute: isUnbudgeted ? "UNBUDGETED" : "BUDGETED",
      requestorOrgUnitIsSection: hasSection,
      currentGate,
    });
  }

  const prevStatus = line.status;

  if (action === "APPROVE") {
    if (currentGate === "LINE_MANAGER") {
      if (hasSection) {
        line.status = "PENDING_SECTION_HEAD";
        line.waitingOn = { name: "Sarah Al Zarooni", role: "Section Head" };
      } else {
        line.status = "PENDING_HOD";
        line.waitingOn = { name: "Khalid Al Suwaidi", role: "Department Head" };
      }
    } else if (currentGate === "SECTION_HEAD") {
      line.status = "PENDING_HOD";
      line.waitingOn = { name: "Khalid Al Suwaidi", role: "Department Head" };
    } else if (currentGate === "HOD") {
      line.status = "DEPT_APPROVED";
      line.waitingOn = { name: updatedReq.requestorName || "Requestor", role: "Requestor" };
      // After HOD approves, create positions via createPositionsOnHodApproval
      const numPos = line.numberOfPositions || line.commercials?.numberOfPeople || 1;
      line.positions = createPositionsOnHodApproval(line.lineId || lineId, numPos);
    } else if (currentGate === "HR") {
      if (isUnbudgeted) {
        line.status = "PENDING_FINANCE";
        line.waitingOn = { name: "Hussain Al Marzooqi", role: "Finance" };
      } else {
        line.status = "HR_APPROVED";
        line.waitingOn = null;
        line.allowedActions = ["VIEW"];
      }
    } else if (currentGate === "FINANCE") {
      line.status = "HR_APPROVED";
      line.waitingOn = null;
      line.allowedActions = ["VIEW"];
    }

    // Update route steps
    const newCurrentGate = getGateFromLineStatus(line.status);
    line.route = line.route.map((step: ReapprovalRouteStep) => {
      if (step.stage === currentGate) {
        return { ...step, state: "DONE", decidedAt: nowIso };
      }
      if (step.stage === "SECTION_HEAD" && !hasSection) {
        return { ...step, state: "NOT_REQUIRED" };
      }
      if (line.status === "HR_APPROVED") {
        if (step.stage !== "PROCUREMENT" && step.state !== "NOT_REQUIRED") {
          return { ...step, state: "DONE" };
        }
      } else if (step.stage === newCurrentGate) {
        return { ...step, state: "CURRENT" };
      }
      return step;
    });

  } else if (action === "SEND_BACK") {
    line.status = "SENT_BACK";
    line.sentBackReason = comment || "Returned for changes";
    line.waitingOn = { name: updatedReq.requestorName || "Requestor", role: "Requestor" };
    line.route = line.route.map((step: ReapprovalRouteStep) => {
      if (step.stage === currentGate) {
        return { ...step, state: "UPCOMING" };
      }
      return step;
    });

  } else if (action === "DECLINE") {
    line.status = "DECLINED";
    line.waitingOn = null;
    if (line.budget) {
      line.budget.committed = Math.max(0, (line.budget.committed || 0) - (line.budget.estimate || 0));
      line.budget.available = (line.budget.available || 0) + (line.budget.estimate || 0);
      line.budget.over = false;
      line.budget.overBy = 0;
    }
    line.route = line.route.map((step: ReapprovalRouteStep) => {
      if (step.stage === currentGate) {
        return { ...step, state: "REJECTED" as any, decidedAt: nowIso };
      }
      return step;
    });
  }

  // Record audit history conforming to StatusEvent
  if (!line.history) line.history = [];
  line.history.push({
    id: `hist-${Date.now()}`,
    lineNo: line.lineNo,
    from: prevStatus,
    to: line.status,
    byName: personaRole || currentGate,
    byRole: personaRole || currentGate,
    actor: personaRole || currentGate,
    role: personaRole || currentGate,
    comment: comment || undefined,
    at: nowIso,
    timestamp: nowIso,
  });

  // Re-derive overall request status
  updatedReq.status = deriveRequestStatus(updatedReq.lines);

  return { updatedReq, updatedLine: line };
}

// ============================================================================
// 11. Send to HR (Positions Tab & Drawer - Spec 3.8, 4.2, 4.5)
// ============================================================================

export {
  isPositionComplete,
  formatPositionsMissingMessage,
  copyToAllPositions,
  canSendLineToHR,
} from "./positions-logic";

import { canSendLineToHR } from "./positions-logic";

export interface SendLineToHrParams {
  req: RequisitionDetail;
  lineId: string;
  idempotencyKey?: string;
  personaRole?: string;
}

/**
 * Dispatches a line from DEPT_APPROVED / POSITIONS_PENDING to With HR (PENDING_HR).
 * Gated strictly by positionsComplete / canSendLineToHR.
 * Rejects if line is locked (HR_APPROVED).
 */
export function sendLineToHr(params: SendLineToHrParams): {
  updatedReq: RequisitionDetail;
  updatedLine: RequisitionLine;
} {
  const { req, lineId, personaRole } = params;
  const lineIdx = req.lines.findIndex((l) => l.lineId === lineId);
  if (lineIdx < 0) {
    throw new Error(`Line ${lineId} not found in requisition ${req.requestId || req.id}`);
  }

  const line = req.lines[lineIdx];

  // 1. Handed over lock (4.5): Locked lines cannot be edited or sent to HR
  if (line.status === "HR_APPROVED") {
    const err = new Error("REQUISITION_LINE_LOCKED: Line has already been approved and handed over by HR. Changes are not permitted.");
    (err as any).code = "REQUISITION_LINE_LOCKED";
    throw err;
  }

  // 2. Completeness gate: positions must be complete
  const positions = line.positions || [];
  const gateCheck = canSendLineToHR(positions);
  if (!gateCheck.canSend) {
    const err = new Error(gateCheck.message || "REQUISITION_POSITIONS_INCOMPLETE: Positions are incomplete");
    (err as any).code = "REQUISITION_POSITIONS_INCOMPLETE";
    throw err;
  }

  const nowIso = new Date().toISOString();

  // 3. Mark positions isComplete = true
  const updatedPositions = positions.map((p) => ({
    ...p,
    isComplete: true,
  }));

  // 4. Advance line to PENDING_HR ("With HR")
  const updatedLine: RequisitionLine = {
    ...line,
    status: "PENDING_HR",
    waitingOn: { name: "Aisha Al Nuaimi", role: "HR Reviewer" },
    allowedActions: ["VIEW"],
    positions: updatedPositions,
  };

  // 5. Update route: HR becomes CURRENT, preceding approval steps become DONE
  if (updatedLine.route && Array.isArray(updatedLine.route)) {
    updatedLine.route = updatedLine.route.map((step: ReapprovalRouteStep) => {
      if (
        step.stage === "LINE_MANAGER" ||
        step.stage === "SECTION_HEAD" ||
        step.stage === "HOD" ||
        step.stage === "DEPARTMENT_HEAD"
      ) {
        return { ...step, state: "DONE" as any };
      }
      if (step.stage === "HR") {
        return { ...step, state: "CURRENT" as any };
      }
      return step;
    });
  }

  // 6. Record audit history
  if (!updatedLine.history) updatedLine.history = [];
  updatedLine.history.push({
    id: `hist-${Date.now()}`,
    lineNo: line.lineNo,
    from: line.status,
    to: "PENDING_HR",
    byName: personaRole || req.requestorName || "Requestor",
    byRole: personaRole || "Requestor",
    actor: personaRole || "Requestor",
    role: personaRole || "Requestor",
    comment: "All position details completed. Sent to HR for review.",
    at: nowIso,
    timestamp: nowIso,
  });

  // 7. Update requisition
  const updatedReq: RequisitionDetail = {
    ...req,
    lines: req.lines.map((l, idx) => (idx === lineIdx ? updatedLine : l)),
  };
  updatedReq.status = deriveRequestStatus(updatedReq.lines);

  return { updatedReq, updatedLine };
}

// ============================================================================
// Unified Requisition Lookup & Permission Functions (RQ7F)
// ============================================================================

/**
 * Canonical unified lookup function for requisitions.
 * Matches by internal id, requestId, or human requestNo (case-insensitive & trimmed).
 * Used uniformly across list links, summary pane, detail page, approvals, and HR review.
 */
export function findRequisition(
  idOrNo: string | null | undefined,
  dataset: RequisitionDetail[]
): RequisitionDetail | undefined {
  if (!idOrNo || typeof idOrNo !== "string") return undefined;
  const target = idOrNo.trim().toLowerCase();
  if (!target) return undefined;

  return dataset.find((r) => {
    if (r.id && r.id.toLowerCase() === target) return true;
    if (r.requestId && r.requestId.toLowerCase() === target) return true;
    if (r.requestNo && r.requestNo.toLowerCase() === target) return true;
    return false;
  });
}

/**
 * Canonical URL generator for requisition details.
 * Always resolves to a clean `/app/requests/${id}` URL.
 */
export function getRequisitionHref(recordOrId: RequisitionDetail | string): string {
  if (typeof recordOrId === "string") {
    return `/app/requests/${encodeURIComponent(recordOrId)}`;
  }
  const id = recordOrId.id || recordOrId.requestId || recordOrId.requestNo;
  return `/app/requests/${encodeURIComponent(id)}`;
}

/**
 * Evaluates whether a persona has view permissions for a requisition.
 * In demo mode:
 * - Admin and Global HR can view all requisitions.
 * - Approvers (LM, Section Head, HOD, HR, Finance) can view requisitions.
 * - Specific requesters:
 *   - Ahmed K. (usr-ahmed-k) has zero requests and cannot view unowned requisitions (deliberate empty state).
 *   - Other requesters can view their own requests or requests in their scope.
 */
export function canViewRequisition(
  personaId: string | undefined | null,
  personaRole: string | undefined | null,
  requisition: RequisitionDetail
): boolean {
  if (!requisition) return false;
  if (!personaId && !personaRole) return true;

  const normRole = (personaRole || "").toUpperCase().replace(/[^A-Z0-9]/g, "_");
  if (
    normRole === "ADMIN" ||
    normRole === "SYSTEM_ADMIN" ||
    normRole === "GLOBAL_HR" ||
    normRole === "GLOBAL_HR_MANAGER"
  ) {
    return true;
  }

  // Ahmed K is the deliberate empty-state persona with zero access to other requesters' records
  if (personaId === "usr-ahmed-k") {
    return requisition.requestorId === "usr-ahmed-k";
  }

  // If role is strictly Requestor and personaId does not match requestorId
  if (normRole === "REQUESTOR") {
    if (personaId && requisition.requestorId && requisition.requestorId !== personaId) {
      return false;
    }
  }

  return true;
}

