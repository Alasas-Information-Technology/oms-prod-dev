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
  const availableGradeIds = options ? new Set(options.grades.map((grade) => grade.gradeId)) : null;
  const validGrades = availableGradeIds
    ? grades.filter((grade) => availableGradeIds.has(grade.gradeId) && grade.resources > 0)
    : grades.filter((grade) => grade.resources > 0);
  const hasGradeOptions = Boolean(options?.grades?.length);
  const gradeTotal = validGrades.reduce((total, grade) => total + grade.resources, 0);
  let complete = false;

  if (options && !hasGradeOptions) {
    problems.push({ key: 'grades', message: 'No grades are available for this selection.' });
  } else if (options && !validGrades.length) {
    problems.push({ key: 'grades', message: 'Select at least one grade.' });
  } else if (!options && !validGrades.length) {
    problems.push({ key: 'grades', message: 'Select at least one grade.' });
  } else if (gradeTotal !== resources) {
    problems.push({ key: 'grades', message: `Positions across grades must add up to exactly ${resources}.` });
  } else {
    complete = true;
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

    const costGrades = validGrades.map(({ gradeId, resources }) => {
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
