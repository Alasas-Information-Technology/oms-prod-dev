"use client";

import { useState } from "react";

import Link from "next/link";

import {
  ArrowRight,
  ChevronDown,
} from "lucide-react";

import {
  PageBarBreadcrumbs,
} from "@/components/ui/layouts/page-bar-context";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import {
  DepartmentHeadWelcomeBanner,
} from "./DepartmentHeadWelcomeBanner";

import {
  DepartmentHeadOverview,
} from "./DepartmentHeadOverview";

import {
  DepartmentHeadSections,
} from "./DepartmentHeadSections";

import {
  DepartmentHeadEmployeeContracts,
} from "./DepartmentHeadEmployeeContracts";

import {
  DepartmentHeadManagementAttention,
} from "./DepartmentHeadManagementAttention";

import {
  DepartmentHeadActivity,
} from "./DepartmentHeadActivity";

import {
  RequestorRequisitionFunnel,
} from "../requestor/RequestorRequisitionFunnel";

import {
  RequestorWorkforceDistribution,
} from "../requestor/RequestorWorkforceDistribution";

import {
  DEPARTMENT_HEAD_PROFILE,
  DEPARTMENT_HEAD_SECTIONS,
  DEPARTMENT_HEAD_REQUISITIONS,
  getDepartmentSummary,
} from "@/lib/fixtures/department-head-dashboard.fixtures";

import styles from "./DepartmentHeadDashboard.module.css";

const BREADCRUMBS = [
  {
    label: "Dashboard",
    isCurrent: true,
  },
];

const WORKFORCE_HREF = "/app/workforce";

