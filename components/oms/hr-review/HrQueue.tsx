"use client";

import React from "react";
import { FlagBadge } from "@/components/oms/requests/ui/FlagBadge";
import { formatAmount } from "@/lib/money";
import { cn } from "@/lib/utils";
import { Clock } from "lucide-react";

interface HrQueueProps {
  items: Array<any>;
  selectedLineId: string | null;
  onSelect: (id: string) => void;
  isLoading: boolean;
}

export function HrQueue({ items, selectedLineId, onSelect, isLoading }: HrQueueProps) {
  return (
    <div className="flex flex-col h-full bg-surface">
      <div className="p-4 border-b border-border/70 font-semibold flex items-center justify-between shrink-0">
        <span>HR Review Queue</span>
        <span className="bg-surface-2 px-2 py-0.5 rounded text-sm text-text-secondary">{items.length}</span>
      </div>
      
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {isLoading ? (
          <div className="p-4 text-sm text-text-secondary">Loading queue...</div>
        ) : items.length === 0 ? (
          <div className="p-4 text-sm text-text-secondary text-center mt-10">
            Queue is empty.
          </div>
        ) : (
          items.map(item => (
            <button
              key={item.lineId}
              onClick={() => onSelect(item.lineId)}
              className={cn(
                "w-full text-left p-3 rounded-lg border transition-colors",
                selectedLineId === item.lineId 
                  ? "bg-primary/5 border-primary shadow-sm" 
                  : "bg-surface border-border hover:bg-surface-2"
              )}
            >
              <div className="flex justify-between items-start mb-1">
                <span className="font-bold text-sm truncate pr-2">{item.roleName}</span>
                {item.overBudget && <FlagBadge />}
              </div>

              {item.resendNote && (
                <div className="mb-1.5">
                  <span
                    className={cn(
                      "inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-semibold border",
                      item.resendNote.includes("no material")
                        ? "bg-info/10 text-info border-info/20"
                        : "bg-warning/10 text-warning-strong border-warning/20"
                    )}
                  >
                    {item.resendNote}
                  </span>
                </div>
              )}
              
              <div className="text-xs text-text-secondary flex justify-between mb-2">
                <span>{item.requestNo} · Line {item.lineNo}</span>
                <span className="font-semibold text-text-primary">
                  AED {formatAmount(item.amount)}
                </span>
              </div>
              
              <div className="flex items-center justify-between text-[11px] font-medium">
                <span className="text-text-muted">{item.ageDays}d old</span>
                
                {item.daysLeft > 0 && (
                  <span className={cn(
                    "flex items-center gap-1 px-1.5 py-0.5 rounded",
                    item.severity === "RED" ? "bg-danger/10 text-danger-strong" :
                    item.severity === "AMBER" ? "bg-warning/10 text-warning-strong" :
                    "bg-surface-2 text-text-secondary"
                  )}>
                    <Clock className="w-3 h-3" />
                    {item.daysLeft}d left
                  </span>
                )}
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
