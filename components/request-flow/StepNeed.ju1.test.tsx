// @vitest-environment jsdom
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import * as requestApi from '@/lib/request-flow/api';
import { StepNeed } from './StepNeed';
import { NeedRoleSection } from './steps/NeedRoleSection';
import { NeedDescriptionSection } from './steps/NeedDescriptionSection';
import { NeedHeadcountRouteSection } from './steps/NeedHeadcountRouteSection';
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
      <StepNeed completedChecks={3}>
        <NeedRoleSection
          designation={null}
          jobFamilyId="JF1"
          functionalAreaSource="AUTO"
          jobFamilies={[
            {
              jobFamilyId: 'JF1',
              familyCode: 'ENG',
              familyName: 'Engineering',
              ownerUnitName: 'Platform Section',
              hasJobDescription: true,
            },
          ]}
          jobProfiles={[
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
          ]}
          salaryGradeId="SG1"
          jobProfileSource="AUTO"
          onPickDesignation={vi.fn()}
          onPickJobProfile={onPickProfile}
          onJobFamilyChange={vi.fn()}
        />
        <NeedDescriptionSection
          completed
          jd={{
            standard: {
              jobFamilyId: 'JF1',
              versionNo: 2,
              text: 'Lead site engineering operations.',
            },
            missingText: null,
            additionalMinChars: 0,
          }}
          jdAdditionalText=""
          onJdAdditionalChange={vi.fn()}
        />
        <NeedHeadcountRouteSection
          limits={mockCatalog.limits}
          routes={mockCatalog.routes}
          disabledRoutes={mockCatalog.disabledRoutes}
          resources={1}
          preferredRouteCode={null}
          onResourcesChange={vi.fn()}
          onPreferredRouteChange={vi.fn()}
        />
      </StepNeed>,
    );

    expect(screen.getByTestId('job-family-hint').textContent).toContain(
      'Filled in from your section. You can change it.',
    );
    expect(screen.getByTestId('job-profile-auto-badge').textContent).toContain(
      'Auto Selected',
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

  it('retains the profile filter across collapse and picks a searched job level with the keyboard', async () => {
    const level = { id: 'D2', code: 'LEAD', name: 'Engineering Lead', summary: null };
    const search = vi.spyOn(requestApi, 'searchDesignations').mockResolvedValue([level]);
    const onPickDesignation = vi.fn();
    const jobProfiles = Array.from({ length: 9 }, (_, index) => ({
      salaryGradeId: `SG${index}`,
      profileCode: `ENG-${index}`,
      profileName: `Engineering profile ${index}`,
      jobLevel: { designationId: 'D1', name: 'Site Engineer' },
      grade: { gradeId: 'G1', gradeCode: 'G6' },
      salaryMin: 12000,
      salaryMax: 18000,
      salaryText: 'AED 12,000 to 18,000 a month',
      category: { categoryId: 'C1', code: 'PRO' },
      deployment: { deploymentId: 'DEP1', name: 'On-site' },
    }));

    try {
      render(
        <StepNeed completedChecks={3}>
          <NeedRoleSection
            designation={null}
            jobFamilyId="JF1"
            functionalAreaSource="MANUAL"
            jobProfiles={jobProfiles}
            salaryGradeId="SG0"
            onPickDesignation={onPickDesignation}
            onJobFamilyChange={vi.fn()}
          />
          <NeedDescriptionSection
            completed
            jd={null}
            jdAdditionalText=""
            onJdAdditionalChange={vi.fn()}
          />
          <NeedHeadcountRouteSection
            limits={mockCatalog.limits}
            routes={mockCatalog.routes}
            disabledRoutes={mockCatalog.disabledRoutes}
            resources={1}
            preferredRouteCode={null}
            onResourcesChange={vi.fn()}
            onPreferredRouteChange={vi.fn()}
          />
        </StepNeed>,
      );

      fireEvent.change(screen.getByTestId('job-profile-search'), { target: { value: ' ENG-7 ' } });
      expect(screen.getAllByRole('radio', { name: /Engineering profile/ })).toHaveLength(1);
      expect(screen.getByTestId('job-profile-card-ENG-7')).toBeVisible();

      const roleSection = screen.getByRole('button', { name: 'Role & Job Profile' });
      fireEvent.click(roleSection);
      expect(screen.queryByTestId('job-profile-search')).not.toBeInTheDocument();
      fireEvent.click(roleSection);
      expect(screen.getByTestId('job-profile-search')).toHaveValue(' ENG-7 ');
      expect(screen.getByTestId('job-profile-card-ENG-7')).toBeVisible();

      const jobLevel = screen.getByRole('combobox', { name: 'Job level' });
      fireEvent.change(jobLevel, { target: { value: 'Lead' } });
      await screen.findByRole('option', { name: level.name });
      expect(search).toHaveBeenCalledWith('Lead');
      fireEvent.keyDown(jobLevel, { key: 'Enter' });
      expect(onPickDesignation).toHaveBeenCalledWith(level);
    } finally {
      search.mockRestore();
    }
  });

  it('commits custom headcount only on Apply and forwards route and notes edits', () => {
    const onResourcesChange = vi.fn();
    const onPreferredRouteChange = vi.fn();
    const onJdAdditionalChange = vi.fn();

    render(
      <StepNeed completedChecks={0}>
        <NeedRoleSection
          designation={null}
          jobFamilyId={null}
          functionalAreaSource={null}
          onPickDesignation={vi.fn()}
          onJobFamilyChange={vi.fn()}
        />
        <NeedDescriptionSection
          completed={false}
          jd={null}
          jdAdditionalText=""
          onJdAdditionalChange={onJdAdditionalChange}
        />
        <NeedHeadcountRouteSection
          limits={mockCatalog.limits}
          routes={mockCatalog.routes}
          disabledRoutes={mockCatalog.disabledRoutes}
          resources={1}
          preferredRouteCode={null}
          onResourcesChange={onResourcesChange}
          onPreferredRouteChange={onPreferredRouteChange}
        />
      </StepNeed>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Customize' }));
    fireEvent.change(screen.getByTestId('exact-resources-input'), { target: { value: '4' } });
    expect(onResourcesChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(onResourcesChange).toHaveBeenCalledExactlyOnceWith(4);

    const routeCard = screen.getByTestId('preferred-route-S');
    expect(routeCard.textContent).toContain('1-2 weeks');
    expect(routeCard.textContent).not.toContain('1 - 5 Days');
    fireEvent.click(routeCard);
    expect(onPreferredRouteChange).toHaveBeenCalledExactlyOnceWith('S');
    fireEvent.change(screen.getByTestId('jd-additional-input'), { target: { value: 'Project coverage' } });
    expect(onJdAdditionalChange).toHaveBeenCalledExactlyOnceWith('Project coverage');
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
