/**
 * Canonical Types for the New Requisition Create Flow (v2, 14 Oct 2026)
 * Specification: docs/NEW-REQUISITION-UI.md (NR1 Task 1)
 *
 * Core Principles (v2):
 * 1. Request has code (display-only), dateCreated (defaults to today), justification, lines[], version, updatedAt, status.
 *    No request title and no engagement period on the request.
 * 2. Line has deploymentId (working model), resources (1-100), categoryId, designationId, gradeIds[] (multi-select), months (1-36), status.
 * 3. Derived by the service (never stored by the UI): maxSalary, maxSalaryGradeId, cost.
 * 4. Cost = resources × maximum salary of selected grades × months.
 * 5. Candidate route, funding route, allocations, amountOverride, per-line period, and position count removed.
 * 6. All monetary amounts strictly represented as integers in minor units (fils: 1 AED = 100 fils).
 */

import type {
  LineStatus as LegacyLineStatus,
  RequestStatus as LegacyRequestStatus,
  RequisitionDetail,
  RequisitionStatus,
  FundingRouteCode,
  CandidateRouteCode,
} from "@/components/oms/requests/foundation/requisition.types";

export type {
  LegacyLineStatus,
  LegacyRequestStatus,
  RequisitionDetail,
  RequisitionStatus,
  FundingRouteCode,
  CandidateRouteCode,
};

export type NewLineStatus = "COMPLETE" | "NEEDS_DETAILS" | LegacyLineStatus;

/**
 * Line Model (v2)
 * One line represents a role specification with resource count and duration in months.
 */
export interface Line {
  id: string;
  lineNo: number;
  deploymentId: string;
  resources?: number; // 1 to 100
  categoryId: string;
  designationId: string;
  gradeIds?: string[]; // multi-select grade IDs
  months?: number; // 1 to 36
  status: NewLineStatus;

  // Derived by service, never stored by the UI:
  maxSalary?: number; // minor units (fils) - highest maximum salary among selected grades
  maxSalaryGradeId?: string | null; // ID of the grade that sets maxSalary
  cost?: number; // minor units (fils) = resources × maxSalary × months

  // Enriched presentation fields (resolved by adapters/services)
  designationName?: string;
  designationCode?: string;
  categoryName?: string;
  categoryCode?: string;
  deploymentName?: string;
  deploymentCode?: string;
  gradeCodes?: string[];
  gradeCode?: string; // legacy single grade code
  isNoLongerAvailable?: boolean;

  // Backward compatibility fields (optional for legacy views until fully replaced)
  gradeId?: string;
  gradeBandLabel?: string;
  band?: GradeBand;
  candidateRoute?: CandidateRouteType;
  fundingRoute?: FundingRouteType;
  allocations?: LineAllocation[];
  amountOverride?: number;
  packageId?: string;
}

/**
 * Request Model (v2)
 * Basic info plus lines. Budget-only approval, no title and no engagement period.
 */
export interface Request {
  id: string;
  code?: string; // unique code, e.g. "REQ-2026-0186"
  dateCreated?: string; // YYYY-MM-DD
  justification: string;
  lines: Line[];
  version: number;
  updatedAt: string; // ISO-8601
  status: LegacyRequestStatus | "DRAFT" | "IN_PROGRESS" | "COMPLETED" | "CLOSED";

  // Context metadata from current user session
  orgUnitId?: string;
  orgUnitName?: string;
  departmentId?: string;
  departmentName?: string;
  requestorId?: string;
  requestorName?: string;
  fiscalYear?: string;

  // Backward compatibility aliases / fields
  number?: string; // alias for code
  title?: string; // legacy title fallback
  engagementStart?: string; // legacy period start fallback
  engagementEnd?: string; // legacy period end fallback
}

// ============================================================================
// Supporting Domain Shapes
// ============================================================================

export interface GradeBand {
  min: number; // fils
  max: number; // fils
  midpoint: number; // fils
}

export interface DeploymentModelOption {
  id: string;
  code: string;
  name: string;
  workSettings?: string;
  activeCombinationCount?: number;
}

export interface CategoryOption {
  id: string;
  code: string;
  name: string;
  details?: string;
}

export interface DesignationOption {
  id: string;
  code: string;
  name: string;
  summary?: string;
  isRecentlyUsed?: boolean;
}

export interface GradePackageOption {
  id: string;
  name: string;
  description?: string;
}

