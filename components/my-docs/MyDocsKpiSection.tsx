
"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  FileQuestion,
  Files,
} from "lucide-react";

import { SimpleKpiCard } from "@/components/budget/SimpleKpiCard";
import {
  type DocsKpi,
  getDocCounts,
} from "@/lib/my-docs";

type Props = {
  counts: ReturnType<typeof getDocCounts>;
  active: DocsKpi;
  onSelect: (filter: DocsKpi) => void;
};

const cards = [
  {
    key: "all",
    title: "Total Documents",
    icon: Files,
    color: "#2b7fff",
    iconColor: "text-blue-600",
    iconBg: "bg-blue-100",
  },
  {
    key: "verified",
    title: "Verified",
    icon: CheckCircle2,
    color: "#00b981",
    iconColor: "text-emerald-600",
    iconBg: "bg-emerald-100",
  },
  {
    key: "expiring",
    title: "Expiring Soon",
    icon: Clock3,
    color: "#ff9f1c",
    iconColor: "text-orange-600",
    iconBg: "bg-orange-100",
  },
  {
    key: "action",
    title: "Action Required",
    icon: AlertTriangle,
    color: "#f43f5e",
    iconColor: "text-rose-600",
    iconBg: "bg-rose-100",
  },
  {
    key: "missing",
    title: "Missing",
    icon: FileQuestion,
    color: "#64748b",
    iconColor: "text-slate-600",
    iconBg: "bg-slate-100",
  },
] as const;

export function MyDocsKpiSection({
  counts,
  active,
  onSelect,
}: Props) {
  return (
    <section
      aria-label="Document summary"
      className="w-full min-w-0"
    >
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {cards.map((card) => (
          <SimpleKpiCard
            key={card.key}
            title={card.title}
            value={counts[card.key]}
            icon={card.icon}
            color={card.color}
            iconColor={card.iconColor}
            iconBg={card.iconBg}
            isActive={active === card.key}
            onClick={() => onSelect(card.key)}
          />
        ))}
      </div>
    </section>
  );
}
