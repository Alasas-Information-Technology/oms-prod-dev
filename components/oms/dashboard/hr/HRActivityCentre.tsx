"use client";

import {
  Fragment,
  useState,
} from "react";

import Link from "next/link";

import {
  ArrowRight,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  CornerUpLeft,
  CalendarDays,
  CalendarCheck,
  Plus,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";

import {
  HR_PENDING_REQUISITIONS,
  HR_RETURNED_REQUISITIONS,
  HR_DECISIONS,
  HR_LEAVE_APPROVALS,
  HR_MY_LEAVES,
  HR_ROUTE_LABELS,
  formatHRWaitingTime,
  type HRRoute,
  type HRRouteFilter,
} from "@/lib/fixtures/hr-dashboard.fixtures";

import styles from "./HRDashboard.module.css";

export type HRActivityView =
  | "pending"
  | "returned"
  | "history"
  | "leave-approvals"
  | "leave";

interface HRActivityCentreProps {
  route: HRRouteFilter;
  onRouteChange: (
    value: HRRouteFilter,
  ) => void;
  activeView: HRActivityView;
  onViewChange: (
    value: HRActivityView,
  ) => void;
  pendingRequisitions?: typeof HR_PENDING_REQUISITIONS;
  returnedRequisitions?: typeof HR_RETURNED_REQUISITIONS;
  decisions?: typeof HR_DECISIONS;
  leaveApprovals?: typeof HR_LEAVE_APPROVALS;
  myLeaves?: typeof HR_MY_LEAVES;
}

const MAX_ROWS = 3;

const ACTIVITY_VIEWS = [
  {
    id: "pending" as const,
    label: "My Approvals",
    icon: ClipboardCheck,
  },
  {
    id: "returned" as const,
    label: "Sent Back",
    icon: CornerUpLeft,
  },
  {
    id: "history" as const,
    label: "Decision History",
    icon: ClipboardList,
  },
  {
    id: "leave-approvals" as const,
    label: "Leave Approvals",
    icon: CalendarCheck,
  },
  {
    id: "leave" as const,
    label: "My Leave",
    icon: CalendarDays,
  },
];

const ROUTES: HRRoute[] = [
  "headcount",
  "staffing",
  "standard",
];

function StatusText({
  status,
}: {
  status: string;
}) {
  const color =
    status === "Approved"
      ? "#267353"
      : status === "Rejected"
        ? "#b34242"
        : "#956017";

  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium"
      style={{ color }}
    >

      <span
        className="size-1.5 shrink-0 rounded-full"
        style={{
          backgroundColor: color,
        }}
      />

      {status}

    </span>
  );
}

function EmptyState({
  message,
}: {
  message: string;
}) {
  return (
    <div
      className={`flex min-h-[90px] items-center justify-center px-3 text-center ${styles.muted}`}
    >
      {message}
    </div>
  );
}

function HeaderRow({
  columns,
}: {
  columns: string[];
}) {
  return (
    <TableHeader>

      <TableRow>

        {columns.map((column, index) => (
          <TableHead
            key={`${column}-${index}`}
          >
            {column}
          </TableHead>
        ))}

      </TableRow>

    </TableHeader>
  );
}

function RecordTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="min-w-0">

      <p className="text-xs font-medium text-[#242b40]">
        {title}
      </p>

      <p className={`mt-0.5 ${styles.muted}`}>
        {subtitle}
      </p>

    </div>
  );
}

function matchesRoute(
  item: { route: HRRoute },
  route: HRRouteFilter,
) {
  return (
    route === "all" ||
    item.route === route
  );
}

