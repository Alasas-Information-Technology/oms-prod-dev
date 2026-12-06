/**
 * Pure Calculation Services for Requisition Domain
 * Specification: docs/NEW-REQUISITION-UI.md (NR1 Task 3)
 *
 * ALL ARITHMETIC LIVES HERE.
 * Architectural Invariants:
 * 1. Monetary calculations strictly use integers in minor units (fils).
 * 2. Over budget flags (over: true, overBy: positive shortfall) and NEVER blocks.
 * 3. Components perform zero mathematical operations.
 */

import { REQUISITION_SETTINGS } from "./settings";
import type {
  Line,
  Request,
  EstimateResult,
  MonthsResult,
  AllocationSummaryResult,
  BudgetPreviewResult,
  LineStatusResult,
  RequestReadinessResult,
  RequestReadinessIssue,
  CascadeClearedResult,
  BudgetLineOption,
  LinesWorkspaceSummaryResult,
  ReviewBudgetImpactLine,
  ReviewSummaryTotalsResult,
  GradeOption,
  MaxSalaryResult,
  LineCostResult,
  RequestSummaryResult,
  LineShareItem,
} from "./types";

/**
 * 1. estimate(gradeBand, months)
 * estimate = midpoint of the grade band × months of the request's engagement period.
 */
export function estimate(
  gradeBand: { min: number; max: number; midpoint?: number },
  monthsCount: number
): EstimateResult {
  const safeMonths = Math.max(0, Math.trunc(monthsCount));
  const midpoint =
    gradeBand.midpoint !== undefined && gradeBand.midpoint > 0
      ? Math.round(gradeBand.midpoint)
      : Math.round((gradeBand.min + gradeBand.max) / 2);

  const total = Math.round(midpoint * safeMonths);

  return {
    midpoint,
    months: safeMonths,
    total,
  };
}

/**
 * Helper to parse YYYY-MM-DD cleanly in UTC to prevent timezone offsets
 */
function parseDateParts(dateStr: string): { year: number; month: number; day: number } | null {
  if (!dateStr || typeof dateStr !== "string") return null;
  const parts = dateStr.trim().split("-");
  if (parts.length !== 3) return null;
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1; // 0-indexed
  const day = parseInt(parts[2], 10);
  if (isNaN(year) || isNaN(month) || isNaN(day)) return null;
  return { year, month, day };
}

/**
 * Days in a specific month, accounting for leap years
 */
function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

/**
 * 2. months(start, end)
 * Calculates full months with remaining days.
 * Handles leap years and month-end dates gracefully.
 * Example output: "12 months" or "12 months 5 days"
 */
export function months(start: string, end: string): MonthsResult {
  const pStart = parseDateParts(start);
  const pEnd = parseDateParts(end);

  if (!pStart || !pEnd) {
    return { totalMonths: 0, remainingDays: 0, formatted: "0 months" };
  }

  const startDate = new Date(Date.UTC(pStart.year, pStart.month, pStart.day));
  const endDate = new Date(Date.UTC(pEnd.year, pEnd.month, pEnd.day));

  if (endDate.getTime() <= startDate.getTime()) {
    return { totalMonths: 0, remainingDays: 0, formatted: "0 months" };
  }

  // Iterate full months
  let currentYear = pStart.year;
  let currentMonth = pStart.month;
  let currentDay = pStart.day;
  let fullMonths = 0;

  while (true) {
    // Determine next month's target date
    let nextMonth = currentMonth + 1;
    let nextYear = currentYear;
    if (nextMonth > 11) {
      nextMonth = 0;
      nextYear += 1;
    }

    const daysInNextMonth = getDaysInMonth(nextYear, nextMonth);
    // If start day was at month end or exceeds next month's length, cap at month end
    const targetDay = Math.min(pStart.day, daysInNextMonth);
    const nextDate = new Date(Date.UTC(nextYear, nextMonth, targetDay));

    if (nextDate.getTime() <= endDate.getTime()) {
      fullMonths += 1;
      currentYear = nextYear;
      currentMonth = nextMonth;
      currentDay = targetDay;
    } else {
      // Check if endDate is the day immediately preceding nextDate (e.g. 01 Sep to 31 Aug is 12 full months)
      const oneDayBeforeNext = new Date(nextDate.getTime() - 24 * 60 * 60 * 1000);
      if (endDate.getTime() === oneDayBeforeNext.getTime() && pStart.day === 1) {
        fullMonths += 1;
        return {
          totalMonths: fullMonths,
          remainingDays: 0,
          formatted: fullMonths === 1 ? "1 month" : `${fullMonths} months`,
        };
      }
      break;
    }
  }

  const reachedDate = new Date(Date.UTC(currentYear, currentMonth, currentDay));
  const remainingMs = endDate.getTime() - reachedDate.getTime();
  const remainingDays = Math.round(remainingMs / (1000 * 60 * 60 * 24));

  // Build human-friendly formatted string per spec
  const monthLabel = fullMonths === 1 ? "1 month" : `${fullMonths} months`;
  const dayLabel = remainingDays === 1 ? "1 day" : `${remainingDays} days`;

  let formatted = monthLabel;
  if (remainingDays > 0) {
    formatted = `${monthLabel} ${dayLabel}`;
  }

  return {
    totalMonths: fullMonths,
    remainingDays,
    formatted,
  };
}

