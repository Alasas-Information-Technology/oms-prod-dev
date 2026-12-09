"use client";

import { useEffect, useState } from "react";

import Link from "next/link";

import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCheck,
  ChevronRight,
  CircleAlert,
  CircleDashed,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  MessageSquareText,
  Minus,
  Plus,
  RefreshCcw,
  UserRound,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import {
  Alert,
  AlertDescription,
} from "@/components/ui/alert";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

import { useAuth } from "@/context/AuthContext";

import { useWorkManagement } from "@/hooks/use-work-management";

import {
  todayWorkDate,
  formatWorkDate,
  type WorkEntry,
} from "@/lib/work-management";

import {
  getEmployeeProfile,
  type EmployeeProfile,
} from "@/lib/api/employees";

import {
  getLeaveRequests,
  type LeaveRequestItem,
} from "@/lib/api/leave-management";

// =====================================================
// DATE HELPERS
// =====================================================

function shiftDate(value: string, days: number) {
  const date = new Date(
    `${value}T12:00:00.000Z`,
  );

  date.setUTCDate(
    date.getUTCDate() + days,
  );

  return date.toISOString().slice(0, 10);
}

function getWeekDates(today: string) {
  const date = new Date(
    `${today}T12:00:00.000Z`,
  );

  const offset =
    (date.getUTCDay() + 6) % 7;

  const start = shiftDate(
    today,
    -offset,
  );

  return Array.from(
    { length: 7 },
    (_, index) => shiftDate(start, index),
  );
}

function shortDate(value?: string | null) {
  if (!value) return "—";

  const date = new Date(
    `${value.slice(0, 10)}T12:00:00.000Z`,
  );

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat(
    "en-GB",
    {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    },
  ).format(date);
}

function weekdayLabel(value: string) {
  return new Intl.DateTimeFormat(
    "en-GB",
    {
      weekday: "short",
      timeZone: "UTC",
    },
  ).format(
    new Date(`${value}T12:00:00.000Z`),
  );
}

function displayText(value: unknown) {
  return typeof value === "string" ||
    typeof value === "number"
    ? String(value).trim()
    : "";
}

// =====================================================
// LEAVE STATUS HELPERS
// =====================================================

function isApprovedLeave(
  request: LeaveRequestItem,
) {
  const status = (
    request.requestStatus || ""
  )
    .trim()
    .toUpperCase();

  const effective = (
    request.effectiveStatusLabel || ""
  )
    .trim()
    .toUpperCase();

  return (
    status === "APPROVED" ||
    status === "COMPLETED" ||
    effective === "APPROVED"
  );
}

function getLeaveStatus(
  request: LeaveRequestItem,
) {
  const status = (
    request.requestStatus || ""
  ).toUpperCase();

  const effective = (
    request.effectiveStatusLabel || ""
  ).toUpperCase();

  if (
    status === "CANCELLED" ||
    status === "CANCELED" ||
    status === "WITHDRAWN"
  ) {
    return {
      label:
        status === "WITHDRAWN"
          ? "Withdrawn"
          : "Cancelled",
      className:
        "bg-slate-100 text-slate-600",
    };
  }

  if (isApprovedLeave(request)) {
    return {
      label: "Approved",
      className:
        "bg-emerald-50 text-emerald-700",
    };
  }

  if (
    status === "REJECTED" ||
    effective === "REJECTED"
  ) {
    return {
      label: "Rejected",
      className:
        "bg-red-50 text-red-700",
    };
  }

  if (
    status === "RETURNED" ||
    effective.includes("RETURNED")
  ) {
    return {
      label: "Returned",
      className:
        "bg-blue-50 text-blue-700",
    };
  }

  if (status === "DRAFT") {
    return {
      label: "Draft",
      className:
        "bg-slate-100 text-slate-600",
    };
  }

  return {
    label:
      request.effectiveStatusLabel ||
      request.requestStatus ||
      "Unknown",
    className:
      "bg-amber-50 text-amber-700",
  };
}

function getLeaveForDate(
  requests: LeaveRequestItem[],
  date: string,
) {
  return requests.find((request) => {
    if (!isApprovedLeave(request)) {
      return false;
    }

    const status = (
      request.requestStatus || ""
    ).toUpperCase();

    if (
      [
        "CANCELLED",
        "CANCELED",
        "WITHDRAWN",
        "REJECTED",
      ].includes(status)
    ) {
      return false;
    }

    const start =
      request.startDate?.slice(0, 10);

    const end =
      request.endDate?.slice(0, 10);

    if (
      !start ||
      !end ||
      date < start ||
      date > end
    ) {
      return false;
    }

    if (request.days?.length) {
      return request.days.some(
        (day) =>
          day.leaveDate.slice(0, 10) ===
            date &&
          day.isWorkingDay &&
          !day.isPublicHoliday,
      );
    }

    return true;
  });
}

