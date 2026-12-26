"use client";

import {
  PageBarBreadcrumbs,
} from "@/components/ui/layouts/page-bar-context";

import { YearReviewStrip } from "@/components/festival/YearReviewStrip";
import {
  RequestorWelcomeBanner,
} from "./RequestorWelcomeBanner";

import {
  RequestorOverview,
} from "./RequestorOverview";

import {
  RequestorRequisitionOverview,
} from "./RequestorRequisitionOverview";

import {
  RequestorRecentRequisitions,
} from "./RequestorRecentRequisitions";

import {
  RequestorWorkforceDistribution,
} from "./RequestorWorkforceDistribution";

import {
  RequestorActivity,
} from "./RequestorActivity";

import {
  REQUESTOR_SECTION,
  REQUESTOR_REQUISITIONS,
  REQUESTOR_LEAVES,
  getRequestorSummary,
} from "@/lib/fixtures/requestor-dashboard.fixtures";

import styles from "./RequestorDashboard.module.css";

const BREADCRUMBS = [
  {
    label: "Dashboard",
    isCurrent: true,
  },
];

export default function RequestorDashboard() {
  const section = REQUESTOR_SECTION;

  const requests = REQUESTOR_REQUISITIONS.filter(
    (request) => request.sectionId === section.id,
  );

  const summary = getRequestorSummary(requests);

  return (
    <main className="mx-auto flex w-full  flex-col gap-4 px-4 pb-5 sm:px-6">

      <PageBarBreadcrumbs
        crumbs={BREADCRUMBS}
      />

      {/* PAGE HEADER */}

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

        <span className="text-[11px] text-muted-foreground">
          Demo data
        </span>

      </div>

      {/* ANIMATED WELCOME BANNER */}

      <RequestorWelcomeBanner
        userName="Atul"
        sectionName={section.name}
        sectionHeadName={section.headName}
        summary={summary}
      />

      <YearReviewStrip />

      {/* KPI CARDS */}

      <RequestorOverview
        internalCount={section.internalCount}
        outsourcedCount={section.outsourcedCount}
        pendingCount={summary.pending}
        returnedCount={summary.returned}
      />

      {/* REQUISITION OVERVIEW AND FUNNEL */}

      <div
        className={`${styles.enter} ${styles.delayTwo}`}
      >

        <RequestorRequisitionOverview
          sectionName={section.name}
          requests={requests}
        />

      </div>

      {/* COMPACT ACTIVITY AND WORKFORCE CARDS */}

      <div className="grid min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-2">

        {/* LEFT: ACTION REQUIRED / MY LEAVE */}

        <div
          className={`${styles.enter} ${styles.delayThree} min-w-0`}
        >

          <RequestorActivity
            returnedCount={summary.returned}
            draftCount={summary.draft}
            leaveRequests={REQUESTOR_LEAVES}
          />

        </div>

        {/* RIGHT: WORKFORCE DISTRIBUTION */}

        <div
          className={`${styles.enter} ${styles.delayFour} min-w-0`}
        >

          <RequestorWorkforceDistribution
            internalCount={section.internalCount}
            outsourcedCount={section.outsourcedCount}
          />

        </div>

      </div>

      {/* FULL-WIDTH RECENT REQUISITIONS */}

      <div
        className={`${styles.enter} ${styles.delayFive} min-w-0 w-full`}
      >

        <RequestorRecentRequisitions
          requests={requests}
        />

      </div>

      {/* FOOTER */}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3 text-[11px] text-muted-foreground">

        <span>
          DIEZ Outsource Management System
        </span>

        <span>
          Requestor Dashboard
        </span>

      </div>

    </main>
  );
}