export function HRActivityCentre({
  route,
  onRouteChange,
  activeView,
  onViewChange,
  pendingRequisitions = HR_PENDING_REQUISITIONS,
  returnedRequisitions = HR_RETURNED_REQUISITIONS,
  decisions: allDecisions = HR_DECISIONS,
  leaveApprovals = HR_LEAVE_APPROVALS,
  myLeaves = HR_MY_LEAVES,
}: HRActivityCentreProps) {
  const [expandedId, setExpandedId] =
    useState<string | null>(null);

  const pending =
    pendingRequisitions.filter(
      (request) =>
        matchesRoute(request, route),
    );

  const returned =
    returnedRequisitions.filter(
      (request) =>
        matchesRoute(request, route),
    );

  const decisions = allDecisions.filter(
    (request) =>
      matchesRoute(request, route),
  );

  const availableRoutes = ROUTES.filter(
    (item) =>
      pendingRequisitions.some(
        (request) =>
          request.route === item,
      ) ||
      returnedRequisitions.some(
        (request) =>
          request.route === item,
      ) ||
      allDecisions.some(
        (request) =>
          request.route === item,
      ),
  );

  const isLeaveView =
    activeView === "leave" ||
    activeView === "leave-approvals";

  const moduleHref =
    activeView === "leave"
      ? "/app/me/leave"
      : activeView === "leave-approvals"
        ? "/app/approvals?type=leave"
        : "/app/requests";

  const totalRecords =
    activeView === "pending"
      ? pending.length
      : activeView === "returned"
        ? returned.length
        : activeView === "history"
          ? decisions.length
          : activeView === "leave-approvals"
            ? leaveApprovals.length
            : myLeaves.length;

  function changeRoute(
    value: string,
  ) {
    if (
      value === "all" ||
      availableRoutes.includes(
        value as HRRoute,
      )
    ) {
      setExpandedId(null);

      onRouteChange(
        value as HRRouteFilter,
      );
    }
  }

  function changeView(
    value: HRActivityView,
  ) {
    setExpandedId(null);
    onViewChange(value);
  }

  return (
    <Card
      surface="default"
      padding="sm"
      className={`${styles.whiteCard} gap-2 rounded-xl p-3`}
    >

      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-2">

        <div>

          <h2 className={styles.heading}>
            HR Activity Centre
          </h2>

          <p className={`mt-0.5 ${styles.muted}`}>
            Requisitions and personal activities
          </p>

        </div>

        <div className="flex flex-wrap items-center gap-2">

          {!isLeaveView && (
            <Select
              value={route}
              onValueChange={changeRoute}
            >

              <SelectTrigger
                aria-label="Filter requisition route"
                className="h-8 w-[155px] rounded-lg border-[#dfe3e9] bg-white text-xs text-[#282c52] shadow-none"
              >

                <SelectValue placeholder="All HR Routes" />

              </SelectTrigger>

              <SelectContent className="bg-white text-[#282c52]">

                <SelectItem value="all">
                  All HR Routes
                </SelectItem>

                {availableRoutes.map(
                  (item) => (
                    <SelectItem
                      key={item}
                      value={item}
                    >
                      {HR_ROUTE_LABELS[item]}
                    </SelectItem>
                  ),
                )}

              </SelectContent>

            </Select>
          )}

          <Button
            asChild
            size="sm"
            variant="outline"
            className="h-8 gap-1.5 rounded-lg border-[#dfe3e9] bg-white px-3 text-xs text-[#282c52] shadow-none hover:bg-[#f5f7fa] hover:text-[#282c52]"
          >

            <Link href={moduleHref}>

              {activeView === "leave" ? (
                <>
                  <Plus className="size-3.5" />
                  Apply Leave
                </>
              ) : (
                <>
                  View all
                  <ArrowRight className="size-3.5" />
                </>
              )}

            </Link>

          </Button>

        </div>

      </div>

      {/* ACTIVITY TABS */}

      <div
        role="group"
        aria-label="HR activity views"
        className="flex min-w-0 items-center gap-4 overflow-x-auto border-b border-[#e4e7ec]"
      >

        {ACTIVITY_VIEWS.map((view) => {
          const Icon = view.icon;

          const isActive =
            activeView === view.id;

          return (
            <button
              key={view.id}
              type="button"
              aria-pressed={isActive}
              data-active={isActive}
              onClick={() =>
                changeView(view.id)
              }
              className={`${styles.tabButton} flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap px-1 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-[#438b88]`}
            >

              <Icon
                className="size-3.5"
                strokeWidth={1.8}
              />

              {view.label}

              {view.id === "pending" && (
                <span className="rounded-md bg-[#eef0f5] px-1.5 py-0.5 text-[10px] font-semibold text-[#282c52] tabular-nums">
                  {pending.length}
                </span>
              )}

              {view.id === "leave-approvals" && (
                <span className="rounded-md bg-[#eef0f5] px-1.5 py-0.5 text-[10px] font-semibold text-[#282c52] tabular-nums">
                  {leaveApprovals.length}
                </span>
              )}

            </button>
          );
        })}

      </div>

      {/* TABLE CONTENT */}

      <div
        key={`${activeView}-${route}`}
        tabIndex={0}
        className={`${styles.tabContent} min-w-0 overflow-x-auto`}
      >

        {/* MY APPROVALS */}

        {activeView === "pending" && (
          pending.length === 0 ? (
            <EmptyState message="No requisitions awaiting your approval." />
          ) : (
            <Table
              className={`${styles.compactTable} min-w-[620px]`}
            >

              <HeaderRow
                columns={[
                  "Position / Requisition",
                  "Route",
                  "Res.",
                  "Funding",
                  "Waiting",
                  "",
                ]}
              />

              <TableBody>

                {pending
                  .slice(0, MAX_ROWS)
                  .map((request) => {
                    const isExpanded =
                      expandedId === request.id;

                    const overdue =
                      request.waitingHours >
                      request.slaHours;

                    return (
                      <Fragment key={request.id}>

                        <TableRow>

                          <TableCell>

                            <RecordTitle
                              title={
                                request.position
                              }
                              subtitle={
                                request.id
                              }
                            />

                          </TableCell>

                          <TableCell className="whitespace-nowrap">

                            {HR_ROUTE_LABELS[
                              request.route
                            ]}

                          </TableCell>

                          <TableCell>

                            <span className="font-semibold tabular-nums">
                              {request.resources}
                            </span>

                          </TableCell>

                          <TableCell>

                            <span
                              className={`inline-flex whitespace-nowrap rounded-md px-2 py-1 text-[10px] font-medium ${
                                request.funding ===
                                "Budgeted"
                                  ? "bg-[#f0f2f6] text-[#46536b]"
                                  : "bg-[#faf0df] text-[#956017]"
                              }`}
                            >
                              {request.funding}
                            </span>

                          </TableCell>

                          <TableCell className="whitespace-nowrap">

                            <span
                              className={
                                overdue
                                  ? styles.red
                                  : styles.muted
                              }
                            >
                              {formatHRWaitingTime(
                                request.waitingHours,
                              )}
                            </span>

                          </TableCell>

                          <TableCell className="text-right">

                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              aria-expanded={
                                isExpanded
                              }
                              aria-controls={`review-${request.id}`}
                              onClick={() =>
                                setExpandedId(
                                  isExpanded
                                    ? null
                                    : request.id,
                                )
                              }
                              className="h-7 gap-1 rounded-md border-[#dfe3e9] bg-white px-2 text-[11px] text-[#282c52] shadow-none hover:bg-[#eef0f5] hover:text-[#282c52]"
                            >

                              Review

                              <ChevronDown
                                data-open={
                                  isExpanded
                                }
                                className={`${styles.reviewChevron} size-3`}
                              />

                            </Button>

                          </TableCell>

                        </TableRow>

                        {/* ANIMATED REVIEW PANEL */}

                        <TableRow
                          style={{
                            borderBottom: 0,
                          }}
                        >

                          <TableCell
                            colSpan={6}
                            style={{
                              padding: 0,
                              border: 0,
                            }}
                          >

                            <div
                              id={`review-${request.id}`}
                              aria-hidden={
                                !isExpanded
                              }
                              data-open={
                                isExpanded
                              }
                              className={
                                styles.reviewPanel
                              }
                            >

                              <div
                                className={
                                  styles.reviewInner
                                }
                              >

                                <div className="m-2 rounded-lg border border-[#e1e5eb] bg-[#f5f7fa] p-3">

                                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">

                                    {[
                                      {
                                        label:
                                          "Department",
                                        value:
                                          request.department,
                                      },
                                      {
                                        label:
                                          "Salary Grade",
                                        value:
                                          request.grade,
                                      },
                                      {
                                        label:
                                          "Engagement",
                                        value: `${request.durationMonths} months`,
                                      },
                                      {
                                        label:
                                          "Current Stage",
                                        value:
                                          request.currentStage,
                                      },
                                      {
                                        label:
                                          "Review SLA",
                                        value: `${request.slaHours} hours`,
                                      },
                                      {
                                        label:
                                          "Auto-Closure",
                                        value: `${request.autoCloseRemainingDays} days remaining`,
                                      },
                                    ].map((item) => (
                                      <div
                                        key={
                                          item.label
                                        }
                                      >

                                        <p
                                          className={
                                            styles.muted
                                          }
                                        >
                                          {item.label}
                                        </p>

                                        <p className="mt-0.5 text-xs font-semibold text-[#282c52]">
                                          {item.value}
                                        </p>

                                      </div>
                                    ))}

                                  </div>

                                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#dfe3e9] pt-2">

                                    <span
                                      className={
                                        styles.muted
                                      }
                                    >
                                      Review full details
                                      in the existing
                                      requisition module.
                                    </span>

                                    {isExpanded && (
                                      <Link
                                        href="/app/requests"
                                        className="inline-flex items-center gap-1 text-xs font-medium text-[#282c52] hover:underline"
                                      >
                                        Open Requisitions

                                        <ArrowRight className="size-3" />

                                      </Link>
                                    )}

                                  </div>

                                </div>

                              </div>

                            </div>

                          </TableCell>

                        </TableRow>

                      </Fragment>
                    );
                  })}

              </TableBody>

            </Table>
          )
        )}

        {/* SENT BACK */}

        {activeView === "returned" && (
          returned.length === 0 ? (
            <EmptyState message="No returned requisitions for this route." />
          ) : (
            <Table
              className={`${styles.compactTable} min-w-[440px]`}
            >

              <HeaderRow
                columns={[
                  "Position / Requisition",
                  "Return Reason",
                  "Status",
                ]}
              />

              <TableBody>

                {returned
                  .slice(0, MAX_ROWS)
                  .map((request) => (
                    <TableRow key={request.id}>

                      <TableCell>

                        <RecordTitle
                          title={
                            request.position
                          }
                          subtitle={
                            request.id
                          }
                        />

                      </TableCell>

                      <TableCell>

                        <span
                          className={
                            styles.muted
                          }
                        >
                          {request.reason}
                        </span>

                      </TableCell>

                      <TableCell>

                        <StatusText status="Awaiting requester" />

                      </TableCell>

                    </TableRow>
                  ))}

              </TableBody>

            </Table>
          )
        )}

        {/* DECISION HISTORY */}

        {activeView === "history" && (
          decisions.length === 0 ? (
            <EmptyState message="No HR decisions recorded for this route." />
          ) : (
            <Table
              className={`${styles.compactTable} min-w-[420px]`}
            >

              <HeaderRow
                columns={[
                  "Position / Requisition",
                  "Decision Date",
                  "HR Decision",
                ]}
              />

              <TableBody>

                {decisions
                  .slice(0, MAX_ROWS)
                  .map((request) => (
                    <TableRow key={request.id}>

                      <TableCell>

                        <RecordTitle
                          title={
                            request.position
                          }
                          subtitle={
                            request.requisitionId
                          }
                        />

                      </TableCell>

                      <TableCell className="whitespace-nowrap">

                        <span
                          className={
                            styles.muted
                          }
                        >
                          {request.decisionDate}
                        </span>

                      </TableCell>

                      <TableCell>

                        <StatusText
                          status={
                            request.decision
                          }
                        />

                      </TableCell>

                    </TableRow>
                  ))}

              </TableBody>

            </Table>
          )
        )}

        {/* LEAVE APPROVALS */}

        {activeView ===
          "leave-approvals" && (
          leaveApprovals.length === 0 ? (
            <EmptyState message="No leave requests awaiting your approval." />
          ) : (
            <Table
              className={`${styles.compactTable} min-w-[440px]`}
            >

              <HeaderRow
                columns={[
                  "Employee",
                  "Leave Type",
                  "Dates",
                  "Status",
                ]}
              />

              <TableBody>

                {leaveApprovals
                  .slice(0, MAX_ROWS)
                  .map((request) => (
                    <TableRow key={request.id}>

                      <TableCell>

                        <RecordTitle
                          title={
                            request.employeeName
                          }
                          subtitle={
                            request.employeeId
                          }
                        />

                      </TableCell>

                      <TableCell>
                        {request.leaveType}
                      </TableCell>

                      <TableCell className="whitespace-nowrap">
                        {request.dates}
                      </TableCell>

                      <TableCell>

                        <StatusText
                          status={
                            request.status
                          }
                        />

                      </TableCell>

                    </TableRow>
                  ))}

              </TableBody>

            </Table>
          )
        )}

        {/* MY LEAVE */}

        {activeView === "leave" && (
          myLeaves.length === 0 ? (
            <EmptyState message="No personal leave records available." />
          ) : (
            <Table
              className={`${styles.compactTable} min-w-[380px]`}
            >

              <HeaderRow
                columns={[
                  "Leave Type",
                  "Dates",
                  "Duration",
                  "Status",
                ]}
              />

              <TableBody>

                {myLeaves
                  .slice(0, MAX_ROWS)
                  .map((request) => (
                    <TableRow key={request.id}>

                      <TableCell>

                        <div className="flex items-center gap-2">

                          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-[#e8f3f1] text-[#357e80]">

                            <CalendarDays className="size-3.5" />

                          </span>

                          <span className="whitespace-nowrap font-medium">
                            {request.leaveType}
                          </span>

                        </div>

                      </TableCell>

                      <TableCell className="whitespace-nowrap">
                        {request.dates}
                      </TableCell>

                      <TableCell className="whitespace-nowrap">
                        {request.duration}
                      </TableCell>

                      <TableCell>

                        <StatusText
                          status={
                            request.status
                          }
                        />

                      </TableCell>

                    </TableRow>
                  ))}

              </TableBody>

            </Table>
          )
        )}

      </div>

      {/* COMPACT TABLE FOOTER */}

      <div className="flex items-center justify-between gap-3 pt-1">

        <p className={styles.muted}>

          Showing{" "}
          {Math.min(
            MAX_ROWS,
            totalRecords,
          )}{" "}
          of {totalRecords} records

        </p>

        <span className={styles.muted}>
          Demo data
        </span>

      </div>

    </Card>
  );
}