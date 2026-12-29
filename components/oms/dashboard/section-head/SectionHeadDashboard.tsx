"use client";

import { useState } from "react";

import {
  PageBarBreadcrumbs,
} from "@/components/ui/layouts/page-bar-context";

import {
  SectionHeadWelcomeBanner,
} from "./SectionHeadWelcomeBanner";

import {
  SectionHeadOverview,
} from "./SectionHeadOverview";

import {
  SectionHeadApprovalCentre,
  type SectionHeadApprovalCategory,
} from "./SectionHeadApprovalCentre";

import {
  SectionHeadApprovalDetails,
} from "./SectionHeadApprovalDetails";

import {
  SectionHeadAttendance,
} from "./SectionHeadAttendance";

import {
  SectionHeadEmployeeContracts,
} from "./SectionHeadEmployeeContracts";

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
  SECTION_HEAD_ATTENDANCE_CORRECTIONS,
  SECTION_HEAD_MORE_INQUIRY,
  getSectionHeadSummary,
} from "@/lib/fixtures/section-head-dashboard.fixtures";

import styles from "./SectionHeadDashboard.module.css";

const BREADCRUMBS = [
  {
    label: "Dashboard",
    isCurrent: true,
  },
];

const WORKFORCE_HREF = "/app/workforce";

export default function SectionHeadDashboard() {
  const [
    selectedApproval,
    setSelectedApproval,
  ] = useState<SectionHeadApprovalCategory | null>(
    null,
  );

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

  function handleApprovalSelect(
    category: SectionHeadApprovalCategory,
  ) {
    setSelectedApproval((current) =>
      current === category
        ? null
        : category,
    );
  }

  return (
    <main className="mx-auto flex w-full min-w-0 flex-col gap-4 px-4 pb-5 sm:px-6">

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

      {/* ANIMATED WELCOME BANNER — UNCHANGED */}

      <SectionHeadWelcomeBanner
        userName={profile.userName}
        sectionName={profile.sectionName}
        departmentHead={profile.departmentHead}
        requestor={profile.requestor}
        pendingApprovals={pendingApprovals}
        approvalCategories={approvalCategories}
      />

      {/* MAIN DASHBOARD GRID — 80:40 */}

      <div className="grid min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-[2fr_1fr]">

        {/* LEFT COLUMN — 80 */}

        <div className="flex min-w-0 flex-col gap-4">

          {/* KPI CARDS — UNCHANGED */}

          <SectionHeadOverview
            internalCount={profile.internalCount}
            outsourcedCount={profile.outsourcedCount}
            pendingRequisitions={summary.myApproval}
            pendingWorkApprovals={work.pending}
          />

          {/* ATTENDANCE TODAY */}

          <div
            className={`${styles.enter} ${styles.delayOne} min-w-0`}
          >

            <SectionHeadAttendance
              present={
                attendance.present
              }
              late={
                attendance.late
              }
              onLeave={
                attendance.onLeave
              }
              absent={
                attendance.absent
              }
              shortHours={
                work.shortHours
              }
            />

          </div>

          {/* APPROVAL CENTRE */}

          <div
            className={`${styles.enter} ${styles.delayTwo} min-w-0 flex-1`}
          >

            <SectionHeadApprovalCentre
              pendingRequisitions={
                summary.myApproval
              }
              pendingWork={
                work.pending
              }
              attendanceCorrections={
                work.attendanceCorrections
              }
              moreInquiry={
                work.moreInquiry
              }
              selectedCategory={
                selectedApproval
              }
              onCategorySelect={
                handleApprovalSelect
              }
            />

          </div>

        </div>

        {/* RIGHT COLUMN — 40 */}

        <div
          className={`${styles.enter} ${styles.delayOne} flex min-w-0 flex-col`}
        >

          {/* EMPLOYEE CONTRACTS */}

          <SectionHeadEmployeeContracts
            workforceHref={WORKFORCE_HREF}
          />

        </div>

      </div>

      {/* EXPANDABLE APPROVAL DETAILS — UNCHANGED */}

      {selectedApproval !== null && (
        <SectionHeadApprovalDetails
          category={selectedApproval}
          requisitions={requests}
          pendingWork={
            SECTION_HEAD_PENDING_WORK
          }
          attendanceCorrections={
            SECTION_HEAD_ATTENDANCE_CORRECTIONS
          }
          moreInquiry={
            SECTION_HEAD_MORE_INQUIRY
          }
          onClose={() =>
            setSelectedApproval(null)
          }
        />
      )}

      {/* SECTION REQUISITION FUNNEL — UNCHANGED */}

      <div
        className={`${styles.enter} ${styles.delayThree} min-w-0`}
      >

        <SectionHeadRequisitionOverview
          requests={requests}
        />

      </div>

      {/* SWITCHABLE ACTIVITY TABLE — UNCHANGED */}

      <div
        className={`${styles.enter} ${styles.delayFour} min-w-0`}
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