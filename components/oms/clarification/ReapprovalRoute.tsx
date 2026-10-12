"use client";

import * as React from "react";
import { GitFork, Check } from "lucide-react";
import { ClarificationRouteStep } from "@/types/clarification";
import { ReapprovalRouteStep } from "@/src/types/budget-amendment";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export type AnyRouteStep = ClarificationRouteStep | ReapprovalRouteStep | any;

export interface ReapprovalRouteProps {
  route?: AnyRouteStep[];
  variant?: "after-submit" | "return-path" | "dots";
  isLoading?: boolean;
  className?: string;
  title?: string;
  note?: string;
  hideNote?: boolean;
}

export function ReapprovalRoute({
  route = [],
  variant = "after-submit",
  isLoading = false,
  className,
  title,
  note,
  hideNote = false,
}: ReapprovalRouteProps) {
  if (!route || route.length === 0) {
    return null;
  }

  // ==========================================================================
  // Dots Variant (§2.1, §3.1) — Compact horizontal dots with hover popovers
  // ==========================================================================
  if (variant === "dots") {
    return (
      <TooltipProvider delayDuration={150}>
        <div
          className={cn("inline-flex items-center gap-1.5 select-none", className)}
          role="group"
          aria-label="Approval route progression"
        >
          {route.map((step: any, idx) => {
            const isDone = step.state === "DONE" || step.state === "COMPLETE" || step.status === "COMPLETED";
            const isCurrent = step.state === "CURRENT" || step.status === "CURRENT";
            const isNotReq = step.state === "NOT_REQUIRED";
            const stepLabel = step.label || step.role || (step.stage ? step.stage.replace(/_/g, " ") : `Step ${idx + 1}`);
            const approverName = step.user?.name || (isNotReq ? "Not required" : "Pending resolution");

            return (
              <React.Fragment key={`${step.stage || idx}-${idx}`}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span
                      tabIndex={0}
                      className={cn(
                        "size-3 rounded-full transition-all flex items-center justify-center cursor-default",
                        // Focus indicator
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                        isDone
                          ? "bg-primary border border-primary"
                          : isCurrent
                          ? "bg-primary ring-2 ring-primary/30 border border-primary scale-110 shadow-2xs"
                          : isNotReq
                          ? "bg-border/60 border border-border/80 opacity-40"
                          : "bg-surface-2 border border-border"
                      )}
                      aria-label={`${stepLabel}: ${isDone ? "Done" : isCurrent ? "Current" : isNotReq ? "Not Required" : "Upcoming"} (${approverName})`}
                    />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs bg-surface text-text-primary border-border shadow-xs">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-semibold text-text-primary">{stepLabel}</span>
                      <span className="text-text-secondary text-[11px]">{approverName}</span>
                      <span className="text-[10px] uppercase font-bold text-text-muted mt-0.5">
                        {isDone ? "Approved / Done" : isCurrent ? "Pending Decision" : isNotReq ? "Not Required" : "Upcoming"}
                      </span>
                    </div>
                  </TooltipContent>
                </Tooltip>

                {idx < route.length - 1 && (
                  <span
                    className={cn(
                      "w-2 h-0.5 rounded-full shrink-0",
                      isDone ? "bg-primary" : "bg-border/80"
                    )}
                    aria-hidden="true"
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </TooltipProvider>
    );
  }

  const isReturnPath = variant === "return-path";

  return (
    <div
      className={cn(
        "rounded-lg border border-border/80 bg-card shadow-xs overflow-hidden transition-opacity duration-200",
        isLoading && "opacity-70",
        className
      )}
    >
      {/* Header */}
      <div className="px-4 py-3 sm:px-5 sm:py-3.5 bg-muted/40 border-b border-border/70 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <GitFork className="size-4 text-primary" />
          <span className="text-xs font-bold uppercase tracking-wider text-foreground">
            {title || (isReturnPath ? "Who it goes back through" : "Approval Route")}
          </span>
        </div>
        <span className="text-xs text-muted-foreground font-semibold px-2 py-0.5 rounded-sm bg-muted border border-border/60">
          {`${route.length} stages`}
        </span>
      </div>

      {/* Stepper Chain */}
      <div className="p-4 sm:p-5 space-y-4">
        <div className="relative">
          <div className="flex flex-col gap-3.5">
            {route.map((step: any, idx) => {
              const isLast = idx === route.length - 1;
              const isComplete = step.state === "COMPLETE" || step.state === "DONE" || step.status === "COMPLETED";
              const isCurrent = step.state === "CURRENT" || step.status === "CURRENT";
              const isNotReq = step.state === "NOT_REQUIRED";
              const isInformational = Boolean(step.informational || step.stage === "PROCUREMENT");
              const stepLabel = step.label || step.role || (step.stage ? step.stage.replace(/_/g, " ") : `Stage ${idx + 1}`);
              const userRole = step.user?.role || step.role;

              return (
                <div key={`${step.stage || idx}-${idx}`} className={cn("flex items-start gap-3.5 relative", isInformational && "opacity-75")}>
                  {/* Step Icon / Indicator */}
                  <div className="flex flex-col items-center">
                    <div
                      className={cn(
                        "size-7 rounded-md flex items-center justify-center text-xs font-bold shrink-0 border",
                        isInformational
                          ? "bg-muted/50 text-muted-foreground/60 border-border/40"
                          : isCurrent
                          ? "bg-primary text-primary-foreground border-primary shadow-xs"
                          : isComplete
                          ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                          : isNotReq
                          ? "bg-muted/40 text-muted-foreground/60 border-border/40"
                          : "bg-muted text-muted-foreground border-border/60"
                      )}
                    >
                      {isComplete ? (
                        <Check className="size-3.5" />
                      ) : isNotReq ? (
                        "—"
                      ) : (
                        idx + 1
                      )}
                    </div>

                    {!isLast && (
                      <div className="w-0.5 h-7 bg-border/80 my-1 shrink-0" />
                    )}
                  </div>

                  {/* Step Content */}
                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className={cn("text-sm font-semibold truncate", isInformational ? "text-muted-foreground font-medium" : "text-foreground")}>
                        {stepLabel}
                      </p>
                      {step.stage && (
                        <span className="text-[10.5px] uppercase px-2 py-0.5 rounded-md bg-muted/60 text-muted-foreground font-semibold">
                          {isNotReq ? "Not Required" : isInformational ? "Informational" : step.stage.replace(/_/g, " ")}
                        </span>
                      )}
                    </div>

                    {step.user && (
                      <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
                        <span className="font-medium text-foreground">
                          {step.user.name}
                        </span>
                        {userRole && userRole !== stepLabel && (
                          <span className="text-muted-foreground/80">
                            · {userRole}
                          </span>
                        )}
                      </p>
                    )}

                    {step.rejectionConsequence && (
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {step.rejectionConsequence}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Note beneath stepper */}
        {!hideNote && (
          <p className="pt-2 border-t border-border/40 text-[11.5px] text-muted-foreground leading-normal">
            {note ||
              (isReturnPath
                ? "Request returns to HR after these approvals are completed."
                : "Everyone in this list is notified in the system and by email.")}
          </p>
        )}
      </div>
    </div>
  );
}
