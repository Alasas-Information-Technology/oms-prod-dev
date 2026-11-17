"use client";

import React, { useState, useEffect, useMemo, useId } from 'react';
import { AlertTriangle, Banknote, Building2, Check, User, Info } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CardRadioGroup, type CardOption } from './CardRadioGroup';
import { budgetCost, type BudgetCostResult } from '@/lib/request-flow/budget-cost';
import type {
  AnswerKey,
  BudgetAutosaveInput,
  BudgetOptionGrade,
  BudgetOptionLine,
  BudgetOptionsResult,
  ChosenAnswer,
  FundingType,
  RequestCatalog,
  SavedBudgetDetail,
} from '@/lib/request-flow/types';
import { optionsFor } from '@/lib/request-flow/answers';

interface StepBudgetProps {
  presentation?: 'worksheet';
  requestId: string;
  catalog: RequestCatalog;
  resources: number;
  roleName?: string;
  levelName?: string;
  locationName?: string;
  options: BudgetOptionsResult | null;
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

export function StepBudget({
  presentation,
  requestId,
  catalog,
  resources,
  roleName = 'Role',
  levelName = 'Level',
  locationName = 'Location',
  options,
  savedBudget,
  answers,
  onSelectAnswer,
  onBudgetChange,
}: StepBudgetProps) {
  const reasonHelpId = useId();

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
  const reserveMonths = options?.reserveMonths ?? planningMonths;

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

  const noGradesAvailable = !options?.grades || options.grades.length === 0;

  return (
    <div className="space-y-8" data-testid="step-budget-container">
      {/* ============================================================ */}
      {/* PART A: GRADES (Spec 15.2 A) */}
      {/* ============================================================ */}
      <Card data-worksheet-section={presentation} className="p-6 space-y-6">
        <div>
          <h2 className="text-lg font-bold text-foreground">A. Grades & Cost Range</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Pick one or more grades and enter the number of positions for each. Total positions must equal{' '}
            <strong className="text-foreground">{resources}</strong>.
          </p>
        </div>

        {noGradesAvailable ? (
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
            <div className="overflow-x-auto border border-border rounded-xl">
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
                        <td data-column="Select" className="p-3 text-center">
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
                        <td data-column="Grade" className="p-3">
                          <div>
                            <div className="font-semibold text-foreground">{grade.code}</div>
                            <div className="text-xs text-muted-foreground">{grade.name}</div>
                          </div>
                        </td>
                        <td data-column="Monthly salary range" className="p-3 font-mono text-xs">
                          {formatFilsToAed(grade.minSalaryMinor)} – {formatFilsToAed(grade.maxSalaryMinor)} / mo
                        </td>
                        <td data-column="Positions" className="p-3">
                          {isSelected ? (
                            <Input
                              type="number"
                              min={1}
                              max={resources}
                              value={count}
                              data-testid={`grade-count-input-${grade.code}`}
                              aria-label={`Number of positions for grade ${grade.code}`}
                              onChange={(e) => handleGradeCountChange(grade.gradeId, e.target.value)}
                              className="w-24 h-9 min-h-[36px] font-mono text-sm"
                            />
                          ) : (
                            <span className="text-xs text-muted-foreground italic">—</span>
                          )}
                        </td>
                        <td data-column="Cost" className="p-3 text-right font-mono text-xs font-medium">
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

            {/* Position balance & Cost summary */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-muted/30 border border-border">
              <div className="text-xs space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">Positions allocated:</span>
                  <span
                    data-testid="positions-allocated-count"
                    className={`font-mono font-bold ${
                      totalTickedResources === resources ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'
                    }`}
                  >
                    {totalTickedResources} of {resources}
                  </span>
                  {totalTickedResources === resources && (
                    <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  )}
                </div>
                {totalTickedResources !== resources && (
                  <p className="text-amber-700 dark:text-amber-300 text-[11px]" data-testid="positions-mismatch-msg">
                    Positions across grades must add up to exactly {resources}.
                  </p>
                )}
              </div>

              <div className="text-right space-y-1">
                <div className="text-xs text-muted-foreground">Full Cost ({planningMonths} months):</div>
                <div className="text-sm font-mono font-bold text-foreground" data-testid="full-cost-display">
                  {formatFilsToAed(costCalculation.fullCostMinMinor)} – {formatFilsToAed(costCalculation.fullCostMaxMinor)}
                </div>
                {options?.reserveMonths && options.reserveMonths < planningMonths ? (
                  <div className="text-[11px] text-muted-foreground" data-testid="reserve-cost-notice">
                    Full cost {formatFilsToAed(costCalculation.fullCostMaxMinor)} for {planningMonths} mo;{' '}
                    <strong className="text-foreground">{formatFilsToAed(requestedAmountMinor)}</strong> reserved now
                    for {options.reserveMonths} mo
                  </div>
                ) : (
                  <div className="text-[11px] text-muted-foreground">
                    Requested allocation amount:{' '}
                    <strong className="text-foreground font-mono" data-testid="requested-amount-display">
                      {formatFilsToAed(requestedAmountMinor)}
                    </strong>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* ============================================================ */}
      {/* PART B: FUNDING TYPE & BUDGET LINES (Spec 15.2 B) */}
      {/* ============================================================ */}
      <Card data-worksheet-section={presentation} className="p-6 space-y-6">
        <div>
          <h2 className="text-lg font-bold text-foreground">B. Funding & Budget Allocation</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Specify where the funding comes from to cover the requested{' '}
            <strong className="text-foreground font-mono">{formatFilsToAed(requestedAmountMinor)}</strong>.
          </p>
        </div>

        {/* Funding Type selection */}
        <div className="space-y-3">
          <label className="text-sm font-semibold text-foreground">Funding Type *</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" data-worksheet-funding={presentation} data-testid="funding-type-radiogroup">
            {(
              [
                { type: 'BUDGETED', title: 'Budgeted', desc: 'Planned requisition from available department line' },
                { type: 'UNALLOCATED', title: 'Unallocated', desc: 'Unplanned, but unit has available free budget' },
                { type: 'UNBUDGETED', title: 'Unbudgeted', desc: 'No budget exists; requires Finance approval' },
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
                  className={`p-4 rounded-xl border text-left transition-all min-h-[44px] flex flex-col justify-between ${
                    isSelected
                      ? 'border-primary bg-primary/10 shadow-xs ring-1 ring-primary'
                      : 'border-border bg-card hover:bg-muted/40'
                  }`}
                >
                  <div>
                    <div className="font-bold text-sm text-foreground flex items-center justify-between">
                      <span>{ft.title}</span>
                      {isSelected && <Check className="w-4 h-4 text-primary" aria-hidden="true" />}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{ft.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Case 1: BUDGETED or UNALLOCATED -> Lines table */}
        {(fundingType === 'BUDGETED' || fundingType === 'UNALLOCATED') && (
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">Available Budget Lines</h3>
              <span className="text-xs text-muted-foreground">Fiscal Year: {options?.fiscalYear || 'Open'}</span>
            </div>

            <div className="overflow-x-auto border border-border rounded-xl">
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

                    return (
                      <tr
                        key={line.budgetLineId}
                        data-testid={`line-row-${line.code}`}
                        className={`transition-colors ${
                          isSelected ? 'bg-primary/5 dark:bg-primary/10' : 'hover:bg-muted/30'
                        }`}
                      >
                        <td data-column="Pick" className="p-3 text-center">
                          <input
                            type="checkbox"
                            data-testid={`line-checkbox-${line.code}`}
                            aria-label={`Select line ${line.code}`}
                            checked={isSelected}
                            onChange={() => handleLineToggle(line)}
                            className="w-4 h-4 rounded border-border text-primary focus:ring-primary min-h-[24px] min-w-[24px] cursor-pointer"
                          />
                        </td>
                        <td data-column="Line code and name" className="p-3">
                          <div>
                            <div className="font-semibold text-foreground">{line.code}</div>
                            <div className="text-xs text-muted-foreground">{line.name}</div>
                          </div>
                        </td>
                        <td data-column="Type / unit" className="p-3 text-xs">
                          <div>
                            <span className="font-semibold text-foreground">{line.expenseType}</span>
                            <div className="text-muted-foreground">{line.unitName}</div>
                          </div>
                        </td>
                        <td data-column="Owner" className="p-3 text-xs">
                          <div className="flex items-center gap-1.5 text-foreground">
                            <User className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                            <span>{line.ownerName || 'No owner assigned'}</span>
                          </div>
                        </td>
                        <td data-column="Available" className="p-3 text-right font-mono text-xs font-semibold text-foreground">
                          {formatFilsToAed(line.availableMinor)}
                        </td>
                        <td data-column="Allocated (AED)" className="p-3 text-right">
                          {isSelected ? (
                            <Input
                              type="number"
                              step="0.01"
                              min={0.01}
                              data-testid={`line-allocation-input-${line.code}`}
                              aria-label={`Allocation amount for line ${line.code}`}
                              value={allocatedAed}
                              onChange={(e) => handleLineAmountChange(line.budgetLineId, e.target.value)}
                              className="w-32 h-9 min-h-[36px] ml-auto text-right font-mono text-sm"
                            />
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

            {/* Total allocated balance verification */}
            {(() => {
              const totalAllocatedFils = Object.values(lineAllocations).reduce((a, b) => a + b, 0);
              const isMatch = totalAllocatedFils === requestedAmountMinor;
              return (
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-muted/40 border border-border text-xs">
                  <span className="font-semibold">
                    Allocated: <span className="font-mono">{formatFilsToAed(totalAllocatedFils)}</span> /{' '}
                    <span className="font-mono">{formatFilsToAed(requestedAmountMinor)}</span>
                  </span>
                  {isMatch ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <Check className="w-4 h-4" aria-hidden="true" /> Line amounts match requested amount
                    </span>
                  ) : (
                    <span className="text-amber-600 font-semibold">
                      Difference: {formatFilsToAed(requestedAmountMinor - totalAllocatedFils)}
                    </span>
                  )}
                </div>
              );
            })()}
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
      <Card data-worksheet-section={presentation} className="p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-foreground">C. Cost Basis *</h2>
          <p className="text-sm text-muted-foreground mt-1">Select the cost basis model for this requisition.</p>
        </div>

        <CardRadioGroup
          layout={presentation === 'worksheet' ? 'list' : undefined}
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
  );
}
