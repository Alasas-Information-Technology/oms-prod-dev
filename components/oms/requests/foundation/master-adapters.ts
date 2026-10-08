/**
 * Master Data Adapters Layer
 * 
 * Bridges existing platform master hooks, in-memory demo data, and stores.
 * Runs seamlessly offline and provides fallback to temporary-lookups.ts
 * for lookups that do not have dedicated master tables.
 */

import {
  listOrgUnits,
  listBudgetLines,
  getVendorRateCards,
  listVendors,
} from "@/src/lib/demo-data/queries";
import { CAST } from "@/src/lib/demo-data/cast";
import {
  DEPLOYMENTS,
  readMasters,
} from "@/components/oms/salary-grade/grade-configuration";
import {
  TEMPORARY_JOB_TITLES,
  TEMPORARY_CATEGORIES,
  TEMPORARY_ROLE_TYPES,
  TEMPORARY_EXPERIENCE_LEVELS,
  TEMPORARY_LOCATIONS,
  TEMPORARY_PROJECTS,
  TEMPORARY_SKILL_SUGGESTIONS,
  TEMPORARY_DOCUMENT_TYPES,
  ALL_TEMPORARY_SKILLS,
  LookupItem,
} from "../temporary-lookups";

// ============================================================================
// 1. Organization Units Adapter
// ============================================================================

export interface DepartmentOption {
  id: string; // e.g. "dept-digital-security"
  code: string; // e.g. "DIG_SEC"
  name: string; // e.g. "Digital Security"
  type: string; // "DEPARTMENT" | "SECTION"
  managerId: string | null;
  managerName: string | null;
  parentId: string | null;
}

/**
 * Retrieves departments eligible for resource requisitioning that the current user may use.
 * Rules:
 * - Only org unit types that allow requisitions (DEPARTMENT and SECTION).
 * - Scoped to the user's assigned unit and all descendant units beneath it.
 * - If user has organization-wide scope or is superadmin, returns all eligible departments.
 */
export function getDepartmentsForUser(user?: {
  departmentId?: string;
  scope?: string;
  isSuperAdmin?: boolean;
}): DepartmentOption[] {
  const allUnits = listOrgUnits();

  // 1. Filter units by requisition-eligible types (Departments & Sections)
  const eligibleUnits = allUnits.filter(
    (u) => u.type === "DEPARTMENT" || u.type === "SECTION"
  );

  // 2. Map manager names from CAST
  const mapped: DepartmentOption[] = eligibleUnits.map((u) => {
    let managerName: string | null = null;
    if (u.managerId && CAST[u.managerId]) {
      managerName = CAST[u.managerId].name;
    }
    return {
      id: u.id,
      code: u.code,
      name: u.name,
      type: u.type,
      managerId: u.managerId,
      managerName,
      parentId: u.parentId,
    };
  });

  // 3. Hierarchical scoping
  if (!user || user.isSuperAdmin || !user.departmentId || user.scope?.includes("Organisation-wide")) {
    return mapped;
  }

  // Find user's department and descendants
  const userDeptId = user.departmentId;
  const allowedIds = new Set<string>();

  // Add user's own unit
  allowedIds.add(userDeptId);

  // Recursively collect descendant children
  let added = true;
  while (added) {
    added = false;
    for (const unit of allUnits) {
      if (unit.parentId && allowedIds.has(unit.parentId) && !allowedIds.has(unit.id)) {
        allowedIds.add(unit.id);
        added = true;
      }
    }
  }

  const scoped = mapped.filter((d) => allowedIds.has(d.id));
  return scoped.length > 0 ? scoped : mapped; // Fallback to mapped if scoped empty
}

// ============================================================================
// 2. Fiscal Year Adapter
// ============================================================================

export interface FiscalYearInfo {
  id: string;
  code: string;
  startDate: string;
  endDate: string;
  status: "OPEN" | "CLOSED" | "FROZEN";
}

/**
 * Returns the active open fiscal year
 */
export function getCurrentFiscalYear(): FiscalYearInfo {
  return {
    id: "fy-2026",
    code: "FY 2026",
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    status: "OPEN",
  };
}

// ============================================================================
// 3. Budget Lines Adapter
// ============================================================================

export interface BudgetLineOption {
  id: string;
  code: string;
  name: string;
  departmentId: string;
  availableAmount: number; // in AED (converted from fils)
  allocatedAmount: number; // in AED
  committedAmount: number; // in AED
  spentAmount: number; // in AED
  currency: "AED";
  periodOpen: boolean;
}

/**
 * Retrieves budget lines for a specific department with real-time available balances
 */
export function getBudgetLinesForDepartment(departmentId?: string): BudgetLineOption[] {
  const lines = listBudgetLines(departmentId);

  return lines.map((line) => {
    // In canonical demo data, amounts are integers in fils (1 AED = 100 fils)
    const availableAED = Math.round(line.available / 100);
    const allocatedAED = Math.round(line.allocated / 100);
    const committedAED = Math.round(line.committed / 100);
    const spentAED = Math.round(line.spent / 100);

    return {
      id: line.id,
      code: line.code,
      name: line.name,
      departmentId: line.departmentId,
      availableAmount: availableAED,
      allocatedAmount: allocatedAED,
      committedAmount: committedAED,
      spentAmount: spentAED,
      currency: "AED",
      periodOpen: line.periodOpen,
    };
  });
}

// ============================================================================
// 4. Engagement (Deployment) Models Adapter
// ============================================================================

export interface EngagementModelOption {
  id: string;
  code: string;
  name: string;
  description?: string;
}

/**
 * Returns available engagement / deployment models
 */
