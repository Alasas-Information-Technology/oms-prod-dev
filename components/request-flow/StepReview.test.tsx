/** @vitest-environment jsdom */
import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyAnswers } from '@/lib/request-flow/answers';
import type { RequestCatalog } from '@/lib/request-flow/types';
import { StepReview } from './StepReview';

afterEach(cleanup);

const mockCatalog: RequestCatalog = {
  routes: [
    {
      routeCode: 'LIMITED',
      routeName: 'Limited',
      tagline: null,
      description: null,
      fundingClass: 'OPEX',
      spendType: 'OPEX',
      costModel: 'Fixed',
      startText: '1 to 2 weeks',
      commitmentText: '6 months',
      ownerTeamName: 'Ops',
      displayOrder: 1,
    },
  ],
  levels: [{ id: 'lvl-1', code: 'L1', name: 'Executive / Accountant', hint: null }],
  locations: [{ id: 'loc-1', code: 'ONSITE', name: 'On-site — DIEZ HQ', hint: null }],
  workTypes: [{ code: 'HANDS_ON', name: 'Hands-on delivery', hint: null, displayOrder: 1 }],
  speeds: [{ code: '2_4W', name: '2 to 4 weeks', hint: null, displayOrder: 1 }],
  hours: [{ code: 'FULL_TIME', name: 'Full-time', hint: null, displayOrder: 1 }],
  situations: [{ code: 'ONGOING', name: 'Ongoing', hint: null, displayOrder: 1 }],
  durations: [],
  costBases: [],
  countBands: [],
  limits: { maxResources: 100, maxNeedLength: 4000 },
  advisorName: 'FLEXIS',
  adviceEnabled: true,
};

describe('StepReview summary cards', () => {
  it('renders Job role & description, Scoring weights, Budget details, and Brain parameters from wizard state', () => {
    const answers = emptyAnswers();
    answers.workType = { value: 'HANDS_ON', label: 'Hands-on delivery', source: 'USER' };
    answers.level = { value: 'lvl-1', label: 'Executive / Accountant', source: 'SAVED' };
    answers.location = { value: 'loc-1', label: 'On-site — DIEZ HQ', source: 'SAVED' };
    answers.speed = { value: '2_4W', label: '2 to 4 weeks', source: 'USER' };
    answers.hours = { value: 'FULL_TIME', label: 'Full-time', source: 'USER' };
    answers.situation = { value: 'ONGOING', label: 'Ongoing', source: 'USER' };

    render(
      <StepReview
        catalog={mockCatalog}
        data={{
          requisitionNo: 'REQ-2026-0001',
          roleName: 'Senior Financial Accountant',
          roleBadgeLabel: 'Core Role',
          jobFamilyId: 'fam-1',
          jobFamilyName: 'Executive / Accountant / Equivalent',
          profile: {
            salaryGradeId: 'sg-1',
            profileCode: 'PROF-1',
            profileName: 'Senior Accountant',
          },
          jd: {
            standard: {
              jdId: 'jd-1',
              versionNo: 1,
              summary: 'Handles quarterly statutory financial closings and IFRS compliance reporting.',
            },
            missingText: null,
            additionalMinChars: 0,
          },
          jdAdditionalText: 'Additional 6-month support for peak audit cycle deliverables.',
          answers,
          durationValue: 6,
          durationUnit: 'MONTH',
          resources: 2,
          preferredRouteCode: 'LIMITED',
          scoringLines: [
            {
              lineId: 'line-1',
              roleName: 'Senior Financial Accountant',
              scoring: {
                jobFamilyId: 'fam-1',
                state: 'OK',
                totalPct: 100,
                overallPassMark: 60,
                weightingProfile: null,
                flexis: { available: false, stale: false, noAdviceText: null },
                pillars: [
                  {
                    pillarCode: 'K',
                    pillarName: 'Knowledge',
                    familyWeight: 25,
                    flexisWeight: null,
                    flexisReason: null,
                    weightPct: 25,
                    source: 'FAMILY',
                    min: 20,
                    max: 30,
                    step: 0.5,
                    minPassingScore: null,
                  },
                  {
                    pillarCode: 'S',
                    pillarName: 'Skills',
                    familyWeight: 20,
                    flexisWeight: null,
                    flexisReason: null,
                    weightPct: 20,
                    source: 'FAMILY',
                    min: 15,
                    max: 25,
                    step: 0.5,
                    minPassingScore: null,
                  },
                ],
              },
            },
          ],
          budget: {
            fundingType: 'BUDGETED',
            additionalBudgetReason: null,
            covered: true,
            shortfallMinor: 0,
            grades: [
              {
                gradeId: 'g-1',
                salaryGradeId: 'sg-1',
                code: 'OS&R5',
                name: 'OS&R5',
                salaryMinMinor: 1500000,
                salaryMaxMinor: 2000000,
                resources: 2,
              },
            ],
            lines: [
              {
                budgetLineId: 'bl-1',
                code: 'BL-2026-FIN-04',
                name: 'Finance & Accounting Ops',
                expenseType: 'OPEX',
                unitName: 'Finance',
                ownerName: 'Owner',
                ownerUserId: 'u-1',
                availableMinor: 16000000,
                allocatedMinor: 16000000,
              },
              {
                budgetLineId: 'bl-2',
                code: 'BL-2026-FIN-09',
                name: 'Audit & Compliance Reserve',
                expenseType: 'OPEX',
                unitName: 'Audit',
                ownerName: 'Owner',
                ownerUserId: 'u-1',
                availableMinor: 11000000,
                allocatedMinor: 8000000,
              },
            ],
            cost: {
              fullCostMonths: 6,
              reserveMonths: 6,
              fullCostMinMinor: 18000000,
              fullCostMaxMinor: 24000000,
              requestedAmountMinor: 24000000,
              grades: [
                {
                  gradeId: 'g-1',
                  salaryGradeId: 'sg-1',
                  resources: 2,
                  minSalaryMinor: 1500000,
                  maxSalaryMinor: 2000000,
                  minCostMinor: 18000000,
                  maxCostMinor: 24000000,
                },
              ],
            },
          },
          advice: null,
          items: [],
          loading: false,
          hasUnavailable: false,
        }}
        actions={{
          onRetryReview: vi.fn(),
          onEditStep: vi.fn(),
        }}
      />,
    );

    const container = screen.getByTestId('step-review-container');
    expect(container).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Job role & description' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Scoring weights' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Budget details' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Brain parameters & original request' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Review readiness' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Budget availability' })).toBeInTheDocument();

    expect(within(container).getByText('Core Role')).toBeInTheDocument();
    expect(within(container).getByText('2 · OS&R5')).toBeInTheDocument();
    expect(within(container).getByText('Full-time · On-site — DIEZ HQ')).toBeInTheDocument();

    const budgetCard = screen.getByRole('heading', { name: 'Budget details' }).closest('section')!;
    expect(within(budgetCard).getByText('AED 270,000.00')).toBeInTheDocument();
    expect(within(budgetCard).getByText('+AED 30,000.00')).toBeInTheDocument();
    expect(within(budgetCard).getByText('89% utilized')).toBeInTheDocument();
    expect(within(budgetCard).getByText('Selected Budget Lines (2)')).toBeInTheDocument();
    expect(within(budgetCard).getByText('BL-2026-FIN-09')).toBeInTheDocument();

    const weightsCard = screen.getByTestId('scoring-weights');
    expect(within(weightsCard).getByRole('columnheader', { name: 'Requested' })).toBeInTheDocument();
    expect(within(weightsCard).getByText('Knowledge')).toBeInTheDocument();
  });
});
