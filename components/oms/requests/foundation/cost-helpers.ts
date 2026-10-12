/**
 * Resource Request Financial & Cost Calculation Engine
 * 
 * Provides deterministic mathematical functions for:
 * - perPerson = monthlyRate x months
 * - lineTotal = perPerson x numberOfPeople
 * - budgetCheck(budgetLine, amount) -> WITHIN / EXCEEDS with shortfall
 * - rateRange(jobGradeId, engagementModelId) -> composite salary + service charge bands
 */

import { RequestLine } from "./requisition.types";
import { getVendorRateCards } from "@/src/lib/demo-data/queries";

export interface BudgetCheckResult {
  status: "WITHIN" | "EXCEEDS";
  shortfall: number; // 0 if WITHIN, positive amount in AED if EXCEEDS
  availableAmount: number; // in AED
  requestedAmount: number; // in AED
  remainingAfterRequest: number; // in AED (can be negative if shortfall)
  isWithinBudget: boolean;
  message: string;
}

export interface RateRangeResult {
  min: number; // in AED (alias for minMonthlyRate)
  max: number; // in AED (alias for maxMonthlyRate)
  minMonthlyRate: number; // in AED
  maxMonthlyRate: number; // in AED
  currency: "AED";
  hasData: boolean;
  benchmarkSource?: string;
}

/**
 * Calculates total engagement cost per individual person
 * Formula: perPerson = monthlyRate x durationMonths
 */
export function calculatePerPersonCost(
  monthlyRate: number,
  durationMonths: number
): number {
  if (isNaN(monthlyRate) || monthlyRate < 0) return 0;
  if (isNaN(durationMonths) || durationMonths < 0) return 0;
  return Math.round(monthlyRate * durationMonths);
}

/**
 * Calculates total financial commitment for a single request line
 * Formula: lineTotal = perPerson x numberOfPeople
 */
export function calculateLineTotal(
  monthlyRate: number,
  durationMonths: number,
  numberOfPeople: number
): number {
  if (isNaN(numberOfPeople) || numberOfPeople < 0) return 0;
  const perPerson = calculatePerPersonCost(monthlyRate, durationMonths);
  return Math.round(perPerson * numberOfPeople);
}

/**
 * Calculates estimated monthly rate from total estimate
 */
export function calculateMonthlyRate(
  lineTotal: number,
  durationMonths: number,
  numberOfPeople: number
): number {
  const people = numberOfPeople || 1;
  const months = durationMonths || 12;
  return Math.round(lineTotal / people / months);
}

/**
 * Calculates aggregated grand total across all lines of a resource request
 */
export function calculateRequestTotal(lines: RequestLine[]): number {
  if (!lines || !Array.isArray(lines)) return 0;
  return lines.reduce((acc, line) => {
    return (
      acc +
      calculateLineTotal(
        line.commercials.estimatedMonthlyRate,
        line.assignment.durationMonths,
        line.commercials.numberOfPeople
      )
    );
  }, 0);
}

/**
 * Validates requested allocation against available budget balance
 * Returns WITHIN or EXCEEDS and the shortfall amount in AED
 * 
 * @param availableAmount Available funds in AED (or budget line object with availableAmount/available)
 * @param requestedAmount Total requested allocation in AED
 */
export function budgetCheck(
  availableAmount: number | { availableAmount?: number; available?: number },
  requestedAmount: number
): BudgetCheckResult {
  let effectiveAvailable = 0;

  if (typeof availableAmount === "number") {
    effectiveAvailable = availableAmount;
  } else if (availableAmount && typeof availableAmount === "object") {
    if (typeof availableAmount.availableAmount === "number") {
      effectiveAvailable = availableAmount.availableAmount;
    } else if (typeof availableAmount.available === "number") {
      // If minor units (fils), convert to AED
      effectiveAvailable =
        availableAmount.available > 1000000
          ? Math.round(availableAmount.available / 100)
          : availableAmount.available;
    }
  }

  const safeRequested = Math.max(0, requestedAmount || 0);
  const remaining = effectiveAvailable - safeRequested;
  const isWithin = remaining >= 0;
  const shortfall = isWithin ? 0 : Math.abs(remaining);

  return {
    status: isWithin ? "WITHIN" : "EXCEEDS",
    shortfall,
    availableAmount: effectiveAvailable,
    requestedAmount: safeRequested,
    remainingAfterRequest: remaining,
    isWithinBudget: isWithin,
    message: isWithin
      ? `The requested amount is within the available budget (remaining: AED ${remaining.toLocaleString("en-US")}).`
      : `The requested amount exceeds the available budget by AED ${shortfall.toLocaleString("en-US")}.`,
  };
}