// =====================================================
// WORK STATUS
// =====================================================

function getWorkStatus(
  entry: WorkEntry | undefined,
) {
  switch (entry?.reviewStatus) {
    case "accepted":
      return {
        label: "Accepted",
        description:
          "Accepted by your manager",
        className: "text-emerald-700",
      };

    case "inquiry":
      return {
        label: "Amendment",
        description:
          "Manager requested more information",
        className: "text-blue-700",
      };

    case "pending":
      return {
        label: "Submitted",
        description:
          "Awaiting manager acceptance",
        className: "text-blue-700",
      };

    default:
      return {
        label: "Not submitted",
        description:
          "Your daily work is not recorded",
        className: "text-slate-700",
      };
  }
}

function workEditorHref(
  date: string,
  entry?: WorkEntry,
) {
  const params = new URLSearchParams({
    date,
  });

  if (entry) {
    params.set("editId", entry.id);
  }

  return (
    `/app/work-management/add?` +
    params.toString()
  );
}

// =====================================================
// WELCOME BANNER
// =====================================================

function WelcomeBanner({
  profile,
  loading,
  today,
}: {
  profile: EmployeeProfile | null;
  loading: boolean;
  today: string;
}) {
  const employee = profile?.employee || {};
  const fields = profile?.extras?.fields || {};

  const employeeName =
    displayText(employee.fullName) ||
    [
      employee.firstName,
      employee.middleName,
      employee.lastName,
    ]
      .map(displayText)
      .filter(Boolean)
      .join(" ");

  const employeeCode =
    displayText(employee.employeeId) ||
    displayText(fields.employeeId);

  const designation =
    displayText(fields.position) ||
    displayText(fields.designation) ||
    displayText(employee.position) ||
    displayText(employee.designation);

  const employmentType =
    employee.outsourced === true ||
    fields.outsourced === true
      ? "Outsourced"
      : displayText(
          employee.employmentType,
        ) ||
        displayText(
          fields.employmentType,
        );

  const facts = [
    {
      label: "Employee ID",
      value: employeeCode,
    },
    {
      label: "Designation",
      value: designation,
    },
    {
      label: "Employment",
      value: employmentType,
    },
  ];

  return (
    <section className="relative isolate overflow-hidden rounded-2xl bg-[#282c52] text-white">

      {/* DECORATIVE BACKGROUND */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-28 size-[340px] rounded-full border border-white/10"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 -top-16 size-[250px] rounded-full border border-white/10"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 right-48 size-[260px] rounded-full bg-white/[0.025]"
      />

      <div className="relative px-6 py-7 sm:px-8 sm:py-8">

        <div className="flex items-center justify-between gap-6">

          <div className="min-w-0 flex-1">

            <div className="mb-3 flex items-center gap-2 text-xs font-medium text-white/65 sm:text-sm">
              <CalendarDays className="size-4" />

              {formatWorkDate(today)}
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl text-white/65">

              {loading
                ? "Welcome back!"
                : employeeName
                  ? `Welcome back, ${employeeName}!`
                  : "Welcome back!"}

            </h1>

            <p className="mt-2 max-w-lg text-sm leading-6 text-white/65">

              Here's an overview of your work
              and recent updates.

            </p>

          </div>

          {/* RIGHT-SIDE ILLUSTRATION */}

          <div
            aria-hidden="true"
            className="relative hidden size-28 shrink-0 items-center justify-center rounded-full bg-white/[0.08] sm:flex lg:size-32"
          >

            <div className="flex size-[76px] -rotate-6 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-xl">

              <ClipboardCheck
                strokeWidth={1.25}
                className="size-12 text-white"
              />

            </div>

            <div className="absolute bottom-2 right-1 flex size-9 items-center justify-center rounded-xl bg-emerald-400 text-[#183d34] shadow-md">

              <CheckCheck className="size-5" />

            </div>

          </div>

        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-white/15 pt-5 sm:grid-cols-3 sm:gap-6">

          {facts.map((fact) => (
            <div
              key={fact.label}
              className="min-w-0"
            >

              <p className="text-xs font-medium text-white/55">
                {fact.label}
              </p>

              <p className="mt-1 break-words text-sm font-semibold text-white sm:text-base">
                {loading
                  ? "Loading..."
                  : fact.value || "—"}
              </p>

            </div>
          ))}

        </div>

      </div>

    </section>
  );
}

// =====================================================
// WORK KPI CARDS
// =====================================================

function WorkSummaryCards({
  todayEntry,
  acceptedCount,
  inquiryCount,
  ready,
  loading,
  onLeave,
  leaveKnown,
}: {
  todayEntry?: WorkEntry;
  acceptedCount: number;
  inquiryCount: number;
  ready: boolean;
  loading: boolean;
  onLeave: boolean;
  leaveKnown: boolean;
}) {
  const todayStatus =
    getWorkStatus(todayEntry);

  const unavailable = loading
    ? "Loading..."
    : "Unavailable";

  const cards = [
    {
      title: "Today's Work",

      value: !ready
        ? unavailable
        : todayEntry
          ? todayStatus.label
          : !leaveKnown
            ? "Not recorded"
            : onLeave
              ? "On leave"
              : todayStatus.label,

      description: !ready
        ? "Daily work status"
        : !todayEntry && onLeave
          ? "Approved leave today"
          : todayStatus.description,

      icon: ClipboardCheck,
      iconClass:
        "bg-blue-50 text-blue-600",
    },
    {
      title: "Work Accepted",

      value: ready
        ? `${acceptedCount} ${
            acceptedCount === 1
              ? "day"
              : "days"
          }`
        : unavailable,

      description:
        "Accepted work this week",

      icon: CheckCheck,

      iconClass:
        "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Pending Amendments",

      value: ready
        ? String(inquiryCount)
        : unavailable,

      description:
        ready && inquiryCount > 0
          ? "Requires your attention"
          : ready
            ? "No outstanding amendments"
            : "Manager amendment requests",

      icon: MessageSquareText,

      iconClass:
        "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <section
      aria-label="Daily work summary"
      className="grid grid-cols-1 gap-4 sm:grid-cols-3"
    >

      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <Card
            key={card.title}
            surface="bordered"
            padding="sm"
            className="gap-4 rounded-2xl bg-card"
          >

            <div className="flex items-start justify-between gap-3">

              <div
                className={`flex size-11 items-center justify-center rounded-xl ${card.iconClass}`}
              >

                <Icon
                  strokeWidth={1.8}
                  className="size-5"
                />

              </div>

            </div>

            <div className="min-w-0">

              <p className="text-sm font-medium text-muted-foreground">
                {card.title}
              </p>

              <p className="mt-1 break-words text-2xl font-semibold tracking-tight text-foreground">
                {card.value}
              </p>

              <p className="mt-2 text-xs text-muted-foreground">
                {card.description}
              </p>

            </div>

          </Card>
        );
      })}

    </section>
  );
}

