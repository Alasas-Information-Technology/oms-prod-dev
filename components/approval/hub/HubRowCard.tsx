"use client";

import React from "react";
import Link from "next/link";
import {
  Clock,
  AlertTriangle,
  User,
  Building,
  CheckCircle2,
  XCircle,
  FileText,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HubInstanceRow } from "@/lib/approval/types";
import { ActingForBadge } from "../ActingForBadge";
import { cn } from "@/lib/utils";

interface HubRowCardProps {
  item: HubInstanceRow;
  selected?: boolean;
  onToggleSelect?: (taskId: string) => void;
  showCheckbox?: boolean;
}

function formatMinorUnits(amountMinor?: number | null, currency = "AED"): string {
  if (amountMinor === null || amountMinor === undefined) return "—";
  const main = amountMinor / 100;
  return `${currency} ${main.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDueStatus(ageDays: number, dueAt?: string | null, overdue?: boolean) {
  if (overdue) {
    return {
      label: `${ageDays}d in approval · Overdue`,
      tone: "danger" as const,
    };
  }

  if (!dueAt) {
    return {
      label: `${ageDays}d in approval`,
      tone: "neutral" as const,
    };
  }

  const dueDate = new Date(dueAt);
  const now = new Date();
  const diffHours = Math.round((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60));

  if (diffHours <= 0) {
    return { label: `${ageDays}d in approval · Due now`, tone: "danger" as const };
  }
  if (diffHours <= 24) {
    return { label: `${ageDays}d in approval · Due tomorrow`, tone: "warning" as const };
  }
  const diffDays = Math.ceil(diffHours / 24);
  return {
    label: `${ageDays}d in approval · Due in ${diffDays} days`,
    tone: "neutral" as const,
  };
}

function getStatusBadge(status: string) {
  switch (status) {
    case "ACTIVE":
    case "IN_PROGRESS":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-secondary/15 text-secondary-dark dark:text-secondary border border-secondary/30">
          <Clock className="h-3 w-3" /> In Approval
        </span>
      );
    case "APPROVED":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
          <CheckCircle2 className="h-3 w-3" /> Approved
        </span>
      );
    case "REJECTED":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-destructive/15 text-destructive border border-destructive/30">
          <XCircle className="h-3 w-3" /> Rejected
        </span>
      );
    case "WITHDRAWN":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-muted text-muted-foreground border border-border">
          Withdrawn
        </span>
      );
    case "CANCELLED":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-muted text-muted-foreground border border-border">
          Cancelled
        </span>
      );
    case "EXPIRED":
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
          Expired
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border">
          {status}
        </span>
      );
  }
}

export function HubRowCard({
  item,
  selected = false,
  onToggleSelect,
  showCheckbox = false,
}: HubRowCardProps) {
  const isActionable = Boolean(item.myTask);
  const dueInfo = formatDueStatus(item.ageDays, item.dueAt, item.overdue);
  const summaryChips = item.summary?.chips || item.chips || [];

  // Link for next action button
  const actionHref = isActionable
    ? `${item.link}${item.link.includes("?") ? "&" : "?"}review=1`
    : item.link;

  return (
    <div
      className={cn(
        "group relative flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-lg border bg-card transition-all shadow-xs",
        selected ? "border-primary/60 bg-primary/[0.02] ring-1 ring-primary/30" : "border-border hover:border-border/80 hover:shadow-sm",
        item.overdue && !selected && "border-l-4 border-l-destructive",
      )}
    >
      {/* Left side: Checkbox + Details */}
      <div className="flex items-start gap-3.5 flex-1 min-w-0">
        {showCheckbox && isActionable && onToggleSelect && (
          <div className="pt-1 shrink-0">
            <Checkbox
              checked={selected}
              onCheckedChange={() => onToggleSelect(item.myTask!.taskId)}
              aria-label={`Select ${item.title}`}
              className="h-5 w-5 rounded-md border-border"
            />
          </div>
        )}

        <div className="flex flex-col gap-1.5 flex-1 min-w-0">
          {/* Header Row: Parent Code, Stage Chip, Status, Delegation Badge */}
          <div className="flex flex-wrap items-center gap-2">
            {item.parent?.code && (
              <Link
                href={item.link}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-muted hover:bg-muted/80 text-foreground transition-colors border border-border"
              >
                <FileText className="h-3 w-3 text-muted-foreground" />
                <span>{item.parent.code}</span>
              </Link>
            )}

            {/* Current Step / Stage Chip */}
            {item.currentStep && (
              <Badge
                variant="outline"
                className="text-xs px-2 py-0.5 font-medium border-accent/30 bg-accent/10 text-accent-dark dark:text-accent-light"
              >
                Stage {item.currentStep.stage}: {item.currentStep.label}
              </Badge>
            )}

            {/* Status Chip */}
            {getStatusBadge(item.status)}

            {/* Summary Chips (Route, Advice Overruled, etc.) */}
            {summaryChips.map((chip, idx) => {
              const lower = chip.toLowerCase();
              const isOverruled = lower.includes("overruled");
              const isRoute =
                chip.startsWith("Route ") ||
                [
                  "fixed-term direct hire",
                  "agency temp",
                  "direct contractor",
                  "statement of work",
                  "interim",
                  "secondment",
                  "ai digital worker",
                  "direct hire",
                ].some((r) => lower.includes(r));
              return (
                <Badge
                  key={idx}
                  variant="outline"
                  data-testid={
                    isOverruled
                      ? "chip-advice-overruled"
                      : isRoute
                        ? "hub-summary-chip-route"
                        : `hub-summary-chip-${idx}`
                  }
                  className={cn(
                    "text-xs px-2 py-0.5 font-medium",
                    isOverruled
                      ? "border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-700"
                      : "border-border bg-muted/60 text-foreground",
                  )}
                >
                  {chip}
                </Badge>
              );
            })}

            {/* Delegation Badge if holding task on behalf of someone */}
            {item.myTask?.actingFor && (
              <ActingForBadge actingFor={item.myTask.actingFor} />
            )}
          </div>

          {/* Title and Subtitle */}
          <div>
            <Link
              href={actionHref}
              className="text-sm font-semibold text-foreground hover:text-primary transition-colors leading-snug line-clamp-1 group-hover:underline"
            >
              {item.title}
            </Link>
            {item.subtitle && (
              <div className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                {item.subtitle}
              </div>
            )}
          </div>

          {/* Metadata Row: Requester, Unit, Cost, Waiting On, Age/Due */}
          <div className="flex flex-wrap items-center gap-y-1 gap-x-3 text-xs text-muted-foreground pt-1">
            {/* Requester & Org Unit */}
            <div className="flex items-center gap-1 shrink-0">
              <User className="h-3.5 w-3.5 text-muted-foreground/80" />
              <span className="font-medium text-foreground">{item.requester.name}</span>
              {item.requester.orgUnit && (
                <>
                  <span className="text-muted-foreground/50">·</span>
                  <span className="truncate max-w-[140px]">{item.requester.orgUnit}</span>
                </>
              )}
            </div>

            {/* Cost */}
            {item.amountMinor !== undefined && item.amountMinor !== null && (
              <div className="flex items-center gap-1 font-semibold text-foreground shrink-0">
                <span className="text-muted-foreground/50">·</span>
                <span>{formatMinorUnits(item.amountMinor, item.currency)}</span>
              </div>
            )}

            {/* Waiting On Approvers */}
            {item.waitingOn && item.waitingOn.length > 0 && item.status === "ACTIVE" && (
              <div className="flex items-center gap-1 shrink-0">
                <span className="text-muted-foreground/50">·</span>
                <span className="text-muted-foreground">Waiting on:</span>
                <span className="font-medium text-foreground">
                  {item.waitingOn.slice(0, 3).map((w) => w.name).join(", ")}
                  {item.waitingOn.length > 3 && ` +${item.waitingOn.length - 3}`}
                </span>
              </div>
            )}

            {/* Age & Due Date Status */}
            <div
              className={cn(
                "flex items-center gap-1 shrink-0",
                dueInfo.tone === "danger" && "text-destructive font-medium",
                dueInfo.tone === "warning" && "text-amber-700 dark:text-amber-400 font-medium",
              )}
            >
              <span className="text-muted-foreground/50">·</span>
              {dueInfo.tone === "danger" ? (
                <AlertTriangle className="h-3.5 w-3.5" />
              ) : (
                <Clock className="h-3.5 w-3.5" />
              )}
              <span>{dueInfo.label}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right side: Action Button (44px min height) */}
      <div className="flex items-center justify-end gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-border/50">
        {isActionable ? (
          <Button
            asChild
            className="h-11 min-h-[44px] px-5 gap-1.5 font-semibold text-xs bg-primary hover:bg-primary-dark text-primary-foreground shadow-xs transition-all"
          >
            <Link href={actionHref}>
              <span>Review & approve</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </Button>
        ) : (
          <Button
            asChild
            variant="outline"
            className="h-11 min-h-[44px] px-4 gap-1.5 font-medium text-xs border-border bg-card dark:bg-background hover:bg-muted text-foreground transition-all"
          >
            <Link href={actionHref}>
              <span>View details</span>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
