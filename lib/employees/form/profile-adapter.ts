import type { EmployeeProfile } from '@/lib/api/employees';
import type { EmployeeRecord } from '@/components/oms/employees/employee-store';
import type { HrmsExtras, HrmsRow } from '@/components/oms/employees/employee-hrms';
import type { EmployeeFormData, SessionDocument } from './types';
import { completeness, requiredToCreate, type CompletenessResult } from './progress-engine';
import type { DetailTabKey, ProfileCompletenessSummary, TabProgress, MissingGapItem } from '@/components/oms/employees/detail/types';

/** Canonical mapping of Record tabs to their member legacy sections */
export const TAB_SECTIONS: Record<DetailTabKey, readonly string[]> = {
  overview: ['overview'],
  personal: ['personal', 'contact', 'languages', 'additional'],
  career: ['qualification', 'experience', 'skills', 'awards', 'disciplinary'],
  family: ['family', 'sponsorship'],
  documents: ['documents'],
  benefits: ['benefits', 'tenancy'],
  assignment: ['assign', 'approval'],
  activity: [],
  history: [],
};

const TAB_LABELS: Record<DetailTabKey, string> = {
  overview: 'Overview',
  personal: 'Personal Information',
  career: 'Career & Records',
  family: 'Family & Sponsorship',
  documents: 'Documents',
  benefits: 'Benefits & Assets',
  assignment: 'Job & Assignment',
  activity: 'Activity',
  history: 'History',
};

const ALL_18_LEGACY_CODES = [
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
];

/**
 * Maps an API EmployeeProfile payload into EmployeeFormData suitable for the UX1 progress engine.
 * Directly reuses the field resolution logic established in EmployeeForm.tsx.
 */
export function profileToFormData(profile: EmployeeProfile): EmployeeFormData {
  const root = profile.employee || {};
  const fields = profile.extras?.fields || {};

  const text = (v: unknown): string =>
    typeof v === 'string' || typeof v === 'number' ? String(v) : '';

  const value = (key: string): string => text(fields[key]);

  const record: EmployeeRecord = {
    id: text(root.id || root.employeeId),
    employeeId: text(root.employeeId),
    fullName:
      text(root.fullName) ||
      [root.firstName, root.middleName, root.lastName].filter(Boolean).join(' '),
    dateOfJoin: text(root.dateOfJoin),
    dateOfBirth: value('dateOfBirth'),
    position: value('position'),
    department: value('department'),
    businessUnit: value('businessUnit'),
    companyName: text(root.companyName),
    status: (root.status === 'INACTIVE' || root.status === 'ON_LEAVE'
      ? root.status
      : 'ACTIVE') as EmployeeRecord['status'],
    employmentType: text(root.employmentType || fields.employmentType) as EmployeeRecord['employmentType'],
    location: value('location'),
    shift: value('shift'),
    phone: value('mobile') || value('phone'),
    email: value('workEmail') || value('email'),
    outsourced: fields.outsourced === true || root.outsourced === true,
    otEligible: fields.otEligible === true,
    siteCode: value('siteCode'),
    reportingManager: value('reportingManager'),
    plantAdmin: value('plantAdmin'),
    plantManager: value('plantManager'),
    branchHead: value('branchHead'),
    gradeNumber: value('gradeId') || value('gradeNumber'),
    gradeName: value('gradeName'),
    workArrangement: text(fields.workArrangement) as EmployeeRecord['workArrangement'],
    contractEndDate: value('contractEndDate'),
    outsourceVendor: value('vendor') || value('vendorName') || value('outsourceVendor'),
    vehicleNumber: value('vehicleNumber'),
    attendanceRequired: fields.attendanceRequired === true,
    systemAccessEnabled: fields.systemAccessEnabled === true,
  };

  const formFields: Record<string, string> = {};
  for (const [k, v] of Object.entries(fields)) {
    if (['string', 'number', 'boolean'].includes(typeof v)) {
      formFields[k] = String(v);
    }
  }

  formFields.firstName = text(root.firstName) || formFields.firstName || '';
  formFields.middleName = text(root.middleName) || formFields.middleName || '';
  formFields.lastName = text(root.lastName) || formFields.lastName || '';
  formFields.offerLetter = text(root.offerLetter) || formFields.offerLetter || '';

  const lists: HrmsExtras['lists'] = {};
  if (profile.extras?.lists) {
    for (const [k, rows] of Object.entries(profile.extras.lists)) {
      lists[k] = (rows || [])
        .filter((row) => row && row.restricted !== true)
        .map((row, idx) => {
          const item: HrmsRow = {
            id: typeof row.id === 'string' ? row.id : `row-${idx}`,
          };
          for (const [col, val] of Object.entries(row)) {
            if (['string', 'number', 'boolean'].includes(typeof val)) {
              item[col] = String(val);
            }
          }
          return item;
        });
    }
  }

  const reviewedMap: Record<string, boolean> = {};
  if (Array.isArray(profile.extras?.reviewed)) {
    for (const key of profile.extras.reviewed) {
      reviewedMap[key] = true;
    }
  }

  const documents: SessionDocument[] = (profile.documents || []).map((doc, idx) => ({
    id: doc.id || `doc-${idx}`,
    documentType: doc.documentType || 'OTHER',
    linkedPerson: '',
    documentCode: '',
    documentNumber: doc.documentNumber || '',
    status: 'ACTIVE' as const,
    issueDate: '',
    expiryDate: ((doc as Record<string, unknown>).expiryDate as string) || '',
    placeIssued: '',
    filename: ((doc as Record<string, unknown>).filename as string) || '',
    file: null as unknown as File,
  }));

  return {
    employee: record,
    extras: {
      fields: formFields,
      lists,
      reviewed: reviewedMap,
    },
    documents,
  };
}

