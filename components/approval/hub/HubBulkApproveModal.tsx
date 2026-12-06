"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { HubInstanceRow } from "@/lib/approval/types";
import { submitBulkDecision } from "@/lib/approval/api";
import { toast } from "sonner";

interface HubBulkApproveModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedItems: HubInstanceRow[];
  onSuccess: () => void;
}

function formatMinorUnits(amountMinor?: number | null, currency = "AED"): string {
  if (amountMinor === null || amountMinor === undefined) return "—";
  const main = amountMinor / 100;
  return `${currency} ${main.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function HubBulkApproveModal({
  isOpen,
  onClose,
  selectedItems,
  onSuccess,
}: HubBulkApproveModalProps) {
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const taskIds = selectedItems
    .map((item) => item.myTask?.taskId)
    .filter((id): id is string => Boolean(id));

  const totalAmountMinor = selectedItems.reduce(
    (sum, item) => sum + (item.amountMinor || 0),
    0,
  );

  const handleSubmit = async () => {
    if (taskIds.length === 0) return;
    if (taskIds.length > 25) {
      toast.error("Bulk approval limit is 25 items at a time.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitBulkDecision({
        taskIds,
        action: "APPROVE",
        comment: comment.trim() || undefined,
      });

      if (res.succeeded > 0) {
        toast.success(`Successfully approved ${res.succeeded} of ${res.total} requests.`);
      }

      if (res.failed > 0) {
        const changedCount = res.results.filter((r) => r.status === "TASK_CHANGED").length;
        if (changedCount > 0) {
          toast.warning(`${changedCount} task(s) had already changed or been decided by another user.`);
        } else {
          toast.error(`${res.failed} task(s) could not be approved.`);
        }
      }

      setComment("");
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || "Failed to execute bulk approval.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && !isSubmitting && onClose()}>
      <AlertDialogContent className="sm:w-[min(30rem,calc(100vw-1.5rem))] max-w-2xl p-6 gap-5 bg-card border-border shadow-xl">
        <AlertDialogHeader className="gap-1.5">
          <div className="flex items-center gap-2 text-primary font-bold">
            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <AlertDialogTitle className="text-lg font-bold font-display">
              Bulk Approve Requisitions ({selectedItems.length})
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed">
            Review the selected requisition lines below. All {selectedItems.length} tasks will be approved atomically in your queue. Rejection or send-back decisions must be performed individually.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {/* Selected Items Scrollable List */}
        <div className="flex flex-col gap-2 max-h-60 overflow-y-auto p-1 pr-2 rounded-md border border-border bg-background/50">
          {selectedItems.map((item) => (
            <div
              key={item.instanceId}
              className="flex items-center justify-between gap-3 p-2.5 rounded-md border border-border bg-card text-xs shadow-2xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {item.parent?.code && (
                  <Badge variant="outline" className="font-bold text-[11px] shrink-0 border-border">
                    {item.parent.code}
                  </Badge>
                )}
                <div className="flex flex-col min-w-0">
                  <span className="font-semibold text-foreground truncate">{item.title}</span>
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1.5 truncate">
                    <span>{item.requester.name}</span>
                    {item.subtitle && (
                      <>
                        <span>·</span>
                        <span>{item.subtitle}</span>
                      </>
                    )}
                  </span>
                </div>
              </div>

              <div className="text-right shrink-0 font-bold text-foreground">
                {formatMinorUnits(item.amountMinor, item.currency)}
              </div>
            </div>
          ))}
        </div>

        {/* Total Cost Summary */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border text-xs">
          <span className="font-semibold text-muted-foreground">Total Commitment for Selection:</span>
          <span className="text-sm font-bold text-foreground font-display">
            {formatMinorUnits(totalAmountMinor, selectedItems[0]?.currency || "AED")}
          </span>
        </div>

        {/* Shared Justification Comment */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="bulk-comment" className="text-xs font-semibold text-foreground">
            Approval Comment <span className="text-muted-foreground font-normal">(Shared across all tasks, optional)</span>
          </Label>
          <Textarea
            id="bulk-comment"
            placeholder="e.g., Reviewed against departmental budget allocations and ratified."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            disabled={isSubmitting}
            maxLength={1000}
            rows={3}
            className="text-xs bg-card dark:bg-background border-border resize-none"
          />
          <div className="flex justify-end text-[11px] text-muted-foreground">
            {comment.length} / 1000 characters
          </div>
        </div>

        {/* AlertDialog Footer with 44px Controls */}
        <AlertDialogFooter className="gap-2 sm:gap-2 pt-2 border-t border-border/60">
          <Button data-confirm-cancel=""
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-11 min-h-[44px] px-5 text-xs font-medium border-border"
          >
            Cancel
          </Button>

          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || taskIds.length === 0}
            className="h-11 min-h-[44px] px-6 text-xs font-semibold bg-primary hover:bg-primary-dark text-primary-foreground gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Approving {selectedItems.length} items...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Confirm Approval ({selectedItems.length})</span>
              </>
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
