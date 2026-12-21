// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render as renderWithTestingLibrary, screen, fireEvent, waitFor } from '@testing-library/react';
import { VersionButtonMenu } from '../VersionButtonMenu';
import { EmployeeDetailBanners } from '../EmployeeDetailBanners';
import { TodayTag } from '../TodayTag';
import { OrganizationCard } from '../OrganizationCard';
import { ApprovalRouteCard } from '../ApprovalRouteCard';
import { LeaveBalanceCard } from '../LeaveBalanceCard';
import { AttendanceCard } from '../AttendanceCard';
import { EfficiencyCard } from '../EfficiencyCard';
import { ToDoCard } from '../ToDoCard';
import { EmployeeDetailHeader } from '../EmployeeDetailHeader';
import { EmployeeDetailShell } from '../EmployeeDetailShell';
import type { EmployeeProfile, EmployeeVersionItem } from '@/lib/api/employees';
import type { EmployeeOverviewResponse } from '../types';

function render(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { enabled: false, retry: false } },
  });
  return renderWithTestingLibrary(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

// Mock router / searchParams
const mockPush = vi.fn();
let mockSearchParams = new URLSearchParams();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => '/app/employees/emp-101',
  useSearchParams: () => mockSearchParams,
}));

// Mock PageBar context
vi.mock('@/components/ui/layouts/page-bar-context', () => ({
  PageBarBreadcrumbs: () => null,
  PageBarActions: () => null,
  PageBarProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// Mock permissions
let mockPermissions = [
  'EMPLOYEE_UPDATE',
  'EMPLOYEE_EDIT',
  'EMPLOYEE_HISTORY_VIEW',
  'EMPLOYEE_ROLLBACK',
  'EMPLOYEE_ARCHIVE',
];
vi.mock('@/hooks/usePermission', () => ({
  usePermission: () => ({
    can: (perm: string) => mockPermissions.includes(perm),
    role: 'ADMIN',
  }),
}));

// Mock getEmployeeVersions and other API calls
const mockVersionsList: EmployeeVersionItem[] = [
  {
    version: 4,
    changeType: 'UPDATE',
    reason: 'Promoted to Senior Architect',
    effectiveFrom: '2026-10-30',
    recordedAt: '2026-10-30T10:15:00Z',
    actor: { userId: 'usr-1', fullName: 'Fatima Al Zahra' },
    stateHash: 'hash-4',
    changeCount: 2,
  },
  {
    version: 3,
    changeType: 'UPDATE',
    reason: 'Department transfer',
    effectiveFrom: '2026-06-01',
    recordedAt: '2026-06-01T08:00:00Z',
    actor: { userId: 'usr-2', fullName: 'Tariq Mansoor' },
    stateHash: 'hash-3',
    changeCount: 1,
  },
  {
    version: 2,
    changeType: 'UPDATE',
    reason: 'Contact update',
    effectiveFrom: '2026-02-15',
    recordedAt: '2026-02-15T09:30:00Z',
    actor: { userId: 'usr-3', fullName: 'HR Admin' },
    stateHash: 'hash-2',
    changeCount: 1,
  },
  {
    version: 1,
    changeType: 'CREATE',
    reason: 'Initial employee record creation',
    effectiveFrom: '2025-08-03',
    recordedAt: '2025-08-03T07:00:00Z',
    actor: { userId: 'usr-1', fullName: 'Fatima Al Zahra' },
    stateHash: 'hash-1',
    changeCount: 12,
  },
];

const mockGetEmployeeVersions = vi.fn().mockResolvedValue({
  version: 4,
  items: mockVersionsList,
  total: 4,
  page: 1,
  pageSize: 10,
});

const mockReinstateEmployee = vi.fn().mockResolvedValue({ success: true, version: 5 });
const mockCancelScheduledChange = vi.fn().mockResolvedValue({ success: true });

vi.mock('@/lib/api/employees', async () => {
  const actual = await vi.importActual('@/lib/api/employees');
  return {
    ...actual,
    getEmployeeVersions: (...args: unknown[]) => mockGetEmployeeVersions(...args),
    reinstateEmployee: (...args: unknown[]) => mockReinstateEmployee(...args),
    cancelScheduledChange: (...args: unknown[]) => mockCancelScheduledChange(...args),
  };
});

// Mock detail hooks for EmployeeDetailShell testing
let mockProfileData: EmployeeProfile | null = null;
let mockOverviewData: EmployeeOverviewResponse | null = null;
let mockProfileLoading = false;
let mockVersionMissing = false;
let mockProfileError: string | null = null;
const mockReloadProfile = vi.fn();
const mockReloadOverview = vi.fn();

vi.mock('../use-employee-detail', () => ({
  useEmployeeProfile: () => ({
    profile: mockProfileData,
    loading: mockProfileLoading,
    error: mockProfileError,
    versionMissing: mockVersionMissing,
    reload: mockReloadProfile,
  }),
  useEmployeeOverview: () => ({
    overview: mockOverviewData,
    loading: false,
    error: null,
    reload: mockReloadOverview,
  }),
}));

const sampleProfile: EmployeeProfile = {
  employee: {
    id: 'emp-101',
    employeeId: 'DEMO-EM9-002',
    fullName: 'Suyog Pazhayapurayil Sanjeevan',
    firstName: 'Suyog',
    middleName: 'Pazhayapurayil',
    lastName: 'Sanjeevan',
    status: 'ACTIVE',
    companyName: 'DIEZ Group',
    employmentType: 'PERMANENT',
    dateOfJoin: '2025-08-03',
    currentVersionNo: 4,
  },
  extras: {
    fields: {
      position: 'Software Engineer',
      department: 'ZZ_E2E IT Department',
      workEmail: 'demo.em9.002@example.invalid',
      workLocation: 'Dubai',
    },
    lists: {},
    reviewed: [],
  },
  sections: [{ id: 'personal', complete: true, status: 'complete', missing: [] }],
  documents: [],
  version: 4,
};

const sampleOverview: EmployeeOverviewResponse = {
  employeeId: 'emp-101',
  version: {
    current: 4,
    viewing: 4,
    isCurrent: true,
  },
  archived: null,
  scheduledChanges: [
    {
      id: 'sc-1',
      sectionLabel: 'Grade',
      summary: 'Grade updated from Level 3 to Level 4',
      effectiveFrom: '2026-11-01',
      scheduledBy: 'HR Operations',
      sectionCode: 'assignment',
    },
  ],
  organization: {
    status: 'OK',
    data: {
      path: [{ id: '1', name: 'DIEZ Group' }],
      manager: null,
      self: {
        employeeId: 'emp-101',
        displayName: 'Suyog Pazhayapurayil Sanjeevan',
        initials: 'SS',
        designation: 'Software Engineer',
        photoUrl: null,
        isOutsourced: false,
        vendorName: null,
        canOpen: true,
      },
      peers: { total: 0, items: [] },
      directReports: { total: 0, items: [] },
    },
  },
  approvalRoute: {
    status: 'OK',
    data: {
      routes: [
        {
          processLabel: 'Leave Approval',
          scopeLabel: 'Leave requests',
          steps: [
            {
              order: 1,
              roleLabel: 'Line Manager',
              note: null,
              conditionText: 'Standard approval',
              state: 'RESOLVED',
              approver: {
                employeeId: 'emp-mgr',
                displayName: 'Ahmed Al Mansoori',
                initials: 'AM',
                designation: 'Engineering Manager',
                photoUrl: null,
                isOutsourced: false,
                vendorName: null,
                canOpen: true,
              },
            },
          ],
        },
      ],
    },
  },
  leave: {
    status: 'OK',
    data: {
      balances: [
        { planName: 'Annual Leave', entitled: 30, used: 10, pending: 2, available: 18, unit: 'days' },
      ],
      upcoming: [],
    },
  },
  attendance: {
    status: 'NOT_CONNECTED',
    reason: 'Biometric punch integration is pending.',
  },
  efficiency: {
    status: 'NOT_CONNECTED',
    reason: 'Efficiency metrics are not enabled.',
  },
  activity: {
    status: 'OK',
    data: [],
  },
};

describe('DV7: Versions, View As-Of, Scheduled Changes, and Archive', () => {
  afterEach(() => vi.unstubAllGlobals());
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    mockSearchParams = new URLSearchParams();
    mockPermissions = [
      'EMPLOYEE_UPDATE',
      'EMPLOYEE_EDIT',
      'EMPLOYEE_HISTORY_VIEW',
      'EMPLOYEE_ROLLBACK',
      'EMPLOYEE_ARCHIVE',
    ];
    mockProfileData = { ...sampleProfile };
    mockOverviewData = { ...sampleOverview };
    mockProfileLoading = false;
    mockProfileError = null;
    mockVersionMissing = false;
  });

  // TASK 1: Version Button Menu
  describe('TASK 1 — Version Button Menu', () => {
    it('renders current version trigger with version number and Current indicator', () => {
      render(
        <VersionButtonMenu
          employeeId="emp-101"
          currentVersionNo={4}
          viewingVersionNo={4}
          isCurrentVersion={true}
          canViewHistory={true}
          onSelectVersion={vi.fn()}
        />
      );

      const trigger = screen.getByTestId('version-button-menu-trigger');
      expect(trigger).toBeDefined();
      expect(trigger.textContent).toContain('Version 4');
      expect(trigger.textContent).toContain('Current');
    });

    it('opens dropdown and displays Current, recent 10 versions, and All versions', async () => {
      const handleSelect = vi.fn();
      const handleAllVersions = vi.fn();

      render(
        <VersionButtonMenu
          employeeId="emp-101"
          currentVersionNo={4}
          viewingVersionNo={4}
          isCurrentVersion={true}
          canViewHistory={true}
          defaultOpen={true}
          onSelectVersion={handleSelect}
          onOpenAllVersions={handleAllVersions}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('version-menu-current-item')).toBeDefined();
      });

      // Assert recent versions are rendered with version number, date, and actor
      expect(screen.getByText('Recent versions')).toBeDefined();
      expect(screen.getByText('Version 3')).toBeDefined();
      expect(screen.getByText('Version 2')).toBeDefined();
      expect(screen.getByText(/Tariq Mansoor/i)).toBeDefined();
      expect(screen.getByText(/HR Admin/i)).toBeDefined();

      // All versions item
      const allVersionsItem = screen.getByTestId('version-menu-all-versions-item');
      expect(allVersionsItem).toBeDefined();

      // Clicking version 3 calls onSelectVersion(3)
      const v3Item = screen.getByTestId('version-menu-item-3');
      fireEvent.click(v3Item);
      expect(handleSelect).toHaveBeenCalledWith(3);
    });

    it('clears asOfVersion when Current item is chosen', async () => {
      const handleSelect = vi.fn();

      render(
        <VersionButtonMenu
          employeeId="emp-101"
          currentVersionNo={4}
          viewingVersionNo={2}
          isCurrentVersion={false}
          canViewHistory={true}
          defaultOpen={true}
          onSelectVersion={handleSelect}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('version-menu-current-item')).toBeDefined();
      });

      fireEvent.click(screen.getByTestId('version-menu-current-item'));
      expect(handleSelect).toHaveBeenCalledWith(undefined);
    });

    it('hides dropdown menu for low-privilege users (!canViewHistory)', () => {
      render(
        <VersionButtonMenu
          employeeId="emp-101"
          currentVersionNo={4}
          isCurrentVersion={true}
          canViewHistory={false}
          onSelectVersion={vi.fn()}
        />
      );

      // No dropdown trigger rendered
      expect(screen.queryByTestId('version-button-menu-trigger')).toBeNull();
      // Only static badge
      const staticBadge = screen.getByTestId('version-badge-static');
      expect(staticBadge).toBeDefined();
      expect(staticBadge.textContent).toContain('Version 4');
    });
  });

  // TASK 2: As-Of Mode
  describe('TASK 2 — As-Of Mode & Non-Record Cards', () => {
    it('renders as-of banner with formatted date/time and Return button', () => {
      const handleReturn = vi.fn();
      render(
        <EmployeeDetailBanners
          version={{
            current: 4,
            viewing: 2,
            isCurrent: false,
            asOfDateTime: '2026-10-22T07:05:00Z',
          }}
          onReturnToCurrent={handleReturn}
        />
      );

      const banner = screen.getByTestId('as-of-version-banner');
      expect(banner).toBeDefined();
      // Formatted in Asia/Dubai (UTC+4): 22 Oct 2026, 11:05
      expect(banner.textContent).toContain('Viewing version 2');
      expect(banner.textContent).toContain('22 Oct 2026, 11:05');
      expect(banner.textContent).toContain('Read-only');

      const returnBtn = screen.getByTestId('return-to-current-btn');
      fireEvent.click(returnBtn);
      expect(handleReturn).toHaveBeenCalledTimes(1);
    });

    it('renders TodayTag with accessible tooltip on all 5 non-record cards when isAsOf is true', () => {
      // 1. OrganizationCard
      const { unmount: unmountOrg } = render(
        <OrganizationCard
          envelope={sampleOverview.organization as any}
          employeeId="emp-101"
          isAsOf={true}
        />
      );
      expect(screen.getByTestId('today-tag')).toBeDefined();
      expect(screen.getByText('Today')).toBeDefined();
      unmountOrg();

      // 2. ApprovalRouteCard
      const { unmount: unmountAppr } = render(
        <ApprovalRouteCard
          envelope={sampleOverview.approvalRoute as any}
          employeeId="emp-101"
          isAsOf={true}
        />
      );
      expect(screen.getByTestId('today-tag')).toBeDefined();
      unmountAppr();

      // 3. LeaveBalanceCard
      const { unmount: unmountLeave } = render(
        <LeaveBalanceCard
          envelope={sampleOverview.leave as any}
          employeeId="emp-101"
          isAsOf={true}
        />
      );
      expect(screen.getByTestId('today-tag')).toBeDefined();
      unmountLeave();

      // 4. AttendanceCard
      const { unmount: unmountAtt } = render(
        <AttendanceCard
          envelope={sampleOverview.attendance as any}
          isAsOf={true}
        />
      );
      expect(screen.getByTestId('today-tag')).toBeDefined();
      unmountAtt();

      // 5. EfficiencyCard
      const { unmount: unmountEff } = render(
        <EfficiencyCard
          envelope={sampleOverview.efficiency as any}
          isAsOf={true}
        />
      );
      expect(screen.getByTestId('today-tag')).toBeDefined();
      unmountEff();
    });

    it('omits Edit employee and action buttons in Header when isAsOf is active', () => {
      render(
        <EmployeeDetailHeader
          profile={sampleProfile}
          overview={{
            ...sampleOverview,
            version: { current: 4, viewing: 2, isCurrent: false },
          }}
          canEdit={false} // In as-of mode, canEdit is false
          canArchive={false}
          canRollback={false}
        />
      );

      // Edit employee button must be absent
      expect(screen.queryByText('Edit employee')).toBeNull();
    });
  });

  // TASK 3: Scheduled Changes
  describe('TASK 3 — Scheduled Changes Chips & Popover', () => {
    it('renders scheduled change chip under the header and opens popover', () => {
      render(
        <EmployeeDetailBanners
          scheduledChanges={sampleOverview.scheduledChanges}
          canEdit={true}
        />
      );

      const chip = screen.getByTestId('scheduled-change-chip-sc-1');
      expect(chip).toBeDefined();
      expect(chip.textContent).toContain('Grade changes on 1 Nov 2026');

      fireEvent.click(chip);

      const popover = screen.getByTestId('scheduled-change-popover-sc-1');
      expect(popover).toBeDefined();
      expect(popover.textContent).toContain('Grade updated from Level 3 to Level 4');
      expect(popover.textContent).toContain('Scheduled by: HR Operations');
      expect(popover.textContent).toContain('Effective: 1 Nov 2026');
    });

    it('allows cancelling scheduled change when permitted', async () => {
      const handleCancel = vi.fn();
      render(
        <EmployeeDetailBanners
          scheduledChanges={sampleOverview.scheduledChanges}
          canEdit={true}
          onCancelScheduledChange={handleCancel}
        />
      );

      // Open popover
      fireEvent.click(screen.getByTestId('scheduled-change-chip-sc-1'));

      const cancelBtn = screen.getByTestId('cancel-scheduled-change-sc-1');
      expect(cancelBtn).toBeDefined();

      fireEvent.click(cancelBtn);
      expect(handleCancel).toHaveBeenCalledWith(sampleOverview.scheduledChanges[0]);
    });

    it('omits cancel button in as-of mode or when not permitted', () => {
      render(
        <EmployeeDetailBanners
          version={{ current: 4, viewing: 2, isCurrent: false }}
          scheduledChanges={sampleOverview.scheduledChanges}
          canEdit={false} // not permitted in as-of mode
        />
      );

      fireEvent.click(screen.getByTestId('scheduled-change-chip-sc-1'));
      expect(screen.queryByTestId('cancel-scheduled-change-sc-1')).toBeNull();
    });
  });

  // TASK 4: Archived & Reinstate
  describe('TASK 4 — Archived Mode & Reinstate Confirmation', () => {
    it('renders Archived banner with date and reason', () => {
      render(
        <EmployeeDetailBanners
          archived={{
            on: '2026-10-12',
            byName: 'Admin',
            reason: 'Resigned voluntarily',
          }}
          canRollback={false}
        />
      );

      const banner = screen.getByTestId('archived-record-banner');
      expect(banner).toBeDefined();
      expect(banner.textContent).toContain('Archived on 12 Oct 2026');
      expect(banner.textContent).toContain('Resigned voluntarily');
      // No reinstate button for users without EMPLOYEE_ROLLBACK
      expect(screen.queryByTestId('reinstate-record-btn')).toBeNull();
    });

    it('renders Reinstate button and opens confirmation dialog when EMPLOYEE_ROLLBACK is granted', async () => {
      const handleConfirmReinstate = vi.fn();
      render(
        <EmployeeDetailBanners
          archived={{
            on: '2026-10-12',
            byName: 'Admin',
            reason: 'Resigned',
          }}
          canRollback={true}
          onConfirmReinstate={handleConfirmReinstate}
        />
      );

      const reinstateBtn = screen.getByTestId('reinstate-record-btn');
      expect(reinstateBtn).toBeDefined();

      // Click Reinstate opens Dialog
      fireEvent.click(reinstateBtn);

      expect(screen.getByText('Reinstate employee record')).toBeDefined();
      expect(screen.getByPlaceholderText(/Return from sabbatical/i)).toBeDefined();

      const reasonInput = screen.getByPlaceholderText(/Return from sabbatical/i);
      fireEvent.change(reasonInput, { target: { value: 'Contract extension agreed' } });

      const confirmBtn = screen.getByTestId('confirm-reinstate-button');
      fireEvent.click(confirmBtn);

      expect(handleConfirmReinstate).toHaveBeenCalledWith('Contract extension agreed');
    });
  });

  // TASK 5: Deep Links & Unknown Version
  describe('TASK 5 — Deep Links & Unknown Version Error', () => {
    it('offers a retry without claiming the version is missing on a network error', () => {
      mockSearchParams = new URLSearchParams('asOfVersion=2');
      mockProfileData = null;
      mockProfileError = 'Network unavailable';
      render(<EmployeeDetailShell id="example" />);
      expect(screen.queryByTestId('version-not-found-alert')).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
      expect(mockReloadProfile).toHaveBeenCalled();
      expect(mockReloadOverview).toHaveBeenCalled();
    });

    it('displays dedicated "Version N not found" alert when ?asOfVersion=999 does not exist', () => {
      mockSearchParams = new URLSearchParams('asOfVersion=999');
      mockVersionMissing = true;
      mockProfileError = 'Employee profile version 999 was not found.';
      mockProfileData = null;

      render(<EmployeeDetailShell id="emp-101" />);

      const alert = screen.getByTestId('version-not-found-alert');
      expect(alert).toBeDefined();
      expect(alert.textContent).toContain('Version 999 not found');
      expect(alert.textContent).toContain('The requested historical version does not exist');

      const returnBtn = screen.getByTestId('return-to-current-btn');
      expect(returnBtn).toBeDefined();

      fireEvent.click(returnBtn);
      // router.push is called removing ?asOfVersion
      expect(mockPush).toHaveBeenCalledWith('/app/employees/emp-101?');
    });
  });
});
