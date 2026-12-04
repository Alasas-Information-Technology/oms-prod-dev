
/**
 * RBAC-Filtered Internal Navigation Map
 *
 * Implements navigation specifications from PORTAL-SEPARATION-AND-USERS.md (Parts 2.1 & 2.2),
 * APP-SHELL-SPEC.md, and APPROVALS-IN-REQUESTS.md.
 *
 * Rules:
 * 1. Items the user lacks permissions for are ABSENT (never disabled).
 * 2. Approvals is NOT a standalone nav item; it lives in Requests (Needs My Action tab).
 * 3. The Administration group renders ONLY for SYSTEM_ADMIN.
 * 4. SYSTEM_ADMIN manages platform, not business flow (does not see Requests, Budget, Candidates).
 */

import React from "react";
import {
  LayoutDashboard,
  CalendarDays,
  FileText,
  Wallet,
  Users,
  Store,
  BarChart3,
  Settings,
  ShieldCheck,
  UserRound,
  FolderOpen,
  Building2,
  Clock3,
  Compass,
} from "lucide-react";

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
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  requiredPermission?: string;
  requiredPermissions?: string[];
  requiredRoles?: string[];
  // Dynamic predicate for fine-grained scope & role gating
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
  userId?: string;
  username?: string;
  roles: string[];
  permissions: string[];
  scopes?: Array<{ scopeCode: string; departmentId?: string; vendorId?: string }>;
  isSystemAdmin?: boolean;
  isSuperAdmin?: boolean;
}

/**
 * Normalized helper to test permissions with wildcard support.
 */
export function userHasPermission(permissions: string[], perm: string): boolean {
  if (!permissions || !Array.isArray(permissions)) return false;
  return (
    permissions.includes(perm) ||
    permissions.includes("*") ||
    permissions.includes("ALL")
  );
}

/**
 * Normalized helper to test roles (case-insensitive, underscore-normalized).
 */
export function userHasRole(roles: string[], targetRole: string | string[]): boolean {
  if (!roles || !Array.isArray(roles)) return false;
  const targets = Array.isArray(targetRole) ? targetRole : [targetRole];
  const normalizedTargets = targets.map((r) => r.toUpperCase().replace(/[\s-]/g, "_"));
  return roles.some((r) =>
    normalizedTargets.includes(r.toUpperCase().replace(/[\s-]/g, "_"))
  );
}

/**
 * Checks if user is Super Administrator (e.g. username 'admin' or holding SUPER_ADMIN role).
 * Superadmin acts as a superadmin and not a system admin, having full access across all pages.
 */
export function isSuperAdmin(context: NavUserContext): boolean {
  if (context.isSuperAdmin) return true;
  if (context.username?.toLowerCase() === "admin") return true;
  if (userHasRole(context.roles, ["SUPER_ADMIN", "SUPERADMIN"])) return true;
  return false;
}

/**
 * Checks if user is pure System Administrator
 */
export function isPureSystemAdmin(context: NavUserContext): boolean {
  // Superadmin acts as a superadmin, NOT a system admin, and has full access
  if (isSuperAdmin(context)) return false;

  const isSysAdmin =
    context.isSystemAdmin ||
    userHasRole(context.roles, ["SYSTEM_ADMIN", "ADMIN"]);
  // If user only has SYSTEM_ADMIN role without operational roles
  const operationalRoles = [
    "DEPARTMENT_REQUESTOR",
    "REQUESTOR",
    "LINE_MANAGER",
    "SECTION_HEAD",
    "HEAD_OF_DEPARTMENT",
    "HOD",
    "HR_SPECIALIST",
    "HR_REVIEWER",
    "HR_MANAGER",
    "HR",
    "FINANCE_MANAGER",
    "FINANCE",
    "BUDGET_CONTROLLER",
    "PROCUREMENT_OFFICER",
    "PROCUREMENT",
    "MAIN_INTERVIEWER",
    "INTERVIEWER",
  ];
  return isSysAdmin && !userHasRole(context.roles, operationalRoles);
}

