"use client";

import { useState } from "react";

import Link from "next/link";

import {
  ArrowRight,
  ClipboardCheck,
  ClipboardList,
  CalendarDays,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";

import {
  RequestorApplyLeaveButton,
} from "../requestor/RequestorLeave";

import type {
  SectionHeadPendingWork,
  SectionHeadRequisition,
  SectionHeadLeaveItem,
} from "@/lib/fixtures/section-head-dashboard.fixtures";

import styles from "./SectionHeadDashboard.module.css";

type ActivityView =
  | "work"
  | "requests"
  | "leave";

interface SectionHeadActivityProps {
  pendingWork: SectionHeadPendingWork[];
  requisitions: SectionHeadRequisition[];
  leaveRequests: SectionHeadLeaveItem[];
}

const VIEWS = [
  {
    value: "work" as const,
    label: "Pending Work",
    icon: ClipboardCheck,
  },
  {
    value: "requests" as const,
    label: "Recent Requisitions",
    icon: ClipboardList,
  },
  {
    value: "leave" as const,
    label: "My Leave",
    icon: CalendarDays,
  },
];

function formatWorkingHours(
  totalMinutes: number,
) {
  const hours = Math.floor(
    totalMinutes / 60,
  );

  const minutes = totalMinutes % 60;

  return `${hours}h ${String(minutes).padStart(
    2,
    "0",
  )}m`;
}

function StatusIndicator({
  label,
  color,
}: {
  label: string;
  color: string;
}) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-xs text-muted-foreground">

      <span
        aria-hidden="true"
        className="size-1.5 shrink-0 rounded-full"
        style={{
          backgroundColor: color,
        }}
      />

      {label}

    </span>
  );
}

function getRequisitionColor(
  status: SectionHeadRequisition["status"],
) {
  switch (status) {
    case "Approved":
      return "#438b72";

    case "My Approval":
      return "#d6a34d";

    case "Rejected":
      return "#c66c6c";

    default:
      return "#9ba9c1";
  }
}

function getLeaveColor(
  status: SectionHeadLeaveItem["status"],
) {
  switch (status) {
    case "Approved":
      return "#438b72";

    case "Rejected":
      return "#c66c6c";

    default:
      return "#d6a34d";
  }
}

function EmptyState({
  message,
}: {
  message: string;
}) {
  return (
    <div className="flex min-h-[100px] items-center justify-center text-xs text-muted-foreground">
      {message}
    </div>
  );
}

function PendingWorkTable({
  requests,
}: {
  requests: SectionHeadPendingWork[];
}) {
  if (requests.length === 0) {
    return (
      <EmptyState message="No pending work approvals." />
    );
  }

  return (
    <Table>

      <TableHeader>
        <TableRow className="border-y border-border/70 bg-muted/25">

          <TableHead className="h-9 px-3 text-[11px]">
            Employee
          </TableHead>

          <TableHead className="h-9 px-3 text-[11px]">
            Work Date
          </TableHead>

          <TableHead className="h-9 px-3 text-[11px]">
            Work Hours
          </TableHead>

          <TableHead className="h-9 px-3 text-[11px]">
            Status
          </TableHead>

        </TableRow>
      </TableHeader>

      <TableBody>

        {requests.slice(0, 4).map((request) => {
          const shortHours =
            request.workedMinutes <
            request.requiredMinutes;

          return (
            <TableRow
              key={request.id}
              className={`border-border/60 transition-colors duration-150 ${
                shortHours
                  ? "bg-amber-50/70 hover:bg-amber-50 dark:bg-amber-500/5"
                  : "hover:bg-muted/25"
              }`}
            >

              <TableCell className="px-3 py-2.5">

                <div className="flex items-center gap-2.5">

                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary/10 text-[11px] font-semibold text-secondary dark:text-secondary-light">
                    {request.initials}
                  </span>

                  <span className="whitespace-nowrap text-xs font-medium">
                    {request.employeeName}
                  </span>

                </div>

              </TableCell>

              <TableCell className="whitespace-nowrap px-3 py-2.5 text-xs text-muted-foreground">
                {request.workDate}
              </TableCell>

              <TableCell
                className={`whitespace-nowrap px-3 py-2.5 text-xs font-medium tabular-nums ${
                  shortHours
                    ? "text-amber-700 dark:text-amber-400"
                    : "text-foreground"
                }`}
              >
                {formatWorkingHours(
                  request.workedMinutes,
                )}
              </TableCell>

              <TableCell className="px-3 py-2.5">

                <StatusIndicator
                  label={
                    shortHours
                      ? "Short hours"
                      : "Pending"
                  }
                  color="#d6a34d"
                />

              </TableCell>

            </TableRow>
          );
        })}

      </TableBody>

    </Table>
  );
}

