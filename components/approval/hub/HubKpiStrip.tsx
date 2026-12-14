"use client";

import {
  Inbox,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  Timer,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { HubKpis, HubTabCounts } from "@/lib/approval/types";

interface HubKpiStripProps {
  kpis?: HubKpis | null;
  counts?: HubTabCounts | null;
  isLoading?: boolean;
}

export function HubKpiStrip({
  kpis,
  counts,
  isLoading,
}: HubKpiStripProps) {
  if (isLoading && !kpis) {
    return (
      <div className="grid gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (!kpis && !counts) return null;

  const waitingForMeCount = counts?.mine ?? kpis?.waitingForMe ?? 0;
  const overdueCount = kpis?.overdue ?? 0;
  const inProgressCount = counts?.progress ?? kpis?.inProgress ?? 0;
  const approvedCount = kpis?.approvedThisMonth ?? 0;
  const rejectedCount = kpis?.rejectedThisMonth ?? 0;
  const turnaroundDays = kpis?.avgTurnaroundDays ? Number(kpis.avgTurnaroundDays).toFixed(1) : "0.0";

  const iconTones = {
    primary: "bg-primary/10 text-primary",
    danger: "bg-destructive/10 text-destructive",
    neutral: "bg-muted text-muted-foreground",
    info: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
    success: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    muted: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
    accent: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
  };
  const tiles = [
    {
      id: "mine",
      label: "Waiting for me",
      value: waitingForMeCount,
      icon: Inbox,
      tone: "primary" as const,
    },
    {
      id: "overdue",
      label: "Overdue",
      value: overdueCount,
      icon: AlertTriangle,
      tone: overdueCount > 0 ? ("danger" as const) : ("neutral" as const),
    },
    {
      id: "progress",
      label: "In progress",
      value: inProgressCount,
      icon: Clock,
      tone: "info" as const,
    },
    {
      id: "approved",
      label: "Approved this month",
      value: approvedCount,
      icon: CheckCircle2,
      tone: "success" as const,
    },
    {
      id: "rejected",
      label: "Rejected this month",
      value: rejectedCount,
      icon: XCircle,
      tone: "muted" as const,
    },
    {
      id: "turnaround",
      label: "Average turnaround",
      value: `${turnaroundDays}d`,
      icon: Timer,
      tone: "accent" as const,
    },
  ];

  return (
    <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-1">
      {[
        { title: "Current workload", metrics: tiles.slice(0, 3) },
        { title: "Decision outcomes", metrics: tiles.slice(3) },
      ].map(({ title, metrics }) => (
        <section key={title}>
          <h2 className="mb-2 text-sm font-semibold">{title}</h2>
          <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {metrics.map(metric => (
              <div key={metric.id} className="flex items-center gap-3 px-4 py-3.5 text-sm">
                <span className={`grid size-7 shrink-0 place-items-center rounded-md ${iconTones[metric.tone]}`}>
                  <metric.icon aria-hidden="true" className="size-4" />
                </span>
                <span>{metric.label}</span>
                <strong className="ml-auto text-lg font-semibold tabular-nums">{metric.value}</strong>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
