
"use client";

import {
  useEffect,
} from "react";

import {
  useParams,
  useRouter,
} from "next/navigation";

import {
  EmployeeApprovalDetail,
} from "@/components/oms/self-service/approvals/EmployeeApprovalDetail";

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

export default function ApprovalDetailPage() {
  const params = useParams<{
    id: string;
  }>();

  const router = useRouter();

  const {
    user,
    isLoading,
  } = useAuth();

  const app = useAppContext();

  const id =
    typeof params.id === "string"
      ? params.id
      : "";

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

  const sessionRoles =
    user?.roles ?? [];

  const employeeOnly =
    !administrator &&
    (
      isEmployeeOnly(sessionRoles) ||
      (
        app.status === "ready" &&
        isEmployeeOnly(app.roles)
      )
    );

  const roleLoading =
    isLoading ||
    (
      !administrator &&
      sessionRoles.length === 0 &&
      app.status === "loading"
    );

  useEffect(() => {
    if (
      !roleLoading &&
      !employeeOnly
    ) {
      router.replace("/app/approvals");
    }
  }, [
    roleLoading,
    employeeOnly,
    router,
  ]);

  if (roleLoading || !employeeOnly) {
    return (
      <div
        role="status"
        className="p-6 text-sm text-slate-500"
      >
        Opening approvals...
      </div>
    );
  }

  return (
    <EmployeeApprovalsGuard>
      <EmployeeApprovalDetail
        instanceId={id}
      />
    </EmployeeApprovalsGuard>
  );
}
