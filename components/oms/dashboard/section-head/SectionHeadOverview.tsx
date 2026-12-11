"use client";

import {
  Users,
  ContactRound,
  ClipboardList,
  ClipboardCheck,
} from "lucide-react";

import {
  SimpleKpiCard,
} from "@/components/budget/SimpleKpiCard";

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
      icon: Users,
      color: "#2563eb",
      iconColor: "text-blue-600",
      iconBg: "bg-blue-50 dark:bg-blue-500/15",
    },
    {
      title: "Outsource Workforce",
      value: outsourcedCount,
      icon: ContactRound,
      color: "#059669",
      iconColor: "text-emerald-600",
      iconBg: "bg-emerald-50 dark:bg-emerald-500/15",
    },
    {
      title: "Pending Requisitions",
      value: pendingRequisitions,
      icon: ClipboardList,
      color: "#d97706",
      iconColor: "text-amber-600",
      iconBg: "bg-amber-50 dark:bg-amber-500/15",
    },
    {
      title: "Pending Work Approvals",
      value: pendingWorkApprovals,
      icon: ClipboardCheck,
      color: "#dc2626",
      iconColor: "text-red-600",
      iconBg: "bg-red-50 dark:bg-red-500/15",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {cards.map((card) => (
        <SimpleKpiCard
          key={card.title}
          title={card.title}
          value={card.value}
          icon={card.icon}
          color={card.color}
          iconColor={card.iconColor}
          iconBg={card.iconBg}
          compact
        />
      ))}
    </div>
  );
}