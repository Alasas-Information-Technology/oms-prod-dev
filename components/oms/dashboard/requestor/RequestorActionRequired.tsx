"use client";

import {
  Undo2,
  FilePenLine,
} from "lucide-react";

import {
  WidgetShell,
} from "@/components/oms/dashboard/WidgetShell";

import {
  DashboardListRow,
} from "@/components/oms/dashboard/DashboardListRow";

interface RequestorActionRequiredProps {
  returnedCount: number;
  draftCount: number;
}

export function RequestorActionRequired({
  returnedCount,
  draftCount,
}: RequestorActionRequiredProps) {
  return (
    <WidgetShell
      title="Action Required"
      minHeight={0}
      className="h-full gap-2 rounded-lg border-border/70 shadow-none"
    >
      <div className="divide-y divide-border/70">

        <DashboardListRow
          icon={Undo2}
          iconColor="text-muted-foreground"
          iconBg="bg-muted/40"
          className="min-h-12 rounded-none"
          title={
            <span className="text-xs font-medium">
              Returned requisitions
            </span>
          }
          subtitle={
            <span className="text-[11px] text-muted-foreground">
              Review and resubmit
            </span>
          }
          trailing={
            <span
              className={`text-lg font-semibold tabular-nums ${
                returnedCount > 0
                  ? "text-amber-700 dark:text-amber-400"
                  : "text-foreground"
              }`}
            >
              {returnedCount}
            </span>
          }
        />

        <DashboardListRow
          icon={FilePenLine}
          iconColor="text-muted-foreground"
          iconBg="bg-muted/40"
          className="min-h-12 rounded-none"
          title={
            <span className="text-xs font-medium">
              Incomplete drafts
            </span>
          }
          subtitle={
            <span className="text-[11px] text-muted-foreground">
              Continue your requisitions
            </span>
          }
          trailing={
            <span className="text-lg font-semibold tabular-nums">
              {draftCount}
            </span>
          }
        />

      </div>
    </WidgetShell>
  );
}