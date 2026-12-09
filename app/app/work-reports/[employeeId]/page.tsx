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

import { SimpleKpiCard } from
  "@/components/budget/SimpleKpiCard";

import { WorkReportDrawer } from
  "@/components/work-reports/WorkReportDrawer";

import { PageBarBreadcrumbs } from
  "@/components/ui/layouts/page-bar-context";

import { useAuth } from
  "@/context/AuthContext";

import { useOutsourcedTeamPreview } from
  "@/hooks/use-outsourced-team-preview";

import {
  monthsEnding,
  averageRating,
  canViewOutsourcedTeam,
  currentDubaiMonth,
  fullDate,
  hoursLabel,
  monthRating,
  shortSummary,
  type ReportView,
} from "@/lib/outsourced-team-preview";

type MonthlyHistoryItem = {
  month: string;
  hours: number | null;
  rating: number | null;
};

type MonthRatingTickProps = {
  x: number;
  y: number;
  month: string;
  rating: number | null;
};

function initials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map(part => part[0])
    .join("")
    .toUpperCase();
}

function MonthRatingTick({
  x,
  y,
  month,
  rating,
}: MonthRatingTickProps) {
  return (
    <g>
      <text
        x={x}
        y={y + 10}
        textAnchor="middle"
        fill="currentColor"
        opacity={0.7}
        fontSize={12}
      >
        {month}
      </text>

      <text
        x={x}
        y={y + 32}
        textAnchor="middle"
        fill={
          rating === null
            ? "#9ca3af"
            : "#16a34a"
        }
        fontSize={13}
        fontWeight={600}
      >
        {rating === null
          ? "—"
          : rating.toFixed(1)}
      </text>
    </g>
  );
}

