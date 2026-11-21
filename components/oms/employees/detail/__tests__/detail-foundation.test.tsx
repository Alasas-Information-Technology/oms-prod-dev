// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render as renderWithTestingLibrary, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

function render(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { enabled: false, retry: false } },
  });
  return renderWithTestingLibrary(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}
import {
  formatDate,
  formatDateTime,
  formatTenure,
  getContractChipInfo,
  getProbationChipInfo,
  getInitials,
} from '@/lib/datetime';
import {
  profileToFormData,
  calculateProfileCompleteness,
} from '@/lib/employees/form/profile-adapter';
import { EmployeeDetailHeader } from '../EmployeeDetailHeader';
import { EmployeeCompactHeader } from '../EmployeeCompactHeader';
import { EmployeeDetailRail } from '../EmployeeDetailRail';
import { EmployeeDetailBanners } from '../EmployeeDetailBanners';
import type { EmployeeProfile } from '@/lib/api/employees';

// Sample fixture: 17% employee (like DEMO-EM9-002)
const partialProfile: EmployeeProfile = {
  employee: {
    id: 'emp-101',
    employeeId: 'DEMO-EM9-002',
    fullName: 'Suyog Pazhayapurayil Sanjeevan',
    firstName: 'Suyog',
    middleName: 'Pazhayapurayil',
    lastName: 'Sanjeevan',
    dateOfJoin: '2025-08-03',
    status: 'ACTIVE',
    companyName: 'DIEZ Corporation',
    employmentType: 'PERMANENT',
    currentVersionNo: 4,
  },
  extras: {
    fields: {
      position: 'Software Engineer',
      department: 'ZZ_E2E IT Department',
      businessUnit: 'ZZ_E2E Business Unit',
      location: 'Dubai',
      workEmail: 'demo.em9.002@example.invalid',
      outsourced: false,
    },
    lists: {},
    reviewed: [],
  },
  sections: [
    { id: 'overview', complete: true, status: 'APPROVED', missing: [] },
    { id: 'personal', complete: true, status: 'APPROVED', missing: [] },
    { id: 'contact', complete: true, status: 'APPROVED', missing: [] },
    { id: 'languages', complete: false, status: 'PENDING', missing: ['languages'] },
    { id: 'qualification', complete: false, status: 'PENDING', missing: ['qualification'] },
    { id: 'experience', complete: false, status: 'PENDING', missing: ['experience'] },
    { id: 'skills', complete: false, status: 'PENDING', missing: ['skills'] },
    { id: 'awards', complete: false, status: 'PENDING', missing: ['awards'] },
    { id: 'disciplinary', complete: false, status: 'PENDING', missing: ['disciplinary'] },
    { id: 'family', complete: false, status: 'PENDING', missing: ['family'] },
    { id: 'sponsorship', complete: false, status: 'PENDING', missing: ['sponsorship'] },
    { id: 'documents', complete: false, status: 'PENDING', missing: ['documents'] },
    { id: 'benefits', complete: false, status: 'PENDING', missing: ['benefits'] },
    { id: 'tenancy', complete: false, status: 'PENDING', missing: ['tenancy'] },
    { id: 'assign', complete: false, status: 'PENDING', missing: ['department', 'position'] },
    { id: 'approval', complete: false, status: 'PENDING', missing: ['approval'] },
    { id: 'additional', complete: false, status: 'PENDING', missing: ['maritalStatus'] },
    { id: 'religiousLeave', complete: false, status: 'PENDING', missing: ['religiousLeave'] },
  ],
  documents: [],
  version: 4,
};

