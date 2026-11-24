
"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import { useRouter } from "next/navigation";
import { Clock3, RotateCcw } from "lucide-react";

import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";

import { Textarea } from "@/components/ui/textarea";

import {
  DataTable,
  type ColumnDef,
} from "@/components/shared/DataTable";

import { SimpleKpiCard } from "@/components/budget/SimpleKpiCard";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

import { toast } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";

import { useOutsourcedTeamPreview } from "@/hooks/use-outsourced-team-preview";

import {
  EMPLOYEES,
  averageRating,
  canViewOutsourcedTeam,
  fullDate,
  type AttendanceCorrection,
  type Employee,
  type LeaveRequest,
} from "@/lib/outsourced-team-preview";

function initials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function OutsourcedTeamPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  const {
    state,
    reports,
    ready,
    decideLeave,
    resetPreview,
  } = useOutsourcedTeamPreview();

  const [tab, setTab] = useState("team");

  const [correctionFilter, setCorrectionFilter] =
    useState("pending");

  const [leaveFilter, setLeaveFilter] =
    useState("pending");

  const [rejectLeaveId, setRejectLeaveId] =
    useState<string | null>(null);

  const [rejectReason, setRejectReason] =
    useState("");

  useEffect(() => {
    const requestedTab = new URLSearchParams(
      window.location.search,
    ).get("tab");

    if (
      requestedTab === "attendance" ||
      requestedTab === "leave"
    ) {
      setTab(requestedTab);
    }
  }, []);

  const teamStats = useMemo(() => {
    const working = EMPLOYEES.reduce(
      (sum, employee) =>
        sum + employee.workingDays,
      0,
    );

    const worked = EMPLOYEES.reduce(
      (sum, employee) =>
        sum + employee.daysWorked,
      0,
    );

    const totalMinutes = reports.reduce(
      (sum, report) =>
        sum + (report.minutes ?? 0),
      0,
    );

    const waitingLeaves = state.leaves.filter(
      (leave) => leave.status === "pending",
    ).length;

    const average = EMPLOYEES.length
      ? EMPLOYEES.reduce(
          (sum, employee) =>
            sum + averageRating(employee, state),
          0,
        ) / EMPLOYEES.length
      : 0;

    return [
      {
        title: "Attendance",
        value: `${
          working
            ? Math.round(
                (worked / working) * 100,
              )
            : 0
        }%`,
        description: "Days worked of scheduled",
        color: "blue",
      },
      {
        title: "Hours clocked",
        value: (totalMinutes / 60).toFixed(1),
        description: "Across the team",
        color: "teal",
      },
      {
        title: "Hours a day worked",
        value: worked
          ? (totalMinutes / 60 / worked).toFixed(1)
          : "0.0",
        description: "Standard is 8.0",
        color: "indigo",
      },
      {
        title: "Short-hour days",
        value: reports.filter(
          (report) => report.isShort,
        ).length,
        description: "Less than 8 hours",
        color: "amber",
      },
      {
        title: "Leave requests waiting",
        value: waitingLeaves,
        description: "Awaiting your review",
        color: "purple",
      },
      {
        title: "Daily reports submitted",
        value: `${
          worked
            ? Math.round(
                (reports.length / worked) * 100,
              )
            : 0
        }%`,
        description: `${reports.length} of ${worked} due`,
        color: "emerald",
      },
      {
        title: "Average rating to date",
        value: average.toFixed(2),
        description: "Out of 5",
        color: "blue",
      },
    ];
  }, [reports, state]);

  const employeeColumns = useMemo<
    ColumnDef<Employee>[]
  >(
    () => [
      {
        key: "name",
        header: "Employee Name",
        sortable: true,
        width: "17%",
        render: (_, employee) => (
          <div className="flex min-w-[160px] items-center gap-3">
            <Avatar className="size-9">
              <AvatarFallback className="bg-blue-50 text-xs font-semibold text-blue-700">
                {initials(employee.name)}
              </AvatarFallback>
            </Avatar>

            <div>
              <p className="font-semibold text-foreground">
                {employee.name}
              </p>
              <p className="text-xs text-muted-foreground">
                {employee.id}
              </p>
            </div>
          </div>
        ),
      },
      {
        key: "title",
        header: "Employee Title",
        sortable: true,
        width: "14%",
      },
      {
        key: "vendor",
        header: "Vendor Name",
        sortable: true,
        width: "17%",
      },
      {
        key: "daysWorked",
        header: "Days Worked",
        sortable: true,
        width: "10%",
        align: "center",
        render: (_, employee) => (
          <span>
            {employee.daysWorked} of{" "}
            {employee.workingDays}
          </span>
        ),
      },
      {
        key: "leaves",
        header: "Leaves Taken",
        width: "9%",
        align: "center",
        render: (_, employee) => (
          <span
            title={`${employee.annualLeave} annual, ${employee.sickLeave} sick`}
          >
            {employee.annualLeave +
              employee.sickLeave}
          </span>
        ),
      },
      {
        key: "hours",
        header: "Total Hours Clocked",
        width: "12%",
        align: "center",
        render: (_, employee) => {
          const total = reports
            .filter(
              (report) =>
                report.employeeId === employee.id,
            )
            .reduce(
              (sum, report) =>
                sum + (report.minutes ?? 0),
              0,
            );

          return (
            <span className="font-semibold">
              {(total / 60).toFixed(1)}
            </span>
          );
        },
      },
      {
        key: "reports",
        header: "Work Reports",
        width: "9%",
        align: "center",
        render: (_, employee) => (
          <span>
            {
              reports.filter(
                (report) =>
                  report.employeeId === employee.id,
              ).length
            }
            /{employee.daysWorked}
          </span>
        ),
      },
      {
        key: "rating",
        header: "Average Rating to Date",
        width: "12%",
        align: "center",
        render: (_, employee) => (
          <span className="font-semibold">
            {averageRating(
              employee,
              state,
            ).toFixed(2)}
          </span>
        ),
      },
    ],
    [reports, state],
  );

  const correctionColumns = useMemo<
    ColumnDef<AttendanceCorrection>[]
  >(
    () => [
      {
        key: "employee",
        header: "Employee",
        width: "15%",
        render: (_, correction) => {
          const employee = EMPLOYEES.find(
            (item) =>
              item.id ===
              correction.reportId.split(":")[0],
          );

          return (
            <span className="font-semibold">
              {employee?.name ?? "—"}
            </span>
          );
        },
      },
      {
        key: "date",
        header: "Date",
        width: "12%",
        render: (_, correction) =>
          fullDate(
            correction.reportId.split(":")[1],
          ),
      },
      {
        key: "field",
        header: "Punch",
        width: "10%",
        render: (_, correction) =>
          correction.field === "clockIn"
            ? "Clock In"
            : "Clock Out",
      },
      {
        key: "original",
        header: "Original",
        width: "12%",
        render: (_, correction) =>
          correction.original ?? "Missing",
      },
      {
        key: "requested",
        header: "Requested",
        width: "12%",
      },
      {
        key: "reason",
        header: "Employee Reason",
        width: "22%",
        render: (_, correction) => (
          <span className="line-clamp-2 max-w-[260px]">
            {correction.reason}
          </span>
        ),
      },
      {
        key: "status",
        header: "Status",
        width: "9%",
        render: (_, correction) => (
          <span
            className={
              correction.status === "pending"
                ? "text-amber-700"
                : correction.status === "approved"
                  ? "text-emerald-600"
                  : "text-muted-foreground"
            }
          >
            {correction.status}
          </span>
        ),
      },
      {
        key: "review",
        header: "Action",
        width: "8%",
        render: (_, correction) => {
          const [employeeId, date] =
            correction.reportId.split(":");

          return (
            <Button
              size="sm"
              onClick={() =>
                router.push(
                  `/app/work-reports/${encodeURIComponent(
                    employeeId,
                  )}?day=${encodeURIComponent(
                    date,
                  )}&from=attendance`,
                )
              }
            >
              Review
            </Button>
          );
        },
      },
    ],
    [router],
  );

  const leaveColumns = useMemo<
    ColumnDef<LeaveRequest>[]
  >(
    () => [
      {
        key: "employee",
        header: "Employee",
        width: "19%",
        render: (_, leave) => (
          <span className="font-semibold">
            {EMPLOYEES.find(
              (employee) =>
                employee.id === leave.employeeId,
            )?.name ?? "—"}
          </span>
        ),
      },
      {
        key: "type",
        header: "Leave Type",
        width: "15%",
      },
      {
        key: "dates",
        header: "Requested Dates",
        width: "19%",
      },
      {
        key: "reason",
        header: "Employee Reason",
        width: "24%",
      },
      {
        key: "status",
        header: "Status",
        width: "10%",
        render: (_, leave) => (
          <span
            className={
              leave.status === "pending"
                ? "text-amber-700"
                : leave.status === "approved"
                  ? "text-emerald-600"
                  : "text-muted-foreground"
            }
          >
            {leave.status}
          </span>
        ),
      },
      {
        key: "action",
        header: "Action",
        width: "13%",
        render: (_, leave) =>
          leave.status === "pending" ? (
            <div className="flex gap-1">
              <Button
                size="sm"
                onClick={() => {
                  decideLeave(
                    leave.id,
                    "approved",
                    "",
                  );

                  toast.success(
                    "Leave approved in preview.",
                  );
                }}
              >
                Approve
              </Button>

              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setRejectLeaveId(leave.id);
                  setRejectReason("");
                }}
              >
                Reject
              </Button>
            </div>
          ) : (
            <span className="text-muted-foreground">
              Reviewed
            </span>
          ),
      },
    ],
    [decideLeave],
  );

  const pendingCorrections =
    state.corrections.filter(
      (item) => item.status === "pending",
    ).length;

  const pendingLeaves =
    state.leaves.filter(
      (item) => item.status === "pending",
    ).length;

  return (
    <div className="w-full min-w-0 space-y-6 px-4 py-5 pb-10 sm:px-6">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Outsourced Team",
            isCurrent: true,
          },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#252d55] dark:text-foreground">
            Outsourced Team
          </h1>

          <p className="text-sm text-muted-foreground">
            Manager Approval and Reporting Hub ·
            November 2026
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            resetPreview();

            toast.success(
              "Sample approval data reset.",
            );
          }}
        >
          <RotateCcw className="mr-2 size-4" />
          Reset Preview
        </Button>
      </div>

      {isLoading || !ready ? (
        <p className="text-muted-foreground">
          Loading preview...
        </p>
      ) : !canViewOutsourcedTeam(user) ? (
        <Card
          surface="bordered"
          className="gap-2"
        >
          <h2 className="font-semibold">
            Manager access required
          </h2>

          <p className="text-sm text-muted-foreground">
            Only authorised managers and
            administrators can use this preview.
          </p>
        </Card>
      ) : (
        <Tabs
          value={tab}
          onValueChange={setTab}
          className="w-full space-y-4"
        >
          <TabsList className="w-full">
            <TabsTrigger value="team">
              Team Overview
            </TabsTrigger>

            <TabsTrigger value="attendance">
              Attendance Corrections{" "}
              {pendingCorrections > 0
                ? `(${pendingCorrections})`
                : ""}
            </TabsTrigger>

            <TabsTrigger value="leave">
              Leave Requests{" "}
              {pendingLeaves > 0
                ? `(${pendingLeaves})`
                : ""}
            </TabsTrigger>
          </TabsList>

          <TabsContent
            value="team"
            className="space-y-6"
          >
            <section className="space-y-3">
              <h2 className="font-semibold">
                Team KPIs
              </h2>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-4 2xl:grid-cols-7">
                {teamStats.map((kpi) => (
                  <SimpleKpiCard
                    key={kpi.title}
                    {...kpi}
                    showIcon={false}
                    compact
                  />
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <div>
                <h2 className="font-semibold">
                  Team Members
                </h2>

                <p className="text-xs text-muted-foreground">
                  Click an employee row to view
                  their daily reports and manager
                  decisions.
                </p>
              </div>

              <DataTable<Employee>
                data={EMPLOYEES}
                columns={employeeColumns}
                keyField="id"
                pageSize={20}
                hidePagination
                enableSearch
                searchPlaceholder="Search employees, titles or vendors..."
                globalFilterFields={[
                  "id",
                  "name",
                  "title",
                  "vendor",
                  "department",
                ]}
                onRowClick={(employee) =>
                  router.push(
                    `/app/work-reports/${encodeURIComponent(
                      employee.id,
                    )}`,
                  )
                }
              />
            </section>
          </TabsContent>

          <TabsContent
            value="attendance"
            className="space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">
                  Attendance Correction Requests
                </h2>

                <p className="text-xs text-muted-foreground">
                  Review opens the same daily approval
                  drawer used in Employee Details.
                </p>
              </div>

              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={
                    correctionFilter === "pending"
                      ? "default"
                      : "outline"
                  }
                  onClick={() =>
                    setCorrectionFilter("pending")
                  }
                >
                  Pending
                </Button>

                <Button
                  size="sm"
                  variant={
                    correctionFilter === "all"
                      ? "default"
                      : "outline"
                  }
                  onClick={() =>
                    setCorrectionFilter("all")
                  }
                >
                  All
                </Button>
              </div>
            </div>

            <DataTable<AttendanceCorrection>
              data={state.corrections.filter(
                (item) =>
                  correctionFilter === "all" ||
                  item.status === "pending",
              )}
              columns={correctionColumns}
              keyField="id"
              pageSize={10}
              emptyMessage="No attendance corrections in this filter."
            />
          </TabsContent>

          <TabsContent
            value="leave"
            className="space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">
                  Leave Requests
                </h2>

                <p className="text-xs text-muted-foreground">
                  Review leave independently of
                  daily work reports.
                </p>
              </div>

              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={
                    leaveFilter === "pending"
                      ? "default"
                      : "outline"
                  }
                  onClick={() =>
                    setLeaveFilter("pending")
                  }
                >
                  Pending
                </Button>

                <Button
                  size="sm"
                  variant={
                    leaveFilter === "all"
                      ? "default"
                      : "outline"
                  }
                  onClick={() =>
                    setLeaveFilter("all")
                  }
                >
                  All
                </Button>
              </div>
            </div>

            <DataTable<LeaveRequest>
              data={state.leaves.filter(
                (item) =>
                  leaveFilter === "all" ||
                  item.status === "pending",
              )}
              columns={leaveColumns}
              keyField="id"
              pageSize={10}
              emptyMessage="No leave requests in this filter."
            />

            {rejectLeaveId && (
              <Card
                surface="bordered"
                className="max-w-xl gap-3"
              >
                <h3 className="font-semibold">
                  Reject Leave Request
                </h3>

                <Label>
                  Manager Remarks *
                </Label>

                <Textarea
                  rows={3}
                  value={rejectReason}
                  onChange={(event) =>
                    setRejectReason(
                      event.target.value,
                    )
                  }
                  placeholder="Explain why the leave request is rejected..."
                />

                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setRejectLeaveId(null);
                      setRejectReason("");
                    }}
                  >
                    Cancel
                  </Button>

                  <Button
                    disabled={!rejectReason.trim()}
                    onClick={() => {
                      decideLeave(
                        rejectLeaveId,
                        "rejected",
                        rejectReason,
                      );

                      setRejectLeaveId(null);
                      setRejectReason("");

                      toast.success(
                        "Leave rejected in preview.",
                      );
                    }}
                  >
                    Confirm Rejection
                  </Button>
                </div>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      )}

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <Clock3 className="size-3" />
        Fictional data and browser-session approvals.
        No API or SQL changes.
      </p>
    </div>
  );
}
