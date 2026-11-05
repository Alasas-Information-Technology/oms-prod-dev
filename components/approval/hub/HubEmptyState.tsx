"use client";

import React from "react";
import { Inbox, Clock, CheckCircle2, FileQuestion, ArrowRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HubTabType } from "@/lib/approval/types";

interface HubEmptyStateProps {
  tab: HubTabType;
  isFiltered: boolean;
  onResetFilters?: () => void;
  onSwitchTab?: (tab: HubTabType) => void;
}

export function HubEmptyState({
  tab,
  isFiltered,
  onResetFilters,
  onSwitchTab,
}: HubEmptyStateProps) {
  if (isFiltered) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center rounded-xl border border-dashed border-border bg-card/60">
        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-muted text-muted-foreground mb-3">
          <FileQuestion className="h-6 w-6" />
        </div>
        <h3 className="text-sm font-semibold text-foreground font-display">
          No matching approvals found
        </h3>
        <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4 leading-relaxed">
          No approval instances match your current search and filter criteria. Try adjusting or clearing your filters.
        </p>
        {onResetFilters && (
          <Button
            variant="outline"
            onClick={onResetFilters}
            className="h-11 min-h-[44px] px-4 gap-2 text-xs font-semibold border-border hover:bg-muted"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset all filters</span>
          </Button>
        )}
      </div>
    );
  }

  switch (tab) {
    case "mine":
      return (
        <div className="flex flex-col items-center justify-center p-12 text-center rounded-xl border border-dashed border-border bg-card/60">
          <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary mb-3">
            <Inbox className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-foreground font-display">
            Nothing is waiting for you
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mt-1 mb-4 leading-relaxed">
            Everything raised by your team is under In progress. You currently have no pending tasks in your review queue.
          </p>
          {onSwitchTab && (
            <Button
              onClick={() => onSwitchTab("progress")}
              className="h-11 min-h-[44px] px-5 gap-2 text-xs font-semibold bg-primary hover:bg-primary-dark text-primary-foreground shadow-xs"
            >
              <span>View in-progress approvals</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      );

    case "progress":
      return (
        <div className="flex flex-col items-center justify-center p-12 text-center rounded-xl border border-dashed border-border bg-card/60">
          <div className="flex items-center justify-center w-12 h-12 rounded-full bg-secondary/15 text-secondary-dark dark:text-secondary mb-3">
            <Clock className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-foreground font-display">
            No active approvals in progress
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mt-1 leading-relaxed">
            There are currently no active approval workflows in progress across your organization units.
          </p>
        </div>
      );

    case "completed":
      return (
        <div className="flex flex-col items-center justify-center p-12 text-center rounded-xl border border-dashed border-border bg-card/60">
          <div className="flex items-center justify-center w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mb-3">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-foreground font-display">
            No completed approvals yet
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mt-1 leading-relaxed">
            Approved, rejected, and concluded requests will be preserved here for audit tracking.
          </p>
        </div>
      );

    case "raised":
      return (
        <div className="flex flex-col items-center justify-center p-12 text-center rounded-xl border border-dashed border-border bg-card/60">
          <div className="flex items-center justify-center w-12 h-12 rounded-full bg-accent/10 text-accent mb-3">
            <FileQuestion className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-foreground font-display">
            No requests raised by you
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mt-1 leading-relaxed">
            You haven't initiated any approval requests yet. Requisitions and requests you submit will appear here.
          </p>
        </div>
      );
  }
}