export interface GradeOption {
  id: string;
  code: string;
  details?: string;
  minSalary?: number; // fils
  maxSalary?: number; // fils
  band: GradeBand;
  tier?: {
    id: string;
    code: string;
    description?: string;
  };
  benefits?: Array<{
    id: string;
    name: string;
    description?: string;
  }>;
  officeSetup?: boolean;
  packages?: GradePackageOption[];
}

export interface BudgetLineOption {
  id: string;
  code: string;
  name: string;
  departmentId: string;
  fiscalYear: number;
  budget: number; // fils
  reserved: number; // fils
  locked: number; // fils
  consumed: number; // fils
  available: number; // fils
  isOpen: boolean;
}

// Legacy supporting types preserved for backward compatibility
export type CandidateRouteType = "UNKNOWN" | "KNOWN";
export type FundingRouteType = "BUDGETED" | "UNALLOCATED" | "UNBUDGETED";
export interface LineAllocation {
  budgetLineId: string;
  amount: number; // fils
}

// ============================================================================
// Service Calculation Result Shapes (v2 NR1 Task 3)
// ============================================================================

export interface MaxSalaryResult {
  maxSalary: number; // fils
  maxSalaryGradeId: string | null;
}

export interface LineCostWorking {
  resources: number;
  maxSalary: number; // fils
  months: number;
  cost: number; // fils
}

export interface LineCostResult {
  cost: number; // fils
  working: LineCostWorking;
}

export interface LineShareItem {
  lineId: string;
  lineNo: number;
  designationName?: string;
  cost: number; // fils
  sharePercentage: number;
}

export interface RequestSummaryResult {
  total: number; // fils (sum of cost of costed lines)
  linesCosted: number;
  linesExcluded: number;
  resources: number; // sum of resources across all lines
  highestLine: number; // highest single line cost in fils
  sharePerLine: LineShareItem[];
  firstNeedsDetailsLineIndex?: number | null;
}

export interface LineStatusResult {
  isComplete: boolean;
  missingItems: string[];
}

export interface RequestReadinessIssue {
  step: 1 | 2 | 3;
  lineIndex?: number;
  lineNo?: number;
  field?: string;
  fieldId?: string;
  section?: string;
  message: string;
}

export interface RequestReadinessResult {
  isReady: boolean;
  readyItems: string[];
  issues: RequestReadinessIssue[];
}

export interface CascadeClearedResult {
  clearedFields: string[];
  message: string;
}

// Legacy calculation result shapes preserved for backward compatibility
export interface EstimateResult {
  midpoint: number;
  months: number;
  total: number;
}

export interface MonthsResult {
  totalMonths: number;
  remainingDays: number;
  formatted: string;
}

export interface AllocationSummaryResult {
  lineAmount: number;
  allocated: number;
  remaining: number;
  isBalanced: boolean;
}

export interface BudgetPreviewResult {
  committed: number;
  thisLine: number;
  available: number;
  over: boolean;
  overBy: number;
  stillAvailable?: number;
  totalBudget?: number;
  committedPercent?: number;
  thisLinePercent?: number;
  stillAvailablePercent?: number;
  overrunPercent?: number;
}

export interface LinesWorkspaceSummaryResult {
  lineCount: number;
  totalEstimate: number;
  overBudgetCount: number;
  needsDetailsCount: number;
  firstNeedsDetailsLineIndex: number | null;
}

export interface ReviewBudgetImpactLine {
  budgetLineId: string;
  name: string;
  fiscalYear: number;
  reservedByThisRequest: number;
  available: number;
  budget: number;
  committed: number;
  stillAvailable: number;
  over: boolean;
  overBy: number;
  committedPercent: number;
  thisRequestPercent: number;
  stillAvailablePercent: number;
  overrunPercent: number;
}

export interface ReviewSummaryTotalsResult {
  totalEstimate: number;
  totalPositions: number;
  countBudgeted: number;
  countUnallocated: number;
  countUnbudgeted: number;
  overBudgetLinesCount: number;
  hasUnbudgeted: boolean;
  budgetImpact: ReviewBudgetImpactLine[];
}

// ============================================================================
// Draft Repository Interface (v2 NR1 Task 4)
// ============================================================================

export interface DraftRepository {
  create(initial?: Partial<Request>, userId?: string): Promise<Request>;
  get(id: string, userId?: string): Promise<Request | null>;
  list(userId: string): Promise<Request[]>;
  save(request: Request, userId?: string): Promise<Request>;
  discard(id: string, userId?: string): Promise<boolean>;
  discardIfEmpty?(id: string, userId?: string): Promise<boolean>;
}
