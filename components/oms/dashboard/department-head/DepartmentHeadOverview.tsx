"use client";

import {
  Network,
  Users,
  ContactRound,
  ClipboardCheck,
} from "lucide-react";

import { Card } from "@/components/ui/card";

import type {
  DepartmentSummary,
} from "@/lib/fixtures/department-head-dashboard.fixtures";

import styles from "./DepartmentHeadDashboard.module.css";

interface DepartmentHeadOverviewProps {
  summary: DepartmentSummary;
}

export function DepartmentHeadOverview({
  summary,
}: DepartmentHeadOverviewProps) {
  const cards = [
    {
      title: "Total Sections",
      value: summary.totalSections,
      description: "Under your department",
      icon: Network,
      iconClass:
        "bg-secondary/10 text-secondary dark:bg-secondary-light/10 dark:text-secondary-light",
    },
    {
      title: "Internal Workforce",
      value: summary.internalCount,
      description: "Across all sections",
      icon: Users,
      iconClass:
        "bg-info/10 text-primary-dark",
    },
    {
      title: "Outsource Workforce",
      value: summary.outsourcedCount,
      description: "Across all sections",
      icon: ContactRound,
      iconClass:
        "bg-primary/10 text-primary",
    },
    {
      title: "Pending Approvals",
      value: summary.pending,
      description:
        summary.pending > 0
          ? "Requires your attention"
          : "No outstanding approvals",
      icon: ClipboardCheck,
      iconClass:
        summary.pending > 0
          ? "bg-warning/10 text-foreground dark:text-warning"
          : "bg-success/10 text-success",
    },
  ];

  return (
    <section
      aria-label="Department summary"
      className="grid grid-cols-2 gap-4 xl:grid-cols-4"
    >

      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <Card
            key={card.title}
            surface="default"
            padding="sm"
            className={`${styles.kpi} min-w-0 gap-4 rounded-2xl border-border/70 bg-card shadow-none hover:shadow-none`}
          >

            <div className="flex items-start justify-between gap-3">

              <div
                className={`flex size-11 items-center justify-center rounded-xl ${card.iconClass}`}
              >

                <Icon
                  strokeWidth={1.8}
                  className="size-5"
                  aria-hidden="true"
                />

              </div>

            </div>

            <div className="min-w-0">

              <p className="text-sm font-medium text-muted-foreground">
                {card.title}
              </p>

              <p className="mt-1 break-words text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                {card.value.toLocaleString("en-AE")}
              </p>

              <p className="mt-2 text-xs text-muted-foreground">
                {card.description}
              </p>

            </div>

          </Card>
        );
      })}

    </section>
  );
}