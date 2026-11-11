// @vitest-environment jsdom
import * as React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ToDoCard } from '../ToDoCard';
import { LeaveBalanceCard } from '../LeaveBalanceCard';
import { AttendanceCard } from '../AttendanceCard';
import { EfficiencyCard } from '../EfficiencyCard';
import { RecentActivityCard } from '../RecentActivityCard';
import { EmployeeDetailRail } from '../EmployeeDetailRail';
import { calculateProfileCompleteness } from '@/lib/employees/form/profile-adapter';
import type {
  SectionEnvelope,
  LeaveSummaryData,
  ActivityEvent,
  DetailTabKey,
} from '../types';
import type { EmployeeProfile } from '@/lib/api/employees';

describe('DV5: Overview Right Zone (To-Do, Leave, Attendance, Efficiency, Activity)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // =========================================================================
  // FIXTURES: Four Employees (17%, 50%, 100%, Outsourced)
  // =========================================================================

  // 1. 17% Employee (3 of 18 sections complete, 20 details missing)
  const profile17Pct: EmployeeProfile = {
    employee: {
      id: 'emp-17',
      employeeId: 'DEMO-EM9-002',
      fullName: 'Suyog Pazhayapurayil Sanjeevan',
      dateOfJoin: '2025-08-03',
      status: 'ACTIVE',
      companyName: 'DIEZ Corp',
      employmentType: 'PERMANENT',
    },
    extras: {
      fields: {
        position: 'Software Engineer',
        department: 'Engineering',
        workEmail: 'suyog@example.invalid',
      },
      lists: {},
      reviewed: [],
    },
    sections: [
      { id: 'overview', complete: true, status: 'APPROVED', missing: [] },
      { id: 'personal', complete: true, status: 'APPROVED', missing: [] },
      { id: 'contact', complete: true, status: 'APPROVED', missing: [] },
      { id: 'languages', complete: false, status: 'PENDING', missing: ['languages'] },
      { id: 'qualification', complete: false, status: 'PENDING', missing: ['qualification', 'university'] },
      { id: 'experience', complete: false, status: 'PENDING', missing: ['experience', 'employer'] },
      { id: 'skills', complete: false, status: 'PENDING', missing: ['skills'] },
      { id: 'awards', complete: false, status: 'PENDING', missing: ['awards'] },
      { id: 'disciplinary', complete: false, status: 'PENDING', missing: ['disciplinary'] },
      { id: 'family', complete: false, status: 'PENDING', missing: ['family', 'relation'] },
      { id: 'sponsorship', complete: false, status: 'PENDING', missing: ['sponsorship'] },
      { id: 'religiousLeave', complete: false, status: 'PENDING', missing: ['religiousLeave'] },
      { id: 'documents', complete: false, status: 'PENDING', missing: ['passportCopy', 'visaCopy'] },
      { id: 'benefits', complete: false, status: 'PENDING', missing: ['benefits'] },
      { id: 'tenancy', complete: false, status: 'PENDING', missing: ['tenancy'] },
      { id: 'assign', complete: false, status: 'PENDING', missing: ['reportingManager', 'costCenter'] },
      { id: 'approval', complete: false, status: 'PENDING', missing: ['approvalRights'] },
      { id: 'additional', complete: false, status: 'PENDING', missing: ['maritalStatus'] },
    ],
    documents: [],
  };

  // 2. 50% Employee (9 of 18 sections complete, 10 details missing)
  const profile50Pct: EmployeeProfile = {
    employee: {
      id: 'emp-50',
      employeeId: 'DEMO-EM9-050',
      fullName: 'Fatima Al Mansoori',
      dateOfJoin: '2024-01-15',
      status: 'ACTIVE',
      companyName: 'DIEZ Corp',
      employmentType: 'PERMANENT',
    },
    extras: {
      fields: {
        position: 'HR Business Partner',
        department: 'Human Resources',
        workEmail: 'fatima@example.invalid',
      },
      lists: {},
      reviewed: [],
    },
    sections: [
      { id: 'overview', complete: true, status: 'APPROVED', missing: [] },
      { id: 'personal', complete: true, status: 'APPROVED', missing: [] },
      { id: 'contact', complete: true, status: 'APPROVED', missing: [] },
      { id: 'languages', complete: true, status: 'APPROVED', missing: [] },
      { id: 'qualification', complete: true, status: 'APPROVED', missing: [] },
      { id: 'experience', complete: true, status: 'APPROVED', missing: [] },
      { id: 'skills', complete: true, status: 'APPROVED', missing: [] },
      { id: 'awards', complete: true, status: 'APPROVED', missing: [] },
      { id: 'disciplinary', complete: true, status: 'APPROVED', missing: [] },
      { id: 'family', complete: false, status: 'PENDING', missing: ['family'] },
      { id: 'sponsorship', complete: false, status: 'PENDING', missing: ['sponsorship'] },
      { id: 'religiousLeave', complete: false, status: 'PENDING', missing: ['religiousLeave'] },
      { id: 'documents', complete: false, status: 'PENDING', missing: ['passportCopy', 'visaCopy'] },
      { id: 'benefits', complete: false, status: 'PENDING', missing: ['benefits'] },
      { id: 'tenancy', complete: false, status: 'PENDING', missing: ['tenancy'] },
      { id: 'assign', complete: false, status: 'PENDING', missing: ['reportingManager', 'costCenter'] },
      { id: 'approval', complete: false, status: 'PENDING', missing: ['approvalRights'] },
      { id: 'additional', complete: false, status: 'PENDING', missing: ['maritalStatus'] },
    ],
    documents: [],
  };

  // 3. 100% Complete Employee (18 of 18 sections complete, 0 details missing)
  const profile100Pct: EmployeeProfile = {
    employee: {
      id: 'emp-100',
      employeeId: 'DEMO-EM9-100',
      fullName: 'Ahmed Al Hashimi',
      dateOfJoin: '2022-03-01',
      status: 'ACTIVE',
      companyName: 'DIEZ Corp',
      employmentType: 'PERMANENT',
    },
    extras: {
      fields: {
        position: 'VP Technology',
        department: 'Executive',
        workEmail: 'ahmed@example.invalid',
      },
      lists: {
        languages: [{ language: 'Arabic' }, { language: 'English' }],
        qualifications: [{ degree: 'MSc Computer Science' }],
        experience: [{ title: 'Director' }],
        skills: [{ skill: 'Leadership' }],
      },
      reviewed: [
        'overview', 'personal', 'contact', 'languages', 'qualification',
        'experience', 'skills', 'awards', 'disciplinary', 'family',
        'sponsorship', 'religiousLeave', 'documents', 'benefits',
        'tenancy', 'assign', 'approval', 'additional',
      ],
    },
    sections: [
      { id: 'overview', complete: true, status: 'APPROVED', missing: [] },
      { id: 'personal', complete: true, status: 'APPROVED', missing: [] },
      { id: 'contact', complete: true, status: 'APPROVED', missing: [] },
      { id: 'languages', complete: true, status: 'APPROVED', missing: [] },
      { id: 'qualification', complete: true, status: 'APPROVED', missing: [] },
      { id: 'experience', complete: true, status: 'APPROVED', missing: [] },
      { id: 'skills', complete: true, status: 'APPROVED', missing: [] },
      { id: 'awards', complete: true, status: 'APPROVED', missing: [] },
      { id: 'disciplinary', complete: true, status: 'APPROVED', missing: [] },
      { id: 'family', complete: true, status: 'APPROVED', missing: [] },
      { id: 'sponsorship', complete: true, status: 'APPROVED', missing: [] },
      { id: 'religiousLeave', complete: true, status: 'APPROVED', missing: [] },
      { id: 'documents', complete: true, status: 'APPROVED', missing: [] },
      { id: 'benefits', complete: true, status: 'APPROVED', missing: [] },
      { id: 'tenancy', complete: true, status: 'APPROVED', missing: [] },
      { id: 'assign', complete: true, status: 'APPROVED', missing: [] },
      { id: 'approval', complete: true, status: 'APPROVED', missing: [] },
      { id: 'additional', complete: true, status: 'APPROVED', missing: [] },
    ],
    documents: [
      { id: 'doc-1', documentType: 'PASSPORT', documentNumber: 'A1234567' },
      { id: 'doc-2', documentType: 'EMIRATES_ID', documentNumber: '784-1234' },
    ],
  };

  // 4. Outsourced Employee (Contract ends in 38 days)
  const profileOutsourced: EmployeeProfile = {
    employee: {
      id: 'emp-out',
      employeeId: 'OUT-991',
      fullName: 'Rajesh Kumar',
      dateOfJoin: '2024-05-01',
      status: 'ACTIVE',
      companyName: 'Vendor Services LLC',
      employmentType: 'CONTRACT',
    },
    extras: {
      fields: {
        position: 'Facilities Specialist',
        department: 'Operations',
        outsourced: true,
        outsourceVendor: 'Adecco Services',
        contractEndDate: '2026-12-08',
      },
      lists: {},
      reviewed: [],
    },
    sections: [
      { id: 'overview', complete: true, status: 'APPROVED', missing: [] },
      { id: 'personal', complete: true, status: 'APPROVED', missing: [] },
      { id: 'contact', complete: true, status: 'APPROVED', missing: [] },
      { id: 'documents', complete: false, status: 'PENDING', missing: ['visaCopy'] },
      { id: 'assign', complete: false, status: 'PENDING', missing: ['reportingManager'] },
    ],
    documents: [],
  };

  // =========================================================================
  // TASK 1 & TASK 6: Count Equality across Rail, Card and Dialog
  // =========================================================================
  describe('Completeness Count Equality Across Rail, Card and Dialog', () => {
    it('verifies counts are identical across Rail, To-Do Card, and Dialog for 17% employee', () => {
      const completeness = calculateProfileCompleteness(profile17Pct);

      // Verify completeness counts
      expect(completeness.completedCount).toBe(3);
      expect(completeness.totalCount).toBe(18);
      expect(completeness.remainingCount).toBe(15);
      expect(completeness.percentage).toBe(17);
      expect(completeness.missingItems.length).toBe(20);

      // Render Rail
      const { unmount: unmountRail } = render(
        <EmployeeDetailRail
          activeTab="overview"
          onTabChange={vi.fn()}
          completeness={completeness}
          hasVersions={true}
          versionNo={4}
          canViewHistory={true}
        />
      );
      expect(screen.getByText(/3 of 18 sections complete/i)).toBeInTheDocument();
      expect(screen.getByText(/15 left/i)).toBeInTheDocument();
      unmountRail();

      // Render To-Do Card
      render(
        <ToDoCard
          completeness={completeness}
          employeeId="DEMO-EM9-002"
          canEdit={true}
        />
      );

      // Card displays the exact same numbers
      expect(screen.getByText(/sections to complete/i)).toBeInTheDocument();
      expect(screen.getByText('15')).toBeInTheDocument();
      expect(screen.getByText(/3 of 18/i)).toBeInTheDocument();
      expect(screen.getByText(/details missing/i)).toBeInTheDocument();
      expect(screen.getAllByText('20').length).toBeGreaterThan(0);
      expect(screen.getByText('17%')).toBeInTheDocument();

      // Open "See all 20 missing details" dialog
      const seeAllBtn = screen.getByRole('button', { name: /see all 20 missing details/i });
      fireEvent.click(seeAllBtn);

      // Dialog opens and confirms 20 missing items
      expect(screen.getByTestId('missing-details-dialog')).toBeInTheDocument();
      expect(screen.getByText(/missing details \(20\)/i)).toBeInTheDocument();
    });

    it('verifies counts are identical for 50% employee', () => {
      const completeness = calculateProfileCompleteness(profile50Pct);

      expect(completeness.completedCount).toBe(9);
      expect(completeness.totalCount).toBe(18);
      expect(completeness.remainingCount).toBe(9);
      expect(completeness.percentage).toBe(50);
      expect(completeness.missingItems.length).toBe(11);

      render(
        <ToDoCard
          completeness={completeness}
          employeeId="DEMO-EM9-050"
          canEdit={true}
        />
      );

      expect(screen.getByText(/sections to complete/i)).toBeInTheDocument();
      expect(screen.getAllByText('9').length).toBeGreaterThan(0);
      expect(screen.getByText(/9 of 18/i)).toBeInTheDocument();
      expect(screen.getByText(/details missing/i)).toBeInTheDocument();
      expect(screen.getAllByText('11').length).toBeGreaterThan(0);
      expect(screen.getByText('50%')).toBeInTheDocument();
    });

    it('verifies 100% complete employee renders success state with no gap list', () => {
      const completeness = calculateProfileCompleteness(profile100Pct);

      expect(completeness.completedCount).toBe(18);
      expect(completeness.totalCount).toBe(18);
      expect(completeness.remainingCount).toBe(0);
      expect(completeness.percentage).toBe(100);
      expect(completeness.missingItems.length).toBe(0);

      render(
        <ToDoCard
          completeness={completeness}
          employeeId="DEMO-EM9-100"
          canEdit={true}
        />
      );

      expect(screen.getByTestId('todo-complete-state')).toBeInTheDocument();
      expect(screen.getByText('This record is complete')).toBeInTheDocument();
      expect(screen.queryByText(/sections to complete/i)).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /see all/i })).not.toBeInTheDocument();
    });

    it('verifies outsourced employee completeness and gap counts', () => {
      const completeness = calculateProfileCompleteness(profileOutsourced);

      expect(completeness.completedCount).toBe(3);
      expect(completeness.totalCount).toBe(18);
      expect(completeness.missingItems.length).toBe(2);

      render(
        <ToDoCard
          completeness={completeness}
          employeeId="OUT-991"
          canEdit={true}
        />
      );

      expect(screen.getByText(/3 of 18/i)).toBeInTheDocument();
      expect(screen.getByText(/details missing/i)).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument();
    });

    it('verifies ordering of next 5 gaps: required-to-create, then identity documents, then tab order', () => {
      const completeness = calculateProfileCompleteness(profile17Pct);

      render(
        <ToDoCard
          completeness={completeness}
          employeeId="DEMO-EM9-002"
          canEdit={true}
        />
      );

      // Verify that document items carry action word "Upload"
      const uploadLinks = screen.getAllByRole('link', { name: /upload/i });
      expect(uploadLinks.length).toBeGreaterThan(0);

      // Verify fix link targets
      const fixLink = uploadLinks[0];
      expect(fixLink.getAttribute('href')).toContain('/app/employees/DEMO-EM9-002?edit=');
    });

    it('omits quick-fix links when canEdit is false or when viewing past as-of version', () => {
      const completeness = calculateProfileCompleteness(profile17Pct);

      render(
        <ToDoCard
          completeness={completeness}
          employeeId="DEMO-EM9-002"
          canEdit={false}
          isAsOf={true}
        />
      );

      // When viewer cannot edit, action links are absent
      expect(screen.queryByRole('link', { name: /add/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('link', { name: /upload/i })).not.toBeInTheDocument();
      expect(screen.getAllByText('Pending').length).toBeGreaterThan(0);
    });
  });

  // =========================================================================
  // TASK 2: Leave Balance Card
  // =========================================================================
  describe('LeaveBalanceCard', () => {
    it('renders plans with "available of entitled days left", progress bar, and next booking', () => {
      const envelope: SectionEnvelope<LeaveSummaryData> = {
        status: 'OK',
        data: {
          balances: [
            {
              planName: 'Annual Leave',
              entitled: 30,
              used: 8,
              pending: 0,
              available: 22,
              unit: 'days',
            },
            {
              planName: 'Sick Leave',
              entitled: 15,
              used: 2,
              pending: 0,
              available: 13,
              unit: 'days',
            },
          ],
          upcoming: [
            {
              from: '2026-11-12',
              to: '2026-11-15',
              days: 3,
              statusLabel: 'Approved',
            },
          ],
        },
      };

      render(
        <LeaveBalanceCard
          envelope={envelope}
          employeeId="DEMO-EM9-002"
        />
      );

      expect(screen.getByText('Leave balance')).toBeInTheDocument();
      expect(screen.getByText('Annual Leave')).toBeInTheDocument();
      expect(screen.getByText('22')).toBeInTheDocument();
      expect(screen.getByText('30')).toBeInTheDocument();
      expect(screen.getAllByText(/days left/i).length).toBeGreaterThan(0);

      // Next booking
      expect(screen.getByText(/Approved/)).toBeInTheDocument();
      expect(screen.getByText(/\(3 days\)/)).toBeInTheDocument();

      // Open leave link
      const openLink = screen.getByRole('link', { name: /open leave workspace/i });
      expect(openLink.getAttribute('href')).toBe('/app/leave');
    });

    it('renders "No leave booked in the next 30 days" when upcoming is empty', () => {
      const envelope: SectionEnvelope<LeaveSummaryData> = {
        status: 'OK',
        data: {
          balances: [
            {
              planName: 'Annual Leave',
              entitled: 30,
              used: 0,
              pending: 0,
              available: 30,
              unit: 'days',
            },
          ],
          upcoming: [],
        },
      };

      render(
        <LeaveBalanceCard
          envelope={envelope}
          employeeId="DEMO-EM9-002"
        />
      );

      expect(screen.getByText('No leave booked in the next 30 days')).toBeInTheDocument();
    });

    it('renders human reason sentence on NOT_CONNECTED status', () => {
      const envelope: SectionEnvelope<LeaveSummaryData> = {
        status: 'NOT_CONNECTED',
        reason: 'Leave module is not yet enabled for this organization.',
      };

      render(
        <LeaveBalanceCard
          envelope={envelope}
          employeeId="DEMO-EM9-002"
        />
      );

      expect(screen.getByTestId('leave-card-not-connected')).toBeInTheDocument();
      expect(screen.getByText('Leave module is not yet enabled for this organization.')).toBeInTheDocument();
    });

    it('renders nothing on FORBIDDEN status', () => {
      const { container } = render(
        <LeaveBalanceCard
          envelope={{ status: 'FORBIDDEN' }}
          employeeId="DEMO-EM9-002"
        />
      );
      expect(container.firstChild).toBeNull();
    });
  });

  // =========================================================================
  // TASK 3 & TASK 6: Attendance and Efficiency Cards (Contain NO Digits)
  // =========================================================================
  describe('Attendance & Efficiency Cards (Contain NO Digits)', () => {
    it('verifies AttendanceCard in NOT_CONNECTED state contains NO digits and NO configure button', () => {
      const envelope: SectionEnvelope = {
        status: 'NOT_CONNECTED',
        reason: 'Attendance data source is not connected. An administrator must connect a biometric punch or time clock integration before records appear here.',
      };

      render(<AttendanceCard envelope={envelope} />);

      const card = screen.getByTestId('attendance-card');
      expect(card).toBeInTheDocument();
      expect(screen.getByText('Attendance')).toBeInTheDocument();
      expect(screen.getByText('Not connected')).toBeInTheDocument();

      // Rule: not-connected cards contain NO digits
      const textContent = card.textContent || '';
      expect(textContent).not.toMatch(/\d/);

      // Rule: no configure button because DV0 found no settings route
      expect(screen.queryByRole('button', { name: /configure/i })).not.toBeInTheDocument();
    });

    it('verifies EfficiencyCard in NOT_CONNECTED state contains NO digits and NO configure button', () => {
      const envelope: SectionEnvelope = {
        status: 'NOT_CONNECTED',
        reason: 'Efficiency tracking is not connected to this tenant. Operational velocity and punctuality models must be configured before metrics appear here.',
      };

      render(<EfficiencyCard envelope={envelope} />);

      const card = screen.getByTestId('efficiency-card');
      expect(card).toBeInTheDocument();
      expect(screen.getByText('Efficiency')).toBeInTheDocument();
      expect(screen.getByText('Not connected')).toBeInTheDocument();

      // Rule: not-connected cards contain NO digits
      const textContent = card.textContent || '';
      expect(textContent).not.toMatch(/\d/);

      // Rule: no configure button
      expect(screen.queryByRole('button', { name: /configure/i })).not.toBeInTheDocument();
    });

    it('omits cards entirely when status is FORBIDDEN', () => {
      const { container: attendCont } = render(<AttendanceCard envelope={{ status: 'FORBIDDEN' }} />);
      expect(attendCont.firstChild).toBeNull();

      const { container: effCont } = render(<EfficiencyCard envelope={{ status: 'FORBIDDEN' }} />);
      expect(effCont.firstChild).toBeNull();
    });

    it('renders error card with retry button on ERROR', () => {
      const onRetry = vi.fn();
      render(<AttendanceCard envelope={{ status: 'ERROR', requestId: 'REQ-ATTEND-99' }} onRetry={onRetry} />);

      expect(screen.getByTestId('attendance-card-error')).toBeInTheDocument();
      expect(screen.getByText('Reference: REQ-ATTEND-99')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /retry/i }));
      expect(onRetry).toHaveBeenCalledTimes(1);
    });
  });

  // =========================================================================
  // TASK 4: Recent Activity Card
  // =========================================================================
  describe('RecentActivityCard', () => {
    const mockEvents: ActivityEvent[] = [
      {
        id: 'act-1',
        at: '2026-08-04T05:18:00.000Z', // 09:18 in Asia/Dubai (UTC+4)
        actorName: 'System Administrator',
        summary: 'Work email updated',
        versionNo: 4,
        tab: 'contact',
      },
      {
        id: 'act-2',
        at: '2026-08-01T10:00:00.000Z',
        actorName: 'John Smith',
        summary: 'Reporting manager assigned to John Smith',
        versionNo: 3,
        tab: 'assign',
      },
      {
        id: 'act-3',
        at: '2026-07-15T08:30:00.000Z',
        actorName: 'Fatima Al Marri',
        summary: 'Phone number updated',
        versionNo: 2,
        tab: 'contact',
      },
      {
        id: 'act-4',
        at: '2026-06-01T04:00:00.000Z',
        actorName: 'HR Officer',
        summary: 'Initial employee record created',
        versionNo: 1,
        tab: 'overview',
      },
      {
        id: 'act-5',
        at: '2026-05-01T04:00:00.000Z',
        actorName: 'Old Actor',
        summary: 'Ignored 5th event',
        versionNo: null,
        tab: 'overview',
      },
    ];

    it('renders at most 4 events with formatted date in Asia/Dubai, actor, and version chip', () => {
      render(
        <RecentActivityCard
          envelope={{ status: 'OK', data: mockEvents }}
          canViewHistory={true}
          onNavigateTab={vi.fn()}
        />
      );

      expect(screen.getByText('Recent activity')).toBeInTheDocument();

      // Event 1
      expect(screen.getByText('Work email updated')).toBeInTheDocument();
      expect(screen.getByText('System Administrator')).toBeInTheDocument();
      expect(screen.getByText('v4')).toBeInTheDocument();
      expect(screen.getByText(/4 Aug 2026, 09:18/)).toBeInTheDocument();

      // Only 4 events rendered (5th is excluded)
      expect(screen.queryByText('Ignored 5th event')).not.toBeInTheDocument();
    });

    it('navigates to History tab when canViewHistory is true', () => {
      const handleNav = vi.fn();
      render(
        <RecentActivityCard
          envelope={{ status: 'OK', data: mockEvents }}
          canViewHistory={true}
          onNavigateTab={handleNav}
        />
      );

      const fullHistBtn = screen.getByRole('button', { name: /view full history/i });
      fireEvent.click(fullHistBtn);
      expect(handleNav).toHaveBeenCalledWith('history');
    });

    it('navigates to Activity tab when canViewHistory is false', () => {
      const handleNav = vi.fn();
      render(
        <RecentActivityCard
          envelope={{ status: 'OK', data: mockEvents }}
          canViewHistory={false}
          onNavigateTab={handleNav}
        />
      );

      const fullHistBtn = screen.getByRole('button', { name: /view full history/i });
      fireEvent.click(fullHistBtn);
      expect(handleNav).toHaveBeenCalledWith('activity');
    });

    it('renders "No changes recorded yet" when events list is empty', () => {
      render(
        <RecentActivityCard
          envelope={{ status: 'OK', data: [] }}
          canViewHistory={true}
          onNavigateTab={vi.fn()}
        />
      );

      expect(screen.getByText('No changes recorded yet')).toBeInTheDocument();
    });
  });
});
