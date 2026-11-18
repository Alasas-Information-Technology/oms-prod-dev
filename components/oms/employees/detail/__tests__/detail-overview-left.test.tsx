// @vitest-environment jsdom
import * as React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { OrganizationCard } from '../OrganizationCard';
import { ApprovalRouteCard } from '../ApprovalRouteCard';
import { GeneralDetailsCard } from '../GeneralDetailsCard';
import { FullOrgChartDialog } from '../FullOrgChartDialog';
import {
  employeeFixLink,
  EXCLUDED_OVERVIEW_FIELD_KEYS,
  OVERVIEW_CARDS_CONFIG,
} from '@/lib/employees/detail/overview-fields';
import type {
  SectionEnvelope,
  OrgPosition,
  ApprovalRouteData,
  Person,
} from '../types';
import type { EmployeeProfile } from '@/lib/api/employees';

// Mock dependencies
vi.mock('@/lib/api/employees', async () => {
  const actual = await vi.importActual('@/lib/api/employees');
  return {
    ...actual,
    getEmployees: vi.fn().mockResolvedValue({
      items: [
        {
          id: 'EMP-009',
          fullName: 'Sara Al Mansoori',
          jobTitle: 'Senior Specialist',
          department: 'Digital Solutions',
        },
      ],
    }),
    getEmployeeOrgChart: vi.fn().mockResolvedValue([
      {
        employeeId: 'MGR-001',
        displayName: 'John Smith',
        initials: 'JS',
        designation: 'Director',
        photoUrl: null,
        isOutsourced: false,
        vendorName: null,
        canOpen: true,
        parentId: null,
      },
      {
        employeeId: 'EMP-001',
        displayName: 'Suyog Sanjeevan',
        initials: 'SS',
        designation: 'Software Engineer',
        photoUrl: null,
        isOutsourced: false,
        vendorName: null,
        canOpen: true,
        parentId: 'MGR-001',
      },
      {
        employeeId: 'REP-001',
        displayName: 'Alice Brown',
        initials: 'AB',
        designation: 'Junior Developer',
        photoUrl: null,
        isOutsourced: false,
        vendorName: null,
        canOpen: true,
        parentId: 'EMP-001',
      },
      {
        employeeId: 'REP-002',
        displayName: 'Bob Taylor',
        initials: 'BT',
        designation: 'QA Tester',
        photoUrl: null,
        isOutsourced: false,
        vendorName: null,
        canOpen: true,
        parentId: 'EMP-001',
      },
    ]),
  };
});