// Complete employee fixture
const completeProfile: EmployeeProfile = {
  employee: {
    id: 'emp-202',
    employeeId: 'EMP-001',
    fullName: 'Fatima Al Mansoori',
    firstName: 'Fatima',
    lastName: 'Al Mansoori',
    dateOfJoin: '2023-01-15',
    status: 'ACTIVE',
    companyName: 'DIEZ OMS',
    employmentType: 'PERMANENT',
    currentVersionNo: 5,
  },
  extras: {
    fields: {
      position: 'Senior Director',
      department: 'Corporate Strategy',
      location: 'Dubai',
      workEmail: 'fatima@diez.ae',
      nationality: 'Emirati',
      gender: 'Female',
      dateOfBirth: '1985-04-12',
      present_address: 'Al Wasl Rd',
      present_country: 'UAE',
      present_city: 'Dubai',
      present_mobile: '+971500000000',
      gradeId: 'GR-10',
      gradeName: 'Grade 10',
      workArrangement: 'ONSITE',
      maritalStatus: 'Married',
      outsourced: false,
    },
    lists: {
      emergencyContacts: [{ id: '1', name: 'Rashid', relation: 'Spouse', phone: '+971501111111' }],
      languages: [{ id: '1', language: 'Arabic', proficiency: 'Native' }],
      qualification: [{ id: '1', degree: 'MBA', institution: 'UAEU', year: '2010' }],
      experience: [{ id: '1', company: 'Gov Entity', role: 'Director', duration: '5 years' }],
      skills: [{ id: '1', skill: 'Strategic Planning' }],
      family: [{ id: '1', name: 'Zayed', relation: 'Child' }],
      benefits: [{ id: '1', benefitType: 'Health Insurance' }],
    },
    reviewed: ['awards', 'disciplinary', 'sponsorship', 'tenancy', 'approval', 'religiousLeave'],
  },
  sections: [
    'overview',
    'personal',
    'contact',
    'languages',
    'additional',
    'qualification',
    'experience',
    'skills',
    'awards',
    'disciplinary',
    'family',
    'sponsorship',
    'documents',
    'benefits',
    'tenancy',
    'assign',
    'approval',
    'religiousLeave',
  ].map((id) => ({
    id,
    complete: true,
    status: 'APPROVED',
    missing: [],
  })),
  documents: [{ id: 'doc-1', documentType: 'PASSPORT', documentNumber: 'A12345678' }],
  version: 5,
};

// Outsourced employee fixture (contract ending in 38 days)
const outsourcedProfile: EmployeeProfile = {
  employee: {
    id: 'emp-303',
    employeeId: 'OUT-999',
    fullName: 'Rajesh Kumar',
    dateOfJoin: '2024-05-01',
    status: 'ACTIVE',
    employmentType: 'FIXED_TERM',
  },
  extras: {
    fields: {
      position: 'Systems Architect',
      department: 'Information Technology',
      location: 'Dubai',
      outsourced: true,
      vendor: 'Global Tech Solutions',
      contractEndDate: (() => {
        const d = new Date();
        d.setDate(d.getDate() + 38);
        return d.toISOString().split('T')[0];
      })(),
    },
    lists: {},
    reviewed: [],
  },
  sections: [],
  documents: [],
  version: 1,
};

describe('Date & Time Utils (Asia/Dubai)', () => {
  it('formats dates in Asia/Dubai time zone without browser locale shifts', () => {
    const formatted = formatDate('2026-08-04T05:18:00Z');
    expect(formatted).toBe('4 Aug 2026');
  });

  it('calculates tenure in words correctly', () => {
    const ref = new Date('2026-10-31');
    const tenure = formatTenure('2025-08-03', ref);
    expect(tenure).toBe('1 yr 2 mo');
  });

  it('evaluates contract end rules: amber when <= 60 days', () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 38);
    const chip = getContractChipInfo(futureDate.toISOString());

    expect(chip).not.toBeNull();
    expect(chip?.isAmber).toBe(true);
    expect(chip?.label).toBe('Contract ends in 38 days');
  });

  it('evaluates contract end rules: "Contract ended" when past date', () => {
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 5);
    const chip = getContractChipInfo(pastDate.toISOString());

    expect(chip).not.toBeNull();
    expect(chip?.isEnded).toBe(true);
    expect(chip?.label).toBe('Contract ended');
  });

  it('handles Latin and Arabic initials correctly', () => {
    expect(getInitials('Suyog Pazhayapurayil Sanjeevan')).toBe('SS');
    expect(getInitials('Fatima Al Mansoori')).toBe('FM');
    expect(getInitials('سارة خليل')).toBe('سخ');
  });
});

describe('UX1 Progress Engine Adapter', () => {
  it('converts EmployeeProfile to EmployeeFormData without altering rules', () => {
    const formData = profileToFormData(partialProfile);
    expect(formData.employee.employeeId).toBe('DEMO-EM9-002');
    expect(formData.employee.fullName).toBe('Suyog Pazhayapurayil Sanjeevan');
    expect(formData.extras.fields.position).toBe('Software Engineer');
  });

  it('computes completeness and per-tab progress for partial employee', () => {
    const res = calculateProfileCompleteness(partialProfile);
    expect(res.totalCount).toBe(18);
    expect(res.completedCount).toBeGreaterThan(0);
    expect(res.tabs.personal).toBeDefined();
    expect(res.tabs.career).toBeDefined();
    expect(res.tabs.documents).toBeDefined();
  });

  it('computes 100% complete for fully populated employee', () => {
    const res = calculateProfileCompleteness(completeProfile);
    expect(res.totalCount).toBe(18);
    expect(res.completedCount).toBe(18);
    expect(res.percentage).toBe(100);
    expect(res.tabs.personal.status).toBe('complete');
  });
});

