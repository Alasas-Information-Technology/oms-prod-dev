"use client";

import Link from "next/link";

import { CalendarDays, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  WidgetShell,
} from "@/components/oms/dashboard/WidgetShell";

import {
  DashboardListRow,
} from "@/components/oms/dashboard/DashboardListRow";

import type {
  RequestorLeaveItem,
} from "@/lib/fixtures/requestor-dashboard.fixtures";

interface RequestorLeaveProps {
  requests: RequestorLeaveItem[];
  embedded?: boolean;
}

export function RequestorApplyLeaveButton() {
  return (
    <Button
      asChild
      variant="outline"
      size="sm"
      className="h-7 gap-1 text-[11px]"
    >
      <Link href="/app/me/leave">
        <Plus className="size-3" />

        Apply Leave
      </Link>
    </Button>
  );
}

export function RequestorLeave({
  requests,
  embedded = false,
}: RequestorLeaveProps) {
  const content = (
    <div className="flex flex-col gap-1">

      {requests.slice(0, 2).map((request) => (
        <DashboardListRow
          key={request.id}
          icon={CalendarDays}
          iconBg="bg-primary/10"
          iconColor="text-primary"
          className="h-12 min-h-0 rounded-md"
          title={
            <span className="text-xs font-medium">
              {request.leaveType}
            </span>
          }
          subtitle={
            <span className="text-[11px]">
              {request.dates}
            </span>
          }
          trailing={
            <Badge
              tone={
                request.status === "Approved"
                  ? "success"
                  : request.status === "Rejected"
                    ? "danger"
                    : "warning"
              }
              className="text-[10px]"
            >
              {request.status}
            </Badge>
          }
        />
      ))}

      {requests.length === 0 && (
        <div className="flex min-h-[100px] items-center justify-center text-xs text-muted-foreground">
          No recent leave applications.
        </div>
      )}

    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <WidgetShell
      title="My Leave"
      minHeight={0}
      className="gap-2 rounded-xl"
      headerActions={
        <RequestorApplyLeaveButton />
      }
    >
      {content}
    </WidgetShell>
  );
}