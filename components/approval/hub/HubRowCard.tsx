"use client";

import Link from "next/link";
import { approvalRowHref, canBulkApprove } from "./approval-row";
import {
  Clock,
  AlertTriangle,
  ChevronDown,
  CheckCircle2,
  XCircle,
  ChevronRight,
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
  grouped?: boolean;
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
  grouped = false,
}: HubRowCardProps) {
  const isActionable = Boolean(item.myTask);
  const dueInfo = formatDueStatus(item.ageDays, item.dueAt, item.overdue);
  const summaryChips = item.summary?.chips || item.chips || [];

  const actionHref = approvalRowHref(item);
  const subjectLabel = item.subjectType === "REQUISITION_LINE" ? "line" : "request";
  const actionLabel = isActionable ? `Review ${subjectLabel}` : `View ${subjectLabel}`;
  const Title = grouped ? "h3" : "h2";

  const prefix = item.parent?.code && item.parent.code + " · ";
  const title = prefix && item.title.startsWith(prefix) ? item.title.slice(prefix.length) : item.title;
  const waitingOn = item.waitingOn?.map(person => person.name).join(", ");
  return (
    <article className={cn(
      "min-w-0 bg-card p-4 sm:p-5 motion-safe:transition-colors focus-within:bg-muted/20",
      !grouped && "rounded-xl border border-border",
      selected && "bg-primary/5",
    )}>
      <div className="flex items-start gap-3">
        {showCheckbox && item.myTask && canBulkApprove(item) && onToggleSelect && (
          <Checkbox className="mt-1" checked={selected} onCheckedChange={() => onToggleSelect(item.myTask!.taskId)} aria-label={`Select ${title}`} />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            {!grouped && item.parent?.code && <span className="font-medium text-muted-foreground">{item.parent.code}</span>}
            {getStatusBadge(item.status)}
            {item.myTask?.actingFor && <ActingForBadge actingFor={item.myTask.actingFor} />}
          </div>
          <Title className="mt-2 break-words text-lg font-semibold leading-snug tracking-tight">{title}</Title>
          <p className="mt-1 text-sm text-muted-foreground">{item.requester.name}{item.subtitle && ` · ${item.subtitle}`}</p>
        </div>
        {item.amountMinor != null && <p className="hidden text-right font-semibold tabular-nums sm:block">{formatMinorUnits(item.amountMinor, item.currency)}</p>}
      </div>
      {item.amountMinor != null && <p className="mt-3 font-semibold tabular-nums sm:hidden">{formatMinorUnits(item.amountMinor, item.currency)}</p>}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
        <span className={cn("inline-flex items-center gap-1.5 text-xs text-muted-foreground", dueInfo.tone === "danger" && "text-destructive", dueInfo.tone === "warning" && "text-amber-700 dark:text-amber-300")}>
          {dueInfo.tone === "danger" ? <AlertTriangle className="size-3.5" /> : <Clock className="size-3.5" />}
          {dueInfo.label}
        </span>
        <Button asChild size="sm" variant={isActionable ? "default" : "outline"} className={isActionable ? "text-secondary-foreground dark:text-primary-foreground" : undefined}>
          <Link href={actionHref}>{actionLabel}<span className="sr-only"> · {title}</span><ChevronRight aria-hidden="true" className="size-3.5" /></Link>
        </Button>
      </div>
      <details className="group/detail mt-2">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
          Approval details<ChevronDown className="size-3.5 motion-safe:transition-transform group-open/detail:rotate-180" />
        </summary>
        <dl className="mt-3 grid gap-3 rounded-lg bg-muted/50 p-3 text-sm sm:grid-cols-2">
          <div><dt className="text-xs text-muted-foreground">Requested by</dt><dd>{item.requester.name}{item.requester.orgUnit && ` · ${item.requester.orgUnit}`}</dd></div>
          {item.currentStep && <div><dt className="text-xs text-muted-foreground">Approval stage</dt><dd>{item.currentStep.stage} · {item.currentStep.label}</dd></div>}
          {waitingOn && item.status === "ACTIVE" && <div><dt className="text-xs text-muted-foreground">Waiting on</dt><dd>{waitingOn}</dd></div>}
        </dl>
        {summaryChips.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">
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

        </div>}
      </details>
    </article>
  );
}
