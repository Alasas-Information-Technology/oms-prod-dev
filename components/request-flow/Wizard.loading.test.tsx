/** @vitest-environment jsdom */
import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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
  saveRequestVendors: vi.fn(),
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
  ...await original<typeof import('@/lib/request-flow/api')>(),
  ...api,
}));
vi.mock('@/components/ui/ai-orb', () => ({ default: () => null, AiOrb: () => null }));
vi.mock('./FloatingSuggestionsPanel', () => ({ FloatingSuggestionsPanel: () => null }));
vi.mock('../ui/sidebarinsetloader', () => ({ default: () => null }));
vi.mock('./StepNeed', () => ({
  StepNeed: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock('./steps/NeedRoleSection', () => ({ NeedRoleSection: () => null }));
vi.mock('./steps/NeedHeadcountRouteSection', () => ({ NeedHeadcountRouteSection: () => null }));
vi.mock('./steps/NeedDescriptionSection', () => ({
  NeedDescriptionSection: ({ onJdAdditionalChange }: { onJdAdditionalChange: (value: string) => void }) =>
    <button onClick={() => onJdAdditionalChange('Updated need')}>Change need</button>,
}));
vi.mock('@/lib/request-flow/vendors', async (original) => ({
  ...await original<typeof import('@/lib/request-flow/vendors')>(),
  getRequestVendors: async () => undefined,
  saveRequestVendors: api.saveRequestVendors,
}));
vi.mock('./RequestVendors', () => ({
  RequestVendorNames: () => null,
  RequestVendorsPanel: ({ onChange }: { onChange: (selection: { vendorIds: string[]; singleSourceReason: string | null }) => void }) => (
    <button onClick={() => onChange({ vendorIds: ['vendor-1', 'vendor-2'], singleSourceReason: null })}>
      Pick vendors
    </button>
  ),
}));
vi.mock('./StepReview', () => ({
  StepReview: ({ data: { loading }, actions: { onEditStep } }: import("./StepReview").StepReviewProps) => (
    <div>
      <p>{loading ? 'Checking review' : 'Review loaded'}</p>
      <button onClick={() => onEditStep(1)}>Edit need</button>
    </div>
  ),
}));
vi.mock('./StepBudget', () => ({ StepBudget: () => null }));
vi.mock('./StepCards', () => ({ StepCards: () => <p>Brain step</p> }));

const draft = {
  id: 'test-draft',
  requisitionNo: 'TEST',
  wizardStep: 4,
  version: 1,
  role: { id: 'test-role', name: 'Test role', code: 'TEST' },
  answers: {},
  jobFamilyId: 'test-family',
  salaryGradeId: 'test-profile',
  resources: 1,
  routeInMind: 'NOT_SURE',
};

beforeEach(() => {
  Object.assign(globalThis, { React });
  vi.resetAllMocks();
  api.getRequestPage.mockResolvedValue(draft);
  api.validateDraft.mockResolvedValue({ items: [] });
  api.fetchRequisitionDrafts.mockResolvedValue([]);
  api.getRequestJobFamilies.mockResolvedValue({ items: [] });
  api.getRequestJobProfiles.mockResolvedValue({ items: [] });
  api.getWizardJobDescription.mockResolvedValue(null);
  api.extractSuggestions.mockResolvedValue({ suggestions: [], durationSuggestion: null, resources: null });
  api.autosaveDraft.mockImplementation(async (_id, input) => ({
    version: input.version + 1, wizardStep: input.wizardStep, savedAt: '2026-01-01T00:00:00Z',
  }));
});

afterEach(cleanup);

it('reuses the resumed Review draft and validates it without a write', async () => {
  render(<Wizard initialDraftId={draft.id} />);
  await screen.findByText('Review loaded');

  expect({
    draftReads: api.getRequestPage.mock.calls.length,
    writes: api.autosaveDraft.mock.calls.length,
    validation: api.validateDraft.mock.calls.length,
    closedDraftList: api.fetchRequisitionDrafts.mock.calls.length,
  }).toEqual({ draftReads: 1, writes: 0, validation: 1, closedDraftList: 0 });
});

it('persists edits made before returning to Review', async () => {
  render(<Wizard initialDraftId={draft.id} />);
  await screen.findByText('Review loaded');

  fireEvent.click(screen.getByRole('button', { name: 'Edit need' }));
  fireEvent.click(screen.getByRole('button', { name: 'Change need' }));
  fireEvent.click(screen.getByRole('button', { name: 'Update and return to Review' }));
  await waitFor(() => expect(api.validateDraft).toHaveBeenCalledTimes(2));

  expect(api.autosaveDraft).toHaveBeenLastCalledWith(draft.id, expect.objectContaining({
    wizardStep: 4, jdAdditionalText: 'Updated need',
  }));
  expect(api.autosaveDraft.mock.invocationCallOrder.at(-1)).toBeLessThan(api.validateDraft.mock.invocationCallOrder.at(-1)!);
});

it('loads drafts on first open and reuses the list on reopening', async () => {
  render(<Wizard initialDraftId={draft.id} />);
  await screen.findByText('Review loaded');
  const drafts = screen.getByRole('button', { name: 'Switch requisition draft' });

  fireEvent.click(drafts);
  await screen.findByText('No other drafts found');
  fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
  await waitFor(() => expect(drafts.getAttribute('aria-expanded')).toBe('false'));
  await act(async () => { fireEvent.click(drafts); });

  expect(api.fetchRequisitionDrafts).toHaveBeenCalledTimes(1);
});

it('defers Step 1 catalog lookups until Step 1 is visited', async () => {
  render(<Wizard initialDraftId={draft.id} />);
  await screen.findByText('Review loaded');

  expect(api.getRequestJobFamilies).not.toHaveBeenCalled();
  expect(api.getRequestJobProfiles).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: 'Edit need' }));
  await waitFor(() => {
    expect(api.getRequestJobFamilies).toHaveBeenCalledTimes(1);
    expect(api.getRequestJobProfiles).toHaveBeenCalledTimes(1);
  });
});

