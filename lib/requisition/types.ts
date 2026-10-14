/**
 * Canonical Types for the New Requisition Create Flow
 * Specification: docs/NEW-REQUISITION-UI.md (NR1 Task 1)
 *
 * Core Principles:
 * 1. One position per line (remove numberOfPositions and per-line period).
 * 2. Engagement period lives on the Request (engagementStart, engagementEnd).
 * 3. Line amount suggested from band midpoint × months, editable via amountOverride.
 * 4. Funding route per line with allocations across budget lines.
 * 5. All monetary amounts strictly represented as integers in minor units (fils: 1 AED = 100 fils).
 */

import { LineStatus as LegacyLineStatus, RequestStatus as LegacyRequestStatus } from "@/components/oms/requests/foundation/requisition.types";

export type CandidateRouteType = "UNKNOWN" | "KNOWN";

export type FundingRouteType = "BUDGETED" | "UNALLOCATED" | "UNBUDGETED";

export interface LineAllocation {
  budgetLineId: string;
  amount: number; // in minor units (fils)
}

export type NewLineStatus = "COMPLETE" | "NEEDS_DETAILS" | LegacyLineStatus;

/**
 * Line Model (NR1 Task 1)
 * One position per line.
 */
export interface Line {
  id: string;
  lineNo: number;
  deploymentId: string;
  categoryId: string;
  designationId: string;
  gradeId: string;
  packageId?: string;
  candidateRoute: CandidateRouteType;
  fundingRoute: FundingRouteType;
  allocations: LineAllocation[];
  amountOverride?: number; // in minor units (fils)
  status: NewLineStatus;

  // Enriched presentation fields
  designationName?: string;
  categoryName?: string;
  deploymentName?: string;
  gradeCode?: string;
  gradeBandLabel?: string;
  band?: GradeBand;
  isNoLongerAvailable?: boolean;
}

export interface LinesWorkspaceSummaryResult {
  lineCount: number;
  totalEstimate: number; // in minor units (fils)
  overBudgetCount: number;
  needsDetailsCount: number;
  firstNeedsDetailsLineIndex: number | null;
}

export interface ReviewBudgetImpactLine {
  budgetLineId: string;
  name: string;
  fiscalYear: number;
  reservedByThisRequest: number; // fils
  available: number; // fils
  budget: number; // fils
  committed: number; // fils
  stillAvailable: number; // fils
  over: boolean;
  overBy: number; // fils
  committedPercent: number;
  thisRequestPercent: number;
  stillAvailablePercent: number;
  overrunPercent: number;
}

export interface ReviewSummaryTotalsResult {
  totalEstimate: number; // in minor units (fils)
  totalPositions: number;
  countBudgeted: number;
  countUnallocated: number;
  countUnbudgeted: number;
  overBudgetLinesCount: number;
  hasUnbudgeted: boolean;
  budgetImpact: ReviewBudgetImpactLine[];
}

/**
 * Request Model (NR1 Task 1)
 * Engagement period lives here, shared across all lines.
 */
export interface Request {
  id: string;
  number: string; // e.g. "REQ-2026-0186"
  title: string;
  engagementStart: string; // YYYY-MM-DD
  engagementEnd: string; // YYYY-MM-DD
  justification: string;
  lines: Line[];
  version: number;
  updatedAt: string; // ISO-8601
  status: LegacyRequestStatus;

  // Context metadata from current user session
  orgUnitId?: string;
  orgUnitName?: string;
  departmentId?: string;
  departmentName?: string;
  requestorId?: string;
  requestorName?: string;
  fiscalYear?: string;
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
  band: GradeBand;
  tier: {
    id: string;
    code: string;
    description?: string;
  };
  benefits: Array<{
    id: string;
    name: string;
    description?: string;
  }>;
  officeSetup: boolean;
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

// ============================================================================
// Service Calculation Result Shapes (NR1 Task 3)
// ============================================================================

export interface EstimateResult {
  midpoint: number; // fils
  months: number;
  total: number; // fils
}

export interface MonthsResult {
  totalMonths: number;
  remainingDays: number;
  formatted: string; // e.g. "12 months" or "12 months 5 days"
}

export interface AllocationSummaryResult {
  lineAmount: number; // fils
  allocated: number; // fils
  remaining: number; // fils
  isBalanced: boolean;
}

export interface BudgetPreviewResult {
  committed: number; // fils
  thisLine: number; // fils
  available: number; // fils
  over: boolean;
  overBy: number; // positive shortfall in fils
  stillAvailable?: number; // fils remaining after this line (0 if over)
  totalBudget?: number; // fils
  committedPercent?: number;
  thisLinePercent?: number;
  stillAvailablePercent?: number;
  overrunPercent?: number;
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

// ============================================================================
// Draft Repository Interface (NR1 Task 4)
// ============================================================================

export interface DraftRepository {
  create(initial?: Partial<Request>, userId?: string): Promise<Request>;
  get(id: string, userId?: string): Promise<Request | null>;
  list(userId: string): Promise<Request[]>;
  save(request: Request, userId?: string): Promise<Request>;
  discard(id: string, userId?: string): Promise<boolean>;
}
