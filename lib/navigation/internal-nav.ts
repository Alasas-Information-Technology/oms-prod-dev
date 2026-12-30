import React from "react";

import {
  LayoutDashboard,
  FileText,
  Users,
  Store,
  Settings,
  ShieldCheck,
  UserRound,
  Building2,
  Clock3,
  Compass,
  BriefcaseBusiness,
  Search,
  Sparkles,
  Mail,
} from "lucide-react";

import { INTAKE_TERMS } from "@/lib/intake/labels";

export interface NavSubItem {
  id?: string;
  title: string;
  url: string;
  requiredPermission?: string;
  requiredPermissions?: string[];
  requiredRole?: string;
  requiredRoles?: string[];
  isPermitted?: (context: NavUserContext) => boolean;
}

export interface InternalNavItem {
  id: string;
  title: string;
  url?: string;
  icon: React.ComponentType<{
    className?: string;
    strokeWidth?: number;
  }>;
  requiredPermission?: string;
  requiredPermissions?: string[];
  requiredRoles?: string[];
  isPermitted?: (context: NavUserContext) => boolean;
  items?: NavSubItem[];
}

export interface InternalNavGroup {
  id: string;
  groupLabel: string;
  requiredRole?: string;
  isPermitted?: (context: NavUserContext) => boolean;
  items: InternalNavItem[];
}

export interface NavUserContext {
  linkedEmployee?: boolean;
  assignedCorrections?: number;
  canViewTeam?: boolean;
  canViewDepartmentVendors?: boolean;
  userId?: string;
  username?: string;
  roles: string[];
  permissions: string[];
  scopes?: Array<{
    scopeCode: string;
    departmentId?: string;
    vendorId?: string;
  }>;
  isSystemAdmin?: boolean;
  isSuperAdmin?: boolean;
}

/**
 * Normalized helper to test permissions with wildcard support.
 */
export function userHasPermission(
  permissions: string[] | undefined,
  perm: string
): boolean {
  if (!permissions || !Array.isArray(permissions)) {
    return false;
  }

  return (
    permissions.includes(perm) ||
    permissions.includes("*") ||
    permissions.includes("ALL")
  );
}

/**
 * Normalized helper to test roles.
 */
export function userHasRole(
  roles: string[],
  targetRole: string | string[]
): boolean {
  if (!roles || !Array.isArray(roles)) {
    return false;
  }

  const targets = Array.isArray(targetRole)
    ? targetRole
    : [targetRole];

  const normalizedTargets = targets.map((r) =>
    r.toUpperCase().replace(/[\s-]/g, "_")
  );

  return roles.some((r) =>
    normalizedTargets.includes(
      r.toUpperCase().replace(/[\s-]/g, "_")
    )
  );
}

/**
 * Checks if user is Super Administrator.
 */
export function isSuperAdmin(
  context: NavUserContext
): boolean {
  if (context.isSuperAdmin) return true;

  if (context.username?.toLowerCase() === "admin") {
    return true;
  }

  if (
    userHasRole(context.roles, [
      "SUPER_ADMIN",
      "SUPERADMIN",
    ])
  ) {
    return true;
  }

  return false;
}

export const requestRead = [
  "REQUISITION_VIEW_OWN", "REQUISITION_VIEW_SCOPE", "REQUISITION_VIEW_ALL",
  "REQUISITION.VIEW_OWN", "REQUISITION.VIEW_SCOPE", "REQUISITION.VIEW_ALL",
  "REQUISITION.VIEW", "APPROVAL_VIEW_OWN", "APPROVAL_VIEW_ALL", "SOURCING_VIEW_ALL", "SECURITY.ADMIN",
];
export const securityActivity = [
  "SECURITY.DASHBOARD.VIEW", "SECURITY.EVENTS.VIEW",
  "SECURITY.SESSIONS.VIEW", "SECURITY.FAILED_LOGINS.VIEW",
];

export function settingsGroups(context: NavUserContext) {
  const can = (permission: string) => userHasPermission(context.permissions, permission);
  const employee = can("EMPLOYEE_DOCUMENT_TYPE_MANAGE") || can("EMPLOYEE_FILES_ADMIN");
  const vendor = can("VENDOR_DOCUMENT_REQUIREMENTS_MANAGE");
  const superUser = isSuperAdmin(context);
  return [
    { name: "Requests and approvals", cards: [
      { title: "Requisitions", path: "requisitions", show: can("REQUISITION_SETTINGS_VIEW") },
      { title: "Approvals", path: "approvals", show: can("APPROVAL_DESIGN_VIEW") },
      { title: "Sourcing", path: "sourcing", show: can("SOURCING_VIEW_ALL") || can("SOURCING_SETTINGS_MANAGE") },
    ] },
    { name: "Hiring and KSCR", cards: [
      { title: "Job families", path: "job-families", show: superUser || userHasRole(context.roles, ["SYSTEM_ADMIN", "HR", "HR_SPECIALIST"]) },
    ] },
    { name: "People and leave", cards: [
      { title: "Leave setup", path: "leave", show: superUser || (can("LEAVE_PLAN_VIEW") && userHasRole(context.roles, ["HR_MANAGER", "HR_SPECIALIST", "HR_REVIEWER", "HR", "SYSTEM_ADMIN", "ADMIN"])) },
    ] },
    { name: "Vendors and documents", cards: [
      { title: "Document types", path: employee ? "document-types" : "document-types?tab=company", show: employee || vendor },
    ] },
    { name: "Budget", cards: [
      { title: "Budget setup", path: "budget", show: superUser },
    ] },
  ];
}

