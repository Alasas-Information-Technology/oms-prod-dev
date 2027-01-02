import { describe, expect, it } from 'vitest';
import { resolveSelectedBudgetGrades, validateWizardBudget } from './wizard-budget-validation';

describe('validateWizardBudget', () => {
  it('stays incomplete and reports missing grades when no grades are available', () => {
    const result = validateWizardBudget({
      options: {
        months: 3,
        fullCostMonths: 3,
        reserveMonths: 3,
        resources: 1,
        grades: [],
        fiscalYear: 'FY2026',
        lines: [],
      },
      grades: [],
      resources: 1,
      fundingType: 'UNBUDGETED',
      selectedLineId: null,
      savedLines: [],
      reason: 'Need immediate backfill for critical coverage.',
    });

    expect(result.complete).toBe(false);
    expect(result.problems).toContainEqual({
      key: 'grades',
      message: 'No grades are available for this selection.',
    });
  });

  it('ignores stale saved grades that are not in available grade options', () => {
    const result = validateWizardBudget({
      options: {
        months: 3,
        fullCostMonths: 3,
        reserveMonths: 3,
        resources: 1,
        grades: [],
        fiscalYear: 'FY2026',
        lines: [],
      },
      grades: [{ gradeId: 'OLD_GRADE', resources: 1 }],
      resources: 1,
      fundingType: 'UNBUDGETED',
      selectedLineId: null,
      savedLines: [],
      reason: 'Need immediate backfill for critical coverage.',
    });

    expect(result.complete).toBe(false);
    expect(result.problems.some((p) => p.key === 'grades')).toBe(true);
  });

  it('requires valid grades matching resources and complete funding details', () => {
    const result = validateWizardBudget({
      options: {
        months: 3,
        fullCostMonths: 3,
        reserveMonths: 3,
        resources: 2,
        grades: [
          {
            gradeId: 'G1',
            salaryGradeId: 'SG1',
            code: 'G6',
            name: 'Grade 6',
            minSalaryMinor: 100000,
            maxSalaryMinor: 200000,
          },
        ],
        fiscalYear: 'FY2026',
        lines: [
          {
            budgetLineId: 'L1',
            code: 'BL-1',
            name: 'Ops Line',
            expenseType: 'OPEX',
            unitName: 'Engineering',
            ownerName: 'Lead',
            availableMinor: 10000000,
          },
        ],
      },
      grades: [{ gradeId: 'G1', resources: 2 }],
      resources: 2,
      fundingType: 'BUDGETED',
      selectedLineId: 'L1',
      savedLines: [],
      reason: '',
    });

    expect(result.complete).toBe(true);
    expect(result.problems).toEqual([]);
  });

  it('resolves the profile grade when savedBudget has empty grade arrays unless draftGrades explicitly clears it', () => {
    const options = {
      months: 6,
      fullCostMonths: 6,
      reserveMonths: 6,
      resources: 2,
      grades: [
        {
          gradeId: 'grade-osr5',
          salaryGradeId: 'salary-grade-osr5',
          code: 'OS&R5',
          name: 'Executive / Accountant / Equivalent',
          minSalaryMinor: 1500100,
          maxSalaryMinor: 2000000,
          isProfileGrade: true,
        },
      ],
      fiscalYear: 'FY2026',
      lines: [],
    };
    const emptySaved = {
      fundingType: null,
      additionalBudgetReason: null,
      covered: false,
      grades: [],
      lines: [],
      cost: {
        fullCostMonths: 6,
        reserveMonths: 6,
        fullCostMinMinor: 0,
        fullCostMaxMinor: 0,
        requestedAmountMinor: 0,
        grades: [],
      },
    };

    expect(
      resolveSelectedBudgetGrades({
        savedBudget: emptySaved,
        options,
        resources: 2,
      }),
    ).toEqual([{ gradeId: 'grade-osr5', resources: 2 }]);

    expect(
      resolveSelectedBudgetGrades({
        draftGrades: [],
        savedBudget: emptySaved,
        options,
        resources: 2,
      }),
    ).toEqual([]);
  });
});
