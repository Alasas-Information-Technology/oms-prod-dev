
"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/context/AuthContext";

import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar";

import { Card } from "@/components/ui/card";

import { SimpleKpiCard } from "@/components/budget/SimpleKpiCard";

import {
  DataTable,
  type ColumnDef,
} from "@/components/shared/DataTable";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

import {
  OUTSOURCED_EMPLOYEES,
  canViewOutsourcedTeam,
  getEmployeeSummary,
  isShortDay,
  type OutsourcedEmployee,
} from "@/lib/outsourced-team-preview";

import { useOutsourcedTeamPreview } from "@/hooks/use-outsourced-team-preview";

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

export default function OutsourcedTeamPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  const {
    reviews,
    ratings,
    ready,
  } = useOutsourcedTeamPreview();

  const teamKpis = useMemo(() => {
    const summaries = OUTSOURCED_EMPLOYEES.map(
      (employee) =>
        getEmployeeSummary(employee, reviews, ratings),
    );

    const sum = (values: number[]) =>
      values.reduce((total, value) => total + value, 0);

    const hours = sum(
      summaries.map((summary) => summary.hours),
    );

    const daysWorked = sum(
      OUTSOURCED_EMPLOYEES.map(
        (employee) => employee.daysWorked,
      ),
    );

    const workingDays = sum(
      OUTSOURCED_EMPLOYEES.map(
        (employee) => employee.workingDays,
      ),
    );

    const shortDays = sum(
      summaries.map((summary) => summary.shortDays),
    );

    const shortDaysWaiting = sum(
      summaries.map((summary) =>
        summary.reports.filter(
          (row) =>
            isShortDay(row) &&
            !reviews[row.key],
        ).length,
      ),
    );

    const leaveWaiting = sum(
      OUTSOURCED_EMPLOYEES.map(
        (employee) => employee.leaveRequestsWaiting,
      ),
    );

    const reportsSubmitted = sum(
      summaries.map((summary) => summary.submitted),
    );

    const ratingsTotal = sum(
      summaries.map(
        (summary) => summary.averageRating,
      ),
    );

    const averageRating = summaries.length
      ? ratingsTotal / summaries.length
      : 0;

    return [
      {
        title: "Attendance",
        value: `${workingDays
          ? Math.round((daysWorked / workingDays) * 100)
          : 0}%`,
        description: "Days worked of working days",
        color: "blue",
      },
      {
        title: "Hours clocked",
        value: hours.toFixed(1),
        description: "Across the team",
        color: "teal",
      },
      {
        title: "Hours a day worked",
        value: daysWorked
          ? (hours / daysWorked).toFixed(1)
          : "0.0",
        description: "Team average, standard is 8.0",
        color: "indigo",
      },
      {
        title: "Short-hour days",
        value: shortDays,
        description: `${shortDaysWaiting} awaiting a decision`,
        color: "amber",
      },
      {
        title: "Leave requests waiting",
        value: leaveWaiting,
        description: "Annual or sick leave to review",
        color: "purple",
      },
      {
        title: "Daily reports submitted",
        value: `${daysWorked
          ? Math.round((reportsSubmitted / daysWorked) * 100)
          : 0}%`,
        description: "Of the reports due",
        color: "emerald",
      },
      {
        title: "Average rating to date",
        value: averageRating.toFixed(2),
        description: "Team average, out of 5",
        color: "blue",
      },
    ];
  }, [reviews, ratings]);

  const columns = useMemo<
    ColumnDef<OutsourcedEmployee>[]
  >(
    () => [
      {
        key: "name",
        header: "Employee Name",
        sortable: true,
        width: "17%",
        render: (_, employee) => (
          <div className="flex min-w-[160px] items-center gap-3">
            <Avatar className="size-10">
              <AvatarFallback className="bg-blue-50 text-sm font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-200">
                {initials(employee.name)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0">
              <p className="font-semibold text-[#252d55] dark:text-foreground">
                {employee.name}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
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
        width: "15%",
        render: (_, employee) => (
          <span className="text-sm text-foreground">
            {employee.title}
          </span>
        ),
      },
      {
        key: "vendor",
        header: "Vendor Name",
        sortable: true,
        width: "17%",
        render: (_, employee) => (
          <span className="font-medium text-foreground">
            {employee.vendor}
          </span>
        ),
      },
      {
        key: "daysWorked",
        header: "Days Worked",
        sortable: true,
        width: "10%",
        align: "center",
        render: (_, employee) => (
          <div className="text-center">
            <p className="text-sm font-semibold text-foreground">
              {employee.daysWorked} of {employee.workingDays}
            </p>
          </div>
        ),
      },
      {
        key: "leavesTaken",
        header: "Leaves Taken",
        width: "10%",
        align: "center",
        render: (_, employee) => {
          const total =
            employee.annualLeave + employee.sickLeave;

          return (
            <div className="text-center">
              <p className="text-sm font-semibold text-foreground">
                {total}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {employee.annualLeave} annual ·{" "}
                {employee.sickLeave} sick
              </p>
            </div>
          );
        },
      },
      {
        key: "totalHours",
        header: "Total Hours Clocked",
        width: "11%",
        align: "center",
        render: (_, employee) => {
          const summary = getEmployeeSummary(
            employee,
            reviews,
            ratings,
          );

          return (
            <span className="text-sm font-semibold text-foreground">
              {summary.hours.toFixed(1)}
            </span>
          );
        },
      },
      {
        key: "workReports",
        header: "Work Reports",
        width: "9%",
        align: "center",
        render: (_, employee) => {
          const summary = getEmployeeSummary(
            employee,
            reviews,
            ratings,
          );

          return (
            <span className="text-sm font-semibold text-foreground">
              {summary.submitted}/{employee.daysWorked}
            </span>
          );
        },
      },
      {
        key: "averageRating",
        header: "Average Rating to Date",
        width: "11%",
        align: "center",
        render: (_, employee) => {
          const summary = getEmployeeSummary(
            employee,
            reviews,
            ratings,
          );

          return (
            <div className="text-center">
              <p className="text-sm font-semibold text-foreground">
                {summary.averageRating.toFixed(2)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Out of 5
              </p>
            </div>
          );
        },
      },
    ],
    [reviews, ratings],
  );

  const allowed = canViewOutsourcedTeam(user);

  return (
    <div className="min-h-full w-full min-w-0 bg-background pb-10">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Outsourced Team",
            isCurrent: true,
          },
        ]}
      />

      <div className="w-full space-y-6 px-4 py-5 sm:px-6">
        {isLoading || !ready ? (
          <p className="text-sm text-muted-foreground">
            Loading Outsourced Team...
          </p>
        ) : !allowed ? (
          <Card surface="bordered" className="p-6">
            <h1 className="text-lg font-semibold">
              Manager access required
            </h1>
            <p className="text-sm text-muted-foreground">
              This preview is available to managers,
              supervisors and authorised administrators.
            </p>
          </Card>
        ) : (
          <>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#252d55] dark:text-foreground">
                Outsourced Team
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Overview of your outsourced workforce
              </p>
            </div>

            <section className="space-y-3">
              <h2 className="text-base font-semibold text-foreground">
                Team KPIs
              </h2>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-4 2xl:grid-cols-7">
                {teamKpis.map((kpi) => (
                  <SimpleKpiCard
                    key={kpi.title}
                    title={kpi.title}
                    value={kpi.value}
                    description={kpi.description}
                    color={kpi.color}
                    showIcon={false}
                    compact
                    className="min-w-0"
                  />
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Team Members
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {OUTSOURCED_EMPLOYEES.length} employees ·
                    Click a row to see individual work reports
                  </p>
                </div>

                <p className="text-xs text-muted-foreground">
                  Frontend preview · Fictional data
                </p>
              </div>

              <DataTable<OutsourcedEmployee>
                columns={columns}
                data={OUTSOURCED_EMPLOYEES}
                keyField="id"
                pageSize={20}
                hidePagination
                enableSearch
                searchPlaceholder="Search employees, titles or vendors..."
                globalFilterFields={[
                  "name",
                  "id",
                  "title",
                  "department",
                  "vendor",
                ]}
                emptyMessage="No employees found."
                onRowClick={(employee) => {
                  router.push(
                    `/app/work-reports/${encodeURIComponent(
                      employee.id,
                    )}`,
                  );
                }}
              />
            </section>
          </>
        )}
      </div>
    </div>
  );
}