export function getFilteredNavGroups(context: NavUserContext): InternalNavGroup[] {
  const can = (permission: string) => userHasPermission(context.permissions, permission);
  const groups: InternalNavGroup[] = [];
  function group(id: string, groupLabel: string, entries: (InternalNavItem | false)[]) {
    const visible = entries.filter((entry): entry is InternalNavItem => !!entry);
    if (visible.length) groups.push({ id, groupLabel, items: visible });
  }

  group("main", "", [
    { id: "nav-dashboard", title: "Home", url: "/app", icon: LayoutDashboard },
    (can("APPROVAL_VIEW_OWN") || can("APPROVAL_VIEW_ALL") || !!context.assignedCorrections) &&
      { id: "nav-approvals", title: "Approvals", url: "/app/approvals", icon: FileText },
    !!context.linkedEmployee && can("SELF_PROFILE_VIEW") && { id: "nav-my-profile", title: "My space", url: "/app/me", icon: UserRound },
  ]);
  group("hiring", "Hiring", [
    requestRead.some(can) &&
      { id: "nav-requisitions", title: "Requests", url: "/app/requests", icon: BriefcaseBusiness },
    (can("SELECTION_TALENT_SEARCH") || can("FAIRNESS_REPORT_VIEW")) &&
      { id: "nav-selection-talent-search", title: "Selection", url: "/app/selection", icon: Search },
    can("SOURCING_VIEW_ALL") && { id: "nav-sourcing", title: "Sourcing", url: "/app/sourcing", icon: Compass },
  ]);
  group("workforce", "Workforce", [
    (can("EMPLOYEE_VIEW") || can("EMPLOYEE_VIEW_ALL")) && { id: "nav-employees", title: "Employees", url: "/app/employees", icon: Users },
    can("INTAKE_MANAGE") && { id: "nav-employee-intake", title: INTAKE_TERMS.menuTitle, url: "/app/workforce/intake", icon: FileText },
    !!context.canViewTeam && { id: "nav-work-reports", title: "Work reports", url: "/app/work-reports", icon: Clock3 },
  ]);
  group("vendors", "Vendors", [
    (can("VENDOR_VIEW") || can("VENDOR_DOCUMENT_REVIEW") || !!context.canViewDepartmentVendors) &&
      { id: "nav-vendors", title: "Vendors", url: "/app/vendors", icon: Store },
  ]);
  group("settings", "", [
    settingsGroups(context).some(group => group.cards.some(card => card.show)) &&
      { id: "nav-settings-group", title: "Settings", url: "/app/settings", icon: Settings },
  ]);
  group("administration", "Administration", [
    can("ORG.VIEW") && { id: "sub-org", title: "Organization", url: "/app/administration/organization", icon: Building2 },
    (can("USER.VIEW") || can("VENDORUSER.MANAGE")) &&
      { id: "sub-users", title: "Users", url: "/app/administration/users", icon: Users },
    (isSuperAdmin(context) || userHasRole(context.roles, ["SYSTEM_ADMIN", "ADMIN"]) || can("ORG.VIEW")) &&
      { id: "sub-salary-grade", title: "Grades and salaries", url: "/app/administration/grades", icon: ShieldCheck },
    (securityActivity.some(can) || can("SECURITY.ADMIN") || can("IDENTITY_INTEGRITY_VIEW")) &&
      { id: "sub-security-dashboard", title: "Security", url: "/app/administration/security", icon: ShieldCheck },
    can("FESTIVAL_THEME_MANAGE") &&
      { id: "sub-festival-themes", title: "Festival themes", url: "/app/administration/festival-themes", icon: Sparkles },
    can("EMAIL_MANAGE") &&
      { id: "nav-emails", title: "Emails", url: "/app/emails", icon: Mail },
    can("EMAIL_TEMPLATE_EDIT") &&
      { id: "sub-email-wording", title: "Email wording", url: "/app/administration/email-wording", icon: Mail },
    can("EMAIL_LOG_VIEW") &&
      { id: "sub-email-log", title: "Email log", url: "/app/administration/email-log", icon: FileText },
  ]);
  // Platform menu group is shown ONLY with explicit PLATFORM_DASHBOARD_VIEW.
  const hasPlatformDashboard = Boolean(
    context.permissions?.includes("PLATFORM_DASHBOARD_VIEW"),
  );
  if (hasPlatformDashboard) {
    group("platform", "Platform", [
      { id: "plat-settings", title: "Settings", url: "/app/platform/settings", icon: Settings },
      { id: "plat-jobs", title: "Scheduled jobs", url: "/app/platform/jobs", icon: Clock3 },
      { id: "plat-diagnostics", title: "Diagnostics", url: "/app/platform/diagnostics", icon: ShieldCheck },
      { id: "plat-accounts", title: "Privileged accounts", url: "/app/platform/accounts", icon: Users },
      { id: "plat-catalog", title: "Catalogue", url: "/app/platform/catalog", icon: FileText },
      ...(can("PLATFORM_EMAIL_MANAGE")
        ? [{ id: "plat-email", title: "Email", url: "/app/platform/email", icon: Mail }]
        : []),
    ]);
  }
  return groups;
}