export default function DepartmentHeadDashboard() {
  const [selectedSection, setSelectedSection] =
    useState("all");

  const profile = DEPARTMENT_HEAD_PROFILE;

  const sections = DEPARTMENT_HEAD_SECTIONS;

  const requests =
    DEPARTMENT_HEAD_REQUISITIONS;

  // Banner and top KPI cards always show
  // the entire department.

  const departmentSummary = getDepartmentSummary(
    sections,
    requests,
  );

  // The section filter only affects the
  // Department Activity area.

  const filteredSections =
    selectedSection === "all"
      ? sections
      : sections.filter(
          (section) =>
            section.id === selectedSection,
        );

  const filteredSectionIds = new Set(
    filteredSections.map(
      (section) => section.id,
    ),
  );

  const filteredRequests = requests.filter(
    (request) =>
      filteredSectionIds.has(
        request.sectionId,
      ),
  );

  const filteredSummary = getDepartmentSummary(
    filteredSections,
    filteredRequests,
  );

  const sectionLabel =
    selectedSection === "all"
      ? "Entire department"
      : filteredSections[0]?.name ??
        "Selected section";

  const statuses = [
    {
      label: "Approved",
      value: filteredSummary.approved,
      color: "#438b72",
    },
    {
      label: "My Approval",
      value: filteredSummary.pending,
      color: "#d6a34d",
    },
    {
      label: "In Progress",
      value: filteredSummary.inProgress,
      color: "#9ba9c1",
    },
    {
      label: "Rejected",
      value: filteredSummary.rejected,
      color: "#c66c6c",
    },
    {
      label: "Sent Back",
      value: filteredSummary.returned,
      color: "#7882a5",
    },
  ];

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
            Department Head workspace
          </p>

        </div>

        <span className="text-[11px] text-muted-foreground">
          Demo data
        </span>

      </div>

      {/* WELCOME BANNER */}

      <DepartmentHeadWelcomeBanner
        userName={profile.userName}
        departmentName={
          profile.departmentName
        }
        sectorName={profile.sectorName}
        summary={departmentSummary}
      />

      {/* MAIN DASHBOARD GRID — 80:40 */}

      <div className="grid min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-[2fr_1fr]">

        {/* LEFT COLUMN — KPI AND SECTION OVERVIEW */}

        <div className="flex min-w-0 flex-col gap-4">

          {/* DEPARTMENT KPI CARDS */}

          <DepartmentHeadOverview
            summary={departmentSummary}
          />

          {/* SECTION OVERVIEW CAROUSEL */}

          <div
            className={`${styles.enter} ${styles.delayOne} flex min-w-0 flex-1 flex-col [&>*]:flex-1`}
          >

            <DepartmentHeadSections
              sections={sections}
              requests={requests}
            />

          </div>

        </div>

        {/* RIGHT COLUMN — EMPLOYEE CONTRACTS */}

        <div
          className={`${styles.enter} ${styles.delayOne} flex min-w-0 flex-col`}
        >

          <DepartmentHeadEmployeeContracts
            workforceHref={WORKFORCE_HREF}
          />

        </div>

      </div>

      {/* DEPARTMENT ACTIVITY FILTER */}

      <div
        className={`${styles.enter} ${styles.delayTwo} flex flex-wrap items-center justify-between gap-3`}
      >

        <div>

          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            Department Activity
          </h2>

          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Monitor requisitions and workforce
            across your sections
          </p>

        </div>

        <div className="relative w-full sm:w-[235px]">

          <select
            aria-label="Filter department activity by section"
            value={selectedSection}
            onChange={(event) =>
              setSelectedSection(
                event.target.value,
              )
            }
            className="h-9 w-full appearance-none rounded-lg border border-border bg-card pl-3 pr-9 text-xs font-medium text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
          >

            <option value="all">
              All Sections
            </option>

            {sections.map((section) => (
              <option
                key={section.id}
                value={section.id}
              >
                {section.name}
              </option>
            ))}

          </select>

          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />

        </div>

      </div>

      {/* REQUISITION FUNNEL */}

      <div
        key={`funnel-${selectedSection}`}
        className={`${styles.enter} ${styles.delayThree} min-w-0`}
      >

        <Card
          surface="default"
          padding="sm"
          className="min-w-0 gap-3 rounded-xl border-border/70 bg-card shadow-none hover:shadow-none"
        >

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div>

              <h2 className="text-sm font-semibold tracking-tight text-foreground">
                Requisition Overview
              </h2>

              <p className="mt-1 text-xs text-muted-foreground">
                {sectionLabel}
              </p>

            </div>

            <Button
              asChild
              size="sm"
              variant="outline"
              className="gap-1.5"
            >

              <Link href="/app/requests">

                View Requisitions

                <ArrowRight className="size-3.5" />

              </Link>

            </Button>

          </div>

          <div className="min-w-0 border-t border-border/70 pt-2">

            {filteredSummary.totalRequisitions >
              0 ? (
              <RequestorRequisitionFunnel
                statuses={statuses}
              />
            ) : (
              <div className="flex min-h-[150px] items-center justify-center text-xs text-muted-foreground">
                No requisitions available for
                this section.
              </div>
            )}

          </div>

        </Card>

      </div>

      {/* WORKFORCE DISTRIBUTION AND MANAGEMENT ATTENTION */}

      <div
        key={`distribution-${selectedSection}`}
        className={`${styles.enter} ${styles.delayFour} grid min-w-0 grid-cols-1 items-stretch gap-4 lg:grid-cols-2`}
      >

        {/* LEFT: WORKFORCE DISTRIBUTION */}

        <div className="min-w-0">

          <RequestorWorkforceDistribution
            internalCount={
              filteredSummary.internalCount
            }
            outsourcedCount={
              filteredSummary.outsourcedCount
            }
          />

        </div>

        {/* RIGHT: MANAGEMENT ATTENTION */}

        <div className="min-w-0">

          <DepartmentHeadManagementAttention
            summary={filteredSummary}
          />

        </div>

      </div>

      {/* FULL-WIDTH ACTIVITY TABLE */}

      <div
        className={`${styles.enter} ${styles.delayFive} min-w-0`}
      >

        <DepartmentHeadActivity
          sections={filteredSections}
          requests={filteredRequests}
        />

      </div>

      {/* FOOTER */}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3 text-[11px] text-muted-foreground">

        <span>
          DIEZ Outsource Management System
        </span>

        <span>
          Department Head Dashboard
        </span>

      </div>

    </main>
  );
}