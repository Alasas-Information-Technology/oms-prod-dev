"use client";

/**
 * Requisition Development Role Switcher Context
 * 
 * Provides runtime switching between the 6 canonical personas required for
 * testing end-to-end multi-gate approval workflows:
 * 1. Requestor: Ahmed K.
 * 2. Line Manager: Sarah Ahmed
 * 3. Department Head of HR: Omar Hassan
 * 4. Department Head of Finance: Layla Noor
 * 5. HR Reviewer: Aisha Al Nuaimi
 * 6. Finance (Information): Rashid Al Mansoori
 * 
 * Integrates with the platform demo persona engine (localStorage & switchPersona).
 */

import * as React from "react";
import { getActivePersonaId, switchPersona } from "@/src/lib/demo-data/persona-auth";
import { CAST } from "@/src/lib/demo-data/cast";
import { FALLBACK_APPROVER_PERSONAS } from "../temporary-lookups";
import { NormalizedActorRole } from "./line-status-rules";

export type RequisitionDevRole =
  | "REQUESTOR"
  | "LINE_MANAGER"
  | "DEPARTMENT_HEAD_HR"
  | "DEPARTMENT_HEAD_FINANCE"
  | "HR_REVIEWER"
  | "FINANCE_INFO";

export interface RequisitionDevPersona {
  role: RequisitionDevRole;
  normalizedRole: NormalizedActorRole;
  id: string;
  name: string;
  title: string;
  department: string;
  email: string;
  avatarUrl?: string;
}

export const REQUISITION_DEV_PERSONAS: Record<RequisitionDevRole, RequisitionDevPersona> = {
  REQUESTOR: {
    role: "REQUESTOR",
    normalizedRole: "REQUESTOR",
    id: "B1000000-0000-0000-0000-000000000005",
    name: "Omar Tariq",
    title: "Senior People Solutions Analyst",
    department: "Digital Security",
    email: "omar.tariq@diez.ae",
    avatarUrl: "/avatars/omar.jpg",
  },
  LINE_MANAGER: {
    role: "LINE_MANAGER",
    normalizedRole: "LINE_MANAGER",
    id: FALLBACK_APPROVER_PERSONAS.lineManager.id, // usr-sarah
    name: FALLBACK_APPROVER_PERSONAS.lineManager.name, // Sarah Ahmed
    title: FALLBACK_APPROVER_PERSONAS.lineManager.title,
    department: "Digital Security",
    email: FALLBACK_APPROVER_PERSONAS.lineManager.email,
    avatarUrl: "/avatars/omar.jpg",
  },
  DEPARTMENT_HEAD_HR: {
    role: "DEPARTMENT_HEAD_HR",
    normalizedRole: "DEPARTMENT_HEAD",
    id: FALLBACK_APPROVER_PERSONAS.deptHeadHr.id, // usr-omar-h
    name: FALLBACK_APPROVER_PERSONAS.deptHeadHr.name, // Omar Hassan
    title: FALLBACK_APPROVER_PERSONAS.deptHeadHr.title,
    department: "Human Resources",
    email: FALLBACK_APPROVER_PERSONAS.deptHeadHr.email,
    avatarUrl: "/avatars/khalid.jpg",
  },
  DEPARTMENT_HEAD_FINANCE: {
    role: "DEPARTMENT_HEAD_FINANCE",
    normalizedRole: "DEPARTMENT_HEAD",
    id: FALLBACK_APPROVER_PERSONAS.deptHeadFinance.id, // usr-layla-n
    name: FALLBACK_APPROVER_PERSONAS.deptHeadFinance.name, // Layla Noor
    title: FALLBACK_APPROVER_PERSONAS.deptHeadFinance.title,
    department: "Corporate Finance",
    email: FALLBACK_APPROVER_PERSONAS.deptHeadFinance.email,
    avatarUrl: "/avatars/hessa.jpg",
  },
  HR_REVIEWER: {
    role: "HR_REVIEWER",
    normalizedRole: "HR",
    id: FALLBACK_APPROVER_PERSONAS.hrReviewer.id, // usr-aisha
    name: FALLBACK_APPROVER_PERSONAS.hrReviewer.name, // Aisha Al Nuaimi
    title: FALLBACK_APPROVER_PERSONAS.hrReviewer.title,
    department: "Human Resources",
    email: FALLBACK_APPROVER_PERSONAS.hrReviewer.email,
    avatarUrl: "/avatars/aisha.jpg",
  },
  FINANCE_INFO: {
    role: "FINANCE_INFO",
    normalizedRole: "FINANCE",
    id: FALLBACK_APPROVER_PERSONAS.financeInfo.id, // usr-rashid-m
    name: FALLBACK_APPROVER_PERSONAS.financeInfo.name, // Rashid Al Mansoori
    title: FALLBACK_APPROVER_PERSONAS.financeInfo.title,
    department: "Corporate Finance",
    email: FALLBACK_APPROVER_PERSONAS.financeInfo.email,
    avatarUrl: "/avatars/rashid-m.jpg",
  },
};