export default function OutsourcedEmployeePage() {
  const router = useRouter();

  const params = useParams<{
    employeeId: string;
  }>();

  const [month, setMonth] =
    useState(currentDubaiMonth);

  const MONTHS = useMemo(
    () => monthsEnding(month),
    [month],
  );

  const { user, isLoading } = useAuth();

  const {
    state,
    reports,
    employee,
    detail,
    busy,
    error,
    ready,
    decideCorrection,
    decideWork,
    acceptBulk,
    saveRating,
    reload,
  } = useOutsourcedTeamPreview(
    params.employeeId,
    month,
  );

  const [selectedKeys, setSelectedKeys] =
    useState<string[]>([]);

  const [activeReportId, setActiveReportId] =
    useState<string | null>(null);

  const [confirmBulk, setConfirmBulk] =
    useState(false);

  const [returnTab, setReturnTab] =
    useState("team");

  const [ratingMonth, setRatingMonth] =
    useState(currentDubaiMonth);

  const [ratingValue, setRatingValue] =
    useState("");

  const [ratingComment, setRatingComment] =
    useState("");

  useEffect(() => {
    const query = new URLSearchParams(
      window.location.search,
    );

    const date = query.get("day");

    const requestedMonth =
      date?.slice(0, 7) ??
      query.get("month");

    if (
      requestedMonth &&
      /^\d{4}-(0[1-9]|1[0-2])$/.test(
        requestedMonth,
      )
    ) {
      setMonth(requestedMonth);
      setRatingMonth(requestedMonth);
    }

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
          report =>
            report.employeeId === employee?.id,
        )
        .sort(
          (a, b) => b.date.localeCompare(a.date),
        ),
    [employee?.id, reports],
  );

  const activeReport =
    employeeReports.find(
      report => report.id === activeReportId,
    ) ?? null;

  const pendingBulkEligible =
    employeeReports.filter(
      report =>
        report.canReviewWork &&
        !report.isShort &&
        report.minutes !== null &&
        !report.hasPendingCorrection &&
        !report.decision,
    );

  const selectedEligible =
    pendingBulkEligible.filter(
      report =>
        selectedKeys.includes(report.id),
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
        (
          currentRating === null
            ? ""
            : String(currentRating)
        ),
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
            onClick={event =>
              event.stopPropagation()
            }
            onKeyDown={event =>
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
                  item =>
                    item.id === report.id,
                )
              }
              onCheckedChange={checked =>
                setSelectedKeys(previous =>
                  checked === true
                    ? [
                        ...new Set([
                          ...previous,
                          report.id,
                        ]),
                      ]
                    : previous.filter(
                        id =>
                          id !== report.id,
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
          report.clockIn ??
          (
            report.leaveWithoutPunches
              ? "—"
              : "Missing"
          ),
      },

      {
        key: "clockOut",
        header: "Clock Out",
        width: "11%",

        render: (_, report) =>
          report.clockOut ??
          (
            report.leaveWithoutPunches ? (
              "—"
            ) : (
              <span className="text-rose-600">
                Missing
              </span>
            )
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
          report.leaveWithoutPunches ? (
            <span className="font-medium text-emerald-600">
              Leave
            </span>
          ) : report.minutes === null ? (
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

        render: (_, report) => (
          <div className="space-y-1">
            {report.leaves.map(leave => (
              <div
                key={leave.id}
                className="font-medium text-emerald-600"
              >
                {leave.name}

                {leave.units > 0
                  ? ` (${leave.units} ${leave.unit})`
                  : ""}
              </div>
            ))}

            {report.hasPendingCorrection ? (
              <span className="text-amber-700">
                Correction pending
              </span>
            ) : report.corrections.some(
                item =>
                  item.status === "approved",
              ) ? (
              <span className="text-emerald-600">
                Corrected
              </span>
            ) : report.corrections.some(
                item =>
                  item.status === "rejected",
              ) ? (
              <span>
                Correction rejected
              </span>
            ) : !report.leaveWithoutPunches ? (
              <span>
                No correction
              </span>
            ) : null}
          </div>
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
              onClick={event => {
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
          report.decision?.status ===
          "accepted" ? (
            <span className="text-emerald-600">
              Accepted
            </span>
          ) : report.decision?.status ===
            "inquiry" ? (
            <span className="text-blue-600">
              Amendment Requested
            </span>
          ) : report.leaveWithoutPunches &&
            !report.hasWork ? (
            <span className="text-emerald-600">
              Approved Leave
            </span>
          ) : (
            <span className="text-amber-700">
              {report.hasWork
                ? report.canReviewWork
                  ? "Pending"
                  : "Not reviewable"
                : "Not submitted"}
            </span>
          ),
      },
    ],
    [
      selectedKeys,
      pendingBulkEligible,
    ],
  );

  const monthHistory =
    useMemo<MonthlyHistoryItem[]>(
      () =>
        MONTHS.map(m => ({
          month: m.short,

          hours:
            detail?.hoursHistory.find(
              h => h.month === m.value,
            )?.hours ?? null,

          rating: employee
            ? monthRating(
                employee,
                m.value,
                state,
              )
            : null,
        })),
      [
        MONTHS,
        detail,
        employee,
        state,
      ],
    );

  const maxHours = Math.max(
    200,
    Math.ceil(
      Math.max(
        ...monthHistory.map(
          item => item.hours ?? 0,
        ),
      ) / 50,
    ) * 50,
  );

  const hourTicks = Array.from(
    {
      length: maxHours / 50 + 1,
    },
    (_, index) => index * 50,
  );

  const returnToTeam = () =>
    router.push(
      `/app/work-reports?tab=${returnTab}&month=${encodeURIComponent(month)}`,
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
            label:
              employee?.name ??
              "Employee",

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

        <div className="flex items-center gap-2">
          <input
            aria-label="Report month"
            type="month"
            value={month}
            max={currentDubaiMonth()}
            onChange={event => {
              if (event.target.value) {
                setMonth(event.target.value);

                setRatingMonth(
                  event.target.value,
                );

                setSelectedKeys([]);
                setActiveReportId(null);
              }
            }}
            className="rounded-md border bg-background px-2 py-1 text-sm"
          />

          <Button
            variant="outline"
            size="sm"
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
          Loading employee details...
        </p>
      ) : !canViewOutsourcedTeam(user) ? (
        <Card surface="bordered">
          <h2 className="font-semibold">
            Manager access required
          </h2>
        </Card>
      ) : error ? (
        <Card surface="bordered">
          <p className="text-rose-600">
            {error}
          </p>

          <Button
            onClick={() => void reload()}
          >
            Retry
          </Button>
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
                  employee.code,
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
                  MONTHS.at(-1)?.label ??
                    month,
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

                  value:
                    employee.daysWorked,

                  description:
                    employee.workingDays === null
                      ? "Recorded attendance days"
                      : `Of ${employee.workingDays} working days`,

                  color: "blue",
                },
                {
                  title: "Annual Leave Balance",

                  value:
                    employee.annualLeave,

                  description:
                    "Available now",

                  color: "teal",
                },
                {
                  title: "Sick Leave Balance",

                  value:
                    employee.sickLeave,

                  description:
                    "Available now",

                  color: "amber",
                },
                {
                  title: "Hours Clocked",

                  value:
                    employee.totalHours.toFixed(1),

                  description: `${
                    employee.daysWorked
                      ? (
                          employee.totalHours /
                          employee.daysWorked
                        ).toFixed(1)
                      : "0.0"
                  } hours per day`,

                  color: "blue",
                },
                {
                  title: "Daily Work Reports",

                  value:
                    employee.workReportsSubmitted,

                  description: `${
                    employeeReports.filter(
                      report =>
                        report.decision?.status ===
                        "accepted",
                    ).length
                  } accepted`,

                  color: "emerald",
                },
                {
                  title: "Flagged Days",

                  value:
                    detail?.kpis.flaggedDays ??
                    0,

                  description:
                    "Short or missing punches",

                  color: "amber",
                },
                {
                  title: "Average Rating to Date",

                  value:
                    averageRating(
                      employee,
                    )?.toFixed(2) ?? "—",

                  description:
                    "Out of 5",

                  color: "purple",
                },
              ].map(kpi => (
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
                    busy ||
                    !pendingBulkEligible.length
                  }
                  onClick={() => {
                    setSelectedKeys(
                      pendingBulkEligible.map(
                        report => report.id,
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
                    busy ||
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
                onRowClick={report =>
                  setActiveReportId(
                    report.id,
                  )
                }
                selectedRowKey={
                  activeReportId
                }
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
                className="h-[325px] w-full !aspect-auto"
                config={{
                  hours: {
                    label: "Hours Clocked",
                    color: "#3b82f6",
                  },
                }}
              >
                <BarChart
                  data={monthHistory}
                  margin={{
                    top: 10,
                    right: 12,
                    left: 0,
                    bottom: 8,
                  }}
                >
                  <CartesianGrid
                    vertical={false}
                    strokeDasharray="3 3"
                  />

                  <YAxis
                    type="number"
                    domain={[
                      0,
                      maxHours,
                    ]}
                    ticks={hourTicks}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    width={42}
                    tick={{
                      fontSize: 12,
                    }}
                  />

                  <XAxis
                    dataKey="month"
                    tickLine={false}
                    axisLine={false}
                    interval={0}
                    height={62}
                    tick={props => {
                      const month = String(
                        props.payload?.value ??
                        "",
                      );

                      const item =
                        monthHistory.find(
                          entry =>
                            entry.month === month,
                        );

                      return (
                        <MonthRatingTick
                          x={Number(
                            props.x ?? 0,
                          )}
                          y={Number(
                            props.y ?? 0,
                          )}
                          month={month}
                          rating={
                            item?.rating ?? null
                          }
                        />
                      );
                    }}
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
                    maxBarSize={90}
                  />
                </BarChart>
              </ChartContainer>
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
                onValueChange={
                  setRatingMonth
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>
                  {MONTHS.map(month => (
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
                onValueChange={
                  setRatingValue
                }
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
                  ].map(score => (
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
                maxLength={2000}
                value={ratingComment}
                onChange={event =>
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
                  !ratingValue ||
                  busy
                }
                onClick={() =>
                  void saveRating(
                    employee.id,
                    ratingMonth,
                    Number(ratingValue),
                    ratingComment,
                  )
                }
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
            onCorrection={
              decideCorrection
            }
            onWork={
              decideWork
            }
            busy={busy}
          />

          <AlertDialog
            open={confirmBulk}
            onOpenChange={
              setConfirmBulk
            }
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
                  disabled={busy}
                  onClick={async () => {
                    if (
                      await acceptBulk(
                        selectedEligible.map(
                          report =>
                            report.id,
                        ),
                      )
                    ) {
                      setSelectedKeys([]);
                    }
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