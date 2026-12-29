"use client";

import { useEffect, useState } from "react";

import Link from "next/link";

import {
  ClipboardList,
  ClipboardCheck,
  Clock,
  MessageSquare,
  ArrowUpRight,
  ArrowRight,
  X,
  Inbox,
  CalendarDays,
  AlertCircle,
} from "lucide-react";

import { Card } from "@/components/ui/card";

import type {
  SectionHeadApprovalCategory,
} from "./SectionHeadApprovalCentre";

import type {
  SectionHeadRequisition,
  SectionHeadPendingWork,
  SectionHeadAttendanceCorrection,
  SectionHeadMoreInquiry,
} from "@/lib/fixtures/section-head-dashboard.fixtures";

interface SectionHeadApprovalDetailsProps {
  category: SectionHeadApprovalCategory | null;
  requisitions: SectionHeadRequisition[];
  pendingWork: SectionHeadPendingWork[];
  attendanceCorrections: SectionHeadAttendanceCorrection[];
  moreInquiry: SectionHeadMoreInquiry[];
  onClose: () => void;
}

const CATEGORY_CONFIG = {
  requisitions: {
    title: "Pending Requisitions",
    description: "Manpower requests awaiting your approval",
    icon: ClipboardList,
    href: "/app/requests",
    linkLabel: "View Requisitions",
  },

  "daily-work": {
    title: "Daily Work Approvals",
    description: "Employee work submissions awaiting review",
    icon: ClipboardCheck,
    href: "/app/work-reports",
    linkLabel: "View Work Reports",
  },

  "attendance-corrections": {
    title: "Attendance Corrections",
    description: "Employee attendance timing correction requests",
    icon: Clock,
    href: null,
    linkLabel: null,
  },

  "more-inquiry": {
    title: "More Inquiry",
    description: "Work submissions awaiting employee clarification",
    icon: MessageSquare,
    href: "/app/work-reports",
    linkLabel: "View Work Reports",
  },
};

function formatMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${hours}h ${String(remainingMinutes).padStart(2, "0")}m`;
}

function EmployeeAvatar({
  initials,
}: {
  initials: string;
}) {
  return (
    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-[#252d55] dark:bg-slate-800 dark:text-slate-200">
      {initials}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border py-8 text-center">

      <div className="flex size-10 items-center justify-center rounded-full bg-muted">
        <Inbox className="size-5 text-muted-foreground" />
      </div>

      <p className="text-sm font-medium text-foreground">
        No outstanding items
      </p>

      <p className="text-xs text-muted-foreground">
        You are all caught up in this category.
      </p>

    </div>
  );
}

const ITEM_CLASS =
  "flex min-w-0 flex-col gap-3 rounded-lg border border-border/70 bg-card p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm motion-reduce:transform-none";

export function SectionHeadApprovalDetails({
  category,
  requisitions,
  pendingWork,
  attendanceCorrections,
  moreInquiry,
  onClose,
}: SectionHeadApprovalDetailsProps) {
  const [previousCategory, setPreviousCategory] =
    useState<SectionHeadApprovalCategory | null>(category);

  useEffect(() => {
    if (category) {
      setPreviousCategory(category);
    }
  }, [category]);

  const displayedCategory =
    category ?? previousCategory;

  const isOpen = category !== null;

  const pendingRequisitions = requisitions.filter(
    (request) => request.status === "My Approval",
  );

  const counts = {
    requisitions: pendingRequisitions.length,
    "daily-work": pendingWork.length,
    "attendance-corrections": attendanceCorrections.length,
    "more-inquiry": moreInquiry.length,
  };

  const config = displayedCategory
    ? CATEGORY_CONFIG[displayedCategory]
    : null;

  const count = displayedCategory
    ? counts[displayedCategory]
    : 0;

  const HeaderIcon = config?.icon;

  return (
    <div
      id="section-head-approval-details"
      aria-hidden={!isOpen}
      className={`
        -mt-4 grid min-w-0
        transition-[grid-template-rows,opacity]
        duration-300 ease-in-out
        motion-reduce:transition-none
        ${
          isOpen
            ? "grid-rows-[1fr] opacity-100"
            : "pointer-events-none grid-rows-[0fr] opacity-0"
        }
      `}
    >
      <div className="min-h-0 min-w-0 overflow-hidden">

        {displayedCategory && config && HeaderIcon && (
          <div
            className="pt-4"
            inert={!isOpen}
          >

            <Card
              surface="default"
              padding="sm"
              className="min-w-0 gap-4 rounded-xl border-border/70 bg-card shadow-none hover:shadow-none"
            >

              {/* SECTION HEADER */}

              <div className="flex flex-wrap items-center justify-between gap-3">

                <div className="flex min-w-0 items-center gap-3">

                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#252d55] text-white">
                    <HeaderIcon
                      className="size-5"
                      strokeWidth={1.8}
                    />
                  </div>

                  <div className="min-w-0">

                    <div className="flex flex-wrap items-center gap-2">

                      <h2 className="text-sm font-semibold tracking-tight text-foreground">
                        {config.title}
                      </h2>

                      <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold tabular-nums text-foreground">
                        {count}
                      </span>

                    </div>

                    <p className="mt-1 text-xs text-muted-foreground">
                      {config.description}
                    </p>

                  </div>

                </div>

                <div className="flex items-center gap-2">

                  {config.href && config.linkLabel && (
                    <Link
                      href={config.href}
                      tabIndex={isOpen ? 0 : -1}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      {config.linkLabel}
                      <ArrowRight className="size-3.5" />
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={onClose}
                    tabIndex={isOpen ? 0 : -1}
                    aria-label="Close approval details"
                    className="inline-flex size-8 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-4" />
                  </button>

                </div>

              </div>

              {/* CONTENT */}

              {count === 0 ? (
                <EmptyState />
              ) : (
                <div
                  key={displayedCategory}
                  className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
                >

                  {/* REQUISITION CARDS */}

                  {displayedCategory === "requisitions" &&
                    pendingRequisitions.map((request) => (
                      <article
                        key={request.id}
                        className={ITEM_CLASS}
                      >

                        <div className="flex items-start justify-between gap-2">

                          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#252d55] dark:bg-slate-800 dark:text-slate-200">
                            <ClipboardList className="size-4" />
                          </div>

                          <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-medium text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-400">
                            My Approval
                          </span>

                        </div>

                        <div className="min-w-0">

                          <p className="text-sm font-semibold text-foreground">
                            {request.position}
                          </p>

                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {request.id}
                          </p>

                        </div>

                        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">

                          <span className="text-[11px] text-muted-foreground">
                            Manpower Request
                          </span>

                          <Link
                            href="/app/requests"
                            tabIndex={isOpen ? 0 : -1}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#252d55] hover:underline dark:text-slate-200"
                          >
                            View Requests
                            <ArrowUpRight className="size-3.5" />
                          </Link>

                        </div>

                      </article>
                    ))}

                  {/* DAILY WORK CARDS */}

                  {displayedCategory === "daily-work" &&
                    pendingWork.map((item) => {
                      const shortHours =
                        item.workedMinutes <
                        item.requiredMinutes;

                      const percentage =
                        item.requiredMinutes > 0
                          ? Math.min(
                              100,
                              Math.max(
                                0,
                                (item.workedMinutes /
                                  item.requiredMinutes) *
                                  100,
                              ),
                            )
                          : 100;

                      const shortage = Math.max(
                        0,
                        item.requiredMinutes -
                          item.workedMinutes,
                      );

                      return (
                        <article
                          key={item.id}
                          className={`
                            ${ITEM_CLASS}
                            ${
                              shortHours
                                ? "border-amber-200 bg-amber-50/40 dark:border-amber-900/70 dark:bg-amber-950/10"
                                : ""
                            }
                          `}
                        >

                          <div className="flex items-start gap-2.5">

                            <EmployeeAvatar
                              initials={item.initials}
                            />

                            <div className="min-w-0 flex-1">

                              <p className="truncate text-sm font-semibold text-foreground">
                                {item.employeeName}
                              </p>

                              <p className="mt-1 text-[11px] text-muted-foreground">
                                {item.workDate}
                              </p>

                            </div>

                            {shortHours && (
                              <AlertCircle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                            )}

                          </div>

                          {/* HOURS */}

                          <div className="grid grid-cols-2 gap-3">

                            <div>
                              <p className="text-[10px] text-muted-foreground">
                                Worked Hours
                              </p>

                              <p
                                className={`
                                  mt-1 text-base font-semibold tabular-nums
                                  ${
                                    shortHours
                                      ? "text-amber-700 dark:text-amber-400"
                                      : "text-emerald-700 dark:text-emerald-400"
                                  }
                                `}
                              >
                                {formatMinutes(
                                  item.workedMinutes,
                                )}
                              </p>
                            </div>

                            <div className="text-right">

                              <p className="text-[10px] text-muted-foreground">
                                Required Hours
                              </p>

                              <p className="mt-1 text-base font-semibold tabular-nums text-foreground">
                                {formatMinutes(
                                  item.requiredMinutes,
                                )}
                              </p>

                            </div>

                          </div>

                          {/* PROGRESS BAR */}

                          <div
                            role="progressbar"
                            aria-label="Required work hours completed"
                            aria-valuenow={Math.round(percentage)}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            className="h-1.5 overflow-hidden rounded-full bg-muted"
                          >
                            <div
                              className={`
                                h-full rounded-full
                                transition-all duration-500
                                ${
                                  shortHours
                                    ? "bg-amber-400"
                                    : "bg-emerald-500"
                                }
                              `}
                              style={{
                                width: `${percentage}%`,
                              }}
                            />
                          </div>

                          <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">

                            <span
                              className={`
                                text-[11px] font-medium
                                ${
                                  shortHours
                                    ? "text-amber-700 dark:text-amber-400"
                                    : "text-emerald-700 dark:text-emerald-400"
                                }
                              `}
                            >
                              {shortHours
                                ? `${formatMinutes(shortage)} short`
                                : "Hours completed"}
                            </span>

                            <Link
                              href="/app/work-reports"
                              tabIndex={isOpen ? 0 : -1}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#252d55] hover:underline dark:text-slate-200"
                            >
                              Work Reports
                              <ArrowUpRight className="size-3.5" />
                            </Link>

                          </div>

                        </article>
                      );
                    })}

                  {/* ATTENDANCE CORRECTION CARDS */}

                  {displayedCategory ===
                    "attendance-corrections" &&
                    attendanceCorrections.map((item) => (
                      <article
                        key={item.id}
                        className={ITEM_CLASS}
                      >

                        <div className="flex items-start gap-2.5">

                          <EmployeeAvatar
                            initials={item.initials}
                          />

                          <div className="min-w-0 flex-1">

                            <p className="truncate text-sm font-semibold text-foreground">
                              {item.employeeName}
                            </p>

                            <p className="mt-1 text-[11px] text-muted-foreground">
                              {item.workDate}
                            </p>

                          </div>

                          <Clock className="size-4 shrink-0 text-muted-foreground" />

                        </div>

                        <div className="flex items-center justify-between gap-2">

                          <span className="text-xs font-medium text-foreground">
                            {item.correctionType}
                          </span>

                          <span className="rounded-md bg-amber-50 px-2 py-1 text-[10px] font-medium text-amber-700 dark:bg-amber-950/30 dark:text-amber-400">
                            Pending
                          </span>

                        </div>

                        {/* CORRECTION COMPARISON */}

                        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-md bg-muted/40 p-2.5">

                          <div>

                            <p className="text-[10px] text-muted-foreground">
                              Recorded
                            </p>

                            <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                              {item.recordedTime}
                            </p>

                          </div>

                          <ArrowRight className="size-3.5 text-muted-foreground" />

                          <div className="text-right">

                            <p className="text-[10px] text-muted-foreground">
                              Requested
                            </p>

                            <p className="mt-1 text-sm font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                              {item.requestedTime}
                            </p>

                          </div>

                        </div>

                        <div className="mt-auto border-t border-border/60 pt-2.5">

                          <p className="text-[10px] font-medium text-muted-foreground">
                            Reason
                          </p>

                          <p className="mt-1 text-xs leading-relaxed text-foreground">
                            {item.reason}
                          </p>

                        </div>

                      </article>
                    ))}

                  {/* MORE INQUIRY CARDS */}

                  {displayedCategory === "more-inquiry" &&
                    moreInquiry.map((item) => (
                      <article
                        key={item.id}
                        className={ITEM_CLASS}
                      >

                        <div className="flex items-start gap-2.5">

                          <EmployeeAvatar
                            initials={item.initials}
                          />

                          <div className="min-w-0 flex-1">

                            <p className="truncate text-sm font-semibold text-foreground">
                              {item.employeeName}
                            </p>

                            <p className="mt-1 text-[11px] text-muted-foreground">
                              {item.workDate}
                            </p>

                          </div>

                          <MessageSquare className="size-4 shrink-0 text-blue-600 dark:text-blue-400" />

                        </div>

                        <div className="rounded-md border border-blue-100 bg-blue-50/60 p-2.5 dark:border-blue-900/50 dark:bg-blue-950/20">

                          <p className="text-[10px] font-semibold text-blue-700 dark:text-blue-400">
                            Clarification Requested
                          </p>

                          <p className="mt-1 text-xs leading-relaxed text-foreground">
                            {item.reason}
                          </p>

                        </div>

                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">

                          <CalendarDays className="size-3.5" />

                          Requested: {item.requestedDate}

                        </div>

                        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">

                          <span className="flex items-center gap-1.5 text-[11px] font-medium text-blue-700 dark:text-blue-400">

                            <span className="size-1.5 rounded-full bg-blue-500" />

                            Awaiting response

                          </span>

                          <Link
                            href="/app/work-reports"
                            tabIndex={isOpen ? 0 : -1}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#252d55] hover:underline dark:text-slate-200"
                          >
                            Work Reports
                            <ArrowUpRight className="size-3.5" />
                          </Link>

                        </div>

                      </article>
                    ))}

                </div>
              )}

            </Card>

          </div>
        )}

      </div>
    </div>
  );
}