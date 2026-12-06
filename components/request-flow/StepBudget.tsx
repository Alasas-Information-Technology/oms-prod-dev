"use client";

import { useReducedMotion } from 'motion/react';
import { useMemo, useId, useState } from 'react';
import { AlertTriangle, Banknote, Building2, Check, CircleAlert, Sparkles } from 'lucide-react';
import styles from './BudgetStep.module.css';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { ChoiceCard } from '@/components/oms/requests/ui/ChoiceCard';
import { Amount } from '@/components/oms/budget/Amount';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { budgetCost, formatFilsToAed, type BudgetCostResult } from '@/lib/request-flow/budget-cost';
import type {
  BudgetAutosaveInput,
  BudgetOptionsResult,
  FundingType,
  SavedBudgetDetail,
} from '@/lib/request-flow/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface StepBudgetProps {
  editDesign?: boolean;
  resources: number;
  roleName?: string;
  levelName?: string;
  locationName?: string;
  options: BudgetOptionsResult | null;
  optionsLoading?: boolean;
  optionsError?: string | null;
  onRetryOptions?: () => void;
  savedBudget: SavedBudgetDetail | null;
  draftBudget: BudgetAutosaveInput | null;
  onBudgetChange: (budget: BudgetAutosaveInput) => void;
  onSelectAutomaticallyAgain?: () => Promise<void>;
  autoRunning?: boolean;
}

