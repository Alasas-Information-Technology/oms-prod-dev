"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarDays, ShieldCheck, Building2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useInternalNavigation } from "@/hooks/useInternalNavigation";
import { type DashboardView } from "@/components/oms/dashboard/DashboardSwitcher";
import OutsourceTeamDashboard from "@/components/oms/dashboard/OutsourceTeamDashboard";
import RequestorDashboard from "@/components/oms/dashboard/requestor/RequestorDashboard";
import SectionHeadDashboard from "@/components/oms/dashboard/section-head/SectionHeadDashboard";
import DepartmentHeadDashboard from "@/components/oms/dashboard/department-head/DepartmentHeadDashboard";
import HRDashboard from "@/components/oms/dashboard/hr/HRDashboard";
import { PlatformDashboard, PlatformStatusBar } from "@/components/oms/dashboard/PlatformDashboard";
import {
  RecentAdminChangesCard,
  SuperAdminDashboard,
} from "@/components/oms/dashboard/SuperAdminDashboard";
import { userHasPermission, userHasRole } from "@/lib/navigation/internal-nav";
import { FestivalSlot } from "@/components/festival/FestivalProvider";
import { YearReviewStrip } from "@/components/festival/YearReviewStrip";
import { NewYearWelcomeDialog } from "@/components/festival/NewYearWelcomeDialog";
import {
  FestivalBannerBackdrop,
  useFestivalBanner,
} from "@/components/festival/FestivalBanner";

function ExecutiveHeroBanner({
  displayName,
  roleLabel,
  scopeLabel,
  subtitle,
  isPlatformOwner,
}: {
  displayName: string;
  roleLabel: string;
  scopeLabel: string;
  subtitle: string;
  isPlatformOwner: boolean;
}) {
  const date = React.useMemo(
    () =>
      new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Dubai",
      }).format(new Date()),
    [],
  );

  const fest = useFestivalBanner(displayName);
  const greeting = fest.greeting ?? `Welcome back, ${displayName}`;
  const Icon = isPlatformOwner ? ShieldCheck : Building2;

  return (
    <div className="px-4 sm:px-6">
      <section
        className={`relative isolate rounded-2xl bg-secondary text-white ${fest.hasPrimary ? "festival-welcome-banner" : ""
          }`}
      >
        {fest.isFestive ? (
          <FestivalBannerBackdrop code={fest.code} />
        ) : (
          <>
            <div
              aria-hidden="true"
              className="banner-glow pointer-events-none absolute inset-0 origin-top-left bg-[radial-gradient(120%_130%_at_0%_0%,hsl(var(--primary)/0.22),transparent_58%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-28 size-[320px] rounded-full border border-white/10"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -top-10 size-[210px] rounded-full border border-white/10"
            />
          </>
        )}

        <div className="relative px-5 py-5 sm:px-7 sm:py-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p suppressHydrationWarning className="flex items-center gap-2 text-xs font-medium text-white/80">
                <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
                {date || "Dubai, UAE"}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight !text-white sm:text-[1.75rem]">
                {greeting}
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm leading-5 text-white/85">
                {fest.subtitle ?? subtitle}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-3 rounded-xl border border-white/20 bg-white/[0.08] px-3.5 py-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10">
                <Icon className="size-5 text-white/90" strokeWidth={1.8} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-white/80">Active view</p>
                <p className="text-sm font-semibold !text-white">{roleLabel}</p>
              </div>
            </div>
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-x-8 gap-y-2 border-t border-white/15 pt-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-medium text-white/70">Organization</dt>
              <dd className="mt-0.5 text-sm font-semibold !text-white">DIEZ</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-white/70">Scope</dt>
              <dd className="mt-0.5 text-sm font-semibold !text-white">{scopeLabel}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-white/70">Focus</dt>
              <dd className="mt-0.5 text-sm font-semibold !text-white">
                {isPlatformOwner ? "Platform & organisation" : "Whole organisation"}
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
}

