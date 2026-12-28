/** @vitest-environment jsdom */
import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { AdviceMix, RequestCatalog, RequestPage, RouteAdvice } from '@/lib/request-flow/types';
import { AdviceScreen } from './AdviceScreen';

const mocks = vi.hoisted(() => ({
  submit: vi.fn(),
  getMix: vi.fn(),
  saveMix: vi.fn(),
  requestAdvice: vi.fn(),
  router: { replace: vi.fn() },
}));

vi.mock('next/navigation', () => ({ useRouter: () => mocks.router }));
vi.mock('@/components/ui/ai-orb', () => ({ AiOrb: () => null }));
vi.mock('@/lib/request-flow/api', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/lib/request-flow/api')>(),
  submitRoute: mocks.submit,
  getAdviceMix: mocks.getMix,
  saveAdviceMix: mocks.saveMix,
  requestAdvice: mocks.requestAdvice,
}));

const advice = {
  adviceId: 'advice-fixture',
  recommendedRoute: 'L',
  recommended: { name: 'Limited term', reasons: [], fitPct: 85 },
  ranking: [],
} as unknown as RouteAdvice;

const draft = {
  id: 'draft-fixture',
  status: 'DRAFT',
  version: 1,
} as RequestPage;

const catalog = { routes: [] } as unknown as RequestCatalog;

const savedMix: AdviceMix = {
  adviceId: advice.adviceId,
  rows: [{
    paramCode: 'LEVEL',
    label: 'Level',
    yours: { value: 'current', text: 'Professional', tag: null },
    flexis: { value: 'other', text: 'Senior', reason: 'The work requires more experience.' },
    same: false,
    pick: 'FLEXIS',
  }],
  noteShown: false,
  adviceDecision: 'FOLLOWED',
  summary: {
    finalRouteCode: 'L',
    finalRouteFitPct: 85,
    costBeforeMinor: 5000,
    costAfterMinor: 5000,
    budgetEffect: 'COVERED',
    budgetEffectText: 'Covered',
    shortfallMinor: 0,
    approvers: [],
    gradeFits: true,
    gradeMessage: null,
    noteShown: false,
    adviceDecision: 'FOLLOWED',
  },
};

const props = {
  draft,
  catalog,
  onAdvice: vi.fn(),
  onEdit: vi.fn(),
  onRefresh: vi.fn(),
};

beforeEach(() => {
  Object.assign(globalThis, { React });
  vi.resetAllMocks();
});
afterEach(cleanup);

it('honors the first rate limit without requesting advice a second time', () => {
  render(
    <AdviceScreen {...props} initialAdvice={advice} initialFailure={{
      status: 429, code: 'ADVICE_RATE_LIMITED', message: null,
      details: null, retryAfterSeconds: 20,
    }} />,
  );

  expect(screen.getByRole('alert').textContent).toContain('Too many advice requests.');
  expect(screen.getByRole('heading', { name: 'Choose a route yourself' })).toBeTruthy();
  expect(screen.getByRole<HTMLButtonElement>('button', { name: /Try again in/ }).disabled).toBe(true);
  expect(mocks.requestAdvice).not.toHaveBeenCalled();
});

it('lets the requester stop waiting for a slow advice request', async () => {
  mocks.requestAdvice.mockImplementation(() => new Promise(() => {}));
  render(<AdviceScreen {...props} />);

  fireEvent.click(await screen.findByRole('button', { name: 'Stop waiting' }));

  expect(await screen.findByRole('heading', { name: 'Choose a route yourself' })).toBeTruthy();
  expect(mocks.requestAdvice).toHaveBeenCalledTimes(1);
  expect(mocks.requestAdvice.mock.calls[0][1].aborted).toBe(true);
});

it('reloads a failed mix read without requesting new advice', async () => {
  mocks.getMix.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(savedMix);
  render(<AdviceScreen {...props} initialAdvice={advice} />);

  fireEvent.click(await screen.findByRole('button', { name: 'Reload saved choices' }));

  expect(await screen.findByRole('radiogroup', { name: 'Level' })).toBeTruthy();
  expect(mocks.getMix).toHaveBeenCalledTimes(2);
  expect(mocks.requestAdvice).not.toHaveBeenCalled();
});

it('blocks submission after an unconfirmed choice and restores it after reloading saved choices', async () => {
  mocks.getMix.mockResolvedValue(savedMix);
  mocks.saveMix.mockRejectedValue(new Error('connection dropped'));
  render(<AdviceScreen {...props} initialAdvice={advice} />);

  fireEvent.click(await screen.findByRole('radio', { name: 'Yours' }));
  const reload = await screen.findByRole('button', { name: 'Reload saved choices' });
  const submit = screen.getByRole<HTMLButtonElement>('button', { name: 'Submit request' });
  expect(submit.disabled).toBe(true);

  fireEvent.click(reload);

  await waitFor(() => expect(submit.disabled).toBe(false));
  expect(mocks.saveMix).toHaveBeenCalledTimes(1);
  expect(mocks.getMix).toHaveBeenCalledTimes(2);
});