/**
 * Quick-set chips set end from start (if start is empty they set start to the first of next month).
 * Computes end date to align with full months (e.g. 2026-09-01 + 12 months -> 2027-08-31).
 */
export function computeQuickSetEndDate(startDateStr: string, monthsToAdd: number): string {
  const parts = parseDateParts(startDateStr);
  if (!parts) return "";
  const { year, month, day } = parts;

  if (day === 1) {
    const targetDate = new Date(Date.UTC(year, month + monthsToAdd, 0));
    return targetDate.toISOString().slice(0, 10);
  } else {
    const targetMonth = month + monthsToAdd;
    const targetYear = year + Math.floor(targetMonth / 12);
    const normalizedMonth = targetMonth % 12;
    const maxDays = getDaysInMonth(targetYear, normalizedMonth);
    const targetDay = Math.min(day - 1, maxDays);
    const targetDate = new Date(Date.UTC(targetYear, normalizedMonth, Math.max(1, targetDay)));
    return targetDate.toISOString().slice(0, 10);
  }
}

/**
 * Returns the first day of next month as YYYY-MM-DD
 */
export function getFirstOfNextMonth(fromDate = new Date()): string {
  const year = fromDate.getFullYear();
  const month = fromDate.getMonth();
  const nextMonthDate = new Date(Date.UTC(year, month + 1, 1));
  return nextMonthDate.toISOString().slice(0, 10);
}

/**
 * Checks if a date (YYYY-MM-DD) is strictly before today (local date boundary)
 */
