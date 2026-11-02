/**
 * Approval Route Configuration
 * 
 * Defines the sequential approval route gates in ONE single configuration file
 * so gates can be re-ordered, added, or removed without changing the line state machine.
 */

import {
  ApprovalGate,
  ApprovalGateType,
  ApprovalGateMode,
  RequestLine,
} from "./requisition.types";
import { FALLBACK_APPROVER_PERSONAS } from "../temporary-lookups";
import { ORG_UNITS } from "@/src/lib/demo-data/org";
import { CAST } from "@/src/lib/demo-data/cast";

export interface ApproverIdentity {
  id: string;
  name: string;
  title?: string;
  email?: string;
}

export interface RouteResolutionContext {
  requestorId: string;
  requestorName: string;
  requestorManagerId?: string;
  requestorManagerName?: string;
}

export interface RouteGateDefinition {
  gate: ApprovalGateType;
  label: string;
  mode: ApprovalGateMode;
  resolveApprover: (
    line: RequestLine,
    context?: RouteResolutionContext
  ) => ApproverIdentity;
}

/**
 * Resolves the primary manager of an organizational unit
 */
export function resolveDepartmentHead(departmentOrgUnitId: string): ApproverIdentity {
  if (!departmentOrgUnitId) {
    return {
      id: FALLBACK_APPROVER_PERSONAS.deptHeadHr.id,
      name: FALLBACK_APPROVER_PERSONAS.deptHeadHr.name,
      title: FALLBACK_APPROVER_PERSONAS.deptHeadHr.title,
    };
  }

  // 1. Department-specific defaults from lookups & prompt specifications
  if (
    departmentOrgUnitId.includes("hr") ||
    departmentOrgUnitId === "dept-hr"
  ) {
    return {
      id: FALLBACK_APPROVER_PERSONAS.deptHeadHr.id,
      name: FALLBACK_APPROVER_PERSONAS.deptHeadHr.name,
      title: FALLBACK_APPROVER_PERSONAS.deptHeadHr.title,
      email: FALLBACK_APPROVER_PERSONAS.deptHeadHr.email,
    };
  }

  if (
    departmentOrgUnitId.includes("finance") ||
    departmentOrgUnitId === "dept-finance"
  ) {
    return {
      id: FALLBACK_APPROVER_PERSONAS.deptHeadFinance.id,
      name: FALLBACK_APPROVER_PERSONAS.deptHeadFinance.name,
      title: FALLBACK_APPROVER_PERSONAS.deptHeadFinance.title,
      email: FALLBACK_APPROVER_PERSONAS.deptHeadFinance.email,
    };
  }

  if (
    departmentOrgUnitId.includes("digital-security") ||
    departmentOrgUnitId === "dept-digital-security"
  ) {
    return {
      id: "usr-khalid",
      name: "Khalid Al Mansoori",
      title: "Head of Digital Security",
      email: "khalid.mansoori@diez.ae",
    };
  }

  if (
    departmentOrgUnitId.includes("it-infra") ||
    departmentOrgUnitId === "dept-it-infra"
  ) {
    return {
      id: "usr-mona",
      name: "Mona Al Suwaidi",
      title: "Head of IT Infrastructure",
      email: "mona.alsuwaidi@diez.ae",
    };
  }

  if (
    departmentOrgUnitId.includes("procurement") ||
    departmentOrgUnitId === "dept-procurement"
  ) {
    return {
      id: "usr-salma",
      name: "Salma Al Zaabi",
      title: "Head of Procurement",
      email: "salma.alzaabi@diez.ae",
    };
  }

  // 2. Check canonical ORG_UNITS
  const unit = ORG_UNITS[departmentOrgUnitId];
  if (unit && unit.managerId) {
    const person = CAST[unit.managerId];
    if (person) {
      return {
        id: person.id,
        name: person.name,
        title: person.title || `${unit.name} Department Head`,
        email: person.email,
      };
    }
  }

  // 3. Fallback
  return {
    id: FALLBACK_APPROVER_PERSONAS.deptHeadHr.id,
    name: FALLBACK_APPROVER_PERSONAS.deptHeadHr.name,
    title: FALLBACK_APPROVER_PERSONAS.deptHeadHr.title,
  };
}

/**
 * Master Pipeline Definition:
 * 1. Line Manager (Requestor's reporting manager, REQUIRED)
 * 2. Department Head (Head of the line's department, REQUIRED)
 * 3. Human Resources (HR Reviewer, REQUIRED)
 * 4. Finance (Finance Controller, FOR_INFORMATION)
 */
export const DEFAULT_APPROVAL_ROUTE_PIPELINE: RouteGateDefinition[] = [
  {
    gate: "LINE_MANAGER",
    label: "Line Manager Review",
    mode: "REQUIRED",
    resolveApprover: (_line, context) => {
      if (context?.requestorManagerId && context?.requestorManagerName) {
        return {
          id: context.requestorManagerId,
          name: context.requestorManagerName,
          title: "Direct Reporting Manager",
        };
      }
      return {
        id: FALLBACK_APPROVER_PERSONAS.lineManager.id,
        name: FALLBACK_APPROVER_PERSONAS.lineManager.name,
        title: FALLBACK_APPROVER_PERSONAS.lineManager.title,
      };
    },
  },
  {
    gate: "DEPARTMENT_HEAD",
    label: "Department Head Authorization",
    mode: "REQUIRED",
    resolveApprover: (line) => {
      return resolveDepartmentHead(line.assignment.departmentOrgUnitId);
    },
  },
  {
    gate: "HR",
    label: "HR Endorsement & Compliance",
    mode: "REQUIRED",
    resolveApprover: () => {
      return {
        id: FALLBACK_APPROVER_PERSONAS.hrReviewer.id,
        name: FALLBACK_APPROVER_PERSONAS.hrReviewer.name,
        title: FALLBACK_APPROVER_PERSONAS.hrReviewer.title,
      };
    },
  },
  {
    gate: "FINANCE_INFO",
    label: "Finance Control Information",
    mode: "FOR_INFORMATION",
    resolveApprover: () => {
      return {
        id: FALLBACK_APPROVER_PERSONAS.financeInfo.id,
        name: FALLBACK_APPROVER_PERSONAS.financeInfo.name,
        title: FALLBACK_APPROVER_PERSONAS.financeInfo.title,
      };
    },
  },
];
