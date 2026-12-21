"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  Building2,
  ShieldCheck,
  Wrench,
  Settings,
  Cpu,
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import type {
  DepartmentSection,
  DepartmentRequisition,
} from "@/lib/fixtures/department-head-dashboard.fixtures";

import styles from "./DepartmentHeadDashboard.module.css";

interface DepartmentHeadSectionsProps {
  sections: DepartmentSection[];
  requests: DepartmentRequisition[];
}

const SECTION_ICONS = {
  building: Building2,
  shield: ShieldCheck,
  wrench: Wrench,
  settings: Settings,
  cpu: Cpu,
  briefcase: BriefcaseBusiness,
};

function SectionCard({
  section,
  pendingCount,
  index,
}: {
  section: DepartmentSection;
  pendingCount: number;
  index: number;
}) {
  const Icon = SECTION_ICONS[section.icon];

  const totalWorkforce =
    section.internalCount +
    section.outsourcedCount;

  const internalPercentage =
    totalWorkforce > 0
      ? (
          section.internalCount /
          totalWorkforce
        ) * 100
      : 0;

  const outsourcedPercentage =
    totalWorkforce > 0
      ? (
          section.outsourcedCount /
          totalWorkforce
        ) * 100
      : 0;

  const reviewPercentage = Math.min(
    100,
    Math.max(0, section.reviewCompletion),
  );

  const reviewColor =
    reviewPercentage >= 90
      ? "#438b72"
      : "#7882a5";

  return (
    <div className="flex h-full min-w-0 flex-col gap-3 rounded-xl border border-border/70 bg-card p-4">

      {/* SECTION HEADER */}

      <div className="flex min-w-0 items-center gap-3">

        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary dark:text-secondary-light">

          <Icon
            className="size-5"
            strokeWidth={1.8}
            aria-hidden="true"
          />

        </div>

        <div className="min-w-0 flex-1">

          <p className="text-sm font-semibold leading-5 text-foreground">
            {section.name}
          </p>

          <p className="mt-0.5 text-xs text-muted-foreground">
            {section.headName}
          </p>

        </div>

      </div>

      {/* WORKFORCE AND PENDING REQUISITIONS */}

      <div className="grid grid-cols-2 gap-4 border-t border-border/70 pt-3">

        <div className="flex min-w-0 flex-col justify-between gap-2">

          <p className="text-xs font-medium text-muted-foreground">
            Total Workforce
          </p>

          <p className="text-2xl font-semibold leading-none tracking-tight text-foreground tabular-nums">
            {totalWorkforce}
          </p>

        </div>

        <div className="flex min-w-0 flex-col justify-between gap-2 border-l border-border/70 pl-4">

          <p className="text-xs font-medium text-muted-foreground">
            Pending Req My-Approval
          </p>

          <p
            className={`text-2xl font-semibold leading-none tracking-tight tabular-nums ${
              pendingCount > 0
                ? "text-amber-700 dark:text-amber-400"
                : "text-success"
            }`}
          >
            {pendingCount}
          </p>

        </div>

      </div>

      {/* WORKFORCE DISTRIBUTION BAR */}

      <div className="flex h-[7px] w-full overflow-hidden rounded-full bg-muted">

        {section.internalCount > 0 && (
          <div
            className={`${styles.trackFill} h-full`}
            title={`${section.internalCount} internal employees`}
            style={{
              width: `${internalPercentage}%`,
              backgroundColor: "#282c52",
              animationDelay: `${
                180 + index * 60
              }ms`,
            }}
          />
        )}

        {section.outsourcedCount > 0 && (
          <div
            className={`${styles.trackFill} h-full`}
            title={`${section.outsourcedCount} outsourced employees`}
            style={{
              width: `${outsourcedPercentage}%`,
              backgroundColor: "#9ba9c1",
              animationDelay: `${
                220 + index * 60
              }ms`,
            }}
          />
        )}

      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">

        <div className="flex items-center gap-1.5">

          <span className="size-2 rounded-sm bg-[#282c52]" />

          <p className="text-[11px] text-muted-foreground">
            <span className="font-semibold text-foreground tabular-nums">
              {section.internalCount}
            </span>{" "}
            Internal
          </p>

        </div>

        <div className="flex items-center gap-1.5">

          <span className="size-2 rounded-sm bg-[#9ba9c1]" />

          <p className="text-[11px] text-muted-foreground">
            <span className="font-semibold text-foreground tabular-nums">
              {section.outsourcedCount}
            </span>{" "}
            Outsourced
          </p>

        </div>

      </div>

      {/* WORK REVIEW COMPLETION */}

      <div className="mt-auto border-t border-border/70 pt-3">

        <div className="flex items-center justify-between gap-3">

          <p className="text-xs font-medium text-muted-foreground">
            Work review completion
          </p>

          <p className="text-xs font-semibold text-foreground tabular-nums">
            {reviewPercentage}%
          </p>

        </div>

        <div
          role="progressbar"
          aria-label={`${section.name} work review completion`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={reviewPercentage}
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
        >

          <div
            className={`${styles.trackFill} h-full rounded-full`}
            style={{
              width: `${reviewPercentage}%`,
              backgroundColor: reviewColor,
              animationDelay: `${
                260 + index * 60
              }ms`,
            }}
          />

        </div>

      </div>

    </div>
  );
}

export function DepartmentHeadSections({
  sections,
  requests,
}: DepartmentHeadSectionsProps) {
  const [page, setPage] = useState(0);

  const [pageSize, setPageSize] = useState(2);

  const [direction, setDirection] = useState<
    "next" | "previous"
  >("next");

  useEffect(() => {
    const media = window.matchMedia(
      "(min-width: 768px)",
    );

    const updatePageSize = () => {
      setPageSize(media.matches ? 2 : 1);
      setPage(0);
    };

    updatePageSize();

    media.addEventListener(
      "change",
      updatePageSize,
    );

    return () => {
      media.removeEventListener(
        "change",
        updatePageSize,
      );
    };
  }, []);

  const pageCount = Math.max(
    1,
    Math.ceil(sections.length / pageSize),
  );

  const currentPage = Math.min(
    page,
    pageCount - 1,
  );

  const startIndex = currentPage * pageSize;

  const visibleSections = sections.slice(
    startIndex,
    startIndex + pageSize,
  );

  const hasMultiplePages = pageCount > 1;

  const pendingBySection = new Map<
    string,
    number
  >();

  for (const request of requests) {
    if (request.status !== "My Approval") {
      continue;
    }

    pendingBySection.set(
      request.sectionId,
      (pendingBySection.get(
        request.sectionId,
      ) ?? 0) + 1,
    );
  }

  function changePage(nextPage: number) {
    const target = Math.max(
      0,
      Math.min(pageCount - 1, nextPage),
    );

    if (target === currentPage) {
      return;
    }

    setDirection(
      target > currentPage
        ? "next"
        : "previous",
    );

    setPage(target);
  }

  return (
    <Card
      surface="default"
      padding="sm"
      className="min-w-0 gap-4 rounded-xl border-border/70 bg-card shadow-none hover:shadow-none"
    >

      {/* CAROUSEL HEADER */}

      <div className="flex items-start justify-between gap-3">

        <div>

          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            Section Overview
          </h2>

          <p className="mt-1 text-xs text-muted-foreground">
            Manage and compare your department&apos;s
            sections
          </p>

        </div>

        {hasMultiplePages && (
          <div className="flex shrink-0 items-center gap-2">

            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Previous sections"
              title="Previous sections"
              disabled={currentPage === 0}
              onClick={() =>
                changePage(currentPage - 1)
              }
              className="size-8 rounded-lg bg-card p-0 shadow-none"
            >
              <ChevronLeft className="size-4" />
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Next sections"
              title="Next sections"
              disabled={
                currentPage === pageCount - 1
              }
              onClick={() =>
                changePage(currentPage + 1)
              }
              className="size-8 rounded-lg bg-card p-0 shadow-none"
            >
              <ChevronRight className="size-4" />
            </Button>

          </div>
        )}

      </div>

      {/* SECTION COUNT AND LEGEND */}

      <div className="flex flex-wrap items-center justify-between gap-2">

        <p
          aria-live="polite"
          className="text-xs text-muted-foreground tabular-nums"
        >
          {sections.length > 0
            ? `${startIndex + 1}–${Math.min(
                startIndex + pageSize,
                sections.length,
              )} of ${sections.length} sections`
            : "No sections available"}
        </p>

        <div className="flex items-center gap-3">

          <div className="flex items-center gap-1.5">

            <span className="size-2 rounded-sm bg-[#282c52]" />

            <span className="text-[11px] text-muted-foreground">
              Internal
            </span>

          </div>

          <div className="flex items-center gap-1.5">

            <span className="size-2 rounded-sm bg-[#9ba9c1]" />

            <span className="text-[11px] text-muted-foreground">
              Outsourced
            </span>

          </div>

        </div>

      </div>

      {/* SECTION CARDS */}

      {sections.length > 0 ? (
        <div className="min-w-0 overflow-hidden">

          <div
            key={`${currentPage}-${pageSize}`}
            className={`grid min-w-0 grid-cols-1 items-stretch gap-3 ${
              visibleSections.length > 1
                ? "md:grid-cols-2"
                : ""
            } ${
              direction === "next"
                ? styles.slideNext
                : styles.slidePrevious
            }`}
          >

            {visibleSections.map(
              (section, index) => (
                <SectionCard
                  key={section.id}
                  section={section}
                  pendingCount={
                    pendingBySection.get(
                      section.id,
                    ) ?? 0
                  }
                  index={index}
                />
              ),
            )}

          </div>

        </div>
      ) : (
        <div className="flex min-h-[120px] items-center justify-center rounded-xl border border-dashed border-border text-xs text-muted-foreground">
          No sections assigned to this department.
        </div>
      )}

      {/* PAGINATION INDICATORS */}

      {hasMultiplePages && (
        <div className="flex flex-wrap items-center justify-center gap-1">

          {Array.from(
            { length: pageCount },
            (_, index) => (
              <button
                key={index}
                type="button"
                aria-label={`Go to section page ${
                  index + 1
                }`}
                aria-current={
                  currentPage === index
                    ? "page"
                    : undefined
                }
                onClick={() => changePage(index)}
                className="group flex h-5 min-w-4 items-center justify-center rounded-full px-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >

                <span
                  className={`h-1.5 rounded-full transition-all duration-200 ${
                    currentPage === index
                      ? "w-5 bg-secondary dark:bg-secondary-light"
                      : "w-1.5 bg-muted-foreground/30 group-hover:bg-muted-foreground/60"
                  }`}
                />

              </button>
            ),
          )}

        </div>
      )}

    </Card>
  );
}