"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";

export interface SettingDiff {
  key: string;
  label: string;
  oldValue: unknown;
  newValue: unknown;
}

interface SettingsReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  changes: SettingDiff[];
  onConfirm: (reason: string) => Promise<void>;
  isSaving: boolean;
}

function formatDisplayValue(key: string, val: unknown): string {
  if (val === null || val === undefined || val === "") {
    if (key.startsWith("retention_")) return "Keep";
    if (key.startsWith("email_")) return "Not set";
    return "Not set";
  }
  if (typeof val === "boolean") {
    return val ? "Enabled" : "Disabled";
  }
  if (Array.isArray(val)) {
    return val.join(", ");
  }
  if (typeof val === "string" && val.length > 80) {
    return val.substring(0, 80) + "...";
  }
  return String(val);
}

export function SettingsReviewDialog({
  open,
  onOpenChange,
  changes,
  onConfirm,
  isSaving,
}: SettingsReviewDialogProps) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const trimmedReason = reason.trim();
  const isReasonValid = trimmedReason.length >= 3 && trimmedReason.length <= 300;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isReasonValid) {
      setError("Please provide a reason between 3 and 300 characters.");
      return;
    }
    setError(null);
    await onConfirm(trimmedReason);
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (isSaving) return;
    if (!isOpen) {
      setReason("");
      setError(null);
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        data-testid="settings-review-dialog"
        className="sm:max-w-2xl max-h-[90vh] flex flex-col p-6 bg-[var(--surface-1)] border border-[var(--border)]"
      >
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-lg font-bold text-[var(--text-primary)]">
            Review Configuration Changes
          </DialogTitle>
          <DialogDescription className="text-xs text-[var(--text-secondary)]">
            Verify the modified settings below. An audit reason is mandatory for governance tracking.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 space-y-4">
          {/* Changed Settings Table */}
          <div className="flex-1 min-h-0 overflow-y-auto rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/40 p-1">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--text-secondary)] font-semibold text-left">
                  <th className="p-2.5">Setting</th>
                  <th className="p-2.5">Current Value</th>
                  <th className="p-2.5">New Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {changes.map((diff) => (
                  <tr key={diff.key} className="hover:bg-[var(--surface-2)]">
                    <td className="p-2.5 font-medium text-[var(--text-primary)] align-top">
                      <div>{diff.label}</div>
                      <div className="text-[10px] font-mono text-[var(--text-muted)]">{diff.key}</div>
                    </td>
                    <td className="p-2.5 text-[var(--text-muted)] font-mono text-[11px] line-through align-top max-w-[160px] truncate">
                      {formatDisplayValue(diff.key, diff.oldValue)}
                    </td>
                    <td className="p-2.5 font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-400 align-top max-w-[200px]">
                      <div className="flex items-start gap-1">
                        <ArrowRight className="size-3 shrink-0 mt-0.5 text-teal-600" />
                        <span className="break-all">{formatDisplayValue(diff.key, diff.newValue)}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Reason Input */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
              <label htmlFor="settings-audit-reason" className="flex items-center gap-1">
                <span>Reason for change</span>
                <span className="text-red-500">*</span>
              </label>
              <span
                className={`font-mono text-[11px] ${
                  trimmedReason.length > 300
                    ? "text-red-500 font-bold"
                    : trimmedReason.length < 3 && trimmedReason.length > 0
                    ? "text-amber-500"
                    : "text-[var(--text-muted)]"
                }`}
              >
                {trimmedReason.length} / 300 chars (min 3)
              </span>
            </div>

            <textarea
              id="settings-audit-reason"
              rows={3}
              value={reason}
              disabled={isSaving}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Adjust default window and update brief template for Q4 sourcing drive"
              className="w-full text-xs p-3 rounded-lg border border-[var(--border)] bg-[var(--surface-1)] text-[var(--text-primary)] focus:outline-hidden focus:ring-2 focus:ring-teal-500 disabled:opacity-50"
            />

            {error && (
              <div className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
                <AlertCircle className="size-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-[var(--border)]">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => handleOpenChange(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-[var(--border)] bg-[var(--surface-2)] hover:bg-[var(--surface-1)] text-[var(--text-secondary)] cursor-pointer min-h-[44px] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isReasonValid || isSaving}
              className="px-5 py-2 text-xs font-bold rounded-lg bg-teal-600 hover:bg-teal-700 text-white disabled:opacity-50 cursor-pointer min-h-[44px] transition-all flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="size-4" />
              <span>{isSaving ? "Saving..." : "Confirm & Save"}</span>
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