it('cancels both Budget reads when the user goes back to Brain', async () => {
  api.getRequestPage.mockResolvedValue({ ...draft, wizardStep: 3 });
  api.getBudgetOptions.mockReturnValue(new Promise(() => {}));
  api.getBudget.mockReturnValue(new Promise(() => {}));
  render(<Wizard initialDraftId={draft.id} />);

  await waitFor(() => expect(api.getBudgetOptions).toHaveBeenCalledTimes(1));
  const budgetSignal = api.getBudgetOptions.mock.calls[0][1] as AbortSignal;
  expect(api.getBudget).toHaveBeenCalledWith(draft.id, budgetSignal);
  expect(budgetSignal.aborted).toBe(false);

  fireEvent.click(screen.getByRole('button', { name: /^Back$/ }));
  await screen.findByText('Brain step');
  expect(budgetSignal.aborted).toBe(true);
});

it('chains autosave versions across step moves and avoids duplicate extract calls', async () => {
  api.getRequestPage.mockResolvedValue({ ...draft, wizardStep: 1, jdAdditionalText: 'Need a cloud engineer' });
  render(<Wizard initialDraftId={draft.id} />);
  await screen.findByRole('button', { name: 'Change need' });

  await waitFor(() => expect(api.extractSuggestions).toHaveBeenCalledTimes(1));

  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByText('Brain step');
  fireEvent.click(screen.getByRole('button', { name: /^Back$/ }));
  await screen.findByRole('button', { name: 'Change need' });

  // First navigation save sent version 1; the second must chain version 2.
  await waitFor(() => expect(api.autosaveDraft).toHaveBeenCalledTimes(2));
  expect(api.autosaveDraft.mock.calls[0][1].version).toBe(1);
  expect(api.autosaveDraft.mock.calls[1][1].version).toBe(2);
  // Moving between Step 1 and Step 2 with unchanged text must not re-run extractSuggestions.
  expect(api.extractSuggestions).toHaveBeenCalledTimes(1);
});

it('waits for vendor persistence before leaving Step 1', async () => {
  api.getRequestPage.mockResolvedValue({ ...draft, wizardStep: 1 });
  let finishVendorSave!: () => void;
  api.saveRequestVendors.mockImplementation(() => new Promise<void>((resolve) => { finishVendorSave = resolve; }));
  render(<Wizard initialDraftId={draft.id} />);

  fireEvent.click(await screen.findByRole('button', { name: 'Pick vendors' }));
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  await waitFor(() => expect(api.saveRequestVendors).toHaveBeenCalledWith(draft.id, {
    vendorIds: ['vendor-1', 'vendor-2'], singleSourceReason: null,
  }));
  expect(screen.queryByText('Brain step')).toBeNull();

  await act(async () => finishVendorSave());
  await screen.findByText('Brain step');
});
