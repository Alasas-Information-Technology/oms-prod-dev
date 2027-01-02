"use client";

import { useQuery } from "@tanstack/react-query";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import { YearReviewStrip } from "@/components/festival/YearReviewStrip";
import {
  fetchDashboard,
  type RequestorDashboardData,
} from "@/lib/api/dashboards";
import { getRequestorSummary } from "@/lib/fixtures/requestor-dashboard.fixtures";
import {
  DashboardErrorState,
  DashboardFreshness,
  DashboardLoadingSkeleton,
} from "../DashboardDataBanner";
import { RequestorWelcomeBanner } from "./RequestorWelcomeBanner";
import { RequestorOverview } from "./RequestorOverview";
import { RequestorRequisitionOverview } from "./RequestorRequisitionOverview";
import { RequestorRecentRequisitions } from "./RequestorRecentRequisitions";
import { RequestorWorkforceDistribution } from "./RequestorWorkforceDistribution";
import { RequestorActivity } from "./RequestorActivity";
import styles from "./RequestorDashboard.module.css";

const BREADCRUMBS = [
  {
    label: "Dashboard",
    isCurrent: true,
  },
];

export default function RequestorDashboard({ hideBanner = false }: { hideBanner?: boolean } = {}) {
  const query = useQuery({
    queryKey: ["dashboard", "requestor"],
    queryFn: ({ signal }) =>
      fetchDashboard<RequestorDashboardData>("requestor", signal),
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

  const { userName, section, requisitions: requests, leaves, updatedAt } =
    query.data;
  const summary = getRequestorSummary(requests);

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
              Requestor workspace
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
        <RequestorWelcomeBanner
          userName={userName}
          sectionName={section.name}
          sectionHeadName={section.headName}
          summary={summary}
        />
      )}

      {!hideBanner && <YearReviewStrip />}

      <RequestorOverview
        internalCount={section.internalCount}
        outsourcedCount={section.outsourcedCount}
        pendingCount={summary.pending}
        returnedCount={summary.returned}
      />

      <div className={`${styles.enter} ${styles.delayTwo}`}>
        <RequestorRequisitionOverview
          sectionName={section.name}
          requests={requests}
        />
      </div>

      <div className="grid min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
        <div className={`${styles.enter} ${styles.delayThree} min-w-0`}>
          <RequestorActivity
            returnedCount={summary.returned}
            draftCount={summary.draft}
            leaveRequests={leaves}
          />
        </div>

        <div className={`${styles.enter} ${styles.delayFour} min-w-0`}>
          <RequestorWorkforceDistribution
            internalCount={section.internalCount}
            outsourcedCount={section.outsourcedCount}
          />
        </div>
      </div>

      <div className={`${styles.enter} ${styles.delayFive} min-w-0 w-full`}>
        <RequestorRecentRequisitions requests={requests} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3 text-[11px] text-muted-foreground">
        <span>DIEZ Outsource Management System</span>
        <span>Requestor Dashboard</span>
      </div>
    </main>
  );
}
