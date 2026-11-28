"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { closeCase } from "@/lib/sourcing/api";

interface CloseCollectionDialogProps {
  caseId: string;
  cvCount: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function CloseCollectionDialog({
  caseId,
  cvCount,
  open,
  onOpenChange,
  onSuccess,
}: CloseCollectionDialogProps) {
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleClose = async (e: React.MouseEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await closeCase(caseId, { reason: reason.trim() || null });
      toast.success("Collection closed successfully.");
      onOpenChange(false);
      onSuccess();
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      toast.error(errorObj?.response?.data?.message || "Failed to close collection.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="w-full sm:max-w-lg p-6 gap-5">
        <AlertDialogHeader className="gap-2">
          <div className="size-10 rounded-full bg-[var(--warning)]/15 text-[var(--warning)] flex items-center justify-center">
            <AlertTriangle className="size-5" />
          </div>
          <AlertDialogTitle className="text-lg font-semibold text-[var(--text-primary)]">
            Close collection?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Close collection? Vendors can no longer upload. {cvCount} {cvCount === 1 ? "CV stays" : "CVs stay"} for review.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-1.5 pt-1">
          <label htmlFor="close-reason-input" className="text-xs font-medium text-[var(--text-secondary)]">
            Optional closure note
          </label>
          <Input
            id="close-reason-input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g., Sufficient candidate profiles received..."
            className="min-h-[44px] text-sm"
          />
        </div>

        <AlertDialogFooter className="gap-2 sm:gap-0 pt-2">
          <AlertDialogCancel className="min-h-[44px]">Keep collecting</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleClose}
            disabled={submitting}
            className="min-h-[44px] bg-[var(--primary-dark)] text-white hover:bg-[var(--primary-dark)]/90"
          >
            {submitting ? "Closing..." : "Close collection"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
