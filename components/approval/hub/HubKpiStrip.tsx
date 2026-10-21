"use client";

import React from "react";
import {
  Inbox,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  Timer,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { HubKpis, HubTabCounts, HubTabType } from "@/lib/approval/types";
import { cn } from "@/lib/utils";

interface HubKpiStripProps {
  kpis?: HubKpis | null;
  counts?: HubTabCounts | null;
  activeTab: HubTabType;
  overdueOnly: boolean;
  onSelectTab: (tab: HubTabType) => void;
  onToggleOverdue: () => void;
  isLoading?: boolean;
}

export function HubKpiStrip({
  kpis,
  counts,
  activeTab,
  overdueOnly,
  onSelectTab,
  onToggleOverdue,
  isLoading,
}: HubKpiStripProps) {
  if (isLoading && !kpis) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  const waitingForMeCount = counts?.mine ?? kpis?.waitingForMe ?? 0;
  const overdueCount = kpis?.overdue ?? 0;
  const inProgressCount = counts?.progress ?? kpis?.inProgress ?? 0;
  const approvedCount = kpis?.approvedThisMonth ?? 0;
  const rejectedCount = kpis?.rejectedThisMonth ?? 0;
  const turnaroundDays = kpis?.avgTurnaroundDays ? Number(kpis.avgTurnaroundDays).toFixed(1) : "0.0";

  const tiles = [
    {
      id: "mine",
      label: "Waiting for me",
      value: waitingForMeCount,
      icon: Inbox,
      tone: "primary" as const,
      active: activeTab === "mine" && !overdueOnly,
      onClick: () => onSelectTab("mine"),
      subtext: "Tasks requiring my decision",
    },
    {
      id: "overdue",
      label: "Overdue",
      value: overdueCount,
      icon: AlertTriangle,
      tone: overdueCount > 0 ? ("danger" as const) : ("neutral" as const),
      active: overdueOnly,
      onClick: onToggleOverdue,
      subtext: overdueCount > 0 ? "Action required past SLA" : "Within deadline",
    },
    {
      id: "progress",
      label: "In progress",
      value: inProgressCount,
      icon: Clock,
      tone: "info" as const,
      active: activeTab === "progress" && !overdueOnly,
      onClick: () => onSelectTab("progress"),
      subtext: "Active in workflow",
    },
    {
      id: "approved",
      label: "Approved this month",
      value: approvedCount,
      icon: CheckCircle2,
      tone: "success" as const,
      active: false,
      onClick: () => onSelectTab("completed"),
      subtext: "Fully approved items",
    },
    {
      id: "rejected",
      label: "Rejected this month",
      value: rejectedCount,
      icon: XCircle,
      tone: "muted" as const,
      active: false,
      onClick: () => onSelectTab("completed"),
      subtext: "Declined or closed",
    },
    {
      id: "turnaround",
      label: "Average turnaround",
      value: `${turnaroundDays}d`,
      icon: Timer,
      tone: "accent" as const,
      active: false,
      subtext: "Calendar days to decide",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
      {tiles.map((t) => {
        const Icon = t.icon;
        const isClickable = Boolean(t.onClick);

        return (
          <Card
            key={t.id}
            onClick={t.onClick}
            className={cn(
              "relative overflow-hidden transition-all border shadow-xs select-none",
              isClickable && "cursor-pointer hover:border-border/80 hover:shadow-sm active:scale-[0.99]",
              t.active
                ? "border-primary/60 ring-2 ring-primary/20 bg-card shadow-sm"
                : "bg-card border-border",
              t.tone === "danger" && overdueCount > 0 && "border-destructive/40 bg-destructive/[0.02]",
            )}
          >
            <CardContent className="p-3.5 flex flex-col justify-between h-full">
              <div className="flex items-center justify-between gap-1 mb-2">
                <span className="text-xs font-semibold text-muted-foreground truncate uppercase tracking-wider">
                  {t.label}
                </span>
                <div
                  className={cn(
                    "flex items-center justify-center w-7 h-7 rounded-md shrink-0",
                    t.tone === "primary" && "bg-primary/10 text-primary",
                    t.tone === "danger" && "bg-destructive/10 text-destructive",
                    t.tone === "info" && "bg-secondary/15 text-secondary-dark dark:text-secondary",
                    t.tone === "success" && "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
                    t.tone === "muted" && "bg-muted text-muted-foreground",
                    t.tone === "accent" && "bg-accent/10 text-accent",
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold tracking-tight text-foreground font-display">
                  {t.value}
                </div>
                <div className="text-[11px] text-muted-foreground/80 mt-0.5 truncate">
                  {t.subtext}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
