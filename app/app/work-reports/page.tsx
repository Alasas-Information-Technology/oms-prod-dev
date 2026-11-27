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

import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";

import {
  DataTable,
  type ColumnDef,
} from "@/components/shared/DataTable";

import { SimpleKpiCard } from "@/components/budget/SimpleKpiCard";

import { PageBarBreadcrumbs } from
  "@/components/ui/layouts/page-bar-context";

import { useAuth } from "@/context/AuthContext";

import { useOutsourcedTeamPreview } from
  "@/hooks/use-outsourced-team-preview";

import {
  currentDubaiMonth,
  monthsEnding,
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
    .map(part => part[0])
    .join("")
    .toUpperCase();
}

export default function OutsourcedTeamPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  const [month, setMonth] = useState(currentDubaiMonth);

  const {
    state,
    employees,
    overview,
    busy,
    error,
    ready,
    reload,
  } = useOutsourcedTeamPreview(undefined, month);

  const [tab, setTab] = useState("team");

  const [
    correctionFilter,
    setCorrectionFilter,
  ] = useState("pending");

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);

    const requestedTab = query.get("tab");
    const requestedMonth = query.get("month");

    if (
      requestedMonth &&
      /^\d{4}-(0[1-9]|1[0-2])$/.test(requestedMonth)
    ) {
      setMonth(requestedMonth);
    }

    if (
      requestedTab === "attendance" ||
      requestedTab === "leave"
    ) {
      setTab(requestedTab);
    }
  }, []);

  const teamStats = useMemo(() => {
    const k = overview?.kpis;

    return [
      {
        title: "Attendance",
        value:
          k?.attendancePercentage == null
            ? "—"
            : `${k.attendancePercentage}%`,
        description: "Confirmed scheduled days required",
        color: "blue",
      },
      {
        title: "Hours clocked",
        value: k?.hoursClocked.toFixed(1) ?? "—",
        description: "Across the team",
        color: "teal",
      },
      {
        title: "Hours a day worked",
        value: k?.hoursPerDay.toFixed(1) ?? "—",
        description: "Standard is 8.0",
        color: "indigo",
      },
      {
        title: "Short-hour days",
        value: k?.shortHourDays ?? "—",
        description: "Less than 8 hours",
        color: "amber",
      },
      {
        title: "Daily reports submitted",
        value: k?.dailyReportsSubmitted ?? "—",
        description: "Submitted reports",
        color: "emerald",
      },
      {
        title: "Average rating to date",
        value: k?.averageRatingToDate?.toFixed(2) ?? "—",
        description: "Out of 5",
        color: "blue",
      },
    ];
  }, [overview]);

  const employeeColumns = useMemo<ColumnDef<Employee>[]>(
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
                {employee.code}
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
            {employee.daysWorked}
            {employee.workingDays == null
              ? ""
              : ` of ${employee.workingDays}`}
          </span>
        ),
      },
      {
        key: "leaves",
        header: "Leaves Taken",
        width: "9%",
        align: "center",

        render: (_, employee) => (
          <span>{employee.leavesTaken}</span>
        ),
      },
      {
        key: "hours",
        header: "Total Hours Clocked",
        width: "12%",
        align: "center",

        render: (_, employee) => (
          <span className="font-semibold">
            {employee.totalHours.toFixed(1)}
          </span>
        ),
      },
      {
        key: "reports",
        header: "Work Reports",
        width: "9%",
        align: "center",

        render: (_, employee) => (
          <span>
            {employee.workReportsSubmitted}/{employee.daysWorked}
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
            {averageRating(employee)?.toFixed(2) ?? "—"}
          </span>
        ),
      },
    ],
    [],
  );

  const correctionColumns = useMemo<
    ColumnDef<AttendanceCorrection>[]
  >(
    () => [
      {
        key: "employee",
        header: "Employee",
        width: "15%",

        render: (_, correction) => (
          <span className="font-semibold">
            {correction.employeeName}
          </span>
        ),
      },
      {
        key: "date",
        header: "Date",
        width: "12%",

        render: (_, correction) =>
          fullDate(correction.reportId.split(":")[1]),
      },
      {
        key: "field",
        header: "Punch",
        width: "10%",

        render: () => "Clock In / Out",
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

          const inTeam = employees.some(
            employee =>
              employee.id.toLowerCase() === employeeId.toLowerCase(),
          );

          if (!inTeam) {
            return (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  router.push("/app/attendance/approvals")
                }
              >
                Attendance Inbox
              </Button>
            );
          }

          return (
            <Button
              size="sm"
              onClick={() =>
                router.push(
                  `/app/work-reports/${encodeURIComponent(employeeId)}?day=${encodeURIComponent(date)}&from=attendance`,
                )
              }
            >
              Review
            </Button>
          );
        },
      },
    ],
    [router, employees],
  );

  const leaveColumns = useMemo<ColumnDef<LeaveRequest>[]>(
    () => [
      {
        key: "employeeName",
        header: "Employee",
        sortable: true,
      },
      {
        key: "type",
        header: "Leave Type",
        sortable: true,
      },
      {
        key: "dates",
        header: "Approved Dates",
      },
      {
        key: "monthUnits",
        header: "Approved Units This Month",
      },
      {
        key: "approvedOn",
        header: "Final Approval Date",
      },
      {
        key: "status",
        header: "Status",

        render: (_, leave) => (
          <span className="font-medium text-emerald-600">
            {leave.status}
          </span>
        ),
      },
    ],
    [],
  );

  const pendingCorrections =
    state.corrections.filter(
      item => item.status === "pending",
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
            Manager Approval and Reporting Hub ·{" "}
            {monthsEnding(month).at(-1)?.label}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            aria-label="Report month"
            type="month"
            value={month}
            max={currentDubaiMonth()}
            onChange={event => {
              if (event.target.value) {
                setMonth(event.target.value);
              }
            }}
            className="rounded-md border bg-background px-2 py-1 text-sm"
          />

          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => void reload()}
          >
            <RotateCcw className="mr-2 size-4" />
            Refresh
          </Button>
        </div>
      </div>

      {isLoading || !ready ? (
        <p className="text-muted-foreground">
          Loading team records...
        </p>
      ) : !canViewOutsourcedTeam(user) ? (
        <Card surface="bordered" className="gap-2">
          <h2 className="font-semibold">
            Manager access required
          </h2>

          <p className="text-sm text-muted-foreground">
            Only authorised managers and administrators
            can access this module.
          </p>
        </Card>
      ) : error ? (
        <Card surface="bordered">
          <p className="text-rose-600">{error}</p>
          <Button onClick={() => void reload()}>
            Retry
          </Button>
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
              Approved Leave
            </TabsTrigger>
          </TabsList>

          <TabsContent value="team" className="space-y-6">
            <section className="space-y-3">
              <h2 className="font-semibold">
                Team KPIs
              </h2>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-4 2xl:grid-cols-6">
                {teamStats.map(kpi => (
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
                  Click an employee row to view their daily
                  reports and manager decisions.
                </p>
              </div>

              <DataTable<Employee>
                data={employees}
                columns={employeeColumns}
                keyField="id"
                pageSize={20}
                hidePagination
                enableSearch
                searchPlaceholder="Search employees, titles or vendors..."
                globalFilterFields={[
                  "code",
                  "name",
                  "title",
                  "vendor",
                  "department",
                ]}
                onRowClick={employee =>
                  router.push(
                    `/app/work-reports/${encodeURIComponent(employee.id)}?month=${encodeURIComponent(month)}`,
                  )
                }
              />
            </section>
          </TabsContent>

          <TabsContent value="attendance" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">
                  Attendance Correction Requests
                </h2>

                <p className="text-xs text-muted-foreground">
                  Review opens the same daily approval drawer
                  used in Employee Details.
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
                  onClick={() => setCorrectionFilter("pending")}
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
                  onClick={() => setCorrectionFilter("all")}
                >
                  All
                </Button>
              </div>
            </div>

            <DataTable<AttendanceCorrection>
              data={state.corrections.filter(
                item =>
                  correctionFilter === "all" ||
                  item.status === "pending",
              )}
              columns={correctionColumns}
              keyField="id"
              pageSize={10}
              emptyMessage="No attendance corrections in this filter."
            />
          </TabsContent>

          <TabsContent value="leave" className="space-y-3">
            <div>
              <h2 className="font-semibold">
                Approved Leave
              </h2>

              <p className="text-xs text-muted-foreground">
                Read-only final approvals from Leave Management
                for the selected month. Pending, rejected and
                cancelled requests are not included.
              </p>
            </div>

            <DataTable<LeaveRequest>
              data={state.leaves}
              columns={leaveColumns}
              keyField="id"
              pageSize={10}
              emptyMessage="No finally approved leave for this month."
            />
          </TabsContent>
        </Tabs>
      )}

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <Clock3 className="size-3" />
        Live OMS records. Leave approvals are managed in Leave Management.
      </p>
    </div>
  );
}