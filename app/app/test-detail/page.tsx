'use client';

import * as React from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { usePermission } from '@/hooks/usePermission';
import { EmployeeDetailHeader } from '@/components/oms/employees/detail/EmployeeDetailHeader';
import { EmployeeCompactHeader } from '@/components/oms/employees/detail/EmployeeCompactHeader';
import { EmployeeDetailRail } from '@/components/oms/employees/detail/EmployeeDetailRail';
import { EmployeeDetailBanners } from '@/components/oms/employees/detail/EmployeeDetailBanners';
import {
  EmployeeDetailHeaderSkeleton,
  EmployeeDetailRailSkeleton,
  EmployeeDetailContentSkeleton,
} from '@/components/oms/employees/detail/EmployeeDetailSkeletons';
import { OrganizationCard } from '@/components/oms/employees/detail/OrganizationCard';
import { ApprovalRouteCard } from '@/components/oms/employees/detail/ApprovalRouteCard';
import { GeneralDetailsCard } from '@/components/oms/employees/detail/GeneralDetailsCard';
import { ToDoCard } from '@/components/oms/employees/detail/ToDoCard';
import { LeaveBalanceCard } from '@/components/oms/employees/detail/LeaveBalanceCard';
import { AttendanceCard } from '@/components/oms/employees/detail/AttendanceCard';
import { EfficiencyCard } from '@/components/oms/employees/detail/EfficiencyCard';
import { RecentActivityCard } from '@/components/oms/employees/detail/RecentActivityCard';
import { calculateProfileCompleteness } from '@/lib/employees/form/profile-adapter';
import type { EmployeeProfile } from '@/lib/api/employees';
import type { EmployeeOverviewResponse, DetailTabKey, Person } from '@/components/oms/employees/detail/types';
import { PageBarBreadcrumbs } from '@/components/ui/layouts/page-bar-context';
import { cn } from '@/components/ui/utils';