// =====================================================
// WEEKLY WORK ACTIVITY
// =====================================================

function WeeklyWorkActivity({
  today,
  entries,
  leaves,
  ready,
  loading,
  leaveKnown,
}: {
  today: string;
  entries: WorkEntry[];
  leaves: LeaveRequestItem[];
  ready: boolean;
  loading: boolean;
  leaveKnown: boolean;
}) {
  const weekDates =
    getWeekDates(today);

  const entriesByDate = new Map(
    entries.map((entry) => [
      entry.date,
      entry,
    ]),
  );

  const todayEntry =
    entriesByDate.get(today);

  const todayLeave =
    getLeaveForDate(leaves, today);

  const todayStatus =
    getWorkStatus(todayEntry);

  return (
    <Card
      surface="bordered"
      className="min-w-0 gap-5 rounded-2xl bg-card"
    >

      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>

          <h2 className="text-base font-semibold tracking-tight text-foreground">
            Weekly Work Activity
          </h2>

          <p className="mt-1 text-xs text-muted-foreground">
            Your daily work submission status
          </p>

        </div>

        <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground">

          <CalendarDays className="size-3.5" />

          {shortDate(weekDates[0])}
          {" – "}
          {shortDate(weekDates[6])}

        </div>

      </div>

      {/* WEEK CALENDAR */}

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">

        {weekDates.map((date) => {
          const entry =
            entriesByDate.get(date);

          const leave =
            getLeaveForDate(
              leaves,
              date,
            );

          const isToday =
            date === today;

          const isFuture =
            date > today;

          let Icon = CircleDashed;

          let label =
            "Not submitted";

          let iconClass =
            "text-slate-400";

          if (!ready) {
            Icon = Minus;

            label = loading
              ? "Loading"
              : "Unavailable";
          } else if (
            entry?.reviewStatus ===
            "accepted"
          ) {
            Icon = CheckCheck;

            label = "Accepted";

            iconClass =
              "text-emerald-600";
          } else if (
            entry?.reviewStatus ===
            "inquiry"
          ) {
            Icon = MessageSquareText;

            label = "Amendment";

            iconClass =
              "text-blue-600";
          } else if (entry) {
            Icon = Check;

            label = "Submitted";

            iconClass =
              "text-blue-600";
          } else if (leave) {
            Icon = CalendarDays;

            label = "Approved leave";

            iconClass =
              "text-violet-600";
          } else if (isFuture) {
            Icon = Minus;

            label = "Upcoming";

            iconClass =
              "text-slate-300";
          } else if (!leaveKnown) {
            label =
              "No work recorded";
          }

          const day = new Date(
            `${date}T12:00:00.000Z`,
          ).getUTCDate();

          return (
            <div
              key={date}
              className="min-w-0 space-y-2 text-center"
            >

              <p className="text-[10px] font-medium text-muted-foreground sm:text-xs">
                {weekdayLabel(date)}
              </p>

              <div
                title={`${formatWorkDate(date)}: ${label}`}
                aria-label={`${formatWorkDate(date)}: ${label}`}
                className={`flex min-h-[76px] flex-col items-center justify-center gap-2 rounded-xl border px-1 py-3 transition-colors sm:min-h-[90px] ${
                  isToday
                    ? "border-[#282c52] bg-[#282c52] text-white"
                    : "border-border bg-muted/30 text-foreground"
                }`}
              >

                <span className="text-sm font-semibold sm:text-lg">
                  {day}
                </span>

                <Icon
                  strokeWidth={2}
                  className={`size-4 sm:size-5 ${
                    isToday
                      ? "text-white"
                      : iconClass
                  }`}
                />

              </div>

              <p className="hidden min-h-7 text-[10px] leading-3 text-muted-foreground lg:block">
                {label}
              </p>

            </div>
          );
        })}

      </div>

      {/* LEGEND */}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-muted-foreground">

        <span className="inline-flex items-center gap-1.5">

          <Check className="size-3.5 text-blue-600" />

          Submitted

        </span>

        <span className="inline-flex items-center gap-1.5">

          <CheckCheck className="size-3.5 text-emerald-600" />

          Accepted

        </span>

        <span className="inline-flex items-center gap-1.5">

          <MessageSquareText className="size-3.5 text-blue-600" />

          Amendment

        </span>

        <span className="inline-flex items-center gap-1.5">

          <CalendarDays className="size-3.5 text-violet-600" />

          Leave

        </span>

        <span className="inline-flex items-center gap-1.5">

          <CircleDashed className="size-3.5 text-slate-400" />

          Not submitted

        </span>

      </div>

      {!leaveKnown && (
        <p className="text-xs text-muted-foreground">
          Leave information is not currently
          available for the calendar.
        </p>
      )}

      {/* TODAY'S WORK ACTION */}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">

        <div className="min-w-0">

          <h3 className="text-sm font-semibold text-foreground">
            Today's Work Entry
          </h3>

          <p className="mt-1 text-xs leading-5 text-muted-foreground">

            {!ready
              ? loading
                ? "Loading your work entry..."
                : "Unable to retrieve today's work."
              : todayEntry
                ? todayStatus.description
                : todayLeave
                  ? "You have approved leave today."
                  : !leaveKnown
                    ? "No work entry has been recorded today."
                    : "You haven't submitted your work today."}

          </p>

        </div>

        {!ready ? (

          <Button disabled size="sm">

            <Plus className="size-4" />

            Add Work

          </Button>

        ) : todayEntry?.reviewStatus ===
          "accepted" ||
          (!todayEntry && todayLeave) ? (

          <Button
            asChild
            variant="outline"
            size="sm"
          >

            <Link href="/app/work-management">

              View Work

              <ArrowRight className="size-4" />

            </Link>

          </Button>

        ) : (

          <Button
            asChild
            size="sm"
            className="bg-[#282c52] text-white hover:bg-[#353b68]"
          >

            <Link
              href={workEditorHref(
                today,
                todayEntry,
              )}
            >

              {todayEntry ? (
                <ClipboardList className="size-4" />
              ) : (
                <Plus className="size-4" />
              )}

              {todayEntry
                ? "Edit Work"
                : "Add Work"}

            </Link>

          </Button>

        )}

      </div>

    </Card>
  );
}

