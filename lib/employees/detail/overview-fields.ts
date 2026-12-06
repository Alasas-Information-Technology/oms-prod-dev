import { formatDate } from '@/lib/datetime';
import type { DetailTabKey } from '@/components/oms/employees/detail/types';
import type { EmployeeProfile } from '@/lib/api/employees';

export interface OverviewFieldSpec {
  key: string;
  label: string;
  type?: 'text' | 'date' | 'email' | 'phone' | 'friendly';
  getValue?: (profile: EmployeeProfile) => unknown;
}

export interface OverviewCardConfig {
  id: string;
  title: string;
  targetTab: DetailTabKey;
  defaultVisibleCount: number;
  fields: OverviewFieldSpec[];
}

/**
 * Mapping of field keys to their corresponding section/tab in EmployeeForm edit experience.
 */
export const FIELD_TO_TAB_MAP: Record<string, string> = {
  // personal & demographics
  dateOfBirth: 'personal',
  gender: 'personal',
  nationality: 'personal',
  religion: 'personal',
  placeOfBirth: 'personal',
  countryOfBirth: 'personal',
  motherTongue: 'personal',
  bloodGroup: 'personal',
  maritalStatus: 'personal',
  anniversaryDate: 'personal',
  firstName: 'personal',
  middleName: 'personal',
  lastName: 'personal',
  height: 'personal',
  weight: 'personal',

  // contact
  workEmail: 'contact',
  personalEmail: 'contact',
  mobile: 'contact',
  alternateMobile: 'contact',
  residencePhone: 'contact',
  present_address: 'contact',
  permanent_address: 'contact',

  // employment & assignment
  dateOfJoin: 'overview',
  joiningDate: 'overview',
  employmentType: 'overview',
  companyName: 'assign',
  reportingManager: 'assign',
  reportingManagerId: 'assign',
  grade: 'assign',
  gradeId: 'assign',
  gradeName: 'assign',
  probationEndDate: 'assign',
  contractEndDate: 'assign',
  workArrangement: 'assign',
  noticePeriodDays: 'assign',

  designationId: 'assign',
  position: 'assign',
  orgUnitId: 'assign',
  vendorId: 'assign',
  assignment: 'assign',
  emergencyContacts: 'contact',
  emergency_contacts: 'contact',
  // location
  location: 'assign',
  officeLocation: 'assign',
  businessUnit: 'assign',
  section: 'assign',
  siteCode: 'assign',
  shift: 'assign',
  costCenter: 'assign',

  additional: 'additional',
  overview: 'overview',
  career: 'career',
  // collections & records
  languages: 'languages',
  skills: 'skills',
  qualification: 'qualification',
  qualifications: 'qualification',
  experience: 'experience',
  family: 'family',
  documents: 'documents',
  benefits: 'benefits',
  tenancy: 'tenancy',
  tenancyStartDate: 'tenancy',
  tenancyEndDate: 'tenancy',
  disciplinary: 'disciplinary',
  awards: 'awards',
  sponsorship: 'sponsorship',
  religiousLeave: 'religiousLeave',
};

/**
 * Generates the deep link URL to open the existing edit experience at the right
 * tab and focuses the target field.
 *
 * @param employeeId The employee ID / UUID.
 * @param gap Either a fieldKey string, sectionKey string, or gap object.
 * @returns Fully formatted edit URL with query parameters and hash anchor.
 */
export function employeeFixLink(
  employeeId: string,
  gap: string | { fieldKey: string; sectionKey?: string }
): string {
  const encId = encodeURIComponent(employeeId.trim());

  if (typeof gap === 'string') {
    const cleanGap = gap.trim();
    const resolvedTab = /^(present|permanent)_/.test(cleanGap) ? 'contact' : FIELD_TO_TAB_MAP[cleanGap] || cleanGap;
    const isSection = Object.values(FIELD_TO_TAB_MAP).includes(cleanGap);

    if (isSection) {
      return `/app/employees/${encId}?edit=${encodeURIComponent(cleanGap)}`;
    }

    return `/app/employees/${encId}?edit=${encodeURIComponent(resolvedTab)}&field=${encodeURIComponent(cleanGap)}`;
  }

  const { fieldKey, sectionKey } = gap;
  const tab = FIELD_TO_TAB_MAP[fieldKey] || (sectionKey && (FIELD_TO_TAB_MAP[sectionKey] || sectionKey)) || 'personal';
  return `/app/employees/${encId}?edit=${encodeURIComponent(tab)}&field=${encodeURIComponent(fieldKey)}`;
}

