// @vitest-environment jsdom
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { StepNeed } from './StepNeed';
import { StepBudget } from './StepBudget';
import type { RequestCatalog } from '@/lib/request-flow/types';

const mockCatalog: RequestCatalog = {
  routes: [
    {
      routeCode: 'S',
      routeName: 'Seasonal',
      tagline: 'Peak coverage',
      description: null,
      fundingClass: 'OPEX',
      spendType: 'OUTSOURCE',
      costModel: null,
      startText: '1-2 weeks',
      commitmentText: null,
      ownerTeamName: null,
      displayOrder: 1,
    },
  ],
  levels: [],
  locations: [],
  workTypes: [],
  speeds: [],
  hours: [],
  situations: [],
  durations: [],
  costBases: [],
  disabledRoutes: [],
  countBands: [{ label: '1', min: 1, max: 1 }],
  limits: { maxResources: 100, maxNeedLength: 500 },
  advisorName: 'FLEXIS',
  adviceEnabled: true,
};

describe('JU1: Step 1 Job family & profile, Budget gradeFromProfile (R5-F1, R5-F2)', () => {
  it('R5-F1: Step 1 shows auto-filled job family, profile cards with job level/grade/salary, and JD', () => {
    const onPickProfile = vi.fn();
    render(
      <StepNeed
        catalog={mockCatalog}
        data={{
          designation: null,
          jobFamilyId: 'JF1',
          functionalAreaSource: 'AUTO',
          jobFamilies: [
            {
              jobFamilyId: 'JF1',
              familyCode: 'ENG',
              familyName: 'Engineering',
              ownerUnitName: 'Platform Section',
              hasJobDescription: true,
            },
          ],
          jobProfiles: [
            {
              salaryGradeId: 'SG1',
              profileCode: 'SSE-01',
              profileName: 'Senior Site Engineer',
              jobLevel: { designationId: 'D1', name: 'Site Engineer' },
              grade: { gradeId: 'G1', gradeCode: 'G6' },
              salaryMin: 12000,
              salaryMax: 18000,
              salaryText: 'AED 12,000 to 18,000 a month',
              category: { categoryId: 'C1', code: 'PRO' },
              deployment: { deploymentId: 'DEP1', name: 'On-site' },
            },
          ],
          salaryGradeId: 'SG1',
          jobProfileSource: 'AUTO',
          jd: {
            standard: {
              jobFamilyId: 'JF1',
              versionNo: 2,
              text: 'Lead site engineering operations.',
            },
            missingText: null,
            additionalMinChars: 0,
          },
          jdAdditionalText: '',
          resources: 1,
          preferredRouteCode: null,
          suggestedCount: null,
          countTouched: false,
        }}
        actions={{
          onPickDesignation: vi.fn(),
          onPickJobProfile: onPickProfile,
          onJobFamilyChange: vi.fn(),
          onJdAdditionalChange: vi.fn(),
          onResourcesChange: vi.fn(),
          onPreferredRouteChange: vi.fn(),
        }}
      />,
    );

    expect(screen.getByTestId('job-family-hint').textContent).toContain(
      'Filled in from your section. You can change it.',
    );
    expect(screen.getByTestId('job-profile-auto-badge').textContent).toContain(
      'Selected automatically',
    );
    const card = screen.getByTestId('job-profile-card-SSE-01');
    expect(card.textContent).toContain('Senior Site Engineer');
    expect(card.textContent).toContain('Job level: Site Engineer');
    expect(card.textContent).toContain('Grade G6');
    expect(card.textContent).toContain('AED 12,000 to 18,000 a month');
    expect(screen.getByTestId('jd-standard-card').textContent).toContain(
      'Lead site engineering operations.',
    );

    fireEvent.click(card);
    expect(onPickProfile).toHaveBeenCalledTimes(1);
  });

  it('preselects the profile grade and allows the grade to be edited', () => {
    const onBudgetChange = vi.fn();
    render(
      <StepBudget
        data={{
          resources: 2,
          profile: { salaryGradeId: 'SG1', profileCode: null, profileName: 'Test profile' },
          options: {
            months: 3,
            fullCostMonths: 3,
            reserveMonths: 3,
            resources: 2,
            grades: [
              {
                gradeId: 'G1',
                isProfileGrade: true,
                salaryGradeId: 'SG1',
                code: 'G6',
                name: 'Grade 6',
                minSalaryMinor: 1200000,
                maxSalaryMinor: 1800000,
              },
            ],
            fiscalYear: 'FY2026',
            lines: [],
          },
          optionsLoading: false,
          optionsError: null,
          savedBudget: {
            fundingType: 'UNBUDGETED',
            additionalBudgetReason: 'Project expansion',
            cost: {
              grades: [
                {
                  gradeId: 'G1',
                  salaryGradeId: 'SG1',
                  resources: 2,
                  minSalaryMinor: 1200000,
                  maxSalaryMinor: 1800000,
                  minCostMinor: 7200000,
                  maxCostMinor: 10800000,
                },
              ],
              fullCostMinMinor: 7200000,
              fullCostMaxMinor: 10800000,
              requestedAmountMinor: 10800000,
              fullCostMonths: 3,
              reserveMonths: 3,
            },
            lines: [],
            covered: false,
            shortfallMinor: 10800000,
          },
          draftBudget: null,
        }}
        actions={{
          onBudgetChange,
          onRetryOptions: vi.fn(),
        }}
      />,
    );

    const grade = screen.getByRole('checkbox', { name: 'Select grade G6' });
    expect(grade.getAttribute('data-state')).toBe('checked');
    expect(screen.getByText('From the job profile')).toBeTruthy();
    fireEvent.click(grade);
    expect(onBudgetChange).toHaveBeenCalledWith(expect.objectContaining({ grades: [] }));
  });
});