/**
 * Determines estimated monthly rate range for a given job grade and engagement model
 * Calculates from grade benefits plus vendor service charges across published rate cards.
 * 
 * Fallback values are benchmarked to enterprise scales if vendor records are empty.
 */
export function rateRange(
  jobGradeId: string,
  engagementModelId?: string
): RateRangeResult {
  if (!jobGradeId) {
    return {
      min: 0,
      max: 0,
      minMonthlyRate: 0,
      maxMonthlyRate: 0,
      currency: "AED",
      hasData: false,
    };
  }

  const cleanGrade = jobGradeId.toUpperCase().trim();

  try {
    // 1. Inspect published vendor rate cards from demo data
    const rateCards = getVendorRateCards("ven-falcon");
    const activeRateCards = rateCards.filter(
      (rc) => rc.status === "PUBLISHED" || rc.status === "DRAFT"
    );

    const matchingGrades: Array<{
      minMonthly: number;
      maxMonthly: number;
      serviceCharge: number;
    }> = [];

    for (const card of activeRateCards) {
      for (const g of card.grades) {
        if (g.gradeCode.toUpperCase() === cleanGrade) {
          // fils to AED monthly
          const minAED = g.minSalary ? Math.round(g.minSalary / 12 / 100) : 0;
          const maxAED = g.maxSalary ? Math.round(g.maxSalary / 12 / 100) : 0;
          const serviceCharge = (g.serviceChargePercent || 14) / 100;

          // Rate card monthlyRate or calculated from salary + service charge
          const baseMonthly = g.monthlyRate
            ? Math.round(g.monthlyRate / 100)
            : minAED;

          const calculatedMin = Math.round(minAED * (1 + serviceCharge));
          const calculatedMax = Math.round(maxAED * (1 + serviceCharge));

          matchingGrades.push({
            minMonthly: calculatedMin || baseMonthly,
            maxMonthly: calculatedMax || Math.round(baseMonthly * 1.35),
            serviceCharge: g.serviceChargePercent || 14,
          });
        }
      }
    }

    if (matchingGrades.length > 0) {
      const minMonthlyRate = Math.min(...matchingGrades.map((m) => m.minMonthly));
      const maxMonthlyRate = Math.max(...matchingGrades.map((m) => m.maxMonthly));
      return {
        min: minMonthlyRate,
        max: maxMonthlyRate,
        minMonthlyRate,
        maxMonthlyRate,
        currency: "AED",
        hasData: true,
        benchmarkSource: "Published Vendor Rate Card (Falcon Tech)",
      };
    }
  } catch (err) {
    // Graceful fallback if demo-data query encounters an unseeded environment
  }

  // 2. Standard enterprise DIEZ grade salary & rate benchmarks
  const GRADE_BENCHMARKS: Record<string, { min: number; max: number }> = {
    G5: { min: 14000, max: 20000 },
    G6: { min: 18000, max: 26000 },
    G7: { min: 22000, max: 32000 },
    G8: { min: 28000, max: 42000 },
    G9: { min: 38000, max: 56000 },
    G10: { min: 52000, max: 78000 },
    "JG-BAND-C": { min: 22000, max: 32000 },
    "BAND-C": { min: 22000, max: 32000 },
    "JG-01": { min: 18000, max: 26000 },
  };

  const benchmark =
    GRADE_BENCHMARKS[cleanGrade] ||
    GRADE_BENCHMARKS[cleanGrade.replace(/^(JG-|BAND-)/, "")] || {
      min: 20000,
      max: 32000,
    };

  return {
    min: benchmark.min,
    max: benchmark.max,
    minMonthlyRate: benchmark.min,
    maxMonthlyRate: benchmark.max,
    currency: "AED",
    hasData: true,
    benchmarkSource: "DIEZ Enterprise Salary Band Benchmark",
  };
}