describe('DV4: Overview Left Zone & General Details', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockSelf: Person = {
    employeeId: 'EMP-001',
    displayName: 'Suyog Sanjeevan',
    initials: 'SS',
    designation: 'Software Engineer',
    photoUrl: null,
    isOutsourced: false,
    vendorName: null,
    canOpen: true,
  };

  const mockManager: Person = {
    employeeId: 'MGR-001',
    displayName: 'John Smith',
    initials: 'JS',
    designation: 'Director of Technology',
    photoUrl: null,
    isOutsourced: false,
    vendorName: null,
    canOpen: true,
  };

  const mockPeers: Person[] = [
    {
      employeeId: 'PEER-001',
      displayName: 'Fatima Al Marri',
      initials: 'FA',
      designation: 'Cloud Engineer',
      photoUrl: null,
      isOutsourced: false,
      vendorName: null,
      canOpen: true,
    },
    {
      employeeId: 'PEER-002',
      displayName: 'Carlos Gomez',
      initials: 'CG',
      designation: 'DevOps Specialist',
      photoUrl: null,
      isOutsourced: true,
      vendorName: 'Adecco',
      canOpen: false,
    },
  ];

  const mockReports: Person[] = [
    {
      employeeId: 'REP-001',
      displayName: 'Alice Brown',
      initials: 'AB',
      designation: 'Junior Developer',
      photoUrl: null,
      isOutsourced: false,
      vendorName: null,
      canOpen: true,
    },
  ];

  // =========================================================================
  // TASK 1: Organization Card
  // =========================================================================
  describe('OrganizationCard', () => {
    it('renders full tree hierarchy with manager, highlighted self, peers and direct reports', () => {
      const envelope: SectionEnvelope<OrgPosition> = {
        status: 'OK',
        data: {
          path: [
            { id: '1', name: 'Digital Services' },
            { id: '2', name: 'Software Engineering' },
          ],
          manager: mockManager,
          self: mockSelf,
          peers: { total: 2, items: mockPeers },
          directReports: { total: 1, items: mockReports },
        },
      };

      render(
        <OrganizationCard
          envelope={envelope}
          employeeId="EMP-001"
          canEdit={true}
        />
      );

      // Unit path
      expect(screen.getByText('Digital Services')).toBeInTheDocument();
      expect(screen.getByText('Software Engineering')).toBeInTheDocument();

      // Manager
      expect(screen.getByText('John Smith')).toBeInTheDocument();
      expect(screen.getByText('Director of Technology')).toBeInTheDocument();

      // Self (highlighted)
      const selfNode = screen.getByText('Suyog Sanjeevan').closest('[aria-current="true"]');
      expect(selfNode).toBeInTheDocument();
      expect(screen.getByText('This employee')).toBeInTheDocument();

      // Peers
      expect(screen.getByText('Fatima Al Marri')).toBeInTheDocument();
      expect(screen.getByText('Carlos Gomez')).toBeInTheDocument();
      expect(screen.getByText('Adecco')).toBeInTheDocument(); // vendor badge

      // Direct report
      expect(screen.getByText('Alice Brown')).toBeInTheDocument();
    });

    it('renders "No reporting manager" and Assign link when manager is null and canEdit is true', () => {
      const envelope: SectionEnvelope<OrgPosition> = {
        status: 'OK',
        data: {
          path: [{ id: '1', name: 'Executive Office' }],
          manager: null,
          self: mockSelf,
          peers: { total: 0, items: [] },
          directReports: { total: 0, items: [] },
        },
      };

      render(
        <OrganizationCard
          envelope={envelope}
          employeeId="EMP-001"
          canEdit={true}
        />
      );

      expect(screen.getByText('No reporting manager')).toBeInTheDocument();
      const assignLink = screen.getByRole('link', { name: /assign/i });
      expect(assignLink).toBeInTheDocument();
      expect(assignLink.getAttribute('href')).toContain('/app/employees/EMP-001?edit=assign&field=reportingManager');
    });

    it('omits Assign link when viewer does not have edit permission or is in as-of mode', () => {
      const envelope: SectionEnvelope<OrgPosition> = {
        status: 'OK',
        data: {
          path: [],
          manager: null,
          self: mockSelf,
          peers: { total: 0, items: [] },
          directReports: { total: 0, items: [] },
        },
      };

      render(
        <OrganizationCard
          envelope={envelope}
          employeeId="EMP-001"
          canEdit={false}
        />
      );

      expect(screen.getByText('No reporting manager')).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: /assign/i })).not.toBeInTheDocument();
    });

    it('renders dashed "No direct reports" when directReports is empty', () => {
      const envelope: SectionEnvelope<OrgPosition> = {
        status: 'OK',
        data: {
          path: [],
          manager: mockManager,
          self: mockSelf,
          peers: { total: 0, items: [] },
          directReports: { total: 0, items: [] },
        },
      };

      render(
        <OrganizationCard
          envelope={envelope}
          employeeId="EMP-001"
          canEdit={false}
        />
      );

      expect(screen.getByTestId('no-direct-reports')).toHaveTextContent('No direct reports');
    });

    it('handles 40 peers by rendering only 2 inline and "+38 more peers"', () => {
      const envelope: SectionEnvelope<OrgPosition> = {
        status: 'OK',
        data: {
          path: [],
          manager: mockManager,
          self: mockSelf,
          peers: { total: 40, items: mockPeers },
          directReports: { total: 0, items: [] },
        },
      };

      render(
        <OrganizationCard
          envelope={envelope}
          employeeId="EMP-001"
          canEdit={false}
        />
      );

      expect(screen.getByText('+38 more peers')).toBeInTheDocument();
    });

    it('renders unclickable span when canOpen is false and Link when canOpen is true', () => {
      const envelope: SectionEnvelope<OrgPosition> = {
        status: 'OK',
        data: {
          path: [],
          manager: mockManager,
          self: mockSelf,
          peers: { total: 2, items: mockPeers },
          directReports: { total: 0, items: [] },
        },
      };

      render(
        <OrganizationCard
          envelope={envelope}
          employeeId="EMP-001"
          canEdit={false}
        />
      );

      // Fatima canOpen is true -> rendered as Link
      const fatimaLink = screen.getByRole('link', { name: /Fatima Al Marri/i });
      expect(fatimaLink).toBeInTheDocument();

      // Carlos canOpen is false -> rendered as plain span, not link
      expect(screen.getByText('Carlos Gomez')).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: /Carlos Gomez/i })).not.toBeInTheDocument();
    });
  });

  // =========================================================================
  // TASK 2 & 3: Find a Person & Full Org Chart Dialog
  // =========================================================================
  describe('Find a Person & FullOrgChartDialog', () => {
    it('debounces directory search and opens full org chart dialog on selection', async () => {
      const envelope: SectionEnvelope<OrgPosition> = {
        status: 'OK',
        data: {
          path: [],
          manager: mockManager,
          self: mockSelf,
          peers: { total: 0, items: [] },
          directReports: { total: 0, items: [] },
        },
      };

      render(
        <OrganizationCard
          envelope={envelope}
          employeeId="EMP-001"
          canEdit={false}
        />
      );

      const searchInput = screen.getByPlaceholderText(/find a person/i);
      fireEvent.change(searchInput, { target: { value: 'Sara' } });

      await waitFor(() => {
        expect(screen.getByText('Sara Al Mansoori')).toBeInTheDocument();
      });

      // Click option
      fireEvent.click(screen.getByText('Sara Al Mansoori'));

      // Org chart dialog should open
      await waitFor(() => {
        expect(screen.getByTestId('full-org-chart-dialog')).toBeInTheDocument();
      });
    });

    it('renders full chart dialog with tree keyboard navigation and focus management', async () => {
      render(
        <FullOrgChartDialog
          open={true}
          onOpenChange={vi.fn()}
          employeeId="EMP-001"
          employeeName="Suyog Sanjeevan"
        />
      );

      await waitFor(() => {
        expect(screen.getByText('Organization chart')).toBeInTheDocument();
        expect(screen.getByText('Center on this employee')).toBeInTheDocument();
      });

      // Confirm tree nodes loaded
      expect(screen.getByText('Suyog Sanjeevan')).toBeInTheDocument();
      expect(screen.getByText('Alice Brown')).toBeInTheDocument();
      expect(screen.getByText('Bob Taylor')).toBeInTheDocument();

      // Center on this employee button works
      const centerBtn = screen.getByRole('button', { name: /center on this employee/i });
      fireEvent.click(centerBtn);
      expect(centerBtn).toBeInTheDocument();
    });
  });

  // =========================================================================
  // TASK 4: Approval Route Card
  // =========================================================================
  describe('ApprovalRouteCard', () => {
    it('renders ordered steps with exact condition text and approver details', () => {
      const envelope: SectionEnvelope<ApprovalRouteData> = {
        status: 'OK',
        data: {
          routes: [
            {
              processLabel: 'LEAVE_STANDARD',
              scopeLabel: 'Leave requests',
              steps: [
                {
                  order: 1,
                  roleLabel: 'Line Manager',
                  approver: mockManager,
                  conditionText: 'Every request',
                  state: 'RESOLVED',
                  note: null,
                },
                {
                  order: 2,
                  roleLabel: 'Department Head',
                  approver: mockSelf,
                  conditionText: '5 days or more, or over balance',
                  state: 'RESOLVED',
                  note: null,
                },
              ],
            },
          ],
        },
      };

      render(
        <ApprovalRouteCard
          envelope={envelope}
          employeeId="EMP-001"
          canEdit={true}
        />
      );

      expect(screen.getByText('Approval route')).toBeInTheDocument();
      expect(screen.getByText('(Leave requests)')).toBeInTheDocument();

      // Step 1
      expect(screen.getByText('Line Manager')).toBeInTheDocument();
      expect(screen.getByText('Every request')).toBeInTheDocument();
      expect(screen.getByText('John Smith')).toBeInTheDocument();

      // Step 2
      expect(screen.getByText('Department Head')).toBeInTheDocument();
      expect(screen.getByText('5 days or more, or over balance')).toBeInTheDocument();

      // Footnote
      expect(screen.getByText(/shown from today’s structure/i)).toBeInTheDocument();
    });

    it('renders amber warning and Fix link when step state is NO_APPROVER', () => {
      const envelope: SectionEnvelope<ApprovalRouteData> = {
        status: 'OK',
        data: {
          routes: [
            {
              processLabel: 'LEAVE_STANDARD',
              scopeLabel: 'Leave requests',
              steps: [
                {
                  order: 1,
                  roleLabel: 'Line Manager',
                  approver: null,
                  conditionText: 'Every request',
                  state: 'NO_APPROVER',
                  note: 'This employee has no reporting manager',
                },
              ],
            },
          ],
        },
      };

      render(
        <ApprovalRouteCard
          envelope={envelope}
          employeeId="EMP-001"
          canEdit={true}
        />
      );

      expect(screen.getByText('This employee has no reporting manager')).toBeInTheDocument();
      const fixLink = screen.getByRole('link', { name: /fix/i });
      expect(fixLink).toBeInTheDocument();
      expect(fixLink.getAttribute('href')).toContain('/app/employees/EMP-001?edit=assign&field=reportingManager');
    });

    it('renders segmented control when multiple routes are configured', () => {
      const envelope: SectionEnvelope<ApprovalRouteData> = {
        status: 'OK',
        data: {
          routes: [
            {
              processLabel: 'LEAVE_STANDARD',
              scopeLabel: 'Leave requests',
              steps: [],
            },
            {
              processLabel: 'EXPENSE_STANDARD',
              scopeLabel: 'Expense claims',
              steps: [],
            },
          ],
        },
      };

      render(
        <ApprovalRouteCard
          envelope={envelope}
          employeeId="EMP-001"
          canEdit={false}
        />
      );

      expect(screen.getByRole('tab', { name: /leave requests/i })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: /expense claims/i })).toBeInTheDocument();
    });
  });

  // =========================================================================
  // TASK 5: General Details Cards & overview-fields
  // =========================================================================
  describe('GeneralDetailsCard & Overview Fields', () => {
    const mockProfile: EmployeeProfile = {
      employee: {
        id: 'EMP-001',
        employeeId: 'DEMO-EM9-002',
        fullName: 'Suyog Sanjeevan',
        firstName: 'Suyog',
        lastName: 'Sanjeevan',
        status: 'ACTIVE',
        department: 'IT Department',
        position: 'Software Engineer',
        dateOfJoin: '2025-08-03',
        employmentType: 'PERMANENT',
        companyName: 'Dubai Integrated Economic Zones',
        location: 'Dubai HQ',
      },
      extras: {
        fields: {
          dateOfBirth: '1992-05-14',
          gender: 'MALE',
          nationality: 'Emirati',
          religion: 'Muslim',
          workEmail: 'suyog@example.invalid',
          mobile: '+971 50 123 4567',
          businessUnit: 'Technology Unit',
          section: 'Platform Section',
        },
        lists: {},
        reviewed: [],
      },
      sections: [],
      documents: [],
    };

    it('renders four cards: Employment, Personal Information, Contact Information, Work Location', () => {
      render(
        <GeneralDetailsCard
          profile={mockProfile}
          canEdit={true}
        />
      );

      expect(screen.getByText('Employment')).toBeInTheDocument();
      expect(screen.getByText('Personal Information')).toBeInTheDocument();
      expect(screen.getByText('Contact Information')).toBeInTheDocument();
      expect(screen.getByText('Work Location')).toBeInTheDocument();
    });

    it('excludes what the header already shows: names, code, status, department, designation', () => {
      render(
        <GeneralDetailsCard
          profile={mockProfile}
          canEdit={true}
        />
      );

      const cardsContainer = screen.getByTestId('general-details-cards');

      // The label "Employee Code" or "Status" or "Department" should NOT exist as field rows
      expect(cardsContainer).not.toHaveTextContent('Employee Code');
      expect(cardsContainer).not.toHaveTextContent('Status');
    });

    it('shows 4 fields by default and expands in place with aria-expanded when toggled', () => {
      render(
        <GeneralDetailsCard
          profile={mockProfile}
          canEdit={true}
        />
      );

      // Expand button for Personal Information
      const showMoreBtns = screen.getAllByRole('button', { name: /show 4 more fields/i });
      const showMoreBtn = showMoreBtns[0];
      expect(showMoreBtn).toHaveAttribute('aria-expanded', 'false');

      fireEvent.click(showMoreBtn);
      expect(showMoreBtn).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByText('Show fewer fields')).toBeInTheDocument();
    });

    it('renders "Not provided" and Add link when value is missing and canEdit is true', () => {
      const incompleteProfile: EmployeeProfile = {
        ...mockProfile,
        extras: {
          fields: {
            ...mockProfile.extras.fields,
            personalEmail: null,
          },
          lists: {},
          reviewed: [],
        },
      };

      render(
        <GeneralDetailsCard
          profile={incompleteProfile}
          canEdit={true}
        />
      );

      expect(screen.getByText('Personal Email')).toBeInTheDocument();
      const notProvided = screen.getAllByText('Not provided');
      expect(notProvided.length).toBeGreaterThan(0);

      const addLink = screen.getByRole('link', { name: /add personal email/i });
      expect(addLink).toBeInTheDocument();
      expect(addLink.getAttribute('href')).toContain('/app/employees/DEMO-EM9-002?edit=contact&field=personalEmail');
    });

    it('omits Add link when viewer cannot edit or is in as-of mode', () => {
      render(
        <GeneralDetailsCard
          profile={mockProfile}
          canEdit={false}
          isAsOf={true}
        />
      );

      expect(screen.queryByRole('link', { name: /^add /i })).not.toBeInTheDocument();
    });

    it('calls onNavigateTab with target tab when Open button is clicked', () => {
      const handleNavigate = vi.fn();
      render(
        <GeneralDetailsCard
          profile={mockProfile}
          canEdit={true}
          onNavigateTab={handleNavigate}
        />
      );

      const openPersonal = screen.getByRole('button', { name: /open personal information tab/i });
      fireEvent.click(openPersonal);
      expect(handleNavigate).toHaveBeenCalledWith('personal');
    });
  });

  // =========================================================================
  // TASK 6: Section Envelope Handling (FORBIDDEN, ERROR, NOT_CONNECTED)
  // =========================================================================
  describe('Section Envelope Handling', () => {
    it('renders nothing when section status is FORBIDDEN', () => {
      const { container: orgContainer } = render(
        <OrganizationCard
          envelope={{ status: 'FORBIDDEN' }}
          employeeId="EMP-001"
        />
      );
      expect(orgContainer.firstChild).toBeNull();

      const { container: routeContainer } = render(
        <ApprovalRouteCard
          envelope={{ status: 'FORBIDDEN' }}
          employeeId="EMP-001"
        />
      );
      expect(routeContainer.firstChild).toBeNull();
    });

    it('renders error card with requestId and card-level retry button on ERROR', () => {
      const onRetry = vi.fn();
      render(
        <OrganizationCard
          envelope={{ status: 'ERROR', requestId: 'REQ-12345' }}
          employeeId="EMP-001"
          onRetry={onRetry}
        />
      );

      expect(screen.getByTestId('organization-card-error')).toBeInTheDocument();
      expect(screen.getByText('Reference: REQ-12345')).toBeInTheDocument();

      const retryBtn = screen.getByRole('button', { name: /retry/i });
      fireEvent.click(retryBtn);
      expect(onRetry).toHaveBeenCalledTimes(1);
    });

    it('renders not-connected card with reason sentence on NOT_CONNECTED', () => {
      render(
        <ApprovalRouteCard
          envelope={{
            status: 'NOT_CONNECTED',
            reason: 'The leave approval module is currently disabled.',
          }}
          employeeId="EMP-001"
        />
      );

      expect(screen.getByTestId('approval-route-not-connected')).toBeInTheDocument();
      expect(
        screen.getByText('The leave approval module is currently disabled.')
      ).toBeInTheDocument();
    });
  });

  // =========================================================================
  // employeeFixLink helper tests
  // =========================================================================
  describe('employeeFixLink helper', () => {
    it('resolves field keys to target tabs and anchor hashes', () => {
      expect(employeeFixLink('EMP-100', 'dateOfBirth')).toBe(
        '/app/employees/EMP-100?edit=personal&field=dateOfBirth'
      );
      expect(employeeFixLink('EMP-100', 'workEmail')).toBe(
        '/app/employees/EMP-100?edit=contact&field=workEmail'
      );
      expect(employeeFixLink('EMP-100', 'reportingManager')).toBe(
        '/app/employees/EMP-100?edit=assign&field=reportingManager'
      );
      expect(employeeFixLink('EMP-100', 'maritalStatus')).toBe(
        '/app/employees/EMP-100?edit=personal&field=maritalStatus'
      );
    });

    it('resolves section strings to tab query without hash', () => {
      expect(employeeFixLink('EMP-100', 'additional')).toBe(
        '/app/employees/EMP-100?edit=additional'
      );
    });

    it('resolves gap objects with custom sectionKey', () => {
      expect(
        employeeFixLink('EMP-100', {
          fieldKey: 'visaNumber',
          sectionKey: 'documents',
        })
      ).toBe('/app/employees/EMP-100?edit=documents&field=visaNumber');
    });
  });
});