/**
 * Master Internal Navigation Definition (Part 2.1)
 */
export const INTERNAL_NAV_GROUPS: InternalNavGroup[] = [
  {
    id: "group-main",
    groupLabel: "Main",
    items: [
      {
        id: "nav-dashboard",
        title: "Dashboard",
        url: "/app",
        icon: LayoutDashboard,
        // Dashboard is always visible to any authenticated internal user
        isPermitted: (ctx) => !ctx.isSystemAdmin || true,
      },

      {
        id: "nav-user-dashboard",
        title: "User Dashboard",
        url: "/app/user-dashboard",
        icon: UserRound,
      },

      {
        id: "nav-schedule",
        title: "Schedule",
        url: "/app/schedule",
        icon: CalendarDays,
      },


      {
        id: "nav-my-docs",
        title: "My Docs",
        url: "/app/my-docs",
        icon: FolderOpen,
      },
      
{
  id: "nav-attendance",
  title: "Attendance",
  icon: Clock3,
  items: [
    {
      id: "sub-attendance",
      title: "Attendance",
      url: "/app/attendance",
    },
    {
      id: "sub-attendance-approval",
      title: "Attendance Approval",
      url: "/app/attendance/approvals",
    },
  ],
},


      {
        id: "nav-leave",
        title: "Leave Management",
        icon: CalendarDays,
        // The existing sidebar renders `items` as a collapsible submenu.
        items: [
          {
            id: "sub-leave-main",
            title: "Leave",
            url: "/app/leave",
          },
          {
            id: "sub-leave-approval",
            title: "Leave Approval",
            url: "/app/leave/approvals",
            // Only users authorized to see their approval inbox.
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              (!isPureSystemAdmin(ctx) &&
                (userHasPermission(ctx.permissions, "APPROVAL_VIEW_OWN") ||
                  userHasPermission(ctx.permissions, "APPROVAL_VIEW_ALL"))),
          },
          {
            id: "sub-leave-setup",
            title: "Leave Setup",
            url: "/app/leave/setup",
            // HR / admin role AND actual Leave Plan viewing permission.
            // Super Admin retains unrestricted navigation.
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              (userHasRole(ctx.roles, [
                "HR_MANAGER",
                "HR_SPECIALIST",
                "HR_REVIEWER",
                "HR",
                "SYSTEM_ADMIN",
                "ADMIN",
              ]) && userHasPermission(ctx.permissions, "LEAVE_PLAN_VIEW")),
          },
        ],
      },
      {
        id: "nav-requisitions",
        title: "Requisitions",
        icon: FileText,
        // REQUISITION module: visible to anyone who can view or review requisitions
        isPermitted: (ctx) => {
          if (isSuperAdmin(ctx)) return true;
          if (isPureSystemAdmin(ctx)) return false;
          return (
            userHasPermission(ctx.permissions, "REQUISITION.VIEW") ||
            userHasPermission(ctx.permissions, "REQUISITION.VIEW_OWN") ||
            userHasPermission(ctx.permissions, "REQUISITION_VIEW_OWN") ||
            userHasPermission(ctx.permissions, "REQUISITION.VIEW_SCOPE") ||
            userHasPermission(ctx.permissions, "REQUISITION_VIEW_SCOPE") ||
            userHasPermission(ctx.permissions, "REQUEST.VIEW") ||
            userHasPermission(ctx.permissions, "REQUEST.LIST_MINE") ||
            userHasRole(ctx.roles, [
              "DEPARTMENT_REQUESTOR",
              "REQUESTOR",
              "LINE_MANAGER",
              "SECTION_HEAD",
              "HEAD_OF_DEPARTMENT",
              "HOD",
              "HR_SPECIALIST",
              "HR_REVIEWER",
              "HR_MANAGER",
              "HR",
              "FINANCE_MANAGER",
              "FINANCE",
              "BUDGET_CONTROLLER",
              "PROCUREMENT_OFFICER",
              "PROCUREMENT",
              "MAIN_INTERVIEWER",
              "PANEL_INTERVIEWER",
            ])
          );
        },
        items: [
          {
            id: "sub-my-requests",
            title: "My Requests",
            url: "/app/requests?scope=mine",
            // Anyone who can view or raise requests sees their own
            isPermitted: (ctx) => {
              if (isSuperAdmin(ctx)) return true;
              if (isPureSystemAdmin(ctx)) return false;
              const hasPerm =
                userHasPermission(ctx.permissions, "REQUISITION.VIEW") ||
                userHasPermission(ctx.permissions, "REQUISITION.VIEW_OWN") ||
                userHasPermission(ctx.permissions, "REQUISITION_VIEW_OWN") ||
                userHasPermission(ctx.permissions, "REQUEST.VIEW") ||
              userHasPermission(ctx.permissions, "REQUEST.LIST_MINE") ||
                userHasPermission(ctx.permissions, "REQUISITION.CREATE") ||
                userHasPermission(ctx.permissions, "REQUISITION_CREATE");
              const hasEligibleRole = userHasRole(ctx.roles, [
                "DEPARTMENT_REQUESTOR",
                "REQUESTOR",
                "LINE_MANAGER",
                "SECTION_HEAD",
                "HEAD_OF_DEPARTMENT",
                "HOD",
                "HR_SPECIALIST",
                "HR_REVIEWER",
                "HR_MANAGER",
                "HR",
                "FINANCE_MANAGER",
                "FINANCE",
                "BUDGET_CONTROLLER",
                "PROCUREMENT_OFFICER",
                "PROCUREMENT",
                "MAIN_INTERVIEWER",
                "PANEL_INTERVIEWER",
                "EMPLOYEE",
              ]);
              return hasPerm && hasEligibleRole;
            },
          },
          {
            id: "sub-all-requests",
            title: "All Requests",
            url: "/app/requests?scope=all",
            // Visible only to elevated roles with department or organizational oversight
            isPermitted: (ctx) => {
              if (isSuperAdmin(ctx)) return true;
              if (isPureSystemAdmin(ctx)) return false;
              const hasPerm =
                userHasPermission(ctx.permissions, "REQUISITION.VIEW") ||
                userHasPermission(ctx.permissions, "REQUISITION.VIEW_SCOPE") ||
                userHasPermission(ctx.permissions, "REQUISITION_VIEW_SCOPE") ||
              userHasPermission(ctx.permissions, "REQUISITION.VIEW_ALL") ||
                userHasPermission(ctx.permissions, "REQUISITION_VIEW_ALL") ||
                userHasPermission(ctx.permissions, "REQUEST.VIEW");
              const hasEligibleRole = userHasRole(ctx.roles, [
                "HEAD_OF_DEPARTMENT",
                "HOD",
                "LINE_MANAGER",
                "SECTION_HEAD",
                "HR_SPECIALIST",
                "HR_REVIEWER",
                "HR_MANAGER",
                "HR",
                "FINANCE_MANAGER",
                "FINANCE",
                "BUDGET_CONTROLLER",
                "PROCUREMENT_OFFICER",
                "PROCUREMENT",
              ]);
              return hasPerm && hasEligibleRole;
            },
          },
        ],
      },
      {
        id: "nav-approvals",
        title: "Approvals",
        url: "/app/approvals",
        icon: ShieldCheck,
        // Standalone Control Center for approvers across modules
        isPermitted: (ctx) => {
          if (isSuperAdmin(ctx)) return true;
          if (isPureSystemAdmin(ctx)) return false;
          const hasPerm =
            userHasPermission(ctx.permissions, "APPROVAL_VIEW_OWN") ||
            userHasPermission(ctx.permissions, "APPROVAL_VIEW_ALL") ||
            userHasPermission(ctx.permissions, "REQUISITION.VIEW") ||
            userHasPermission(ctx.permissions, "REQUISITION.VIEW_SCOPE") ||
            userHasPermission(ctx.permissions, "REQUISITION_VIEW_SCOPE") ||
            userHasPermission(ctx.permissions, "REQUEST.VIEW") ||
            userHasPermission(ctx.permissions, "REQUISITION.APPROVE") ||
            userHasPermission(ctx.permissions, "REQUEST.APPROVE");
          const hasEligibleRole = userHasRole(ctx.roles, [
            "LINE_MANAGER",
            "SECTION_HEAD",
            "HEAD_OF_DEPARTMENT",
            "HOD",
            "HR_SPECIALIST",
            "HR_REVIEWER",
            "HR_MANAGER",
            "HR",
            "FINANCE_MANAGER",
            "FINANCE",
            "BUDGET_CONTROLLER",
            "PROCUREMENT_OFFICER",
            "PROCUREMENT",
          ]);
          return hasPerm && hasEligibleRole;
        },
      },
    ],
  },
  {
    id: "group-operations",
    groupLabel: "Operations",
    items: [
      {
        id: "nav-budget",
        title: "Budget",
        icon: Wallet,
        url: "/app/budget",
        // BUDGET.VIEW: Finance, HOD (own department) (Part 2.1 & 2.2)
        isPermitted: (ctx) => {
          if (isSuperAdmin(ctx)) return true;
          if (isPureSystemAdmin(ctx)) return false;
          const hasPerm = userHasPermission(ctx.permissions, "BUDGET.VIEW");
          const hasEligibleRole = userHasRole(ctx.roles, [
            "FINANCE_MANAGER",
            "FINANCE",
            "BUDGET_CONTROLLER",
            "HEAD_OF_DEPARTMENT",
            "HOD",
          ]);
          return hasPerm && hasEligibleRole;
        },
        items: [
          // Budget master data (Fiscal Year, Periods, Categories) — Super Admin only
          { title: "Control Center", url: "/app/budget" },
          { title: "Dashboard", url: "/app/budget/dashboard" },
          { title: "Department Budgets", url: "/app/budget/dept-budget" },
          { title: "Transactions", url: "/app/budget/transactions" },
          {
            title: "Master",
            url: "/app/budget/master",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasRole(ctx.roles, ["SUPER_ADMIN", "FINANCE_MANAGER", "SYSTEM_ADMIN"]) ||
              userHasPermission(ctx.permissions, "BUDGET.ALLOCATE"),
          },
        ],
      },
      {
        id: "nav-candidates",
        title: "Candidates",
        url: "/app/candidates",
        icon: Users,
        // CANDIDATE.VIEW: Main Interviewer, HR, Procurement, HOD (Part 2.1 & 2.2)
        isPermitted: (ctx) => {
          if (isSuperAdmin(ctx)) return true;
          if (isPureSystemAdmin(ctx)) return false;
          const hasPerm = userHasPermission(ctx.permissions, "CANDIDATE.VIEW");
          const hasEligibleRole = userHasRole(ctx.roles, [
            "MAIN_INTERVIEWER",
            "PANEL_INTERVIEWER",
            "INTERVIEWER",
            "HR_SPECIALIST",
            "HR_REVIEWER",
            "HR_MANAGER",
            "HR",
            "PROCUREMENT_OFFICER",
            "PROCUREMENT",
            "HEAD_OF_DEPARTMENT",
            "HOD",
          ]);
          return hasPerm && hasEligibleRole;
        },
      },
      {
        id: "nav-employees",
        title: "Workforce",
        url: "/app/employees",
        icon: Users,
        // Employee register: HR and authorized operational managers.
        isPermitted: (ctx) => {
          if (isSuperAdmin(ctx)) return true;
          if (isPureSystemAdmin(ctx)) return false;
          const hasPerm =
            userHasPermission(ctx.permissions, "EMPLOYEE.VIEW") ||
            userHasPermission(ctx.permissions, "WORKFORCE.VIEW") ||
            userHasPermission(ctx.permissions, "WORKFORCE.MANAGE");
          const hasEligibleRole = userHasRole(ctx.roles, [
            "HR_SPECIALIST",
            "HR_REVIEWER",
            "HR_MANAGER",
            "HR",
            "LINE_MANAGER",
            "SECTION_HEAD",
            "HEAD_OF_DEPARTMENT",
            "HOD",
          ]);
          return hasPerm && hasEligibleRole;
        },
      },
      // {
      //   id: "nav-workforce",
      //   title: "Workforce",
      //   url: "/app/workforce",
      //   icon: UserPlus,
      //   // Workforce view permission: HR, Line Manager, HOD (Part 2.1 & 2.2)
      //   // Hidden for now per user request
      //   isPermitted: (_ctx) => false,
      //   /*
      //   isPermitted: (ctx) => {
      //     if (isSuperAdmin(ctx)) return true;
      //     if (isPureSystemAdmin(ctx)) return false;
      //     const hasPerm =
      //       userHasPermission(ctx.permissions, "WORKFORCE.VIEW") ||
      //       userHasPermission(ctx.permissions, "WORKFORCE.MANAGE") ||
      //       userHasPermission(ctx.permissions, "ONBOARDING.VIEW");
      //     const hasEligibleRole = userHasRole(ctx.roles, [
      //       "HR_SPECIALIST",
      //       "HR_REVIEWER",
      //       "HR_MANAGER",
      //       "HR",
      //       "LINE_MANAGER",
      //       "SECTION_HEAD",
      //       "HEAD_OF_DEPARTMENT",
      //       "HOD",
      //     ]);
      //     return hasPerm && hasEligibleRole;
      //   },
      //   */
      //   items: [
      //     { id: "sub-workforce-directory", title: "Directory", url: "/app/workforce" },
      //     { id: "sub-resource-pool", title: "Resource Pool", url: "/app/workforce/resource-pool" },
      //     { id: "sub-allocations", title: "Allocations", url: "/app/workforce/allocations" },
      //     { id: "sub-onboarding", title: "Onboarding", url: "/app/workforce/onboarding" },
      //   ],
      // },
      {
        id: "nav-vendors",
        title: "Vendors",
        url: "/app/vendors",
        icon: Store,
        // VENDOR.VIEW: Procurement Officer (Part 2.1 & 2.2)
        isPermitted: (ctx) => {
          if (isSuperAdmin(ctx)) return true;
          if (isPureSystemAdmin(ctx)) return false;
          if (userHasPermission(ctx.permissions, "VENDOR_DOCUMENT_REVIEW")) return true;
          const hasPerm =
            userHasPermission(ctx.permissions, "VENDOR.VIEW") ||
            userHasPermission(ctx.permissions, "PROCUREMENT.VIEW");
          const hasEligibleRole = userHasRole(ctx.roles, [
            "PROCUREMENT_OFFICER",
            "PROCUREMENT",
            "VENDOR_MANAGER",
          ]);
          return hasPerm && hasEligibleRole;
        },
        items: [
          {
            id: "sub-vendors-directory",
            title: "Directory",
            url: "/app/vendors",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasPermission(ctx.permissions, "VENDOR.VIEW") ||
              userHasPermission(ctx.permissions, "PROCUREMENT.VIEW"),
          },
          {
            id: "sub-vendor-documents-review",
            title: "Vendor documents to check",
            url: "/app/vendor-documents",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasPermission(ctx.permissions, "VENDOR_DOCUMENT_REVIEW"),
          },
          {
            id: "sub-procurement-portal",
            title: "Procurement Portal",
            url: "/app/procurement",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasPermission(ctx.permissions, "PROCUREMENT.VIEW") ||
              userHasRole(ctx.roles, ["PROCUREMENT_OFFICER", "PROCUREMENT", "VENDOR_MANAGER"]),
          },
        ],
      },
      {
        id: "nav-sourcing",
        title: "Sourcing",
        url: "/app/sourcing",
        icon: Compass,
        isPermitted: (ctx) => {
          if (isSuperAdmin(ctx)) return true;
          if (isPureSystemAdmin(ctx)) return false;
          return (
            userHasPermission(ctx.permissions, "SOURCING_MANAGE_OWN") ||
            userHasPermission(ctx.permissions, "SOURCING_VIEW_ALL")
          );
        },
        items: [
          {
            id: "sub-my-sourcing",
            title: "My sourcing",
            url: "/app/sourcing",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasPermission(ctx.permissions, "SOURCING_MANAGE_OWN") ||
              userHasPermission(ctx.permissions, "SOURCING_VIEW_ALL"),
          },
          {
            id: "sub-sourcing-overview",
            title: "Overview",
            url: "/app/sourcing/overview",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasPermission(ctx.permissions, "SOURCING_VIEW_ALL"),
          },
        ],
      },
      {
        id: "nav-reports",
        title: "Reports",
        url: "/app/reports",
        icon: BarChart3,
        // Reports view permission: HOD, HR Specialist, Finance Manager, Procurement Officer (Part 2.1 & 2.2)
        isPermitted: (ctx) => {
          if (isSuperAdmin(ctx)) return true;
          if (isPureSystemAdmin(ctx)) return false;
          const hasPerm =
            userHasPermission(ctx.permissions, "REPORTS.VIEW") ||
            userHasPermission(ctx.permissions, "REPORT.VIEW");
          const hasEligibleRole = userHasRole(ctx.roles, [
            "HEAD_OF_DEPARTMENT",
            "HOD",
            "HR_SPECIALIST",
            "HR_REVIEWER",
            "HR_MANAGER",
            "HR",
            "FINANCE_MANAGER",
            "FINANCE",
            "BUDGET_CONTROLLER",
            "PROCUREMENT_OFFICER",
            "PROCUREMENT",
          ]);
          return hasPerm && hasEligibleRole;
        },
      },
    ],
  },
  {
    id: "group-administration",
    groupLabel: "Administration",
    isPermitted: (ctx) =>
      isSuperAdmin(ctx) ||
      userHasRole(ctx.roles, ["SYSTEM_ADMIN", "ADMIN"]) ||
      userHasPermission(ctx.permissions, "USER.VIEW") ||
      userHasPermission(ctx.permissions, "USER_VIEW") ||
      userHasPermission(ctx.permissions, "ORG.VIEW") ||
      userHasPermission(ctx.permissions, "SECURITY.VIEW"),
    items: [
      {
        id: "nav-admin-group",
        title: "Administration",
        icon: Building2,
        items: [
          // Master Data
          {
            id: "sub-org",
            title: "Organization",
            url: "/app/administration/master-data/organization",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasRole(ctx.roles, ["SYSTEM_ADMIN", "ADMIN"]) ||
              userHasPermission(ctx.permissions, "ORG.VIEW"),
          },
          {
            id: "sub-salary-grade",
            title: "Salary & Grade",
            url: "/app/administration/master-data/salary-grade",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasRole(ctx.roles, ["SYSTEM_ADMIN", "ADMIN"]) ||
              userHasPermission(ctx.permissions, "ORG.VIEW"),
          },
          {
            id: "sub-sg-masters",
            title: "S&G Masters",
            url: "/app/administration/master-data/sg-masters",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasRole(ctx.roles, ["SYSTEM_ADMIN", "ADMIN"]) ||
              userHasPermission(ctx.permissions, "ORG.VIEW"),
          },
          // Users
          {
            id: "sub-users",
            title: "Users",
            url: "/app/administration/users",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasRole(ctx.roles, ["SYSTEM_ADMIN", "ADMIN"]) ||
              userHasPermission(ctx.permissions, "USER.VIEW") ||
              userHasPermission(ctx.permissions, "USER_VIEW"),
          },

          // Security
          {
            id: "sub-security-dashboard",
            title: "Security Dashboard",
            url: "/app/administration/security-dashboard",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasRole(ctx.roles, ["SYSTEM_ADMIN", "ADMIN"]) ||
              userHasPermission(ctx.permissions, "SECURITY.VIEW"),
          },
        ],
      },
    ],
  },
  {
    id: "group-settings",
    groupLabel: "Settings",
    isPermitted: (ctx) =>
      isSuperAdmin(ctx) ||
      userHasRole(ctx.roles, ["SYSTEM_ADMIN", "ADMIN", "SUPER_ADMIN", "HR_SPECIALIST", "HR_MANAGER", "FINANCE_MANAGER", "EXECUTIVE", "MANAGER"]) ||
      userHasPermission(ctx.permissions, "APPROVAL_DESIGN_VIEW") ||
      userHasPermission(ctx.permissions, "APPROVAL_DESIGN_MANAGE") ||
      userHasPermission(ctx.permissions, "REQUISITION.VIEW") ||
      userHasPermission(ctx.permissions, "SECURITY.VIEW") ||
      userHasPermission(ctx.permissions, "EMPLOYEE_DOCUMENT_TYPE_MANAGE") ||
      userHasPermission(ctx.permissions, "EMPLOYEE_FILES_ADMIN") ||
      userHasPermission(ctx.permissions, "SOURCING_SETTINGS_MANAGE") ||
      userHasPermission(ctx.permissions, "SOURCING_VIEW_ALL") ||
      userHasPermission(ctx.permissions, "VENDOR_DOCUMENT_REQUIREMENTS_MANAGE") ||
      userHasPermission(ctx.permissions, "JOB_DESCRIPTION_MANAGE") ||
      userHasPermission(ctx.permissions, "FUNCTIONAL_AREA_MANAGE") ||
      userHasRole(ctx.roles, ["SUPER_ADMIN", "SYSTEM_ADMIN", "HR", "HR_SPECIALIST"]),
    items: [
      {
        id: "nav-settings-group",
        title: "Settings",
        icon: Settings,
        items: [
          {
            id: "sub-sourcing-settings",
            title: "Sourcing Settings",
            url: "/app/settings/sourcing",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasPermission(ctx.permissions, "SOURCING_SETTINGS_MANAGE") ||
              userHasPermission(ctx.permissions, "SOURCING_VIEW_ALL"),
          },
          {
            id: "sub-requisition-settings",
            title: "Requisition Settings",
            url: "/app/settings/requisitions",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasRole(ctx.roles, ["SYSTEM_ADMIN", "ADMIN", "HR_SPECIALIST", "HR_MANAGER", "FINANCE_MANAGER"]) ||
              userHasPermission(ctx.permissions, "REQUISITION.VIEW") ||
              userHasPermission(ctx.permissions, "APPROVAL_DESIGN_VIEW"),
          },
          {
            id: "sub-approval-settings",
            title: "Approvals",
            url: "/app/settings/approvals",
            isPermitted: (ctx) => userHasPermission(ctx.permissions, "APPROVAL_DESIGN_VIEW"),
          },
          {
            id: "sub-document-types-settings",
            title: "Document Types",
            url: "/app/settings/document-types",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasRole(ctx.roles, ["SYSTEM_ADMIN", "ADMIN", "SUPER_ADMIN", "HR_MANAGER"]) ||
              userHasPermission(ctx.permissions, "EMPLOYEE_DOCUMENT_TYPE_MANAGE") ||
              userHasPermission(ctx.permissions, "EMPLOYEE_FILES_ADMIN"),
          },
          {
            id: "sub-vendor-documents-settings",
            title: "Vendor documents",
            url: "/app/settings/vendor-documents",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasPermission(ctx.permissions, "VENDOR_DOCUMENT_REQUIREMENTS_MANAGE"),
          },
          {
            id: "sub-security-settings",
            title: "Security Settings",
            url: "/app/administration/security/settings",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasRole(ctx.roles, ["SYSTEM_ADMIN", "ADMIN"]) ||
              userHasPermission(ctx.permissions, "SECURITY.VIEW"),
          },
          {
            id: "sub-system-settings",
            title: "System Settings",
            url: "/app/administration/settings",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasRole(ctx.roles, ["SYSTEM_ADMIN", "ADMIN"]),
          },
        ],
      },
      {
        id: "nav-sg-masters-group",
        title: "S&G Masters",
        icon: FolderOpen,
        items: [
          {
            id: "sub-sg-masters-settings",
            title: "S&G Masters",
            url: "/app/administration/master-data/sg-masters",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasRole(ctx.roles, ["SYSTEM_ADMIN", "ADMIN"]) ||
              userHasPermission(ctx.permissions, "ORG.VIEW"),
          },
          {
            id: "sub-job-descriptions-settings",
            title: "Job descriptions",
            url: "/app/settings/job-descriptions",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasPermission(ctx.permissions, "JOB_DESCRIPTION_MANAGE"),
          },
        ],
      },
      {
        id: "nav-kscr-engine-settings",
        title: "KSCR engine settings",
        icon: Settings,
        items: [
          {
            id: "sub-functional-areas-settings",
            title: "Functional areas",
            url: "/app/settings/functional-areas",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasPermission(ctx.permissions, "FUNCTIONAL_AREA_MANAGE"),
          },
          {
            id: "sub-kscr-job-families",
            title: "Job families",
            url: "/app/settings/job-families",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasRole(ctx.roles, ["SUPER_ADMIN", "SYSTEM_ADMIN", "HR", "HR_SPECIALIST"]),
          },
          {
            id: "sub-kscr-job-profiles",
            title: "Job profiles",
            url: "/app/settings/job-profiles",
            isPermitted: (ctx) =>
              isSuperAdmin(ctx) ||
              userHasRole(ctx.roles, ["SUPER_ADMIN", "SYSTEM_ADMIN", "HR", "HR_SPECIALIST"]),
          },
        ],
      },
    ],
  },
];

