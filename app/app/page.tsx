
"use client";

import {
  useEffect,
} from "react";

import {
  useRouter,
} from "next/navigation";

import DashboardPage from "@/app/app/dashboard/page";

import {
  useAppContext,
} from "@/components/oms/self-service/AppContextProvider";

import {
  isEmployeeOnly,
  safeAppPath,
} from "@/lib/self-service/login-landing";

export default function Page() {
  const router = useRouter();

  const {
    status,
    data,
  } = useAppContext();

  const employeeOnly =
    data !== null &&
    isEmployeeOnly(
      data.roles,
    );

  const home =
    safeAppPath(
      data?.home,
    );

  const destination =
    employeeOnly
      ? "/app/me"
      : home &&
          home !== "/app"
        ? home
        : null;

  useEffect(() => {
    if (
      status !== "ready" ||
      !destination
    ) {
      return;
    }

    router.replace(
      destination,
    );
  }, [
    router,
    status,
    destination,
  ]);

  if (status !== "ready") {
    return (
      <div
        role="status"
        className="space-y-4 p-5"
      >
        <div className="h-20 animate-pulse rounded-xl bg-muted" />
        <div className="h-52 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (destination) {
    return (
      <div
        role="status"
        className="flex min-h-48 items-center justify-center text-sm text-muted-foreground"
      >
        Opening your dashboard...
      </div>
    );
  }

  // Existing non-employee roles retain
  // their current dashboard.
  return <DashboardPage />;
}
