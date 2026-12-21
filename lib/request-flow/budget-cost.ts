import type { BudgetAutosaveGradeInput, BudgetAutosaveInput, BudgetOptionsResult, SavedBudgetDetail } from './types';

/**
 * Pure cost calculation function for Revision 2 / Spec Section 15.2 Rule B2.
 *
 * Rules:
 * - Integer fils on the wire (no floating point arithmetic).
 * - Per-grade min and max = resources * salary * months.
 * - Full cost = sum of per-grade min and max across all ticked grades over the planning months.
 * - Requested amount = the full cost max, or the same sum over the capped months when
 *   budget_reserve_max_months is above 0 and below the planning months.
 * - Default reserveMaxMonths = 0 (reserves the whole duration).
 */

export interface BudgetCostGradeInput {
  gradeId?: string;
  salaryGradeId?: string;
  resources: number;
  minSalaryMinor: number;
  maxSalaryMinor: number;
}

export interface BudgetCostGradeResult {
  gradeId?: string;
  salaryGradeId?: string;
  resources: number;
  minSalaryMinor: number;
  maxSalaryMinor: number;
  minCostMinor: number;
  maxCostMinor: number;
}

export interface BudgetCostResult {
  grades: BudgetCostGradeResult[];
  fullCostMinMinor: number;
  fullCostMaxMinor: number;
  requestedAmountMinor: number;
  fullCostMonths: number | null;
  reserveMonths: number | null;
}

export function budgetCost(
  grades: readonly BudgetCostGradeInput[],
  months: number | null | undefined,
  reserveMaxMonths: number = 0,
): BudgetCostResult {
  const cleanMonths =
    months !== null && months !== undefined && !isNaN(months) && months > 0
      ? Math.floor(months)
      : null;

  const cleanReserveSetting =
    reserveMaxMonths !== null && reserveMaxMonths !== undefined && !isNaN(reserveMaxMonths)
      ? Math.max(0, Math.floor(reserveMaxMonths))
      : 0;

  const reserveMonths =
    cleanMonths !== null
      ? cleanReserveSetting > 0 && cleanReserveSetting < cleanMonths
        ? cleanReserveSetting
        : cleanMonths
      : null;

  let totalFullCostMinBig = BigInt(0);
  let totalFullCostMaxBig = BigInt(0);
  let totalRequestedBig = BigInt(0);

  const gradeResults: BudgetCostGradeResult[] = [];

  for (const g of grades) {
    const resBig = BigInt(Math.max(0, Math.floor(g.resources || 0)));
    const minSalBig = BigInt(Math.max(0, Math.floor(g.minSalaryMinor || 0)));
    const maxSalBig = BigInt(Math.max(0, Math.floor(g.maxSalaryMinor || 0)));

    const mBig = cleanMonths !== null ? BigInt(cleanMonths) : BigInt(0);
    const rBig = reserveMonths !== null ? BigInt(reserveMonths) : BigInt(0);

    const minCostBig = resBig * minSalBig * mBig;
    const maxCostBig = resBig * maxSalBig * mBig;
    const reqCostBig = resBig * maxSalBig * rBig;

    totalFullCostMinBig += minCostBig;
    totalFullCostMaxBig += maxCostBig;
    totalRequestedBig += reqCostBig;

    gradeResults.push({
      gradeId: g.gradeId,
      salaryGradeId: g.salaryGradeId,
      resources: g.resources,
      minSalaryMinor: g.minSalaryMinor,
      maxSalaryMinor: g.maxSalaryMinor,
      minCostMinor: Number(minCostBig),
      maxCostMinor: Number(maxCostBig),
    });
  }

  return {
    grades: gradeResults,
    fullCostMinMinor: Number(totalFullCostMinBig),
    fullCostMaxMinor: Number(totalFullCostMaxBig),
    requestedAmountMinor: Number(totalRequestedBig),
    fullCostMonths: cleanMonths,
    reserveMonths,
  };
}

export function formatFilsToAed(fils: number | null | undefined): string {
  if (typeof fils !== 'number' || !Number.isFinite(fils)) return 'AED 0.00';
  const sign = fils < 0 ? '-' : '';
  const absFils = Math.abs(fils);
  const dirhams = Math.floor(absFils / 100);
  const remFils = absFils % 100;
  return `${sign}AED ${dirhams.toLocaleString('en-US')}.${remFils.toString().padStart(2, '0')}`;
}

export function budgetStepAmounts(
  grades: readonly BudgetAutosaveGradeInput[],
  options: BudgetOptionsResult | null,
  saved: SavedBudgetDetail | null,
  draft: BudgetAutosaveInput | null,
) {
  const cost = draft?.grades === undefined && saved?.cost
    ? saved.cost
    : budgetCost(grades.map(grade => {
      const offered = options?.grades.find(item => item.gradeId === grade.gradeId);
      const previous = saved?.grades?.find(item => item.gradeId === grade.gradeId);
      return {
        ...grade,
        minSalaryMinor: offered?.minSalaryMinor ?? previous?.salaryMinMinor ?? 0,
        maxSalaryMinor: offered?.maxSalaryMinor ?? previous?.salaryMaxMinor ?? 0,
      };
    }), options?.months ?? saved?.cost.fullCostMonths ?? 3, options?.reserveMonths ?? saved?.cost.reserveMonths ?? 0);

  const selectedId = draft?.selectedBudgetLineId;
  const available = options?.lines.find(line => line.budgetLineId === selectedId)?.availableMinor ?? 0;
  const coveredMinor = draft?.fundingType === 'UNBUDGETED' ? 0
    : draft?.lines !== undefined ? draft.lines.reduce((sum, line) => sum + line.amountMinor, 0)
    : selectedId === undefined ? (saved?.lines ?? []).reduce((sum, line) => sum + line.allocatedMinor, 0)
    : Math.min(cost.requestedAmountMinor, Math.max(0, available));
  const hasLines = draft?.lines !== undefined ? draft.lines.length > 0
    : selectedId !== undefined ? Boolean(selectedId)
    : Boolean(saved?.lines.length);

  return { cost, coveredMinor, hasLines };
}

export function parseAedToFils(val: string): number {
  const clean = val.replace(/[^0-9.]/g, '');
  if (!clean) return 0;
  const parts = clean.split('.');
  const dirhams = parseInt(parts[0] || '0', 10);
  const filsStr = (parts[1] || '').padEnd(2, '0').slice(0, 2);
  const fils = parseInt(filsStr || '0', 10);
  return dirhams * 100 + fils;
}
