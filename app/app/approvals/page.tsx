
"use client";

import {
  Suspense,
} from "react";

import {
  ApprovalInboxPage,
} from "@/components/approval/ApprovalInboxPage";

import {
  EmployeeApprovalInbox,
} from "@/components/oms/self-service/approvals/EmployeeApprovalInbox";

import {
  EmployeeApprovalsGuard,
} from "@/components/oms/self-service/approvals/EmployeeApprovalsGuard";

import {
  useAppContext,
} from "@/components/oms/self-service/AppContextProvider";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  isEmployeeOnly,
} from "@/lib/self-service/login-landing";

function ApprovalsContent() {
  const {
    user,
    isLoading,
  } = useAuth();

  const app = useAppContext();

  if (isLoading) {
    return (
      <div
        role="status"
        className="h-80 animate-pulse rounded-xl bg-slate-100"
      />
    );
  }

  // Preserve the original OMS Administrator
  // Approvals Hub without making it depend
  // on Employee Self-Service configuration.
  const administrator =
    user?.isSuperAdmin === true ||
    user?.username?.toLowerCase() === "admin" ||
    (user?.roles ?? []).some(
      (role) =>
        [
          "SUPER_ADMIN",
          "SUPERADMIN",
          "SYSTEM_ADMIN",
        ].includes(role.toUpperCase()),
    );

  if (administrator) {
    return <ApprovalInboxPage />;
  }

  const sessionRoles =
    user?.roles ?? [];

  const employeeOnly =
    isEmployeeOnly(sessionRoles) ||
    (
      app.status === "ready" &&
      isEmployeeOnly(app.roles)
    );

  if (employeeOnly) {
    return (
      <EmployeeApprovalsGuard>
        <EmployeeApprovalInbox />
      </EmployeeApprovalsGuard>
    );
  }

  if (
    sessionRoles.length === 0 &&
    app.status === "loading"
  ) {
    return (
      <div
        role="status"
        className="p-6 text-sm text-slate-500"
      >
        Checking application access...
      </div>
    );
  }

  // All other OMS operational users retain
  // their existing Approvals Hub.
  return <ApprovalInboxPage />;
}

export default function ApprovalsPage() {
  return (
    <Suspense
      fallback={
        <div className="h-80 animate-pulse rounded-xl bg-slate-100" />
      }
    >
      <ApprovalsContent />
    </Suspense>
  );
}