export default function UserDashboardPage() {
  const { user, navGroups } = useInternalNavigation();
  if (!user) return null;

  const views: DashboardView[] = [];
  if (userHasRole(user.roles, ["HEAD_OF_DEPARTMENT", "DEPARTMENT_HEAD", "HOD"])) views.push("department-head");
  if (userHasRole(user.roles, "SECTION_HEAD")) views.push("section-head");
  if (userHasRole(user.roles, ["HR", "HR_SPECIALIST", "HR_REVIEWER", "HR_MANAGER"])) views.push("hr");
  if (userHasRole(user.roles, ["REQUESTOR", "DEPARTMENT_REQUESTOR", "REQUESTER"])) views.push("requestor");
  if (user.audience === "OUTSOURCED") views.push("outsource-team");
  const dashboardView = views[0];
  const modules = navGroups.flatMap((group) => group.items).filter((item) => item.url && item.url !== "/app");

  const hasPlatformView = Boolean(
    user.permissions?.includes("PLATFORM_DASHBOARD_VIEW"),
  );
  const hasOrgAdminView = Boolean(
    userHasPermission(user.permissions, "SECURITY.DASHBOARD.VIEW") &&
    userHasPermission(user.permissions, "USER.VIEW"),
  );
  const isExecutive = hasPlatformView || hasOrgAdminView;

  const hasWelcomeBanner =
    isExecutive ||
    dashboardView === "department-head" ||
    dashboardView === "section-head" ||
    dashboardView === "hr" ||
    dashboardView === "requestor";

  const displayName = user.fullName || user.username || "there";

  return (
    <div data-dashboard={dashboardView} className="relative flex w-full min-w-0 flex-col gap-5 pb-8 pt-3">
      <FestivalSlot name="home-snow" />
      <NewYearWelcomeDialog />

      <div className="relative z-10 flex w-full min-w-0 flex-col gap-5">
      {isExecutive && (
        <div className="px-4 sm:px-6">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            My Dashboard
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {hasPlatformView ? "Platform owner workspace" : "Super administrator workspace"}
          </p>
        </div>
      )}

      {isExecutive && (
        <ExecutiveHeroBanner
          displayName={displayName}
          roleLabel={hasPlatformView ? "Platform owner" : "Super administrator"}
          scopeLabel={hasPlatformView ? "All units incl. Platform" : "All DIEZ units"}
          subtitle={
            hasPlatformView
              ? "Organisation pulse, live health, and scheduled jobs in one place."
              : "People, vendors, hiring, approvals, access, and security across DIEZ."
          }
          isPlatformOwner={hasPlatformView}
        />
      )}

      {hasPlatformView && <PlatformStatusBar />}

      {!hasWelcomeBanner && <FestivalSlot name="home-card" />}
      {!hasWelcomeBanner && <YearReviewStrip inset />}

      {(hasPlatformView || hasOrgAdminView) && (
        <SuperAdminDashboard
          showAttentionBar={!hasPlatformView}
          showRecentChanges={!hasPlatformView}
        />
      )}
      {hasPlatformView && <PlatformDashboard />}
      {hasPlatformView && <RecentAdminChangesCard />}

      {!dashboardView && !isExecutive && modules.length > 0 && (
        <div className="mx-auto grid w-full gap-3 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
          {modules.map((item) => (
            <Card key={item.id} className="p-0">
              <Link
                href={item.url!}
                className="flex min-h-12 items-center gap-3 rounded-xl p-4 font-medium hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                <item.icon className="size-5" />
                {item.title}
              </Link>
            </Card>
          ))}
        </div>
      )}

      {dashboardView === "outsource-team" && <OutsourceTeamDashboard />}
      {dashboardView === "requestor" && <RequestorDashboard hideBanner={isExecutive} />}
      {dashboardView === "section-head" && <SectionHeadDashboard hideBanner={isExecutive} />}
      {dashboardView === "department-head" && <DepartmentHeadDashboard hideBanner={isExecutive} />}
      {dashboardView === "hr" && <HRDashboard hideBanner={isExecutive} />}
      </div>
    </div>
  );
}
