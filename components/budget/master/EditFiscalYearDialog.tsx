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
import { IFiscalYear, IUpdateFiscalYearDto, FiscalYearStatus } from "@/lib/api/fiscal-years";
import { CalendarRange, Loader2 } from "lucide-react";

interface EditFiscalYearDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fiscalYear: IFiscalYear | null;
  onSubmit: (data: IUpdateFiscalYearDto) => Promise<void> | void;
}

export function EditFiscalYearDialog({
  open,
  onOpenChange,
  fiscalYear,
  onSubmit,
}: EditFiscalYearDialogProps) {
  const [code, setCode] = React.useState("");
  const [startDate, setStartDate] = React.useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = React.useState<Date | undefined>(undefined);
  const [status, setStatus] = React.useState<FiscalYearStatus>("OPEN");
  const [oracleBudgetName, setOracleBudgetName] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Sync form when dialog opens or fiscalYear changes
  React.useEffect(() => {
    if (open && fiscalYear) {
      setCode(fiscalYear.code || "");
      try {
        setStartDate(fiscalYear.startDate ? parseISO(fiscalYear.startDate) : undefined);
      } catch {
        setStartDate(undefined);
      }
      try {
        setEndDate(fiscalYear.endDate ? parseISO(fiscalYear.endDate) : undefined);
      } catch {
        setEndDate(undefined);
      }
      setStatus(fiscalYear.status || "OPEN");
      setOracleBudgetName(fiscalYear.oracleBudgetName || "");
      setIsSubmitting(false);
    }
  }, [open, fiscalYear]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fiscalYear) return;

    const trimmedCode = code.trim();
    if (!trimmedCode) {
      toast.error("Fiscal year code is required.");
      return;
    }

    if (trimmedCode.length > 10) {
      toast.error("Fiscal year code must not exceed 10 characters.");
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

    try {
      setIsSubmitting(true);
      await onSubmit({
        fiscalYearId: fiscalYear.fiscalYearId,
        code: trimmedCode,
        startDate: format(startDate, "yyyy-MM-dd"),
        endDate: format(endDate, "yyyy-MM-dd"),
        status,
        oracleBudgetName: oracleBudgetName.trim() || undefined,
      });
      toast.success(`Fiscal year ${trimmedCode} updated successfully.`);
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update fiscal year.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-6">
        <DialogHeader className="gap-1.5 pb-2">
          <div className="flex items-center gap-2.5 text-primary mb-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10">
              <CalendarRange className="h-5 w-5 text-primary" />
            </div>
            <DialogTitle className="text-lg font-semibold text-foreground">
              Edit Fiscal Year
            </DialogTitle>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {/* Fiscal Year Code */}
          <div className="space-y-1.5">
            <Label htmlFor="edit-fy-code" className="text-xs font-semibold text-foreground">
              Fiscal Year Code <span className="text-destructive">*</span>
            </Label>
            <Input
              id="edit-fy-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. FY2026"
              maxLength={10}
              className="h-9 font-medium"
              required
            />
            <p className="text-[11px] text-muted-foreground">Max 10 characters (e.g. FY2026)</p>
          </div>

          {/* Date Range: Start Date & End Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Start Date <span className="text-destructive">*</span>
              </Label>
              <DatePickerField
                value={startDate}
                onChange={setStartDate}
                placeholder="Pick start date"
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
                placeholder="Pick end date"
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Status */}
          <div className="space-y-1.5">
            <Label htmlFor="edit-fy-status" className="text-xs font-semibold text-foreground">
              Initial Status <span className="text-destructive">*</span>
            </Label>
            <Select value={status} onValueChange={(val) => setStatus(val as FiscalYearStatus)}>
              <SelectTrigger id="edit-fy-status" className="h-9">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DRAFT">DRAFT</SelectItem>
                <SelectItem value="OPEN">OPEN</SelectItem>
                <SelectItem value="FROZEN">FROZEN</SelectItem>
                <SelectItem value="CLOSED">CLOSED</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Oracle Budget Name */}
          <div className="space-y-1.5">
            <Label htmlFor="edit-fy-oracle-name" className="text-xs font-semibold text-foreground">
              Oracle Budget Name (Optional)
            </Label>
            <Input
              id="edit-fy-oracle-name"
              value={oracleBudgetName}
              onChange={(e) => setOracleBudgetName(e.target.value)}
              placeholder="e.g. FY2026_ORACLE_BUDGET"
              className="h-9"
            />
          </div>

          <DialogFooter className="gap-2 pt-3 border-t border-border/60">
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
