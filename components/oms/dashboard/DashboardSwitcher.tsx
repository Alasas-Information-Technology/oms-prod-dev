"use client";

import {
  LayoutDashboard,
} from "lucide-react";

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

const DASHBOARDS: {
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
    available: false,
  },
  {
    value: "hr",
    label: "HR",
    available: false,
  },
  {
    value: "vp",
    label: "VP",
    available: false,
  },
];

interface DashboardSwitcherProps {
  value: DashboardView;
  onChange: (value: DashboardView) => void;
}

export function DashboardSwitcher({
  value,
  onChange,
}: DashboardSwitcherProps) {
  return (
    <div className="flex items-center justify-end gap-2">

      <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
        Dashboard View
      </span>

      <Select
        value={value}
        onValueChange={(nextValue) => {
          const selected = DASHBOARDS.find(
            (dashboard) =>
              dashboard.value === nextValue &&
              dashboard.available,
          );

          if (selected) {
            onChange(selected.value);
          }
        }}
      >
        <SelectTrigger
          size="md"
          className="w-[210px]"
          aria-label="Select dashboard"
        >
          <div className="flex items-center gap-2">
            <LayoutDashboard className="size-4 text-muted-foreground" />

            <SelectValue />
          </div>
        </SelectTrigger>

        <SelectContent align="end">
          {DASHBOARDS.map((dashboard) => (
            <SelectItem
              key={dashboard.value}
              value={dashboard.value}
              disabled={!dashboard.available}
            >
              {dashboard.label}

              {!dashboard.available && (
                <span className="ml-2 text-[10px] text-muted-foreground">
                  Coming soon
                </span>
              )}
            </SelectItem>
          ))}
        </SelectContent>

      </Select>

    </div>
  );
}