interface RequisitionDevRoleContextValue {
  role: RequisitionDevRole;
  persona: RequisitionDevPersona;
  setRole: (role: RequisitionDevRole) => Promise<void>;
  isRequestor: boolean;
  isLineManager: boolean;
  isDepartmentHead: boolean;
  isHrReviewer: boolean;
  isFinanceInfo: boolean;
}

const RequisitionDevRoleContext = React.createContext<RequisitionDevRoleContextValue | undefined>(
  undefined
);

const STORAGE_KEY = "oms_requisition_dev_role";

function resolveRoleFromPersonaId(id: string): RequisitionDevRole {
  for (const [roleKey, persona] of Object.entries(REQUISITION_DEV_PERSONAS)) {
    if (persona.id === id) {
      return roleKey as RequisitionDevRole;
    }
  }
  // Alternate IDs
  if (id === "usr-sarah") return "LINE_MANAGER";
  if (id === "usr-omar-h" || id === "usr-khalid" || id === "usr-mona") return "DEPARTMENT_HEAD_HR";
  if (id === "usr-layla-n" || id === "usr-hessa") return "DEPARTMENT_HEAD_FINANCE";
  if (id === "usr-aisha") return "HR_REVIEWER";
  if (id === "usr-rashid-m") return "FINANCE_INFO";
  return "REQUESTOR";
}

export function RequisitionDevRoleProvider({
  children,
  initialRole = "REQUESTOR",
}: {
  children: React.ReactNode;
  initialRole?: RequisitionDevRole;
}) {
  const [role, setRoleState] = React.useState<RequisitionDevRole>(initialRole);

  React.useEffect(() => {
    if (typeof window === "undefined") return;

    // Check requisition dev role key first
    const saved = localStorage.getItem(STORAGE_KEY) as RequisitionDevRole | null;
    if (saved && REQUISITION_DEV_PERSONAS[saved]) {
      setRoleState(saved);
      return;
    }

    // Otherwise check platform demo persona
    const activePersonaId = getActivePersonaId();
    if (activePersonaId) {
      setRoleState(resolveRoleFromPersonaId(activePersonaId));
    }
  }, []);

  const handleSetRole = React.useCallback(async (newRole: RequisitionDevRole) => {
    setRoleState(newRole);
    if (typeof window === "undefined") return;

    localStorage.setItem(STORAGE_KEY, newRole);
    const persona = REQUISITION_DEV_PERSONAS[newRole];

    // Try linking with platform switchPersona if persona exists in canonical cast
    try {
      if (CAST[persona.id]) {
        await switchPersona(persona.id);
      } else {
        localStorage.setItem("oms_demo_persona", persona.id);
      }
    } catch {
      localStorage.setItem("oms_demo_persona", persona.id);
    }
  }, []);

  const currentPersona = REQUISITION_DEV_PERSONAS[role] || REQUISITION_DEV_PERSONAS.REQUESTOR;

  const value = React.useMemo<RequisitionDevRoleContextValue>(() => {
    return {
      role,
      persona: currentPersona,
      setRole: handleSetRole,
      isRequestor: role === "REQUESTOR",
      isLineManager: role === "LINE_MANAGER",
      isDepartmentHead: role === "DEPARTMENT_HEAD_HR" || role === "DEPARTMENT_HEAD_FINANCE",
      isHrReviewer: role === "HR_REVIEWER",
      isFinanceInfo: role === "FINANCE_INFO",
    };
  }, [role, currentPersona, handleSetRole]);

  return (
    <RequisitionDevRoleContext.Provider value={value}>
      {children}
    </RequisitionDevRoleContext.Provider>
  );
}

export function useRequisitionDevRole(): RequisitionDevRoleContextValue {
  const context = React.useContext(RequisitionDevRoleContext);
  if (!context) {
    // Graceful default fallback for test or outside-provider usage
    return {
      role: "REQUESTOR",
      persona: REQUISITION_DEV_PERSONAS.REQUESTOR,
      setRole: async () => {},
      isRequestor: true,
      isLineManager: false,
      isDepartmentHead: false,
      isHrReviewer: false,
      isFinanceInfo: false,
    };
  }
  return context;
}
