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

import { userHasPermission, userHasRole } from "@/lib/navigation/internal-nav";
import { HomeActions } from "./HomeActions";

export default function UserDashboardPage({ outsourced }: { outsourced: boolean }) {
  const { user } = useAuth();
  const [selected, setDashboardView] = useState<DashboardView>();
  if (!user) return null;

  const views: DashboardView[] = [];
  if (userHasRole(user.roles, ["HR", "HR_SPECIALIST", "HR_REVIEWER", "HR_MANAGER"])) views.push("hr");
  if (userHasRole(user.roles, ["HEAD_OF_DEPARTMENT", "DEPARTMENT_HEAD", "HOD"])) views.push("department-head");
  if (userHasRole(user.roles, "SECTION_HEAD")) views.push("section-head");
  if (userHasRole(user.roles, ["REQUESTOR", "DEPARTMENT_REQUESTOR", "REQUESTER"])) views.push("requestor");
  if (outsourced) views.push("outsource-team");
  const dashboardView = selected && views.includes(selected) ? selected : views[0];
  const canCreate = ["REQUISITION_CREATE", "REQUISITION.CREATE"].some(code => userHasPermission(user.permissions, code));

  return (
    <div data-dashboard={dashboardView} className="flex w-full min-w-0 flex-col gap-3">

      <HomeActions userId={user.userId} canCreate={canCreate} />
      {views.length > 1 && <div className="mx-auto flex w-full max-w-[1680px] justify-end px-4 pt-3 sm:px-6">

        <DashboardSwitcher
          views={views}
          value={dashboardView}
          onChange={setDashboardView}
        />

      </div>}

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