"use client";

import { ClipboardList } from "lucide-react";

import {
  WidgetShell,
} from "@/components/oms/dashboard/WidgetShell";

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";

import type {
  RequestorRequisition,
} from "@/lib/fixtures/requestor-dashboard.fixtures";

interface RequestorRecentRequisitionsProps {
  requests: RequestorRequisition[];
}

function getStatusColor(
  status: RequestorRequisition["status"],
) {
  switch (status) {
    case "Approved":
      return "bg-[#438b72]";

    case "Pending":
      return "bg-[#d6a34d]";

    case "Rejected":
      return "bg-[#c66c6c]";

    case "Sent Back":
      return "bg-[#7882a5]";

    default:
      return "bg-slate-400";
  }
}

function getStatusLabel(
  request: RequestorRequisition,
) {
  if (request.status !== "Pending") {
    return request.status;
  }

  if (request.stage === "HR") {
    return "HR Review";
  }

  if (request.stage === "Finance") {
    return "Finance Review";
  }

  return request.stage || "Pending";
}

export function RequestorRecentRequisitions({
  requests,
}: RequestorRecentRequisitionsProps) {
  const recentRequests = requests.slice(0, 5);

  return (
    <WidgetShell
      title="Recent Requisitions"
      scopeLabel="View all"
      href="/app/requests?scope=mine"
      minHeight={0}
      className="h-full gap-3 rounded-lg border-border/70 shadow-none"
    >
      {recentRequests.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow className="border-y border-border/70 bg-muted/25">

              <TableHead className="h-9 px-3 text-[11px] font-medium text-muted-foreground">
                Requisition
              </TableHead>

              <TableHead className="h-9 px-3 text-[11px] font-medium text-muted-foreground">
                Position
              </TableHead>

              <TableHead className="h-9 px-3 text-[11px] font-medium text-muted-foreground">
                Current Status
              </TableHead>

            </TableRow>
          </TableHeader>

          <TableBody>
            {recentRequests.map((request) => (
              <TableRow
                key={request.id}
                className="border-border/60 transition-colors duration-150 hover:bg-muted/25"
              >
                <TableCell className="whitespace-nowrap px-3 py-3.5">
                  <span className="text-xs font-medium tabular-nums">
                    {request.id}
                  </span>
                </TableCell>

                <TableCell className="px-3 py-3.5">
                  <span className="text-xs font-medium">
                    {request.position}
                  </span>
                </TableCell>

                <TableCell className="whitespace-nowrap px-3 py-3.5">
                  <div className="flex items-center gap-2">

                    <span
                      className={`size-1.5 shrink-0 rounded-full ${getStatusColor(
                        request.status,
                      )}`}
                    />

                    <span className="text-xs text-muted-foreground">
                      {getStatusLabel(request)}
                    </span>

                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 text-muted-foreground">
          <ClipboardList
            className="size-6"
            strokeWidth={1.5}
          />

          <p className="text-xs">
            No recent requisitions.
          </p>
        </div>
      )}
    </WidgetShell>
  );
}