/**
 * Runs the authoritative UX1 progress engine on a profile payload and calculates
 * global and per-tab completion metrics.
 */
export function calculateProfileCompleteness(
  profile: EmployeeProfile,
): ProfileCompletenessSummary {
  const formData = profileToFormData(profile);
  const engineResult: CompletenessResult = completeness(formData);

  // Map server-provided section completion if present
  const serverSectionsMap: Record<
    string,
    { complete: boolean; status: string; missing: string[]; restricted?: boolean }
  > = {};
  const hasServerSections = Array.isArray(profile.sections) && profile.sections.length > 0;
  if (hasServerSections) {
    for (const sec of profile.sections) {
      serverSectionsMap[sec.id] = sec;
    }
  }

  // Calculate canonical completion status for each of the 18 sections
  const sectionFinalStatus: Record<string, 'complete' | 'in_progress' | 'not_started' | 'locked'> = {};
  let completedCount = 0;

  for (const code of ALL_18_LEGACY_CODES) {
    const srv = serverSectionsMap[code];
    const engState = engineResult.legacyStates[code];

    let isComplete = false;
    let isLocked = false;
    let isInProgress = false;

    if (srv) {
      if (srv.restricted) {
        isLocked = true;
      } else if (srv.complete) {
        isComplete = true;
      } else if (srv.missing && srv.missing.length > 0) {
        isInProgress = true;
      }
    } else {
      if (engState === 'complete' || engState === 'not_applicable') {
        isComplete = true;
      } else if (engState === 'locked') {
        isLocked = true;
      } else if (engState === 'in_progress' || engState === 'needs_attention') {
        isInProgress = true;
      }
    }

    if (isComplete) {
      sectionFinalStatus[code] = 'complete';
      completedCount++;
    } else if (isLocked) {
      sectionFinalStatus[code] = 'locked';
    } else if (isInProgress) {
      sectionFinalStatus[code] = 'in_progress';
    } else {
      sectionFinalStatus[code] = 'not_started';
    }
  }

  const totalCount = ALL_18_LEGACY_CODES.length; // 18
  const percentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const remainingCount = Math.max(0, totalCount - completedCount);

  // Compute per-tab progress
  const tabs: Record<DetailTabKey, TabProgress> = {} as Record<DetailTabKey, TabProgress>;

  for (const [tabKey, sectionCodes] of Object.entries(TAB_SECTIONS) as Array<[DetailTabKey, readonly string[]]>) {
    if (sectionCodes.length === 0) {
      tabs[tabKey] = {
        tabKey,
        label: TAB_LABELS[tabKey],
        completedSections: 0,
        totalSections: 0,
        status: 'not_started',
      };
      continue;
    }

    let tabCompleted = 0;
    let tabHasInProgress = false;
    let tabHasLocked = false;

    for (const code of sectionCodes) {
      const st = sectionFinalStatus[code];
      if (st === 'complete') {
        tabCompleted++;
      } else if (st === 'in_progress') {
        tabHasInProgress = true;
      } else if (st === 'locked') {
        tabHasLocked = true;
      }
    }

    let tabStatus: TabProgress['status'] = 'not_started';
    if (tabCompleted === sectionCodes.length) {
      tabStatus = 'complete';
    } else if (tabCompleted > 0 || tabHasInProgress) {
      tabStatus = 'in_progress';
    } else if (tabHasLocked) {
      tabStatus = 'locked';
    }

    tabs[tabKey] = {
      tabKey,
      label: TAB_LABELS[tabKey],
      completedSections: tabCompleted,
      totalSections: sectionCodes.length,
      status: tabStatus,
    };
  }

  // Extract missing fields from profile.sections if present
  const missingItems: ProfileCompletenessSummary['missingItems'] = [];
  if (Array.isArray(profile.sections)) {
    for (const sec of profile.sections) {
      if (sec.missing && sec.missing.length > 0) {
        let matchingTab: DetailTabKey = 'overview';
        for (const [tk, scs] of Object.entries(TAB_SECTIONS)) {
          if (scs.includes(sec.id)) {
            matchingTab = tk as DetailTabKey;
            break;
          }
        }

        for (const missingField of sec.missing) {
          missingItems.push({
            fieldKey: missingField,
            label: formatMissingLabel(missingField),
            sectionKey: sec.id,
            sectionTitle: formatMissingLabel(sec.id),
            tabKey: matchingTab,
            actionWord: getGapActionWord(missingField),
          });
        }
      }
    }
  }

  // Fallback: derive missing items from requiredToCreate if profile.sections was not provided
  if (missingItems.length === 0 && completedCount < totalCount) {
    const reqMissing = requiredToCreate(formData);
    for (const item of reqMissing) {
      let tabKey: DetailTabKey = 'overview';
      for (const [tk, scs] of Object.entries(TAB_SECTIONS)) {
        if (scs.includes(item.sectionId)) {
          tabKey = tk as DetailTabKey;
          break;
        }
      }
      missingItems.push({
        fieldKey: item.fieldKey,
        label: item.label,
        sectionKey: item.sectionId,
        sectionTitle: formatMissingLabel(item.sectionId),
        tabKey,
        actionWord: getGapActionWord(item.fieldKey),
      });
    }
  }

  const sortedMissing = sortMissingGaps(missingItems);

  return {
    completedCount,
    totalCount,
    percentage,
    remainingCount,
    tabs,
    missingItems: sortedMissing,
  };
}

