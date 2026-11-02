"use client";

import React from "react";
import {
  CheckCircle2,
  Clock,
  Circle,
  Slash,
  MinusCircle,
  HelpCircle,
  UserCheck,
  ChevronRight,
  Info,
} from "lucide-react";
import { InstanceRouteStep, StepState } from "@/lib/approval/types";
import { cn } from "@/lib/utils";

interface ApprovalRouteProps {
  route: InstanceRouteStep[];
  className?: string;
  compact?: boolean;
}

function getStateBadge(state: StepState, skippedReason?: string | null) {
  switch (state) {
    case "DONE":
      return {
        label: "Approved",
        icon: <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />,
        badgeClass: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
        nodeClass: "border-emerald-500 bg-emerald-500 text-white dark:bg-emerald-600",
      };
    case "PENDING":
      return {
        label: "Active Review",
        icon: <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400 animate-pulse" />,
        badgeClass: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
        nodeClass: "border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 ring-4 ring-amber-500/20",
      };
    case "QUEUED":
      return {
        label: "Upcoming",
        icon: <Circle className="h-4 w-4 text-muted-foreground" />,
        badgeClass: "bg-muted text-muted-foreground border-border",
        nodeClass: "border-border bg-card dark:bg-background text-muted-foreground",
      };
    case "NOT_REQUIRED":
      return {
        label: "Not required",
        icon: <MinusCircle className="h-4 w-4 text-muted-foreground/70" />,
        badgeClass: "bg-muted/50 text-muted-foreground/70 border-border/40",
        nodeClass: "border-border/60 bg-muted/40 text-muted-foreground/60",
      };
    case "SKIPPED":
      return {
        label: skippedReason ? `Skipped (${skippedReason.toLowerCase()})` : "Skipped",
        icon: <Slash className="h-4 w-4 text-muted-foreground/70" />,
        badgeClass: "bg-muted/50 text-muted-foreground/70 border-border/40",
        nodeClass: "border-border/60 bg-muted/40 text-muted-foreground/60",
      };
    case "UPCOMING":
      return {
        label: "Informational",
        icon: <Info className="h-4 w-4 text-blue-500" />,
        badgeClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30",
        nodeClass: "border-blue-400/60 bg-card dark:bg-background text-blue-500",
      };
    default:
      return {
        label: state,
        icon: <HelpCircle className="h-4 w-4 text-muted-foreground" />,
        badgeClass: "bg-muted text-muted-foreground border-border",
        nodeClass: "border-border bg-card dark:bg-background text-muted-foreground",
      };
  }
}

export function ApprovalRoute({ route, className, compact = false }: ApprovalRouteProps) {
  if (!route || route.length === 0) {
    return (
      <div className="p-4 text-center text-xs text-muted-foreground">
        No approval route steps defined.
      </div>
    );
  }

  return (
    <div className={cn("flow-root", className)}>
      <ol className="relative border-l-2 border-border/80 dark:border-border ml-4 sm:ml-5 space-y-6 sm:space-y-7 py-2">
        {route.map((step, idx) => {
          const config = getStateBadge(step.state, step.skippedReason);
          const isLast = idx === route.length - 1;

          return (
            <li
              key={`${step.stage}-${step.stepKey}-${idx}`}
              className="relative pl-6 sm:pl-7 group"
            >
              {/* Stepper Node (Circle) */}
              <div
                className={cn(
                  "absolute -left-[17px] top-0.5 flex items-center justify-center size-8 rounded-full border-2 font-semibold text-xs transition-colors",
                  config.nodeClass,
                )}
                aria-hidden="true"
              >
                {step.state === "DONE" ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <span>{step.stage}</span>
                )}
              </div>

              {/* Step Content */}
              <div className="flex flex-col gap-1 min-w-0">
                {/* Step Title + State Badge */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm font-semibold text-foreground tracking-tight truncate">
                      {step.name}
                    </span>
                    {step.kind === "INFORM" && (
                      <span className="px-1.5 py-0.5 text-[10px] uppercase font-bold rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                        Notice
                      </span>
                    )}
                  </div>

                  {/* Status Badge with Icon (color never the only signal) */}
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border min-h-[26px]",
                      config.badgeClass,
                    )}
                  >
                    {config.icon}
                    <span>{config.label}</span>
                  </span>
                </div>

                {/* Assignees and Decision Details */}
                {step.tasks && step.tasks.length > 0 ? (
                  <div className="mt-1 space-y-1.5">
                    {step.tasks.map((task, taskIdx) => (
                      <div
                        key={taskIdx}
                        className="text-xs text-muted-foreground flex flex-col gap-1 bg-muted/30 p-2.5 rounded-md border border-border/40"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="font-medium text-foreground">
                            {task.assignee?.name || "Unassigned"}
                          </span>

                          {task.status === "APPROVED" && task.decidedAt && (
                            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                              Approved {new Date(task.decidedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                            </span>
                          )}

                          {task.status === "REJECTED" && task.decidedAt && (
                            <span className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                              Declined {new Date(task.decidedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                            </span>
                          )}
                        </div>

                        {/* If acted via delegation */}
                        {task.actedViaDelegation && task.decidedBy && (
                          <div className="flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                            <UserCheck className="h-3 w-3" />
                            <span>Decided by {task.decidedBy.name} via delegation</span>
                          </div>
                        )}

                        {/* Comment snippet if present */}
                        {task.comment && (
                          <div className="mt-1 p-2 rounded bg-background/80 border border-border/50 text-[11px] italic text-foreground/90">
                            &ldquo;{task.comment}&rdquo;
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : step.state === "NOT_REQUIRED" ? (
                  <p className="text-xs text-muted-foreground/80 mt-0.5">
                    Not applicable to this organizational hierarchy level.
                  </p>
                ) : step.state === "SKIPPED" ? (
                  <p className="text-xs text-muted-foreground/80 mt-0.5">
                    Step skipped per governance policy ({step.skippedReason || "rule satisfied"}).
                  </p>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
