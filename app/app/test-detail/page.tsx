'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { EmployeeDetailHeader } from '@/components/oms/employees/detail/EmployeeDetailHeader';
import { EmployeeCompactHeader } from '@/components/oms/employees/detail/EmployeeCompactHeader';
import { EmployeeDetailRail } from '@/components/oms/employees/detail/EmployeeDetailRail';
import { EmployeeDetailBanners } from '@/components/oms/employees/detail/EmployeeDetailBanners';
import { calculateProfileCompleteness } from '@/lib/employees/form/profile-adapter';
import type { EmployeeProfile } from '@/lib/api/employees';
import type { EmployeeOverviewResponse, DetailTabKey } from '@/components/oms/employees/detail/types';
import { PageBarBreadcrumbs } from '@/components/ui/layouts/page-bar-context';

export default function TestDetailHarness() {
  const searchParams = useSearchParams();
  const scenario = searchParams.get('scenario') || 'complete';
  const showCompact = searchParams.get('compact') === '1';

  const [activeTab, setActiveTab] = React.useState<DetailTabKey>('overview');

  const { profile, overview, canEdit, canArchive, canRollback } = React.useMemo(() => {
    switch (scenario) {
      case '17-percent':
        return {
          profile: {
            employee: {
              id: 'emp-17',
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
              { id: 'assign', complete: false, status: 'PENDING', missing: ['department'] },
              { id: 'approval', complete: false, status: 'PENDING', missing: ['approval'] },
              { id: 'additional', complete: false, status: 'PENDING', missing: ['maritalStatus'] },
              { id: 'religiousLeave', complete: false, status: 'PENDING', missing: ['religiousLeave'] },
            ],
            documents: [],
            version: 4,
          } as EmployeeProfile,
          overview: {
            employeeId: 'emp-17',
            version: { current: 4, viewing: 4, isCurrent: true },
            archived: null,
            scheduledChanges: [],
            organization: { status: 'OK' },
            approvalRoute: { status: 'OK' },
            leave: { status: 'OK' },
            attendance: { status: 'NOT_CONNECTED' },
            efficiency: { status: 'NOT_CONNECTED' },
            activity: { status: 'OK', data: [] },
          } as EmployeeOverviewResponse,
          canEdit: true,
          canArchive: true,
          canRollback: false,
        };

      case 'outsourced':
        return {
          profile: {
            employee: {
              id: 'emp-out',
              employeeId: 'OUT-2045',
              fullName: 'Rajesh Kumar Patel',
              dateOfJoin: '2024-03-15',
              status: 'ACTIVE',
              employmentType: 'FIXED_TERM',
              companyName: 'DIEZ Vendor Partner',
              currentVersionNo: 2,
            },
            extras: {
              fields: {
                position: 'Senior Infrastructure Specialist',
                department: 'Cloud Services & Datacenter Operations',
                location: 'Dubai Airport Freezone',
                outsourced: true,
                vendor: 'Global Technology Solutions LLC',
                contractEndDate: (() => {
                  const d = new Date();
                  d.setDate(d.getDate() + 38);
                  return d.toISOString().split('T')[0];
                })(),
              },
              lists: {},
              reviewed: [],
            },
            sections: [
              { id: 'overview', complete: true, status: 'APPROVED', missing: [] },
              { id: 'personal', complete: true, status: 'APPROVED', missing: [] },
              { id: 'contact', complete: true, status: 'APPROVED', missing: [] },
              { id: 'assign', complete: true, status: 'APPROVED', missing: [] },
            ],
            documents: [],
            version: 2,
          } as EmployeeProfile,
          overview: {
            employeeId: 'emp-out',
            version: { current: 2, viewing: 2, isCurrent: true },
            archived: null,
            scheduledChanges: [],
            organization: { status: 'OK' },
            approvalRoute: { status: 'OK' },
            leave: { status: 'OK' },
            attendance: { status: 'NOT_CONNECTED' },
            efficiency: { status: 'NOT_CONNECTED' },
            activity: { status: 'OK', data: [] },
          } as EmployeeOverviewResponse,
          canEdit: true,
          canArchive: true,
          canRollback: false,
        };

      case 'long-name':
        return {
          profile: {
            employee: {
              id: 'emp-long',
              employeeId: 'EXE-9001',
              fullName: 'His Excellency Dr. Mohammed Abdulrahman Al-Mansoori Al-Nuaimi Al-Hashemi',
              dateOfJoin: '2020-01-01',
              status: 'ACTIVE',
              employmentType: 'PERMANENT',
              companyName: 'Dubai Integrated Economic Zones Authority (DIEZ)',
              currentVersionNo: 8,
            },
            extras: {
              fields: {
                position: 'Executive Vice President of Regional Infrastructure & Digital Transformation Strategy',
                department: 'Corporate Strategy, Enterprise Governance & Regulatory Compliance Directorate',
                location: 'Headquarters - Dubai Silicon Oasis Hub Tower',
                outsourced: false,
              },
              lists: {},
              reviewed: [],
            },
            sections: [
              { id: 'overview', complete: true, status: 'APPROVED', missing: [] },
              { id: 'personal', complete: true, status: 'APPROVED', missing: [] },
              { id: 'contact', complete: true, status: 'APPROVED', missing: [] },
              { id: 'assign', complete: true, status: 'APPROVED', missing: [] },
            ],
            documents: [],
            version: 8,
          } as EmployeeProfile,
          overview: {
            employeeId: 'emp-long',
            version: { current: 8, viewing: 8, isCurrent: true },
            archived: null,
            scheduledChanges: [],
            organization: { status: 'OK' },
            approvalRoute: { status: 'OK' },
            leave: { status: 'OK' },
            attendance: { status: 'NOT_CONNECTED' },
            efficiency: { status: 'NOT_CONNECTED' },
            activity: { status: 'OK', data: [] },
          } as EmployeeOverviewResponse,
          canEdit: true,
          canArchive: false,
          canRollback: false,
        };

      case 'no-photo':
        return {
          profile: {
            employee: {
              id: 'emp-nophoto',
              employeeId: 'EMP-7702',
              fullName: 'سارة خليل المنصوري (Sara Khalil Al Mansoori)',
              dateOfJoin: '2023-09-01',
              status: 'ACTIVE',
              employmentType: 'PERMANENT',
              companyName: 'DIEZ Authority',
              currentVersionNo: 3,
            },
            extras: {
              fields: {
                position: 'Senior Financial Analyst',
                department: 'Treasury & Investment Oversight',
                location: 'Dubai',
                outsourced: false,
                photoUrl: null,
              },
              lists: {},
              reviewed: [],
            },
            sections: [
              { id: 'overview', complete: true, status: 'APPROVED', missing: [] },
              { id: 'personal', complete: true, status: 'APPROVED', missing: [] },
            ],
            documents: [],
            version: 3,
          } as EmployeeProfile,
          overview: {
            employeeId: 'emp-nophoto',
            version: { current: 3, viewing: 3, isCurrent: true },
            archived: null,
            scheduledChanges: [],
            organization: { status: 'OK' },
            approvalRoute: { status: 'OK' },
            leave: { status: 'OK' },
            attendance: { status: 'NOT_CONNECTED' },
            efficiency: { status: 'NOT_CONNECTED' },
            activity: { status: 'OK', data: [] },
          } as EmployeeOverviewResponse,
          canEdit: true,
          canArchive: true,
          canRollback: false,
        };

      case 'archived':
        return {
          profile: {
            employee: {
              id: 'emp-arch',
              employeeId: 'RET-019',
              fullName: 'Tariq Mansoor Al-Zahidi',
              dateOfJoin: '2021-04-10',
              status: 'INACTIVE',
              employmentType: 'PERMANENT',
              companyName: 'DIEZ Operations',
              currentVersionNo: 6,
              archivedOn: '2026-10-12T09:30:00Z',
            },
            extras: {
              fields: {
                position: 'Senior Operations Lead',
                department: 'Logistics Operations',
                location: 'Dubai',
                outsourced: false,
              },
              lists: {},
              reviewed: [],
            },
            sections: [
              { id: 'overview', complete: true, status: 'APPROVED', missing: [] },
              { id: 'personal', complete: true, status: 'APPROVED', missing: [] },
            ],
            documents: [],
            version: 6,
            archivedOn: '2026-10-12T09:30:00Z',
          } as EmployeeProfile,
          overview: {
            employeeId: 'emp-arch',
            version: { current: 6, viewing: 6, isCurrent: true },
            archived: {
              on: '2026-10-12T09:30:00Z',
              byName: 'Fatima Al Mansoori',
              reason: 'Employment contract completed / Resigned on mutual agreement',
            },
            scheduledChanges: [],
            organization: { status: 'OK' },
            approvalRoute: { status: 'OK' },
            leave: { status: 'OK' },
            attendance: { status: 'NOT_CONNECTED' },
            efficiency: { status: 'NOT_CONNECTED' },
            activity: { status: 'OK', data: [] },
          } as EmployeeOverviewResponse,
          canEdit: false,
          canArchive: false,
          canRollback: true,
        };

      case 'complete':
      default:
        return {
          profile: {
            employee: {
              id: 'emp-comp',
              employeeId: 'EMP-1001',
              fullName: 'Fatima Al Mansoori',
              firstName: 'Fatima',
              lastName: 'Al Mansoori',
              dateOfJoin: '2023-01-15',
              status: 'ACTIVE',
              companyName: 'DIEZ Authority',
              employmentType: 'PERMANENT',
              currentVersionNo: 5,
            },
            extras: {
              fields: {
                position: 'Senior Director of Strategic Development',
                department: 'Corporate Strategy & Development',
                location: 'Dubai',
                workEmail: 'fatima.almansoori@diez.ae',
                outsourced: false,
              },
              lists: {},
              reviewed: [],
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
            documents: [{ id: 'doc-1', documentType: 'PASSPORT' }],
            version: 5,
          } as EmployeeProfile,
          overview: {
            employeeId: 'emp-comp',
            version: { current: 5, viewing: 5, isCurrent: true },
            archived: null,
            scheduledChanges: [
              {
                id: 'sc-1',
                sectionLabel: 'Job Grade',
                summary: 'Grade promotional progression to Grade 11 takes effect on 1 Dec 2026.',
                effectiveFrom: '2026-12-01',
              },
            ],
            organization: { status: 'OK' },
            approvalRoute: { status: 'OK' },
            leave: { status: 'OK' },
            attendance: { status: 'NOT_CONNECTED' },
            efficiency: { status: 'NOT_CONNECTED' },
            activity: { status: 'OK', data: [] },
          } as EmployeeOverviewResponse,
          canEdit: true,
          canArchive: true,
          canRollback: false,
        };
    }
  }, [scenario]);

  const completeness = React.useMemo(() => {
    return calculateProfileCompleteness(profile);
  }, [profile]);

  const crumbs = [
    { label: 'Employees', href: '/app/employees' },
    { label: 'Employee Directory', href: '/app/employees' },
    { label: String(profile.employee.fullName || 'Employee Details'), current: true },
  ];

  return (
    <div id="test-detail-root" className="min-h-screen bg-background space-y-5 px-4 py-5 sm:px-6">
      <PageBarBreadcrumbs crumbs={crumbs} />

      <EmployeeDetailHeader
        profile={profile}
        overview={overview}
        canEdit={canEdit}
        canArchive={canArchive}
        canRollback={canRollback}
        canViewHistory={true}
        onOpenVersions={() => setActiveTab('history')}
        onNavigateTab={(tab) => setActiveTab(tab as DetailTabKey)}
      />

      <EmployeeCompactHeader
        profile={profile}
        overview={overview}
        visible={showCompact}
        canEdit={canEdit}
      />

      <EmployeeDetailBanners
        version={overview?.version}
        archived={overview?.archived}
        scheduledChanges={overview?.scheduledChanges}
        canRollback={canRollback}
      />

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <EmployeeDetailRail
          activeTab={activeTab}
          onTabChange={setActiveTab}
          completeness={completeness}
          hasVersions={true}
          versionNo={overview?.version?.current || 1}
          canViewHistory={true}
        />

        <main className="min-w-0 flex-1">
          <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-2xs">
            <h2 className="text-xl font-bold text-foreground">
              {activeTab === 'overview' ? 'Overview' : activeTab}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Enterprise Employee Details Redesign — Foundation Shell
            </p>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Completeness Status
                </span>
                <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-foreground">
                  {completeness.percentage}%
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {completeness.completedCount} of {completeness.totalCount} sections complete
                </p>
              </div>

              <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Active Scenario
                </span>
                <p className="mt-1 text-lg font-bold text-foreground capitalize">
                  {scenario.replace('-', ' ')}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Responsive Test Viewport Target: 1920, 1440, 1024, 390 px
                </p>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
