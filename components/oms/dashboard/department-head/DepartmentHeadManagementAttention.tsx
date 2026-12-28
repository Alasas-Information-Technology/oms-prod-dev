"use client";

import {
  Bell,
  Clock,
  FileClock,
  FileWarning,
} from "lucide-react";

import { Card } from "@/components/ui/card";

import type {
  DepartmentSummary,
} from "@/lib/fixtures/department-head-dashboard.fixtures";

interface DepartmentHeadManagementAttentionProps {
  summary: DepartmentSummary;
}

export function DepartmentHeadManagementAttention({
  summary,
}: DepartmentHeadManagementAttentionProps) {
  const items = [
    {
      title: "Pending over 2 days",
      description:
        "Requisitions awaiting your approval",
      value: summary.overdue,
      icon: Clock,
      color:
        "text-amber-700 dark:text-amber-400",
    },
    {
      title: "Expiring contracts",
      description: "Within the next 30 days",
      value: summary.expiringContracts,
      icon: FileClock,
      color:
        "text-amber-700 dark:text-amber-400",
    },
    {
      title: "Expired contracts",
      description:
        "Renewal or replacement required",
      value: summary.expiredContracts,
      icon: FileWarning,
      color: "text-red-600 dark:text-red-400",
    },
  ];

  return (
    <Card
      surface="default"
      padding="sm"
      className="h-full min-w-0 gap-3 rounded-lg border-border/70 bg-card shadow-none hover:shadow-none"
    >

      <div className="flex h-9 shrink-0 items-center justify-between gap-3 border-b border-border/70">

        <h2 className="text-sm font-semibold tracking-tight text-foreground">
          Management Attention
        </h2>

        <Bell
          className="size-4 text-muted-foreground"
          strokeWidth={1.7}
          aria-hidden="true"
        />

      </div>

      <div className="flex flex-1 flex-col justify-center divide-y divide-border/70">

        {items.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="flex min-h-[42px] items-center gap-2.5 py-1.5"
            >

              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted/40">

                <Icon
                  className={`size-4 ${
                    item.value > 0
                      ? item.color
                      : "text-muted-foreground"
                  }`}
                  strokeWidth={1.7}
                  aria-hidden="true"
                />

              </div>

              <div className="min-w-0 flex-1">

                <p className="text-xs font-medium text-foreground">
                  {item.title}
                </p>

                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {item.description}
                </p>

              </div>

              <span
                className={`shrink-0 text-lg font-semibold tabular-nums ${
                  item.value > 0
                    ? item.color
                    : "text-muted-foreground"
                }`}
              >
                {item.value}
              </span>

            </div>
          );
        })}

      </div>

    </Card>
  );
}