/**
 * Filters the internal navigation tree for the authenticated user.
 * Unmet items and empty groups are completely omitted (never disabled).
 * Superadmin user has full access across all pages.
 */
export function getFilteredNavGroups(context: NavUserContext): InternalNavGroup[] {
  const result: InternalNavGroup[] = [];
  const isSuper = isSuperAdmin(context);

  for (const group of INTERNAL_NAV_GROUPS) {
    // 1. Check group-level permissions (superadmin has access to all groups)
    if (!isSuper) {
      if (group.requiredRole && !userHasRole(context.roles, group.requiredRole)) {
        continue;
      }
      if (group.isPermitted && !group.isPermitted(context)) {
        continue;
      }
    }

    // 2. Filter items inside group
    const visibleItems: InternalNavItem[] = [];

    for (const item of group.items) {
      if (!isSuper) {
        if (item.requiredRoles && !userHasRole(context.roles, item.requiredRoles)) {
          continue;
        }
        if (item.requiredPermission && !userHasPermission(context.permissions, item.requiredPermission)) {
          continue;
        }
        if (item.requiredPermissions && !item.requiredPermissions.every((p) => userHasPermission(context.permissions, p))) {
          continue;
        }
        if (item.isPermitted && !item.isPermitted(context)) {
          continue;
        }
      }

      // Filter subitems if any
      if (item.items && item.items.length > 0) {
        const visibleSubItems = item.items.filter((sub) => {
          if (isSuper) return true;
          if (sub.requiredRole && !userHasRole(context.roles, sub.requiredRole)) return false;
          if (sub.requiredRoles && !userHasRole(context.roles, sub.requiredRoles)) return false;
          if (sub.requiredPermission && !userHasPermission(context.permissions, sub.requiredPermission)) return false;
          if (sub.requiredPermissions && !sub.requiredPermissions.every((p) => userHasPermission(context.permissions, p))) return false;
          if (sub.isPermitted && !sub.isPermitted(context)) return false;
          return true;
        });

        // If an item has a subitem list and all subitems were filtered, omit parent unless it has a direct url
        if (visibleSubItems.length === 0 && !item.url) {
          continue;
        }

        visibleItems.push({
          ...item,
          items: visibleSubItems,
        });
      } else {
        visibleItems.push(item);
      }
    }

    // 3. Only include groups that have at least one visible item
    if (visibleItems.length > 0) {
      result.push({
        ...group,
        items: visibleItems,
      });
    }
  }

  return result;
}