export function getEngagementModels(): EngagementModelOption[] {
  return [
    {
      id: "onsite",
      code: "ONSITE_REMOTE",
      name: "Onsite–Remote",
      description: "Standard UAE onsite office engagement with flexible hybrid remote days",
    },
    {
      id: "offsite",
      code: "OFFSITE_ABROAD",
      name: "Offsite–Abroad",
      description: "Dedicated remote offshore delivery center delivery",
    },
    {
      id: "national",
      code: "UAE_NATIONALS",
      name: "UAE Nationals",
      description: "Targeted national staffing with specialized Emiratisation allowances",
    },
    {
      id: "hybrid",
      code: "HYBRID",
      name: "Hybrid Telework",
      description: "Partially on-premise and partially teleworking within the UAE",
    },
  ];
}

// ============================================================================
// 5. Job Grades & Salary Band Adapter
// ============================================================================

export interface JobGradeOption {
  id: string; // e.g. "G6", "G7", "G8"
  code: string;
  name: string;
  minMonthlySalary: number; // in AED
  maxMonthlySalary: number; // in AED
  details: string;
}

/**
 * Retrieves corporate job grades with standard monthly salary bands
 */
export function getJobGradesWithSalaryBands(): JobGradeOption[] {
  // 1. Try reading from salary grade master memory store
  try {
    const masters = readMasters();
    if (masters && masters.grades && masters.grades.length > 0) {
      return masters.grades.map((g) => {
        const minNum = g.minimum ? parseFloat(g.minimum) : 18000;
        const maxNum = g.maximum ? parseFloat(g.maximum) : 32000;
        return {
          id: g.code || g.id,
          code: g.code || g.id,
          name: `${g.code} — ${g.details || g.label}`,
          minMonthlySalary: Math.round(minNum),
          maxMonthlySalary: Math.round(maxNum),
          details: g.details || g.label,
        };
      });
    }
  } catch (err) {
    // Fall back to enterprise benchmarks
  }

  // 2. Enterprise DIEZ standard grade bands
  return [
    {
      id: "G5",
      code: "G5",
      name: "Grade 5 — Support & Associate",
      minMonthlySalary: 14000,
      maxMonthlySalary: 20000,
      details: "Entry professional and technical support specialist",
    },
    {
      id: "G6",
      code: "G6",
      name: "Grade 6 — Professional / Specialist",
      minMonthlySalary: 18000,
      maxMonthlySalary: 26000,
      details: "Mid-level practitioner with independent domain capability",
    },
    {
      id: "G7",
      code: "G7",
      name: "Grade 7 — Senior Specialist",
      minMonthlySalary: 22000,
      maxMonthlySalary: 32000,
      details: "Senior practitioner responsible for complex assignments",
    },
    {
      id: "G8",
      code: "G8",
      name: "Grade 8 — Principal / Technical Lead",
      minMonthlySalary: 28000,
      maxMonthlySalary: 42000,
      details: "Principal architect, team lead, and strategic SME",
    },
    {
      id: "G9",
      code: "G9",
      name: "Grade 9 — Section Head / Expert",
      minMonthlySalary: 38000,
      maxMonthlySalary: 56000,
      details: "Expert delivery lead or functional section head",
    },
    {
      id: "G10",
      code: "G10",
      name: "Grade 10 — Department Head / Director",
      minMonthlySalary: 52000,
      maxMonthlySalary: 78000,
      details: "Executive department management and enterprise oversight",
    },
  ];
}

// ============================================================================
// 6. Vendor & Rate Card Lines Adapter
// ============================================================================

export interface RateCardLineItem {
  vendorId: string;
  vendorName: string;
  gradeCode: string;
  roleTitle: string;
  monthlyRate: number; // in AED
  serviceChargePercent: number;
}

/**
 * Retrieves approved vendor rate card lines
 */
export function getRateCardLines(vendorId: string = "ven-falcon"): RateCardLineItem[] {
  const vendors = listVendors();
  const targetVendor = vendors.find((v) => v.id === vendorId) || vendors[0];
  const rateCards = getVendorRateCards(targetVendor?.id || "ven-falcon");
  const activeCard = rateCards.find(
    (rc) => rc.status === "PUBLISHED" || rc.status === "DRAFT"
  );

  if (!activeCard) return [];

  return activeCard.grades.map((g) => ({
    vendorId: targetVendor.id,
    vendorName: targetVendor.name,
    gradeCode: g.gradeCode,
    roleTitle: g.roleTitle,
    monthlyRate: Math.round((g.monthlyRate || 0) / 100),
    serviceChargePercent: g.serviceChargePercent || 14,
  }));
}

// ============================================================================
// 7. Temporary Lookups Passthrough (Where Platform Masters Are Missing)
// ============================================================================

export function getJobTitles(): LookupItem[] {
  return [...TEMPORARY_JOB_TITLES];
}

export function getCategories(): LookupItem[] {
  return [...TEMPORARY_CATEGORIES];
}

export function getRoleTypes(): LookupItem[] {
  return [...TEMPORARY_ROLE_TYPES];
}

export function getExperienceLevels(): LookupItem[] {
  return [...TEMPORARY_EXPERIENCE_LEVELS];
}

export function getLocations(): LookupItem[] {
  return [...TEMPORARY_LOCATIONS];
}

export function getProjects(): LookupItem[] {
  return [...TEMPORARY_PROJECTS];
}

export function getSkillSuggestions(): Record<string, string[]> {
  return { ...TEMPORARY_SKILL_SUGGESTIONS };
}

export function getAllSkills(): string[] {
  return [...ALL_TEMPORARY_SKILLS];
}

export function getDocumentTypes(): LookupItem[] {
  return [...TEMPORARY_DOCUMENT_TYPES];
}
