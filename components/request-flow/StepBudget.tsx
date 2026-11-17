"use client";

import { useReducedMotion } from 'motion/react';
import React, { useState, useEffect, useMemo, useId } from 'react';
import { AlertTriangle, Banknote, Building2, Check, User, CircleAlert } from 'lucide-react';
import styles from './BudgetStep.module.css';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CardRadioGroup, type CardOption } from './CardRadioGroup';
import { budgetCost, type BudgetCostResult } from '@/lib/request-flow/budget-cost';
import type {
  AnswerKey,
  BudgetAutosaveInput,
  BudgetOptionLine,
  BudgetOptionsResult,
  ChosenAnswer,
  FundingType,
  RequestCatalog,
  SavedBudgetDetail,
} from '@/lib/request-flow/types';
import { optionsFor } from '@/lib/request-flow/answers';

interface StepBudgetProps {
  requestId: string;
  catalog: RequestCatalog;
  resources: number;
  roleName?: string;
  levelName?: string;
  locationName?: string;
  options: BudgetOptionsResult | null;
  optionsLoading?: boolean;
  optionsError?: string | null;
  onRetryOptions?: () => void;
  savedBudget: SavedBudgetDetail | null;
  answers: Record<AnswerKey, ChosenAnswer | null>;
  onSelectAnswer: (key: AnswerKey, value: string, label: string) => void;
  onBudgetChange: (budget: BudgetAutosaveInput) => void;
}