export { formatFilsToAed, parseAedToFils } from '@/lib/request-flow/budget-cost';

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
  editDesign,
  resources,
  roleName = 'Role',
  levelName = 'Level',
  locationName = 'Location',
  options,
  optionsLoading = false,
  optionsError = null,
  onRetryOptions,
  savedBudget,
  draftBudget,
  onBudgetChange,
  onSelectAutomaticallyAgain,
  autoRunning = false,
}: StepBudgetProps) {
  const reasonHelpId = useId();
  const reducedMotion = useReducedMotion();
  const [confirmAutoOpen, setConfirmAutoOpen] = useState(false);

  const autoMeta = savedBudget?.auto ?? options?.auto ?? null;
  const gradesTouched = Boolean(draftBudget && draftBudget.grades !== undefined);
  const fundingTouched = Boolean(draftBudget && draftBudget.fundingType !== undefined);
  const linesTouched = Boolean(draftBudget && (draftBudget.selectedBudgetLineId !== undefined || draftBudget.lines !== undefined));

  const isGradeFromProfile = Boolean(options?.gradeFromProfile || savedBudget?.gradeFromProfile);
  const grades =
    draftBudget?.grades ??
    savedBudget?.grades ??
    (savedBudget?.cost?.grades?.length
      ? savedBudget.cost.grades
          .filter((g) => Boolean(g.gradeId))
          .map((g) => ({ gradeId: g.gradeId!, resources: g.resources }))
      : undefined);
  const selectedGrades = useMemo(
    () => Object.fromEntries((grades ?? []).map(({ gradeId, resources }) => [gradeId, resources])),
    [grades],
  );
  const fundingType = draftBudget ? draftBudget.fundingType ?? null : savedBudget?.fundingType ?? null;
  const reason = draftBudget ? draftBudget.additionalBudgetReason ?? '' : savedBudget?.additionalBudgetReason ?? '';
  const selectedLineId = draftBudget?.selectedBudgetLineId !== undefined
    ? draftBudget.selectedBudgetLineId ?? ''
    : savedBudget?.lines.length === 1 ? savedBudget.lines[0].budgetLineId : '';

  const planningMonths = options?.months ?? 3;

  // Calculate live cost
  const costCalculation: BudgetCostResult = useMemo(() => {
    const gradesInput = Object.entries(selectedGrades).map(([gradeId, resCount]) => {
      const optGrade = options?.grades?.find((g) => g.gradeId === gradeId);
      const savedGrade = savedBudget?.grades?.find((g) => g.gradeId === gradeId);
      return {
        gradeId,
        resources: resCount,
        minSalaryMinor: optGrade?.minSalaryMinor ?? savedGrade?.salaryMinMinor ?? 0,
        maxSalaryMinor: optGrade?.maxSalaryMinor ?? savedGrade?.salaryMaxMinor ?? 0,
      };
    });
    if (gradesInput.length === 0 && isGradeFromProfile) {
      if (savedBudget?.cost?.grades?.length) {
        return savedBudget.cost;
      }
      const optGrade = options?.grades?.[0];
      if (optGrade) {
        return budgetCost(
          [
            {
              gradeId: optGrade.gradeId,
              resources,
              minSalaryMinor: optGrade.minSalaryMinor,
              maxSalaryMinor: optGrade.maxSalaryMinor,
            },
          ],
          planningMonths,
          options?.reserveMonths ?? 0,
        );
      }
    }
    return budgetCost(gradesInput, planningMonths, options?.reserveMonths ?? 0);
  }, [selectedGrades, options, savedBudget, isGradeFromProfile, resources, planningMonths]);

  const requestedAmountMinor =
    !gradesTouched && savedBudget?.cost?.requestedAmountMinor != null
      ? savedBudget.cost.requestedAmountMinor
      : costCalculation.requestedAmountMinor;
  const totalTickedResources = Object.values(selectedGrades).reduce((a, b) => a + b, 0);

  const fullCostMax =
    !gradesTouched && savedBudget?.cost?.fullCostMaxMinor != null
      ? savedBudget.cost.fullCostMaxMinor
      : costCalculation.fullCostMaxMinor;
  const fullCostMin =
    !gradesTouched && savedBudget?.cost?.fullCostMinMinor != null
      ? savedBudget.cost.fullCostMinMinor
      : costCalculation.fullCostMinMinor;
  const showFundingCoverage = fundingType === 'BUDGETED' || fundingType === 'UNALLOCATED';

  // Calculate covered amount from allocated lines or selected line
  const coveredMinor = useMemo(() => {
    if (fundingType === 'UNBUDGETED') return 0;
    if (savedBudget?.lines && savedBudget.lines.length > 0) {
      return savedBudget.lines.reduce((sum, l) => sum + (l.allocatedMinor || 0), 0);
    }
    if (selectedLineId && options?.lines) {
      const line = options.lines.find((l) => l.budgetLineId === selectedLineId);
      if (line) {
        return Math.min(requestedAmountMinor, line.availableMinor);
      }
    }
    return 0;
  }, [fundingType, savedBudget?.lines, selectedLineId, options?.lines, requestedAmountMinor]);

  const shortfallMinor = Math.max(0, requestedAmountMinor - coveredMinor);
  const hasLineSelected = Boolean(selectedLineId) || Boolean(savedBudget?.lines?.length);
  const showShortfallReason = showFundingCoverage && hasLineSelected && shortfallMinor > 0;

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
    nextLineId: string,
  ) => {
    const gradesPayload = Object.entries(nextGrades)
      .filter(([, count]) => count > 0)
      .map(([gradeId, count]) => ({ gradeId, resources: count }));

    const isShort = shortfallMinor > 0 || nextFunding === 'UNBUDGETED';

    onBudgetChange({
      fundingType: nextFunding,
      additionalBudgetReason: isShort ? nextReason : null,
      ...(isGradeFromProfile ? {} : { grades: gradesPayload }),
      selectedBudgetLineId: nextFunding === 'UNBUDGETED' ? null : nextLineId || null,
    });
  };

  // Grade toggle / change handlers
  const handleGradeToggle = (gradeId: string) => {
    const current = selectedGrades[gradeId];
    const next = { ...selectedGrades };
    if (current !== undefined) {
      delete next[gradeId];
    } else {
      // Default to 1 resource or remaining resources needed
      const remaining = Math.max(1, resources - totalTickedResources);
      next[gradeId] = remaining;
    }

    emitChange(next, fundingType, reason, selectedLineId);
  };

  const handleGradeCountChange = (gradeId: string, countStr: string) => {
    const count = parseInt(countStr, 10);
    const validCount = isNaN(count) || count < 1 ? 1 : count;
    const next = { ...selectedGrades, [gradeId]: validCount };

    emitChange(next, fundingType, reason, selectedLineId);
  };

  // Funding type handler
  const handleFundingTypeChange = (ft: FundingType) => {

    const nextLineId = ft === 'UNBUDGETED' ? '' : selectedLineId;

    emitChange(selectedGrades, ft, reason, nextLineId);
  };

  const dataReady = !optionsLoading && !optionsError;
  const noGradesAvailable = !options?.grades || options.grades.length === 0;

  return (
    <div className={styles.budget} data-testid="step-budget-container">
      {autoMeta?.active && (
        <div
          role="status"
          data-testid="budget-auto-banner"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm text-foreground"
        >
          <span className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary shrink-0" aria-hidden="true" />
            <span>We filled this in from your available budget. Check it and change anything.</span>
          </span>
          {onSelectAutomaticallyAgain && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11"
              disabled={autoRunning}
              data-testid="select-auto-again-button"
              onClick={() => setConfirmAutoOpen(true)}
            >
              Select automatically again
            </Button>
          )}
        </div>
      )}
      {!autoMeta?.active && onSelectAutomaticallyAgain && (
        <div className="mb-4 flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11"
            disabled={autoRunning}
            data-testid="select-auto-again-button"
            onClick={() => setConfirmAutoOpen(true)}
          >
            Select automatically again
          </Button>
        </div>
      )}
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


      <div className={styles.workspace}>
        <div className={styles.controls}>
          {/* ============================================================ */}
          {/* PART A: GRADES (Spec 15.2 A) */}
          {/* ============================================================ */}
          <Card className="space-y-5 p-4 sm:p-6">
            <div>
              <h2 className="text-lg font-bold text-foreground">A. Grades & Cost Range</h2>
              {!(options?.gradeFromProfile || savedBudget?.gradeFromProfile) && (
                <p className="text-sm text-muted-foreground mt-1">
                  Pick one or more grades and enter the number of positions for each. Total positions must equal{' '}
                  <strong className="text-foreground">{resources}</strong>.
                </p>
              )}
            </div>

            {optionsLoading ? <BudgetDataLoading label="grades" /> : optionsError ? null : (options?.gradeFromProfile || savedBudget?.gradeFromProfile) && (options?.grades?.[0] || savedBudget?.grades?.[0]) ? (
              (() => {
                const profileGrade = options?.grades?.[0] ?? savedBudget?.grades?.[0]!;
                const gradeCost = costCalculation.grades.find((g) => g.gradeId === profileGrade.gradeId) ?? costCalculation.grades[0];
                const minSal = 'minSalaryMinor' in profileGrade ? profileGrade.minSalaryMinor : profileGrade.salaryMinMinor;
                const maxSal = 'maxSalaryMinor' in profileGrade ? profileGrade.maxSalaryMinor : profileGrade.salaryMaxMinor;
                return (
                  <div
                    data-testid="grade-from-profile-card"
                    className="rounded-xl border border-border bg-muted/30 p-4 space-y-2 text-sm"
                  >
                    <p className="font-semibold text-foreground">
                      Grade {profileGrade.code}, from the job profile
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <span className="text-muted-foreground block">Monthly salary range</span>
                        <span className="font-medium text-foreground">
                          {formatFilsToAed(minSal)} – {formatFilsToAed(maxSal)}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block">Positions</span>
                        <span className="font-medium text-foreground">{resources}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block">Line cost ({planningMonths} mo)</span>
                        <span className="font-semibold text-foreground">
                          {gradeCost
                            ? `${formatFilsToAed(gradeCost.minCostMinor)} – ${formatFilsToAed(gradeCost.maxCostMinor)}`
                            : formatFilsToAed(requestedAmountMinor)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : noGradesAvailable ? (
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
                        const savedGrade = savedBudget?.grades?.find((sg) => sg.gradeId === grade.gradeId);
                        const isGradeAuto = isSelected && !gradesTouched && savedGrade?.source === 'AUTO';

                        return (
                          <tr
                            key={grade.gradeId}
                            data-testid={`grade-row-${grade.code}`}
                            className={`transition-colors ${isSelected ? 'bg-primary/5 dark:bg-primary/10' : 'hover:bg-muted/30'
                              }`}
                          >
                            <td className="p-3 text-center">
                              <Checkbox
                                data-testid={`grade-checkbox-${grade.code}`}
                                aria-label={`Select grade ${grade.code}`}
                                checked={isSelected}
                                onCheckedChange={() =>
                                  handleGradeToggle(grade.gradeId)
                                }
                                className="w-4 h-4 rounded border-border text-primary focus:ring-primary min-h-[24px] min-w-[24px] cursor-pointer"
                              />
                            </td>
                            <td className="p-3">
                              <div className="flex flex-wrap items-center gap-2 font-semibold text-foreground">
                                <span>{grade.code}</span>
                                {isGradeAuto && (
                                  <Badge variant="secondary" data-testid={`auto-tag-grade-${grade.code}`}>
                                    Selected automatically
                                  </Badge>
                                )}
                              </div>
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
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-sm font-semibold text-foreground">Funding Type *</label>
                {autoMeta?.linesAuto && !fundingTouched && fundingType && (
                  <Badge variant="secondary" data-testid="auto-tag-funding">
                    Selected automatically
                  </Badge>
                )}
              </div>
              <div className={styles.fundingChoices} data-testid="funding-type-radiogroup">
                {(
                  [
                    { type: 'BUDGETED', icon: Banknote, title: 'Budgeted', desc: 'Planned requisition from available department line' },
                    { type: 'UNALLOCATED', icon: Building2, title: 'Unallocated', desc: 'Unplanned, but unit has available free budget' },
                    { type: 'UNBUDGETED', icon: CircleAlert, title: 'Unbudgeted', desc: 'No budget exists; requires Finance approval' },
                  ] as const
                ).map((ft) => {
                  const isSelected = fundingType === ft.type;
                  const testId = `funding-type-card-${ft.type}`;
                  if (editDesign) {
                    return (
                      <ChoiceCard
                        key={ft.type}
                        title={ft.title}
                        caption={ft.desc}
                        icon={<span className={styles.fundingIcon}><ft.icon size={19} aria-hidden="true" /></span>}
                        selected={isSelected}
                        layout="stacked"
                        onClick={() => handleFundingTypeChange(ft.type)}
                        buttonProps={{ 'data-testid': testId, 'aria-pressed': isSelected, className: 'min-w-0 p-3.5' }}
                      />
                    );
                  }
                  return (
                    <button
                      key={ft.type}
                      type="button"
                      data-testid={testId}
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
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor={reasonHelpId + '-line'} className="text-sm font-semibold">Selected budget line</label>
                  {!linesTouched && savedBudget?.lines?.length === 1 && (savedBudget.lines[0].selectionSource === 'AUTO' || savedBudget.lines[0].source === 'AUTO') && (
                    <Badge variant="secondary" data-testid={`auto-tag-line-${savedBudget.lines[0].code}`}>
                      Selected automatically
                    </Badge>
                  )}
                </div>
                {savedBudget && savedBudget.lines.length > 1 && (
                  <div className="overflow-x-auto rounded-xl border border-border bg-background">
                    <table className="w-full text-left text-xs" data-testid="budget-lines-table">
                      <thead className="bg-muted/50 border-b border-border text-[11px] font-semibold text-muted-foreground uppercase">
                        <tr>
                          <th className="p-2.5">Line Code</th>
                          <th className="p-2.5">Line Name</th>
                          <th className="p-2.5 text-right">Available</th>
                          <th className="p-2.5 text-right">Allocated</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {savedBudget.lines.map((l) => (
                          <tr key={l.budgetLineId} data-testid={`budget-line-row-${l.code}`}>
                            <td className="p-2.5 font-mono font-medium">
                              <span className="inline-flex flex-wrap items-center gap-1.5">
                                <span>{l.code}</span>
                                {!linesTouched && (l.selectionSource === 'AUTO' || l.source === 'AUTO') && (
                                  <Badge variant="secondary" data-testid={`auto-tag-line-${l.code}`}>
                                    Selected automatically
                                  </Badge>
                                )}
                              </span>
                            </td>
                            <td className="p-2.5 text-muted-foreground">{l.name}</td>
                            <td className="p-2.5 text-right tabular-nums">{formatFilsToAed(l.availableMinor)}</td>
                            <td className="p-2.5 text-right tabular-nums font-semibold">{formatFilsToAed(l.allocatedMinor)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {(!savedBudget || savedBudget.lines.length <= 1) && (
                  <>
                    <Select value={selectedLineId} onValueChange={(id) => {
                      emitChange(selectedGrades, fundingType, reason, id);
                    }}>
                      <SelectTrigger id={reasonHelpId + '-line'} size="lg" disabled={requestedAmountMinor <= 0} className="min-w-0 text-sm">
                        <SelectValue placeholder="Choose a budget line" />
                      </SelectTrigger>
                      <SelectContent className="max-w-[calc(100vw-2rem)]">
                        {options?.lines.map((line) => (
                          <SelectItem key={line.budgetLineId} value={line.budgetLineId}>
                            {line.code} · {line.name} · {formatFilsToAed(line.availableMinor)} available
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {!options?.lines.length && <p className="text-sm text-muted-foreground">No eligible budget lines are available.</p>}
                  </>
                )}

                {/* Lines Footer (Spec 16.4: Covered AED x and, when short, Not covered AED y) */}
                {hasLineSelected && (
                  <div
                    data-testid="budget-lines-footer"
                    className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-muted/30 text-xs font-semibold mt-3"
                  >
                    <span data-testid="covered-amount" className="text-foreground">
                      Covered {formatFilsToAed(coveredMinor)}
                    </span>
                    {shortfallMinor > 0 && (
                      <span data-testid="not-covered-amount" className="text-amber-600 dark:text-amber-400 font-bold">
                        Not covered {formatFilsToAed(shortfallMinor)}
                      </span>
                    )}
                  </div>
                )}

                {/* Shortfall reason box & notice (Spec 16.4) */}
                {showShortfallReason && (
                  <div className="space-y-3 pt-2" data-testid="shortfall-reason-container">
                    <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200 text-xs">
                      <p data-testid="shortfall-notice" className="font-semibold">
                        {formatFilsToAed(shortfallMinor)} is not covered by your budget lines. Finance will be asked to allocate it.
                      </p>
                    </div>
                    <div className="flex items-center justify-between">
                      <label htmlFor="additional-budget-reason" className="text-sm font-semibold text-foreground">
                        Reason for Additional Budget Request *
                      </label>
                      <span className="text-xs text-muted-foreground">20 to 1,000 characters</span>
                    </div>
                    <Textarea
                      id="additional-budget-reason"
                      data-testid="additional-budget-reason"
                      aria-describedby={reasonHelpId}
                      placeholder="Explain why additional budget is needed and how it will be funded..."
                      value={reason}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        emitChange(selectedGrades, fundingType, nextVal, selectedLineId);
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
              </div>
            )}

            {/* Case 2: UNBUDGETED -> Reason textarea */}
            {fundingType === 'UNBUDGETED' && (
              <div className="space-y-3 pt-2" data-testid="unbudgeted-reason-container">
                {autoMeta?.messageText && (
                  <div
                    role="status"
                    data-testid="auto-unbudgeted-message"
                    className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs font-medium text-amber-900 dark:text-amber-200"
                  >
                    {autoMeta.messageText}
                  </div>
                )}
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

                    emitChange(selectedGrades, fundingType, nextVal, selectedLineId);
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

        </div>
        <aside className={styles.analysis} aria-label="Budget analysis">
          {dataReady && !noGradesAvailable && (
            <section className={styles.chart} aria-label="Full cost by grade">
              <div className={styles.chartHeader}><h3>Full cost by grade</h3><span>{planningMonths === 1 ? '1 month' : `${planningMonths} months`} · AED</span></div>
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
                    <div><dt>Total minimum</dt><dd>{editDesign ? <Amount value={fullCostMin} useCode /> : formatFilsToAed(fullCostMin)}</dd></div>
                    <div><dt>Total maximum</dt><dd>{editDesign ? <Amount value={fullCostMax} useCode /> : formatFilsToAed(fullCostMax)}</dd></div>
                  </dl>
                </>
              ) : <p className={styles.caption}>Select grades to compare estimated costs.</p>}
              {options?.reserveMonths && options.reserveMonths < planningMonths ? (
                <p className={styles.caption} data-testid="reserve-cost-notice">Allocation reserves {options.reserveMonths === 1 ? '1 month' : `${options.reserveMonths} months`} of the full cost.</p>
              ) : null}
            </section>
          )}
        </aside>
      </div>
      <Dialog open={confirmAutoOpen} onOpenChange={setConfirmAutoOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Select automatically again</DialogTitle>
            <DialogDescription>
              This replaces your grades and budget lines.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => setConfirmAutoOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="min-h-11"
              disabled={autoRunning}
              data-testid="confirm-select-auto-again"
              onClick={() => {
                setConfirmAutoOpen(false);
                void onSelectAutomaticallyAgain?.();
              }}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
