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
  | "hr";

interface DashboardSwitcherProps {
  views: DashboardView[];
  value: DashboardView;
  onChange: (value: DashboardView) => void;
}

const DASHBOARD_VIEWS: {
  value: DashboardView;
  label: string;
}[] = [
  {
    value: "outsource-team",
    label: "Outsource Team",
  },
  {
    value: "requestor",
    label: "Requestor",
  },
  {
    value: "section-head",
    label: "Section Head",
  },
  {
    value: "department-head",
    label: "Department Head",
  },
  {
    value: "hr",
    label: "HR",
  },
];

export function DashboardSwitcher({
  value,
  views,
  onChange,
}: DashboardSwitcherProps) {
  function handleChange(nextValue: string) {
    const selected = DASHBOARD_VIEWS.find(
      (view) =>
        view.value === nextValue &&
        views.includes(view.value),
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

        {DASHBOARD_VIEWS.filter(view => views.includes(view.value)).map((view) => (
          <SelectItem
            key={view.value}
            value={view.value}
            className="cursor-pointer text-sm"
          >
            {view.label}
          </SelectItem>
        ))}

      </SelectContent>

    </Select>
  );
}