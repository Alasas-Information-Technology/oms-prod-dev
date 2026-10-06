"use client";

import * as React from "react";
import {
  FileText,
  AlertOctagon,
  ArrowUpRight,
  TrendingUp,
  FilePlus2,
  FileCode,
  Filter,
  X,
  ArrowRight,
  Inbox,
} from "lucide-react";
import {
  IBudgetRequestDto,
  BudgetRequestType,
  BudgetRequestStatus,
  IBudgetRequestsSummaryCountDto,
} from "@/lib/types/budget.types";
import { useBudgetRequests } from "@/hooks/useBudget";
import { Amount } from "./Amount";
import { StatusBadge, OMSStatus } from "@/components/shared/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export interface BudgetRequestsSectionProps {
  periodId?: string;
  departmentId?: string;
  className?: string;
}

// ── Date Formatter: "3 Aug 2026" (Part 3 Rule 7) ──────────────────────────────
function formatRequestDate(isoString: string): string {
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    return d.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return isoString;
  }
}

// ── Map BudgetRequestStatus to OMSStatus for StatusBadge ───────────────────────
function mapRequestStatusToOms(status: BudgetRequestStatus): {
  omsStatus: OMSStatus;
  labelOverride?: string;
} {
  switch (status) {
    case "APPROVED":
      return { omsStatus: "approved", labelOverride: "Approved" };
    case "AWAITING_APPROVAL":
      return { omsStatus: "pending", labelOverride: "Awaiting Approval" };
    case "EXCEPTION":
      return { omsStatus: "rejected", labelOverride: "Exception" };
    case "REJECTED":
      return { omsStatus: "cancelled", labelOverride: "Rejected" };
    default:
      return { omsStatus: "waiting", labelOverride: status };
  }
}

// ── Request Type Config ───────────────────────────────────────────────────────
const TYPE_CONFIG: Record<
  BudgetRequestType,
  { label: string; icon: React.ElementType; badgeClass: string }
> = {
  UNBUDGETED: {
    label: "Unbudgeted",
    icon: FilePlus2,
    badgeClass: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20",
  },
  TOP_UP: {
    label: "Top-Up",
    icon: TrendingUp,
    badgeClass: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20",
  },
  AMENDMENT: {
    label: "Amendment",
    icon: FileCode,
    badgeClass: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20",
  },
  EXCEPTION: {
    label: "Exception",
    icon: AlertOctagon,
    badgeClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20",
  },
};