export function isDateBeforeToday(dateStr: string, referenceDate = new Date()): boolean {
  const p = parseDateParts(dateStr);
  if (!p) return false;
  const inputMs = Date.UTC(p.year, p.month, p.day);
  const refMs = Date.UTC(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  return inputMs < refMs;
}

/**
 * Checks if a date (YYYY-MM-DD) is strictly in the future (after today)
 */
export function isDateInFuture(dateStr: string, referenceDate = new Date()): boolean {
  const p = parseDateParts(dateStr);
  if (!p) return false;
  const inputMs = Date.UTC(p.year, p.month, p.day);
  const refMs = Date.UTC(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  return inputMs > refMs;
}

/**
 * 3. allocationSummary(line, fallbackLineAmount)
 * Computes allocated amount, remaining to allocate, and balanced status.
 */
export function allocationSummary(
  line: Line,
  fallbackLineAmount = 0
): AllocationSummaryResult {
  const lineAmount =
    line.amountOverride !== undefined && line.amountOverride > 0
      ? line.amountOverride
      : fallbackLineAmount;

  const allocated = (line.allocations || []).reduce(
    (sum, a) => sum + (Number(a.amount) || 0),
    0
  );

  const remaining = Math.max(0, lineAmount - allocated);

  // Unbudgeted lines don't need budget allocations
  const isBalanced =
    line.fundingRoute === "UNBUDGETED"
      ? true
      : lineAmount > 0 && allocated === lineAmount;

  return {
    lineAmount,
    allocated,
    remaining,
    isBalanced,
  };
}

/**
 * 4. budgetPreview(line, budgetLines)
 * Evaluates real-time budget impact, detecting over-budget shortfalls.
 * Invariant: overBy is ALWAYS a positive integer shortfall in fils.
 */
export function budgetPreview(
  line: Line,
  budgetLines: BudgetLineOption[] = []
): BudgetPreviewResult {
  if (line.fundingRoute === "UNBUDGETED") {
    return {
      committed: 0,
      thisLine: 0,
      available: 0,
      over: false,
      overBy: 0,
      stillAvailable: 0,
      totalBudget: 0,
      committedPercent: 0,
      thisLinePercent: 0,
      stillAvailablePercent: 0,
      overrunPercent: 0,
    };
  }

  const totalThisLine = (line.allocations || []).reduce(
    (sum, a) => sum + (Number(a.amount) || 0),
    0
  );

  if (!line.allocations || line.allocations.length === 0) {
    return {
      committed: 0,
      thisLine: 0,
      available: 0,
      over: false,
      overBy: 0,
      stillAvailable: 0,
      totalBudget: 0,
      committedPercent: 0,
      thisLinePercent: 0,
      stillAvailablePercent: 0,
      overrunPercent: 0,
    };
  }

  // Aggregate over the lines allocated
  let totalCommitted = 0;
  let totalAvailable = 0;
  let totalOverBy = 0;

  for (const alloc of line.allocations) {
    const budgetLine = budgetLines.find((b) => b.id === alloc.budgetLineId);
    if (budgetLine) {
      totalCommitted += budgetLine.reserved + budgetLine.locked + budgetLine.consumed;
      totalAvailable += budgetLine.available;
      if (alloc.amount > budgetLine.available) {
        totalOverBy += alloc.amount - budgetLine.available;
      }
    }
  }

  const over = totalOverBy > 0;
  const stillAvailable = Math.max(0, totalAvailable - totalThisLine);
  const totalBudget = totalCommitted + totalAvailable;

  let committedPercent = 0;
  let thisLinePercent = 0;
  let stillAvailablePercent = 0;
  let overrunPercent = 0;

  if (totalBudget > 0 || totalOverBy > 0) {
    const denominator = over ? totalBudget + totalOverBy : totalBudget;
    if (denominator > 0) {
      committedPercent = Math.round((totalCommitted / denominator) * 1000) / 10;
      if (over) {
        const withinAvailable = Math.max(0, totalThisLine - totalOverBy);
        thisLinePercent = Math.round((withinAvailable / denominator) * 1000) / 10;
        overrunPercent = Math.round((totalOverBy / denominator) * 1000) / 10;
        stillAvailablePercent = 0;
      } else {
        thisLinePercent = Math.round((totalThisLine / denominator) * 1000) / 10;
        stillAvailablePercent = Math.max(0, Math.round((stillAvailable / denominator) * 1000) / 10);
        overrunPercent = 0;
      }
    }
  }

  return {
    committed: totalCommitted,
    thisLine: totalThisLine,
    available: totalAvailable,
    over,
    overBy: totalOverBy,
    stillAvailable,
    totalBudget,
    committedPercent,
    thisLinePercent,
    stillAvailablePercent,
    overrunPercent,
  };
}

/**
 * Returns the open budget line with the highest available balance as a suggestion.
 */
export function getSuggestedBudgetLine(
  budgetLines: BudgetLineOption[] = []
): BudgetLineOption | null {
  const openLines = budgetLines.filter((b) => b.isOpen && b.available > 0);
  if (openLines.length === 0) return null;
  return openLines.reduce((best, curr) => (curr.available > best.available ? curr : best), openLines[0]);
}

/**
 * Parses user input string into exact integer minor units (fils).
 * Digits and decimals only; 1 AED = 100 fils.
 * Zero arithmetic done by caller or component.
 */
export function parseFilsFromMoneyString(str: string): number {
  if (!str) return 0;
  const cleaned = str.replace(/[^0-9.]/g, "");
  if (!cleaned) return 0;
  const parts = cleaned.split(".");
  const wholeStr = parts[0] || "0";
  const decStr = (parts[1] || "").slice(0, 2).padEnd(2, "0");
  try {
    const wholeBig = BigInt(wholeStr);
    const decBig = BigInt(decStr);
    return Number(wholeBig * BigInt(100) + decBig);
  } catch {
    return 0;
  }
}

/**
 * V2 Calculation Services (docs/NEW-REQUISITION-UI.md NR1 Task 3)
 */

/**
 * maxSalary(gradeIds, gradesPool)
 * Returns the highest maximum salary among selected grades in minor-unit integers (fils).
 * If no grades are selected or all selected grades have no band configured, returns 0.
 */
export function maxSalary(
  gradeIds: string[] = [],
  gradesPool: GradeOption[] = []
): number {
  if (!gradeIds || gradeIds.length === 0) return 0;

  let highest = 0;
  for (const gid of gradeIds) {
    const found = gradesPool.find((g) => g.id === gid);
    if (found) {
      const gMax = found.maxSalary ?? found.band?.max ?? 0;
      if (gMax > highest) {
        highest = gMax;
      }
    }
  }

  return highest;
}

/**
 * maxSalaryGrade(gradeIds, gradesPool)
 * Returns the highest maximum salary and the ID of the grade that sets it.
 */
export function maxSalaryGrade(
  gradeIds: string[] = [],
  gradesPool: GradeOption[] = []
): MaxSalaryResult {
  if (!gradeIds || gradeIds.length === 0) {
    return { maxSalary: 0, maxSalaryGradeId: null };
  }

  let highest = 0;
  let highestId: string | null = null;

  for (const gid of gradeIds) {
    const found = gradesPool.find((g) => g.id === gid);
    if (found) {
      const gMax = found.maxSalary ?? found.band?.max ?? 0;
      if (gMax > highest) {
        highest = gMax;
        highestId = gid;
      }
    }
  }

  return {
    maxSalary: highest,
    maxSalaryGradeId: highestId,
  };
}

/**
 * lineCost(line, gradesPool)
 * Cost = resources × maximum salary × months.
 * Returns the exact integer fils cost and the detailed working components.
 * Arithmetic is exact with zero floating-point error.
 */
export function lineCost(
  line: Line,
  gradesPool: GradeOption[] = []
): LineCostResult {
  const legacyLine = line as Line & { numberOfPositions?: number };
  const resources =
    typeof line.resources === "number" && line.resources > 0
      ? Math.trunc(line.resources)
      : typeof legacyLine.numberOfPositions === "number" && legacyLine.numberOfPositions > 0
        ? Math.trunc(legacyLine.numberOfPositions)
        : 0;

  const monthsVal =
    typeof line.months === "number" && line.months > 0
      ? Math.trunc(line.months)
      : 0;

  let maxSal = 0;
  if (line.maxSalary !== undefined && line.maxSalary > 0) {
    maxSal = line.maxSalary;
  } else if (Array.isArray(line.gradeIds) && line.gradeIds.length > 0) {
    maxSal = maxSalary(line.gradeIds, gradesPool);
  } else if (line.gradeId) {
    maxSal = maxSalary([line.gradeId], gradesPool);
  } else if (line.band?.max) {
    maxSal = line.band.max;
  }

  const cost = Math.round(resources * maxSal * monthsVal);

  return {
    cost,
    working: {
      resources,
      maxSalary: maxSal,
      months: monthsVal,
      cost,
    },
  };
}

/**
 * requestSummary(request, gradesPool)
 * Aggregates all v2 lines for the Step 2 Budget Summary and Step 3 Review.
 * Returns total, linesCosted, linesExcluded, resources, highestLine, sharePerLine.
 */
export function requestSummary(
  request: Request,
  gradesPool: GradeOption[] = []
): RequestSummaryResult {
  const lines = request.lines || [];
  let total = 0;
  let linesCosted = 0;
  let linesExcluded = 0;
  let totalResources = 0;
  let highestLine = 0;

  interface TempShareItem {
    lineId: string;
    lineNo: number;
    designationName?: string;
    cost: number;
  }

  const costedItems: TempShareItem[] = [];

  let firstNeedsDetailsLineIndex: number | null = null;

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    const legacyLine = line as Line & { numberOfPositions?: number };
    const resCount =
      typeof line.resources === "number" && line.resources > 0
        ? line.resources
        : typeof legacyLine.numberOfPositions === "number"
          ? legacyLine.numberOfPositions
          : 0;
    totalResources += resCount;

    const { cost, working } = lineCost(line, gradesPool);

    if (working.resources >= 1 && working.months >= 1 && working.maxSalary > 0) {
      linesCosted += 1;
      total += cost;
      if (cost > highestLine) {
        highestLine = cost;
      }
      costedItems.push({
        lineId: line.id,
        lineNo: line.lineNo,
        designationName: line.designationName || `Line ${line.lineNo}`,
        cost,
      });
    } else {
      linesExcluded += 1;
      if (firstNeedsDetailsLineIndex === null) {
        firstNeedsDetailsLineIndex = idx;
      }
    }
  }

  // Calculate share percentages (sorted descending by cost)
  costedItems.sort((a, b) => b.cost - a.cost);

  const sharePerLine: LineShareItem[] = [];
  const topFive = costedItems.slice(0, 5);
  const others = costedItems.slice(5);

  for (const item of topFive) {
    const sharePercentage =
      total > 0 ? Math.round((item.cost / total) * 1000) / 10 : 0;
    sharePerLine.push({
      ...item,
      sharePercentage,
    });
  }

  if (others.length > 0) {
    const othersCost = others.reduce((sum, o) => sum + o.cost, 0);
    const othersShare =
      total > 0 ? Math.round((othersCost / total) * 1000) / 10 : 0;
    sharePerLine.push({
      lineId: "others",
      lineNo: 0,
      designationName: "Others",
      cost: othersCost,
      sharePercentage: othersShare,
    });
  }

  return {
    total,
    linesCosted,
    linesExcluded,
    resources: totalResources,
    highestLine,
    sharePerLine,
    firstNeedsDetailsLineIndex,
  };
}

/**
 * linesSummary(lines, gradesPool)
 * Convenience adapter for requestSummary accepting lines directly.
 */
export function linesSummary(
  lines: Line[] = [],
  gradesPool: GradeOption[] = []
): RequestSummaryResult {
  return requestSummary({ lines } as Request, gradesPool);
}

/**
 * 5. lineStatus(line)
 * Returns completion status and names every missing item required to save as complete.
 * Supports both v2 lines (deployment, resources, category, designation, salary range, months)
 * and legacy v1 lines with fallback checks.
 */
export function lineStatus(
  line: Line,
  fallbackLineAmount = 0
): LineStatusResult {
  const missingItems: string[] = [];

  if (!line.deploymentId) missingItems.push("Working model");
  if (!line.categoryId) missingItems.push("Category");
  if (!line.designationId) missingItems.push("Designation");

  const isV2 =
    line.resources !== undefined ||
    line.gradeIds !== undefined ||
    line.months !== undefined;

  if (isV2) {
    const hasResources = typeof line.resources === "number" && line.resources >= 1;
    if (!hasResources) missingItems.push("Resources");

    const hasSalaryRange =
      (Array.isArray(line.gradeIds) && line.gradeIds.length > 0) ||
      Boolean(line.gradeId);
    if (!hasSalaryRange) missingItems.push("Salary range");

    const hasMonths = typeof line.months === "number" && line.months >= 1;
    if (!hasMonths) missingItems.push("Months");
  } else {
    if (!line.gradeId) missingItems.push("Grade");
    if (!line.candidateRoute) missingItems.push("Candidate route");
    if (!line.fundingRoute) missingItems.push("Funding route");
  }

  // Legacy funding route allocation check if present
  if (line.fundingRoute && line.fundingRoute !== "UNBUDGETED") {
    if (!line.allocations || line.allocations.length === 0) {
      missingItems.push("Budget allocation");
    } else {
      const summary = allocationSummary(line, fallbackLineAmount);
      if (!summary.isBalanced) {
        missingItems.push("Balanced allocation");
      }
    }
  }

  return {
    isComplete: missingItems.length === 0,
    missingItems,
  };
}

/**
 * 5.1 linesWorkspaceSummary(lines, fallbackLineAmounts, budgetLines)
 * Aggregates figures for Step 2 Summary Band:
 * lineCount, totalEstimate, overBudgetCount, and needsDetailsCount.
 * All figures originate here.
 */
export function linesWorkspaceSummary(
  lines: Line[] = [],
  fallbackLineAmounts: Record<string, number> = {},
  budgetLines: BudgetLineOption[] = []
): LinesWorkspaceSummaryResult {
  let totalEstimate = 0;
  let overBudgetCount = 0;
  let needsDetailsCount = 0;
  let firstNeedsDetailsLineIndex: number | null = null;

  lines.forEach((line, index) => {
    const lineAmount =
      line.amountOverride !== undefined && line.amountOverride > 0
        ? line.amountOverride
        : fallbackLineAmounts[line.id] || 0;

    totalEstimate += lineAmount;

    const preview = budgetPreview(line, budgetLines);
    if (preview.over) {
      overBudgetCount += 1;
    }

    const status = lineStatus(line, lineAmount);
    if (!status.isComplete) {
      needsDetailsCount += 1;
      if (firstNeedsDetailsLineIndex === null) {
        firstNeedsDetailsLineIndex = index;
      }
    }
  });

  return {
    lineCount: lines.length,
    totalEstimate,
    overBudgetCount,
    needsDetailsCount,
    firstNeedsDetailsLineIndex,
  };
}

/**
 * 5.2 reviewSummaryTotals(request, budgetLines)
 * Aggregates figures for Step 3 Review and Send:
 * totalEstimate, totalPositions, route counts, and per-budget-line impact.
 * Pure function: ALL ARITHMETIC LIVES HERE.
 */
export function reviewSummaryTotals(
  request: Request,
  budgetLines: BudgetLineOption[] = []
): ReviewSummaryTotalsResult {
  const lines = request.lines || [];
  let totalEstimate = 0;
  let countBudgeted = 0;
  let countUnallocated = 0;
  let countUnbudgeted = 0;
  let overBudgetLinesCount = 0;
  const durationMonths =
    request.engagementStart && request.engagementEnd
      ? months(request.engagementStart, request.engagementEnd).totalMonths || 12
      : 12;

  // Track allocation totals per unique budgetLineId
  const allocationsByBudgetLineId: Record<string, number> = {};

  for (const line of lines) {
    let lineAmount = 0;
    if (line.amountOverride !== undefined && line.amountOverride !== null && line.amountOverride > 0) {
      lineAmount = line.amountOverride;
    } else if (line.band) {
      lineAmount = estimate(line.band, durationMonths).total;
    } else if (line.allocations && line.allocations.length > 0) {
      lineAmount = line.allocations.reduce((sum, a) => sum + (Number(a.amount) || 0), 0);
    }
    totalEstimate += lineAmount;

    if (line.fundingRoute === "UNBUDGETED") {
      countUnbudgeted += 1;
    } else if (line.fundingRoute === "UNALLOCATED") {
      countUnallocated += 1;
    } else {
      countBudgeted += 1;
    }

    const preview = budgetPreview(line, budgetLines);
    if (preview.over) {
      overBudgetLinesCount += 1;
    }

    if (line.allocations && line.allocations.length > 0) {
      for (const alloc of line.allocations) {
        if (alloc.budgetLineId) {
          allocationsByBudgetLineId[alloc.budgetLineId] =
            (allocationsByBudgetLineId[alloc.budgetLineId] || 0) + (Number(alloc.amount) || 0);
        }
      }
    }
  }

  const budgetImpact: ReviewBudgetImpactLine[] = [];

  for (const [bgtId, reserved] of Object.entries(allocationsByBudgetLineId)) {
    const foundLine = budgetLines.find((b) => b.id === bgtId);
    const lineName = foundLine ? foundLine.name : bgtId;
    const fy = foundLine ? foundLine.fiscalYear : 2026;
    const available = foundLine ? foundLine.available : 0;
    const committed = foundLine ? (foundLine.reserved + foundLine.locked + foundLine.consumed) : 0;
    const totalBudget = committed + available;

    const over = reserved > available;
    const overBy = over ? reserved - available : 0;
    const stillAvailable = Math.max(0, available - reserved);

    let committedPercent = 0;
    let thisRequestPercent = 0;
    let stillAvailablePercent = 0;
    let overrunPercent = 0;

    const denominator = over ? totalBudget + overBy : totalBudget;
    if (denominator > 0) {
      committedPercent = Math.round((committed / denominator) * 1000) / 10;
      if (over) {
        const withinAvailable = Math.max(0, reserved - overBy);
        thisRequestPercent = Math.round((withinAvailable / denominator) * 1000) / 10;
        overrunPercent = Math.round((overBy / denominator) * 1000) / 10;
        stillAvailablePercent = 0;
      } else {
        thisRequestPercent = Math.round((reserved / denominator) * 1000) / 10;
        stillAvailablePercent = Math.max(0, Math.round((stillAvailable / denominator) * 1000) / 10);
        overrunPercent = 0;
      }
    }

    budgetImpact.push({
      budgetLineId: bgtId,
      name: lineName,
      fiscalYear: fy,
      reservedByThisRequest: reserved,
      available,
      budget: totalBudget,
      committed,
      stillAvailable,
      over,
      overBy,
      committedPercent,
      thisRequestPercent,
      stillAvailablePercent,
      overrunPercent,
    });
  }

  return {
    totalEstimate,
    totalPositions: lines.length,
    countBudgeted,
    countUnallocated,
    countUnbudgeted,
    overBudgetLinesCount,
    hasUnbudgeted: countUnbudgeted > 0,
    budgetImpact,
  };
}

/**
 * 6. requestReadiness(request)
 * Validates the entire 3-step request readiness before approval submission.
 */
export function requestReadiness(request: Request): RequestReadinessResult {
  const issues: RequestReadinessIssue[] = [];
  const readyItems: string[] = [];

  // --- Step 1: Details Check ---
  // In v2, Title and Engagement dates are removed from the create flow.
  // Validate title and engagement period only if explicitly provided (legacy requests).
  if (request.title !== undefined && request.title !== "") {
    const trimmedTitle = request.title.trim();
    if (trimmedTitle.length < 3) {
      issues.push({
        step: 1,
        field: "title",
        fieldId: "req-title",
        message: "Title must be at least 3 characters.",
      });
    } else if (trimmedTitle.length > 120) {
      issues.push({
        step: 1,
        field: "title",
        fieldId: "req-title",
        message: "Title cannot exceed 120 characters.",
      });
    }
  }

  if (request.engagementStart !== undefined && request.engagementStart !== "") {
    if (!request.engagementEnd) {
      issues.push({
        step: 1,
        field: "engagementEnd",
        fieldId: "req-end-date",
        message: "End date is required.",
      });
    } else {
      const pStart = parseDateParts(request.engagementStart);
      const pEnd = parseDateParts(request.engagementEnd);

      if (pStart && pEnd) {
        const startMs = Date.UTC(pStart.year, pStart.month, pStart.day);
        const endMs = Date.UTC(pEnd.year, pEnd.month, pEnd.day);

        if (endMs <= startMs) {
          issues.push({
            step: 1,
            field: "engagementEnd",
            fieldId: "req-end-date",
            message: `End date must be after ${request.engagementStart}.`,
          });
        }

        const dur = months(request.engagementStart, request.engagementEnd);
        if (dur.totalMonths > (REQUISITION_SETTINGS.maxEngagementMonths || 36)) {
          issues.push({
            step: 1,
            field: "engagementPeriod",
            fieldId: "req-end-date",
            message: `Engagement period cannot exceed ${REQUISITION_SETTINGS.maxEngagementMonths || 36} months.`,
          });
        }
      }
    }
  }

  const trimmedJustification = (request.justification || "").trim();
  if (trimmedJustification.length < 30) {
    issues.push({
      step: 1,
      field: "justification",
      fieldId: "req-justification",
      message: "Justification must be at least 30 characters.",
    });
  } else if (trimmedJustification.length > 500) {
    issues.push({
      step: 1,
      field: "justification",
      fieldId: "req-justification",
      message: "Justification cannot exceed 500 characters.",
    });
  }

  if (!issues.some((i) => i.step === 1)) {
    readyItems.push("Justification written");
    readyItems.push("Request details complete");
  }

  // --- Step 2: Lines Check ---
  if (!request.lines || request.lines.length === 0) {
    issues.push({
      step: 2,
      section: "lines",
      message: "At least one line is required.",
    });
  } else {
    let allLinesComplete = true;
    const durationMonths =
      request.engagementStart && request.engagementEnd
        ? months(request.engagementStart, request.engagementEnd).totalMonths || 12
        : 12;
    request.lines.forEach((line, index) => {
      let fallbackAmount = 0;
      if (line.amountOverride !== undefined && line.amountOverride !== null && line.amountOverride > 0) {
        fallbackAmount = line.amountOverride;
      } else if (line.band) {
        fallbackAmount = estimate(line.band, durationMonths).total;
      }
      const status = lineStatus(line, fallbackAmount);
      if (!status.isComplete) {
        allLinesComplete = false;
        issues.push({
          step: 2,
          lineIndex: index,
          lineNo: line.lineNo || index + 1,
          message: `Line ${line.lineNo || index + 1} needs details: ${status.missingItems.join(", ")}.`,
        });
      }
    });

    if (allLinesComplete) {
      readyItems.push(`All ${request.lines.length} lines complete`);
      readyItems.push("Funding allocated");
    }
  }

  return {
    isReady: issues.length === 0,
    readyItems,
    issues,
  };
}

/**
 * 7. cascadeInvalidation(changedLevel)
 * Informs caller what downstream selections are invalidated and returns the undo toast message.
 * Supports both UI display levels ("deployment", "category", "designation")
 * and attribute field names ("deploymentId", "categoryId", "designationId").
 */
export function cascadeInvalidation(
  changedLevel: "deployment" | "category" | "designation" | "deploymentId" | "categoryId" | "designationId" | string
): CascadeClearedResult {
  switch (changedLevel) {
    case "deployment":
      return {
        clearedFields: ["category", "designation", "grade"],
        message: "Category, designation, and grade cleared because the working model changed.",
      };
    case "deploymentId":
      return {
        clearedFields: ["categoryId", "designationId", "gradeIds"],
        message: "Category, designation, and salary range cleared because the working model changed.",
      };
    case "category":
      return {
        clearedFields: ["designation", "grade"],
        message: "Designation and grade cleared because the category changed.",
      };
    case "categoryId":
      return {
        clearedFields: ["designationId", "gradeIds"],
        message: "Designation and salary range cleared because the category changed.",
      };
    case "designation":
      return {
        clearedFields: ["grade"],
        message: "Grade cleared because the designation changed.",
      };
    case "designationId":
      return {
        clearedFields: ["gradeIds"],
        message: "Salary range cleared because the designation changed.",
      };
    default:
      return {
        clearedFields: [],
        message: "",
      };
  }
}

