"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { AlertCircle, Ban } from "lucide-react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cancelCase } from "@/lib/sourcing/api";

interface CancelCaseDialogProps {
  caseId: string;
  requestNo: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function CancelCaseDialog({
  caseId,
  requestNo,
  open,
  onOpenChange,
  onSuccess,
}: CancelCaseDialogProps) {
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setReason("");
      setErrorMessage(null);
    }
    onOpenChange(isOpen);
  };

  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim() || reason.trim().length < 3) {
      setErrorMessage("Please enter a cancellation reason of at least 3 characters.");
      return;
    }

    try {
      setSubmitting(true);
      setErrorMessage(null);

      await cancelCase(caseId, { reason: reason.trim() });
      toast.success(`Case ${requestNo} has been cancelled.`);
      handleOpenChange(false);
      onSuccess();
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setErrorMessage(errorObj?.response?.data?.message || "Failed to cancel sourcing case.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="sm:w-[min(30rem,calc(100vw-1.5rem))] w-full sm:max-w-lg p-6 gap-6" aria-describedby="cancel-case-desc">
        <AlertDialogHeader className="gap-2">
          <div className="size-10 rounded-full bg-[var(--danger)]/10 text-[var(--danger)] flex items-center justify-center">
            <Ban className="size-5" />
          </div>
          <AlertDialogTitle className="text-lg font-semibold text-[var(--text-primary)]">
            Cancel sourcing case {requestNo}?
          </AlertDialogTitle>
          <AlertDialogDescription id="cancel-case-desc" className="text-sm text-[var(--text-secondary)]">
            Cancelling this case will immediately withdraw all open vendor invitations and notify invited agencies. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <form onSubmit={handleCancelSubmit} className="space-y-4">
          {errorMessage && (
            <div className="p-3 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 text-xs font-medium text-[var(--danger)] flex items-start gap-2">
              <AlertCircle className="size-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="cancel-reason-input" className="text-xs font-medium text-[var(--text-secondary)]">
                Reason for cancellation
              </label>
              <span className="text-[11px] text-[var(--text-muted)]">
                Required (3–300 chars)
              </span>
            </div>
            <Textarea
              id="cancel-reason-input"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Department headcount requirements revised; role cancelled..."
              className="text-sm min-h-[80px]"
              required
              minLength={3}
              maxLength={300}
            />
          </div>

          <AlertDialogFooter className="pt-2 gap-2 sm:gap-0">
            <Button data-confirm-cancel=""
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              className="min-h-[44px]"
            >
              Keep case active
            </Button>
            <Button
              type="submit"
              disabled={submitting || reason.trim().length < 3}
              className="min-h-[44px] bg-[var(--danger)] text-white hover:bg-[var(--danger)]/90"
            >
              {submitting ? "Cancelling..." : "Confirm cancellation"}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
