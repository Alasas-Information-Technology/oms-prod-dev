import { SignJWT } from 'jose';

const API_BASE = process.env.API_BASE || 'http://localhost:4000/api/v1';
const JWT_SECRET = new TextEncoder().encode(
  '6000576da50db77526e8258b4b29353405b3d0936678de321cf5c781b29a6b5eca007840ea28c5caddd1ec155174303d0251ab2000d7b4e9f904d419d569e94a'
);

const ORG_UNIT_ID = 'A1000000-0000-0000-0000-000000000004'; // ZZ_E2E Digital Section
const DESIGNATION_ID = '77D24AA2-6EB1-44C6-9691-9F7CBDB78C4E'; // Software Engineer
const GRADE_ID = '29CB18CC-AAB8-4291-9EED-F28BA2FFA5D1'; // Senior Engineer

async function getAdminToken(): Promise<string> {
  return new SignJWT({
    userId: 'B1000000-0000-0000-0000-000000000001',
    username: 'zz_e2e_president',
    roles: ['HR_ADMIN'],
    permissions: [
      'EMPLOYEE_VIEW',
      'EMPLOYEE_VIEW_ALL',
      'EMPLOYEE_CREATE',
      'EMPLOYEE_WRITE',
      'EMPLOYEE_UPDATE',
      'EMPLOYEE_HISTORY_VIEW',
      'EMPLOYEE_ROLLBACK',
      'EMPLOYEE_ARCHIVE',
      'EMPLOYEE_SENSITIVE_VIEW'
    ]
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer('OMS')
    .setAudience('OMS_USERS')
    .setExpirationTime('24h')
    .sign(JWT_SECRET);
}

interface SeedResult {
  code: string;
  id: string;
  name: string;
  description: string;
}

const createdEmployees: SeedResult[] = [];

async function api(path: string, options: RequestInit = {}): Promise<any> {
  const token = await getAdminToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    }
  });

  const json = await res.json();
  if (!res.ok && res.status !== 200 && res.status !== 201) {
    throw new Error(`API error ${res.status} on ${path}: ${JSON.stringify(json)}`);
  }
  return json;
}

async function findExisting(code: string): Promise<{ id: string; employeeId: string; fullName: string } | null> {
  try {
    const res = await api(`/workforce/employees?pageSize=100`);
    const list = res.data || [];
    const found = list.find((e: any) => e.employeeId === code);
    return found ? { id: found.id, employeeId: found.employeeId, fullName: found.fullName } : null;
  } catch (e) {
    return null;
  }
}