export function BudgetRequestsSection({
  periodId = "period-fy26",
  departmentId,
  className,
}: BudgetRequestsSectionProps) {
  const [selectedType, setSelectedType] = React.useState<BudgetRequestType | "ALL">("ALL");

  // Fetch Requests & Exceptions
  const { data: requestsResponse, isLoading } = useBudgetRequests({
    periodId,
    departmentId,
    type: selectedType,
  });

  const summaryCounts: IBudgetRequestsSummaryCountDto = requestsResponse?.summaryCounts || {
    unbudgetedCount: 3,
    topUpCount: 2,
    amendmentsCount: 4,
    // TODO(integration-ops): wire to the real reconciliation exception queue
    exceptionsCount: 1,
  };

  const requests: IBudgetRequestDto[] = requestsResponse?.items || [];

  return (
    <TooltipProvider delayDuration={200}>
      <div className={cn("space-y-4", className)}>
        {/* Section Header */}
        <div className="flex items-center justify-between gap-4 flex-wrap px-1">
          <div className="flex items-center gap-2">
            <FileText className="size-4 text-primary" />
            <h2 className="text-sm font-bold font-display text-foreground">
              Requests & Exceptions
            </h2>
            <span className="text-[15px] text-muted-foreground">
              · Unbudgeted, top-up, amendment and reconciliation events
            </span>
          </div>

          <a
            href="/app/budget/dept-budget#requests"
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary/80 transition-colors group cursor-pointer"
          >
            <span>View all requests</span>
            <ArrowRight className="size-3.5 group-hover:translate-x-0.5 transition-transform" />
          </a>
        </div>

        {/* ── 1. Four Interactive Count Tiles (Part 3) ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Tile 1: Unbudgeted */}
          <button
            type="button"
            onClick={() => setSelectedType(selectedType === "UNBUDGETED" ? "ALL" : "UNBUDGETED")}
            className={cn(
              "p-4 rounded-md border text-left transition-all relative overflow-hidden cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1",
              selectedType === "UNBUDGETED"
                ? "bg-primary/5 border-primary/40 shadow-none ring-1 ring-primary/20"
                : "bg-card border-border/40 shadow-none hover:shadow-sm"
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-semibold text-muted-foreground uppercase tracking-wide">
                Unbudgeted
              </span>
              <FilePlus2 className="size-3.5 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold font-display text-foreground">
                {summaryCounts.unbudgetedCount}
              </span>
              <span className="text-[15px] text-muted-foreground">open</span>
            </div>
          </button>

          {/* Tile 2: Top-Up */}
          <button
            type="button"
            onClick={() => setSelectedType(selectedType === "TOP_UP" ? "ALL" : "TOP_UP")}
            className={cn(
              "p-4 rounded-md border text-left transition-all relative overflow-hidden cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1",
              selectedType === "TOP_UP"
                ? "bg-primary/5 border-primary/40 shadow-none ring-1 ring-primary/20"
                : "bg-card border-border/40 shadow-none hover:shadow-sm"
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-semibold text-muted-foreground uppercase tracking-wide">
                Top-Up
              </span>
              <TrendingUp className="size-3.5 text-purple-600 dark:text-purple-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold font-display text-foreground">
                {summaryCounts.topUpCount}
              </span>
              <span className="text-[15px] text-muted-foreground">open</span>
            </div>
          </button>

          {/* Tile 3: Amendments */}
          <button
            type="button"
            onClick={() => setSelectedType(selectedType === "AMENDMENT" ? "ALL" : "AMENDMENT")}
            className={cn(
              "p-4 rounded-md border text-left transition-all relative overflow-hidden cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1",
              selectedType === "AMENDMENT"
                ? "bg-primary/5 border-primary/40 shadow-none ring-1 ring-primary/20"
                : "bg-card border-border/40 shadow-none hover:shadow-sm"
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-semibold text-muted-foreground uppercase tracking-wide">
                Amendments
              </span>
              <FileCode className="size-3.5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold font-display text-foreground">
                {summaryCounts.amendmentsCount}
              </span>
              <span className="text-[15px] text-muted-foreground">pending</span>
            </div>
          </button>

          {/* Tile 4: Exceptions (AMBER when above zero per Part 3 Rule 2) */}
          <button
            type="button"
            onClick={() => setSelectedType(selectedType === "EXCEPTION" ? "ALL" : "EXCEPTION")}
            className={cn(
              "p-4 rounded-md border text-left transition-all relative overflow-hidden cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-1",
              summaryCounts.exceptionsCount > 0
                ? "bg-amber-50/50 border-amber-500/30 dark:bg-amber-950/10"
                : "bg-card border-border/40 hover:shadow-sm",
              selectedType === "EXCEPTION" && "ring-1 ring-amber-500/50 border-amber-500/50 bg-amber-50 dark:bg-amber-950/20 shadow-none"
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide flex items-center gap-1">
                <AlertOctagon className="size-3 shrink-0" />
                Exceptions
              </span>
              {summaryCounts.exceptionsCount > 0 && (
                <span className="size-2 rounded-full bg-amber-500 animate-pulse" />
              )}
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold font-display text-amber-800 dark:text-amber-300">
                {summaryCounts.exceptionsCount}
              </span>
              <span className="text-[15px] text-amber-700/80 dark:text-amber-400/80 font-medium">
                needs action
              </span>
            </div>
          </button>
        </div>

        {/* ── Active Filter Clear Bar ── */}
        {selectedType !== "ALL" && (
          <div className="flex items-center justify-between gap-3 px-3 py-1.5 rounded-md bg-muted/40 border border-border/60 text-xs">
            <div className="flex items-center gap-1.5">
              <Filter className="size-3 text-primary" />
              <span className="text-muted-foreground">Filtered by:</span>
              <Badge variant="secondary" className="text-[15px] font-semibold">
                {TYPE_CONFIG[selectedType]?.label || selectedType}
              </Badge>
            </div>
            <button
              type="button"
              onClick={() => setSelectedType("ALL")}
              className="text-xs font-semibold text-muted-foreground hover:text-foreground inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="size-3" />
              <span>Clear filter</span>
            </button>
          </div>
        )}

        {/* ── 2. Requests Table ── */}
        <div className="rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border/80 bg-muted/40 hover:bg-muted/40 sticky top-0 z-10">
                  <TableHead className="py-3.5 pl-6 font-semibold uppercase tracking-wider text-xs text-muted-foreground w-32">Request ID</TableHead>
                  <TableHead className="py-3.5 px-3 font-semibold uppercase tracking-wider text-xs text-muted-foreground w-28">Type</TableHead>
                  <TableHead className="py-3.5 px-4 font-semibold uppercase tracking-wider text-xs text-muted-foreground min-w-48">Description</TableHead>
                  <TableHead className="py-3.5 px-4 font-semibold uppercase tracking-wider text-xs text-muted-foreground text-right w-32">Amount (AED)</TableHead>
                  <TableHead className="py-3.5 px-3 font-semibold uppercase tracking-wider text-xs text-muted-foreground text-center w-36">Status</TableHead>
                  <TableHead className="py-3.5 px-4 font-semibold uppercase tracking-wider text-xs text-muted-foreground min-w-36">Owner</TableHead>
                  <TableHead className="py-3.5 pr-6 font-semibold uppercase tracking-wider text-xs text-muted-foreground w-32">Requested On</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-14 text-center text-muted-foreground">
                      Loading requests...
                    </TableCell>
                  </TableRow>
                ) : requests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-14 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <div className="h-12 w-12 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground">
                          <Inbox className="h-6 w-6" />
                        </div>
                        <p className="font-semibold text-foreground text-sm">No open requests</p>
                        <p className="text-xs text-muted-foreground max-w-sm">
                          {selectedType !== "ALL"
                            ? `No ${TYPE_CONFIG[selectedType]?.label.toLowerCase()} requests match the current filter.`
                            : "There are no pending requests or reconciliation exceptions."}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  requests.map((req) => {
                    const typeCfg = TYPE_CONFIG[req.type] || TYPE_CONFIG.UNBUDGETED;
                    const { omsStatus } = mapRequestStatusToOms(req.status);
                    const formattedDate = formatRequestDate(req.requestedOn);

                    return (
                      <TableRow
                        key={req.id}
                        className="hover:bg-muted/30 transition-colors border-b border-border/60 group"
                      >
                        {/* Request ID */}
                        <TableCell className="py-3.5 pl-6">
                          <a
                            href={`/app/budget/dept-budget#${encodeURIComponent(req.requestCode)}`}
                            className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:text-primary/80 hover:underline cursor-pointer font-mono"
                            title={`View request ${req.requestCode}`}
                          >
                            <span>{req.requestCode}</span>
                            <ArrowUpRight className="size-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </a>
                        </TableCell>

                        {/* Type Badge */}
                        <TableCell className="py-3.5 px-3">
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-xs font-medium px-2 py-0.5 inline-flex items-center gap-1",
                              typeCfg.badgeClass
                            )}
                          >
                            {typeCfg.label}
                          </Badge>
                        </TableCell>

                        {/* Description */}
                        <TableCell className="py-3.5 px-4">
                          <div className="flex flex-col min-w-0">
                            <span className="font-medium text-foreground text-xs truncate max-w-xs" title={req.description}>
                              {req.description}
                            </span>
                            {req.budgetLineCode && (
                              <span className="text-xs text-muted-foreground mt-0.5">
                                Line: {req.budgetLineCode}
                              </span>
                            )}
                          </div>
                        </TableCell>

                        {/* Amount */}
                        <TableCell className="py-3.5 px-4 text-right">
                          <Amount
                            value={req.amountFils}
                            className="font-semibold text-xs text-foreground font-mono"
                          />
                        </TableCell>

                        {/* Status */}
                        <TableCell className="py-3.5 px-3 text-center">
                          {req.status === "EXCEPTION" ? (
                            <Badge
                              variant="outline"
                              className="text-xs font-medium px-2 py-0.5 inline-flex items-center gap-1 bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30 shadow-2xs"
                            >
                              <span className="size-1.5 rounded-full bg-red-500 shrink-0" />
                              <span>Exception</span>
                            </Badge>
                          ) : (
                            <StatusBadge
                              status={omsStatus}
                              size="sm"
                              className="inline-flex"
                            />
                          )}
                        </TableCell>

                        {/* Owner */}
                        <TableCell className="py-3.5 px-4">
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-semibold text-foreground truncate">
                              {req.ownerName}
                            </span>
                            <span className="text-xs text-muted-foreground truncate">
                              {req.departmentName}
                            </span>
                          </div>
                        </TableCell>

                        {/* Requested On */}
                        <TableCell className="py-3.5 pr-6 text-muted-foreground font-medium text-xs whitespace-nowrap">
                          {formattedDate}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
