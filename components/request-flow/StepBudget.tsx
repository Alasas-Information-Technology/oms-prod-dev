"use client";

import { useMemo, useState } from 'react';
import { AlertTriangle, Sparkles } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { budgetCost, type BudgetCostResult } from '@/lib/request-flow/budget-cost';
import type {
  BudgetAutosaveInput,
  BudgetOptionsResult,
  FundingType,
  JobProfileSummary,
  PresetField,
  SavedBudgetDetail,
} from '@/lib/request-flow/types';
import { validateWizardBudget } from '@/lib/request-flow/wizard-budget-validation';
import styles from './BudgetStep.module.css';
import { BudgetAnalysisCard } from './steps/BudgetAnalysisCard';
import { BudgetHeader } from './steps/BudgetHeader';
import { BudgetQuestions } from './steps/BudgetQuestion';
import StepCard from './steps/Card';

export interface StepBudgetData {
  resources: number;
  roleName?: string;
  levelName?: string;
  locationName?: string;
  options: BudgetOptionsResult | null;
  optionsLoading?: boolean;
  optionsError?: string | null;
  savedBudget: SavedBudgetDetail | null;
  draftBudget: BudgetAutosaveInput | null;
  autoRunning?: boolean;
  profile?: JobProfileSummary | null;
  resetting?: boolean;
  routeName?: string | null;
}

export interface StepBudgetActions {
  onBudgetChange: (budget: BudgetAutosaveInput) => void;
  onRetryOptions?: () => void;
  onSelectAutomaticallyAgain?: () => Promise<void>;
  onReset?: (field: PresetField) => void;
}

export interface StepBudgetProps {
  data: StepBudgetData;
  actions: StepBudgetActions;
}