function RecentRequisitionsTable({
  requests,
}: {
  requests: SectionHeadRequisition[];
}) {
  if (requests.length === 0) {
    return (
      <EmptyState message="No recent requisitions." />
    );
  }

  return (
    <Table>

      <TableHeader>
        <TableRow className="border-y border-border/70 bg-muted/25">

          <TableHead className="h-9 px-3 text-[11px]">
            Requisition
          </TableHead>

          <TableHead className="h-9 px-3 text-[11px]">
            Position
          </TableHead>

          <TableHead className="h-9 px-3 text-[11px]">
            Current Status
          </TableHead>

        </TableRow>
      </TableHeader>

      <TableBody>

        {requests.slice(0, 4).map((request) => (
          <TableRow
            key={request.id}
            className="border-border/60 transition-colors duration-150 hover:bg-muted/25"
          >

            <TableCell className="whitespace-nowrap px-3 py-3 text-xs font-medium tabular-nums">
              {request.id}
            </TableCell>

            <TableCell className="px-3 py-3 text-xs font-medium">
              {request.position}
            </TableCell>

            <TableCell className="px-3 py-3">

              <StatusIndicator
                label={request.status}
                color={getRequisitionColor(
                  request.status,
                )}
              />

            </TableCell>

          </TableRow>
        ))}

      </TableBody>

    </Table>
  );
}

function MyLeaveTable({
  requests,
}: {
  requests: SectionHeadLeaveItem[];
}) {
  if (requests.length === 0) {
    return (
      <EmptyState message="No recent leave applications." />
    );
  }

  return (
    <Table>

      <TableHeader>
        <TableRow className="border-y border-border/70 bg-muted/25">

          <TableHead className="h-9 px-3 text-[11px]">
            Leave Type
          </TableHead>

          <TableHead className="h-9 px-3 text-[11px]">
            From
          </TableHead>

          <TableHead className="h-9 px-3 text-[11px]">
            To
          </TableHead>

          <TableHead className="h-9 px-3 text-[11px]">
            Status
          </TableHead>

        </TableRow>
      </TableHeader>

      <TableBody>

        {requests.slice(0, 4).map((request) => (
          <TableRow
            key={request.id}
            className="border-border/60 hover:bg-muted/25"
          >

            <TableCell className="px-3 py-3">

              <div className="flex items-center gap-2.5">

                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <CalendarDays className="size-4" />
                </span>

                <span className="whitespace-nowrap text-xs font-medium">
                  {request.leaveType}
                </span>

              </div>

            </TableCell>

            <TableCell className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground">
              {request.fromDate}
            </TableCell>

            <TableCell className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground">
              {request.toDate}
            </TableCell>

            <TableCell className="px-3 py-3">

              <StatusIndicator
                label={request.status}
                color={getLeaveColor(
                  request.status,
                )}
              />

            </TableCell>

          </TableRow>
        ))}

      </TableBody>

    </Table>
  );
}

export function SectionHeadActivity({
  pendingWork,
  requisitions,
  leaveRequests,
}: SectionHeadActivityProps) {
  const [activeView, setActiveView] =
    useState<ActivityView>("work");

  return (
    <Card
      surface="default"
      padding="sm"
      className="min-w-0 gap-3 rounded-xl border-border/70 bg-card shadow-none hover:shadow-none"
    >

      {/* TAB HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border/70">

        <div
          role="group"
          aria-label="Section Head activity view"
          className="flex min-w-0 flex-wrap items-center gap-x-4"
        >

          {VIEWS.map((view) => {
            const Icon = view.icon;

            const isActive =
              activeView === view.value;

            return (
              <button
                key={view.value}
                type="button"
                aria-pressed={isActive}
                onClick={() =>
                  setActiveView(view.value)
                }
                className={`relative -mb-px flex h-10 items-center gap-1.5 border-b-2 bg-transparent px-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm ${
                  isActive
                    ? "border-secondary text-foreground dark:border-secondary-light"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >

                <Icon
                  className="size-3.5 shrink-0"
                  strokeWidth={1.7}
                  aria-hidden="true"
                />

                {view.label}

              </button>
            );
          })}

        </div>

        {/* TAB ACTION */}

        {activeView === "leave" ? (
          <RequestorApplyLeaveButton />
        ) : (
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 bg-transparent text-xs shadow-none hover:bg-transparent"
          >
            <Link
              href={
                activeView === "work"
                  ? "/app/work-reports"
                  : "/app/requests"
              }
            >
              View all

              <ArrowRight className="size-3.5" />
            </Link>
          </Button>
        )}

      </div>

      {/* ACTIVE TABLE */}

      <div
        key={activeView}
        tabIndex={0}
        className={`${styles.tabContent} min-w-0 overflow-x-auto`}
      >

        {activeView === "work" && (
          <PendingWorkTable
            requests={pendingWork}
          />
        )}

        {activeView === "requests" && (
          <RecentRequisitionsTable
            requests={requisitions}
          />
        )}

        {activeView === "leave" && (
          <MyLeaveTable
            requests={leaveRequests}
          />
        )}

      </div>

    </Card>
  );
}