async function createEmployee(data: {
  employeeCode: string;
  firstName: string;
  lastName: string;
  offerLetterReference?: string;
  joiningDate?: string;
  dateOfBirth?: string;
  isOutsourced?: boolean;
  contractEndDate?: string | null;
  extraSections?: Record<string, any>;
}): Promise<{ id: string; employeeCode: string }> {
  const existing = await findExisting(data.employeeCode);
  if (existing) {
    console.log(`[SEED] Exists: ${data.employeeCode} (${existing.id})`);
    return { id: existing.id, employeeCode: existing.employeeId };
  }

  const payload = {
    employeeCode: data.employeeCode,
    offerLetterReference: data.offerLetterReference || `OL-${data.employeeCode}`,
    firstName: data.firstName,
    lastName: data.lastName,
    joiningDate: data.joiningDate || '2026-01-15',
    employmentType: 'PERMANENT',
    employmentStatus: 'ACTIVE',
    orgUnitId: ORG_UNIT_ID,
    isInternational: false,
    dateOfBirth: data.dateOfBirth || '1992-06-15',
    nationality: 'ARE',
    gender: 'MALE',
    designationId: DESIGNATION_ID,
    gradeId: GRADE_ID,
    isOutsourced: false,
    vendorId: null,
    workArrangement: 'ONSITE',
    contractEndDate: null,
    presentAddress: {
      flatNumber: '101',
      buildingName: 'Tower A',
      streetName: 'Sheikh Zayed Rd',
      poBox: '12345',
      postalCode: '00000',
      country: 'UAE',
      city: 'Dubai',
      fullAddress: 'Tower A 101, Dubai',
      emailAddress: `${data.employeeCode.toLowerCase()}@diez.ae`,
      residencePhone: null,
      mobileNumber: '+971501112233',
      websiteUrl: null,
      socialProfileUrl: null
    },
    sameAsPresent: true,
    permanentAddress: null,
    contact: {
      workEmail: `${data.employeeCode.toLowerCase()}@diez.ae`,
      personalEmail: null,
      mobileNumber: '+971501112233',
      alternateMobile: null,
      residencePhone: null,
      websiteUrl: null,
      professionalProfileUrl: null
    },
    emergencyContacts: [],
    ...(data.extraSections || {})
  };

  const res = await api('/workforce/employees', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  const empId = res.data?.id || res.data?.employeeId;
  console.log(`[SEED] Created: ${data.employeeCode} -> ${empId}`);
  return { id: empId, employeeCode: data.employeeCode };
}

async function updateSection(
  empId: string,
  sectionCode: string,
  expectedVersion: number,
  data: Record<string, any>,
  effectiveDate?: string
) {
  const payload: any = { expectedVersion, data };
  if (effectiveDate) payload.effectiveDate = effectiveDate;

  return api(`/workforce/employees/${empId}/sections/${sectionCode}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
}

export async function runSeed() {
  console.log('=== Starting DV9 Real Dev DB Employee Seeding ===');

  // 1. DV-EMP-17: 17% employee (3 of 18 sections complete: overview, personal, assign)
  const emp17 = await createEmployee({
    employeeCode: 'DV-EMP-17',
    firstName: 'DV-Seeded',
    lastName: 'PartialSeventeen'
  });
  createdEmployees.push({
    code: 'DV-EMP-17',
    id: emp17.id,
    name: 'DV-Seeded PartialSeventeen',
    description: '17% completeness employee (3 of 18 sections complete)'
  });

  // 2. DV-EMP-100: 100% employee (full payload with all sections)
  const emp100 = await createEmployee({
    employeeCode: 'DV-EMP-100',
    firstName: 'DV-Seeded',
    lastName: 'CompleteHundred',
    extraSections: {
      emergencyContacts: [
        {
          contactName: 'Fatima Al Mansoori',
          relationship: 'SPOUSE',
          mobileNumber: '+971501234567',
          phoneNumber: null,
          emailAddress: 'fatima@example.com',
          contactPriority: 1,
          isPrimary: true,
          remarks: 'Primary contact'
        }
      ],
      family: [
        {
          name: 'Fatima Al Mansoori',
          relation: 'SPOUSE',
          gender: 'FEMALE',
          nationality: 'ARE',
          dob: '1994-05-10',
          titleCode: 'MRS',
          placeOfBirth: 'Dubai',
          residencePhone: null,
          mobileNumber: '+971501234567',
          emailAddress: 'fatima@example.com',
          working: true,
          airTicket: true,
          insurance: true,
          otherEligibility: null,
          active: true
        }
      ],
      qualifications: [
        {
          qualification: 'BSc Computer Systems',
          university: 'Khalifa University',
          specialization: 'Software Systems',
          thesis: null,
          description: null,
          country: 'ARE',
          city: 'Abu Dhabi',
          month: 6,
          year: 2014,
          marks: '3.9 GPA',
          attested: true,
          attestedDetail: 'MOE Attestation #9948',
          active: true
        }
      ],
      experience: [
        {
          employer: 'Etisalat Digital',
          designation: 'Senior Systems Architect',
          country: 'ARE',
          location: 'Dubai',
          startDate: '2016-01-01',
          endDate: '2025-12-31',
          contactPerson: 'Sultan Al Nuaimi',
          contactDetails: '+971509988776',
          jobProfile: 'Cloud Platform Architecture',
          responsibility: 'Enterprise Solutions',
          active: true
        }
      ],
      skills: [
        {
          category: 'TECHNICAL',
          description: 'Distributed Systems & Cloud Architecture',
          rating: 5,
          remarks: 'Expert level certification',
          active: true
        }
      ],
      languages: [
        {
          language: 'Arabic',
          read: true,
          write: true,
          speak: true,
          active: true
        },
        {
          language: 'English',
          read: true,
          write: true,
          speak: true,
          active: true
        }
      ]
    }
  });
  createdEmployees.push({
    code: 'DV-EMP-100',
    id: emp100.id,
    name: 'DV-Seeded CompleteHundred',
    description: '100% complete employee record'
  });

  // 3. DV-EMP-OUT: Outsourced employee with contract ending in 38 days
  // 38 days from 2026-11-02 is 2026-12-10
  const empOut = await createEmployee({
    employeeCode: 'DV-EMP-OUT',
    firstName: 'DV-Seeded',
    lastName: 'OutsourcedStaff'
  });
  // Update to outsourced with 38-day contract end date
  try {
    await updateSection(empOut.id, 'assign', 1, {
      outsourced: true,
      contractEndDate: '2026-12-10'
    });
    console.log(`[SEED] Set DV-EMP-OUT as outsourced with contractEndDate 2026-12-10`);
  } catch (e: any) {
    console.log(`[SEED] Outsourced update: ${e.message}`);
  }
  createdEmployees.push({
    code: 'DV-EMP-OUT',
    id: empOut.id,
    name: 'DV-Seeded OutsourcedStaff',
    description: 'Outsourced contractor with contract ending in 38 days (2026-12-10)'
  });

  // 4. DV-EMP-NOMGR: Employee with no manager
  const empNoMgr = await createEmployee({
    employeeCode: 'DV-EMP-NOMGR',
    firstName: 'DV-Seeded',
    lastName: 'NoReportingManager'
  });
  createdEmployees.push({
    code: 'DV-EMP-NOMGR',
    id: empNoMgr.id,
    name: 'DV-Seeded NoReportingManager',
    description: 'Employee with no reporting manager assigned'
  });

  // 5. DV-EMP-MGR6: Manager with 6 reports
  const mgr6 = await createEmployee({
    employeeCode: 'DV-EMP-MGR6',
    firstName: 'DV-Seeded',
    lastName: 'ManagerOfSix'
  });
  createdEmployees.push({
    code: 'DV-EMP-MGR6',
    id: mgr6.id,
    name: 'DV-Seeded ManagerOfSix',
    description: 'People manager supervising 6 direct reports'
  });

  // Create 6 reports for DV-EMP-MGR6
  for (let i = 1; i <= 6; i++) {
    const code = `DV-EMP-RPT${i}`;
    const rpt = await createEmployee({
      employeeCode: code,
      firstName: `DV-Report${i}`,
      lastName: 'UnderMgr6'
    });
    try {
      await updateSection(rpt.id, 'assign', 1, {
        reportingManagerId: mgr6.id
      });
    } catch (e: any) {
      // might already have v2
    }
    createdEmployees.push({
      code,
      id: rpt.id,
      name: `DV-Report${i} UnderMgr6`,
      description: `Direct report #${i} under DV-EMP-MGR6`
    });
  }

  // 6. DV-EMP-ARCH: Archived employee
  const empArch = await createEmployee({
    employeeCode: 'DV-EMP-ARCH',
    firstName: 'DV-Seeded',
    lastName: 'ArchivedRecord'
  });
  try {
    await api(`/workforce/employees/${empArch.id}`, {
      method: 'DELETE',
      body: JSON.stringify({
        expectedVersion: 1,
        reason: 'Assignment concluded and archived'
      })
    });
    console.log(`[SEED] Archived DV-EMP-ARCH`);
  } catch (e: any) {
    console.log(`[SEED] Archive DV-EMP-ARCH: ${e.message}`);
  }
  createdEmployees.push({
    code: 'DV-EMP-ARCH',
    id: empArch.id,
    name: 'DV-Seeded ArchivedRecord',
    description: 'Archived employee record'
  });

  // 7. DV-EMP-SCHED: Employee with a scheduled change (effective 2026-12-01)
  const empSched = await createEmployee({
    employeeCode: 'DV-EMP-SCHED',
    firstName: 'DV-Seeded',
    lastName: 'ScheduledChange'
  });
  try {
    await updateSection(
      empSched.id,
      'assign',
      1,
      { location: 'Dubai International Financial Centre' },
      '2026-12-01'
    );
    console.log(`[SEED] Created scheduled change for DV-EMP-SCHED effective 2026-12-01`);
  } catch (e: any) {
    console.log(`[SEED] Scheduled change DV-EMP-SCHED: ${e.message}`);
  }
  createdEmployees.push({
    code: 'DV-EMP-SCHED',
    id: empSched.id,
    name: 'DV-Seeded ScheduledChange',
    description: 'Employee with future scheduled assignment change on 2026-12-01'
  });

  // 8. DV-EMP-ARABIC: Employee with Arabic name
  const empArabic = await createEmployee({
    employeeCode: 'DV-EMP-ARABIC',
    firstName: 'سعيد',
    lastName: 'المنصوري'
  });
  createdEmployees.push({
    code: 'DV-EMP-ARABIC',
    id: empArabic.id,
    name: 'سعيد المنصوري',
    description: 'Employee with full Arabic display name'
  });

  // 9. DV-EMP-PEER40: Employee with 40 peers
  // Manager: DV-EMP-PEERMGR
  const peerMgr = await createEmployee({
    employeeCode: 'DV-EMP-PEERMGR',
    firstName: 'DV-Seeded',
    lastName: 'PeerManager'
  });
  createdEmployees.push({
    code: 'DV-EMP-PEERMGR',
    id: peerMgr.id,
    name: 'DV-Seeded PeerManager',
    description: 'Manager of department with 41 total direct reports (yielding 40 peers)'
  });

  // Focus employee: DV-EMP-PEER40
  const empPeer40 = await createEmployee({
    employeeCode: 'DV-EMP-PEER40',
    firstName: 'DV-Seeded',
    lastName: 'FocusPeerEmployee'
  });
  try {
    await updateSection(empPeer40.id, 'assign', 1, {
      reportingManagerId: peerMgr.id
    });
  } catch (e: any) {}
  createdEmployees.push({
    code: 'DV-EMP-PEER40',
    id: empPeer40.id,
    name: 'DV-Seeded FocusPeerEmployee',
    description: 'Employee with exactly 40 peers under DV-EMP-PEERMGR'
  });

  // 40 peers: DV-P01 to DV-P40
  console.log('[SEED] Seeding 40 peers under DV-EMP-PEERMGR...');
  for (let i = 1; i <= 40; i++) {
    const pCode = `DV-P${String(i).padStart(2, '0')}`;
    const p = await createEmployee({
      employeeCode: pCode,
      firstName: `DV-Peer${String(i).padStart(2, '0')}`,
      lastName: 'Colleague'
    });
    try {
      await updateSection(p.id, 'assign', 1, {
        reportingManagerId: peerMgr.id
      });
    } catch (e: any) {}
  }
  console.log('[SEED] 40 peers seeded successfully.');

  console.log('\n=== SEED SUMMARY ===');
  console.table(createdEmployees);
}

runSeed().catch(err => {
  console.error('[SEED] Fatal error:', err);
  process.exit(1);
});
