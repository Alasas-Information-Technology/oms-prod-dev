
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
  CheckCircle2,
} from "lucide-react";

import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";

import { useAuth } from "@/context/AuthContext";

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
  DataTable,
  type ColumnDef,
} from "@/components/shared/DataTable";

import { SimpleKpiCard } from "@/components/budget/SimpleKpiCard";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

import { WorkReportDrawer } from "@/components/work-reports/WorkReportDrawer";

import { toast } from "@/components/ui/sonner";

import {
  formatReportDate,
  type WorkReportReview,
  type WorkReportRow,
} from "@/lib/work-reports-preview";

import {
  OUTSOURCED_EMPLOYEES,
  PREVIEW_REPORT_MONTH,
  RATING_MONTHS,
  canViewOutsourcedTeam,
  currentDubaiMonth,
  getAverageRating,
  getEmployeeSummary,
  getMonthRating,
  getMonthlyHistory,
  getWorkedMinutes,
  isShortDay,
} from "@/lib/outsourced-team-preview";

import { useOutsourcedTeamPreview } from "@/hooks/use-outsourced-team-preview";

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();
}

function daysUntilContractEnd(date: string): number {
  const ending = new Date(`${date}T12:00:00Z`);
  const now = new Date();

  const remaining = Math.ceil(
    (ending.getTime() - now.getTime()) / 86400000,
  );

  return Math.max(0, remaining);
}

