
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import DashboardPage from "@/app/app/dashboard/page";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  useAppContext,
} from "@/components/oms/self-service/AppContextProvider";

import {
  isEmployeeOnly,
} from "@/lib/self-service/login-landing";

export default function Page() {
  const router = useRouter();

  const { user } = useAuth();
  const app = useAppContext();

  const roles =
    user?.roles?.length
      ? user.roles
      : app.status === "ready"
        ? app.roles
        : [];

  const isAdmin =
    user?.isSuperAdmin === true ||
    user?.username?.toLowerCase() === "admin" ||
    (user?.roles ?? []).some(
      (role) =>
        ["SUPER_ADMIN", "SUPERADMIN", "SYSTEM_ADMIN"]
          .includes(role.toUpperCase()),
    );

  const employeeOnly =
    !isAdmin &&
    isEmployeeOnly(roles);

  useEffect(() => {
    if (employeeOnly) {
      router.replace("/app/me");
    }
  }, [employeeOnly, router]);

  if (employeeOnly) {
    return (
      <div
        role="status"
        className="flex min-h-48 items-center justify-center text-sm text-slate-500"
      >
        Opening Employee Self-Service...
      </div>
    );
  }

  // Original OMS dashboard:
  // No new Employee approval requirement.
  return <DashboardPage />;
}
