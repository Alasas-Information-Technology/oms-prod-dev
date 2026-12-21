import { budgetCost } from './budget-cost';
import type {
  BudgetAutosaveGradeInput,
  BudgetOptionsResult,
  FundingType,
  SavedBudgetLineDetail,
} from './types';

interface WizardBudgetValidation {
  options: BudgetOptionsResult | null;
  grades: BudgetAutosaveGradeInput[];
  resources: number;
  fundingType?: FundingType | null;
  selectedLineId: string | null;
  savedLines?: SavedBudgetLineDetail[];
  reason: string;
}

export function validateWizardBudget({
  options,
  grades,
  resources,
  fundingType,
  selectedLineId,
  savedLines,
  reason,
}: WizardBudgetValidation) {
  const problems: { key: string; message: string }[] = [];
  const hasGradeOptions = Boolean(options?.grades?.length);
  const gradeTotal = grades.reduce((total, grade) => total + grade.resources, 0);
  let complete = !hasGradeOptions || gradeTotal === resources;

  if (hasGradeOptions && !grades.length) {
    problems.push({ key: 'grades', message: 'Select at least one grade.' });
  } else if (!complete) {
    problems.push({ key: 'grades', message: `Positions across grades must add up to exactly ${resources}.` });
  }

  if (!fundingType) {
    problems.push({ key: 'fundingType', message: 'Choose a funding type.' });
    return { problems, complete: false };
  }

  let reasonRequiredFor: string;
  if (fundingType === 'UNBUDGETED') {
    reasonRequiredFor = 'unbudgeted request';
  } else {
    if (!selectedLineId && !savedLines?.length) {
      problems.push({ key: 'lines', message: 'Select one budget line.' });
      return { problems, complete: false };
    }

    const costGrades = grades.map(({ gradeId, resources }) => {
      const option = options?.grades?.find((grade) => grade.gradeId === gradeId);
      return {
        gradeId,
        resources,
        minSalaryMinor: option?.minSalaryMinor ?? 0,
        maxSalaryMinor: option?.maxSalaryMinor ?? 0,
      };
    });
    const { requestedAmountMinor } = budgetCost(costGrades, options?.months ?? 3, options?.reserveMonths ?? 0);
    // Older drafts can have multiple saved allocations. Keep using their saved totals.
    const selectedLine = options?.lines?.find((line) => line.budgetLineId === selectedLineId);
    const coveredAmount = savedLines?.length
      ? savedLines.reduce((total, line) => total + (line.allocatedMinor || 0), 0)
      : selectedLine ? Math.min(requestedAmountMinor, selectedLine.availableMinor) : 0;

    if (coveredAmount > requestedAmountMinor) {
      problems.push({ key: 'lines', message: 'Total allocated across budget lines cannot exceed requested amount.' });
      return { problems, complete: false };
    }
    if (coveredAmount < requestedAmountMinor) reasonRequiredFor = 'additional budget';
    else return { problems, complete };
  }

  const reasonLength = reason.trim().length;
  if (reasonLength < 20) {
    problems.push({ key: 'reason', message: `Reason for ${reasonRequiredFor} must be at least 20 characters.` });
  } else if (reasonLength > 1000) {
    problems.push({ key: 'reason', message: `Reason for ${reasonRequiredFor} must be at most 1000 characters.` });
  }
  complete = complete && reasonLength >= 20 && reasonLength <= 1000;
  return { problems, complete };
}