export function getGapActionWord(fieldKey: string): 'Add' | 'Upload' | 'Choose' {
  const lower = fieldKey.toLowerCase();
  if (
    lower.includes('document') ||
    lower.includes('passport') ||
    lower.includes('visa') ||
    lower.includes('emiratesid') ||
    lower.includes('nationalid') ||
    lower.includes('file') ||
    lower.includes('photo') ||
    lower.includes('certificate') ||
    lower.includes('resume') ||
    lower.includes('cv') ||
    lower.includes('attachment')
  ) {
    return 'Upload';
  }
  if (
    lower.includes('gender') ||
    lower.includes('maritalstatus') ||
    lower.includes('religion') ||
    lower.includes('bloodgroup') ||
    lower.includes('shift') ||
    lower.includes('arrangement') ||
    lower.includes('type') ||
    lower.includes('grade') ||
    lower.includes('department') ||
    lower.includes('status')
  ) {
    return 'Choose';
  }
  return 'Add';
}

const REQUIRED_TO_CREATE_KEYS = new Set([
  'employeeId',
  'firstName',
  'lastName',
  'nationality',
  'gender',
  'dateOfBirth',
  'workEmail',
  'dateOfJoin',
  'joiningDate',
  'employmentType',
  'status',
  'companyName',
  'offerLetter',
  'contractEndDate',
]);

const IDENTITY_DOCUMENT_KEYS = new Set([
  'passport',
  'passportCopy',
  'passportNumber',
  'visa',
  'visaCopy',
  'visaNumber',
  'nationalId',
  'emiratesId',
  'photo',
  'documents',
]);

const TAB_ORDER_RANK: Record<DetailTabKey, number> = {
  overview: 0,
  personal: 1,
  career: 2,
  family: 3,
  documents: 4,
  benefits: 5,
  assignment: 6,
  activity: 7,
  history: 8,
};

export function sortMissingGaps(items: MissingGapItem[]): MissingGapItem[] {
  return [...items].sort((a, b) => {
    // 1. required-to-create items first
    const aIsReq = REQUIRED_TO_CREATE_KEYS.has(a.fieldKey);
    const bIsReq = REQUIRED_TO_CREATE_KEYS.has(b.fieldKey);
    if (aIsReq && !bIsReq) return -1;
    if (!aIsReq && bIsReq) return 1;

    // 2. identity documents second
    const aIsDoc =
      IDENTITY_DOCUMENT_KEYS.has(a.fieldKey) || a.sectionKey === 'documents';
    const bIsDoc =
      IDENTITY_DOCUMENT_KEYS.has(b.fieldKey) || b.sectionKey === 'documents';
    if (aIsDoc && !bIsDoc) return -1;
    if (!aIsDoc && bIsDoc) return 1;

    // 3. tab order third
    const aTabRank = TAB_ORDER_RANK[a.tabKey] ?? 99;
    const bTabRank = TAB_ORDER_RANK[b.tabKey] ?? 99;
    if (aTabRank !== bTabRank) return aTabRank - bTabRank;

    return a.label.localeCompare(b.label);
  });
}

function formatMissingLabel(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}
