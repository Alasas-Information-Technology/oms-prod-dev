/** @vitest-environment jsdom */
import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyAnswers } from '@/lib/request-flow/answers';
import { StepBudget } from './StepBudget';
import { StepNeed } from './StepNeed';
import { WizardRail } from './WizardRail';
import { BrainHeader } from './steps/BrainHeader';

afterEach(cleanup);

describe('Wizard step completion indicators', () => {
  it('highlights StepNeed progress segments in exact field order when later fields are preselected', () => {
    render(
      <StepNeed checks={[false, false, true, true]}>
        <div>Fields</div>
      </StepNeed>,
    );

    expect(screen.getByText('2 of 4 Required Answered')).toBeInTheDocument();
    const bars = Array.from(screen.getByTestId('step-need-progress-bars').children);
    expect(bars.map((el) => el.getAttribute('data-complete'))).toEqual([
      'false',
      'false',
      'true',
      'true',
    ]);
  });

  it('highlights BrainHeader progress segments in exact question order when profile defaults prefill 2 & 3', () => {
    render(
      <BrainHeader
        checks={[false, true, true, false, false, false, false]}
        answeredCount={2}
        totalQuestions={7}
      />,
    );

    expect(screen.getByText('2 of 7 Required Answered')).toBeInTheDocument();
    const bars = Array.from(screen.getByTestId('brain-progress-bars').children);
    expect(bars.map((el) => el.getAttribute('data-complete'))).toEqual([
      'false',
      'true',
      'true',
      'false',
      'false',
      'false',
      'false',
    ]);
  });

  it('highlights only the 2nd StepBudget bar when funding is valid but no grades are available', () => {
    render(
      <StepBudget
        data={{
          resources: 1,
          options: {
            months: 3,
            fullCostMonths: 3,
            reserveMonths: 3,
            resources: 1,
            grades: [],
            fiscalYear: 'FY2026',
            lines: [],
          },
          optionsLoading: false,
          optionsError: null,
          savedBudget: null,
          draftBudget: {
            fundingType: 'UNBUDGETED',
            grades: [],
            selectedBudgetLineId: null,
            additionalBudgetReason: 'Project requires immediate critical backfill support.',
          },
        }}
        actions={{
          onBudgetChange: vi.fn(),
        }}
      />,
    );

    expect(screen.getByText('1 of 2 Required Answered')).toBeInTheDocument();
    expect(screen.getByTestId('no-grades-warning')).toBeInTheDocument();
    const bars = Array.from(screen.getByTestId('step-budget-progress-bars').children);
    expect(bars.map((el) => el.getAttribute('data-complete'))).toEqual(['false', 'true']);
  });

  it('marks Brain Engagement period in WizardRail when durationValue and durationUnit are set', () => {
    render(
      <WizardRail
        currentStep={2}
        completedSteps={new Set([1])}
        answers={emptyAnswers()}
        durationValue={6}
        durationUnit="MONTH"
        onStepClick={vi.fn()}
      />,
    );

    expect(screen.getByTestId('brain-index-item-duration')).toHaveAttribute('data-answered', 'true');
  });

  it('renders StepBudget as 2 structured sections with card-based grade tiles instead of a table', () => {
    render(
      <StepBudget
        data={{
          resources: 2,
          options: {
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
          },
          optionsLoading: false,
          optionsError: null,
          savedBudget: null,
          draftBudget: null,
        }}
        actions={{
          onBudgetChange: vi.fn(),
        }}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Grades & Cost Range' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Funding & Budget Allocation' })).toBeInTheDocument();
    expect(screen.getByTestId('grades-table').tagName).toBe('DIV');
    expect(screen.getByTestId('grade-row-OS&R5')).toBeInTheDocument();
    expect(screen.getByTestId('grade-checkbox-OS&R5')).toBeChecked();
    const gradeCard = screen.getByTestId('grade-row-OS&R5');
    expect(within(gradeCard).getByText('Positions:')).toBeInTheDocument();
    expect(within(gradeCard).getByText('2')).toBeInTheDocument();
    expect(within(gradeCard).getByText('Job profile grade')).toBeInTheDocument();
    expect(within(gradeCard).getByText('Monthly Salary Range')).toBeInTheDocument();
    expect(within(gradeCard).getByText('Min Budget (6 mos)')).toBeInTheDocument();
    expect(within(gradeCard).getByText('Max Budget (6 mos)')).toBeInTheDocument();
    expect(within(gradeCard).getByText('AED 180,012.00')).toBeInTheDocument();
    expect(within(gradeCard).getByText('AED 240,000.00')).toBeInTheDocument();
    expect(screen.getByText('1 of 2 Required Answered')).toBeInTheDocument();
    const bars = Array.from(screen.getByTestId('step-budget-progress-bars').children);
    expect(bars.map((el) => el.getAttribute('data-complete'))).toEqual(['true', 'false']);
  });

  it('tracks all 6 grade + funding combinations for StepBudget progress indicators', () => {
    const grade1 = {
      gradeId: 'grade-osr5',
      salaryGradeId: 'salary-grade-osr5',
      code: 'OS&R5',
      name: 'Executive / Accountant / Equivalent',
      minSalaryMinor: 1500100,
      maxSalaryMinor: 2000000,
      isProfileGrade: true,
    };
    const grade2 = {
      gradeId: 'grade-osr6',
      salaryGradeId: 'salary-grade-osr6',
      code: 'OS&R6',
      name: 'Manager / Equivalent',
      minSalaryMinor: 2000100,
      maxSalaryMinor: 2500000,
    };
    const baseOptions = {
      months: 6,
      fullCostMonths: 6,
      reserveMonths: 6,
      resources: 2,
      grades: [grade1, grade2],
      fiscalYear: 'FY2026',
      lines: [],
    };
    const emptySavedBudget = {
      fundingType: null,
      additionalBudgetReason: null,
      covered: false,
      shortfallMinor: 0,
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

    const combinations = [
      {
        name: 'None + Not selected',
        draftBudget: { grades: [], fundingType: null },
        expectedText: '0 of 2 Required Answered',
        expectedBars: ['false', 'false'],
      },
      {
        name: '1 grade (default with empty savedBudget) + Not selected',
        draftBudget: null,
        expectedText: '1 of 2 Required Answered',
        expectedBars: ['true', 'false'],
      },
      {
        name: 'Multiple grades + Not selected',
        draftBudget: {
          grades: [
            { gradeId: 'grade-osr5', resources: 2 },
            { gradeId: 'grade-osr6', resources: 1 },
          ],
          fundingType: null,
        },
        expectedText: '1 of 2 Required Answered',
        expectedBars: ['true', 'false'],
      },
      {
        name: '1 grade + 1 option selected',
        draftBudget: {
          grades: [{ gradeId: 'grade-osr5', resources: 1 }],
          fundingType: 'BUDGETED' as const,
        },
        expectedText: '2 of 2 Completed',
        expectedBars: ['true', 'true'],
      },
      {
        name: 'Multiple grades + 1 option selected',
        draftBudget: {
          grades: [
            { gradeId: 'grade-osr5', resources: 1 },
            { gradeId: 'grade-osr6', resources: 1 },
          ],
          fundingType: 'UNBUDGETED' as const,
        },
        expectedText: '2 of 2 Completed',
        expectedBars: ['true', 'true'],
      },
      {
        name: 'None + 1 option selected',
        draftBudget: {
          grades: [],
          fundingType: 'BUDGETED' as const,
        },
        expectedText: '1 of 2 Required Answered',
        expectedBars: ['false', 'true'],
      },
    ];

    for (const row of combinations) {
      cleanup();
      render(
        <StepBudget
          data={{
            resources: 2,
            options: baseOptions,
            optionsLoading: false,
            optionsError: null,
            savedBudget: emptySavedBudget,
            draftBudget: row.draftBudget,
          }}
          actions={{ onBudgetChange: vi.fn() }}
        />,
      );

      expect(screen.getByText(row.expectedText), row.name).toBeInTheDocument();
      const bars = Array.from(screen.getByTestId('step-budget-progress-bars').children);
      expect(
        bars.map((el) => el.getAttribute('data-complete')),
        row.name,
      ).toEqual(row.expectedBars);
    }
  });
});