it('renders the dashboard route fit ranking, cost delta, and approval stages', async () => {
  const rankedAdvice = {
    ...advice,
    askedRoute: 'F',
    recommended: { ...advice.recommended, fitPct: 92 },
    ranking: [
      { code: 'L', name: 'Limited term', fitPct: 92, rank: 1, reason: 'Best match' },
      { code: 'F', name: 'Fixed-term', fitPct: 68, rank: 2, reason: 'Higher commitment' },
    ],
  } as unknown as RouteAdvice;
  const dashboardMix: AdviceMix = {
    ...savedMix,
    summary: {
      ...savedMix.summary!,
      costBeforeMinor: 600000,
      costAfterMinor: 450000,
      approvers: [{ stepName: 'Department Head', displayName: 'Khalid Al Suwaidi' }],
    },
  };
  mocks.getMix.mockResolvedValue(dashboardMix);
  render(<AdviceScreen {...props} initialAdvice={rankedAdvice} />);

  const summary = await screen.findByTestId('mix-summary');
  expect(summary.textContent).toContain('Khalid Al Suwaidi');
  expect(summary.textContent).toContain('1 stage');
  expect(screen.getByLabelText('Route fit comparison').textContent).toContain('Fixed-term');
  expect(screen.getByLabelText('Route fit comparison').textContent).toContain('68%');
});

it('requires an exact revised split before submitting a cheaper mix', async () => {
  mocks.getMix.mockResolvedValue({ ...savedMix, summary: { ...savedMix.summary, budgetEffect: 'REVIEW', costAfterMinor: 3000 } });
  const lines = ['A', 'B'].map(code => ({ code, budgetLineId: code, allocatedMinor: 2500 }));
  render(<AdviceScreen {...props} draft={{ ...draft, budget: { lines } } as RequestPage} initialAdvice={advice} />);
  const input = await screen.findByLabelText('A (AED)');
  const submit = screen.getByRole<HTMLButtonElement>('button', { name: 'Submit request' });
  expect(submit.disabled).toBe(true);
  fireEvent.change(input, { target: { value: '5.00' } });
  expect(submit.disabled).toBe(false);
  mocks.submit.mockResolvedValue({ id: draft.id });
  fireEvent.click(submit);
  await waitFor(() => expect(mocks.submit).toHaveBeenCalledWith(draft.id, expect.objectContaining({
    revisedBudgetLines: [{ budgetLineId: 'A', amountMinor: 500 }, { budgetLineId: 'B', amountMinor: 2500 }],
  }), expect.any(String)));
});

it('renders Brain parameters as cards with differences count and expands KSCR scoring weights', async () => {
  const weightsMix: AdviceMix = {
    ...savedMix,
    rows: [
      {
        paramCode: 'ROUTE',
        label: 'Route',
        yours: { value: 'F', text: 'Fixed-term', tag: null },
        flexis: { value: 'L', text: 'Seasonal', reason: null },
        same: false,
        pick: 'FLEXIS',
      },
      {
        paramCode: 'SPEED',
        label: 'Speed',
        yours: { value: 'FAST', text: 'Within days', tag: null },
        flexis: { value: 'STD', text: '2 to 4 weeks', reason: 'Route X can start within 3 to 7 days.' },
        same: false,
        pick: 'FLEXIS',
      },
      {
        paramCode: 'WEIGHTS',
        label: 'Scoring weights',
        yours: { value: '100', text: 'Yours', tag: null },
        flexis: null,
        same: true,
        pick: 'YOURS',
        lines: [
          {
            lineId: 'line-1',
            roleText: 'Executive / Accountant / Equivalent',
            yours: [
              { pillarCode: 'K', pillarName: 'Knowledge', weightPct: 25, source: 'FAMILY' },
              { pillarCode: 'S', pillarName: 'Skills', weightPct: 20, source: 'FAMILY' },
            ],
            flexis: [
              { pillarCode: 'K', pillarName: 'Knowledge', weightPct: 25, reason: null },
              { pillarCode: 'S', pillarName: 'Skills', weightPct: 20, reason: null },
            ],
          },
        ],
      },
    ],
  };
  mocks.getMix.mockResolvedValue(weightsMix);

  render(<AdviceScreen {...props} initialAdvice={advice} />);

  expect(await screen.findByText('2 differences')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: '1. Route' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: '2. Speed' })).toBeInTheDocument();
  expect(screen.getByText('Route X can start within 3 to 7 days.')).toBeInTheDocument();
  expect(screen.getByText('Executive / Accountant / Equivalent')).toBeInTheDocument();
  expect(screen.getByText('Knowledge')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Use all FLEXIS advice' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Keep all my answers' })).toBeInTheDocument();
});
