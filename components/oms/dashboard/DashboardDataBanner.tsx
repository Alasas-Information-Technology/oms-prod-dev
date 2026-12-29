"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DashboardFreshness({
  updatedAt,
  isFetching,
  onRefresh,
  className = "text-[11px] text-muted-foreground",
}: {
  updatedAt?: string;
  isFetching?: boolean;
  onRefresh?: () => void;
  className?: string;
}) {
  const timeLabel = updatedAt
    ? new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(updatedAt))
    : null;

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <span className="inline-flex items-center gap-1.5">
        <span
          className="size-1.5 rounded-full bg-emerald-500"
          aria-hidden="true"
        />
        {timeLabel ? `Live · ${timeLabel}` : "Live data"}
      </span>
      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          disabled={isFetching}
          aria-label="Refresh dashboard"
          className="inline-flex items-center rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
        >
          <RefreshCw
            className={`size-3 ${isFetching ? "animate-spin" : ""}`}
          />
        </button>
      )}
    </div>
  );
}

export function DashboardErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="mx-auto flex w-full flex-col items-center justify-center gap-3 rounded-xl border border-destructive/30 bg-card px-6 py-12 text-center">
      <AlertCircle className="size-6 text-destructive" aria-hidden="true" />
      <p className="text-sm font-medium text-foreground">
        Couldn’t load dashboard data
      </p>
      <p className="max-w-md text-xs text-muted-foreground">{message}</p>
      <Button size="sm" variant="outline" onClick={onRetry} className="gap-1.5">
        <RefreshCw className="size-3.5" />
        Try again
      </Button>
    </div>
  );
}

export function DashboardLoadingSkeleton() {
  return (
    <div className="flex w-full flex-col gap-4 animate-pulse" aria-busy="true">
      <div className="h-28 w-full rounded-xl bg-muted/60" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-24 rounded-xl bg-muted/60" />
        <div className="h-24 rounded-xl bg-muted/60" />
        <div className="h-24 rounded-xl bg-muted/60" />
        <div className="h-24 rounded-xl bg-muted/60" />
      </div>
      <div className="h-64 w-full rounded-xl bg-muted/60" />
    </div>
  );
}
