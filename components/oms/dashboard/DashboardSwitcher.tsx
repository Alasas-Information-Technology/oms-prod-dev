"use client";

import { LayoutDashboard } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type DashboardView =
  | "outsource-team"
  | "requestor"
  | "section-head"
  | "department-head"
  | "hr"
  | "vp";

interface DashboardSwitcherProps {
  value: DashboardView;
  onChange: (value: DashboardView) => void;
}

const DASHBOARD_VIEWS: {
  value: DashboardView;
  label: string;
  available: boolean;
}[] = [
  {
    value: "outsource-team",
    label: "Outsource Team",
    available: true,
  },
  {
    value: "requestor",
    label: "Requestor",
    available: true,
  },
  {
    value: "section-head",
    label: "Section Head",
    available: true,
  },
  {
    value: "department-head",
    label: "Department Head",
    available: true,
  },
  {
    value: "hr",
    label: "HR",
    available: true,
  },
  {
    value: "vp",
    label: "VP",
    available: false,
  },
];

export function DashboardSwitcher({
  value,
  onChange,
}: DashboardSwitcherProps) {
  function handleChange(nextValue: string) {
    const selected = DASHBOARD_VIEWS.find(
      (view) =>
        view.value === nextValue &&
        view.available,
    );

    if (selected) {
      onChange(selected.value);
    }
  }

  return (
    <Select
      value={value}
      onValueChange={handleChange}
    >
      <SelectTrigger
        aria-label="Select dashboard view"
        className="h-10 w-full gap-2 rounded-lg border-border bg-card shadow-none sm:w-[210px]"
      >

        <div className="flex min-w-0 items-center gap-2">

          <LayoutDashboard
            className="size-4 shrink-0 text-muted-foreground"
            strokeWidth={1.8}
          />

          <SelectValue placeholder="Select Dashboard" />

        </div>

      </SelectTrigger>

      <SelectContent
        align="end"
        className="min-w-[210px] rounded-lg"
      >

        {DASHBOARD_VIEWS.map((view) => (
          <SelectItem
            key={view.value}
            value={view.value}
            disabled={!view.available}
            className="cursor-pointer text-sm"
          >
            {view.label}
          </SelectItem>
        ))}

      </SelectContent>

    </Select>
  );
}