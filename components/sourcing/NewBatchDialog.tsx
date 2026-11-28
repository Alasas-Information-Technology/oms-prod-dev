"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { SourcingCaseSettings } from "@/lib/sourcing/types";
import { createBatch } from "@/lib/sourcing/api";

export interface BatchVendorOption {
  vendorId: string;
  name: string;
  code: string;
  currentBatchNo: number;
}

interface NewBatchDialogProps {
  caseId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  previouslyInvitedVendors: BatchVendorOption[];
  preselectedVendorId?: string | null;
  settings: SourcingCaseSettings;
  onSuccess: () => void;
}

export function NewBatchDialog({
  caseId,
  open,
  onOpenChange,
  previouslyInvitedVendors,
  preselectedVendorId,
  settings,
  onSuccess,
}: NewBatchDialogProps) {
  const [selectedVendorIds, setSelectedVendorIds] = useState<string[]>([]);
  const [windowDays, setWindowDays] = useState<number>(settings.windowDefaultDays || 5);
  const [cvLimit, setCvLimit] = useState<number>(settings.cvLimitDefault || 10);
  const [message, setMessage] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      if (preselectedVendorId) {
        setSelectedVendorIds([preselectedVendorId]);
      } else {
        setSelectedVendorIds(previouslyInvitedVendors.map((v) => v.vendorId));
      }
      setWindowDays(settings.windowDefaultDays || 5);
      setCvLimit(settings.cvLimitDefault || 10);
      setMessage("");
      setErrorMessage(null);
    }
    onOpenChange(isOpen);
  };

  const toggleVendor = (vendorId: string, forceState?: boolean) => {
    setSelectedVendorIds((prev) => {
      const isSelected = prev.includes(vendorId);
      const nextState = forceState !== undefined ? forceState : !isSelected;
      if (nextState === isSelected) return prev;
      return nextState ? [...prev, vendorId] : prev.filter((id) => id !== vendorId);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedVendorIds.length === 0) {
      setErrorMessage("Please select at least one vendor for the new batch.");
      return;
    }
    if (windowDays < settings.windowMinDays || windowDays > settings.windowMaxDays) {
      setErrorMessage(`Window days must be between ${settings.windowMinDays} and ${settings.windowMaxDays}.`);
      return;
    }
    if (cvLimit < 1 || cvLimit > settings.cvLimitMax) {
      setErrorMessage(`CV limit must be between 1 and ${settings.cvLimitMax}.`);
      return;
    }

    try {
      setSubmitting(true);
      setErrorMessage(null);

      await createBatch(caseId, {
        vendorIds: selectedVendorIds,
        windowDays,
        cvLimit,
        message: message.trim() || null,
      });

      const count = selectedVendorIds.length;
      toast.success(`Created new batch for ${count} vendor${count === 1 ? "" : "s"}.`);
      onOpenChange(false);
      onSuccess();
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setErrorMessage(errorObj?.response?.data?.message || "Failed to create new batch.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="w-full sm:max-w-xl p-6 gap-6" aria-describedby="batch-dialog-desc">
        <DialogHeader className="gap-1">
          <DialogTitle className="text-xl font-semibold text-[var(--text-primary)]">
            Ask for another batch
          </DialogTitle>
          <DialogDescription id="batch-dialog-desc" className="text-sm text-[var(--text-secondary)]">
            Invite previously invited vendors to submit an additional batch of candidates under this case.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMessage && (
            <div className="p-3 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 text-xs font-medium text-[var(--danger)] flex items-start gap-2">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Vendors Selection */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-[var(--text-secondary)] block">
              Select vendors for new batch
            </span>
            <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
              {previouslyInvitedVendors.map((v) => {
                const isSelected = selectedVendorIds.includes(v.vendorId);
                const chkId = `batch-v-${v.vendorId}`;

                return (
                  <div
                    key={v.vendorId}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest('button, input, [role="checkbox"], label')) return;
                      toggleVendor(v.vendorId);
                    }}
                    className={`p-3 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-3 select-none ${
                      isSelected
                        ? "border-[var(--primary-dark)] bg-[var(--primary-tint)]/25"
                        : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-2)]"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Checkbox
                        id={chkId}
                        checked={isSelected}
                        onCheckedChange={(checked) => toggleVendor(v.vendorId, Boolean(checked))}
                        className="size-4.5 rounded-[3px]"
                      />
                      <div>
                        <span className="text-sm font-medium text-[var(--text-primary)] block">
                          {v.name}
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">
                          {v.code}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-[var(--text-secondary)] px-2 py-0.5 rounded bg-[var(--surface-2)]">
                      Next: Batch {v.currentBatchNo + 1}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Window & CV Limit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="space-y-1.5">
              <label htmlFor="batch-window-input" className="text-xs font-medium text-[var(--text-secondary)]">
                Window (working days)
              </label>
              <Input
                id="batch-window-input"
                type="number"
                min={settings.windowMinDays}
                max={settings.windowMaxDays}
                value={windowDays}
                onChange={(e) => setWindowDays(parseInt(e.target.value, 10) || settings.windowMinDays)}
                className="min-h-[44px] text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="batch-cv-input" className="text-xs font-medium text-[var(--text-secondary)]">
                CV limit per vendor
              </label>
              <Input
                id="batch-cv-input"
                type="number"
                min={1}
                max={settings.cvLimitMax}
                value={cvLimit}
                onChange={(e) => setCvLimit(parseInt(e.target.value, 10) || 1)}
                className="min-h-[44px] text-sm"
              />
            </div>
          </div>

          {/* Optional Message */}
          <div className="space-y-1.5">
            <label htmlFor="batch-msg-input" className="text-xs font-medium text-[var(--text-secondary)]">
              Message to vendors (optional)
            </label>
            <Textarea
              id="batch-msg-input"
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value.slice(0, 1000))}
              placeholder="Instructions for this batch..."
              className="text-sm min-h-[70px]"
            />
          </div>

          <DialogFooter className="pt-2 gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="min-h-[44px]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || selectedVendorIds.length === 0}
              className="min-h-[44px] bg-[var(--primary-dark)] text-white hover:bg-[var(--primary-dark)]/90"
            >
              {submitting ? "Creating batch..." : `Ask for batch (${selectedVendorIds.length})`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