export default function TestDetailHarness() {
  const searchParams = useSearchParams();
  const scenario = searchParams.get('scenario') || 'complete';
  const showCompact = searchParams.get('compact') === '1';
  const asOfParam = searchParams.get('asOfVersion');
  const dirParam = searchParams.get('dir');

  const [activeTab, setActiveTab] = React.useState<DetailTabKey>('overview');
  const [cancelledScheduledIds, setCancelledScheduledIds] = React.useState<string[]>([]);
  const [isReinstated, setIsReinstated] = React.useState(false);

  // Sentinel for sticky compact header
  const sentinelRef = React.useRef<HTMLDivElement | null>(null);
  const [isScrolledPastHeader, setIsScrolledPastHeader] = React.useState(false);

  const router = useRouter();
  const pathname = usePathname();
  const { can } = usePermission();

  const userCanEdit = can('EMPLOYEE_UPDATE') || can('EMPLOYEE_EDIT') || can('EMPLOYEES_MANAGE');
  const userCanArchive = can('EMPLOYEE_ARCHIVE') || can('EMPLOYEE_DELETE');
  const userCanRollback = can('EMPLOYEE_ROLLBACK');
  const userCanViewHistory = can('EMPLOYEE_HISTORY_VIEW') || can('EMPLOYEE_VERSION_VIEW');

  // Dynamic RTL support
  React.useEffect(() => {
    if (dirParam === 'rtl') {
      document.documentElement.dir = 'rtl';
      document.documentElement.setAttribute('lang', 'ar');
    } else {
      document.documentElement.dir = 'ltr';
      document.documentElement.setAttribute('lang', 'en');
    }
    return () => {
      document.documentElement.dir = 'ltr';
      document.documentElement.setAttribute('lang', 'en');
    };
  }, [dirParam]);

  const { profile, overview, canEdit, canArchive, canRollback } = React.useMemo(() => {
    const isAsOf = Boolean(asOfParam);
    const viewingVer = isAsOf ? Number(asOfParam) : 5;

    switch (scenario) {
      case 'loading':
        return {
          profile: null,
          overview: null,
          canEdit: false,
          canArchive: false,
          canRollback: false,
        };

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
              status: 'Active',
              companyName: 'DIEZ Authority',
              employmentType: 'Permanent',
              currentVersionNo: 4,
            },
            extras: {
              fields: {
                position: 'Software Engineer',
                department: 'Information Technology Directorate',
                location: 'Dubai Airport Freezone',
                workEmail: 'suyog.sanjeevan@diez.ae',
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
          } as unknown as EmployeeProfile,
          overview: {
            employeeId: 'emp-17',
            version: { current: 4, viewing: viewingVer, isCurrent: !isAsOf },
            archived: null,
            scheduledChanges: [],
            organization: {
              status: 'OK',
              data: {
                path: [{ id: 'u1', name: 'Information Technology' }],
                manager: {
                  employeeId: 'MGR-002',
                  displayName: 'Tariq Mansoor',
                  designation: 'VP of Technology',
                  initials: 'TM',
                  canOpen: true,
                },
                self: {
                  employeeId: 'emp-17',
                  displayName: 'Suyog Pazhayapurayil Sanjeevan',
                  designation: 'Software Engineer',
                  initials: 'SS',
                  canOpen: false,
                },
                peers: {
                  total: 2,
                  items: [
                    { employeeId: 'P1', displayName: 'Ali Hassan', designation: 'QA Lead', initials: 'AH', canOpen: true },
                    { employeeId: 'P2', displayName: 'Noura Salem', designation: 'DevOps Engineer', initials: 'NS', canOpen: true },
                  ],
                },
                directReports: { total: 0, items: [] },
              },
            },
            approvalRoute: {
              status: 'OK',
              data: {
                routes: [
                  {
                    processLabel: 'Leave requests',
                    scopeLabel: 'Leave requests',
                    steps: [
                      {
                        order: 1,
                        roleLabel: 'Line Manager',
                        state: 'RESOLVED',
                        approver: {
                          employeeId: 'MGR-002',
                          displayName: 'Tariq Mansoor',
                          designation: 'VP of Technology',
                          initials: 'TM',
                          canOpen: true,
                        },
                        conditionText: 'Always applies',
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
                  { planName: 'Annual Leave', entitled: 30, used: 8, pending: 0, available: 22, unit: 'days' },
                ],
                nextBooking: null,
              },
            },
            attendance: {
              status: 'NOT_CONNECTED',
              reason: 'Attendance biometric synchronization is scheduled for deployment in the upcoming release.',
            },
            efficiency: {
              status: 'NOT_CONNECTED',
              reason: 'Efficiency score engine is pending HR policy calibration.',
            },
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
              status: 'Active',
              employmentType: 'Fixed Term',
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
          } as unknown as EmployeeProfile,
          overview: {
            employeeId: 'emp-out',
            version: { current: 2, viewing: 2, isCurrent: true },
            archived: null,
            scheduledChanges: [],
            organization: {
              status: 'OK',
              data: {
                path: [{ id: 'u1', name: 'Infrastructure Operations' }],
                manager: {
                  employeeId: 'MGR-OUT',
                  displayName: 'David Miller',
                  designation: 'Infrastructure Director',
                  initials: 'DM',
                  canOpen: true,
                },
                self: {
                  employeeId: 'emp-out',
                  displayName: 'Rajesh Kumar Patel',
                  designation: 'Senior Infrastructure Specialist',
                  initials: 'RP',
                  canOpen: false,
                  isOutsourced: true,
                  vendorName: 'Global Technology Solutions LLC',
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
                    processLabel: 'Leave requests',
                    scopeLabel: 'Leave requests',
                    steps: [
                      {
                        order: 1,
                        roleLabel: 'Line Manager',
                        state: 'RESOLVED',
                        approver: {
                          employeeId: 'MGR-OUT',
                          displayName: 'David Miller',
                          designation: 'Infrastructure Director',
                          initials: 'DM',
                          canOpen: true,
                        },
                        conditionText: 'Standard approval',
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
                  { planName: 'Annual Leave', entitled: 22, used: 5, pending: 0, available: 17, unit: 'days' },
                ],
                nextBooking: null,
              },
            },
            attendance: {
              status: 'NOT_CONNECTED',
              reason: 'External vendor personnel are tracked via partner portal attendance systems.',
            },
            efficiency: {
              status: 'NOT_CONNECTED',
              reason: 'Service level agreement metrics apply in lieu of individual efficiency scoring.',
            },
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
              status: 'Active',
              employmentType: 'Permanent',
              companyName: 'Dubai Integrated Economic Zones Authority',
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
          } as unknown as EmployeeProfile,
          overview: {
            employeeId: 'emp-long',
            version: { current: 8, viewing: 8, isCurrent: true },
            archived: null,
            scheduledChanges: [],
            organization: {
              status: 'OK',
              data: {
                path: [
                  { id: 'u1', name: 'Executive Directorate' },
                  { id: 'u2', name: 'Regional Infrastructure & Transformation' },
                ],
                manager: null,
                self: {
                  employeeId: 'emp-long',
                  displayName: 'His Excellency Dr. Mohammed Abdulrahman Al-Mansoori Al-Nuaimi Al-Hashemi',
                  designation: 'Executive Vice President of Regional Infrastructure & Digital Transformation Strategy',
                  initials: 'MA',
                  canOpen: false,
                },
                peers: { total: 0, items: [] },
                directReports: {
                  total: 3,
                  items: [
                    { employeeId: 'D1', displayName: 'Hamad Al-Ghaithi', designation: 'Director of PMO', initials: 'HG', canOpen: true },
                    { employeeId: 'D2', displayName: 'Aisha Al-Falasi', designation: 'Director of Architecture', initials: 'AF', canOpen: true },
                    { employeeId: 'D3', displayName: 'Salim Al-Suwaidi', designation: 'Operations Director', initials: 'SS', canOpen: true },
                  ],
                },
              },
            },
            approvalRoute: {
              status: 'OK',
              data: {
                routes: [
                  {
                    processLabel: 'Executive approvals',
                    scopeLabel: 'Executive approvals',
                    steps: [
                      {
                        order: 1,
                        roleLabel: 'Director General',
                        state: 'RESOLVED',
                        approver: {
                          employeeId: 'DG-01',
                          displayName: 'Director General Office',
                          designation: 'Director General',
                          initials: 'DG',
                          canOpen: true,
                        },
                        conditionText: 'Statutory approvals',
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
                  { planName: 'Annual Leave', entitled: 35, used: 10, pending: 0, available: 25, unit: 'days' },
                ],
                nextBooking: null,
              },
            },
            attendance: {
              status: 'NOT_CONNECTED',
              reason: 'Executive leadership level is exempt from standard badge timestamping.',
            },
            efficiency: {
              status: 'NOT_CONNECTED',
              reason: 'Performance evaluated through executive council strategic scorecards.',
            },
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
              fullName: 'Sara Khalil Al Mansoori',
              dateOfJoin: '2023-09-01',
              status: 'Active',
              employmentType: 'Permanent',
              companyName: 'DIEZ Authority',
              currentVersionNo: 3,
            },
            extras: {
              fields: {
                position: 'Senior Financial Analyst',
                department: 'Treasury & Investment Oversight',
                location: 'Dubai Airport Freezone',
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
          } as unknown as EmployeeProfile,
          overview: {
            employeeId: 'emp-nophoto',
            version: { current: 3, viewing: 3, isCurrent: true },
            archived: null,
            scheduledChanges: [],
            organization: {
              status: 'OK',
              data: {
                path: [{ id: 'u1', name: 'Treasury & Investment' }],
                manager: {
                  employeeId: 'MGR-FIN',
                  displayName: 'Rashid Al-Kaitoob',
                  designation: 'Head of Treasury',
                  initials: 'RK',
                  canOpen: true,
                },
                self: {
                  employeeId: 'emp-nophoto',
                  displayName: 'Sara Khalil Al Mansoori',
                  designation: 'Senior Financial Analyst',
                  initials: 'SM',
                  canOpen: false,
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
                    processLabel: 'Leave requests',
                    scopeLabel: 'Leave requests',
                    steps: [
                      {
                        order: 1,
                        roleLabel: 'Line Manager',
                        state: 'RESOLVED',
                        approver: {
                          employeeId: 'MGR-FIN',
                          displayName: 'Rashid Al-Kaitoob',
                          designation: 'Head of Treasury',
                          initials: 'RK',
                          canOpen: true,
                        },
                        conditionText: 'Standard workflow',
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
                  { planName: 'Annual Leave', entitled: 30, used: 12, pending: 0, available: 18, unit: 'days' },
                ],
                nextBooking: null,
              },
            },
            attendance: {
              status: 'NOT_CONNECTED',
              reason: 'Attendance biometric synchronization is scheduled for deployment in the upcoming release.',
            },
            efficiency: {
              status: 'NOT_CONNECTED',
              reason: 'Efficiency score engine is pending HR policy calibration.',
            },
            activity: { status: 'OK', data: [] },
          } as EmployeeOverviewResponse,
          canEdit: true,
          canArchive: true,
          canRollback: false,
        };

      case 'arabic-name':
        return {
          profile: {
            employee: {
              id: 'emp-ar',
              employeeId: 'EMP-7703',
              fullName: 'سعيد بن حمد المنصوري',
              dateOfJoin: '2022-05-10',
              status: 'Active',
              employmentType: 'Permanent',
              companyName: 'سلطة دبي للمناطق الاقتصادية المتكاملة',
              currentVersionNo: 3,
            },
            extras: {
              fields: {
                position: 'رئيس قسم تقنية المعلومات',
                department: 'إدارة التطوير والتحول الرقمي',
                location: 'دبي',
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
          } as unknown as EmployeeProfile,
          overview: {
            employeeId: 'emp-ar',
            version: { current: 3, viewing: 3, isCurrent: true },
            archived: null,
            scheduledChanges: [],
            organization: {
              status: 'OK',
              data: {
                path: [{ id: 'u1', name: 'إدارة تقنية المعلومات' }],
                manager: {
                  employeeId: 'MGR-AR',
                  displayName: 'محمد راشد المزروعي',
                  designation: 'مدير تنفيذي',
                  initials: 'مم',
                  canOpen: true,
                },
                self: {
                  employeeId: 'emp-ar',
                  displayName: 'سعيد بن حمد المنصوري',
                  designation: 'رئيس قسم تقنية المعلومات',
                  initials: 'سم',
                  canOpen: false,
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
                    processLabel: 'طلبات الإجازة',
                    scopeLabel: 'طلبات الإجازة',
                    steps: [
                      {
                        order: 1,
                        roleLabel: 'المدير المباشر',
                        state: 'RESOLVED',
                        approver: {
                          employeeId: 'MGR-AR',
                          displayName: 'محمد راشد المزروعي',
                          designation: 'مدير تنفيذي',
                          initials: 'مم',
                          canOpen: true,
                        },
                        conditionText: 'مسار معتمد',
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
                  { planName: 'الإجازة السنوية', entitled: 30, used: 10, pending: 0, available: 20, unit: 'days' },
                ],
                nextBooking: null,
              },
            },
            attendance: {
              status: 'NOT_CONNECTED',
              reason: 'نظام الحضور البصري قيد التفعيل ضمن المرحلة الثانية.',
            },
            efficiency: {
              status: 'NOT_CONNECTED',
              reason: 'مؤشرات الكفاءة التشغيلية قيد الاعتماد من الموارد البشرية.',
            },
            activity: { status: 'OK', data: [] },
          } as EmployeeOverviewResponse,
          canEdit: true,
          canArchive: true,
          canRollback: false,
        };

      case '40-peers': {
        const peersList: Person[] = Array.from({ length: 40 }, (_, i) => ({
          employeeId: `P-${i + 1}`,
          displayName: `Colleague Number ${i + 1}`,
          designation: 'Operations Specialist',
          initials: `C${i + 1}`,
          canOpen: true,
        }));

        return {
          profile: {
            employee: {
              id: 'emp-40p',
              employeeId: 'EMP-4001',
              fullName: 'Fatima Al Mansoori',
              dateOfJoin: '2023-01-15',
              status: 'Active',
              companyName: 'DIEZ Authority',
              employmentType: 'Permanent',
              currentVersionNo: 5,
            },
            extras: {
              fields: {
                position: 'Senior Director of Strategic Development',
                department: 'Corporate Strategy & Development',
                location: 'Dubai Airport Freezone',
                workEmail: 'fatima.almansoori@diez.ae',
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
            version: 5,
          } as unknown as EmployeeProfile,
          overview: {
            employeeId: 'emp-40p',
            version: { current: 5, viewing: 5, isCurrent: true },
            archived: null,
            scheduledChanges: [],
            organization: {
              status: 'OK',
              data: {
                path: [{ id: 'u1', name: 'Strategic Directorate' }],
                manager: {
                  employeeId: 'MGR-001',
                  displayName: 'Hussain Al-Nuaimi',
                  designation: 'Chief Operating Officer',
                  initials: 'HN',
                  canOpen: true,
                },
                self: {
                  employeeId: 'emp-40p',
                  displayName: 'Fatima Al Mansoori',
                  designation: 'Senior Director of Strategic Development',
                  initials: 'FA',
                  canOpen: false,
                },
                peers: {
                  total: 40,
                  items: peersList,
                },
                directReports: { total: 0, items: [] },
              },
            },
            approvalRoute: {
              status: 'OK',
              data: {
                routes: [
                  {
                    processLabel: 'Leave requests',
                    scopeLabel: 'Leave requests',
                    steps: [
                      {
                        order: 1,
                        roleLabel: 'Line Manager',
                        state: 'RESOLVED',
                        approver: {
                          employeeId: 'MGR-001',
                          displayName: 'Hussain Al-Nuaimi',
                          designation: 'Chief Operating Officer',
                          initials: 'HN',
                          canOpen: true,
                        },
                        conditionText: 'Standard approval',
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
                  { planName: 'Annual Leave', entitled: 30, used: 10, pending: 0, available: 20, unit: 'days' },
                ],
                nextBooking: null,
              },
            },
            attendance: {
              status: 'NOT_CONNECTED',
              reason: 'Attendance biometric synchronization is scheduled for deployment in the upcoming release.',
            },
            efficiency: {
              status: 'NOT_CONNECTED',
              reason: 'Efficiency score engine is pending HR policy calibration.',
            },
            activity: { status: 'OK', data: [] },
          } as EmployeeOverviewResponse,
          canEdit: true,
          canArchive: true,
          canRollback: false,
        };
      }

      case '0-peers-no-manager':
        return {
          profile: {
            employee: {
              id: 'emp-nomgr',
              employeeId: 'EMP-5002',
              fullName: 'Fatima Al Mansoori',
              dateOfJoin: '2023-01-15',
              status: 'Active',
              companyName: 'DIEZ Authority',
              employmentType: 'Permanent',
              currentVersionNo: 5,
            },
            extras: {
              fields: {
                position: 'Senior Director of Strategic Development',
                department: 'Corporate Strategy & Development',
                location: 'Dubai Airport Freezone',
                workEmail: 'fatima.almansoori@diez.ae',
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
            version: 5,
          } as unknown as EmployeeProfile,
          overview: {
            employeeId: 'emp-nomgr',
            version: { current: 5, viewing: 5, isCurrent: true },
            archived: null,
            scheduledChanges: [],
            organization: {
              status: 'OK',
              data: {
                path: [{ id: 'u1', name: 'Strategic Directorate' }],
                manager: null,
                self: {
                  employeeId: 'emp-nomgr',
                  displayName: 'Fatima Al Mansoori',
                  designation: 'Senior Director of Strategic Development',
                  initials: 'FA',
                  canOpen: false,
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
                    processLabel: 'Leave requests',
                    scopeLabel: 'Leave requests',
                    steps: [
                      {
                        order: 1,
                        roleLabel: 'Line Manager',
                        state: 'NO_APPROVER',
                        note: 'No reporting manager is assigned to this employee.',
                        conditionText: 'Requires line manager',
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
                  { planName: 'Annual Leave', entitled: 30, used: 10, pending: 0, available: 20, unit: 'days' },
                ],
                nextBooking: null,
              },
            },
            attendance: {
              status: 'NOT_CONNECTED',
              reason: 'Attendance biometric synchronization is scheduled for deployment in the upcoming release.',
            },
            efficiency: {
              status: 'NOT_CONNECTED',
              reason: 'Efficiency score engine is pending HR policy calibration.',
            },
            activity: { status: 'OK', data: [] },
          } as EmployeeOverviewResponse,
          canEdit: true,
          canArchive: true,
          canRollback: false,
        };

      case 'empty-state':
        return {
          profile: {
            employee: {
              id: 'emp-empty',
              employeeId: 'EMP-1001',
              fullName: 'Fatima Al Mansoori',
              dateOfJoin: '2023-01-15',
              status: 'Active',
              companyName: 'DIEZ Authority',
              employmentType: 'Permanent',
              currentVersionNo: 5,
            },
            extras: {
              fields: {
                position: 'Senior Director of Strategic Development',
                department: 'Corporate Strategy & Development',
                location: 'Dubai Airport Freezone',
                workEmail: 'fatima.almansoori@diez.ae',
                outsourced: false,
              },
              lists: {},
              reviewed: [],
            },
            sections: [
              'overview', 'personal', 'contact', 'languages', 'additional',
              'qualification', 'experience', 'skills', 'awards', 'disciplinary',
              'family', 'sponsorship', 'documents', 'benefits', 'tenancy',
              'assign', 'approval', 'religiousLeave',
            ].map((id) => ({ id, complete: true, status: 'APPROVED', missing: [] })),
            documents: [{ id: 'doc-1', documentType: 'Passport' }],
            version: 5,
          } as unknown as EmployeeProfile,
          overview: {
            employeeId: 'emp-empty',
            version: { current: 5, viewing: 5, isCurrent: true },
            archived: null,
            scheduledChanges: [],
            organization: {
              status: 'OK',
              data: {
                path: [{ id: 'u1', name: 'Strategic Directorate' }],
                manager: {
                  employeeId: 'MGR-001',
                  displayName: 'Hussain Al-Nuaimi',
                  designation: 'Chief Operating Officer',
                  initials: 'HN',
                  canOpen: true,
                },
                self: {
                  employeeId: 'emp-empty',
                  displayName: 'Fatima Al Mansoori',
                  designation: 'Senior Director of Strategic Development',
                  initials: 'FA',
                  canOpen: false,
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
                    processLabel: 'Leave requests',
                    scopeLabel: 'Leave requests',
                    steps: [
                      {
                        order: 1,
                        roleLabel: 'Line Manager',
                        state: 'RESOLVED',
                        approver: {
                          employeeId: 'MGR-001',
                          displayName: 'Hussain Al-Nuaimi',
                          designation: 'Chief Operating Officer',
                          initials: 'HN',
                          canOpen: true,
                        },
                        conditionText: 'Standard approval',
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
                  { planName: 'Annual Leave', entitled: 30, used: 0, pending: 0, available: 30, unit: 'days' },
                ],
                nextBooking: null,
              },
            },
            attendance: {
              status: 'NOT_CONNECTED',
              reason: 'Attendance biometric synchronization is scheduled for deployment in the upcoming release.',
            },
            efficiency: {
              status: 'NOT_CONNECTED',
              reason: 'Efficiency score engine is pending HR policy calibration.',
            },
            activity: { status: 'OK', data: [] },
          } as EmployeeOverviewResponse,
          canEdit: true,
          canArchive: true,
          canRollback: false,
        };

      case 'error-state':
        return {
          profile: {
            employee: {
              id: 'emp-err',
              employeeId: 'EMP-9999',
              fullName: 'Fatima Al Mansoori',
              dateOfJoin: '2023-01-15',
              status: 'Active',
              companyName: 'DIEZ Authority',
              employmentType: 'Permanent',
              currentVersionNo: 5,
            },
            extras: {
              fields: {
                position: 'Senior Director of Strategic Development',
                department: 'Corporate Strategy & Development',
                location: 'Dubai Airport Freezone',
                workEmail: 'fatima.almansoori@diez.ae',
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
            version: 5,
          } as unknown as EmployeeProfile,
          overview: {
            employeeId: 'emp-err',
            version: { current: 5, viewing: 5, isCurrent: true },
            archived: null,
            scheduledChanges: [],
            organization: {
              status: 'ERROR',
              requestId: 'REQ-ORG-9981',
            },
            approvalRoute: {
              status: 'OK',
              data: {
                routes: [
                  {
                    processLabel: 'Leave requests',
                    scopeLabel: 'Leave requests',
                    steps: [
                      {
                        order: 1,
                        roleLabel: 'Line Manager',
                        state: 'RESOLVED',
                        approver: {
                          employeeId: 'MGR-01',
                          displayName: 'David Miller',
                          designation: 'Director',
                          initials: 'DM',
                          canOpen: true,
                        },
                        conditionText: 'Standard approval',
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
                  { planName: 'Annual Leave', entitled: 25, used: 10, pending: 2, available: 13, unit: 'days' },
                ],
                nextBooking: null,
              },
            },
            attendance: {
              status: 'NOT_CONNECTED',
              reason: 'Attendance biometric synchronization is scheduled for deployment in the upcoming release.',
            },
            efficiency: {
              status: 'NOT_CONNECTED',
              reason: 'Efficiency score engine is pending HR policy calibration.',
            },
            activity: {
              status: 'OK',
              data: [
                {
                  id: 'act-1',
                  at: '2026-10-22T08:00:00Z',
                  actorName: 'System Administrator',
                  summary: 'Updated profile details',
                  versionNo: 5,
                  tab: 'personal',
                },
              ],
            },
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
              status: 'Inactive',
              employmentType: 'Permanent',
              companyName: 'DIEZ Operations',
              currentVersionNo: 6,
              archivedOn: '2026-10-12T09:30:00Z',
            },
            extras: {
              fields: {
                position: 'Senior Operations Lead',
                department: 'Logistics Operations',
                location: 'Dubai Airport Freezone',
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
          } as unknown as EmployeeProfile,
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
              status: 'Active',
              companyName: 'DIEZ Authority',
              employmentType: 'Permanent',
              currentVersionNo: 5,
            },
            extras: {
              fields: {
                position: 'Senior Director of Strategic Development',
                department: 'Corporate Strategy & Development',
                location: 'Dubai Airport Freezone',
                workEmail: 'fatima.almansoori@diez.ae',
                outsourced: false,
              },
              lists: {},
              reviewed: [],
            },
            sections: [
              'overview', 'personal', 'contact', 'languages', 'additional',
              'qualification', 'experience', 'skills', 'awards', 'disciplinary',
              'family', 'sponsorship', 'documents', 'benefits', 'tenancy',
              'assign', 'approval', 'religiousLeave',
            ].map((id) => ({ id, complete: true, status: 'APPROVED', missing: [] })),
            documents: [{ id: 'doc-1', documentType: 'Passport' }],
            version: 5,
          } as unknown as EmployeeProfile,
          overview: {
            employeeId: 'emp-comp',
            version: { current: 5, viewing: viewingVer, isCurrent: !isAsOf },
            archived: null,
            scheduledChanges: [
              {
                id: 'sc-1',
                sectionLabel: 'Job Grade',
                summary: 'Grade promotional progression to Grade 11 takes effect on 1 Dec 2026.',
                effectiveFrom: '2026-12-01',
              },
            ],
            organization: {
              status: 'OK',
              data: {
                path: [
                  { id: 'u1', name: 'Executive Directorate' },
                  { id: 'u2', name: 'Strategic Planning' },
                ],
                manager: {
                  employeeId: 'MGR-001',
                  displayName: 'Hussain Al-Nuaimi',
                  designation: 'Chief Operating Officer',
                  initials: 'HN',
                  canOpen: true,
                },
                self: {
                  employeeId: 'emp-comp',
                  displayName: 'Fatima Al Mansoori',
                  designation: 'Senior Director of Strategic Development',
                  initials: 'FA',
                  canOpen: false,
                },
                peers: {
                  total: 1,
                  items: [
                    {
                      employeeId: 'PEER-001',
                      displayName: 'Zaid Al-Marzouqi',
                      designation: 'Director of Policy',
                      initials: 'ZM',
                      canOpen: true,
                    },
                  ],
                },
                directReports: {
                  total: 2,
                  items: [
                    {
                      employeeId: 'REP-001',
                      displayName: 'Mariam Al-Kaabi',
                      designation: 'Senior Analyst',
                      initials: 'MK',
                      canOpen: true,
                    },
                    {
                      employeeId: 'REP-002',
                      displayName: 'Sultan Al-Shamsi',
                      designation: 'Strategy Associate',
                      initials: 'SS',
                      canOpen: true,
                    },
                  ],
                },
              },
            },
            approvalRoute: {
              status: 'OK',
              data: {
                routes: [
                  {
                    processLabel: 'Leave requests',
                    scopeLabel: 'Leave requests',
                    steps: [
                      {
                        order: 1,
                        roleLabel: 'Line Manager',
                        state: 'RESOLVED',
                        approver: {
                          employeeId: 'MGR-001',
                          displayName: 'Hussain Al-Nuaimi',
                          designation: 'Chief Operating Officer',
                          initials: 'HN',
                          canOpen: true,
                        },
                        conditionText: 'Always applies',
                      },
                      {
                        order: 2,
                        roleLabel: 'Department Head',
                        state: 'RESOLVED',
                        approver: {
                          employeeId: 'DH-001',
                          displayName: 'Dr. Rashid Al-Falasi',
                          designation: 'Managing Director',
                          initials: 'RF',
                          canOpen: true,
                        },
                        conditionText: 'When duration > 5 days',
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
                  { planName: 'Annual Leave', entitled: 30, used: 12, pending: 2, available: 16, unit: 'days' },
                  { planName: 'Sick Leave', entitled: 15, used: 0, pending: 0, available: 15, unit: 'days' },
                ],
                nextBooking: {
                  from: '2026-11-15',
                  to: '2026-11-20',
                  days: 5,
                  planName: 'Annual Leave',
                  statusLabel: 'Approved',
                },
              },
            },
            attendance: {
              status: 'NOT_CONNECTED',
              reason: 'Attendance biometric synchronization is scheduled for deployment in the upcoming release.',
            },
            efficiency: {
              status: 'NOT_CONNECTED',
              reason: 'Efficiency score engine is pending HR policy calibration.',
            },
            activity: {
              status: 'OK',
              data: [
                {
                  id: 'evt-1',
                  at: '2026-10-31T09:15:00Z',
                  actorName: 'Hussain Al-Nuaimi',
                  summary: 'Approved annual leave request for Nov 2026',
                  versionNo: 5,
                  tab: 'leave',
                },
                {
                  id: 'evt-2',
                  at: '2026-10-15T14:30:00Z',
                  actorName: 'Fatima Al Mansoori',
                  summary: 'Updated contact details and phone number',
                  versionNo: 4,
                  tab: 'contact',
                },
              ],
            },
          } as EmployeeOverviewResponse,
          canEdit: true,
          canArchive: true,
          canRollback: false,
        };
    }
  }, [scenario, asOfParam]);

  const completeness = React.useMemo(() => {
    if (!profile) {
      return {
        completedCount: 0,
        totalCount: 18,
        percentage: 0,
        remainingCount: 18,
        tabs: {} as any,
        missingItems: [],
      };
    }
    return calculateProfileCompleteness(profile);
  }, [profile]);

  React.useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const scrollContainer = document.getElementById('main-content');

    const updateVisibility = () => {
      if (!sentinel) return;
      const rect = sentinel.getBoundingClientRect();
      const containerTop = scrollContainer
        ? scrollContainer.getBoundingClientRect().top
        : 56;
      setIsScrolledPastHeader(rect.top <= containerTop);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        const rootTop = entry.rootBounds
          ? entry.rootBounds.top
          : scrollContainer
          ? scrollContainer.getBoundingClientRect().top
          : 56;
        setIsScrolledPastHeader(!entry.isIntersecting && entry.boundingClientRect.top <= rootTop);
      },
      {
        root: scrollContainer || null,
        threshold: 0,
        rootMargin: scrollContainer ? '0px' : '-56px 0px 0px 0px',
      },
    );

    observer.observe(sentinel);
    updateVisibility();

    const scrollTarget = scrollContainer || window;
    scrollTarget.addEventListener('scroll', updateVisibility, { passive: true });

    return () => {
      observer.disconnect();
      scrollTarget.removeEventListener('scroll', updateVisibility);
    };
  }, [profile]);

  if (scenario === 'loading' || !profile) {
    return (
      <div id="test-detail-root" className="min-h-screen bg-background space-y-5 px-4 py-5 sm:px-6">
        <EmployeeDetailHeaderSkeleton />
        <div className="flex flex-col gap-6 min-[1280px]:flex-row min-[1280px]:items-start">
          <EmployeeDetailRailSkeleton />
          <main className="min-w-0 flex-1">
            <EmployeeDetailContentSkeleton />
          </main>
        </div>
      </div>
    );
  }

  const isAsOf = Boolean(asOfParam);
  const crumbs = [
    { label: 'Workforce', href: '/app/workforce' },
    { label: 'Employees', href: '/app/employees' },
    { label: String(profile.employee.fullName || 'Employee Details'), current: true },
  ];

  return (
    <div
      id="test-detail-root"
      dir={dirParam === 'rtl' ? 'rtl' : 'ltr'}
      className="min-h-screen bg-background space-y-5 px-4 py-5 sm:px-6"
    >
      <PageBarBreadcrumbs crumbs={crumbs} />

      <EmployeeDetailHeader
        profile={profile}
        overview={overview}
        canEdit={canEdit && userCanEdit && !isAsOf}
        canArchive={canArchive && userCanArchive && !isAsOf}
        canRollback={canRollback && userCanRollback}
        canViewHistory={userCanViewHistory}
        onOpenVersions={() => setActiveTab('history')}
        onNavigateTab={(tab) => setActiveTab(tab as DetailTabKey)}
      />

      {/* Sentinel for sticky header intersection detection */}
      <div ref={sentinelRef} className="h-px w-full pointer-events-none" aria-hidden="true" />

      <EmployeeCompactHeader
        profile={profile}
        overview={overview}
        visible={showCompact || isScrolledPastHeader}
        canEdit={canEdit && userCanEdit && !isAsOf}
        canViewHistory={userCanViewHistory}
      />

      <EmployeeDetailBanners
        version={overview?.version}
        archived={isReinstated ? null : overview?.archived}
        scheduledChanges={(overview?.scheduledChanges || []).filter(
          (sc) => !cancelledScheduledIds.includes(sc.id)
        )}
        canRollback={canRollback && userCanRollback}
        canEdit={canEdit && userCanEdit && !isAsOf}
        onReturnToCurrent={() => {
          const next = new URLSearchParams(searchParams.toString());
          next.delete('asOfVersion');
          const qs = next.toString();
          router.push(qs ? `${pathname}?${qs}` : pathname);
        }}
        onConfirmReinstate={() => setIsReinstated(true)}
        onCancelScheduledChange={(change) => setCancelledScheduledIds((prev) => [...prev, change.id])}
      />

      <div className="flex flex-col gap-6 min-[1280px]:flex-row min-[1280px]:items-start">
        <EmployeeDetailRail
          activeTab={activeTab}
          onTabChange={setActiveTab}
          completeness={completeness}
          hasVersions={true}
          versionNo={overview?.version?.current || 1}
          canViewHistory={userCanViewHistory}
        />

        <main aria-label="Employee detail tab content" className="min-w-0 flex-1">
          <div
            id="employee-detail-content-zone"
            data-testid="employee-detail-content"
            className="min-w-0 rounded-2xl border border-border/70 bg-card p-6 shadow-2xs"
          >
            <div className="flex items-center justify-between border-b border-border/60 pb-4">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-foreground">
                  {activeTab === 'overview'
                    ? 'Overview'
                    : activeTab.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {activeTab === 'overview'
                    ? 'Key organization, approval, leave and operational facts for this employee.'
                    : `Details and records for ${activeTab}.`}
                </p>
              </div>
            </div>

            {activeTab === 'overview' && (
              <div className="mt-6 space-y-6">
                <div
                  className={cn(
                    'flex flex-col gap-6 items-start',
                    "min-[1280px]:grid min-[1280px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] min-[1280px]:[grid-template-areas:'hierarchy_todo'_'general_operations']",
                    "min-[1680px]:grid-cols-[minmax(0,3.6fr)_minmax(0,5.4fr)_minmax(0,3fr)] min-[1680px]:[grid-template-areas:'todo_hierarchy_operations'_'general_hierarchy_operations']"
                  )}
                  data-testid="overview-zone-container"
                >
                  {/* Hierarchy Block */}
                  <div className="flex flex-col gap-6 w-full [grid-area:hierarchy] order-1 min-[1280px]:order-none">
                    <OrganizationCard
                      envelope={overview?.organization}
                      employeeId={profile.employee.id || 'emp-id'}
                      canEdit={canEdit && userCanEdit && !isAsOf}
                      isAsOf={isAsOf}
                      onRetry={() => {}}
                    />
                    <ApprovalRouteCard
                      envelope={overview?.approvalRoute}
                      employeeId={profile.employee.id || 'emp-id'}
                      canEdit={canEdit && userCanEdit && !isAsOf}
                      isAsOf={isAsOf}
                    />
                  </div>

                  {/* To Do Block */}
                  <div className="flex flex-col gap-6 w-full [grid-area:todo] order-2 min-[1280px]:order-none">
                    <ToDoCard
                      completeness={completeness}
                      employeeId={profile.employee.id || 'emp-id'}
                      canEdit={canEdit && userCanEdit && !isAsOf}
                      isAsOf={isAsOf}
                      onNavigateTab={(tab) => setActiveTab(tab)}
                    />
                  </div>

                  {/* General Details Block */}
                  <div className="flex flex-col gap-6 w-full [grid-area:general] order-3 min-[1280px]:order-none">
                    <GeneralDetailsCard
                      profile={profile}
                      canEdit={canEdit && userCanEdit && !isAsOf}
                      isAsOf={isAsOf}
                      onNavigateTab={(tab) => setActiveTab(tab)}
                    />
                  </div>

                  {/* Operations Block */}
                  <div className="flex flex-col gap-6 w-full [grid-area:operations] order-4 min-[1280px]:order-none">
                    <LeaveBalanceCard
                      envelope={overview?.leave}
                      employeeId={profile.employee.id || 'emp-id'}
                      isAsOf={isAsOf}
                    />
                    <AttendanceCard
                      envelope={overview?.attendance}
                      isAsOf={isAsOf}
                    />
                    <EfficiencyCard
                      envelope={overview?.efficiency}
                      isAsOf={isAsOf}
                    />
                    <RecentActivityCard
                      envelope={overview?.activity}
                      canViewHistory={userCanViewHistory}
                      onNavigateTab={(tab) => setActiveTab(tab)}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
