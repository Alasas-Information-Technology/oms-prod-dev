// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { getEmployeeProfile } from '@/lib/api/employees';
import { useEmployeeProfile } from '../use-employee-detail';

vi.mock('@/lib/api/employees', () => ({
  getEmployeeProfile: vi.fn(),
  getEmployeeOverview: vi.fn(),
}));

it('only identifies a confirmed missing version and clears the error on retry', async () => {
  const read = vi.mocked(getEmployeeProfile);
  read.mockRejectedValueOnce(Object.assign(new Error('Version 7 not found.'), { status: 404 }))
    .mockRejectedValueOnce(new Error('Network failure'))
    .mockRejectedValueOnce(Object.assign(new Error('Employee not found.'), { status: 404 }));
  const { result } = renderHook(() => useEmployeeProfile('example', 7));
  await waitFor(() => expect(result.current.versionMissing).toBe(true));
  act(() => result.current.reload());
  await waitFor(() => expect(result.current.error).toBe('Network failure'));
  expect(result.current.versionMissing).toBe(false);
  act(() => result.current.reload());
  await waitFor(() => expect(result.current.error).toBe('Employee not found.'));
  expect(result.current.versionMissing).toBe(false);
});