export default function OutsourcedEmployeePage() {
  const router = useRouter();

  const params = useParams<{
    employeeId: string;
  }>();

  const { user, isLoading } = useAuth();

  const {
    reviews,
    ratings,
    ready,
    saveReview,
    acceptMany,
    saveRating,
  } = useOutsourcedTeamPreview();

  const employee = OUTSOURCED_EMPLOYEES.find(
    (item) => item.id === params.employeeId,
  );

  const [activeRow, setActiveRow] =
    useState<WorkReportRow | null>(null);

  const [selectedKeys, setSelectedKeys] =
    useState<string[]>([]);

  const [ratingMonth, setRatingMonth] =
    useState(PREVIEW_REPORT_MONTH);

  const [draftRating, setDraftRating] = useState("");
  const [ratingComment, setRatingComment] = useState("");

  const summary = useMemo(
    () =>
      employee
        ? getEmployeeSummary(
            employee,
            reviews,
            ratings,
          )
        : null,
    [employee, reviews, ratings],
  );

  const reports = useMemo(
    () => summary?.reports ?? [],
    [summary],
  );

  const history = useMemo(
    () =>
      employee
        ? getMonthlyHistory(employee, ratings)
        : [],
    [employee, ratings],
  );

  const pendingReports = reports.filter(
    (row) => !reviews[row.key],
  );

  const selectedPending = pendingReports.filter(
    (row) => selectedKeys.includes(row.key),
  );

  const canRateMonth =
    ratingMonth < currentDubaiMonth();

  const selectedMonthLabel =
    RATING_MONTHS.find(
      (month) => month.value === ratingMonth,
    )?.label ?? ratingMonth;

  useEffect(() => {
    if (!employee) return;

    const rating = getMonthRating(
      employee,
      ratingMonth,
      ratings,
    );

    setDraftRating(
      rating === null ? "" : String(rating),
    );

    setRatingComment(
      ratings[`${employee.id}:${ratingMonth}`]
        ?.comment ?? "",
    );
  }, [employee, ratingMonth, ratings]);

  function acceptReports(rows: WorkReportRow[]) {
    if (!rows.length) return;

    acceptMany(rows.map((row) => row.key));
    setSelectedKeys([]);

    toast.success(
      `${rows.length} daily ${
        rows.length === 1 ? "report" : "reports"
      } accepted with no salary deduction.`,
    );
  }

  function saveManagerReview(
    key: string,
    review: WorkReportReview,
  ) {
    if (reviews[key]?.status === "accepted") {
      toast.error(
        "This report has already been accepted.",
      );
      return;
    }

    saveReview(key, review);

    setSelectedKeys((previous) =>
      previous.filter((item) => item !== key),
    );

    toast.success("Manager decision saved.");
  }

  const columns = useMemo<
    ColumnDef<WorkReportRow>[]
  >(
    () => [
      {
        key: "select",
        header: "Select",
        width: "6%",
        align: "center",
        render: (_, row) => (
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
              checked={selectedKeys.includes(row.key)}
              disabled={Boolean(reviews[row.key])}
              onCheckedChange={(checked) => {
                setSelectedKeys((previous) =>
                  checked === true
                    ? [
                        ...new Set([
                          ...previous,
                          row.key,
                        ]),
                      ]
                    : previous.filter(
                        (key) => key !== row.key,
                      ),
                );
              }}
              aria-label={`Select ${formatReportDate(
                row.date,
              )}`}
            />
          </div>
        ),
      },
      {
        key: "clockIn",
        header: "Start",
        width: "14%",
        render: (_, row) => (
          <div className="space-y-1">
            <p className="whitespace-nowrap font-medium text-foreground">
              {formatReportDate(row.date)}
            </p>
            <p className="text-xs text-muted-foreground">
              {row.clockIn}
            </p>
          </div>
        ),
      },
      {
        key: "clockOut",
        header: "End",
        width: "14%",
        render: (_, row) => (
          <div className="space-y-1">
            <p className="whitespace-nowrap font-medium text-foreground">
              {formatReportDate(row.date)}
            </p>
            <p className="text-xs text-muted-foreground">
              {row.clockOut}
            </p>
          </div>
        ),
      },
      {
        key: "duration",
        header: "Duration (Hours)",
        width: "11%",
        align: "right",
        render: (_, row) => (
          <span className="font-semibold text-foreground">
            {(
              (getWorkedMinutes(row) ?? 0) / 60
            ).toFixed(1)}
          </span>
        ),
      },
      {
        key: "flag",
        header: "Flag",
        width: "10%",
        render: (_, row) =>
          isShortDay(row) ? (
            <span
              data-short-day="true"
              className="font-semibold text-amber-700 dark:text-amber-300"
            >
              Short day
            </span>
          ) : (
            <span className="text-muted-foreground">
              —
            </span>
          ),
      },
      {
        key: "hoursDecision",
        header: "Hours Decision",
        width: "13%",
        render: (_, row) => {
          if (!isShortDay(row)) {
            return (
              <span className="text-muted-foreground">
                Not needed
              </span>
            );
          }

          const review = reviews[row.key];

          if (!review) return "Pending";

          if (review.status === "inquiry") {
            return "Inquiry";
          }

          if (review.salaryDecision === "recommend") {
            return "Deduction recommended";
          }

          return "No deduction";
        },
      },
      {
        key: "reportDecision",
        header: "Report Decision",
        width: "12%",
        render: (_, row) => {
          const review = reviews[row.key];

          if (!review) {
            return (
              <span className="font-medium text-amber-700 dark:text-amber-300">
                Pending
              </span>
            );
          }

          if (review.status === "inquiry") {
            return (
              <span className="font-medium text-blue-600">
                More Inquiry
              </span>
            );
          }

          return (
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
              <CheckCircle2 className="size-4" />
              Accepted
            </span>
          );
        },
      },
      {
        key: "summary",
        header: "Task Description",
        width: "20%",
        render: (_, row) => (
          <div className="max-w-[320px] space-y-1">
            <p className="line-clamp-2 text-sm text-foreground">
              {row.summary}
            </p>

            <p className="text-[11px] font-semibold text-blue-600">
              View / Review
            </p>
          </div>
        ),
      },
    ],
    [reviews, selectedKeys],
  );

  const monthlyKpis =
    employee && summary
      ? [
          {
            title: "Days worked",
            value: employee.daysWorked,
            description: `Of ${employee.workingDays} working days`,
            color: "blue",
          },
          {
            title: "Annual leave",
            value: employee.annualLeave,
            description: "Days taken",
            color: "teal",
          },
          {
            title: "Sick leave",
            value: employee.sickLeave,
            description: "Days taken",
            color: "amber",
          },
          {
            title: "Hours clocked",
            value: summary.hours.toFixed(1),
            description: `${
              employee.daysWorked
                ? (
                    summary.hours / employee.daysWorked
                  ).toFixed(1)
                : "0.0"
            } hours per day`,
            color: "blue",
          },
          {
            title: "Daily work reports",
            value: summary.submitted,
            description: `${summary.accepted} accepted, ${summary.inquiries} inquiries`,
            color: "emerald",
          },
          {
            title: "Flagged days",
            value: summary.shortDays,
            description: `${
              reports.filter(
                (row) =>
                  reviews[row.key]?.salaryDecision ===
                  "recommend",
              ).length
            } deductions recommended`,
            color: "amber",
          },
          {
            title: "Average rating to date",
            value: getAverageRating(
              employee,
              ratings,
            ).toFixed(2),
            description: "Out of 5",
            color: "purple",
          },
        ]
      : [];

  return (
    <div className="min-h-full w-full min-w-0 bg-background pb-10">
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

      <div className="w-full space-y-5 px-4 py-5 sm:px-6">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() =>
            router.push("/app/work-reports")
          }
        >
          <ArrowLeft className="size-4" />
          Back to Outsourced Team
        </Button>

        {isLoading || !ready ? (
          <p className="text-sm text-muted-foreground">
            Loading employee details...
          </p>
        ) : !canViewOutsourcedTeam(user) ? (
          <Card surface="bordered" className="p-6">
            <h2 className="font-semibold">
              Manager access required
            </h2>
          </Card>
        ) : !employee || !summary ? (
          <Card surface="bordered" className="p-6">
            <h2 className="font-semibold">
              Employee not found
            </h2>
            <p className="text-sm text-muted-foreground">
              No matching employee exists in the preview.
            </p>
          </Card>
        ) : (
          <>
            <Card
              surface="bordered"
              padding="md"
              className="gap-5"
            >
              <div className="flex items-center gap-4">
                <Avatar className="size-16">
                  <AvatarFallback className="bg-blue-50 text-xl font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-200">
                    {initials(employee.name)}
                  </AvatarFallback>
                </Avatar>

                <div>
                  <h1 className="text-xl font-bold text-foreground">
                    {employee.name}
                  </h1>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {employee.title}
                  </p>
                  <p className="mt-1 text-xs text-blue-600">
                    Employee profile preview
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 gap-x-8 gap-y-3 text-sm sm:grid-cols-2 xl:max-w-[950px]">
                {[
                  ["Name", employee.name],
                  ["Email", employee.email ?? "—"],
                  ["Direct line manager", "—"],
                  ["Manager", "—"],
                  [
                    "Report period",
                    "01 Nov 2026 to 30 Nov 2026",
                  ],
                  ["Role", employee.title],
                  ["Department", employee.department],
                  ["Vendor", employee.vendor],
                  [
                    "Assigned since",
                    formatReportDate(
                      employee.assignedSince,
                    ),
                  ],
                  [
                    "Contract ends",
                    formatReportDate(
                      employee.contractEnds,
                    ),
                  ],
                  [
                    "Contract time left",
                    `${daysUntilContractEnd(
                      employee.contractEnds,
                    )} days`,
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="grid grid-cols-[140px_1fr] gap-3"
                  >
                    <dt className="text-muted-foreground">
                      {label}
                    </dt>
                    <dd className="font-medium text-foreground">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="grid grid-cols-2 gap-3 md:grid-cols-4 2xl:grid-cols-7">
                {monthlyKpis.map((kpi) => (
                  <SimpleKpiCard
                    key={kpi.title}
                    title={kpi.title}
                    value={kpi.value}
                    description={kpi.description}
                    color={kpi.color}
                    showIcon={false}
                    compact
                  />
                ))}
              </div>
            </Card>

            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Daily Work Reports
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Select a day to review the work,
                    attendance hours and manager decision.
                  </p>
                </div>

                <p className="text-xs text-muted-foreground">
                  {summary.hours.toFixed(1)} hours over{" "}
                  {summary.submitted} entries
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={selectedPending.length === 0}
                  onClick={() =>
                    acceptReports(selectedPending)
                  }
                >
                  Accept selected
                  {selectedPending.length > 0
                    ? ` (${selectedPending.length})`
                    : ""}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pendingReports.length === 0}
                  onClick={() =>
                    acceptReports(pendingReports)
                  }
                >
                  Accept all {pendingReports.length} pending reports
                </Button>
              </div>

              <DataTable<WorkReportRow>
                className="outsourced-daily-table"
                columns={columns}
                data={reports}
                keyField="key"
                pageSize={20}
                hidePagination
                compact
                emptyMessage="No daily work reports."
                onRowClick={setActiveRow}
                selectedRowKey={activeRow?.key}
              />

              <p className="text-xs text-muted-foreground">
                Pale yellow rows indicate less than
                8 hours worked. This does not
                automatically recommend a salary deduction.
              </p>
            </section>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <Card
                surface="bordered"
                padding="md"
                className="gap-4"
              >
                <h2 className="text-base font-semibold">
                  Hours clocked and rating by month
                </h2>

                <ChartContainer
                  config={{
                    hours: {
                      label: "Hours Clocked",
                      color: "#3b82f6",
                    },
                  }}
                  className="h-[270px] w-full !aspect-auto"
                >
                  <BarChart
                    data={history}
                    margin={{
                      top: 18,
                      right: 10,
                      left: 0,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid
                      vertical={false}
                      strokeDasharray="3 3"
                    />

                    <XAxis
                      dataKey="label"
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
                  {history.map((month) => (
                    <div
                      key={month.month}
                      className="space-y-1"
                    >
                      <p className="text-[11px] text-muted-foreground">
                        {month.label}
                      </p>

                      <p className="text-xs font-semibold text-emerald-600">
                        {month.rating === null
                          ? "—"
                          : month.rating.toFixed(1)}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>

              <Card
                surface="bordered"
                padding="md"
                className="gap-4"
              >
                <div className="space-y-2">
                  <h2 className="text-base font-semibold">
                    Rate {employee.name} for{" "}
                    {selectedMonthLabel}
                  </h2>

                  <p className="text-xs leading-5 text-muted-foreground">
                    Rate from 1 to 5 in half points.
                    Saving again for the same month
                    replaces the earlier score.
                    A month can be rated only after it closes.
                  </p>
                </div>

                <div className="max-w-[260px] space-y-2">
                  <Label>Rating Month</Label>

                  <Select
                    value={ratingMonth}
                    onValueChange={setRatingMonth}
                  >
                    <SelectTrigger
                      size="sm"
                      className="w-full"
                    >
                      <SelectValue />
                    </SelectTrigger>

                    <SelectContent>
                      {RATING_MONTHS.map((month) => (
                        <SelectItem
                          key={month.value}
                          value={month.value}
                        >
                          {month.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Rating</Label>

                  <Select
                    value={draftRating}
                    onValueChange={setDraftRating}
                    disabled={!canRateMonth}
                  >
                    <SelectTrigger
                      size="md"
                      className="w-full"
                    >
                      <SelectValue placeholder="Not rated" />
                    </SelectTrigger>

                    <SelectContent>
                      {Array.from(
                        { length: 9 },
                        (_, index) => (index + 2) / 2,
                      ).map((value) => (
                        <SelectItem
                          key={value}
                          value={String(value)}
                        >
                          {value.toFixed(1)} / 5
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="outsourced-rating-comment">
                    Comment (optional)
                  </Label>

                  <Textarea
                    id="outsourced-rating-comment"
                    value={ratingComment}
                    onChange={(event) =>
                      setRatingComment(
                        event.target.value,
                      )
                    }
                    rows={4}
                    maxLength={2000}
                    disabled={!canRateMonth}
                    placeholder="Write the manager's monthly comments..."
                  />
                </div>

                <div className="space-y-2">
                  <Button
                    type="button"
                    disabled={
                      !canRateMonth ||
                      !draftRating ||
                      !Number.isFinite(
                        Number(draftRating),
                      )
                    }
                    onClick={() => {
                      saveRating(
                        employee.id,
                        ratingMonth,
                        {
                          rating: Number(draftRating),
                          comment: ratingComment.trim(),
                        },
                      );

                      toast.success(
                        `Rating saved for ${selectedMonthLabel}.`,
                      );
                    }}
                  >
                    Save Rating
                  </Button>

                  {!canRateMonth && (
                    <p className="text-xs text-rose-600">
                      This month is still open.
                      Its rating can be given after
                      the month closes.
                    </p>
                  )}
                </div>
              </Card>
            </div>

            <WorkReportDrawer
              row={activeRow}
              review={
                activeRow
                  ? reviews[activeRow.key]
                  : undefined
              }
              onClose={() =>
                setActiveRow(null)
              }
              onSave={saveManagerReview}
            />

            <style jsx global>{`
              .outsourced-daily-table tbody tr:has(
                [data-short-day="true"]
              ) {
                background-color: #fff9e6 !important;
              }

              .outsourced-daily-table tbody tr:has(
                [data-short-day="true"]
              ):hover {
                background-color: #fff3d0 !important;
              }

              .dark .outsourced-daily-table tbody tr:has(
                [data-short-day="true"]
              ) {
                background-color: rgba(
                  180, 83, 9, 0.14
                ) !important;
              }

              .dark .outsourced-daily-table tbody tr:has(
                [data-short-day="true"]
              ):hover {
                background-color: rgba(
                  180, 83, 9, 0.2
                ) !important;
              }
            `}</style>
          </>
        )}
      </div>
    </div>
  );
}
