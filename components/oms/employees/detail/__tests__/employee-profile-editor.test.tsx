// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getEmployeeProfile, updateOmsEmployee } from '@/lib/api/employees';
import { EmployeeForm } from '../../EmployeeForm';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock('@/hooks/usePermission', () => ({ usePermission: () => ({ can: () => true }) }));
vi.mock('@/lib/api/employees', () => ({
  getEmployeeProfile: vi.fn(),
  updateOmsEmployee: vi.fn(),
}));

const profile = {
  employee: { id: 'profile-id', employeeId: 'EMP-01', firstName: 'Sam', lastName: 'Ali' },
  extras: {
    fields: { gender: 'Male', mobile: '0501234567' },
    lists: { family: [{ id: 'family-id', name: 'Ari', relation: 'Son', gender: 'Male', nationality: 'UAE' }] },
    reviewed: [],
  },
  sections: [],
  documents: [],
  version: 7,
};

function renderEditor(editSection: string) {
  const onSaved = vi.fn();
  render(
    <EmployeeForm
      employeeId="EMP-01"
      mode="edit"
      editSection={editSection}
      onCancel={vi.fn()}
      onSaved={onSaved}
    />,
  );
  return onSaved;
}

describe('Employee profile editor', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(getEmployeeProfile).mockResolvedValue(profile);
    vi.mocked(updateOmsEmployee).mockResolvedValue({ id: 'profile-id', employeeId: 'EMP-01', version: 8 });
  });

  it('sends only the changed field with the profile version', async () => {
    const onSaved = renderEditor('contact');
    const input = await screen.findByLabelText('Personal email');
    fireEvent.change(input, { target: { value: 'sam@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(false));
    expect(updateOmsEmployee).toHaveBeenCalledWith('EMP-01', expect.objectContaining({
      expectedVersion: 7,
      employee: {},
      extras: { fields: { personalEmail: 'sam@example.com' }, lists: {} },
    }));
  });

  it('updates a family entry using its existing item key', async () => {
    renderEditor('family');
    fireEvent.click(await screen.findByRole('button', { name: /^Edit$/ }));
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: 'Ari Ali' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply changes' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(updateOmsEmployee).toHaveBeenCalledWith('EMP-01', expect.objectContaining({
      extras: { fields: {}, lists: { family: [{ itemKey: 'family-id', name: 'Ari Ali' }] } },
    })));
  });

  it('schedules a future update with its reason', async () => {
    const onSaved = renderEditor('personal');
    fireEvent.change(await screen.findByLabelText(/^First Name/), { target: { value: 'Sami' } });
    fireEvent.click(screen.getByText('Effective date and reason'));
    fireEvent.change(screen.getByLabelText('Effective date'), { target: { value: '2099-12-01' } });
    fireEvent.change(screen.getByLabelText('Reason for change'), { target: { value: 'Legal name change' } });
    fireEvent.click(screen.getByRole('button', { name: 'Schedule changes' }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(true));
    expect(updateOmsEmployee).toHaveBeenCalledWith('EMP-01', expect.objectContaining({
      effectiveDate: '2099-12-01',
      reason: 'Legal name change',
      employee: { firstName: 'Sami' },
    }));
  });

  it('keeps the draft visible when the server reports a version conflict', async () => {
    vi.mocked(updateOmsEmployee).mockRejectedValueOnce(Object.assign(new Error('Conflict'), { code: 'VERSION_CONFLICT' }));
    const onSaved = renderEditor('personal');
    const name = await screen.findByLabelText(/^First Name/);
    fireEvent.change(name, { target: { value: 'Sami' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This employee was updated.');
    expect(name).toHaveValue('Sami');
    expect(onSaved).not.toHaveBeenCalled();
  });
});
