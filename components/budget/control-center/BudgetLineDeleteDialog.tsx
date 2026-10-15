"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { IBudgetLine, budgetLinesApi } from "@/lib/api/budget-lines";
import { toast } from "sonner";
import { AlertTriangle, Loader2 } from "lucide-react";

interface BudgetLineDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  budgetLine: IBudgetLine | null;
  onSuccess?: () => void;
}

export function BudgetLineDeleteDialog({
  open,
  onOpenChange,
  budgetLine,
  onSuccess,
}: BudgetLineDeleteDialogProps) {
  const [isDeleting, setIsDeleting] = React.useState(false);

  const handleDelete = async () => {
    if (!budgetLine) return;

    try {
      setIsDeleting(true);
      await budgetLinesApi.delete(budgetLine.budgetLineId);
      toast.success(`Budget line ${budgetLine.lineCode} deleted successfully.`);
      onSuccess?.();
      onOpenChange(false);
    } catch (err: any) {
      console.error("Delete budget line error:", err);
      const msg = err.response?.data?.message || err.message || "Failed to delete budget line";
      toast.error(`Delete failed: ${msg}`);
    } finally {
      setIsDeleting(false);
    }
  };

  if (!budgetLine) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-xl p-6 border-border/80 shadow-xl bg-card">
        <DialogHeader className="space-y-2 text-left">
          <div className="size-10 rounded-lg bg-destructive/10 text-destructive flex items-center justify-center mb-1">
            <AlertTriangle className="size-5" />
          </div>
          <DialogTitle className="text-lg font-bold font-[family-name:var(--font-ui)]">
            Delete Budget Line
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
            Are you sure you want to delete budget line{" "}
            <span className="font-semibold text-foreground font-mono">{budgetLine.lineCode}</span> (
            <span className="font-medium text-foreground">{budgetLine.lineName}</span>)? This action
            will mark the line as deleted in the financial ledger.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg bg-surface-2/60 border border-border/70 p-3 space-y-1.5 text-xs text-muted-foreground">
          <div className="flex justify-between">
            <span>Annual Budget:</span>
            <span className="font-semibold text-foreground">
              {new Intl.NumberFormat("en-AE", {
                style: "currency",
                currency: budgetLine.currencyCode || "AED",
              }).format(budgetLine.annualBudget || 0)}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Organization:</span>
            <span className="font-semibold text-foreground">
              {budgetLine.orgUnitName || budgetLine.orgUnitCode || "—"}
            </span>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-border/60">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isDeleting}
            className="rounded-lg text-xs h-9 cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            disabled={isDeleting}
            className="rounded-lg text-xs font-semibold h-9 px-4 gap-1.5 cursor-pointer shadow-xs"
          >
            {isDeleting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Deleting...</span>
              </>
            ) : (
              <span>Confirm Delete</span>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
