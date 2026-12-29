"use client";

import { useQuery } from "@tanstack/react-query";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import { YearReviewStrip } from "@/components/festival/YearReviewStrip";
import {
  fetchDashboard,
  type SectionHeadDashboardData,
} from "@/lib/api/dashboards";
import { getSectionHeadSummary } from "@/lib/fixtures/section-head-dashboard.fixtures";
import {
  DashboardErrorState,
  DashboardFreshness,
  DashboardLoadingSkeleton,
} from "../DashboardDataBanner";
import { SectionHeadWelcomeBanner } from "./SectionHeadWelcomeBanner";
import { SectionHeadOverview } from "./SectionHeadOverview";
import { SectionHeadApprovalCentre } from "./SectionHeadApprovalCentre";
import { SectionHeadAttendance } from "./SectionHeadAttendance";
import { SectionHeadWorkPerformance } from "./SectionHeadWorkPerformance";
import { SectionHeadRequisitionOverview } from "./SectionHeadRequisitionOverview";
import { SectionHeadActivity } from "./SectionHeadActivity";
import styles from "./SectionHeadDashboard.module.css";

const BREADCRUMBS = [
  {
    label: "Dashboard",
    isCurrent: true,
  },
];

export default function SectionHeadDashboard({ hideBanner = false }: { hideBanner?: boolean } = {}) {
  const query = useQuery({
    queryKey: ["dashboard", "section-head"],
    queryFn: ({ signal }) =>
      fetchDashboard<SectionHeadDashboardData>("section-head", signal),
    staleTime: 60_000,
  });

  if (query.isPending) {
    return (
      <main className="mx-auto flex w-full flex-col gap-4 px-4 pb-5 sm:px-6">
        <PageBarBreadcrumbs crumbs={BREADCRUMBS} />
        <DashboardLoadingSkeleton />
      </main>
    );
  }

  if (query.isError) {
    return (
      <main className="mx-auto flex w-full flex-col gap-4 px-4 pb-5 sm:px-6">
        <PageBarBreadcrumbs crumbs={BREADCRUMBS} />
        <DashboardErrorState
          message={query.error.message}
          onRetry={() => query.refetch()}
        />
      </main>
    );
  }

  const {
    profile,
    work,
    attendance,
    requisitions: requests,
    pendingWork,
    performance,
    leaves,
    updatedAt,
  } = query.data;

  const summary = getSectionHeadSummary(requests);

  // More Inquiry is excluded because it is awaiting the employee's response.
  const approvalCounts = [
    summary.myApproval,
    work.pending,
    work.attendanceCorrections,
  ];
  const pendingApprovals = approvalCounts.reduce(
    (total, count) => total + count,
    0,
  );
  const approvalCategories = approvalCounts.filter((count) => count > 0).length;

  return (
    <main className="mx-auto flex w-full flex-col gap-4 px-4 pb-5 sm:px-6">
      <PageBarBreadcrumbs crumbs={BREADCRUMBS} />

      {!hideBanner && (
        <div
          className={`${styles.enter} flex flex-wrap items-end justify-between gap-2`}
        >
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              My Dashboard
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Section Head workspace
            </p>
          </div>

          <DashboardFreshness
            updatedAt={updatedAt}
            isFetching={query.isFetching}
            onRefresh={() => query.refetch()}
          />
        </div>
      )}

      {!hideBanner && (
        <SectionHeadWelcomeBanner
          userName={profile.userName}
          sectionName={profile.sectionName}
          departmentHead={profile.departmentHead}
          requestor={profile.requestor}
          pendingApprovals={pendingApprovals}
          approvalCategories={approvalCategories}
        />
      )}

      {!hideBanner && <YearReviewStrip />}

      <SectionHeadOverview
        internalCount={profile.internalCount}
        outsourcedCount={profile.outsourcedCount}
        pendingRequisitions={summary.myApproval}
        pendingWorkApprovals={work.pending}
      />

      <div className="grid min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-5">
        <div
          className={`${styles.enter} ${styles.delayOne} min-w-0 lg:col-span-3`}
        >
          <SectionHeadApprovalCentre
            pendingRequisitions={summary.myApproval}
            pendingWork={work.pending}
            attendanceCorrections={work.attendanceCorrections}
            moreInquiry={work.moreInquiry}
          />
        </div>

        <div
          className={`${styles.enter} ${styles.delayTwo} min-w-0 lg:col-span-2`}
        >
          <SectionHeadAttendance
            present={attendance.present}
            late={attendance.late}
            onLeave={attendance.onLeave}
            absent={attendance.absent}
            shortHours={work.shortHours}
          />
        </div>
      </div>

      <div className={`${styles.enter} ${styles.delayThree} min-w-0`}>
        <SectionHeadWorkPerformance data={performance} />
      </div>

      <div className={`${styles.enter} ${styles.delayFour} min-w-0`}>
        <SectionHeadRequisitionOverview requests={requests} />
      </div>

      <div className={`${styles.enter} ${styles.delayFive} min-w-0`}>
        <SectionHeadActivity
          pendingWork={pendingWork}
          requisitions={requests}
          leaveRequests={leaves}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3 text-[11px] text-muted-foreground">
        <span>DIEZ Outsource Management System</span>
        <span>Section Head Dashboard</span>
      </div>
    </main>
  );
}
