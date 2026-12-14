/** @vitest-environment jsdom */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { RequestDetailPage } from './RequestDetailPage';

const mocks = vi.hoisted(() => ({
  read: vi.fn(),
  approval: vi.fn(),
  withdraw: vi.fn(),
  revise: vi.fn(),
  loading: vi.fn(() => 'progress'),
  success: vi.fn(),
  error: vi.fn(),
  router: { push: vi.fn(), replace: vi.fn() },
}));
vi.mock('next/navigation', () => ({ useRouter: () => mocks.router }));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ user: { userId: 'requester' } }) }));
vi.mock('@/lib/request-flow/use-catalog', () => ({ useCatalog: () => ({ routes: [] }) }));
vi.mock('@/lib/request-flow/api', () => ({
  getRequestPage: mocks.read,
  getSubjectApproval: mocks.approval,
  withdrawRequest: mocks.withdraw,
  openRevision: mocks.revise,
}));
vi.mock('sonner', () => ({ toast: { loading: mocks.loading, success: mocks.success, error: mocks.error } }));

const fixture = {
  id: 'fixture',
  lineId: 'line',
  requisitionNo: 'REQ-TEST',
  status: 'SUBMITTED',
  roleName: 'Architect',
  resources: 1,
  chosenRoute: 'L',
  answers: {},
  needText: 'Deliver the web application.',
  briefText: 'Generated summary.',
  canWithdraw: true,
  activity: [{ date: '2026-01-02T09:00:00Z', description: 'Reserved AED 100.00 on Ops' }],
};
beforeEach(() => {
  vi.clearAllMocks();
  mocks.read.mockResolvedValue(fixture);
  mocks.approval.mockResolvedValue({ status: 'ACTIVE', route: [], timeline: [] });
});

it('shows one description, actual stage outcomes, and dated activity newest first', async () => {
  const event = {
    type: 'TASK_REJECTED',
    at: '2026-01-03T09:00:00Z',
    actor: { name: 'Alex' },
    comment: 'Capacity exhausted.',
  };
  mocks.approval.mockResolvedValue({
    status: 'REJECTED',
    timeline: [event, event, { ...event, at: 'No date' }],
    route: [
      {
        stage: 1,
        stepKey: 'HR',
        name: 'HR',
        state: 'DONE',
        outcome: 'APPROVED',
        tasks: [{ status: 'APPROVED' }, { status: 'REJECTED' }],
      },
      {
        stage: 2,
        stepKey: 'FINANCE',
        name: 'Finance',
        state: 'DONE',
        outcome: 'REJECTED',
        tasks: [{ status: 'REJECTED' }],
      },
    ],
  });
  render(<RequestDetailPage id="fixture" />);
  const brief = await screen.findByTestId('request-brief-card');
  expect(brief).toHaveTextContent(fixture.needText);
  expect(brief).not.toHaveTextContent(fixture.briefText);
  expect(await screen.findByTestId('stage-step-FINANCE')).toHaveTextContent('Finance · Declined');
  expect(screen.getByTestId('stage-step-HR')).toHaveTextContent('HR · Approved');
  const events = within(screen.getByTestId('request-activity-list')).getAllByRole('listitem');
  expect(events).toHaveLength(2);
  expect(events[0]).toHaveTextContent('Reviewer declined');
  expect(events[1]).toHaveTextContent('Reserved AED');
});

it('keeps a parallel or quorum review active after one reviewer declines', async () => {
  mocks.approval.mockResolvedValue({
    status: 'ACTIVE',
    timeline: [],
    route: [
      {
        stage: 1,
        stepKey: 'HR',
        name: 'HR',
        state: 'PENDING',
        tasks: [{ status: 'REJECTED' }, { status: 'PENDING' }],
      },
    ],
  });
  render(<RequestDetailPage id="fixture" />);
  expect(await screen.findByTestId('stage-step-HR')).toHaveTextContent('HR · Reviewing');
});

it('keeps a failed revision on the request and updates its progress toast', async () => {
  mocks.read.mockResolvedValue({ ...fixture, status: 'SENT_BACK', canEdit: true });
  mocks.revise.mockRejectedValue(new Error('Revision unavailable'));
  render(<RequestDetailPage id="fixture" />);
  fireEvent.click(await screen.findByRole('button', { name: 'Edit request' }));
  await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('Revision unavailable', { id: 'progress' }));
  expect(mocks.router.push).not.toHaveBeenCalled();
  expect(mocks.loading).toHaveBeenCalledTimes(1);
});

it('starts withdrawal feedback only after a valid confirmation and updates it on success', async () => {
  mocks.withdraw.mockResolvedValue({});
  render(<RequestDetailPage id="fixture" />);
  fireEvent.click(await screen.findByRole('button', { name: 'Withdraw request' }));
  expect(mocks.loading).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Confirm withdrawal' })).toBeDisabled();
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'No longer needed' } });
  fireEvent.click(screen.getByRole('button', { name: 'Confirm withdrawal' }));
  await waitFor(() => expect(mocks.success).toHaveBeenCalledWith('Request withdrawn', { id: 'progress' }));
  expect(mocks.withdraw).toHaveBeenCalledWith('fixture', 'No longer needed', expect.any(String));
});

it('shows approval and activity loading while the request is readable', async () => {
  let finish!: (approval: object) => void;
  mocks.approval.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  render(<RequestDetailPage id="fixture" initialPage={fixture as never} />);
  expect(await screen.findByText('Loading approval progress…')).toBeVisible();
  expect(screen.getByText('Loading approval activity…')).toBeVisible();
  expect(screen.getByText(fixture.needText)).toBeVisible();
  expect(screen.queryByText('Approval stages unavailable.')).not.toBeInTheDocument();
  await waitFor(() => expect(mocks.approval).toHaveBeenCalled());
  finish({ status: 'ACTIVE', route: [], timeline: [] });
  await waitFor(() => expect(screen.queryByText('Loading approval activity…')).not.toBeInTheDocument());
  expect(screen.getByText('Approval stages unavailable.')).toBeVisible();
});

it('loads the exact sibling approval instead of the request’s default line', async () => {
  mocks.approval.mockResolvedValue({
    status: 'ACTIVE',
    instanceId: 'sibling-approval',
    route: [],
    timeline: [],
    summary: { title: 'Support specialist' },
    myTask: { taskId: 'sibling-task', version: 1, allowedActions: ['APPROVE'] },
  });
  render(<RequestDetailPage id="fixture" requestedLineId="sibling" verifiedLineLabel="Line 2 · Support specialist" />);
  expect(await screen.findByTestId('approver-decision-panel')).toHaveTextContent('Line 2 · Support specialist');
  expect(mocks.approval.mock.calls).toEqual([['sibling']]);
});

it('keeps decisions unavailable for an unverified line', async () => {
  render(<RequestDetailPage id="fixture" requestedLineId="unrelated" />);
  expect(await screen.findByRole('alert')).toHaveTextContent('This approval line is unavailable');
  expect(screen.queryByTestId('approver-decision-panel')).not.toBeInTheDocument();
  expect(mocks.approval).not.toHaveBeenCalled();
});
