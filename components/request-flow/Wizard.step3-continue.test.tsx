/** @vitest-environment jsdom */
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Wizard } from './Wizard';

const api = vi.hoisted(() => ({
  getRequestPage: vi.fn(),
  validateDraft: vi.fn(),
  autosaveDraft: vi.fn(),
  fetchRequisitionDrafts: vi.fn(),
  getRequestJobFamilies: vi.fn(),
  getRequestJobProfiles: vi.fn(),
  getWizardJobDescription: vi.fn(),
  extractSuggestions: vi.fn(),
  getBudgetOptions: vi.fn(),
  getBudget: vi.fn(),
}));
const catalog = vi.hoisted(() => ({
  limits: { minResources: 1, maxResources: 100, maxNeedLength: 4000 },
  routes: [],
  workTypes: [],
  levels: [],
  locations: [],
  speeds: [],
  hours: [],
  situations: [],
  durations: [],
  costBases: [],
}));
const params = vi.hoisted(() => new URLSearchParams());
vi.mock('next/navigation', () => ({ useRouter: () => ({}), useSearchParams: () => params }));
vi.mock('@/hooks/use-confirm', () => ({ useConfirm: () => vi.fn() }));
vi.mock('@/lib/request-flow/use-catalog', () => ({ useCatalog: () => ({ catalog }) }));
vi.mock('@/lib/request-flow/api', async (original) => ({
  ...(await original<typeof import('@/lib/request-flow/api')>()),
  ...api,
}));
vi.mock('@/components/ui/ai-orb', () => ({ default: () => null, AiOrb: () => null }));
vi.mock('./FloatingSuggestionsPanel', () => ({ FloatingSuggestionsPanel: () => null }));
vi.mock('../ui/sidebarinsetloader', () => ({ default: () => null }));
vi.mock('./StepReview', () => ({ StepReview: () => <div>Review step</div> }));
vi.mock('./StepCards', () => ({ StepCards: () => null }));

beforeEach(() => {
  Object.assign(globalThis, { React });
  vi.resetAllMocks();
  api.getRequestPage.mockResolvedValue({
    id: 'draft-1',
    requisitionNo: 'REQ-1',
    wizardStep: 3,
    version: 1,
    role: { id: 'role-1', name: 'Accountant', code: 'ACC' },
    answers: {},
    jobFamilyId: 'fam-1',
    salaryGradeId: 'sg-1',
    resources: 2,
    routeInMind: 'NOT_SURE',
  });
  api.getBudgetOptions.mockResolvedValue({
    months: 6,
    fullCostMonths: 6,
    reserveMonths: 6,
    resources: 2,
    grades: [
      {
        gradeId: 'g-1',
        salaryGradeId: 'sg-1',
        code: 'OS&R5',
        name: 'Executive / Accountant / Equivalent',
        minSalaryMinor: 1500100,
        maxSalaryMinor: 2000000,
        isProfileGrade: true,
      },
      {
        gradeId: 'g-2',
        salaryGradeId: 'sg-2',
        code: 'OS&R6',
        name: 'Senior Accountant',
        minSalaryMinor: 2000100,
        maxSalaryMinor: 2500000,
      },
    ],
    fiscalYear: 'FY2026',
    lines: [],
  });
  api.getBudget.mockResolvedValue({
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
  });
  api.validateDraft.mockResolvedValue({ items: [] });
  api.fetchRequisitionDrafts.mockResolvedValue([]);
  api.getRequestJobFamilies.mockResolvedValue({ items: [] });
  api.getRequestJobProfiles.mockResolvedValue({ items: [] });
  api.getWizardJobDescription.mockResolvedValue(null);
  api.extractSuggestions.mockResolvedValue({ suggestions: [], durationSuggestion: null, resources: null });
  api.autosaveDraft.mockImplementation(async (_id, input) => ({
    version: input.version + 1,
    wizardStep: input.wizardStep,
    savedAt: '2026-01-01T00:00:00Z',
  }));
});

afterEach(cleanup);

it('activates Continue on Step 3 once both a grade (default or manual) and 1 funding option are selected', async () => {
  render(<Wizard initialDraftId="draft-1" />);

  // Wait for preselected profile grade to finish loading
  const firstCheckbox = await screen.findByTestId('grade-checkbox-OS&R5');
  expect(firstCheckbox).toBeChecked();

  const continueBtn = screen.getByTestId('wizard-continue-button');
  expect(continueBtn).toBeDisabled();

  // Select 1 funding option (even before selecting a line) -> activates Continue
  fireEvent.click(screen.getByTestId('funding-type-card-BUDGETED'));
  await waitFor(() => expect(continueBtn).toBeEnabled());

  // Uncheck all grades -> Continue becomes disabled again
  fireEvent.click(firstCheckbox);
  await waitFor(() => expect(continueBtn).toBeDisabled());

  // Check multiple grades -> Continue activates again
  fireEvent.click(firstCheckbox);
  fireEvent.click(screen.getByTestId('grade-checkbox-OS&R6'));
  await waitFor(() => expect(continueBtn).toBeEnabled());
});
