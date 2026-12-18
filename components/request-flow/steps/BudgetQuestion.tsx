'use client';

import type { BudgetCostResult } from '@/lib/request-flow/budget-cost';
import type {
  BudgetOptionsResult,
  FundingType,
  JobProfileSummary,
  PresetField,
  SavedBudgetDetail,
} from '@/lib/request-flow/types';
import { BrainSection } from './BrainSection';
import { BudgetFundingQuestion } from './BudgetFundingQuestion';
import { BudgetGradesQuestion } from './BudgetGradesQuestion';

const FUNDING_LABELS: Record<FundingType, string> = {
  BUDGETED: 'Budgeted',
  UNALLOCATED: 'Unallocated',
  UNBUDGETED: 'Unbudgeted',
};

export interface BudgetQuestionsData {
  resources: number;
  roleName: string;
  levelName: string;
  locationName: string;
  options: BudgetOptionsResult | null;
  optionsLoading: boolean;
  optionsError: string | null;
  dataReady: boolean;
  noGradesAvailable: boolean;
  selectedGrades: Record<string, number>;
  savedBudget: SavedBudgetDetail | null;
  gradesTouched: boolean;
  fundingType: FundingType | null;
  fundingTouched: boolean;
  linesTouched: boolean;
  selectedLineId: string;
  planningMonths: number;
  costCalculation: BudgetCostResult;
  requestedAmountMinor: number;
  coveredMinor: number;
  shortfallMinor: number;
  hasLineSelected: boolean;
  showFundingCoverage: boolean;
  showShortfallReason: boolean;
  reason: string;
  totalTickedResources: number;
  hasValidGrades: boolean;
  hasValidFunding: boolean;
  profile?: JobProfileSummary | null;
  resetting?: boolean;
  autoLines?: boolean;
  autoMessageText?: string | null;
}

export interface BudgetQuestionsActions {
  onReset?: (field: PresetField) => void;
  onGradeToggle: (gradeId: string) => void;
  onGradeCountChange: (gradeId: string, countStr: string) => void;
  onFundingTypeChange: (fundingType: FundingType) => void;
  onLineChange: (lineId: string) => void;
  onReasonChange: (reason: string) => void;
}

/** Step 3 ("Budget") structured question sections mirroring BrainQuestions (Grades & Cost, Funding & Allocation). */
export function BudgetQuestions({
  data,
  actions,
}: {
  data: BudgetQuestionsData;
  actions: BudgetQuestionsActions;
}) {
  const {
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
    autoLines,
    autoMessageText,
  } = data;

  const {
    onReset,
    onGradeToggle,
    onGradeCountChange,
    onFundingTypeChange,
    onLineChange,
    onReasonChange,
  } = actions;

  return (
    <div className="flex w-full min-w-0 flex-col gap-4 sm:gap-5">
      <BrainSection
        step={1}
        idPrefix="budget-section"
        title="Grades & Cost Range"
        bgHighliteClass="border-primary/75 bg-primary/10"
        borderHighliteClass="border-primary/75"
        completed={hasValidGrades}
        statusLabel={`${totalTickedResources} / ${resources} ${resources === 1 ? 'position' : 'positions'}`}
      >
        <BudgetGradesQuestion
          resources={resources}
          roleName={roleName}
          levelName={levelName}
          locationName={locationName}
          options={options}
          optionsLoading={optionsLoading}
          optionsError={optionsError}
          noGradesAvailable={noGradesAvailable}
          selectedGrades={selectedGrades}
          savedBudget={savedBudget}
          gradesTouched={gradesTouched}
          planningMonths={planningMonths}
          costCalculation={costCalculation}
          profile={profile}
          resetting={resetting}
          onReset={onReset}
          onGradeToggle={onGradeToggle}
          onGradeCountChange={onGradeCountChange}
        />
      </BrainSection>

      <BrainSection
        step={2}
        idPrefix="budget-section"
        title="Funding & Budget Allocation"
        bgHighliteClass="border-secondary bg-secondary"
        borderHighliteClass="border-secondary/30"
        headerVariant="dark"
        completed={hasValidFunding}
        statusLabel={hasValidFunding && fundingType ? FUNDING_LABELS[fundingType] : 'Required'}
      >
        <BudgetFundingQuestion
          options={options}
          optionsLoading={optionsLoading}
          dataReady={dataReady}
          savedBudget={savedBudget}
          fundingType={fundingType}
          fundingTouched={fundingTouched}
          linesTouched={linesTouched}
          selectedLineId={selectedLineId}
          requestedAmountMinor={requestedAmountMinor}
          coveredMinor={coveredMinor}
          shortfallMinor={shortfallMinor}
          hasLineSelected={hasLineSelected}
          showFundingCoverage={showFundingCoverage}
          showShortfallReason={showShortfallReason}
          reason={reason}
          autoLines={autoLines}
          autoMessageText={autoMessageText}
          onFundingTypeChange={onFundingTypeChange}
          onLineChange={onLineChange}
          onReasonChange={onReasonChange}
        />
      </BrainSection>
    </div>
  );
}

export default BudgetQuestions;
