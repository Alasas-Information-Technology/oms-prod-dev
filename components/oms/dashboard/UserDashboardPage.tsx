"use client";

import { useState } from "react";

import Link from "next/link";
import { Card } from "@/components/ui/card";
import { useInternalNavigation } from "@/hooks/useInternalNavigation";

import {
  DashboardSwitcher,
  type DashboardView,
} from "@/components/oms/dashboard/DashboardSwitcher";

import OutsourceTeamDashboard from "@/components/oms/dashboard/OutsourceTeamDashboard";

import RequestorDashboard from "@/components/oms/dashboard/requestor/RequestorDashboard";

import SectionHeadDashboard from "@/components/oms/dashboard/section-head/SectionHeadDashboard";

import DepartmentHeadDashboard from "@/components/oms/dashboard/department-head/DepartmentHeadDashboard";

import HRDashboard from "@/components/oms/dashboard/hr/HRDashboard";
import { PlatformDashboard } from "@/components/oms/dashboard/PlatformDashboard";
import { SuperAdminDashboard } from "@/components/oms/dashboard/SuperAdminDashboard";

import { userHasPermission, userHasRole } from "@/lib/navigation/internal-nav";
import { FestivalSlot } from "@/components/festival/FestivalProvider";
import { YearReviewStrip } from "@/components/festival/YearReviewStrip";
import { NewYearWelcomeDialog } from "@/components/festival/NewYearWelcomeDialog";
import { HomeActions } from "./HomeActions";

export default function UserDashboardPage() {
  const { user, navGroups } = useInternalNavigation();
  const [selected, setDashboardView] = useState<DashboardView>();
  if (!user) return null;

  const views: DashboardView[] = [];
  if (userHasRole(user.roles, ["HEAD_OF_DEPARTMENT", "DEPARTMENT_HEAD", "HOD"])) views.push("department-head");
  if (userHasRole(user.roles, "SECTION_HEAD")) views.push("section-head");
  if (userHasRole(user.roles, ["HR", "HR_SPECIALIST", "HR_REVIEWER", "HR_MANAGER"])) views.push("hr");
  if (userHasRole(user.roles, ["REQUESTOR", "DEPARTMENT_REQUESTOR", "REQUESTER"])) views.push("requestor");
  if (user.audience === "OUTSOURCED") views.push("outsource-team");
  const dashboardView = selected && views.includes(selected) ? selected : views[0];
  const canCreate = userHasPermission(user.permissions, "REQUISITION_CREATE");
  const modules = navGroups.flatMap(group => group.items).filter(item => item.url && item.url !== "/app");

  const hasWelcomeBanner =
    dashboardView === "department-head" ||
    dashboardView === "section-head" ||
    dashboardView === "hr" ||
    dashboardView === "requestor";

  const hasPlatformView = Boolean(
    user.permissions?.includes("PLATFORM_DASHBOARD_VIEW"),
  );
  const hasOrgAdminView = Boolean(
    userHasPermission(user.permissions, "SECURITY.DASHBOARD.VIEW") &&
      userHasPermission(user.permissions, "USER.VIEW"),
  );

  return (
    <div data-dashboard={dashboardView} className="relative flex w-full min-w-0 flex-col gap-6 pt-3">
      {hasPlatformView && <PlatformDashboard />}
      {(hasPlatformView || hasOrgAdminView) && <SuperAdminDashboard />}

      <FestivalSlot name="home-snow" />
      {!hasWelcomeBanner && <FestivalSlot name="home-card" />}
      {!hasWelcomeBanner && <YearReviewStrip inset />}
      <NewYearWelcomeDialog />

      {!dashboardView && modules.length > 0 && (
        <div className="mx-auto grid w-full gap-3 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
          {modules.map(item => (
            <Card key={item.id} className="p-0">
              <Link href={item.url!} className="flex min-h-12 items-center gap-3 rounded-xl p-4 font-medium hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
                <item.icon className="size-5" />{item.title}
              </Link>
            </Card>
          ))}
        </div>
      )}
       {views.length > 1 && <div className="mx-auto flex w-full  justify-end px-4 pt-3 sm:px-6">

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