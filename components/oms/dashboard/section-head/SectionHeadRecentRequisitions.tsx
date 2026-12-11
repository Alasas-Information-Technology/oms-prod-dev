"use client";

import {
  ClipboardList,
} from "lucide-react";

import {
  Badge,
} from "@/components/ui/badge";

import {
  WidgetShell,
} from "@/components/oms/dashboard/WidgetShell";

import {
  DashboardListRow,
} from "@/components/oms/dashboard/DashboardListRow";

import type {
  SectionHeadRequisition,
} from "@/lib/fixtures/section-head-dashboard.fixtures";

interface SectionHeadRecentRequisitionsProps {
  requests: SectionHeadRequisition[];
}

function getStatusTone(
  status: SectionHeadRequisition["status"],
) {
  switch (status) {
    case "Approved":
      return "success" as const;

    case "My Approval":
      return "warning" as const;

    case "In Progress":
      return "accent" as const;

    case "Rejected":
      return "danger" as const;

    default:
      return "neutral" as const;
  }
}

export function SectionHeadRecentRequisitions({
  requests,
}: SectionHeadRecentRequisitionsProps) {
  const recentRequests = requests.slice(0, 3);

  return (
    <WidgetShell
      title="Recent Requisitions"
      scopeLabel="View all"
      href="/app/requests"
      minHeight={0}
      className="h-full gap-2 rounded-xl"
    >
      <div className="flex flex-col gap-1.5">

        {recentRequests.map((request) => (
          <DashboardListRow
            key={request.id}
            icon={ClipboardList}
            iconColor="text-primary"
            iconBg="bg-primary/10"
            className="h-12"
            title={
              <span className="text-xs font-medium">
                {request.position}
              </span>
            }
            subtitle={
              <span className="text-[11px] text-muted-foreground">
                {request.id}
              </span>
            }
            trailing={
              <Badge
                tone={getStatusTone(request.status)}
                className="text-[10px]"
              >
                {request.status === "My Approval"
                  ? "Pending"
                  : request.status}
              </Badge>
            }
          />
        ))}

        {recentRequests.length === 0 && (
          <div className="flex min-h-[120px] flex-col items-center justify-center gap-2 text-muted-foreground">
            <ClipboardList className="size-6" />

            <p className="text-xs">
              No recent requisitions.
            </p>
          </div>
        )}

      </div>
    </WidgetShell>
  );
}