export function formatFilsToAed(fils: number | null | undefined): string {
  if (typeof fils !== 'number' || !Number.isFinite(fils)) return 'AED 0.00';
  const sign = fils < 0 ? '-' : '';
  const absFils = Math.abs(fils);
  const dirhams = Math.floor(absFils / 100);
  const remFils = absFils % 100;
  return `${sign}AED ${dirhams.toLocaleString('en-US')}.${remFils.toString().padStart(2, '0')}`;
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

function BudgetDataLoading({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-4 rounded-xl border border-border p-4" data-testid={`loading-${label === 'grades' ? 'grades' : 'budget-lines'}`}>
      <p className="text-sm text-muted-foreground">Loading {label}…</p>
      <div aria-hidden="true" className="space-y-4">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex items-center gap-4">
            <Skeleton className="size-6 shrink-0 motion-reduce:after:animate-none" />
            <Skeleton className="h-5 flex-1 motion-reduce:after:animate-none" />
            <Skeleton className="h-8 w-24 motion-reduce:after:animate-none" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function StepBudget({
  requestId,
  catalog,
  resources,
  roleName = 'Role',
  levelName = 'Level',
  locationName = 'Location',
  options,
  optionsLoading = false,
  optionsError = null,
  onRetryOptions,
  savedBudget,
  answers,
  onSelectAnswer,
  onBudgetChange,
}: StepBudgetProps) {
  const reasonHelpId = useId();
  const reducedMotion = useReducedMotion();

  // Part A: Grades state
  // Grade map: gradeId -> resources placed
  const [selectedGrades, setSelectedGrades] = useState<Record<string, number>>(() => {
    if (savedBudget?.cost?.grades?.length) {
      const map: Record<string, number> = {};
      for (const g of savedBudget.cost.grades) {
        if (g.gradeId) map[g.gradeId] = g.resources;
      }
      return map;
    }
    return {};
  });

  // Part B: Funding type state
  const [fundingType, setFundingType] = useState<FundingType | null>(() => {
    return savedBudget?.fundingType ?? null;
  });

  // Reason for UNBUDGETED
  const [reason, setReason] = useState<string>(() => {
    return savedBudget?.additionalBudgetReason ?? '';
  });

  // Budget line allocations: lineId -> amount in fils
  const [lineAllocations, setLineAllocations] = useState<Record<string, number>>(() => {
    if (savedBudget?.lines?.length) {
      const map: Record<string, number> = {};
      for (const l of savedBudget.lines) {
        map[l.budgetLineId] = l.allocatedMinor;
      }
      return map;
    }
    return {};
  });

  // Sync from savedBudget when it loads or refreshes
  useEffect(() => {
    if (savedBudget) {
      if (savedBudget.fundingType) setFundingType(savedBudget.fundingType);
      if (savedBudget.additionalBudgetReason !== undefined) {
        setReason(savedBudget.additionalBudgetReason || '');
      }
      if (savedBudget.cost?.grades?.length) {
        const map: Record<string, number> = {};
        for (const g of savedBudget.cost.grades) {
          if (g.gradeId) map[g.gradeId] = g.resources;
        }
        setSelectedGrades(map);
      }
      if (savedBudget.lines?.length) {
        const map: Record<string, number> = {};
        for (const l of savedBudget.lines) {
          map[l.budgetLineId] = l.allocatedMinor;
        }
        setLineAllocations(map);
      }
    }
  }, [savedBudget]);

  const planningMonths = options?.months ?? 3;

  // Calculate live cost
  const costCalculation: BudgetCostResult = useMemo(() => {
    const gradesInput = Object.entries(selectedGrades).map(([gradeId, resCount]) => {
      const optGrade = options?.grades?.find((g) => g.gradeId === gradeId);
      return {
        gradeId,
        resources: resCount,
        minSalaryMinor: optGrade?.minSalaryMinor ?? 0,
        maxSalaryMinor: optGrade?.maxSalaryMinor ?? 0,
      };
    });
    return budgetCost(gradesInput, planningMonths, options?.reserveMonths ?? 0);
  }, [selectedGrades, options, planningMonths]);

  const requestedAmountMinor = costCalculation.requestedAmountMinor;
  const totalTickedResources = Object.values(selectedGrades).reduce((a, b) => a + b, 0);

  const totalAllocatedFils = Object.values(lineAllocations).reduce((sum, amount) => sum + amount, 0);
  const fundingDifference = requestedAmountMinor - totalAllocatedFils;
  const fullCostMax = costCalculation.fullCostMaxMinor;
  const fullCostMin = costCalculation.fullCostMinMinor;
  const showFundingCoverage = fundingType === 'BUDGETED' || fundingType === 'UNALLOCATED';

  const overdrawnLines = showFundingCoverage
    ? (options?.lines ?? []).filter((line) => (lineAllocations[line.budgetLineId] ?? 0) > line.availableMinor)
    : [];
  const gradeChartData = costCalculation.grades.map((grade) => ({
    name: options?.grades.find((item) => item.gradeId === grade.gradeId)?.code ?? 'Saved grade',
    minimum: grade.minCostMinor / 100,
    maximum: grade.maxCostMinor / 100,
  }));
  const compactAed = (value: number) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(value);

  // Notify parent of budget changes
  const emitChange = (
    nextGrades: Record<string, number>,
    nextFunding: FundingType | null,
    nextReason: string,
    nextLines: Record<string, number>,
  ) => {
    const gradesPayload = Object.entries(nextGrades)
      .filter(([_, count]) => count > 0)
      .map(([gradeId, count]) => ({ gradeId, resources: count }));

    const linesPayload =
      nextFunding === 'UNBUDGETED'
        ? []
        : Object.entries(nextLines)
            .filter(([_, amt]) => amt > 0)
            .map(([budgetLineId, amountMinor]) => ({ budgetLineId, amountMinor }));

    onBudgetChange({
      fundingType: nextFunding,
      additionalBudgetReason: nextFunding === 'UNBUDGETED' ? nextReason : null,
      grades: gradesPayload,
      lines: linesPayload,
    });
  };

  // Grade toggle / change handlers
  const handleGradeToggle = (gradeId: string, minSal: number, maxSal: number) => {
    const current = selectedGrades[gradeId];
    const next = { ...selectedGrades };
    if (current !== undefined) {
      delete next[gradeId];
    } else {
      // Default to 1 resource or remaining resources needed
      const remaining = Math.max(1, resources - totalTickedResources);
      next[gradeId] = remaining;
    }
    setSelectedGrades(next);
    emitChange(next, fundingType, reason, lineAllocations);
  };

  const handleGradeCountChange = (gradeId: string, countStr: string) => {
    const count = parseInt(countStr, 10);
    const validCount = isNaN(count) || count < 1 ? 1 : count;
    const next = { ...selectedGrades, [gradeId]: validCount };
    setSelectedGrades(next);
    emitChange(next, fundingType, reason, lineAllocations);
  };

  // Funding type handler
  const handleFundingTypeChange = (ft: FundingType) => {
    setFundingType(ft);
    let nextLines = lineAllocations;
    if (ft === 'UNBUDGETED') {
      nextLines = {};
      setLineAllocations({});
    }
    emitChange(selectedGrades, ft, reason, nextLines);
  };

  // Line allocation toggle / amount change handlers
  const handleLineToggle = (line: BudgetOptionLine) => {
    const current = lineAllocations[line.budgetLineId];
    const next = { ...lineAllocations };
    if (current !== undefined) {
      delete next[line.budgetLineId];
    } else {
      // If first line picked, pre-fill with whole requested amount (Rule B7)
      const existingSum = Object.values(lineAllocations).reduce((a, b) => a + b, 0);
      const needed = Math.max(0, requestedAmountMinor - existingSum);
      next[line.budgetLineId] = needed > 0 ? needed : line.availableMinor;
    }
    setLineAllocations(next);
    emitChange(selectedGrades, fundingType, reason, next);
  };

  const handleLineAmountChange = (budgetLineId: string, aedInput: string) => {
    const fils = parseAedToFils(aedInput);
    const next = { ...lineAllocations, [budgetLineId]: fils };
    setLineAllocations(next);
    emitChange(selectedGrades, fundingType, reason, next);
  };

  // Part C: Cost basis options
  const costBasisOptions: CardOption[] = optionsFor(catalog, 'costBasis').map((opt) => ({
    value: opt.value,
    label: opt.label,
    hint: opt.hint,
    testId: `option-card-costBasis-${opt.value}`,
  }));

  const dataReady = !optionsLoading && !optionsError;
  const noGradesAvailable = !options?.grades || options.grades.length === 0;

  return (
    <div className={styles.budget} data-testid="step-budget-container">
        {optionsError && (
          <Alert variant="destructive">
            <AlertTriangle aria-hidden="true" />
            <AlertTitle>Budget data unavailable</AlertTitle>
            <AlertDescription>
              <p>{optionsError}</p>
              <Button type="button" variant="outline" onClick={onRetryOptions}>Retry loading</Button>
            </AlertDescription>
          </Alert>
        )}
        {dataReady && !noGradesAvailable && (
          <div className={styles.overview}>
            <div className={styles.overviewCost}>
              <p className={styles.measureLabel}>Requested allocation</p>
              <p className={styles.amount} data-testid="requested-amount-display">{formatFilsToAed(requestedAmountMinor)}</p>
              <p className={styles.caption}>
                {costCalculation.reserveMonths ?? planningMonths} months reserved · {planningMonths} months planned
              </p>
            </div>
            <div className={styles.overviewProgress}>
              <p className={styles.measureLabel}>Positions allocated</p>
              <p className={styles.positionCount} data-testid="positions-allocated-count">
                {totalTickedResources} <span>of {resources}</span>
              </p>
              <progress
                className={styles.meter}
                aria-label="Positions allocated"
                aria-valuetext={`${totalTickedResources} of ${resources} positions`}
                max={Math.max(resources, 1)}
                value={Math.min(totalTickedResources, resources)}
              />
              {totalTickedResources !== resources && (
                <p className={styles.caption} data-testid="positions-mismatch-msg">
                  {totalTickedResources < resources
                    ? `${resources - totalTickedResources} remaining`
                    : `${totalTickedResources - resources} above target`}
                  . Positions across grades must add up to exactly {resources}.
                </p>
              )}
            </div>
          </div>
        )}
      <div className={styles.workspace}>
        <div className={styles.controls}>
          {/* ============================================================ */}
          {/* PART A: GRADES (Spec 15.2 A) */}
          {/* ============================================================ */}
          <Card className="space-y-5 p-4 sm:p-6">
            <div>
              <h2 className="text-lg font-bold text-foreground">A. Grades & Cost Range</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Pick one or more grades and enter the number of positions for each. Total positions must equal{' '}
                <strong className="text-foreground">{resources}</strong>.
              </p>
            </div>

            {optionsLoading ? <BudgetDataLoading label="grades" /> : optionsError ? null : noGradesAvailable ? (
              <div
                data-testid="no-grades-warning"
                className="p-4 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 text-sm flex items-start gap-3"
              >
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="font-semibold">No grades available</p>
                  <p className="mt-0.5">
                    No grades are set up for {roleName}, {levelName}, {locationName}. Ask HR to add them, or change the
                    level or location.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div tabIndex={0} role="region" aria-label="Grade allocation" className="overflow-x-auto border border-border rounded-xl focus-visible:outline-2 focus-visible:outline-ring">
                  <table className="w-full text-left text-sm" data-testid="grades-table">
                    <thead className="bg-muted/50 border-b border-border text-xs uppercase text-muted-foreground font-semibold">
                      <tr>
                        <th scope="col" className="p-3 w-12 text-center">Select</th>
                        <th scope="col" className="p-3">Grade</th>
                        <th scope="col" className="p-3">Monthly Salary Range</th>
                        <th scope="col" className="p-3 w-36">Positions</th>
                        <th scope="col" className="p-3 text-right">Cost ({planningMonths} mo)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {options?.grades.map((grade) => {
                        const isSelected = selectedGrades[grade.gradeId] !== undefined;
                        const count = selectedGrades[grade.gradeId] ?? 0;
                        const gradeCost = costCalculation.grades.find((g) => g.gradeId === grade.gradeId);

                        return (
                          <tr
                            key={grade.gradeId}
                            data-testid={`grade-row-${grade.code}`}
                            className={`transition-colors ${
                              isSelected ? 'bg-primary/5 dark:bg-primary/10' : 'hover:bg-muted/30'
                            }`}
                          >
                            <td className="p-3 text-center">
                              <input
                                type="checkbox"
                                data-testid={`grade-checkbox-${grade.code}`}
                                aria-label={`Select grade ${grade.code}`}
                                checked={isSelected}
                                onChange={() =>
                                  handleGradeToggle(grade.gradeId, grade.minSalaryMinor, grade.maxSalaryMinor)
                                }
                                className="w-4 h-4 rounded border-border text-primary focus:ring-primary min-h-[24px] min-w-[24px] cursor-pointer"
                              />
                            </td>
                            <td className="p-3">
                              <div className="font-semibold text-foreground">{grade.code}</div>
                              <div className="text-xs text-muted-foreground">{grade.name}</div>
                            </td>
                            <td className="p-3 tabular-nums text-xs">
                              {formatFilsToAed(grade.minSalaryMinor)} – {formatFilsToAed(grade.maxSalaryMinor)} / mo
                            </td>
                            <td className="p-3">
                              {isSelected ? (
                                <Input
                                  type="number"
                                  min={1}
                                  max={resources}
                                  value={count}
                                  data-testid={`grade-count-input-${grade.code}`}
                                  aria-label={`Number of positions for grade ${grade.code}`}
                                  onChange={(e) => handleGradeCountChange(grade.gradeId, e.target.value)}
                                  className="w-24 h-9 min-h-[36px] tabular-nums text-sm"
                                />
                              ) : (
                                <span className="text-xs text-muted-foreground italic">—</span>
                              )}
                            </td>
                            <td className="p-3 text-right tabular-nums text-xs font-medium">
                              {isSelected && gradeCost ? (
                                <span>
                                  {formatFilsToAed(gradeCost.minCostMinor)} – {formatFilsToAed(gradeCost.maxCostMinor)}
                                </span>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

              </div>
            )}
          </Card>

          {/* ============================================================ */}
          {/* PART B: FUNDING TYPE & BUDGET LINES (Spec 15.2 B) */}
          {/* ============================================================ */}
          <Card className="space-y-5 p-4 sm:p-6">
            <div>
              <h2 className="text-lg font-bold text-foreground">B. Funding & Budget Allocation</h2>
              <p className="text-sm text-muted-foreground mt-1">
                {dataReady ? <>Specify where the funding comes from to cover the requested{' '}
                <strong className="text-foreground tabular-nums">{formatFilsToAed(requestedAmountMinor)}</strong>.</> : 'Choose how this requisition will be funded.'}
              </p>
            </div>

            {/* Funding Type selection */}
            <div className="space-y-3">
              <label className="text-sm font-semibold text-foreground">Funding Type *</label>
              <div className={styles.fundingChoices} data-testid="funding-type-radiogroup">
                {(
                  [
                    { type: 'BUDGETED', icon: Banknote, title: 'Budgeted', desc: 'Planned requisition from available department line' },
                    { type: 'UNALLOCATED', icon: Building2, title: 'Unallocated', desc: 'Unplanned, but unit has available free budget' },
                    { type: 'UNBUDGETED', icon: CircleAlert, title: 'Unbudgeted', desc: 'No budget exists; requires Finance approval' },
                  ] as const
                ).map((ft) => {
                  const isSelected = fundingType === ft.type;
                  return (
                    <button
                      key={ft.type}
                      type="button"
                      data-testid={`funding-type-card-${ft.type}`}
                      aria-pressed={isSelected}
                      onClick={() => handleFundingTypeChange(ft.type)}
                      className={styles.fundingChoice}
                    >
                      <div className={styles.fundingIconRow}>
                        <span className={styles.fundingIcon}><ft.icon size={19} aria-hidden="true" /></span>
                        <span className={styles.choiceMark} aria-hidden="true">{isSelected && <Check size={15} />}</span>
                      </div>
                      <div>
                        <div className="font-bold text-sm text-foreground flex items-center justify-between">
                          <span>{ft.title}</span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{ft.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Case 1: BUDGETED or UNALLOCATED -> Lines table */}
            {optionsLoading ? <BudgetDataLoading label="budget lines" /> : dataReady && showFundingCoverage && (
              <div className="space-y-4 pt-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">Available Budget Lines</h3>
                  <span className="text-xs text-muted-foreground">Fiscal Year: {options?.fiscalYear || 'Open'}</span>
                </div>

                <div tabIndex={0} role="region" aria-label="Available budget lines" className="overflow-x-auto border border-border rounded-xl focus-visible:outline-2 focus-visible:outline-ring">
                  <table className="w-full text-left text-sm" data-testid="budget-lines-table">
                    <thead className="bg-muted/50 border-b border-border text-xs uppercase text-muted-foreground font-semibold">
                      <tr>
                        <th scope="col" className="p-3 w-12 text-center">Pick</th>
                        <th scope="col" className="p-3">Line Code & Name</th>
                        <th scope="col" className="p-3">Type / Unit</th>
                        <th scope="col" className="p-3">Owner</th>
                        <th scope="col" className="p-3 text-right">Available</th>
                        <th scope="col" className="p-3 w-40 text-right">Allocated (AED)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {options?.lines?.map((line) => {
                        const isSelected = lineAllocations[line.budgetLineId] !== undefined;
                        const allocatedFils = lineAllocations[line.budgetLineId] ?? 0;
                        const allocatedAed = (allocatedFils / 100).toFixed(2);
                        const excess = allocatedFils - line.availableMinor;
                        const errorId = `line-limit-${line.budgetLineId}`;

                        return (
                          <tr
                            key={line.budgetLineId}
                            data-testid={`line-row-${line.code}`}
                            className={`transition-colors ${
                              isSelected ? 'bg-primary/5 dark:bg-primary/10' : 'hover:bg-muted/30'
                            }`}
                          >
                            <td className="p-3 text-center">
                              <input
                                type="checkbox"
                                data-testid={`line-checkbox-${line.code}`}
                                aria-label={`Select line ${line.code}`}
                                checked={isSelected}
                                onChange={() => handleLineToggle(line)}
                                className="w-4 h-4 rounded border-border text-primary focus:ring-primary min-h-[24px] min-w-[24px] cursor-pointer"
                              />
                            </td>
                            <td className="p-3">
                              <div className="font-semibold text-foreground">{line.code}</div>
                              <div className="text-xs text-muted-foreground">{line.name}</div>
                            </td>
                            <td className="p-3 text-xs">
                              <span className="font-semibold text-foreground">{line.expenseType}</span>
                              <div className="text-muted-foreground">{line.unitName}</div>
                            </td>
                            <td className="p-3 text-xs">
                              <div className="flex items-center gap-1.5 text-foreground">
                                <User className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                                <span>{line.ownerName || 'No owner assigned'}</span>
                              </div>
                            </td>
                            <td className="p-3 text-right tabular-nums text-xs font-semibold text-foreground">
                              {formatFilsToAed(line.availableMinor)}
                            </td>
                            <td className="p-3 text-right">
                              {isSelected ? (
                                <>
                                <Input
                                  type="number"
                                  step="0.01"
                                  min={0.01}
                                  data-testid={`line-allocation-input-${line.code}`}
                                  aria-label={`Allocation amount for line ${line.code}`}
                                  aria-invalid={excess > 0}
                                  aria-describedby={excess > 0 ? errorId : undefined}
                                  value={allocatedAed}
                                  onChange={(e) => handleLineAmountChange(line.budgetLineId, e.target.value)}
                                  className="w-32 h-9 min-h-[36px] ml-auto text-right tabular-nums text-sm"
                                />
                                {excess > 0 && (
                                  <p id={errorId} role="alert" className="mt-2 text-xs text-destructive" data-testid={`line-limit-error-${line.code}`}>
                                    Exceeds available budget by {formatFilsToAed(excess)}. Reduce this amount or use another line.
                                  </p>
                                )}
                                </>
                              ) : (
                                <span className="text-xs text-muted-foreground italic">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

              </div>
            )}

            {/* Case 2: UNBUDGETED -> Reason textarea */}
            {fundingType === 'UNBUDGETED' && (
              <div className="space-y-3 pt-2" data-testid="unbudgeted-reason-container">
                <div className="flex items-center justify-between">
                  <label htmlFor="additional-budget-reason" className="text-sm font-semibold text-foreground">
                    Reason for Additional Unbudgeted Request *
                  </label>
                  <span className="text-xs text-muted-foreground">20 to 1,000 characters</span>
                </div>
                <Textarea
                  id="additional-budget-reason"
                  data-testid="additional-budget-reason"
                  aria-describedby={reasonHelpId}
                  placeholder="Explain why this role is required outside existing budget and how it will be funded..."
                  value={reason}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setReason(nextVal);
                    emitChange(selectedGrades, fundingType, nextVal, lineAllocations);
                  }}
                  rows={4}
                  className="resize-y min-h-[100px] text-sm"
                />
                <div id={reasonHelpId} className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Must be at least 20 characters for Finance review.</span>
                  <span className={reason.length >= 20 ? 'text-emerald-600' : 'text-amber-600'}>
                    {reason.length} / 1000
                  </span>
                </div>
              </div>
            )}
          </Card>

          {/* ============================================================ */}
          {/* PART C: COST BASIS (Spec 15.2 C) */}
          {/* ============================================================ */}
          <Card className="space-y-4 p-4 sm:p-6">
            <div>
              <h2 className="text-lg font-bold text-foreground">C. Cost Basis *</h2>
              <p className="text-sm text-muted-foreground mt-1">Select the cost basis model for this requisition.</p>
            </div>

            <CardRadioGroup
              treatment="compact"
              ariaLabel="Cost basis"
              options={costBasisOptions}
              selected={answers.costBasis?.value ?? null}
              onSelect={(value) => {
                const option = costBasisOptions.find((o) => o.value === value);
                onSelectAnswer('costBasis', value, option?.label ?? value);
              }}
              idPrefix="answer-costBasis"
              testId="radiogroup-costBasis"
            />
          </Card>
        </div>
        <aside className={styles.analysis} aria-label="Budget analysis">
          {dataReady && !noGradesAvailable && (
            <section className={styles.chart} aria-label="Full cost by grade">
              <div className={styles.chartHeader}><h3>Full cost by grade</h3><span>{planningMonths} months · AED</span></div>
              {gradeChartData.length ? (
                <>
                  <ChartContainer config={{ minimum: { label: 'Minimum', color: 'var(--foreground)' }, maximum: { label: 'Maximum', color: 'var(--primary)' } }} className="w-full aspect-auto mt-5" style={{ height: Math.max(180, gradeChartData.length * 72) }}>
                    <BarChart accessibilityLayer data={gradeChartData} layout="vertical" margin={{ left: 0, right: 12 }}>
                      <CartesianGrid horizontal={false} />
                      <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} width={58} tickFormatter={(value: string) => value.length > 8 ? `${value.slice(0, 7)}…` : value} />
                      <XAxis type="number" tickFormatter={compactAed} tickLine={false} axisLine={false} tickMargin={8} />
                      <ChartTooltip content={<ChartTooltipContent formatter={(value, name) => <span>{name === 'minimum' ? 'Minimum' : 'Maximum'}: {formatFilsToAed(Math.round(Number(value) * 100))}</span>} />} />
                      <Bar dataKey="minimum" fill="var(--color-minimum)" radius={3} maxBarSize={12} isAnimationActive={reducedMotion === false} animationDuration={350} animationEasing="ease-out" />
                      <Bar dataKey="maximum" fill="var(--color-maximum)" radius={3} maxBarSize={12} isAnimationActive={reducedMotion === false} animationDuration={350} animationEasing="ease-out" />
                    </BarChart>
                  </ChartContainer>
                  <div className={styles.legend}><span>Minimum</span><span>Maximum</span></div>
                  <dl className={styles.summary} data-testid="full-cost-display">
                    <div><dt>Total minimum</dt><dd>{formatFilsToAed(fullCostMin)}</dd></div>
                    <div><dt>Total maximum</dt><dd>{formatFilsToAed(fullCostMax)}</dd></div>
                  </dl>
                </>
              ) : <p className={styles.caption}>Select grades to compare estimated costs.</p>}
              {options?.reserveMonths && options.reserveMonths < planningMonths ? (
                <p className={styles.caption} data-testid="reserve-cost-notice">Allocation reserves {options.reserveMonths} months of the full cost.</p>
              ) : null}
            </section>
          )}
          {dataReady && showFundingCoverage && (
            <section className={styles.chart} aria-label="Funding coverage">
              <div className={styles.chartHeader}><h3>Funding coverage</h3><span>AED</span></div>
              <ChartContainer config={{ amount: { label: 'Amount', color: 'var(--foreground)' } }} className="w-full aspect-auto h-36 mt-4">
                <BarChart accessibilityLayer layout="vertical" data={[
                  { name: 'Requested', amount: requestedAmountMinor / 100, fill: 'var(--foreground)' },
                  { name: 'Allocated', amount: totalAllocatedFils / 100, fill: overdrawnLines.length ? 'var(--destructive)' : 'var(--primary)' },
                ]} margin={{ right: 12 }}>
                  <CartesianGrid horizontal={false} />
                  <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={70} />
                  <XAxis type="number" tickFormatter={compactAed} tickLine={false} axisLine={false} />
                  <ChartTooltip content={<ChartTooltipContent formatter={(value) => formatFilsToAed(Math.round(Number(value) * 100))} />} />
                  <Bar dataKey="amount" radius={3} maxBarSize={18} isAnimationActive={reducedMotion === false} animationDuration={350} animationEasing="ease-out" />
                </BarChart>
              </ChartContainer>
              <dl className={styles.summary}>
                <div><dt>Allocated</dt><dd>{formatFilsToAed(totalAllocatedFils)}</dd></div>
                <div><dt>{fundingDifference >= 0 ? 'Still to allocate' : 'Over allocated'}</dt><dd>{formatFilsToAed(Math.abs(fundingDifference))}</dd></div>
              </dl>
              <div aria-live="polite" className="mt-4">
                {overdrawnLines.length > 0 ? (
                  <Alert variant="destructive" data-testid="budget-line-limit-warning">
                    <AlertTriangle aria-hidden="true" />
                    <AlertTitle className="line-clamp-none">Budget line limit exceeded</AlertTitle>
                    <AlertDescription>{overdrawnLines.map((line) => line.code).join(', ')}: reduce allocations to the available balance or split funding across other lines.</AlertDescription>
                  </Alert>
                ) : requestedAmountMinor > 0 && fundingDifference === 0 ? (
                  <p className={styles.match}><Check size={16} aria-hidden="true" /> Line amounts match requested amount</p>
                ) : <p className={styles.caption}>{requestedAmountMinor === 0 ? 'Select grades to set the requested amount.' : fundingDifference > 0 ? 'Allocate the remaining amount to budget lines.' : 'Reduce allocations to match the requested amount.'}</p>}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
