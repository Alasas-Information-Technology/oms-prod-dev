
"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useParams,
  useRouter,
} from "next/navigation";

import {
  ArrowLeft,
  RotateCcw,
} from "lucide-react";

import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";

import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { Textarea } from "@/components/ui/textarea";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import {
  DataTable,
  type ColumnDef,
} from "@/components/shared/DataTable";

import { SimpleKpiCard } from "@/components/budget/SimpleKpiCard";

import { WorkReportDrawer } from "@/components/work-reports/WorkReportDrawer";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

import { toast } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";

import { useOutsourcedTeamPreview } from "@/hooks/use-outsourced-team-preview";

import {
  EMPLOYEES,
  MONTHS,
  averageRating,
  canViewOutsourcedTeam,
  currentDubaiMonth,
  fullDate,
  hoursLabel,
  monthRating,
  shortSummary,
  type ReportView,
} from "@/lib/outsourced-team-preview";

function initials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function OutsourcedEmployeePage() {
  const router = useRouter();

  const params = useParams<{
    employeeId: string;
  }>();

  const employee = EMPLOYEES.find(
    (item) => item.id === params.employeeId,
  );

  const { user, isLoading } = useAuth();

  const {
    state,
    reports,
    ready,
    decideCorrection,
    decideWork,
    acceptBulk,
    resubmitWork,
    saveRating,
    resetPreview,
  } = useOutsourcedTeamPreview();

  const [selectedKeys, setSelectedKeys] =
    useState<string[]>([]);

  const [activeReportId, setActiveReportId] =
    useState<string | null>(null);

  const [confirmBulk, setConfirmBulk] =
    useState(false);

  const [returnTab, setReturnTab] =
    useState("team");

  const [ratingMonth, setRatingMonth] =
    useState("2026-11");

  const [ratingValue, setRatingValue] =
    useState("");

  const [ratingComment, setRatingComment] =
    useState("");

  useEffect(() => {
    const query = new URLSearchParams(
      window.location.search,
    );

    const date = query.get("day");

    setReturnTab(
      query.get("from") === "attendance"
        ? "attendance"
        : "team",
    );

    setActiveReportId(
      date
        ? `${params.employeeId}:${date}`
        : null,
    );
  }, [params.employeeId]);

  const employeeReports = useMemo(
    () =>
      reports
        .filter(
          (report) =>
            report.employeeId === employee?.id,
        )
        .sort((a, b) =>
          b.date.localeCompare(a.date),
        ),
    [employee?.id, reports],
  );

  const activeReport =
    employeeReports.find(
      (report) => report.id === activeReportId,
    ) ?? null;

  const pendingBulkEligible =
    employeeReports.filter(
      (report) =>
        !report.isShort &&
        report.minutes !== null &&
        !report.hasPendingCorrection &&
        !report.decision,
    );

  const selectedEligible =
    pendingBulkEligible.filter((report) =>
      selectedKeys.includes(report.id),
    );

  const totalMinutes = employeeReports.reduce(
    (sum, report) =>
      sum + (report.minutes ?? 0),
    0,
  );

  const currentRating = employee
    ? monthRating(
        employee,
        ratingMonth,
        state,
      )
    : null;

  useEffect(() => {
    if (!employee) return;

    const saved =
      state.ratings[
        `${employee.id}:${ratingMonth}`
      ];

    setRatingValue(
      saved?.score.toString() ??
        (currentRating === null
          ? ""
          : String(currentRating)),
    );

    setRatingComment(
      saved?.comment ?? "",
    );
  }, [
    employee,
    ratingMonth,
    state.ratings,
    currentRating,
  ]);

  const columns = useMemo<
    ColumnDef<ReportView>[]
  >(
    () => [
      {
        key: "select",
        header: "Select",
        width: "5%",
        align: "center",
        render: (_, report) => (
          <div
            className="flex justify-center"
            onClick={(event) =>
              event.stopPropagation()
            }
            onKeyDown={(event) =>
              event.stopPropagation()
            }
          >
            <Checkbox
              aria-label={`Select ${fullDate(
                report.date,
              )}`}
              checked={selectedKeys.includes(
                report.id,
              )}
              disabled={
                !pendingBulkEligible.some(
                  (item) =>
                    item.id === report.id,
                )
              }
              onCheckedChange={(checked) =>
                setSelectedKeys((previous) =>
                  checked === true
                    ? [
                        ...new Set([
                          ...previous,
                          report.id,
                        ]),
                      ]
                    : previous.filter(
                        (id) => id !== report.id,
                      ),
                )
              }
            />
          </div>
        ),
      },
      {
        key: "date",
        header: "Date",
        width: "12%",
        sortable: true,
        render: (_, report) => (
          <span className="font-semibold">
            {fullDate(report.date)}
          </span>
        ),
      },
      {
        key: "clockIn",
        header: "Clock In",
        width: "11%",
        render: (_, report) =>
          report.clockIn ?? "Missing",
      },
      {
        key: "clockOut",
        header: "Clock Out",
        width: "11%",
        render: (_, report) =>
          report.clockOut ?? (
            <span className="text-rose-600">
              Missing
            </span>
          ),
      },
      {
        key: "hours",
        header: "Hours",
        width: "7%",
        align: "right",
        render: (_, report) =>
          hoursLabel(report.minutes),
      },
      {
        key: "flag",
        header: "Flag",
        width: "9%",
        render: (_, report) =>
          report.minutes === null ? (
            <span className="text-rose-600">
              Missing punch
            </span>
          ) : report.isShort ? (
            <span
              data-short-day="true"
              className="font-semibold text-amber-800"
            >
              Short day
            </span>
          ) : (
            <span className="text-muted-foreground">
              Normal
            </span>
          ),
      },
      {
        key: "attendance",
        header: "Attendance",
        width: "12%",
        render: (_, report) =>
          report.hasPendingCorrection ? (
            <span className="font-medium text-amber-700">
              Correction pending
            </span>
          ) : report.corrections.some(
              (item) =>
                item.status === "approved",
            ) ? (
            <span className="text-emerald-600">
              Corrected
            </span>
          ) : report.corrections.some(
              (item) =>
                item.status === "rejected",
            ) ? (
            "Correction rejected"
          ) : (
            "No correction"
          ),
      },
      {
        key: "summary",
        header: "Work Report",
        width: "23%",
        render: (_, report) => (
          <div className="min-w-[190px] space-y-1">
            <p className="text-sm">
              {shortSummary(report.summary)}
            </p>

            <button
              type="button"
              className="text-xs font-semibold text-blue-600 hover:underline"
              onClick={(event) => {
                event.stopPropagation();

                setActiveReportId(
                  report.id,
                );
              }}
            >
              View Full Summary
            </button>
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        width: "10%",
        render: (_, report) =>
          report.decision?.status === "accepted" ? (
            <span className="text-emerald-600">
              Accepted
            </span>
          ) : report.decision?.status === "inquiry" ? (
            <span className="text-blue-600">
              More Inquiry
            </span>
          ) : (
            <span className="text-amber-700">
              Pending
            </span>
          ),
      },
    ],
    [
      selectedKeys,
      pendingBulkEligible,
    ],
  );

  const monthHistory = useMemo(
    () =>
      MONTHS.map((month, index) => ({
        month: month.short,
        hours:
          index === 5
            ? totalMinutes / 60
            : [
                153.7,
                170.4,
                172.1,
                155.9,
                187.9,
              ][index] +
              (employee?.ratingOffset ?? 0) * 4,
        rating: employee
          ? monthRating(
              employee,
              month.value,
              state,
            )
          : null,
      })),
    [employee, state, totalMinutes],
  );

  const returnToTeam = () =>
    router.push(
      `/app/work-reports?tab=${returnTab}`,
    );

  return (
    <div className="w-full min-w-0 space-y-5 px-4 py-5 pb-10 sm:px-6">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Outsourced Team",
            href: "/app/work-reports",
          },
          {
            label: employee?.name ?? "Employee",
            isCurrent: true,
          },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={returnToTeam}
        >
          <ArrowLeft className="mr-2 size-4" />
          Back to Outsourced Team
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            resetPreview();
            setSelectedKeys([]);
            setActiveReportId(null);

            toast.success(
              "Preview reset.",
            );
          }}
        >
          <RotateCcw className="mr-2 size-4" />
          Reset Preview
        </Button>
      </div>

      {isLoading || !ready ? (
        <p className="text-muted-foreground">
          Loading employee details...
        </p>
      ) : !canViewOutsourcedTeam(user) ? (
        <Card surface="bordered">
          <h2 className="font-semibold">
            Manager access required
          </h2>
        </Card>
      ) : !employee ? (
        <Card surface="bordered">
          <h2 className="font-semibold">
            Employee not found
          </h2>
        </Card>
      ) : (
        <>
          <Card
            surface="bordered"
            className="space-y-4"
          >
            <div className="flex items-center gap-4">
              <Avatar className="size-16">
                <AvatarFallback className="bg-blue-50 text-xl font-bold text-blue-700">
                  {initials(employee.name)}
                </AvatarFallback>
              </Avatar>

              <div>
                <h1 className="text-xl font-bold text-[#252d55] dark:text-foreground">
                  {employee.name}
                </h1>

                <p className="text-sm text-muted-foreground">
                  {employee.title} ·{" "}
                  {employee.vendor}
                </p>

                <p className="text-xs text-blue-600">
                  Employee Profile
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm lg:grid-cols-3">
              {[
                [
                  "Employee ID",
                  employee.id,
                ],
                [
                  "Email",
                  employee.email,
                ],
                [
                  "Department",
                  employee.department,
                ],
                [
                  "Report Period",
                  "01–30 Nov 2026",
                ],
                [
                  "Assigned Since",
                  fullDate(
                    employee.assignedSince,
                  ),
                ],
                [
                  "Contract Ends",
                  fullDate(
                    employee.contractEnds,
                  ),
                ],
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="text-xs text-muted-foreground">
                    {label}
                  </p>

                  <p className="font-medium">
                    {value}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 2xl:grid-cols-7">
              {[
                {
                  title: "Days Worked",
                  value: employee.daysWorked,
                  description: `Of ${employee.workingDays} working days`,
                  color: "blue",
                },
                {
                  title: "Annual Leave",
                  value: employee.annualLeave,
                  description: "Days taken",
                  color: "teal",
                },
                {
                  title: "Sick Leave",
                  value: employee.sickLeave,
                  description: "Days taken",
                  color: "amber",
                },
                {
                  title: "Hours Clocked",
                  value: (
                    totalMinutes / 60
                  ).toFixed(1),
                  description: `${
                    employee.daysWorked
                      ? (
                          totalMinutes /
                          60 /
                          employee.daysWorked
                        ).toFixed(1)
                      : "0.0"
                  } hours per day`,
                  color: "blue",
                },
                {
                  title: "Daily Work Reports",
                  value: employeeReports.length,
                  description: `${
                    employeeReports.filter(
                      (report) =>
                        report.decision?.status ===
                        "accepted",
                    ).length
                  } accepted`,
                  color: "emerald",
                },
                {
                  title: "Flagged Days",
                  value:
                    employeeReports.filter(
                      (report) =>
                        report.isShort ||
                        report.minutes === null,
                    ).length,
                  description:
                    "Short or missing punches",
                  color: "amber",
                },
                {
                  title: "Average Rating to Date",
                  value: averageRating(
                    employee,
                    state,
                  ).toFixed(2),
                  description: "Out of 5",
                  color: "purple",
                },
              ].map((kpi) => (
                <SimpleKpiCard
                  key={kpi.title}
                  {...kpi}
                  showIcon={false}
                  compact
                />
              ))}
            </div>
          </Card>

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">
                  Daily Work Reports & Attendance
                </h2>

                <p className="text-xs text-muted-foreground">
                  Four-word work report preview.
                  Click View Full Summary for the
                  complete daily approval drawer.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={
                    !pendingBulkEligible.length
                  }
                  onClick={() => {
                    setSelectedKeys(
                      pendingBulkEligible.map(
                        (report) => report.id,
                      ),
                    );

                    setConfirmBulk(false);
                  }}
                >
                  Select Eligible
                </Button>

                <Button
                  size="sm"
                  disabled={
                    !selectedEligible.length
                  }
                  onClick={() =>
                    setConfirmBulk(true)
                  }
                >
                  Accept Selected (
                  {selectedEligible.length})
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <DataTable<ReportView>
                className="outsourced-daily-table"
                data={employeeReports}
                columns={columns}
                keyField="id"
                compact
                pageSize={10}
                onRowClick={(report) =>
                  setActiveReportId(report.id)
                }
                selectedRowKey={activeReportId}
                emptyMessage="No daily work reports found."
              />
            </div>

            <p className="text-xs text-muted-foreground">
              Pale yellow indicates less than
              8 hours. Missing punches and pending
              attendance corrections cannot be
              bulk-approved.
            </p>
          </section>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Card
              surface="bordered"
              className="space-y-3"
            >
              <h2 className="font-semibold">
                Hours Clocked & Rating by Month
              </h2>

              <ChartContainer
                className="h-[270px] w-full !aspect-auto"
                config={{
                  hours: {
                    label: "Hours Clocked",
                    color: "#3b82f6",
                  },
                }}
              >
                <BarChart data={monthHistory}>
                  <CartesianGrid
                    vertical={false}
                    strokeDasharray="3 3"
                  />

                  <XAxis
                    dataKey="month"
                    tickLine={false}
                    axisLine={false}
                  />

                  <YAxis
                    tickLine={false}
                    axisLine={false}
                  />

                  <ChartTooltip
                    content={
                      <ChartTooltipContent />
                    }
                  />

                  <Bar
                    dataKey="hours"
                    fill="var(--color-hours)"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ChartContainer>

              <div className="grid grid-cols-6 gap-1 border-t pt-3 text-center">
                {monthHistory.map((item) => (
                  <div key={item.month}>
                    <p className="text-xs text-muted-foreground">
                      {item.month}
                    </p>

                    <p className="text-xs font-semibold text-emerald-600">
                      {item.rating?.toFixed(1) ??
                        "—"}
                    </p>
                  </div>
                ))}
              </div>
            </Card>

            <Card
              surface="bordered"
              className="space-y-3"
            >
              <h2 className="font-semibold">
                Monthly Performance Rating
              </h2>

              <p className="text-xs text-muted-foreground">
                Rate from 1 to 5 in half-point
                increments. The month must be
                closed before rating.
              </p>

              <Label>
                Rating Month
              </Label>

              <Select
                value={ratingMonth}
                onValueChange={setRatingMonth}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>
                  {MONTHS.map((month) => (
                    <SelectItem
                      key={month.value}
                      value={month.value}
                    >
                      {month.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Label>
                Rating
              </Label>

              <Select
                value={ratingValue}
                onValueChange={setRatingValue}
                disabled={
                  ratingMonth >=
                  currentDubaiMonth()
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select rating" />
                </SelectTrigger>

                <SelectContent>
                  {[
                    1,
                    1.5,
                    2,
                    2.5,
                    3,
                    3.5,
                    4,
                    4.5,
                    5,
                  ].map((score) => (
                    <SelectItem
                      key={score}
                      value={String(score)}
                    >
                      {score.toFixed(1)} / 5
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Label>
                Manager Comment (optional)
              </Label>

              <Textarea
                rows={4}
                value={ratingComment}
                onChange={(event) =>
                  setRatingComment(
                    event.target.value,
                  )
                }
                disabled={
                  ratingMonth >=
                  currentDubaiMonth()
                }
                placeholder="Write monthly performance comments..."
              />

              <Button
                disabled={
                  ratingMonth >=
                    currentDubaiMonth() ||
                  !ratingValue
                }
                onClick={() => {
                  saveRating(
                    employee.id,
                    ratingMonth,
                    Number(ratingValue),
                    ratingComment,
                  );

                  toast.success(
                    "Monthly rating saved in preview.",
                  );
                }}
              >
                Save Rating
              </Button>

              {ratingMonth >=
                currentDubaiMonth() && (
                <p className="text-xs text-rose-600">
                  This month is still open.
                  Rating is available after month-end.
                </p>
              )}
            </Card>
          </div>

          <WorkReportDrawer
            employee={employee}
            day={activeReport}
            onClose={() =>
              setActiveReportId(null)
            }
            onCorrection={decideCorrection}
            onWork={decideWork}
            onResubmit={resubmitWork}
          />

          <AlertDialog
            open={confirmBulk}
            onOpenChange={setConfirmBulk}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Confirm Bulk Acceptance
                </AlertDialogTitle>

                <AlertDialogDescription>
                  Accept {selectedEligible.length}{" "}
                  normal-hour work reports with
                  no pending attendance corrections?
                  This confirms that no task amendment
                  or salary deduction is required
                  for these reports.
                </AlertDialogDescription>
              </AlertDialogHeader>

              <AlertDialogFooter>
                <AlertDialogCancel>
                  Cancel
                </AlertDialogCancel>

                <AlertDialogAction
                  onClick={() => {
                    acceptBulk(
                      selectedEligible.map(
                        (report) => report.id,
                      ),
                    );

                    setSelectedKeys([]);

                    toast.success(
                      "Eligible reports accepted in preview.",
                    );
                  }}
                >
                  Accept Reports
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <style jsx global>{`
            .outsourced-daily-table
              tbody
              tr:has([data-short-day="true"]) {
              background-color: #fff9e6 !important;
            }

            .outsourced-daily-table
              tbody
              tr:has([data-short-day="true"]):hover {
              background-color: #fff0c5 !important;
            }

            .dark
              .outsourced-daily-table
              tbody
              tr:has([data-short-day="true"]) {
              background-color: rgba(
                180,
                83,
                9,
                0.18
              ) !important;
            }
          `}</style>
        </>
      )}
    </div>
  );
}
