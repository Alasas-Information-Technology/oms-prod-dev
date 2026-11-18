// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render as renderWithTestingLibrary, screen, fireEvent, waitFor } from '@testing-library/react';
import { RecordTabContent } from '../record/RecordTabContent';
import { SectionCard } from '../record/SectionCard';
import { FieldRow } from '../record/FieldRow';
import { CollectionTable } from '../record/CollectionTable';
import { MissingBanner } from '../record/MissingBanner';
import { LockedSectionCard } from '../record/LockedSectionCard';
import { SectionHistoryPanel } from '../record/SectionHistoryPanel';
import { calculateProfileCompleteness } from '@/lib/employees/form/profile-adapter';
import type { EmployeeProfile, EmployeeSectionTimelineEntry } from '@/lib/api/employees';

function render(ui: React.ReactElement, documents: unknown[] = []) {
  const client = new QueryClient({
    defaultOptions: { queries: { enabled: false, retry: false } },
  });
  client.setQueryData(['employee-requirements', 'emp-202'], []);
  client.setQueryData(['employee-documents', 'emp-202', { includeHistory: false }], documents);
  return renderWithTestingLibrary(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

// Mock getEmployeeSectionHistory
const mockGetEmployeeSectionHistory = vi.fn();
vi.mock('@/lib/api/employees', async () => {
  const actual = await vi.importActual('@/lib/api/employees');
  return {
    ...actual,
    getEmployeeSectionHistory: (...args: unknown[]) => mockGetEmployeeSectionHistory(...args),
  };
});

// Mock permission hook
let mockPermissions = ['EMPLOYEE_UPDATE', 'EMPLOYEE_HISTORY_VIEW', 'EMPLOYEE_SENSITIVE_VIEW'];
vi.mock('@/hooks/usePermission', () => ({
  usePermission: () => ({
    can: (perm: string) => mockPermissions.includes(perm),
    role: 'ADMIN',
  }),
}));

const populatedProfile: EmployeeProfile = {
  employee: {
    id: 'emp-202',
    employeeId: 'DV-100-001',
    fullName: 'Fatima Al Zahra',
    firstName: 'Fatima',
    middleName: '',
    lastName: 'Al Zahra',
    dateOfJoin: '2023-01-15',
    status: 'ACTIVE',
    companyName: 'DIEZ Authority',
    employmentType: 'PERMANENT',
    currentVersionNo: 5,
  },
  extras: {
    fields: {
      position: 'Lead System Architect',
      department: 'Digital Infrastructure',
      businessUnit: 'Technology & Innovation',
      location: 'Dubai Head Office',
      workEmail: 'fatima.alzahra@diez.ae',
      personalEmail: 'fatima.personal@example.com',
      mobile: '+971 50 123 4567',
      alternateMobile: '+971 55 987 6543',
      residencePhone: '+971 4 333 4444',
      dateOfBirth: '1990-05-12',
      gender: 'Female',
      nationality: 'Emirati',
      religion: 'Islam',
      placeOfBirth: 'Dubai',
      countryOfBirth: 'United Arab Emirates',
      motherTongue: 'Arabic',
      bloodGroup: 'O+',
      maritalStatus: 'Married',
      present_flat: '1402',
      present_building: 'Al Wasl Tower',
      present_street: 'Sheikh Zayed Road',
      present_city: 'Dubai',
      present_country: 'United Arab Emirates',
      present_poBox: '12345',
      present_address: '1402, Al Wasl Tower, SZR, Dubai',
      permanent_flat: 'Villa 12',
      permanent_building: 'Nad Al Sheba Community',
      permanent_street: 'Street 4A',
      permanent_city: 'Dubai',
      permanent_country: 'United Arab Emirates',
      permanent_address: 'Villa 12, Nad Al Sheba, Dubai',
      orgUnitId: 'OU-TECH-01',
      gradeId: 'G8',
      gradeName: 'Senior Director Grade',
      reportingManager: 'Ahmed Al Mansoori',
      costCenter: 'CC-TECH-900',
      siteCode: 'HQ-DUB',
      workArrangement: 'HYBRID',
      shift: 'Morning Shift (8AM - 4PM)',
      contractEndDate: '2028-12-31',
      outsourced: false,
      otEligible: false,
      attendanceRequired: true,
      tenancyType: 'Residential Lease',
      tenancyName: 'Fatima Al Zahra',
      tenancyStartDate: '2024-01-01',
      tenancyEndDate: '2025-12-31',
      tenancyAddress: '1402 Al Wasl Tower, Dubai',
      religiousLeaveDetails: 'Eligible for annual Hajj leave',
      religiousLeaveEligible: true,
      effective_from: '2024-01-01T00:00:00Z',
    },
    lists: {
      emergencyContacts: [
        { name: 'Khalid Al Zahra', relation: 'Spouse', mobile: '+971 50 999 8888', email: 'khalid@example.com', priority: 1, from: '2023-01-15' },
      ],
      languages: [
        { language: 'Arabic', read: true, write: true, speak: true },
        { language: 'English', read: true, write: true, speak: true },
      ],
      qualification: [
        { qualification: 'M.Sc. Computer Science', university: 'Stanford University', specialization: 'Software Systems', year: 2014, marks: '3.9 GPA', startDate: '2012-09-01', endDate: '2014-06-15' },
        { qualification: 'B.Sc. Information Technology', university: 'American University of Sharjah', specialization: 'Network Engineering', year: 2012, marks: 'Distinction', startDate: '2008-09-01', endDate: '2012-06-01' },
      ],
      experience: [
        { employer: 'Smart Dubai Gov', designation: 'Senior Cloud Engineer', location: 'Dubai', startDate: '2018-02-01', endDate: '2022-12-31' },
        { employer: 'Etisalat Group', designation: 'Cloud Solutions Specialist', location: 'Abu Dhabi', startDate: '2014-07-01', endDate: '2018-01-15' },
      ],
      skills: [
        { category: 'Architecture', description: 'Enterprise Cloud Design', rating: 5, remarks: 'Lead architect for multi-cloud transformation' },
        { category: 'Engineering', description: 'NestJS & React Fullstack', rating: 5, remarks: 'Core team contributor' },
      ],
      awards: [
        { type: 'Excellence in Innovation Award', year: 2024, date: '2024-03-20', remarks: 'Recognized for public cloud migration efficiency' },
      ],
      disciplinary: [
        { type: 'Verbal Warning', date: '2023-05-10', status: 'RESOLVED', remarks: 'Resolved promptly with manager' },
      ],
      family: [
        { name: 'Zayed Al Zahra', relation: 'Son', gender: 'Male', dob: '2020-04-18', nationality: 'Emirati', insurance: true },
        { name: 'Mariam Al Zahra', relation: 'Daughter', gender: 'Female', dob: '2022-09-05', nationality: 'Emirati', insurance: true },
      ],
      sponsorship: [
        { name: 'Noura Hassan', relation: 'Mother', visaStartDate: '2023-03-01', visaEndDate: '2025-03-01' },
      ],
      benefits: [
        // Open row (endDate empty) -> shows green Current chip
        { benefit: 'Housing Allowance', beneficiary: 'Employee', frequency: 'Monthly', amount: 15000, currency: 'AED', startDate: '2023-01-15', endDate: '' },
        // Ended row (endDate present) -> stays in the table
        { benefit: 'Relocation Grant', beneficiary: 'Employee', frequency: 'One-off', amount: 30000, currency: 'AED', startDate: '2023-01-15', endDate: '2023-02-15' },
      ],
      approval: [
        { applicationType: 'Leave Request', approver: 'Ahmed Al Mansoori', priority: 1, effectiveFrom: '2023-01-15', effectiveTo: '' },
      ],
    },
    reviewed: ['personal', 'qualification', 'experience', 'skills', 'family', 'benefits', 'assign'],
  },
  documents: [
    { id: 'doc-1', documentType: 'PASSPORT', documentNumber: 'N12345678', issueDate: '2020-01-10', expiryDate: '2030-01-09', status: 'ACTIVE', filename: 'passport_fatima.pdf' } as any,
    { id: 'doc-2', documentType: 'EMIRATES_ID', documentNumber: '784-1990-1234567-1', issueDate: '2021-06-15', expiryDate: '2026-06-14', status: 'ACTIVE', filename: 'eid_front_back.pdf' } as any,
  ],
  sections: [],
};

const emptyProfile: EmployeeProfile = {
  employee: {
    id: 'emp-empty',
    employeeId: 'DEMO-EMPTY-001',
    fullName: '',
    firstName: '',
    lastName: '',
    dateOfJoin: '',
    status: 'ACTIVE',
  },
  extras: {
    fields: {},
    lists: {},
    reviewed: [],
  },
  documents: [],
  sections: [],
};

describe('DV6: Record Tabs and Section History', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPermissions = ['EMPLOYEE_UPDATE', 'EMPLOYEE_HISTORY_VIEW', 'EMPLOYEE_SENSITIVE_VIEW'];
    mockGetEmployeeSectionHistory.mockResolvedValue({
      section: 'personal',
      timeline: [],
    });
  });

  describe('TASK 1 — Shared Parts Unit Verification', () => {
    it('FieldRow displays label, formatted date/boolean/friendly, and Not provided + Add link when missing', () => {
      const { rerender } = render(
        <FieldRow
          label="Date of Birth"
          value="1990-05-12"
          type="date"
          fieldKey="dateOfBirth"
          employeeId="EMP-01"
          canEdit={true}
        />
      );

      expect(screen.getByText('Date of Birth')).toBeDefined();
      expect(screen.getByText('12 May 1990')).toBeDefined();

      // Rerender as missing with canEdit
      rerender(
        <FieldRow
          label="Date of Birth"
          value={null}
          type="date"
          fieldKey="dateOfBirth"
          employeeId="EMP-01"
          canEdit={true}
          actionWord="Choose"
        />
      );

      expect(screen.getByText(/Not provided/)).toBeDefined();
      const addLink = screen.getByRole('link', { name: 'Choose Date of Birth' });
      expect(addLink.getAttribute('href')).toContain('/app/employees/EMP-01?edit=personal&field=dateOfBirth');

      // Rerender with canEdit = false -> Add link absent
      rerender(
        <FieldRow
          label="Date of Birth"
          value={null}
          type="date"
          fieldKey="dateOfBirth"
          employeeId="EMP-01"
          canEdit={false}
        />
      );

      expect(screen.queryByRole('link')).toBeNull();
    });

    it('SectionCard renders title, status chip, and optional In force since chip', () => {
      const { rerender } = render(
        <SectionCard
          id="test-sec"
          title="Personal Information"
          status="complete"
          inForceSince="2024-01-01T00:00:00Z"
        >
          <div>Body content</div>
        </SectionCard>
      );

      expect(screen.getByText('Personal Information')).toBeDefined();
      expect(screen.getByTestId('section-status-chip').textContent).toBe('Complete');
      expect(screen.getByTestId('in-force-since-chip').textContent).toContain('In force since 1 Jan 2024');
      expect(screen.getByText('Body content')).toBeDefined();

      // When inForceSince is omitted, chip is not rendered
      rerender(
        <SectionCard id="test-sec" title="Personal Information" status="in_progress">
          <div>Body content</div>
        </SectionCard>
      );
      expect(screen.queryByTestId('in-force-since-chip')).toBeNull();
      expect(screen.getByTestId('section-status-chip').textContent).toBe('In progress');
    });

    it('CollectionTable displays From and To columns, green Current chip on open rows, and ended rows stay', () => {
      render(
        <CollectionTable
          columns={[
            { key: 'benefit', label: 'Benefit' },
            { key: 'amount', label: 'Amount', kind: 'number' },
          ]}
          items={[
            // Open row: toDate empty
            { id: '1', benefit: 'Housing Allowance', amount: 15000, startDate: '2023-01-15', endDate: '' },
            // Ended row: toDate present
            { id: '2', benefit: 'Relocation Grant', amount: 30000, startDate: '2023-01-15', endDate: '2023-02-15' },
          ]}
          fromDateKey="startDate"
          toDateKey="endDate"
        />
      );

      // Verify headers
      expect(screen.getByText('From')).toBeDefined();
      expect(screen.getByText('To')).toBeDefined();

      // Verify open row has green Current chip
      const currentChip = screen.getByTestId('current-chip');
      expect(currentChip.textContent).toBe('Current');

      // Verify ended row is visible in table with its formatted date (not deleted)
      expect(screen.getByText('Relocation Grant')).toBeDefined();
      expect(screen.getByText('15 Feb 2023')).toBeDefined();
    });

    it('LockedSectionCard displays single explanatory sentence and NO field keys', () => {
      render(
        <LockedSectionCard
          title="Disciplinary Records"
          reason="You do not have permission to view sensitive disciplinary records."
        />
      );

      expect(screen.getByText('Disciplinary Records')).toBeDefined();
      expect(screen.getByText('Restricted')).toBeDefined();
      expect(
        screen.getByText('You do not have permission to view sensitive disciplinary records.')
      ).toBeDefined();

      // Prove NO field keys or table columns exist
      expect(screen.queryByText('type')).toBeNull();
      expect(screen.queryByText('remarks')).toBeNull();
      expect(screen.queryByText('status')).toBeNull();
    });
  });

  describe('TASK 2 — The Six Record Tabs in View Mode', () => {
    const completenessPopulated = calculateProfileCompleteness(populatedProfile);
    const completenessEmpty = calculateProfileCompleteness(emptyProfile);

    it('renders Personal Information tab for populated employee', () => {
      render(
        <RecordTabContent
          tabKey="personal"
          profile={populatedProfile}
          completeness={completenessPopulated}
          employeeId="emp-202"
          canEdit={true}
          hasVersions={true}
          onSelectVersion={vi.fn()}
          onOpenHistoryTab={vi.fn()}
        />
      );

      expect(screen.getAllByText('Personal Information').length).toBeGreaterThan(0);
      expect(screen.getByText('Fatima Al Zahra')).toBeDefined();
      expect(screen.getByText('12 May 1990')).toBeDefined();
      expect(screen.getByText('Emirati')).toBeDefined();
      expect(screen.getByText('Islam')).toBeDefined();
      expect(screen.getByText('1402, Al Wasl Tower, SZR, Dubai')).toBeDefined();
      expect(screen.getByText('fatima.alzahra@diez.ae')).toBeDefined();
      expect(screen.getByText('Khalid Al Zahra')).toBeDefined();
      expect(screen.getAllByText('Arabic').length).toBeGreaterThan(0);

      // Page Header checks
      expect(screen.getByTestId('toggle-section-history-btn')).toBeDefined();
      expect(screen.getByTestId('edit-section-btn')).toBeDefined();
    });

    it('renders Career & Records tab with qualifications, experience, skills, awards', () => {
      render(
        <RecordTabContent
          tabKey="career"
          profile={populatedProfile}
          completeness={completenessPopulated}
          employeeId="emp-202"
          canEdit={true}
          hasVersions={true}
          onSelectVersion={vi.fn()}
          onOpenHistoryTab={vi.fn()}
        />
      );

      expect(screen.getByText('Career & Records')).toBeDefined();
      expect(screen.getByText('M.Sc. Computer Science')).toBeDefined();
      expect(screen.getByText('Stanford University')).toBeDefined();
      expect(screen.getByText('Smart Dubai Gov')).toBeDefined();
      expect(screen.getByText('Enterprise Cloud Design')).toBeDefined();
      expect(screen.getByText('Excellence in Innovation Award')).toBeDefined();
    });

    it('renders Family & Sponsorship tab with family members and sponsorship', () => {
      render(
        <RecordTabContent
          tabKey="family"
          profile={populatedProfile}
          completeness={completenessPopulated}
          employeeId="emp-202"
          canEdit={true}
          hasVersions={true}
          onSelectVersion={vi.fn()}
          onOpenHistoryTab={vi.fn()}
        />
      );

      expect(screen.getByText('Family & Sponsorship')).toBeDefined();
      expect(screen.getByText('Zayed Al Zahra')).toBeDefined();
      expect(screen.getByText('Mariam Al Zahra')).toBeDefined();
      expect(screen.getByText('Noura Hassan')).toBeDefined();
    });

    it('renders Documents tab with identity document records', () => {
      render(
        <RecordTabContent
          tabKey="documents"
          profile={populatedProfile}
          completeness={completenessPopulated}
          employeeId="emp-202"
          canEdit={true}
          hasVersions={true}
          onSelectVersion={vi.fn()}
          onOpenHistoryTab={vi.fn()}
        />,
        [{
          slotId: 'passport-slot',
          documentId: 'passport-document',
          typeCode: 'PASSPORT',
          displayName: 'Passport',
          category: 'IDENTITY',
          documentNumberMasked: 'N12345678',
          expiryState: 'VALID',
          expiryDate: '2030-01-01',
          versionNo: 1,
          versionCount: 1,
          subject: { kind: 'EMPLOYEE' },
        }],
      );

      expect(screen.getByTestId('employee-documents-module')).toBeDefined();
      expect(screen.getByText('N••••••78')).toBeDefined();
      expect(screen.queryByText('N12345678')).toBeNull();
      expect(screen.getAllByText('Passport').length).toBeGreaterThan(0);
    });

    it('renders Benefits & Assets tab with allowances, tenancy and assets notice', () => {
      render(
        <RecordTabContent
          tabKey="benefits"
          profile={populatedProfile}
          completeness={completenessPopulated}
          employeeId="emp-202"
          canEdit={true}
          hasVersions={true}
          onSelectVersion={vi.fn()}
          onOpenHistoryTab={vi.fn()}
        />
      );

      expect(screen.getByText('Benefits & Assets')).toBeDefined();
      expect(screen.getByText('Housing Allowance')).toBeDefined();
      expect(screen.getByText('Residential Lease')).toBeDefined();
      expect(screen.getByText(/Assets are not supplied by this Employee API/)).toBeDefined();
    });

    it('renders Job & Assignment tab with organization, work arrangement, and approval rights', () => {
      render(
        <RecordTabContent
          tabKey="assignment"
          profile={populatedProfile}
          completeness={completenessPopulated}
          employeeId="emp-202"
          canEdit={true}
          hasVersions={true}
          onSelectVersion={vi.fn()}
          onOpenHistoryTab={vi.fn()}
        />
      );

      expect(screen.getByText('Job & Assignment')).toBeDefined();
      expect(screen.getByText('DIEZ Authority')).toBeDefined();
      expect(screen.getByText('Digital Infrastructure')).toBeDefined();
      expect(screen.getAllByText('Ahmed Al Mansoori').length).toBeGreaterThan(0);
      expect(screen.getByText('Dubai Head Office')).toBeDefined();
      expect(screen.getByText('Leave Request')).toBeDefined();
    });

    it('renders empty employee cleanly with Not provided and empty messages', () => {
      render(
        <RecordTabContent
          tabKey="personal"
          profile={emptyProfile}
          completeness={completenessEmpty}
          employeeId="emp-empty"
          canEdit={true}
          hasVersions={false}
          onSelectVersion={vi.fn()}
          onOpenHistoryTab={vi.fn()}
        />
      );

      // Header indicates completion
      expect(screen.getByText(/sections complete/)).toBeDefined();

      // Empty fields show Not provided
      const notProvidedElements = screen.getAllByText(/Not provided/);
      expect(notProvidedElements.length).toBeGreaterThan(0);

      // Collections show empty messages
      expect(screen.getByText('No emergency contacts recorded.')).toBeDefined();
      expect(screen.getByText('No languages recorded.')).toBeDefined();

      // History button absent when hasVersions is false
      expect(screen.queryByTestId('toggle-section-history-btn')).toBeNull();
    });

    it('omits Edit this section button when not permitted or viewing as-of version', () => {
      const { rerender } = render(
        <RecordTabContent
          tabKey="personal"
          profile={populatedProfile}
          completeness={completenessPopulated}
          employeeId="emp-202"
          canEdit={false} // Low privilege
          hasVersions={true}
          onSelectVersion={vi.fn()}
          onOpenHistoryTab={vi.fn()}
        />
      );

      expect(screen.queryByTestId('edit-section-btn')).toBeNull();

      // In as-of mode, edit is absent even if canEdit is true
      rerender(
        <RecordTabContent
          tabKey="personal"
          profile={populatedProfile}
          completeness={completenessPopulated}
          employeeId="emp-202"
          canEdit={true}
          asOfVersion="2" // viewing past version
          hasVersions={true}
          onSelectVersion={vi.fn()}
          onOpenHistoryTab={vi.fn()}
        />
      );

      expect(screen.queryByTestId('edit-section-btn')).toBeNull();
    });
  });

  describe('TASK 3 — Missing Banner from Progress Engine', () => {
    it('shows MissingBanner at top with action links when tab has missing required fields', () => {
      const partialCompleteness = calculateProfileCompleteness(emptyProfile);

      render(
        <RecordTabContent
          tabKey="personal"
          profile={emptyProfile}
          completeness={partialCompleteness}
          employeeId="emp-empty"
          canEdit={true}
          hasVersions={true}
          onSelectVersion={vi.fn()}
          onOpenHistoryTab={vi.fn()}
        />
      );

      const banner = screen.getByTestId('missing-tab-banner');
      expect(banner).toBeDefined();
      expect(banner.textContent).toContain('missing in this section');

      // Contains action links with action words linking through employeeFixLink
      const links = banner.querySelectorAll('a');
      expect(links.length).toBeGreaterThan(0);
      expect(links[0].getAttribute('href')).toContain('/app/employees/emp-empty?edit=');
    });

    it('omits MissingBanner when record has zero missing items in this tab', () => {
      const completeCompleteness = calculateProfileCompleteness(populatedProfile);

      render(
        <RecordTabContent
          tabKey="personal"
          profile={populatedProfile}
          completeness={completeCompleteness}
          employeeId="emp-202"
          canEdit={true}
          hasVersions={true}
          onSelectVersion={vi.fn()}
          onOpenHistoryTab={vi.fn()}
        />
      );

      expect(screen.queryByTestId('missing-tab-banner')).toBeNull();
    });
  });

  describe('TASK 6 — Restricted Sections for Low-Privilege User', () => {
    it('renders LockedSectionCard for Disciplinary Records when user lacks sensitive view permission', () => {
      mockPermissions = ['EMPLOYEE_READ']; // No EMPLOYEE_SENSITIVE_VIEW or EMPLOYEE_DISCIPLINARY_VIEW

      render(
        <RecordTabContent
          tabKey="career"
          profile={populatedProfile}
          completeness={calculateProfileCompleteness(populatedProfile)}
          employeeId="emp-202"
          canEdit={false}
          hasVersions={true}
          onSelectVersion={vi.fn()}
          onOpenHistoryTab={vi.fn()}
        />
      );

      const lockedCard = screen.getByTestId('locked-section-card');
      expect(lockedCard).toBeDefined();
      expect(lockedCard.textContent).toContain('Disciplinary Records');
      expect(lockedCard.textContent).toContain('You do not have permission to view sensitive disciplinary records.');

      // Proves no field keys or disciplinary items leaked
      expect(screen.queryByText('Verbal Warning')).toBeNull();
      expect(screen.queryByText('RESOLVED')).toBeNull();
    });
  });

  describe('TASK 5 & 7 — Section History Panel (0, 1, and 30 entries)', () => {
    it('handles 0 entries: displays empty state message', async () => {
      mockGetEmployeeSectionHistory.mockResolvedValueOnce({
        section: 'personal',
        timeline: [],
      });

      render(
        <SectionHistoryPanel
          employeeId="emp-202"
          section="personal"
          sectionLabel="Personal Info"
          onSelectVersion={vi.fn()}
          onOpenHistoryTab={vi.fn()}
          onClose={vi.fn()}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('section-history-empty')).toBeDefined();
      });

      expect(screen.getByText('No changes recorded for this section yet.')).toBeDefined();
      expect(screen.getByText('Other sections are not listed in this history view.')).toBeDefined();
      expect(screen.getByText('View full employee history')).toBeDefined();
    });

    it('handles 1 entry: displays version chip, date/time in Asia/Dubai, actor, sentence, View as of vN', async () => {
      const singleEntry: EmployeeSectionTimelineEntry = {
        version: 1,
        effectiveFrom: '2024-01-01T08:00:00Z',
        recordedAt: '2024-01-01T08:00:00Z',
        changeType: 'CREATE',
        reason: 'Initial employee record created',
        actor: {
          userId: 'usr-admin',
          fullName: 'Layla Hassan',
        },
        snapshot: { nationality: 'Emirati' },
      };

      mockGetEmployeeSectionHistory.mockResolvedValueOnce({
        section: 'personal',
        timeline: [singleEntry],
      });

      const onSelectVersion = vi.fn();
      const onOpenHistoryTab = vi.fn();

      render(
        <SectionHistoryPanel
          employeeId="emp-202"
          section="personal"
          sectionLabel="Personal Info"
          onSelectVersion={onSelectVersion}
          onOpenHistoryTab={onOpenHistoryTab}
          onClose={vi.fn()}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('version-chip')).toBeDefined();
      });

      expect(screen.getByTestId('version-chip').textContent).toBe('v1');
      expect(screen.getByText('Layla Hassan')).toBeDefined();
      expect(screen.getByText('Initial employee record created')).toBeDefined();
      // Date in Asia/Dubai (UTC+4 -> 1 Jan 2024, 12:00)
      expect(screen.getByText('1 Jan 2024, 12:00')).toBeDefined();

      // Click "View as of v1"
      const viewAsOfBtn = screen.getByRole('button', { name: 'View as of v1' });
      fireEvent.click(viewAsOfBtn);
      expect(onSelectVersion).toHaveBeenCalledWith(1);

      // Click "View full employee history"
      const fullHistoryBtn = screen.getByRole('button', { name: 'View full employee history' });
      fireEvent.click(fullHistoryBtn);
      expect(onOpenHistoryTab).toHaveBeenCalled();
    });

    it('handles 30 entries: displays all 30 entries and before -> after chips for changes', async () => {
      const thirtyEntries: EmployeeSectionTimelineEntry[] = Array.from({ length: 30 }, (_, i) => {
        const v = 30 - i;
        return {
          version: v,
          effectiveFrom: `2024-0${Math.min(9, Math.floor(i / 3) + 1)}-15T10:00:00Z`,
          recordedAt: `2024-0${Math.min(9, Math.floor(i / 3) + 1)}-15T10:00:00Z`,
          changeType: 'CHANGE',
          reason: `Version ${v} modification`,
          actor: {
            userId: `usr-${v}`,
            fullName: `Editor ${v}`,
          },
          snapshot: {
            marital_status: v % 2 === 0 ? 'Married' : 'Single',
          },
        };
      });

      mockGetEmployeeSectionHistory.mockResolvedValueOnce({
        section: 'personal',
        timeline: thirtyEntries,
      });

      render(
        <SectionHistoryPanel
          employeeId="emp-202"
          section="personal"
          sectionLabel="Personal Info"
          onSelectVersion={vi.fn()}
          onOpenHistoryTab={vi.fn()}
          onClose={vi.fn()}
        />
      );

      await waitFor(() => {
        const items = screen.getAllByTestId('section-history-item');
        expect(items.length).toBe(30);
      });

      // Verify newest (v30) and oldest (v1) chips are present
      expect(screen.getByText('v30')).toBeDefined();
      expect(screen.getByText('v1')).toBeDefined();

      // Verify before -> after chips exist when consecutive snapshots differ
      expect(screen.getAllByText('Single').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Married').length).toBeGreaterThan(0);
    });

    it('returns null when endpoint does not exist (404 status)', async () => {
      const err = new Error('Not found');
      (err as any).status = 404;
      mockGetEmployeeSectionHistory.mockRejectedValueOnce(err);

      const { container } = render(
        <SectionHistoryPanel
          employeeId="emp-202"
          section="personal"
          sectionLabel="Personal Info"
          onSelectVersion={vi.fn()}
          onOpenHistoryTab={vi.fn()}
          onClose={vi.fn()}
        />
      );

      await waitFor(() => {
        expect(screen.queryByTestId('section-history-loading')).toBeNull();
      });

      // Absent entirely
      expect(container.firstChild).toBeNull();
    });
  });
});
