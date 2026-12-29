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
      className="grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-4"
    >

      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <Card
            key={card.title}
            surface="default"
            padding="sm"
            className={`${styles.kpi} flex min-w-0 flex-col gap-2.5 rounded-xl border-border/70 bg-card shadow-none hover:shadow-none`}
          >

            {/* ICON AND VALUE */}

            <div className="flex min-w-0 items-center justify-between gap-2">

              <div
                className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${card.iconClass}`}
              >

                <Icon
                  strokeWidth={1.8}
                  className="size-[18px]"
                  aria-hidden="true"
                />

              </div>

              <p className="min-w-0 text-xl font-semibold leading-none tracking-tight text-foreground tabular-nums 2xl:text-2xl">

                {card.value.toLocaleString("en-AE")}

              </p>

            </div>

            {/* TITLE AND DESCRIPTION */}

            <div className="min-w-0">

              <p
                title={card.title}
                className="truncate text-xs font-medium text-foreground"
              >
                {card.title}
              </p>

              <p
                title={card.description}
                className="mt-1 truncate text-[10px] leading-relaxed text-muted-foreground 2xl:text-[11px]"
              >
                {card.description}
              </p>

            </div>

          </Card>
        );
      })}

    </section>
  );
}