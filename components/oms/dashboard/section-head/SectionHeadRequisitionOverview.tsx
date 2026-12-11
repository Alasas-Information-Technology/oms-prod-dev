"use client";

import Link from "next/link";

import {
  ArrowRight,
} from "lucide-react";

import {
  Card,
} from "@/components/ui/card";

import {
  Button,
} from "@/components/ui/button";

import {
  DistributionBar,
} from "@/components/oms/dashboard/DistributionBar";

import {
  getSectionHeadSummary,
  type SectionHeadRequisition,
} from "@/lib/fixtures/section-head-dashboard.fixtures";

interface SectionHeadRequisitionOverviewProps {
  requests: SectionHeadRequisition[];
}

export function SectionHeadRequisitionOverview({
  requests,
}: SectionHeadRequisitionOverviewProps) {
  const summary = getSectionHeadSummary(requests);

  const statuses = [
    {
      label: "My Approval",
      value: summary.myApproval,
      color: "#f59e0b",
      textColor: "text-amber-600",
    },
    {
      label: "In Progress",
      value: summary.inProgress,
      color: "#60a5fa",
      textColor: "text-blue-600",
    },
    {
      label: "Approved",
      value: summary.approved,
      color: "#10b981",
      textColor: "text-emerald-600",
    },
    {
      label: "Rejected",
      value: summary.rejected,
      color: "#ef4444",
      textColor: "text-red-600",
    },
  ];

  const statistics = [
    {
      label: "Total",
      value: summary.total,
      textColor: "text-foreground",
    },
    ...statuses,
  ];

  const distribution = statuses.map((status) => ({
    label: status.label,
    value: status.value,
    color: status.color,
    percent: summary.total
      ? (status.value / summary.total) * 100
      : 0,
  }));

  return (
    <Card
      padding="sm"
      className="gap-3 rounded-xl"
    >

      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-2">

        <div>
          <h2 className="text-sm font-semibold text-foreground">
            Requisition Overview
          </h2>

          <p className="mt-0.5 text-xs text-muted-foreground">
            Monitor requisitions within your section
          </p>
        </div>

        <Button
          asChild
          variant="outline"
          size="sm"
        >
          <Link href="/app/requests">
            View Requisitions

            <ArrowRight className="size-3.5" />
          </Link>
        </Button>

      </div>

      {/* REQUISITION STATISTICS */}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {statistics.map((statistic) => (
          <div
            key={statistic.label}
            className="flex flex-col items-center justify-center gap-1.5 rounded-lg bg-muted/35 px-2 py-3"
          >
            <span
              className={`text-xl font-semibold leading-none tabular-nums ${statistic.textColor}`}
            >
              {statistic.value}
            </span>

            <span className="text-center text-[11px] font-medium text-muted-foreground">
              {statistic.label}
            </span>
          </div>
        ))}
      </div>

      {/* EXISTING DISTRIBUTION BAR */}

      {summary.total > 0 ? (
        <DistributionBar
          segments={distribution}
          interactive={false}
        />
      ) : (
        <div className="rounded-lg bg-muted/30 px-4 py-3 text-center text-xs text-muted-foreground">
          No requisitions available.
        </div>
      )}

    </Card>
  );
}