/**
 * Extracts a field value from EmployeeProfile (checking extras.fields first, then employee root).
 */
export function extractProfileValue(profile: EmployeeProfile, key: string): unknown {
  const f = profile?.extras?.fields as Record<string, unknown> | undefined;
  const e = profile?.employee as Record<string, unknown> | undefined;

  // Direct check in extras.fields
  if (f && f[key] !== undefined && f[key] !== null && f[key] !== '') {
    return f[key];
  }

  // Check aliases in extras.fields
  if (key === 'workEmail' && f?.work_email) return f.work_email;
  if (key === 'alternateMobile' && f?.alternate_mobile) return f.alternate_mobile;
  if (key === 'dateOfJoin' && (f?.joiningDate || f?.date_of_join)) {
    return f.joiningDate || f.date_of_join;
  }

  // Direct check in employee root
  if (e && e[key] !== undefined && e[key] !== null && e[key] !== '') {
    return e[key];
  }

  // Check aliases in employee root
  if (key === 'dateOfJoin' && e?.dateOfJoin) return e.dateOfJoin;
  if (key === 'officeLocation' && (e?.location || f?.location)) return e?.location || f?.location;
  if (key === 'grade' && (f?.gradeName || f?.gradeId || e?.gradeName || e?.gradeId)) {
    return f?.gradeName || e?.gradeName || f?.gradeId || e?.gradeId;
  }

  return undefined;
}

/**
 * Formats a raw value into a human-friendly string.
 * Avoids any raw codes, enum symbols, or technical keywords.
 */
export function formatFieldValue(
  value: unknown,
  type?: OverviewFieldSpec['type']
): string | null {
  if (value === null || value === undefined) return null;

  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }

  if (typeof value === 'object') {
    // If it's an object with label/name/value
    const obj = value as Record<string, unknown>;
    if (obj.name) return String(obj.name);
    if (obj.label) return String(obj.label);
    if (obj.value) return String(obj.value);
    return null;
  }

  const str = String(value).trim();
  if (!str || str.toLowerCase() === 'not provided' || str.toLowerCase() === 'null') {
    return null;
  }

  if (type === 'date') {
    const formatted = formatDate(str);
    return formatted || str;
  }

  if (type === 'friendly') {
    return str
      .replace(/[_-]+/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase());
  }

  return str;
}

/**
 * Excluded keys per spec Section 4.3:
 * "Excludes what the header already shows: names, code, status, department, designation"
 */
export const EXCLUDED_OVERVIEW_FIELD_KEYS = new Set([
  'fullName',
  'firstName',
  'middleName',
  'lastName',
  'employeeId',
  'code',
  'status',
  'department',
  'designation',
  'position',
]);

/**
 * Four cards config for the General Details zone per spec 4.3.
 * 4 fields displayed by default per card.
 */
