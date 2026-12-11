"use client";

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
} from "./SectionHeadApprovalCentre";

import {
  SectionHeadAttendance,
} from "./SectionHeadAttendance";

import {
  SectionHeadRequisitionOverview,
} from "./SectionHeadRequisitionOverview";

import {
  SectionHeadRecentRequisitions,
} from "./SectionHeadRecentRequisitions";

import {
  RequestorLeave,
} from "../requestor/RequestorLeave";

import {
  SECTION_HEAD_PROFILE,
  SECTION_HEAD_WORK,
  SECTION_HEAD_ATTENDANCE,
  SECTION_HEAD_REQUISITIONS,
  SECTION_HEAD_LEAVES,
  getSectionHeadSummary,
} from "@/lib/fixtures/section-head-dashboard.fixtures";

const BREADCRUMBS = [
  {
    label: "User Dashboard",
    isCurrent: true,
  },
];

export default function SectionHeadDashboard() {
  const profile = SECTION_HEAD_PROFILE;

  const work = SECTION_HEAD_WORK;

  const attendance = SECTION_HEAD_ATTENDANCE;

  const requests = SECTION_HEAD_REQUISITIONS;

  const summary = getSectionHeadSummary(requests);

  return (
    <main className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 px-4 pb-5 sm:px-6">

      <PageBarBreadcrumbs
        crumbs={BREADCRUMBS}
      />

      {/* PAGE HEADING */}

      <div className="flex flex-wrap items-center justify-between gap-2">

        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            My Dashboard
          </h2>

          <p className="mt-0.5 text-xs text-muted-foreground">
            Section Head workspace
          </p>
        </div>

        <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700">
          Demo Data
        </span>

      </div>

      {/* WELCOME BANNER */}

      <SectionHeadWelcomeBanner
        userName={profile.userName}
        sectionName={profile.sectionName}
        departmentHead={profile.departmentHead}
      />

      {/* FOUR KPI CARDS */}

      <SectionHeadOverview
        internalCount={profile.internalCount}
        outsourcedCount={profile.outsourcedCount}
        pendingRequisitions={summary.myApproval}
        pendingWorkApprovals={work.pending}
      />

      {/* APPROVAL CENTRE AND ATTENDANCE */}

      <div className="grid min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-2">

        <div className="min-w-0">
          <SectionHeadApprovalCentre
            pendingRequisitions={summary.myApproval}
            pendingWork={work.pending}
            attendanceCorrections={
              work.attendanceCorrections
            }
            moreInquiry={work.moreInquiry}
          />
        </div>

        <div className="min-w-0">
          <SectionHeadAttendance
            present={attendance.present}
            late={attendance.late}
            onLeave={attendance.onLeave}
            absent={attendance.absent}
            approvedWork={work.approved}
            totalEmployees={profile.outsourcedCount}
            shortHours={work.shortHours}
          />
        </div>

      </div>

      {/* REQUISITION OVERVIEW */}

      <SectionHeadRequisitionOverview
        requests={requests}
      />

      {/* RECENT REQUISITIONS AND PERSONAL LEAVE */}

      <div className="grid min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-2">

        <div className="min-w-0">
          <SectionHeadRecentRequisitions
            requests={requests}
          />
        </div>

        <div className="min-w-0">
          <RequestorLeave
            requests={SECTION_HEAD_LEAVES}
          />
        </div>

      </div>

      {/* FOOTER */}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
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