"use client";

import React from "react";
import { FlagBadge } from "@/components/oms/requests/ui/FlagBadge";
import { formatAmount } from "@/lib/money";
import { cn } from "@/lib/utils";
import { Clock, CheckCircle2 } from "lucide-react";

interface QueueItem {
  requestId: string;
  requestNo: string;
  roleName: string;
  lineId: string;
  lineNo: number;
  ageDays: number;
  amount: number;
  overBudget: boolean;
  daysLeft: number;
  severity: string;
  lineObj: any;
  requestObj: any;
}

interface ApprovalsQueueProps {
  items: Array<QueueItem>;
  selectedLineId: string | null;
  onSelect: (id: string) => void;
  isLoading: boolean;
  personaRole?: string;
}

export function ApprovalsQueue({
  items,
  selectedLineId,
  onSelect,
  isLoading,
  personaRole,
}: ApprovalsQueueProps) {
  return (
    <div className="flex flex-col h-full bg-surface">
      <div className="p-3.5 border-b border-border/80 font-semibold flex items-center justify-between shrink-0 bg-surface">
        <span className="text-sm text-text-primary">Review Queue</span>
        <span className="bg-surface-2 px-2 py-0.5 rounded text-xs font-semibold text-text-secondary">
          {items.length} {items.length === 1 ? "line" : "lines"}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
        {isLoading ? (
          <div className="p-6 text-center text-xs text-text-muted">
            Loading approval queue...
          </div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-xs text-text-muted flex flex-col items-center justify-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-success/60" />
            <span className="font-semibold text-text-primary text-sm">Queue is empty</span>
            <span className="text-text-secondary max-w-[200px]">
              No lines waiting for your decision as {personaRole || "approver"}.
            </span>
          </div>
        ) : (
          items.map((item) => {
            const isSelected = selectedLineId === item.lineId;
            return (
              <button
                key={item.lineId}
                type="button"
                onClick={() => onSelect(item.lineId)}
                className={cn(
                  "w-full text-left p-3 rounded-lg border transition-all relative block",
                  isSelected
                    ? "bg-primary/5 border-primary shadow-xs ring-1 ring-primary/30"
                    : "bg-surface border-border hover:bg-surface-2/60 hover:border-border/80"
                )}
              >
                {/* 1. Role & Over budget flag */}
                <div className="flex justify-between items-start gap-1.5 mb-1">
                  <span className="font-bold text-sm text-text-primary truncate" title={item.roleName}>
                    {item.roleName}
                  </span>
                  {item.overBudget && (
                    <div className="shrink-0" title="Over budget">
                      <FlagBadge />
                    </div>
                  )}
                </div>

                {/* 2. Number & Amount */}
                <div className="text-xs text-text-secondary flex justify-between items-center mb-2">
                  <span className="font-medium text-text-muted">
                    {item.requestNo} · Line {item.lineNo}
                  </span>
                  <span className="font-semibold text-text-primary font-mono text-xs">
                    AED {formatAmount(item.amount)}
                  </span>
                </div>

                {/* 3. Age & Days Left */}
                <div className="flex items-center justify-between text-[11px] pt-1 border-t border-border/40">
                  <span className="text-text-muted">
                    Submitted {item.ageDays}d ago
                  </span>

                  {item.daysLeft !== null && item.daysLeft !== undefined && (
                    <span
                      className={cn(
                        "flex items-center gap-1 px-1.5 py-0.5 rounded font-medium text-[10px]",
                        item.severity === "RED"
                          ? "bg-danger/10 text-danger border border-danger/20 font-semibold"
                          : item.severity === "AMBER"
                          ? "bg-warning/10 text-warning border border-warning/20 font-semibold"
                          : "bg-surface-2 text-text-secondary"
                      )}
                    >
                      <Clock className="w-3 h-3" />
                      {item.daysLeft}d left
                    </span>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