describe('EmployeeDetailHeader Component', () => {
  it('renders photo initials, name, code, designation, and status with dot', () => {
    render(<EmployeeDetailHeader profile={partialProfile} canEdit={true} />);

    expect(screen.getByText('Suyog Pazhayapurayil Sanjeevan')).toBeDefined();
    expect(screen.getByText('DEMO-EM9-002')).toBeDefined();
    expect(screen.getByText('Software Engineer')).toBeDefined();
    expect(screen.getByText('Active')).toBeDefined();
    expect(screen.queryByText('Edit employee')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Employee actions' }));
    expect(screen.getByText('Edit employee')).toBeDefined();
    expect(screen.getByText(/Version 4/)).toBeDefined();
  });

  it('labels the employment facts in the profile card', () => {
    render(<EmployeeDetailHeader profile={partialProfile} canEdit={false} />);

    expect(screen.getByText('Employment type', { selector: 'dt' })).toBeVisible();
    expect(screen.getByText('permanent', { selector: 'dd' })).toBeVisible();
    expect(screen.getByText('Location', { selector: 'dt' })).toBeVisible();
    expect(screen.getByText('Dubai', { selector: 'dd' })).toBeVisible();
    expect(screen.getByText('Joined', { selector: 'dt' })).toBeVisible();
  });

  it('renders outsourced vendor badge and contract ends chip at 38 days', () => {
    render(<EmployeeDetailHeader profile={outsourcedProfile} canEdit={true} />);

    expect(screen.getByText('Rajesh Kumar')).toBeDefined();
    expect(screen.getByText('Vendor: Global Tech Solutions')).toBeDefined();
    expect(screen.getByText('Contract ends in 38 days')).toBeDefined();
  });

  it('omits Edit employee when canEdit is false', () => {
    render(<EmployeeDetailHeader profile={partialProfile} canEdit={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'Employee actions' }));
    expect(screen.queryByText('Edit employee')).toBeNull();
  });
});

describe('EmployeeDetailRail Component', () => {
  it('renders completeness progress bar, groups, and per-tab status', () => {
    const completeness = calculateProfileCompleteness(partialProfile);

    render(
      <EmployeeDetailRail
        activeTab="overview"
        onTabChange={() => {}}
        completeness={completeness}
        hasVersions={true}
        versionNo={4}
        canViewHistory={true}
      />,
    );

    expect(screen.getByText(/Record completeness/i)).toBeDefined();
    expect(screen.getByText(/sections complete/i)).toBeDefined();
    expect(screen.getAllByText('Personal Information').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Career & Records').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Job & Assignment').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Activity').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('History').length).toBeGreaterThanOrEqual(1);

    // Verify contact block is NOT present
    expect(screen.queryByText('Emergency Contacts')).toBeNull();
  });

  it('omits History item when canViewHistory is false', () => {
    const completeness = calculateProfileCompleteness(partialProfile);

    render(
      <EmployeeDetailRail
        activeTab="overview"
        onTabChange={() => {}}
        completeness={completeness}
        hasVersions={true}
        versionNo={4}
        canViewHistory={false}
      />,
    );

    expect(screen.queryByText('History')).toBeNull();
  });
});

describe('EmployeeDetailBanners Component', () => {
  it('renders As-Of banner when viewing past version', () => {
    const onReturn = vi.fn();
    render(
      <EmployeeDetailBanners
        version={{ current: 4, viewing: 2, isCurrent: false }}
        onReturnToCurrent={onReturn}
      />,
    );

    expect(screen.getByText(/Viewing version/i)).toBeDefined();
    expect(screen.getByText('2')).toBeDefined();
    expect(screen.getByText('Return to current version')).toBeDefined();
  });

  it('renders Archived banner with reinstate button when permitted', () => {
    const onReinstate = vi.fn();
    render(
      <EmployeeDetailBanners
        archived={{ on: '2026-10-12', byName: 'Admin', reason: 'Resigned' }}
        canRollback={true}
        onReinstate={onReinstate}
      />,
    );

    expect(screen.getByText(/Archived on 12 Oct 2026/i)).toBeDefined();
    expect(screen.getByText('Reinstate')).toBeDefined();
  });
});
