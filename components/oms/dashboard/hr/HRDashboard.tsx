"use client";

import {
  createContext,
  useContext,
  useState,
  type CSSProperties,
} from "react";
import { useQuery } from "@tanstack/react-query";
import {
  fetchDashboard,
  type HRDashboardData,
} from "@/lib/api/dashboards";
import {
  DashboardErrorState,
  DashboardFreshness,
  DashboardLoadingSkeleton,
} from "../DashboardDataBanner";

import {
  Users,
  ContactRound,
  ClipboardCheck,
  UserRoundPlus,
  UserRoundMinus,
  Clock3,
  CornerUpLeft,
  CalendarClock,
  FileWarning,
  FileClock,
  Files,
  Bell,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

import {
  PageBarBreadcrumbs,
} from "@/components/ui/layouts/page-bar-context";

import { Card } from "@/components/ui/card";

import { YearReviewStrip } from "@/components/festival/YearReviewStrip";
import {
  HRWelcomeBanner,
} from "./HRWelcomeBanner";

import {
  HRActivityCentre,
  type HRActivityView,
} from "./HRActivityCentre";

import {
  RequestorRequisitionFunnel,
} from "../requestor/RequestorRequisitionFunnel";

import {
  HR_ROUTE_LABELS,
  getHRPendingSummary,
  getHRDecisionSummary,
  type HRRoute,
  type HRRouteFilter,
} from "@/lib/fixtures/hr-dashboard.fixtures";

interface HRDashboardContextValue {
  data: HRDashboardData;
  pendingSummary: ReturnType<typeof getHRPendingSummary>;
  decisionSummary: ReturnType<typeof getHRDecisionSummary>;
}

const HRDashboardContext = createContext<HRDashboardContextValue | null>(null);

function useHRData(): HRDashboardContextValue {
  const ctx = useContext(HRDashboardContext);
  if (!ctx) {
    throw new Error("useHRData must be used inside HRDashboard");
  }
  return ctx;
}

import styles from "./HRDashboard.module.css";

const BREADCRUMBS = [
  {
    label: "Dashboard",
    isCurrent: true,
  },
];

const ROUTE_CONFIG: {
  id: HRRoute;
  icon: LucideIcon;
  color: string;
}[] = [
    {
      id: "headcount",
      icon: Users,
      color: "#282c52",
    },
    {
      id: "staffing",
      icon: ContactRound,
      color: "#9ba9c1",
    },
    {
      id: "standard",
      icon: ClipboardCheck,
      color: "#7882a5",
    },
  ];

interface AttentionItem {
  title: string;
  description?: string;
  value: number;
  icon: LucideIcon;
  color?: string;
}

/* ===================================================
   PERCENTAGE HELPERS
=================================================== */

function getPercentage(
  value: number,
  total: number,
) {
  if (total <= 0) {
    return 0;
  }

  return (value / total) * 100;
}

function formatPercentage(
  value: number,
  total: number,
) {
  const percentage = getPercentage(
    value,
    total,
  );

  return `${Number(
    percentage.toFixed(1),
  )}%`;
}

/* ===================================================
   ANIMATED PROGRESS RING
=================================================== */

interface AnimatedRingProps {
  percentage: number;
  centerValue: string | number;
  centerLabel: string;
  color: string;
  trackColor: string;
  valueColor?: string;
  rounded?: boolean;
  strokeWidth?: number;
  size?: number;
}

function AnimatedRing({
  percentage,
  centerValue,
  centerLabel,
  color,
  trackColor,
  valueColor = "#282c52",
  rounded = false,
  strokeWidth = 15,
  size = 138,
}: AnimatedRingProps) {
  const safePercentage = Math.min(
    100,
    Math.max(0, percentage),
  );

  return (
    <svg
      viewBox="0 0 150 150"
      role="img"
      aria-label={`${centerLabel}: ${centerValue}`}
      className="shrink-0"
      style={{
        width: size,
        height: size,
      }}
    >
      {/* BACKGROUND RING */}

      <circle
        cx="75"
        cy="75"
        r="60"
        fill="none"
        stroke={trackColor}
        strokeWidth={strokeWidth}
      />

      {/* ANIMATED PROGRESS */}

      {safePercentage > 0 && (
        <circle
          cx="75"
          cy="75"
          r="60"
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap={
            rounded &&
              safePercentage < 100
              ? "round"
              : "butt"
          }
          pathLength={100}
          strokeDasharray={`${safePercentage} 100`}
          transform="rotate(-90 75 75)"
          className={styles.arc}
          style={
            {
              "--hr-arc": safePercentage,
              animationDelay: "180ms",
            } as CSSProperties
          }
        >
          <title>
            {`${Number(
              safePercentage.toFixed(1),
            )}%`}
          </title>
        </circle>
      )}

      {/* CENTRE TEXT */}

      <g className={styles.chartNumber}>
        <text
          x="75"
          y="72"
          textAnchor="middle"
          fill={valueColor}
          fontSize="31"
          fontWeight="600"
        >
          {centerValue}
        </text>

        <text
          x="75"
          y="90"
          textAnchor="middle"
          fill="#596579"
          fontSize="11"
          fontWeight="500"
        >
          {centerLabel}
        </text>
      </g>
    </svg>
  );
}

/* ===================================================
   SHARED CARD HEADER
=================================================== */

function CardHeading({
  title,
  subtitle,
  icon: Icon,
}: {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex shrink-0 items-start justify-between gap-2">
      <div className="min-w-0">
        <h2 className={styles.heading}>
          {title}
        </h2>

        {subtitle && (
          <p className={`mt-0.5 ${styles.muted}`}>
            {subtitle}
          </p>
        )}
      </div>

      {Icon && (
        <Icon
          className="mt-0.5 size-4 shrink-0 text-[#596579]"
          strokeWidth={1.7}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

/* ===================================================
   KPI CARDS — UNCHANGED
=================================================== */

function HROverview() {
  const { data, pendingSummary } = useHRData();
  const HR_WORKFORCE = data.workforce;
  const cards = [
    {
      title: "Internal Workforce",
      value: HR_WORKFORCE.internal,
      description: "Active employees",
      icon: Users,
      iconStyle:
        "bg-[#edf0f7] text-[#35466b]",
    },
    {
      title: "Outsource Workforce",
      value: HR_WORKFORCE.outsourced,
      description: "Active outsourced staff",
      icon: ContactRound,
      iconStyle:
        "bg-[#e8f3f1] text-[#357e80]",
    },
    {
      title: "Pending Req My-Approval",
      value: pendingSummary.total,
      description: "Awaiting HR decision",
      icon: ClipboardCheck,
      iconStyle:
        "bg-[#faf0df] text-[#956017]",
    },
    {
      title: "Requested Resources",
      value: pendingSummary.requestedResources,
      description: "Across pending requests",
      icon: UserRoundPlus,
      iconStyle:
        "bg-[#edf0f7] text-[#35466b]",
    },
  ];

  return (
    <section
      aria-label="HR summary"
      className={styles.kpiGrid}
    >
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <Card
            key={card.title}
            surface="default"
            padding="sm"
            className={`${styles.whiteCard} ${styles.kpi} gap-2.5 rounded-2xl p-3.5`}
          >
            <div
              className={`flex size-10 items-center justify-center rounded-xl ${card.iconStyle}`}
            >
              <Icon
                className="size-5"
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-medium leading-5 text-[#596579] sm:text-sm">
                {card.title}
              </p>

              <p
                className={`${styles.number} mt-1 text-[26px] font-semibold leading-none tracking-tight`}
              >
                {card.value.toLocaleString(
                  "en-AE",
                )}
              </p>

              <p className={`mt-2 ${styles.muted}`}>
                {card.description}
              </p>
            </div>
          </Card>
        );
      })}
    </section>
  );
}

/* ===================================================
   REQUISITION OVERVIEW — UNCHANGED
=================================================== */

function HRRequisitionOverview() {
  const { data } = useHRData();
  const HR_OTHER_APPROVAL_STAGES = data.otherApprovalStages;
  const HR_REQUISITION_LIFECYCLE = data.requisitionLifecycle;
  const otherApprovalCount =
    HR_OTHER_APPROVAL_STAGES.reduce(
      (total, stage) =>
        total + stage.value,
      0,
    );

  return (
    <Card
      surface="default"
      padding="sm"
      className={`${styles.whiteCard} h-full gap-2.5 rounded-xl p-3.5`}
    >
      <CardHeading
        title="Requisition Overview"
        subtitle="All submitted requisitions"
        icon={ClipboardCheck}
      />

      <div className="min-w-0 overflow-x-auto border-t border-[#e9ecf1] pt-2">
        <RequestorRequisitionFunnel
          statuses={HR_REQUISITION_LIFECYCLE}
        />
      </div>

      <div className="border-t border-[#e9ecf1] pt-2">
        <div className="flex items-center justify-between gap-2">
          <p className={styles.muted}>
            Other approval stages
          </p>

          <p className="text-xs font-medium text-[#282c52] tabular-nums">
            {otherApprovalCount} requests
          </p>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {HR_OTHER_APPROVAL_STAGES.map(
            (stage) => (
              <div
                key={stage.label}
                className="min-w-0 rounded-md bg-[#f5f7f9] px-2 py-1.5"
              >
                <p
                  className={`${styles.number} text-base font-semibold`}
                >
                  {stage.value}
                </p>

                <p className="mt-0.5 text-[10px] leading-4 text-[#596579]">
                  {stage.label}
                </p>
              </div>
            ),
          )}
        </div>
      </div>
    </Card>
  );
}

/* ===================================================
   SHARED ATTENTION ROW — UNCHANGED
=================================================== */

function HRListRow({
  item,
  compact = false,
}: {
  item: AttentionItem;
  compact?: boolean;
}) {
  const Icon = item.icon;

  return (
    <div
      className={`flex min-w-0 items-center gap-2.5 ${compact
        ? "py-1.5"
        : "py-2"
        }`}
    >
      <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#f1f3f7]">
        <Icon
          className="size-3.5"
          strokeWidth={1.8}
          style={{
            color:
              item.color ??
              "#596579",
          }}
        />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium leading-4 text-[#242b40]">
          {item.title}
        </p>

        {item.description && (
          <p className="mt-0.5 text-[10px] leading-4 text-[#596579]">
            {item.description}
          </p>
        )}
      </div>

      <p
        className="shrink-0 text-lg font-semibold tabular-nums"
        style={{
          color:
            item.value > 0
              ? item.color ??
              "#282c52"
              : "#596579",
        }}
      >
        {item.value}
      </p>
    </div>
  );
}

/* ===================================================
   HR ATTENTION REQUIRED — UNCHANGED
=================================================== */

function HRAttentionRequired() {
  const { data, pendingSummary } = useHRData();
  const HR_RETURNED_REQUISITIONS = data.returnedRequisitions;
  const HR_EMPLOYEE_LIFECYCLE = data.lifecycle;
  const items: AttentionItem[] = [
    {
      title: "Past Review SLA",
      description:
        "Requisition approval deadlines",
      value: pendingSummary.pastSLA,
      icon: Clock3,
      color: "#956017",
    },
    {
      title: "Awaiting Resubmission",
      description:
        "Requests returned by HR",
      value: HR_RETURNED_REQUISITIONS.length,
      icon: CornerUpLeft,
      color: "#282c52",
    },
    {
      title: "Approaching Auto-Closure",
      description:
        "Pending requests due within 3 days",
      value:
        pendingSummary.approachingAutoClosure,
      icon: CalendarClock,
      color: "#b34242",
    },
    {
      title: "Expired Contracts",
      description: "Review required",
      value:
        HR_EMPLOYEE_LIFECYCLE.expiredContracts,
      icon: FileWarning,
      color: "#b34242",
    },
  ];

  return (
    <Card
      surface="default"
      padding="sm"
      className={`${styles.whiteCard} h-full gap-2 rounded-xl p-3.5`}
    >
      <CardHeading
        title="HR Attention Required"
        subtitle="Items requiring follow-up"
        icon={Bell}
      />

      <div className="flex flex-1 flex-col justify-center divide-y divide-[#e9ecf1] border-t border-[#e9ecf1]">
        {items.map((item) => (
          <HRListRow
            key={item.title}
            item={item}
          />
        ))}
      </div>
    </Card>
  );
}

/* ===================================================
   MANPOWER DEMAND — UNCHANGED
=================================================== */

function HRManpowerDemand({
  selectedRoute,
  onRouteSelect,
}: {
  selectedRoute: HRRouteFilter;
  onRouteSelect: (
    route: HRRouteFilter,
  ) => void;
}) {
  const { data, pendingSummary } = useHRData();
  const HR_PENDING_REQUISITIONS = data.pendingRequisitions;
  const routes = ROUTE_CONFIG.map(
    (config) => {
      const requests =
        HR_PENDING_REQUISITIONS.filter(
          (request) =>
            request.route === config.id,
        );

      return {
        ...config,
        label:
          HR_ROUTE_LABELS[config.id],
        requests: requests.length,
        resources: requests.reduce(
          (total, request) =>
            total + request.resources,
          0,
        ),
      };
    },
  ).filter(
    (route) => route.requests > 0,
  );

  const fundingSegments = [
    {
      label: "Budgeted",
      value: pendingSummary.budgeted,
      color: "#282c52",
    },
    {
      label: "Unbudgeted",
      value: pendingSummary.unbudgeted,
      color: "#d6a34d",
    },
    {
      label: "Unallocated",
      value: pendingSummary.unallocated,
      color: "#9ba9c1",
    },
  ].filter(
    (item) => item.value > 0,
  );

  return (
    <Card
      surface="default"
      padding="sm"
      className={`${styles.whiteCard} h-full gap-3 rounded-xl p-3.5`}
    >
      <CardHeading
        title="Manpower Demand"
        subtitle="Resources awaiting HR approval"
        icon={UserRoundPlus}
      />

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {routes.map((route, index) => {
          const Icon = route.icon;

          const percentage = getPercentage(
            route.resources,
            pendingSummary.requestedResources,
          );

          return (
            <button
              key={route.id}
              type="button"
              aria-pressed={
                selectedRoute === route.id
              }
              data-active={
                selectedRoute === route.id
              }
              onClick={() =>
                onRouteSelect(
                  selectedRoute === route.id
                    ? "all"
                    : route.id,
                )
              }
              className={`${styles.routeCard} min-w-0 rounded-lg p-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-[#438b88]`}
            >
              <div className="flex items-center gap-2">
                <Icon
                  className="size-3.5 shrink-0 text-[#596579]"
                  strokeWidth={1.8}
                />

                <p className="text-xs font-semibold text-[#282c52]">
                  {route.label}
                </p>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2">
                <div>
                  <p
                    className={`${styles.number} text-xl font-semibold leading-none`}
                  >
                    {route.requests}
                  </p>

                  <p className={`mt-1 ${styles.muted}`}>
                    Requests
                  </p>
                </div>

                <div>
                  <p
                    className={`${styles.number} text-xl font-semibold leading-none`}
                  >
                    {route.resources}
                  </p>

                  <p className={`mt-1 ${styles.muted}`}>
                    Resources
                  </p>
                </div>
              </div>

              <div
                role="progressbar"
                aria-label={`${route.label} share of requested resources`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={
                  Math.round(percentage)
                }
                className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#e9ecf1]"
              >
                <div
                  className={`${styles.trackFill} h-full rounded-full`}
                  style={{
                    width: `${percentage}%`,
                    backgroundColor:
                      route.color,
                    animationDelay: `${250 + index * 60
                      }ms`,
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {routes.length === 0 && (
        <p className={styles.muted}>
          No manpower requests awaiting HR.
        </p>
      )}

      {/* FUNDING BREAKDOWN */}

      <div className="mt-auto border-t border-[#e9ecf1] pt-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className={styles.muted}>
            Funding Breakdown
          </p>

          <span className="text-xs font-medium text-[#282c52] tabular-nums">
            {pendingSummary.total} requests
          </span>
        </div>

        <div className="mt-2 flex h-[7px] overflow-hidden rounded-full bg-[#e9ecf1]">
          {fundingSegments.map(
            (segment, index) => (
              <div
                key={segment.label}
                title={`${segment.label}: ${segment.value} requests`}
                className={`${styles.trackFill} h-full`}
                style={{
                  flexGrow: segment.value,
                  flexBasis: 0,
                  backgroundColor:
                    segment.color,
                  animationDelay: `${350 + index * 40
                    }ms`,
                }}
              />
            ),
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          {fundingSegments.map(
            (segment) => (
              <div
                key={segment.label}
                className="flex items-center gap-1.5"
              >
                <span
                  className="size-1.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor:
                      segment.color,
                  }}
                />

                <span className={styles.muted}>
                  <span className="font-semibold text-[#282c52]">
                    {segment.value}
                  </span>{" "}

                  {segment.label}
                </span>
              </div>
            ),
          )}
        </div>
      </div>
    </Card>
  );
}

/* ===================================================
   HR DECISION SUMMARY — REDESIGNED
=================================================== */

function HRDecisionSummary() {
  const { decisionSummary } = useHRData();
  const segments = [
    {
      label: "Approved",
      value: decisionSummary.approved,
      color: "#438b72",
      textColor: "#267353",
    },
    {
      label: "Sent Back",
      value: decisionSummary.sentBack,
      color: "#d6a34d",
      textColor: "#956017",
    },
    {
      label: "Rejected",
      value: decisionSummary.rejected,
      color: "#c66c6c",
      textColor: "#b34242",
    },
  ];

  return (
    <Card
      surface="default"
      padding="sm"
      className={`${styles.whiteCard} ${styles.decisionCard} rounded-xl p-3.5`}
    >
      <CardHeading
        title="HR Decision Summary"
        subtitle="December 2026"
        icon={ClipboardCheck}
      />

      {/* TOTAL DECISIONS AND APPROVAL RATE */}

      <div className={styles.decisionHeadline}>
        <div>
          <p
            className={`${styles.decisionTotal} ${styles.chartNumber}`}
          >
            {decisionSummary.total.toLocaleString(
              "en-AE",
            )}
          </p>

          <p className={`mt-1 ${styles.muted}`}>
            Total HR decisions
          </p>
        </div>

        <div className="text-right">
          <p
            className={`${styles.decisionRate} ${styles.chartNumber}`}
          >
            {formatPercentage(
              decisionSummary.approved,
              decisionSummary.total,
            )}
          </p>

          <p className={`mt-1 ${styles.muted}`}>
            Approval decision rate
          </p>
        </div>
      </div>

      {/* ANIMATED SEGMENTED DECISION BAR */}

      <div
        role="img"
        aria-label={segments
          .map(
            (segment) =>
              `${segment.label}: ${segment.value}`,
          )
          .join(", ")}
        className={styles.decisionTrack}
      >
        {segments
          .filter(
            (segment) =>
              segment.value > 0,
          )
          .map((segment, index) => (
            <div
              key={segment.label}
              title={`${segment.label}: ${segment.value
                } decisions (${formatPercentage(
                  segment.value,
                  decisionSummary.total,
                )})`}
              className={styles.decisionSegment}
              style={{
                flexGrow: segment.value,
                flexBasis: 0,
                backgroundColor: segment.color,
                animationDelay: `${180 + index * 100
                  }ms`,
              }}
            />
          ))}
      </div>

      {/* THREE HORIZONTAL STATISTICS */}

      <div className={styles.decisionStats}>
        {segments.map(
          (segment, index) => (
            <div
              key={segment.label}
              className={styles.decisionStat}
              style={{
                borderColor: segment.color,
                animationDelay: `${220 + index * 70
                  }ms`,
              }}
            >
              <p className={styles.metricLabel}>
                {segment.label}
              </p>

              <p
                className={`mt-1.5 ${styles.decisionStatValue}`}
                style={{
                  color: segment.textColor,
                }}
              >
                {segment.value}
              </p>

              <p className={`mt-1 ${styles.metricPercentage}`}>
                {formatPercentage(
                  segment.value,
                  decisionSummary.total,
                )}
              </p>
            </div>
          ),
        )}
      </div>
    </Card>
  );
}

/* ===================================================
   WORKFORCE DISTRIBUTION — REDESIGNED
=================================================== */

function HRWorkforceDistribution() {
  const { data } = useHRData();
  const HR_WORKFORCE = data.workforce;
  const internal =
    HR_WORKFORCE.internal;

  const outsourced =
    HR_WORKFORCE.outsourced;

  const total =
    internal + outsourced;

  const internalPercentage =
    getPercentage(
      internal,
      total,
    );

  const metrics = [
    {
      label: "Internal",
      value: internal,
      color: "#282c52",
    },
    {
      label: "Outsourced",
      value: outsourced,
      color: "#9ba9c1",
    },
  ];

  return (
    <Card
      surface="default"
      padding="sm"
      className={`${styles.whiteCard} ${styles.analyticsCard} rounded-xl`}
    >
      <CardHeading
        title="Workforce Distribution"
        icon={Users}
      />

      <div className="border-t border-[#e9ecf1]" />

      {/* LARGE CENTRED DONUT */}

      <div className={styles.chartStage}>
        <AnimatedRing
          percentage={internalPercentage}
          centerValue={total}
          centerLabel="Employees"
          color="#282c52"
          trackColor={
            total > 0
              ? "#9ba9c1"
              : "#e9ecf1"
          }
          strokeWidth={15}
          size={138}
        />
      </div>

      {/* HORIZONTAL METRICS BELOW CHART */}

      <div className={styles.analyticsMetrics}>
        {metrics.map(
          (metric, index) => (
            <div
              key={metric.label}
              className={styles.analyticsMetric}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{
                    backgroundColor:
                      metric.color,
                  }}
                />

                <p className={styles.metricLabel}>
                  {metric.label}
                </p>
              </div>

              <p
                className={`mt-1 ${styles.metricValue}`}
              >
                {metric.value.toLocaleString(
                  "en-AE",
                )}
              </p>

              <div
                role="progressbar"
                aria-label={`${metric.label} workforce share`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={getPercentage(
                  metric.value,
                  total,
                )}
                className={`mt-2 ${styles.metricTrack}`}
              >
                <div
                  className={styles.metricFill}
                  style={{
                    width: `${getPercentage(
                      metric.value,
                      total,
                    )}%`,
                    backgroundColor:
                      metric.color,
                    animationDelay: `${280 + index * 100
                      }ms`,
                  }}
                />
              </div>

              <p
                className={`mt-1.5 ${styles.metricPercentage}`}
              >
                {formatPercentage(
                  metric.value,
                  total,
                )}
              </p>
            </div>
          ),
        )}
      </div>
    </Card>
  );
}

/* ===================================================
   EMIRATISATION — REDESIGNED
=================================================== */

function HREmiratisation() {
  const { data } = useHRData();
  const HR_WORKFORCE = data.workforce;
  const eligible =
    HR_WORKFORCE.eligibleEmployees;

  const nationals =
    HR_WORKFORCE.uaeNationals;

  const otherEligible = Math.max(
    0,
    eligible - nationals,
  );

  const rate = getPercentage(
    nationals,
    eligible,
  );

  return (
    <Card
      surface="default"
      padding="sm"
      className={`${styles.whiteCard} ${styles.analyticsCard} rounded-xl`}
    >
      {/* HEADER */}

      <div className="flex shrink-0 items-center justify-between gap-2">
        <h2 className={styles.heading}>
          Emiratisation
        </h2>

        <ShieldCheck
          className="size-4 shrink-0 text-[#438b72]"
          strokeWidth={1.7}
          aria-hidden="true"
        />
      </div>

      <div className="border-t border-[#e9ecf1]" />

      {/* LARGE CENTRED GREEN PROGRESS RING */}

      <div className={styles.chartStage}>
        <AnimatedRing
          percentage={rate}
          centerValue={formatPercentage(
            nationals,
            eligible,
          )}
          centerLabel="Current rate"
          color="#438b72"
          trackColor="#e5eeeb"
          valueColor="#267353"
          rounded
          strokeWidth={14}
          size={138}
        />
      </div>

      {/* EMPLOYEE BREAKDOWN BELOW CHART */}

      <div className={styles.analyticsMetrics}>
        <div className={styles.analyticsMetric}>
          <p className={styles.metricLabel}>
            UAE Nationals
          </p>

          <p
            className={`mt-1 ${styles.metricValue} ${styles.green}`}
            style={{
              color: "#267353",
            }}
          >
            {nationals.toLocaleString(
              "en-AE",
            )}
          </p>
        </div>

        <div className={styles.analyticsMetric}>
          <p className={styles.metricLabel}>
            Other eligible staff
          </p>

          <p
            className={`mt-1 ${styles.metricValue}`}
          >
            {otherEligible.toLocaleString(
              "en-AE",
            )}
          </p>
        </div>
      </div>

      {/* ELIGIBLE WORKFORCE */}

      <div className={styles.analyticsFooter}>
        <span className={styles.muted}>
          Eligible workforce
        </span>

        <span className="text-xs font-semibold text-[#282c52] tabular-nums">
          {eligible.toLocaleString(
            "en-AE",
          )}
        </span>
      </div>
    </Card>
  );
}

/* ===================================================
   EMPLOYEE LIFECYCLE — UNCHANGED
=================================================== */

function HREmployeeLifecycle() {
  const { data } = useHRData();
  const HR_EMPLOYEE_LIFECYCLE = data.lifecycle;
  const items: AttentionItem[] = [
    {
      title: "Upcoming Joiners",
      value:
        HR_EMPLOYEE_LIFECYCLE.upcomingJoiners,
      icon: UserRoundPlus,
      color: "#267353",
    },
    {
      title: "Expiring Contracts",
      value:
        HR_EMPLOYEE_LIFECYCLE.expiringContracts,
      icon: FileClock,
      color: "#956017",
    },
    {
      title: "Expiring Documents",
      value:
        HR_EMPLOYEE_LIFECYCLE.expiringDocuments,
      icon: Files,
      color: "#956017",
    },
    {
      title: "Terminations in Progress",
      value:
        HR_EMPLOYEE_LIFECYCLE.terminationsInProgress,
      icon: UserRoundMinus,
      color: "#282c52",
    },
  ];

  return (
    <Card
      surface="default"
      padding="sm"
      className={`${styles.whiteCard} h-full gap-2 rounded-xl p-3.5`}
    >
      <CardHeading
        title="Employee Lifecycle"
        icon={ContactRound}
      />

      <div className="flex flex-1 flex-col justify-center divide-y divide-[#e9ecf1] border-t border-[#e9ecf1]">
        {items.map((item) => (
          <HRListRow
            key={item.title}
            item={item}
            compact
          />
        ))}
      </div>
    </Card>
  );
}

/* ===================================================
   MAIN HR DASHBOARD
=================================================== */

export default function HRDashboard({ hideBanner = false }: { hideBanner?: boolean } = {}) {
  const [selectedRoute, setSelectedRoute] = useState<HRRouteFilter>("all");
  const [activeView, setActiveView] = useState<HRActivityView>("pending");

  const query = useQuery({
    queryKey: ["dashboard", "hr"],
    queryFn: ({ signal }) => fetchDashboard<HRDashboardData>("hr", signal),
    staleTime: 60_000,
  });

  function handleRouteSelection(route: HRRouteFilter) {
    setSelectedRoute(route);
    setActiveView("pending");
  }

  if (query.isPending) {
    return (
      <main
        className={`${styles.dashboard} mx-auto flex w-full flex-col gap-3 px-4 pb-5 sm:px-6`}
      >
        <PageBarBreadcrumbs crumbs={BREADCRUMBS} />
        <DashboardLoadingSkeleton />
      </main>
    );
  }

  if (query.isError) {
    return (
      <main
        className={`${styles.dashboard} mx-auto flex w-full flex-col gap-3 px-4 pb-5 sm:px-6`}
      >
        <PageBarBreadcrumbs crumbs={BREADCRUMBS} />
        <DashboardErrorState
          message={query.error.message}
          onRetry={() => query.refetch()}
        />
      </main>
    );
  }

  const data = query.data;
  const pendingSummary = getHRPendingSummary(data.pendingRequisitions);
  const decisionSummary = getHRDecisionSummary(data.decisions);

  return (
    <HRDashboardContext.Provider
      value={{ data, pendingSummary, decisionSummary }}
    >
      <main
        className={`${styles.dashboard} mx-auto flex w-full flex-col gap-3 px-4 pb-5 sm:px-6`}
      >
        <PageBarBreadcrumbs crumbs={BREADCRUMBS} />

        {!hideBanner && (
          <div
            className={`${styles.enter} flex flex-wrap items-end justify-between gap-2`}
          >
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-[#282c52]">
                My Dashboard
              </h2>
              <p className={`mt-1 ${styles.muted}`}>
                Human Resources workspace
              </p>
            </div>

            <DashboardFreshness
              updatedAt={data.updatedAt}
              isFetching={query.isFetching}
              onRefresh={() => query.refetch()}
              className={styles.muted}
            />
          </div>
        )}

        {!hideBanner && <HRWelcomeBanner summary={pendingSummary} profile={data.profile} />}

        {!hideBanner && <YearReviewStrip />}

        <HROverview />

        <section
          className={`${styles.primaryGrid} ${styles.enter} ${styles.delayOne}`}
        >
          <HRRequisitionOverview />
          <HRAttentionRequired />
        </section>

        <section
          className={`${styles.secondaryGrid} ${styles.enter} ${styles.delayTwo}`}
        >
          <HRManpowerDemand
            selectedRoute={selectedRoute}
            onRouteSelect={handleRouteSelection}
          />
          <HRDecisionSummary />
        </section>

        <section
          className={`${styles.workforceGrid} ${styles.enter} ${styles.delayThree}`}
        >
          <HRWorkforceDistribution />
          <HREmiratisation />
          <HREmployeeLifecycle />
        </section>

        <section className={`${styles.enter} ${styles.delayFour} min-w-0`}>
          <HRActivityCentre
            key={`${selectedRoute}-${activeView}`}
            route={selectedRoute}
            onRouteChange={setSelectedRoute}
            activeView={activeView}
            onViewChange={setActiveView}
            pendingRequisitions={data.pendingRequisitions}
            returnedRequisitions={data.returnedRequisitions}
            decisions={data.decisions}
            leaveApprovals={data.leaveApprovals}
            myLeaves={data.myLeaves}
          />
        </section>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#dfe3e9] pt-2">
          <span className={styles.muted}>DIEZ Outsource Management System</span>
          <span className={styles.muted}>HR Dashboard</span>
        </div>
      </main>
    </HRDashboardContext.Provider>
  );
}