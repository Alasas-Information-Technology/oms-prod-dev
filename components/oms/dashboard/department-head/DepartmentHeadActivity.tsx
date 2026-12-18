"use client";

import { useState } from "react";

import Link from "next/link";

import {
  ClipboardCheck,
  ClipboardList,
  CalendarDays,
  ArrowRight,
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

import {
  DEPARTMENT_HEAD_LEAVES,
  type DepartmentSection,
  type DepartmentRequisition,
  type DepartmentRequisitionStatus,
} from "@/lib/fixtures/department-head-dashboard.fixtures";

import styles from "./DepartmentHeadDashboard.module.css";

type ActivityView =
  | "pending"
  | "recent"
  | "leave";

interface DepartmentHeadActivityProps {
  sections: DepartmentSection[];
  requests: DepartmentRequisition[];
}

const VIEWS = [
  {
    value: "pending" as const,
    label: "Pending Approvals",
    icon: ClipboardCheck,
  },
  {
    value: "recent" as const,
    label: "Recent Requisitions",
    icon: ClipboardList,
  },
  {
    value: "leave" as const,
    label: "My Leave",
    icon: CalendarDays,
  },
];

const STATUS_COLORS: Record<
  DepartmentRequisitionStatus,
  string
> = {
  "My Approval": "#d6a34d",
  Approved: "#438b72",
  "In Progress": "#9ba9c1",
  Rejected: "#c66c6c",
  "Sent Back": "#7882a5",
};

function formatWaitingDays(days: number) {
  if (days === 0) {
    return "Today";
  }

  return `${days} ${
    days === 1 ? "day" : "days"
  }`;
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

function EmptyState({
  message,
}: {
  message: string;
}) {
  return (
    <div className="flex min-h-[120px] items-center justify-center text-xs text-muted-foreground">
      {message}
    </div>
  );
}

function RequisitionsTable({
  requests,
  sections,
  pendingOnly,
}: {
  requests: DepartmentRequisition[];
  sections: DepartmentSection[];
  pendingOnly: boolean;
}) {
  const sectionNames = new Map(
    sections.map((section) => [
      section.id,
      section.name,
    ]),
  );

  if (requests.length === 0) {
    return (
      <EmptyState
        message={
          pendingOnly
            ? "No requisitions awaiting your approval."
            : "No recent requisitions available."
        }
      />
    );
  }

  return (
    <Table>

      <TableHeader>

        <TableRow className="border-y border-border/70 bg-muted/25">

          <TableHead className="h-9 whitespace-nowrap px-3 text-[11px]">
            Requisition
          </TableHead>

          <TableHead className="h-9 whitespace-nowrap px-3 text-[11px]">
            Position
          </TableHead>

          <TableHead className="h-9 whitespace-nowrap px-3 text-[11px]">
            Section
          </TableHead>

          <TableHead className="h-9 whitespace-nowrap px-3 text-[11px]">
            {pendingOnly
              ? "Waiting"
              : "Current Status"}
          </TableHead>

        </TableRow>

      </TableHeader>

      <TableBody>

        {requests.slice(0, 5).map((request) => (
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

            <TableCell className="px-3 py-3 text-xs text-muted-foreground">
              {sectionNames.get(
                request.sectionId,
              ) ?? "—"}
            </TableCell>

            <TableCell className="whitespace-nowrap px-3 py-3">

              {pendingOnly ? (
                <span
                  className={`text-xs font-medium tabular-nums ${
                    request.waitingDays > 2
                      ? "text-amber-700 dark:text-amber-400"
                      : "text-muted-foreground"
                  }`}
                >
                  {formatWaitingDays(
                    request.waitingDays,
                  )}
                </span>
              ) : (
                <StatusIndicator
                  label={request.status}
                  color={
                    STATUS_COLORS[request.status]
                  }
                />
              )}

            </TableCell>

          </TableRow>
        ))}

      </TableBody>

    </Table>
  );
}

function MyLeaveTable() {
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

        {DEPARTMENT_HEAD_LEAVES.map((request) => (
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
                color={
                  request.status === "Approved"
                    ? "#438b72"
                    : "#d6a34d"
                }
              />

            </TableCell>

          </TableRow>
        ))}

      </TableBody>

    </Table>
  );
}

export function DepartmentHeadActivity({
  sections,
  requests,
}: DepartmentHeadActivityProps) {
  const [activeView, setActiveView] =
    useState<ActivityView>("pending");

  const pendingRequests = requests.filter(
    (request) =>
      request.status === "My Approval",
  );

  const displayedRequests =
    activeView === "pending"
      ? pendingRequests
      : requests;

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
          aria-label="Department activity view"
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

                {view.value === "pending" && (
                  <span className="rounded-md bg-secondary/10 px-1.5 py-0.5 text-[10px] font-semibold text-secondary tabular-nums dark:text-secondary-light">
                    {pendingRequests.length}
                  </span>
                )}

              </button>
            );
          })}

        </div>

        {activeView === "leave" ? (
          <RequestorApplyLeaveButton />
        ) : (
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 bg-transparent text-xs shadow-none hover:bg-transparent"
          >

            <Link href="/app/requests">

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

        {activeView === "leave" ? (
          <MyLeaveTable />
        ) : (
          <RequisitionsTable
            requests={displayedRequests}
            sections={sections}
            pendingOnly={
              activeView === "pending"
            }
          />
        )}

      </div>

    </Card>
  );
}