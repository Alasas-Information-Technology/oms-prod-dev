"use client";

import {
  Users,
  ContactRound,
  ClipboardList,
  Undo2,
} from "lucide-react";

import { Card } from "@/components/ui/card";

import styles from "./RequestorDashboard.module.css";

interface RequestorOverviewProps {
  internalCount: number;
  outsourcedCount: number;
  pendingCount: number;
  returnedCount: number;
}

export function RequestorOverview({
  internalCount,
  outsourcedCount,
  pendingCount,
  returnedCount,
}: RequestorOverviewProps) {
  const cards = [
    {
      title: "Workforce",
      value: internalCount,
      description: "Internal employees",
      icon: Users,
      valueColor: "text-foreground",
    },
    {
      title: "Outsource Workforce",
      value: outsourcedCount,
      description: "External employees",
      icon: ContactRound,
      valueColor: "text-foreground",
    },
    {
      title: "Pending Requisitions",
      value: pendingCount,
      description: "Awaiting approval",
      icon: ClipboardList,
      valueColor: "text-foreground",
    },
    {
      title: "Returned Requisitions",
      value: returnedCount,
      description: "Requires attention",
      icon: Undo2,
      valueColor:
        returnedCount > 0
          ? "text-amber-700 dark:text-amber-400"
          : "text-foreground",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {cards.map((item) => (
        <Card
          key={item.title}
          padding="sm"
          className={`${styles.kpi} min-w-0 gap-3 rounded-lg border-border/70 shadow-none`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              {item.title}
            </span>

            <item.icon
              className="size-4 shrink-0 text-muted-foreground"
              strokeWidth={1.7}
            />
          </div>

          <div className="flex flex-col gap-1">
            <span
              className={`text-3xl font-semibold leading-none tracking-tight tabular-nums ${item.valueColor}`}
            >
              {item.value.toLocaleString("en-AE")}
            </span>

            <span className="text-[11px] text-muted-foreground">
              {item.description}
            </span>
          </div>
        </Card>
      ))}
    </div>
  );
}