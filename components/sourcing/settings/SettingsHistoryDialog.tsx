"use client";

import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getSourcingSettingsHistory } from "@/lib/sourcing/api";
import { SourcingSettingsHistoryItem } from "@/lib/sourcing/types";
import { ArrowRight, ChevronLeft, ChevronRight, History, Loader2 } from "lucide-react";

interface SettingsHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function formatHistoryVal(val: string | null): string {
  if (val === null || val === undefined || val === "") return "Not set";
  if (val.length > 50) return val.substring(0, 50) + "...";
  return val;
}

export function SettingsHistoryDialog({
  open,
  onOpenChange,
}: SettingsHistoryDialogProps) {
  const [items, setItems] = useState<SourcingSettingsHistoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const pageSize = 10;

  useEffect(() => {
    if (!open) return;
    let mounted = true;
    Promise.resolve().then(() => {
      if (mounted) setLoading(true);
    });

    getSourcingSettingsHistory(page, pageSize)
      .then((res) => {
        if (!mounted) return;
        setItems(res.items || []);
        setTotal(res.total || 0);
      })
      .catch((err) => {
        console.error("Failed to fetch settings history:", err);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [open, page]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="settings-history-dialog"
        className="sm:max-w-4xl max-h-[85vh] flex flex-col p-6 bg-[var(--surface-1)] border border-[var(--border)]"
      >
        <DialogHeader className="space-y-1">
          <div className="flex items-center gap-2">
            <History className="size-5 text-teal-600 dark:text-teal-400" />
            <DialogTitle className="text-lg font-bold text-[var(--text-primary)]">
              Sourcing Settings Audit History
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-[var(--text-secondary)]">
            Complete revision trail of all sourcing parameter changes and associated justification reasons.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/30 mt-3">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-12 text-[var(--text-muted)]">
              <Loader2 className="size-6 animate-spin text-teal-600 mb-2" />
              <span className="text-xs">Loading audit trail...</span>
            </div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center text-xs text-[var(--text-muted)] italic">
              No configuration history recorded yet.
            </div>
          ) : (
            <table className="w-full text-xs">
              <thead className="bg-[var(--surface-2)] border-b border-[var(--border)] text-[var(--text-secondary)] font-semibold text-left sticky top-0">
                <tr>
                  <th className="p-3">Date / Time</th>
                  <th className="p-3">User</th>
                  <th className="p-3">Setting</th>
                  <th className="p-3">Change (Old → New)</th>
                  <th className="p-3">Audit Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {items.map((item) => {
                  const date = new Date(item.changedAt);
                  const formattedDate = date.toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <tr
                      key={item.historyId}
                      data-testid={`history-row-${item.settingKey}`}
                      className="hover:bg-[var(--surface-2)]/50 transition-colors"
                    >
                      <td className="p-3 font-mono text-[11px] text-[var(--text-muted)] whitespace-nowrap align-top">
                        {formattedDate}
                      </td>
                      <td className="p-3 font-medium text-[var(--text-primary)] align-top whitespace-nowrap">
                        {item.changedBy?.displayName || "System"}
                      </td>
                      <td className="p-3 font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-400 align-top whitespace-nowrap">
                        {item.settingKey}
                      </td>
                      <td className="p-3 text-[11px] font-mono align-top max-w-[220px]">
                        <div className="flex items-center gap-1">
                          <span className="line-through text-[var(--text-muted)]">
                            {formatHistoryVal(item.oldValue)}
                          </span>
                          <ArrowRight className="size-3 text-teal-600 shrink-0" />
                          <span className="font-bold text-[var(--text-primary)]">
                            {formatHistoryVal(item.newValue)}
                          </span>
                        </div>
                      </td>
                      <td className="p-3 text-[var(--text-secondary)] align-top max-w-[260px] text-xs break-words">
                        {item.reason}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Footer */}
        {total > pageSize && (
          <div className="flex items-center justify-between pt-3 border-t border-[var(--border)] text-xs">
            <span className="text-[var(--text-muted)]">
              Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total} changes
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-2)] hover:bg-[var(--surface-1)] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed flex items-center gap-1"
              >
                <ChevronLeft className="size-3.5" />
                <span>Previous</span>
              </button>
              <span className="font-semibold px-2">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-2)] hover:bg-[var(--surface-1)] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed flex items-center gap-1"
              >
                <span>Next</span>
                <ChevronRight className="size-3.5" />
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
