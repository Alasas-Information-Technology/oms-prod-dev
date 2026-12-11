"use client";

import { Undo2, FilePenLine } from "lucide-react";

import {
  WidgetShell,
} from "@/components/oms/dashboard/WidgetShell";

import {
  DashboardListRow,
} from "@/components/oms/dashboard/DashboardListRow";

interface RequestorActionRequiredProps {
  returnedCount: number;
  draftCount: number;
  embedded?: boolean;
}

export function RequestorActionRequired({
  returnedCount,
  draftCount,
  embedded = false,
}: RequestorActionRequiredProps) {
  const content = (
    <div className="flex flex-col gap-1">

      <DashboardListRow
        icon={Undo2}
        iconColor="text-muted-foreground"
        iconBg="bg-muted/40"
        className="h-12 min-h-0 rounded-md"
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
        className="h-12 min-h-0 rounded-md"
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
  );

  if (embedded) {
    return content;
  }

  return (
    <WidgetShell
      title="Action Required"
      minHeight={0}
      className="gap-2 rounded-lg border-border/70 shadow-none"
    >
      {content}
    </WidgetShell>
  );
}