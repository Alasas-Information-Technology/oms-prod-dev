"use client";

import {
  PageBarBreadcrumbs,
} from "@/components/ui/layouts/page-bar-context";

import { YearReviewStrip } from "@/components/festival/YearReviewStrip";
import {
  SectionHeadWelcomeBanner,
} from "./SectionHeadWelcomeBanner";

import {
  SectionHeadOverview,
} from "./SectionHeadOverview";

import {
  SectionHeadApprovalCentre,
} from "./SectionHeadApprovalCentre";

import {
  SectionHeadAttendance,
} from "./SectionHeadAttendance";

import {
  SectionHeadWorkPerformance,
} from "./SectionHeadWorkPerformance";

import {
  SectionHeadRequisitionOverview,
} from "./SectionHeadRequisitionOverview";

import {
  SectionHeadActivity,
} from "./SectionHeadActivity";

import {
  SECTION_HEAD_PROFILE,
  SECTION_HEAD_WORK,
  SECTION_HEAD_ATTENDANCE,
  SECTION_HEAD_REQUISITIONS,
  SECTION_HEAD_PENDING_WORK,
  SECTION_HEAD_LEAVES,
  getSectionHeadSummary,
} from "@/lib/fixtures/section-head-dashboard.fixtures";

import styles from "./SectionHeadDashboard.module.css";

const BREADCRUMBS = [
  {
    label: "Dashboard",
    isCurrent: true,
  },
];

export default function SectionHeadDashboard() {
  const profile = SECTION_HEAD_PROFILE;

  const work = SECTION_HEAD_WORK;

  const attendance =
    SECTION_HEAD_ATTENDANCE;

  const requests =
    SECTION_HEAD_REQUISITIONS;

  const summary = getSectionHeadSummary(
    requests,
  );

  // More Inquiry is excluded because it is
  // awaiting the employee's response.

  const approvalCounts = [
    summary.myApproval,
    work.pending,
    work.attendanceCorrections,
  ];

  const pendingApprovals =
    approvalCounts.reduce(
      (total, count) => total + count,
      0,
    );

  const approvalCategories =
    approvalCounts.filter(
      (count) => count > 0,
    ).length;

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
            Section Head workspace
          </p>

        </div>

        <span className="text-[11px] text-muted-foreground">
          Demo data
        </span>

      </div>

      {/* ANIMATED WELCOME BANNER */}

      <SectionHeadWelcomeBanner
        userName={profile.userName}
        sectionName={profile.sectionName}
        departmentHead={profile.departmentHead}
        requestor={profile.requestor}
        pendingApprovals={pendingApprovals}
        approvalCategories={approvalCategories}
      />

      <YearReviewStrip />

      {/* KPI CARDS */}

      <SectionHeadOverview
        internalCount={profile.internalCount}
        outsourcedCount={profile.outsourcedCount}
        pendingRequisitions={summary.myApproval}
        pendingWorkApprovals={work.pending}
      />

      {/* APPROVAL CENTRE AND ATTENDANCE */}

      <div className="grid min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-5">

        <div
          className={`${styles.enter} ${styles.delayOne} min-w-0 lg:col-span-3`}
        >

          <SectionHeadApprovalCentre
            pendingRequisitions={
              summary.myApproval
            }
            pendingWork={work.pending}
            attendanceCorrections={
              work.attendanceCorrections
            }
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

      {/* WEEKLY WORK PERFORMANCE */}

      <div
        className={`${styles.enter} ${styles.delayThree} min-w-0`}
      >

        <SectionHeadWorkPerformance />

      </div>

      {/* SECTION REQUISITION FUNNEL */}

      <div
        className={`${styles.enter} ${styles.delayFour} min-w-0`}
      >

        <SectionHeadRequisitionOverview
          requests={requests}
        />

      </div>

      {/* SWITCHABLE ACTIVITY TABLE */}

      <div
        className={`${styles.enter} ${styles.delayFive} min-w-0`}
      >

        <SectionHeadActivity
          pendingWork={
            SECTION_HEAD_PENDING_WORK
          }
          requisitions={requests}
          leaveRequests={
            SECTION_HEAD_LEAVES
          }
        />

      </div>

      {/* FOOTER */}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3 text-[11px] text-muted-foreground">

        <span>
          DIEZ Outsource Management System
        </span>

        <span>
          Section Head Dashboard
        </span>

      </div>

    </main>
  );
}