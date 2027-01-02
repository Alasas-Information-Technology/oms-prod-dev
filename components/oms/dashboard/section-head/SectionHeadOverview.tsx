"use client";

import {
  Users,
  ContactRound,
  ClipboardList,
  ClipboardCheck,
} from "lucide-react";

import { Card } from "@/components/ui/card";

import styles from "./SectionHeadDashboard.module.css";

interface SectionHeadOverviewProps {
  internalCount: number;
  outsourcedCount: number;
  pendingRequisitions: number;
  pendingWorkApprovals: number;
}

export function SectionHeadOverview({
  internalCount,
  outsourcedCount,
  pendingRequisitions,
  pendingWorkApprovals,
}: SectionHeadOverviewProps) {
  const cards = [
    {
      title: "Workforce",
      value: internalCount,
      description: "Internal employees",
      icon: Users,
      iconClass:
        "bg-secondary/10 text-secondary dark:bg-secondary-light/10 dark:text-secondary-light",
    },
    {
      title: "Outsource Workforce",
      value: outsourcedCount,
      description: "Outsourced employees",
      icon: ContactRound,
      iconClass:
        "bg-primary/10 text-primary",
    },
    {
      title: "Requisition Approvals",
      value: pendingRequisitions,
      description:
        pendingRequisitions > 0
          ? "Awaiting your decision"
          : "No pending requisitions",
      icon: ClipboardList,
      iconClass:
        "bg-info/10 text-primary-dark",
    },
    {
      title: "Work Approvals",
      value: pendingWorkApprovals,
      description:
        pendingWorkApprovals > 0
          ? "Awaiting your review"
          : "No outstanding work",
      icon: ClipboardCheck,
      iconClass:
        pendingWorkApprovals > 0
          ? "bg-warning/10 text-foreground dark:text-warning"
          : "bg-success/10 text-success",
    },
  ];

  return (
    <section
      aria-label="Section Head dashboard summary"
      className="grid grid-cols-2 gap-4 xl:grid-cols-4"
    >

      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <Card
            key={card.title}
            surface="bordered"
            padding="sm"
            className={`${styles.kpi} min-w-0 gap-4 rounded-2xl bg-card`}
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