// =====================================================
// QUICK ACTIONS
// =====================================================

function QuickActions({
  today,
  todayEntry,
  workReady,
  onLeave,
}: {
  today: string;
  todayEntry?: WorkEntry;
  workReady: boolean;
  onLeave: boolean;
}) {
  const workHref =
    workReady &&
    todayEntry?.reviewStatus !==
      "accepted" &&
    !(onLeave && !todayEntry)
      ? workEditorHref(
          today,
          todayEntry,
        )
      : "/app/work-management";

  const actions = [
    {
      title:
        todayEntry?.reviewStatus ===
        "accepted"
          ? "View Daily Work"
          : todayEntry
            ? "Update Daily Work"
            : "Submit Daily Work",

      description:
        "Record and review your completed work",

      href: workHref,

      icon: ClipboardList,

      iconClass:
        "bg-blue-50 text-blue-600",
    },
    {
      title: "Apply for Leave",

      description:
        "Submit or view a leave application",

      href: "/app/leave",

      icon: CalendarPlus,

      iconClass:
        "bg-violet-50 text-violet-600",
    },
    {
      title: "My Profile",

      description:
        "View your personal information",

      href: "/app/my-profile",

      icon: UserRound,

      iconClass:
        "bg-emerald-50 text-emerald-600",
    },
  ];

  return (
    <Card
      surface="bordered"
      className="min-w-0 gap-4 rounded-2xl bg-card"
    >

      <div>

        <h2 className="text-base font-semibold tracking-tight text-foreground">
          Quick Actions
        </h2>

        <p className="mt-1 text-xs text-muted-foreground">
          Access your employee services
        </p>

      </div>

      <div className="flex flex-1 flex-col justify-center divide-y divide-border">

        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <Link
              key={action.href}
              href={action.href}
              className="group flex items-center gap-3 rounded-lg px-1 py-4 transition-colors hover:bg-muted/50"
            >

              <div
                className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${action.iconClass}`}
              >

                <Icon
                  strokeWidth={1.8}
                  className="size-5"
                />

              </div>

              <div className="min-w-0 flex-1">

                <p className="text-sm font-semibold text-foreground">
                  {action.title}
                </p>

                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {action.description}
                </p>

              </div>

              <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />

            </Link>
          );
        })}

      </div>

    </Card>
  );
}

// =====================================================
// ACTION REQUIRED
// =====================================================

function ActionRequired({
  entries,
  ready,
  loading,
}: {
  entries: WorkEntry[];
  ready: boolean;
  loading: boolean;
}) {
  const inquiries = entries
    .filter(
      (entry) =>
        entry.reviewStatus === "inquiry",
    )
    .sort((a, b) =>
      b.date.localeCompare(a.date),
    );

  return (
    <Card
      surface="bordered"
      className="min-w-0 gap-4 rounded-2xl bg-card"
    >

      <div className="flex items-start justify-between gap-3">

        <div>

          <h2 className="text-base font-semibold tracking-tight text-foreground">
            Action Required
          </h2>

          <p className="mt-1 text-xs text-muted-foreground">
            Work entries requiring your attention
          </p>

        </div>

        {ready && inquiries.length > 0 && (

          <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">

            {inquiries.length} pending

          </span>

        )}

      </div>

      {!ready ? (

        <div className="flex min-h-[155px] items-center justify-center text-sm text-muted-foreground">

          {loading
            ? "Loading manager feedback..."
            : "Unable to load manager feedback."}

        </div>

      ) : inquiries.length === 0 ? (

        <div className="flex min-h-[155px] flex-col items-center justify-center rounded-xl border border-dashed border-border px-5 py-6 text-center">

          <div className="flex size-11 items-center justify-center rounded-full bg-emerald-50">

            <CheckCheck className="size-6 text-emerald-600" />

          </div>

          <p className="mt-3 text-sm font-semibold text-foreground">
            You're all caught up!
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            No pending work amendments.
          </p>

        </div>

      ) : (

        <div className="max-h-[310px] space-y-3 overflow-y-auto pr-1">

          {inquiries.map((entry) => (

            <article
              key={entry.id}
              className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 dark:border-blue-900/50 dark:bg-blue-950/30"
            >

              <div className="flex items-start gap-3">

                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-900/50">

                  <MessageSquareText className="size-4" />

                </div>

                <div className="min-w-0 flex-1">

                  <p className="text-sm font-semibold text-blue-950 dark:text-blue-200">
                    Work Amendment
                  </p>

                  <p className="mt-1 text-xs text-blue-700/70 dark:text-blue-300">

                    {formatWorkDate(entry.date)}

                  </p>

                </div>

              </div>

              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-blue-900 dark:text-blue-200">

                {entry.reviewNote ||
                  "Your manager has requested an amendment to this work entry."}

              </p>

              <Button
                asChild
                variant="ghost"
                size="sm"
                className="mt-3 px-0 text-blue-700 hover:bg-transparent hover:text-blue-900 dark:text-blue-300"
              >

                <Link
                  href={workEditorHref(
                    entry.date,
                    entry,
                  )}
                >

                  Review & Update

                  <ArrowRight className="size-4" />

                </Link>

              </Button>

            </article>

          ))}

        </div>

      )}

    </Card>
  );
}

// =====================================================
// RECENT LEAVE APPLICATIONS
// =====================================================

function RecentLeaveApplications({
  requests,
  loading,
  error,
  onRetry,
}: {
  requests: LeaveRequestItem[];
  loading: boolean;
  error: string;
  onRetry: () => void;
}) {
  const recentRequests = [...requests]
    .sort((a, b) => {
      const dateA =
        a.createdDate ||
        a.submittedDate ||
        a.startDate ||
        "";

      const dateB =
        b.createdDate ||
        b.submittedDate ||
        b.startDate ||
        "";

      return dateB.localeCompare(dateA);
    })
    .slice(0, 3);

  return (
    <Card
      surface="bordered"
      className="min-w-0 gap-4 rounded-2xl bg-card"
    >

      <div className="flex items-start justify-between gap-3">

        <div>

          <h2 className="text-base font-semibold tracking-tight text-foreground">
            Recent Leave Applications
          </h2>

          <p className="mt-1 text-xs text-muted-foreground">
            Track your application status
          </p>

        </div>

        <CalendarDays className="size-5 shrink-0 text-muted-foreground" />

      </div>

      {loading ? (

        <div className="flex min-h-[140px] items-center justify-center text-sm text-muted-foreground">
          Loading leave applications...
        </div>

      ) : error ? (

        <div className="flex min-h-[140px] flex-col items-center justify-center gap-3 text-center">

          <CircleAlert className="size-6 text-muted-foreground" />

          <p className="text-xs text-muted-foreground">
            {error}
          </p>

          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={onRetry}
          >

            <RefreshCcw className="size-3.5" />

            Retry

          </Button>

        </div>

      ) : recentRequests.length === 0 ? (

        <div className="flex min-h-[140px] flex-col items-center justify-center rounded-xl border border-dashed border-border px-4 py-6 text-center">

          <CalendarDays className="size-7 text-muted-foreground" />

          <p className="mt-3 text-sm font-semibold text-foreground">
            No leave applications
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Your submitted applications will appear here.
          </p>

        </div>

      ) : (

        <div className="divide-y divide-border">

          {recentRequests.map((request) => {
            const status =
              getLeaveStatus(request);

            const start =
              shortDate(
                request.startDate,
              );

            const end =
              shortDate(
                request.endDate,
              );

            const year =
              request.endDate?.slice(
                0,
                4,
              );

            const dateLabel =
              request.startDate?.slice(
                0,
                10,
              ) ===
              request.endDate?.slice(
                0,
                10,
              )
                ? `${start} ${year || ""}`
                : `${start} – ${end} ${year || ""}`;

            return (
              <div
                key={request.leaveRequestId}
                className="flex items-center gap-3 py-3.5"
              >

                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">

                  <CalendarDays className="size-5" />

                </div>

                <div className="min-w-0 flex-1">

                  <p className="break-words text-sm font-semibold text-foreground">

                    {request.leaveTypeName ||
                      request.leaveTypeCode ||
                      "Leave Application"}

                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">

                    {dateLabel}

                  </p>

                </div>

                <span
                  className={`max-w-[40%] shrink-0 rounded-full px-2.5 py-1 text-center text-[10px] font-semibold ${status.className}`}
                >

                  {status.label}

                </span>

              </div>
            );
          })}

        </div>

      )}

      <div className="mt-auto border-t border-border pt-3">

        <Button
          asChild
          variant="ghost"
          size="sm"
          className="px-0 text-blue-700 hover:bg-transparent hover:text-blue-900 dark:text-blue-400"
        >

          <Link href="/app/leave">

            View All Applications

            <ArrowRight className="size-4" />

          </Link>

        </Button>

      </div>

    </Card>
  );
}

// =====================================================
// AUTHENTICATED DASHBOARD
// =====================================================

function EmployeeDashboard() {
  const [today, setToday] =
    useState(todayWorkDate);

  const [profile, setProfile] =
    useState<EmployeeProfile | null>(null);

  const [profileLoading, setProfileLoading] =
    useState(true);

  const [profileError, setProfileError] =
    useState("");

  const [leaveRequests, setLeaveRequests] =
    useState<LeaveRequestItem[]>([]);

  const [leaveLoading, setLeaveLoading] =
    useState(true);

  const [leaveError, setLeaveError] =
    useState("");

  const [refreshVersion, setRefreshVersion] =
    useState(0);

  const {
    entries,
    ready,
    loading: workLoading,
    error: workError,
    reload,
  } = useWorkManagement();

  // ---------------------------------------------------
  // UPDATE DATE USING UAE TIME
  // ---------------------------------------------------

  useEffect(() => {
    const updateDate = () => {
      setToday(todayWorkDate());
    };

    const timer = window.setInterval(
      updateDate,
      60_000,
    );

    window.addEventListener(
      "focus",
      updateDate,
    );

    return () => {
      window.clearInterval(timer);

      window.removeEventListener(
        "focus",
        updateDate,
      );
    };
  }, []);

  // ---------------------------------------------------
  // LOAD OWN PROFILE AND OWN LEAVE APPLICATIONS
  // ---------------------------------------------------

  useEffect(() => {
    let active = true;

    setProfileLoading(true);
    setProfileError("");

    setLeaveLoading(true);
    setLeaveError("");

    async function loadDashboardData() {
      let ownProfile: EmployeeProfile;

      try {
        ownProfile =
          await getEmployeeProfile("me");

        if (!active) return;

        if (!ownProfile?.employee) {
          throw new Error(
            "Employee profile was not returned.",
          );
        }

        setProfile(ownProfile);
        setProfileLoading(false);

      } catch {
        if (!active) return;

        setProfile(null);

        setProfileError(
          "Unable to retrieve your employee profile.",
        );

        setProfileLoading(false);

        setLeaveRequests([]);

        setLeaveError(
          "Your employee identity could not be verified.",
        );

        setLeaveLoading(false);

        return;
      }

      try {
        const requests =
          await getLeaveRequests({
            scope: "mine",
          });

        if (!active) return;

        if (!Array.isArray(requests)) {
          throw new Error(
            "Unexpected leave application response.",
          );
        }

        // Only keep requests belonging to the
        // employee returned by the authenticated
        // self-profile API.

        const employeeId =
          displayText(
            ownProfile.employee.id,
          ).toLowerCase();

        const employeeCode =
          displayText(
            ownProfile.employee.employeeId,
          ).toLowerCase();

        const ownRequests =
          requests.filter((request) => {
            if (
              request.isOwnRequest === true
            ) {
              return true;
            }

            const requestId =
              displayText(
                request.employeeId,
              ).toLowerCase();

            const requestCode =
              displayText(
                request.employeeCode,
              ).toLowerCase();

            return Boolean(
              (
                employeeId &&
                requestId === employeeId
              ) ||
              (
                employeeCode &&
                requestCode === employeeCode
              ),
            );
          });

        setLeaveRequests(ownRequests);

      } catch {
        if (!active) return;

        setLeaveRequests([]);

        setLeaveError(
          "Unable to load your leave applications.",
        );

      } finally {
        if (active) {
          setLeaveLoading(false);
        }
      }
    }

    void loadDashboardData();

    return () => {
      active = false;
    };
  }, [refreshVersion]);

  // ---------------------------------------------------
  // REFRESH
  // ---------------------------------------------------

  const refreshDashboard = () => {
    setRefreshVersion(
      (previous) => previous + 1,
    );

    void reload();
  };

  // ---------------------------------------------------
  // DERIVED DASHBOARD DATA
  // ---------------------------------------------------

  const weekDates =
    getWeekDates(today);

  const weekStart =
    weekDates[0];

  const weekEnd =
    weekDates[6];

  const todayEntry = ready
    ? entries.find(
        (entry) =>
          entry.date === today,
      )
    : undefined;

  const acceptedCount = ready
    ? entries.filter(
        (entry) =>
          entry.reviewStatus ===
            "accepted" &&
          entry.date >= weekStart &&
          entry.date <= weekEnd,
      ).length
    : 0;

  const inquiryCount = ready
    ? entries.filter(
        (entry) =>
          entry.reviewStatus ===
          "inquiry",
      ).length
    : 0;

  const leaveKnown =
    !leaveLoading &&
    !leaveError;

  const visibleLeaves = leaveKnown
    ? leaveRequests
    : [];

  const todayLeave =
    getLeaveForDate(
      visibleLeaves,
      today,
    );

  const refreshing =
    workLoading ||
    profileLoading ||
    leaveLoading;

  // ---------------------------------------------------
  // DASHBOARD LAYOUT
  // ---------------------------------------------------

  return (
    <main className="mx-auto flex min-h-full w-full max-w-[1680px] flex-col gap-5 px-4 py-5 sm:px-6 lg:gap-6">

      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "User Dashboard",
            isCurrent: true,
          },
        ]}
      />

      {/* TOP BAR */}

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div>

          <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            My Dashboard
          </h2>

          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            Your personal employee workspace
          </p>

        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={refreshing}
          onClick={refreshDashboard}
        >

          <RefreshCcw
            className={`size-4 ${
              refreshing
                ? "animate-spin"
                : ""
            }`}
          />

          {refreshing
            ? "Refreshing..."
            : "Refresh"}

        </Button>

      </div>

      {/* ERROR MESSAGES */}

      {(profileError || workError) && (

        <Alert variant="destructive">

          <CircleAlert className="size-4" />

          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">

            <div className="space-y-1">

              {profileError && (
                <p>{profileError}</p>
              )}

              {workError && (
                <p>{workError}</p>
              )}

            </div>

            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={refreshing}
              onClick={refreshDashboard}
            >

              <RefreshCcw className="size-3.5" />

              Retry

            </Button>

          </AlertDescription>

        </Alert>

      )}

      {/* WELCOME BANNER */}

      <WelcomeBanner
        profile={profile}
        loading={profileLoading}
        today={today}
      />

      {/* THREE WORK KPI CARDS */}

      <WorkSummaryCards
        todayEntry={todayEntry}
        acceptedCount={acceptedCount}
        inquiryCount={inquiryCount}
        ready={ready}
        loading={workLoading}
        onLeave={Boolean(todayLeave)}
        leaveKnown={leaveKnown}
      />

      {/* WEEKLY ACTIVITY + QUICK ACTIONS */}

      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)] lg:gap-5">

        <WeeklyWorkActivity
          today={today}
          entries={entries}
          leaves={visibleLeaves}
          ready={ready}
          loading={workLoading}
          leaveKnown={leaveKnown}
        />

        <QuickActions
          today={today}
          todayEntry={todayEntry}
          workReady={ready}
          onLeave={Boolean(todayLeave)}
        />

      </div>

      {/* MANAGER AMENDMENTS + LEAVE STATUS */}

      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2 lg:gap-5">

        <ActionRequired
          entries={entries}
          ready={ready}
          loading={workLoading}
        />

        <RecentLeaveApplications
          requests={visibleLeaves}
          loading={leaveLoading}
          error={leaveError}
          onRetry={refreshDashboard}
        />

      </div>

      {/* FOOTER */}

      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 text-xs text-muted-foreground">

        <span className="inline-flex items-center gap-1.5">

          <Clock3 className="size-3.5" />

          UAE local time

        </span>

        <span>
          Employee Self-Service
        </span>

      </div>

    </main>
  );
}

// =====================================================
// MAIN PAGE
// =====================================================

export default function UserDashboardPage() {
  const {
    user,
    isLoading,
  } = useAuth();

  if (isLoading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center px-4">

        <div className="flex flex-col items-center gap-3 text-muted-foreground">

          <RefreshCcw className="size-6 animate-spin" />

          <p className="text-sm">
            Loading your dashboard...
          </p>

        </div>

      </main>
    );
  }

  if (!user?.userId) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center px-4">

        <Card
          surface="bordered"
          className="w-full max-w-sm items-center text-center"
        >

          <UserRound className="size-9 text-muted-foreground" />

          <h2 className="text-lg font-semibold">
            Sign in required
          </h2>

          <p className="text-sm text-muted-foreground">
            Please sign in to access your employee dashboard.
          </p>

          <Button asChild>

            <Link href="/login">

              Sign In

              <ArrowRight className="size-4" />

            </Link>

          </Button>

        </Card>

      </main>
    );
  }

  return (
    <EmployeeDashboard
      key={user.userId}
    />
  );
}