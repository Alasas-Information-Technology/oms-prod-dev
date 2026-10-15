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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { IBudgetLine, IUpdateBudgetLinePayload, budgetLinesApi } from "@/lib/api/budget-lines";
import { toast } from "sonner";
import { Loader2, Pencil } from "lucide-react";

interface BudgetLineEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  budgetLine: IBudgetLine | null;
  onSuccess?: (updated: IBudgetLine) => void;
}

export function BudgetLineEditDialog({
  open,
  onOpenChange,
  budgetLine,
  onSuccess,
}: BudgetLineEditDialogProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Form states
  const [lineCode, setLineCode] = React.useState("");
  const [lineName, setLineName] = React.useState("");
  const [annualBudget, setAnnualBudget] = React.useState<number | string>(0);
  const [oracleAccountString, setOracleAccountString] = React.useState("");
  const [currencyCode, setCurrencyCode] = React.useState("AED");
  const [status, setStatus] = React.useState("ACTIVE");
  const [unitCode, setUnitCode] = React.useState("");

  // Sync state whenever dialog opens with a budgetLine
  React.useEffect(() => {
    if (budgetLine && open) {
      setLineCode(budgetLine.lineCode || "");
      setLineName(budgetLine.lineName || "");
      setAnnualBudget(budgetLine.annualBudget ?? 0);
      setOracleAccountString(budgetLine.oracleAccountString || "");
      setCurrencyCode(budgetLine.currencyCode || "AED");
      setStatus(budgetLine.status || "ACTIVE");
      setUnitCode(budgetLine.unitCode || "");
    }
  }, [budgetLine, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!budgetLine) return;

    if (!lineName.trim()) {
      toast.error("Budget Line Name is required.");
      return;
    }

    const budgetNum = typeof annualBudget === "string" ? parseFloat(annualBudget) : annualBudget;
    if (isNaN(budgetNum) || budgetNum < 0) {
      toast.error("Please enter a valid annual budget amount.");
      return;
    }

    const payload: IUpdateBudgetLinePayload = {
      lineCode: lineCode.trim(),
      lineName: lineName.trim(),
      annualBudget: budgetNum,
      oracleAccountString: oracleAccountString.trim(),
      currencyCode: currencyCode.trim().toUpperCase(),
      status,
      unitCode: unitCode.trim(),
    };

    try {
      setIsSubmitting(true);
      const updated = await budgetLinesApi.update(budgetLine.budgetLineId, payload);
      toast.success("Budget line updated successfully!");
      onSuccess?.(updated || { ...budgetLine, ...payload });
      onOpenChange(false);
    } catch (err: any) {
      console.error("Update budget line error:", err);
      const msg = err.response?.data?.message || err.message || "Failed to update budget line";
      toast.error(`Update failed: ${msg}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!budgetLine) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-xl p-6 border-border/80 shadow-xl bg-card">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader className="space-y-1.5 text-left">
            <div className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-1">
              <Pencil className="size-4" />
            </div>
            <DialogTitle className="text-lg font-bold font-[family-name:var(--font-ui)]">
              Update Budget Line
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Modify details for line <span className="font-mono font-semibold text-foreground">{budgetLine.lineCode}</span>.
              Changes are immediately applied to the financial ledger.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-1">
            {/* Line Name */}
            <div className="space-y-1.5">
              <Label htmlFor="lineName" className="text-xs font-semibold">
                Budget Line Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="lineName"
                value={lineName}
                onChange={(e) => setLineName(e.target.value)}
                placeholder="e.g. IT Hardware and Server Infrastructure Refresh"
                className="h-9 text-xs sm:text-sm bg-surface-2/60 border-border/80"
                required
              />
            </div>

            {/* Annual Budget & Currency */}
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label htmlFor="annualBudget" className="text-xs font-semibold">
                  Annual Budget <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="annualBudget"
                  type="number"
                  step="0.01"
                  min="0"
                  value={annualBudget}
                  onChange={(e) => setAnnualBudget(e.target.value)}
                  className="h-9 text-xs sm:text-sm tabular-nums bg-surface-2/60 border-border/80"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="currencyCode" className="text-xs font-semibold">
                  Currency
                </Label>
                <Input
                  id="currencyCode"
                  value={currencyCode}
                  onChange={(e) => setCurrencyCode(e.target.value.toUpperCase())}
                  maxLength={3}
                  className="h-9 text-xs sm:text-sm uppercase font-mono bg-surface-2/60 border-border/80"
                />
              </div>
            </div>

            {/* Line Code & Unit Code */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="lineCode" className="text-xs font-semibold">
                  Line Code
                </Label>
                <Input
                  id="lineCode"
                  value={lineCode}
                  onChange={(e) => setLineCode(e.target.value)}
                  className="h-9 text-xs font-mono bg-surface-2/60 border-border/80"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="unitCode" className="text-xs font-semibold">
                  Unit Code
                </Label>
                <Input
                  id="unitCode"
                  value={unitCode}
                  onChange={(e) => setUnitCode(e.target.value)}
                  className="h-9 text-xs font-mono bg-surface-2/60 border-border/80"
                />
              </div>
            </div>

            {/* Oracle Account String */}
            <div className="space-y-1.5">
              <Label htmlFor="oracleAccountString" className="text-xs font-semibold">
                Oracle Account String
              </Label>
              <Input
                id="oracleAccountString"
                value={oracleAccountString}
                onChange={(e) => setOracleAccountString(e.target.value)}
                placeholder="01.100.5210.000.0000"
                className="h-9 text-xs font-mono bg-surface-2/60 border-border/80"
              />
            </div>

            {/* Status Select */}
            <div className="space-y-1.5">
              <Label htmlFor="status" className="text-xs font-semibold">
                Line Status
              </Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger id="status" className="h-9 text-xs bg-surface-2/60 border-border/80">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE" className="text-xs">
                    ACTIVE — Available for procurement commitments
                  </SelectItem>
                  <SelectItem value="FROZEN" className="text-xs">
                    FROZEN — Commitments temporarily paused
                  </SelectItem>
                  <SelectItem value="CLOSED" className="text-xs">
                    CLOSED — Inactive / Archived
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="rounded-lg text-xs h-9 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="default"
              size="sm"
              disabled={isSubmitting}
              className="rounded-lg text-xs font-semibold h-9 px-4 gap-1.5 cursor-pointer shadow-xs"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <span>Save Changes</span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
