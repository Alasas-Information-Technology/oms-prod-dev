"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import Link from "next/link";

import {
  useState,
} from "react";

import {
  useAuth,
} from "@/context/AuthContext";

import {
  DashboardSwitcher,
  type DashboardView,
} from "@/components/oms/dashboard/DashboardSwitcher";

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

function isWeekendDate(value: string) {
  const day = new Date(
    `${value}T12:00:00.000Z`,
  ).getUTCDay();

  return day === 0 || day === 6;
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
        "border-border bg-muted text-muted-foreground",
    };
  }

  if (isApprovedLeave(request)) {
    return {
      label: "Approved",
      className:
        "border-success/30 bg-success/10 text-foreground",
    };
  }

  if (
    status === "REJECTED" ||
    effective === "REJECTED"
  ) {
    return {
      label: "Rejected",
      className:
        "border-danger/25 bg-danger/10 text-danger",
    };
  }

  if (
    status === "RETURNED" ||
    effective.includes("RETURNED")
  ) {
    return {
      label: "Returned",
      className:
        "border-info/30 bg-info/10 text-foreground",
    };
  }

  if (status === "DRAFT") {
    return {
      label: "Draft",
      className:
        "border-border bg-muted text-muted-foreground",
    };
  }

  return {
    label:
      request.effectiveStatusLabel ||
      request.requestStatus ||
      "Unknown",
    className:
      "border-warning/30 bg-warning/10 text-foreground",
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
      };

    case "inquiry":
      return {
        label: "Amendment",
        description:
          "Manager requested more information",
      };

    case "pending":
      return {
        label: "Submitted",
        description:
          "Awaiting manager acceptance",
      };

    default:
      return {
        label: "Not submitted",
        description:
          "Your daily work is not recorded",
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

// Calendar helpers for the week strip in the welcome banner.
function isOpenWeekday(
  date: string,
  today: string,
) {
  return date <= today && !isWeekendDate(date);
}

const WEEKDAY_SHORT = [
  "Su",
  "Mo",
  "Tu",
  "We",
  "Th",
  "Fr",
  "Sa",
];

function weekdayShortLabel(date: string) {
  const [year, month, day] = date
    .split("-")
    .map(Number);

  return (
    WEEKDAY_SHORT[
      new Date(year, month - 1, day).getDay()
    ] || ""
  );
}

function WelcomeBanner({
  profile,
  loading,
  today,
  todayEntry,
  onLeave,
  ready,
  workLoading,
  leaveKnown,
  entries,
}: {
  profile: EmployeeProfile | null;
  loading: boolean;
  today: string;
  todayEntry?: WorkEntry;
  onLeave: boolean;
  ready: boolean;
  workLoading: boolean;
  leaveKnown: boolean;
  entries: WorkEntry[];
}) {
  const employee = profile?.employee || {};
  const fields = profile?.extras?.fields || {};

  const employeeName =
    displayText(employee.fullName) ||
    [employee.firstName, employee.middleName, employee.lastName]
      .map(displayText)
      .filter(Boolean)
      .join(" ");

  const employeeCode =
    displayText(employee.employeeId) || displayText(fields.employeeId);

  const designation =
    displayText(fields.position) ||
    displayText(fields.designation) ||
    displayText(employee.position) ||
    displayText(employee.designation);

  const employmentType =
    employee.outsourced === true || fields.outsourced === true
      ? "Outsourced"
      : displayText(employee.employmentType) ||
        displayText(fields.employmentType);

  const facts = [
    { label: "Employee ID", value: employeeCode },
    { label: "Designation", value: designation },
    { label: "Employment", value: employmentType },
  ];

  // One state for today, in the same language as the week ribbon below.
  const status = !ready
    ? {
        Icon: workLoading ? CircleDashed : Minus,
        label: workLoading ? "Loading" : "Unavailable",
        note: workLoading
          ? "Getting today's work entry…"
          : "Today's work is not available.",
        iconClass: "text-white/80",
      }
    : todayEntry?.reviewStatus === "accepted"
      ? {
          Icon: CheckCheck,
          label: "Accepted",
          note: "Your manager accepted today's work.",
          iconClass: "text-primary-light",
        }
      : todayEntry?.reviewStatus === "inquiry"
        ? {
            Icon: MessageSquareText,
            label: "Amendment requested",
            note:
              displayText(todayEntry.reviewNote) ||
              "Your manager asked for more information.",
            iconClass: "text-warning",
          }
        : todayEntry
          ? {
              Icon: Check,
              label: "Submitted",
              note: "Waiting for your manager to review.",
              iconClass: "text-primary-light",
            }
          : onLeave
            ? {
                Icon: CalendarDays,
                label: "On leave",
                note: "You have approved leave today.",
                iconClass: "text-white/85",
              }
            : {
                Icon: CircleDashed,
                label: "Not submitted",
                note: leaveKnown
                  ? "No work entry for today yet."
                  : "Leave information is not available.",
                iconClass: "text-white/80",
              };

  const StatusIcon = status.Icon;

  const weekDates = getWeekDates(today);

  const entriesByDate = new Map(
    entries.map((entry) => [entry.date, entry]),
  );

  const weekDays = weekDates.map((date) => {
    const entry = ready ? entriesByDate.get(date) : undefined;
    const isToday = date === today;

    let fillClass = "bg-transparent";

    if (entry?.reviewStatus === "inquiry") {
      fillClass = "bg-warning";
    } else if (entry) {
      fillClass = "bg-primary-light";
    } else if (isToday && onLeave) {
      fillClass = "bg-white/55";
    }

    return {
      date,
      initial: weekdayShortLabel(date),
      isToday,
      fillClass,
      filled: Boolean(entry) || (isToday && onLeave),
    };
  });

  const openDays = weekDates.filter(
    (date) => isOpenWeekday(date, today),
  ).length;

  const recordedCount = weekDays.filter((day) => day.filled).length;

  const greeting = loading
    ? "Welcome back"
    : employeeName
      ? `Welcome back, ${employeeName}`
      : "Welcome back";

  return (
    <section className="relative isolate overflow-hidden rounded-2xl bg-secondary text-white">
      {/* One light source from the brand hue, plus two hairline arcs. */}
      <div
        aria-hidden="true"
        className="banner-glow pointer-events-none absolute inset-0 origin-top-left bg-[radial-gradient(120%_130%_at_0%_0%,rgba(111,201,200,0.22),transparent_58%)]"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-28 size-[320px] rounded-full border border-white/10"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 size-[210px] rounded-full border border-white/10"
      />

      <div className="relative px-5 py-6 sm:px-8 sm:py-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
          <div className="min-w-0">
            <p
              className="banner-rise flex items-center gap-2 text-xs font-medium text-white/75 sm:text-sm"
              style={{ animationDelay: "60ms" }}
            >
              <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
              <span>{formatWorkDate(today)}</span>
            </p>

            <div
              className="banner-rise"
              style={{ animationDelay: "100ms" }}
            >
              <h2 className="mt-2 text-balance text-2xl font-bold leading-tight tracking-tight text-white sm:text-[1.75rem]">
                <span
                  key={greeting}
                  className="banner-swap inline-block"
                >
                  {greeting}
                </span>
              </h2>
            </div>
    <div className="flex min-h-full w-full flex-col">

      {/* DASHBOARD SWITCHER */}

      <div className="mx-auto flex w-full max-w-[1680px] justify-end px-4 pt-4 sm:px-6">
        <DashboardSwitcher
          value={selectedDashboard}
          onChange={setSelectedDashboard}
        />
      </div>

      {/* OUTSOURCE TEAM DASHBOARD */}

      {selectedDashboard === "outsource-team" && (
        <OutsourceTeamDashboard />
      )}

      {/* REQUESTOR DASHBOARD */}

      {selectedDashboard === "requestor" && (
        <RequestorDashboard />
      )}

      {/* SECTION HEAD DASHBOARD */}

      {selectedDashboard === "section-head" && (
        <SectionHeadDashboard />
      )}

    </div>
  );
            <p
              className="banner-rise mt-1.5 max-w-md text-sm leading-6 text-white/70"
              style={{ animationDelay: "150ms" }}
            >
              Here&apos;s an overview of your work and recent updates.
            </p>
          </div>

          <div
            className="banner-rise flex shrink-0 items-center gap-3 rounded-xl border border-white/15 bg-white/[0.07] px-3.5 py-3 sm:max-w-[288px]"
            style={{ animationDelay: "200ms" }}
          >
            <span
              key={`icon-${status.label}`}
              className="banner-icon-settle flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/10"
            >
              <StatusIcon
                className={`size-[18px] ${status.iconClass} ${
                  workLoading
                    ? "animate-spin [animation-duration:1.8s] motion-reduce:animate-none"
                    : ""
                }`}
                aria-hidden="true"
              />
            </span>

            <div
              key={`text-${status.label}`}
              className="banner-swap min-w-0"
            >
              <p className="text-xs font-medium text-white/70">
                Today
              </p>

              <p className="truncate text-sm font-semibold text-white">
                {status.label}
              </p>

              <p className="mt-0.5 line-clamp-2 text-xs leading-4 text-white/70">
                {status.note}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-5 border-t border-white/12 pt-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 sm:gap-x-10">
            {facts.map((fact, index) => (
              <div
                key={fact.label}
                className="banner-rise min-w-0"
                style={{ animationDelay: `${260 + index * 35}ms` }}
              >
                <dt className="text-xs font-medium text-white/65">
                  {fact.label}
                </dt>

                <dd
                  key={loading ? "loading" : fact.value || "empty"}
                  className="banner-swap mt-1 break-words text-sm font-semibold text-white"
                >
                  {loading ? "Loading…" : fact.value || "—"}
                </dd>
              </div>
            ))}
          </dl>

          <div
            className="banner-rise min-w-0 shrink-0 lg:w-[264px]"
            style={{ animationDelay: "330ms" }}
          >
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-xs font-medium text-white/65">
                This week
              </p>

              <p className="text-xs font-medium text-white/80">
                {ready
                  ? `${recordedCount} of ${openDays} recorded`
                  : "Waiting for entries"}
              </p>
            </div>

            <div
              key={ready ? "ready" : "pending"}
              role="img"
              className="mt-2 flex items-end gap-1.5"
              aria-label={
                ready
                  ? `${recordedCount} of ${openDays} weekdays recorded this week`
                  : "Week recording progress is not available"
              }
            >
              {weekDays.map((day, index) => (
                <div key={day.date} className="min-w-0 flex-1">
                  <div
                    className={`h-1.5 overflow-hidden rounded-full bg-white/12 ${
                      day.isToday && !day.filled
                        ? "ring-1 ring-white/50 ring-inset"
                        : ""
                    }`}
                  >
                    <span
                      className={`banner-seg block h-full rounded-full ${day.fillClass}`}
                      style={{
                        animationDelay: `${340 + index * 28}ms`,
                      }}
                    />
                  </div>

                  <p
                    className={`mt-1.5 text-center text-[11px] leading-none ${
                      day.isToday
                        ? "font-semibold text-white"
                        : "text-white/60"
                    }`}
                  >
                    {day.initial}
                  </p>
                </div>
              ))}
            </div>
          </div>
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
        "bg-info/10 text-primary-dark",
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
        "bg-success/10 text-success",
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
        "bg-warning/10 text-foreground dark:text-warning",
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
  const weekDates = getWeekDates(today);

  const entriesByDate = new Map(
    entries.map((entry) => [entry.date, entry]),
  );

  const trackRef = useRef<HTMLDivElement>(null);

  const [pickedDate, setPickedDate] =
    useState<string | null>(null);

  const selectedDate =
    pickedDate && weekDates.includes(pickedDate)
      ? pickedDate
      : today;

  const days = weekDates.map((date) => {
    const entry = entriesByDate.get(date);
    const leave = getLeaveForDate(leaves, date);
    const isToday = date === today;
    const isFuture = date > today;

    let label = "Not submitted";
    let Icon = CircleDashed;
    let iconClass = "text-muted-foreground";
    let tintClass = "bg-warning/[0.08]";
    let note = "No work entry for this day.";

    if (!ready) {
      Icon = Minus;
      label = loading ? "Loading" : "Unavailable";
      tintClass = "bg-muted";
      note = loading
        ? "Loading your work entries…"
        : "Unable to retrieve work entries.";
    } else if (entry?.reviewStatus === "accepted") {
      Icon = CheckCheck;
      label = "Accepted";
      iconClass = "text-success";
      tintClass = "bg-success/10";
      note = "Accepted by your manager.";
    } else if (entry?.reviewStatus === "inquiry") {
      Icon = MessageSquareText;
      label = "Amendment";
      iconClass = "text-foreground dark:text-warning";
      tintClass = "bg-warning/10";
      note =
        displayText(entry.reviewNote) ||
        "Manager requested more information.";
    } else if (entry) {
      Icon = Check;
      label = "Submitted";
      iconClass = "text-primary-dark";
      tintClass = "bg-info/10";
      note = "Submitted. Awaiting manager acceptance.";
    } else if (leave) {
      Icon = CalendarDays;
      label = "Approved leave";
      iconClass = "text-secondary dark:text-secondary-light";
      tintClass =
        "bg-secondary/[0.06] dark:bg-secondary-light/10";
      note = "You have approved leave on this day.";
    } else if (isFuture) {
      Icon = Minus;
      label = "Upcoming";
      iconClass = "text-muted-foreground/70";
      tintClass = "bg-transparent";
      note = "This day has not started yet.";
    } else if (!leaveKnown) {
      label = "No work recorded";
      tintClass = "bg-muted";
      note =
        "Leave information is not available for this day.";
    } else if (isWeekendDate(date)) {
      label = "Weekend";
      tintClass = "bg-transparent";
      note = "Weekend. No work is expected.";
    }

    return {
      date,
      entry,
      leave,
      isToday,
      isFuture,
      label,
      Icon,
      iconClass,
      tintClass,
      note,
    };
  });

  const selected =
    days.find((day) => day.date === selectedDate) ??
    days[0];

  const SelectedIcon = selected.Icon;

  const handleDayKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
  ) => {
    if (
      event.key !== "ArrowRight" &&
      event.key !== "ArrowLeft"
    ) {
      return;
    }

    const buttons = Array.from(
      trackRef.current?.querySelectorAll<HTMLButtonElement>(
        "[data-day]",
      ) ?? [],
    );

    const index = buttons.indexOf(
      event.currentTarget,
    );

    if (index === -1) return;

    event.preventDefault();

    const next =
      buttons[
        Math.min(
          Math.max(
            index +
              (event.key === "ArrowRight" ? 1 : -1),
            0,
          ),
          buttons.length - 1,
        )
      ];

    next?.focus();
  };

  const selectedAction = !ready ? (
    <Button disabled size="sm">

      <Plus className="size-4" />

      Add Work

    </Button>

  ) : !selected.entry && selected.leave ? (

    <Button asChild variant="outline" size="sm">

      <Link href="/app/leave">

        View Leave

        <ArrowRight className="size-4" />

      </Link>

    </Button>

  ) : selected.entry?.reviewStatus === "accepted" ? (

    <Button asChild variant="outline" size="sm">

      <Link href="/app/work-management">

        View Work

        <ArrowRight className="size-4" />

      </Link>

    </Button>

  ) : selected.isFuture ? null : (

    <Button
      asChild
      size="sm"
      className="bg-secondary text-white hover:bg-secondary/90"
    >

      <Link
        href={workEditorHref(
          selected.date,
          selected.entry,
        )}
      >

        {selected.entry ? (
          <ClipboardList className="size-4" />
        ) : (
          <Plus className="size-4" />
        )}

        {selected.entry ? "Edit Work" : "Add Work"}

      </Link>

    </Button>

  );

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

      {/* WEEK RIBBON */}

      <div
        ref={trackRef}
        role="group"
        aria-label="Work status for this week"
        className="grid grid-cols-7 overflow-hidden rounded-xl border border-border bg-muted/20"
      >

        {days.map((day, index) => {

          const Icon = day.Icon;

          const isSelected =
            day.date === selectedDate;

          return (
            <button
              key={day.date}
              type="button"
              data-day={day.date}
              aria-pressed={isSelected}
              aria-controls="week-day-detail"
              aria-label={`${formatWorkDate(day.date)}: ${day.label}`}
              title={`${formatWorkDate(day.date)}: ${day.label}`}
              onClick={() => setPickedDate(day.date)}
              onKeyDown={handleDayKeyDown}
              className={`relative flex min-h-[96px] flex-col items-center justify-center gap-1.5 px-1 pb-4 pt-3 text-center outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:min-h-[112px] ${
                index > 0 ? "border-l border-border" : ""
              } ${day.isToday ? "" : "hover:bg-foreground/[0.035]"}`}
            >

              {day.isToday ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-secondary"
                />
              ) : (
                <span
                  key={ready ? "ready" : "pending"}
                  aria-hidden="true"
                  style={{
                    animationDelay: `${index * 55}ms`,
                  }}
                  className={`week-track-fill absolute inset-0 ${day.tintClass}`}
                />
              )}

              <span
                className={`relative z-10 text-[11px] font-medium ${
                  day.isToday
                    ? "text-white/75"
                    : "text-muted-foreground"
                }`}
              >
                {weekdayLabel(day.date)}
              </span>

              <span
                className={`relative z-10 text-lg font-semibold tabular-nums ${
                  day.isToday
                    ? "text-white"
                    : "text-foreground"
                }`}
              >
                {new Date(
                  `${day.date}T12:00:00.000Z`,
                ).getUTCDate()}
              </span>

              <Icon
                strokeWidth={2}
                className={`relative z-10 size-4 sm:size-5 ${
                  day.isToday
                    ? "text-white"
                    : day.iconClass
                }`}
              />

              {isSelected && (
                <span
                  aria-hidden="true"
                  className={`absolute bottom-1.5 left-1/2 h-[3px] w-6 -translate-x-1/2 rounded-full ${
                    day.isToday
                      ? "bg-primary-light"
                      : "bg-secondary dark:bg-secondary-light"
                  }`}
                />
              )}

            </button>
          );
        })}

      </div>

      {/* SELECTED DAY */}

      <div
        key={selected.date}
        id="week-day-detail"
        className="week-panel-in flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-4 py-3"
      >

        <div className="flex min-w-0 items-start gap-3">

          <div
            className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
              selected.isToday
                ? "bg-secondary text-white"
                : selected.tintClass === "bg-transparent"
                  ? "bg-muted text-muted-foreground"
                  : `${selected.tintClass} ${selected.iconClass}`
            }`}
          >

            <SelectedIcon
              strokeWidth={2}
              className="size-4"
            />

          </div>

          <div className="min-w-0">

            <p className="flex flex-wrap items-baseline gap-x-2">

              <span className="text-sm font-semibold text-foreground">
                {formatWorkDate(selected.date)}
              </span>

              <span className="text-[11px] font-medium text-muted-foreground">
                {selected.label}
              </span>

            </p>

            <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted-foreground">
              {selected.note}
            </p>

          </div>

        </div>

        {selectedAction}

      </div>

      {/* LEGEND */}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-muted-foreground">

        <span className="inline-flex items-center gap-1.5">

          <Check className="size-3.5 text-primary-dark" />

          Submitted

        </span>

        <span className="inline-flex items-center gap-1.5">

          <CheckCheck className="size-3.5 text-success" />

          Accepted

        </span>

        <span className="inline-flex items-center gap-1.5">

          <MessageSquareText className="size-3.5 text-foreground dark:text-warning" />

          Amendment

        </span>

        <span className="inline-flex items-center gap-1.5">

          <CalendarDays className="size-3.5 text-secondary dark:text-secondary-light" />

          Leave

        </span>

        <span className="inline-flex items-center gap-1.5">

          <CircleDashed className="size-3.5 text-muted-foreground" />

          Not submitted

        </span>

        <span className="inline-flex items-center gap-1.5">

          <Minus className="size-3.5 text-muted-foreground/70" />

          Upcoming

        </span>

      </div>

      {!leaveKnown && (
        <p className="text-xs text-muted-foreground">
          Leave information is not currently
          available for the calendar.
        </p>
      )}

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
        "bg-secondary/10 text-secondary dark:bg-secondary-light/10 dark:text-secondary-light",
    },
    {
      title: "Apply for Leave",

      description:
        "Submit or view a leave application",

      href: "/app/leave",

      icon: CalendarPlus,

      iconClass:
        "bg-secondary/10 text-secondary dark:bg-secondary-light/10 dark:text-secondary-light",
    },
    {
      title: "My Profile",

      description:
        "View your personal information",

      href: "/app/my-profile",

      icon: UserRound,

      iconClass:
        "bg-secondary/10 text-secondary dark:bg-secondary-light/10 dark:text-secondary-light",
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

          <span className="shrink-0 rounded-full border border-warning/30 bg-warning/10 px-2.5 py-1 text-[11px] font-semibold text-foreground">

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

          <div className="flex size-11 items-center justify-center rounded-full bg-success/10">

            <CheckCheck className="size-6 text-success" />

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
              className="rounded-xl border border-warning/30 bg-warning/[0.06] p-4"
            >

              <div className="flex items-start gap-3">

                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-warning/15 text-foreground dark:text-warning">

                  <MessageSquareText className="size-4" />

                </div>

                <div className="min-w-0 flex-1">

                  <p className="text-sm font-semibold text-foreground">
                    Work Amendment
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">

                    {formatWorkDate(entry.date)}

                  </p>

                </div>

              </div>

              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-foreground">

                {entry.reviewNote ||
                  "Your manager has requested an amendment to this work entry."}

              </p>

              <Button
                asChild
                variant="ghost"
                size="sm"
                className="mt-3 px-2 text-secondary hover:bg-transparent hover:text-secondary-dark dark:text-secondary-light"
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

        <div className="flex min-h-[155px] flex-col items-center justify-center rounded-xl border border-dashed border-border px-5 py-6 text-center">

          <div className="flex size-11 items-center justify-center rounded-full bg-muted">

            <CalendarDays className="size-6 text-muted-foreground" />

          </div>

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
                  className={`max-w-[40%] shrink-0 rounded-full border px-2.5 py-1 text-center text-[11px] font-semibold ${status.className}`}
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
          className="px-2 text-secondary hover:bg-transparent hover:text-secondary-dark dark:text-secondary-light"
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
    <div className="mx-auto flex min-h-full w-full max-w-[1680px] flex-col gap-5 px-4 py-5 sm:px-6 lg:gap-6">

      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "My Dashboard",
            isCurrent: true,
          },
        ]}
      />

      {/* TOP BAR */}

      {/* <div className="flex flex-wrap items-center justify-between gap-3">

        <div>

          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            My Dashboard
          </h1>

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

      </div> */}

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
        todayEntry={todayEntry}
        onLeave={Boolean(todayLeave)}
        ready={ready}
        workLoading={workLoading}
        leaveKnown={leaveKnown}
        entries={entries}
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

    </div>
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
      <div className="flex min-h-[60vh] items-center justify-center px-4">

        <div className="flex flex-col items-center gap-3 text-muted-foreground">

          <RefreshCcw className="size-6 animate-spin" />

          <p className="text-sm">
            Loading your dashboard...
          </p>

        </div>

      </div>
    );
  }

  if (!user?.userId) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">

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

      </div>
    );
  }

  return (
    <EmployeeDashboard
      key={user.userId}
    />
  );
}