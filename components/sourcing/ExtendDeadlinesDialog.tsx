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
import { extendCase } from "@/lib/sourcing/api";
import { formatSourcingDate } from "@/lib/sourcing/date-utils";

interface ExtendInvitationItem {
  invitationId: string;
  vendorName: string;
  batchNo: number;
  deadlineAt: string;
  deadlineText: string;
}

interface ExtendDeadlinesDialogProps {
  caseId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invitations: ExtendInvitationItem[];
  targetInvitationId?: string | null;
  maxExtensionDays: number;
  onSuccess: () => void;
}

export function ExtendDeadlinesDialog({
  caseId,
  open,
  onOpenChange,
  invitations,
  targetInvitationId,
  maxExtensionDays,
  onSuccess,
}: ExtendDeadlinesDialogProps) {
  const [workingDays, setWorkingDays] = useState<number>(2);
  const [reason, setReason] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [errorSentence, setErrorSentence] = useState<string | null>(null);

  const targetInv = targetInvitationId
    ? invitations.find((i) => i.invitationId === targetInvitationId)
    : null;

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setWorkingDays(2);
      setReason("");
      setErrorSentence(null);
    }
    onOpenChange(isOpen);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim() || reason.trim().length < 3) {
      setErrorSentence("Please enter a reason of at least 3 characters.");
      return;
    }
    if (workingDays < 1) {
      setErrorSentence("Working days must be at least 1.");
      return;
    }

    try {
      setSubmitting(true);
      setErrorSentence(null);

      const invitationIds = targetInv ? [targetInv.invitationId] : null;

      await extendCase(caseId, {
        invitationIds,
        workingDays,
        reason: reason.trim(),
      });

      toast.success(
        targetInv
          ? `Extended deadline for ${targetInv.vendorName} by ${workingDays} working days.`
          : `Extended deadlines for all open invitations by ${workingDays} working days.`,
      );
      handleOpenChange(false);
      onSuccess();
    } catch (err: unknown) {
      const errorObj = err as {
        response?: {
          data?: {
            code?: string;
            message?: string;
            details?: Array<{ invitationId: string; latestAllowedAt: string }>;
          };
        };
      };
      const data = errorObj?.response?.data;
      if (data?.code === "EXTENSION_TOO_LONG") {
        const details = data.details || [];
        if (details.length > 0 && details[0].latestAllowedAt) {
          const formattedLatest = formatSourcingDate(details[0].latestAllowedAt);
          setErrorSentence(
            `Extension exceeds maximum allowed working days. The latest allowed deadline is ${formattedLatest} (Dubai time).`,
          );
        } else {
          setErrorSentence(data.message || "Extension exceeds maximum allowed working days.");
        }
      } else if (data?.code === "REASON_REQUIRED") {
        setErrorSentence("A reason for the extension is required.");
      } else {
        setErrorSentence(data?.message || "Failed to extend deadline.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="w-full sm:max-w-lg p-6 gap-6" aria-describedby="extend-dialog-desc">
        <DialogHeader className="gap-1">
          <DialogTitle className="text-xl font-semibold text-[var(--text-primary)]">
            {targetInv ? `Extend deadline for ${targetInv.vendorName}` : "Extend deadlines"}
          </DialogTitle>
          <DialogDescription id="extend-dialog-desc" className="text-sm text-[var(--text-secondary)]">
            {targetInv
              ? `Current deadline: ${targetInv.deadlineText} (${formatSourcingDate(targetInv.deadlineAt)}).`
              : "Extend the submission deadline for all active vendors in this sourcing case."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {errorSentence && (
            <div className="p-3 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 text-xs font-medium text-[var(--danger)] flex items-start gap-2">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{errorSentence}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="extend-days-input" className="text-xs font-medium text-[var(--text-secondary)]">
                Additional working days
              </label>
              <span className="text-[11px] text-[var(--text-muted)]">
                Up to {maxExtensionDays || 15} days from invite
              </span>
            </div>
            <Input
              id="extend-days-input"
              type="number"
              min={1}
              max={30}
              value={workingDays}
              onChange={(e) => setWorkingDays(parseInt(e.target.value, 10) || 1)}
              className="min-h-[44px] text-sm"
              required
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="extend-reason-input" className="text-xs font-medium text-[var(--text-secondary)]">
                Reason for extension
              </label>
              <span className="text-[11px] text-[var(--text-muted)]">
                Required (governance audit)
              </span>
            </div>
            <Textarea
              id="extend-reason-input"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Vendor requested additional days to complete technical screenings..."
              className="text-sm min-h-[80px]"
              required
              minLength={3}
              maxLength={300}
            />
          </div>

          <DialogFooter className="pt-2 gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              className="min-h-[44px]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || !reason.trim() || workingDays < 1}
              className="min-h-[44px] bg-[var(--primary-dark)] text-white hover:bg-[var(--primary-dark)]/90"
            >
              {submitting ? "Extending..." : "Confirm extension"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
