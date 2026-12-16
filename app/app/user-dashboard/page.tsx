"use client";

import { useState } from "react";

import { useAuth } from "@/context/AuthContext";

import {
  DashboardSwitcher,
  type DashboardView,
} from "@/components/oms/dashboard/DashboardSwitcher";

import OutsourceTeamDashboard from "@/components/oms/dashboard/OutsourceTeamDashboard";

import RequestorDashboard from "@/components/oms/dashboard/requestor/RequestorDashboard";

import SectionHeadDashboard from "@/components/oms/dashboard/section-head/SectionHeadDashboard";

import DepartmentHeadDashboard from "@/components/oms/dashboard/department-head/DepartmentHeadDashboard";

import HRDashboard from "@/components/oms/dashboard/hr/HRDashboard";

export default function UserDashboardPage() {
  const { user } = useAuth();

  const [
    dashboardView,
    setDashboardView,
  ] = useState<DashboardView>(
    "outsource-team",
  );

  if (!user) {
    return <OutsourceTeamDashboard />;
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">

      <div className="mx-auto flex w-full max-w-[1680px] justify-end px-4 pt-3 sm:px-6">

        <DashboardSwitcher
          value={dashboardView}
          onChange={setDashboardView}
        />

      </div>

      {dashboardView === "outsource-team" && (
        <OutsourceTeamDashboard />
      )}

      {dashboardView === "requestor" && (
        <RequestorDashboard />
      )}

      {dashboardView === "section-head" && (
        <SectionHeadDashboard />
      )}

      {dashboardView === "department-head" && (
        <DepartmentHeadDashboard />
      )}

      {dashboardView === "hr" && (
        <HRDashboard />
      )}

    </div>
  );
}