/** Step 3 ("Budget"): derives grade/funding state and composes BudgetHeader, BudgetQuestions, and BudgetAnalysisCard. */
export function StepBudget({ data, actions }: StepBudgetProps) {
  const {
    resources,
    roleName = 'Role',
    profile,
    routeName,
    resetting,
    levelName = 'Level',
    locationName = 'Location',
    options,
    optionsLoading = false,
    optionsError = null,
    savedBudget,
    draftBudget,
    autoRunning = false,
  } = data;
  const { onReset, onRetryOptions, onBudgetChange, onSelectAutomaticallyAgain } = actions;
  const [confirmAutoOpen, setConfirmAutoOpen] = useState(false);

  const autoMeta = savedBudget?.auto ?? options?.auto ?? null;
  const gradesTouched = Boolean(draftBudget && draftBudget.grades !== undefined);
  const fundingTouched = Boolean(draftBudget && draftBudget.fundingType !== undefined);
  const linesTouched = Boolean(
    draftBudget && (draftBudget.selectedBudgetLineId !== undefined || draftBudget.lines !== undefined),
  );

  const profileGradeId = options?.grades.find((grade) => grade.isProfileGrade)?.gradeId;
  const presetGrades = useMemo(
    () =>
      profileGradeId && !profile?.changed?.includes('GRADE')
        ? [{ gradeId: profileGradeId, resources }]
        : undefined,
    [profileGradeId, profile, resources],
  );
  const grades =
    draftBudget?.grades ??
    savedBudget?.grades ??
    (savedBudget?.cost?.grades?.length
      ? savedBudget.cost.grades
          .filter((g) => Boolean(g.gradeId))
          .map((g) => ({ gradeId: g.gradeId!, resources: g.resources }))
      : presetGrades);
  const selectedGrades = useMemo(
    () => Object.fromEntries((grades ?? []).map(({ gradeId, resources: count }) => [gradeId, count])),
    [grades],
  );

  const fundingType = draftBudget ? draftBudget.fundingType ?? null : savedBudget?.fundingType ?? null;
  const reason = draftBudget ? draftBudget.additionalBudgetReason ?? '' : savedBudget?.additionalBudgetReason ?? '';
  const selectedLineId =
    draftBudget?.selectedBudgetLineId !== undefined
      ? draftBudget.selectedBudgetLineId ?? ''
      : savedBudget?.lines.length === 1
        ? savedBudget.lines[0].budgetLineId
        : '';

  const planningMonths = options?.months ?? 3;

  const costCalculation: BudgetCostResult = useMemo(() => {
    const gradesInput = Object.entries(selectedGrades).map(([gradeId, resCount]) => {
      const optGrade = options?.grades?.find((g) => g.gradeId === gradeId);
      const savedGrade = savedBudget?.grades?.find((sg) => sg.gradeId === gradeId);
      return {
        gradeId,
        resources: resCount,
        minSalaryMinor: optGrade?.minSalaryMinor ?? savedGrade?.salaryMinMinor ?? 0,
        maxSalaryMinor: optGrade?.maxSalaryMinor ?? savedGrade?.salaryMaxMinor ?? 0,
      };
    });
    return budgetCost(gradesInput, planningMonths, options?.reserveMonths ?? 0);
  }, [selectedGrades, options, savedBudget, planningMonths]);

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
  const coveredMinor = (() => {
    if (fundingType === 'UNBUDGETED') return 0;
    if (savedBudget?.lines && savedBudget.lines.length > 0) {
      return savedBudget.lines.reduce((sum, line) => sum + (line.allocatedMinor || 0), 0);
    }
    if (selectedLineId && options?.lines) {
      const line = options.lines.find((item) => item.budgetLineId === selectedLineId);
      if (line) return Math.min(requestedAmountMinor, line.availableMinor);
    }
    return 0;
  })();

  const shortfallMinor = Math.max(0, requestedAmountMinor - coveredMinor);
  const hasLineSelected = Boolean(selectedLineId) || Boolean(savedBudget?.lines?.length);
  const showShortfallReason = showFundingCoverage && hasLineSelected && shortfallMinor > 0;

  const gradeChartData = useMemo(
    () =>
      costCalculation.grades.map((grade) => ({
        name: options?.grades.find((item) => item.gradeId === grade.gradeId)?.code ?? 'Saved grade',
        minimum: grade.minCostMinor / 100,
        maximum: grade.maxCostMinor / 100,
      })),
    [costCalculation.grades, options?.grades],
  );

  const emitChange = (
    nextGrades: Record<string, number>,
    nextFunding: FundingType | null,
    nextReason: string,
    nextLineId: string,
    editGrades = false,
  ) => {
    const gradesPayload = Object.entries(nextGrades)
      .filter(([, count]) => count > 0)
      .map(([gradeId, count]) => ({ gradeId, resources: count }));
    const isShort = shortfallMinor > 0 || nextFunding === 'UNBUDGETED';

    onBudgetChange({
      fundingType: nextFunding,
      additionalBudgetReason: isShort ? nextReason : null,
      ...(editGrades || gradesTouched ? { grades: gradesPayload } : {}),
      selectedBudgetLineId: nextFunding === 'UNBUDGETED' ? null : nextLineId || null,
    });
  };

  const handleGradeToggle = (gradeId: string) => {
    const next = { ...selectedGrades };
    if (next[gradeId] !== undefined) {
      delete next[gradeId];
    } else {
      next[gradeId] = Math.max(1, resources - totalTickedResources);
    }
    emitChange(next, fundingType, reason, selectedLineId, true);
  };

  const handleGradeCountChange = (gradeId: string, countStr: string) => {
    const count = parseInt(countStr, 10);
    const validCount = isNaN(count) || count < 1 ? 1 : count;
    emitChange({ ...selectedGrades, [gradeId]: validCount }, fundingType, reason, selectedLineId, true);
  };

  const handleFundingTypeChange = (ft: FundingType) => {
    const nextLineId = ft === 'UNBUDGETED' ? '' : selectedLineId;
    emitChange(selectedGrades, ft, reason, nextLineId);
  };

  const dataReady = !optionsLoading && !optionsError;
  const noGradesAvailable = !options?.grades || options.grades.length === 0;

  const validGradesForCheck = useMemo(() => {
    if (!dataReady || noGradesAvailable) return [];
    const availableIds = new Set(options?.grades.map((grade) => grade.gradeId) ?? []);
    return (grades ?? []).filter((grade) => availableIds.has(grade.gradeId) && grade.resources > 0);
  }, [dataReady, noGradesAvailable, options?.grades, grades]);

  const budgetCheck = useMemo(
    () =>
      validateWizardBudget({
        options,
        grades: validGradesForCheck,
        resources,
        fundingType,
        selectedLineId: selectedLineId || null,
        savedLines: savedBudget?.lines,
        reason,
      }),
    [options, validGradesForCheck, resources, fundingType, selectedLineId, savedBudget?.lines, reason],
  );

  const hasValidGrades =
    dataReady &&
    !noGradesAvailable &&
    validGradesForCheck.length > 0 &&
    !budgetCheck.problems.some((problem) => problem.key === 'grades');

  const hasValidFunding =
    Boolean(fundingType) &&
    !budgetCheck.problems.some(
      (problem) => problem.key === 'fundingType' || problem.key === 'lines' || problem.key === 'reason',
    );

  return (
    <StepCard
      header={
        <BudgetHeader
          checks={[hasValidGrades, hasValidFunding]}
          summary={{
            roleName: roleName === 'Role' ? undefined : roleName,
            resources,
            routeName,
          }}
        />
      }
      content={
        <div className={styles.budget} data-testid="step-budget-container">
          <h1 data-wizard-step-heading tabIndex={-1} className="sr-only">
            Budget
          </h1>

          {(autoMeta?.active || onSelectAutomaticallyAgain) && (
            <div
              role={autoMeta?.active ? 'status' : undefined}
              data-testid={autoMeta?.active ? 'budget-auto-banner' : undefined}
              className={
                autoMeta?.active
                  ? 'flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm text-foreground'
                  : 'flex justify-end'
              }
            >
              {autoMeta?.active && (
                <span className="flex items-center gap-2">
                  <Sparkles className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>We filled this in from your available budget. Check it and change anything.</span>
                </span>
              )}
              {onSelectAutomaticallyAgain && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-9"
                  disabled={autoRunning}
                  data-testid="select-auto-again-button"
                  onClick={() => setConfirmAutoOpen(true)}
                >
                  Select automatically again
                </Button>
              )}
            </div>
          )}

          {optionsError && (
            <Alert variant="destructive">
              <AlertTriangle aria-hidden="true" />
              <AlertTitle>Budget data unavailable</AlertTitle>
              <AlertDescription>
                <p>{optionsError}</p>
                <Button type="button" variant="outline" onClick={onRetryOptions}>
                  Retry loading
                </Button>
              </AlertDescription>
            </Alert>
          )}

          <div className={styles.workspace}>
            <div className={styles.controls}>
              <BudgetQuestions
                data={{
                  resources,
                  roleName,
                  levelName,
                  locationName,
                  options,
                  optionsLoading,
                  optionsError,
                  dataReady,
                  noGradesAvailable,
                  selectedGrades,
                  savedBudget,
                  gradesTouched,
                  fundingType,
                  fundingTouched,
                  linesTouched,
                  selectedLineId,
                  planningMonths,
                  costCalculation,
                  requestedAmountMinor,
                  coveredMinor,
                  shortfallMinor,
                  hasLineSelected,
                  showFundingCoverage,
                  showShortfallReason,
                  reason,
                  totalTickedResources,
                  hasValidGrades,
                  hasValidFunding,
                  profile,
                  resetting,
                  autoLines: autoMeta?.linesAuto,
                  autoMessageText: autoMeta?.messageText,
                }}
                actions={{
                  onReset,
                  onGradeToggle: handleGradeToggle,
                  onGradeCountChange: handleGradeCountChange,
                  onFundingTypeChange: handleFundingTypeChange,
                  onLineChange: (id) => emitChange(selectedGrades, fundingType, reason, id),
                  onReasonChange: (nextVal) => emitChange(selectedGrades, fundingType, nextVal, selectedLineId),
                }}
              />
            </div>

            {/* <BudgetAnalysisCard
              visible={dataReady && !noGradesAvailable}
              planningMonths={planningMonths}
              reserveMonths={options?.reserveMonths}
              gradeChartData={gradeChartData}
              fullCostMin={fullCostMin}
              fullCostMax={fullCostMax}
            /> */}
          </div>

          <Dialog open={confirmAutoOpen} onOpenChange={setConfirmAutoOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Select automatically again</DialogTitle>
                <DialogDescription>This replaces your grades and budget lines.</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button type="button" variant="outline" className="min-h-11" onClick={() => setConfirmAutoOpen(false)}>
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
      }
    />
  );
}
