"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import { DatePickerField } from "@/components/shared/DatePickerField";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import {
  IBudgetPeriod,
  IUpdateBudgetPeriodDto,
  BudgetPeriodStatus,
} from "@/lib/api/budget-periods";
import { FiscalYearOption } from "./AddBudgetPeriodDialog";
import { CalendarClock, Loader2 } from "lucide-react";

interface EditBudgetPeriodDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  period: IBudgetPeriod | null;
  fiscalYears?: FiscalYearOption[];
  onSubmit: (data: IUpdateBudgetPeriodDto) => Promise<void> | void;
}

export function EditBudgetPeriodDialog({
  open,
  onOpenChange,
  period,
  fiscalYears = [],
  onSubmit,
}: EditBudgetPeriodDialogProps) {
  const [periodCode, setPeriodCode] = React.useState("");
  const [fiscalYearId, setFiscalYearId] = React.useState("");
  const [periodName, setPeriodName] = React.useState("");
  const [periodNum, setPeriodNum] = React.useState<number | "">(1);
  const [startDate, setStartDate] = React.useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = React.useState<Date | undefined>(undefined);
  const [status, setStatus] = React.useState<BudgetPeriodStatus>("OPEN");
  const [oraclePeriodName, setOraclePeriodName] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Sync state when dialog opens or period changes
  React.useEffect(() => {
    if (open && period) {
      setPeriodCode(period.periodCode !== undefined && period.periodCode !== null ? String(period.periodCode) : "");
      setFiscalYearId(period.fiscalYearId ? String(period.fiscalYearId) : "");
      setPeriodName(period.periodName || "");
      setPeriodNum(period.periodNum !== undefined && period.periodNum !== null ? Number(period.periodNum) : 1);

      try {
        setStartDate(period.startDate ? parseISO(period.startDate) : undefined);
      } catch {
        setStartDate(undefined);
      }

      try {
        setEndDate(period.endDate ? parseISO(period.endDate) : undefined);
      } catch {
        setEndDate(undefined);
      }

      setStatus(period.status || "OPEN");
      setOraclePeriodName(period.oraclePeriodName || "");
      setIsSubmitting(false);
    }
  }, [open, period]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!period) return;

    const trimmedCode = periodCode.trim();
    if (!trimmedCode) {
      toast.error("Period code is required.");
      return;
    }

    if (!fiscalYearId) {
      toast.error("Please select a fiscal year.");
      return;
    }

    const trimmedName = periodName.trim();
    if (!trimmedName) {
      toast.error("Period name is required.");
      return;
    }

    if (trimmedName.length > 15) {
      toast.error("Period name must not exceed 15 characters (e.g. Jan-2026).");
      return;
    }

    if (periodNum === "" || Number(periodNum) < 1) {
      toast.error("Period number must be a positive integer.");
      return;
    }

    if (!startDate) {
      toast.error("Start date is required.");
      return;
    }

    if (!endDate) {
      toast.error("End date is required.");
      return;
    }

    if (startDate > endDate) {
      toast.error("End date must be greater than or equal to start date.");
      return;
    }

    // Convert code to number if numeric, otherwise preserve as string
    const parsedCode = !isNaN(Number(trimmedCode)) && trimmedCode !== "" ? Number(trimmedCode) : trimmedCode;

    try {
      setIsSubmitting(true);
      await onSubmit({
        periodId: period.periodId,
        periodCode: parsedCode,
        fiscalYearId,
        periodName: trimmedName,
        periodNum: Number(periodNum),
        startDate: format(startDate, "yyyy-MM-dd"),
        endDate: format(endDate, "yyyy-MM-dd"),
        status,
        oraclePeriodName: oraclePeriodName.trim() || undefined,
      });
      toast.success(`Budget period "${trimmedName}" updated successfully.`);
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update budget period.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <DialogHeader className="gap-1.5 pb-2">
          <div className="flex items-center gap-2.5 text-primary mb-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10">
              <CalendarClock className="h-5 w-5 text-primary" />
            </div>
            <DialogTitle className="text-lg font-semibold text-foreground">
              Edit Budget Period
            </DialogTitle>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {/* Row 1: Period Code & Fiscal Year */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="edit-bp-code" className="text-xs font-semibold text-foreground">
                Period Code <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-bp-code"
                placeholder="e.g. 101 or P01"
                value={periodCode}
                onChange={(e) => setPeriodCode(e.target.value)}
                disabled={isSubmitting}
                className="h-9 font-medium"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-bp-fy" className="text-xs font-semibold text-foreground">
                Fiscal Year <span className="text-destructive">*</span>
              </Label>
              <Select
                value={fiscalYearId}
                onValueChange={setFiscalYearId}
                disabled={isSubmitting}
              >
                <SelectTrigger id="edit-bp-fy" className="h-9 cursor-pointer">
                  <SelectValue placeholder="Select fiscal year" />
                </SelectTrigger>
                <SelectContent>
                  {fiscalYears.map((fy) => {
                    const fyId = String(fy.fiscalYearId ?? fy.fiscal_year_id ?? "");
                    return (
                      <SelectItem
                        key={fyId}
                        value={fyId}
                        className="cursor-pointer"
                      >
                        {fy.code}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Row 2: Period Name & Period Number */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="edit-bp-name" className="text-xs font-semibold text-foreground">
                Period Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-bp-name"
                placeholder="e.g. Jan-2026"
                value={periodName}
                maxLength={15}
                onChange={(e) => setPeriodName(e.target.value)}
                disabled={isSubmitting}
                className="h-9"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-bp-num" className="text-xs font-semibold text-foreground">
                Period Number <span className="text-destructive">*</span>
              </Label>
              <Input
                id="edit-bp-num"
                type="number"
                min={1}
                placeholder="1"
                value={periodNum}
                onChange={(e) => setPeriodNum(e.target.value === "" ? "" : Number(e.target.value))}
                disabled={isSubmitting}
                className="h-9"
                required
              />
            </div>
          </div>

          {/* Row 3: Date range */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Start Date <span className="text-destructive">*</span>
              </Label>
              <DatePickerField
                value={startDate}
                onChange={setStartDate}
                placeholder="Select start date"
                disabled={isSubmitting}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                End Date <span className="text-destructive">*</span>
              </Label>
              <DatePickerField
                value={endDate}
                onChange={setEndDate}
                placeholder="Select end date"
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Row 4: Status */}
          <div className="space-y-1.5">
            <Label htmlFor="edit-bp-status" className="text-xs font-semibold text-foreground">
              Status <span className="text-destructive">*</span>
            </Label>
            <Select
              value={status}
              onValueChange={(val) => setStatus(val as BudgetPeriodStatus)}
              disabled={isSubmitting}
            >
              <SelectTrigger id="edit-bp-status" className="h-9 cursor-pointer">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DRAFT" className="cursor-pointer">
                  <span className="font-medium text-amber-600 dark:text-amber-400">DRAFT</span>
                </SelectItem>
                <SelectItem value="OPEN" className="cursor-pointer">
                  <span className="font-medium text-emerald-600 dark:text-emerald-400">OPEN</span>
                </SelectItem>
                <SelectItem value="FROZEN" className="cursor-pointer">
                  <span className="font-medium text-sky-600 dark:text-sky-400">FROZEN</span>
                </SelectItem>
                <SelectItem value="CLOSED" className="cursor-pointer">
                  <span className="font-medium text-muted-foreground">CLOSED</span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Row 5: Oracle Period Name */}
          <div className="space-y-1.5">
            <Label htmlFor="edit-bp-oracle" className="text-xs font-semibold text-foreground">
              Oracle Period Name (Optional)
            </Label>
            <Input
              id="edit-bp-oracle"
              placeholder="e.g. JAN-26"
              value={oraclePeriodName}
              onChange={(e) => setOraclePeriodName(e.target.value)}
              disabled={isSubmitting}
              className="h-9 font-mono uppercase"
            />
          </div>

          <DialogFooter className="pt-3 gap-2 sm:gap-0 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="h-9 px-4 text-xs font-medium cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting}
              className="h-9 px-4 text-xs font-medium cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  Updating...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