export const OVERVIEW_CARDS_CONFIG: OverviewCardConfig[] = [
  {
    id: 'employment',
    title: 'Employment',
    targetTab: 'assignment',
    defaultVisibleCount: 4,
    fields: [
      {
        key: 'dateOfJoin',
        label: 'Joining Date',
        type: 'date',
        getValue: (p) => extractProfileValue(p, 'dateOfJoin') || p.employee?.dateOfJoin,
      },
      {
        key: 'employmentType',
        label: 'Employment Type',
        type: 'friendly',
        getValue: (p) => extractProfileValue(p, 'employmentType') || p.employee?.employmentType,
      },
      {
        key: 'companyName',
        label: 'Company Name',
        type: 'text',
        getValue: (p) => extractProfileValue(p, 'companyName') || p.employee?.companyName,
      },
      {
        key: 'reportingManager',
        label: 'Reporting Manager',
        type: 'text',
        getValue: (p) =>
          extractProfileValue(p, 'reportingManager') ||
          extractProfileValue(p, 'reporting_manager_name'),
      },
      {
        key: 'grade',
        label: 'Grade',
        type: 'text',
        getValue: (p) => extractProfileValue(p, 'grade'),
      },
      {
        key: 'probationEndDate',
        label: 'Probation End Date',
        type: 'date',
        getValue: (p) => extractProfileValue(p, 'probationEndDate'),
      },
      {
        key: 'contractEndDate',
        label: 'Contract End Date',
        type: 'date',
        getValue: (p) => extractProfileValue(p, 'contractEndDate'),
      },
      {
        key: 'workArrangement',
        label: 'Arrangement',
        type: 'friendly',
        getValue: (p) => extractProfileValue(p, 'workArrangement'),
      },
    ],
  },
  {
    id: 'personal',
    title: 'Personal Information',
    targetTab: 'personal',
    defaultVisibleCount: 4,
    fields: [
      {
        key: 'dateOfBirth',
        label: 'Date of Birth',
        type: 'date',
        getValue: (p) => extractProfileValue(p, 'dateOfBirth') || p.employee?.dateOfBirth,
      },
      {
        key: 'gender',
        label: 'Gender',
        type: 'friendly',
        getValue: (p) => extractProfileValue(p, 'gender'),
      },
      {
        key: 'nationality',
        label: 'Nationality',
        type: 'text',
        getValue: (p) => extractProfileValue(p, 'nationality'),
      },
      {
        key: 'religion',
        label: 'Religion',
        type: 'text',
        getValue: (p) => extractProfileValue(p, 'religion'),
      },
      {
        key: 'maritalStatus',
        label: 'Marital Status',
        type: 'friendly',
        getValue: (p) => extractProfileValue(p, 'maritalStatus'),
      },
      {
        key: 'placeOfBirth',
        label: 'Place of Birth',
        type: 'text',
        getValue: (p) => extractProfileValue(p, 'placeOfBirth'),
      },
      {
        key: 'countryOfBirth',
        label: 'Country of Birth',
        type: 'text',
        getValue: (p) => extractProfileValue(p, 'countryOfBirth'),
      },
      {
        key: 'motherTongue',
        label: 'Mother Tongue',
        type: 'text',
        getValue: (p) => extractProfileValue(p, 'motherTongue'),
      },
    ],
  },
  {
    id: 'contact',
    title: 'Contact Information',
    targetTab: 'personal',
    defaultVisibleCount: 4,
    fields: [
      {
        key: 'workEmail',
        label: 'Work Email',
        type: 'email',
        getValue: (p) =>
          extractProfileValue(p, 'workEmail') ||
          extractProfileValue(p, 'work_email') ||
          p.employee?.email,
      },
      {
        key: 'personalEmail',
        label: 'Personal Email',
        type: 'email',
        getValue: (p) => extractProfileValue(p, 'personalEmail'),
      },
      {
        key: 'mobile',
        label: 'Mobile',
        type: 'phone',
        getValue: (p) => extractProfileValue(p, 'mobile') || p.employee?.phone,
      },
      {
        key: 'alternateMobile',
        label: 'Alternative Phone',
        type: 'phone',
        getValue: (p) => extractProfileValue(p, 'alternateMobile'),
      },
      {
        key: 'residencePhone',
        label: 'Residence Phone',
        type: 'phone',
        getValue: (p) => extractProfileValue(p, 'residencePhone'),
      },
      {
        key: 'present_address',
        label: 'Present Address',
        type: 'text',
        getValue: (p) => extractProfileValue(p, 'present_address'),
      },
    ],
  },
  {
    id: 'work-location',
    title: 'Work Location',
    targetTab: 'assignment',
    defaultVisibleCount: 4,
    fields: [
      {
        key: 'location',
        label: 'Office Location',
        type: 'text',
        getValue: (p) => extractProfileValue(p, 'location') || p.employee?.location,
      },
      {
        key: 'businessUnit',
        label: 'Business Unit',
        type: 'text',
        getValue: (p) => extractProfileValue(p, 'businessUnit') || p.employee?.businessUnit,
      },
      {
        key: 'section',
        label: 'Section',
        type: 'text',
        getValue: (p) => extractProfileValue(p, 'section') || p.employee?.section,
      },
      {
        key: 'siteCode',
        label: 'Site Code',
        type: 'text',
        getValue: (p) => extractProfileValue(p, 'siteCode') || p.employee?.siteCode,
      },
      {
        key: 'shift',
        label: 'Shift',
        type: 'text',
        getValue: (p) => extractProfileValue(p, 'shift') || p.employee?.shift,
      },
      {
        key: 'costCenter',
        label: 'Cost Center',
        type: 'text',
        getValue: (p) => extractProfileValue(p, 'costCenter') || p.employee?.costCenter,
      },
    ],
  },
];
