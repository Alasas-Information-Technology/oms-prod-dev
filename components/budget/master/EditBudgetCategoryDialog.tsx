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
import { toast } from "sonner";
import { IBudgetCategory, IUpdateBudgetCategoryDto } from "@/lib/api/budget-categories";
import { Pencil, Loader2 } from "lucide-react";

interface EditBudgetCategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: IBudgetCategory | null;
  onSubmit: (data: IUpdateBudgetCategoryDto) => Promise<void> | void;
}

export function EditBudgetCategoryDialog({
  open,
  onOpenChange,
  category,
  onSubmit,
}: EditBudgetCategoryDialogProps) {
  const [code, setCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [expenseType, setExpenseType] = React.useState("OPEX");
  const [oracleAccountCode, setOracleAccountCode] = React.useState("");
  const [isActive, setIsActive] = React.useState("true");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Sync form when dialog opens or category changes
  React.useEffect(() => {
    if (open && category) {
      setCode(category.code || "");
      setName(category.name || "");
      setExpenseType(category.expenseType || "OPEX");
      setOracleAccountCode(category.oracleAccountCode || "");
      setIsActive(category.isActive ? "true" : "false");
      setIsSubmitting(false);
    }
  }, [open, category]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!category) return;

    const trimmedCode = code.trim();
    if (!trimmedCode) {
      toast.error("Category code is required.");
      return;
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error("Category name is required.");
      return;
    }

    try {
      setIsSubmitting(true);
      await onSubmit({
        budgetCategoryId: category.budgetCategoryId,
        code: trimmedCode,
        name: trimmedName,
        expenseType,
        oracleAccountCode: oracleAccountCode.trim() || undefined,
        isActive: isActive === "true",
      });
      toast.success(`Category ${trimmedCode} updated successfully.`);
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update category.");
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
              <Pencil className="h-5 w-5 text-primary" />
            </div>
            <DialogTitle className="text-lg font-semibold text-foreground">
              Edit Budget Category
            </DialogTitle>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {/* Category Code */}
          <div className="space-y-1.5">
            <Label htmlFor="edit-cat-code" className="text-xs font-semibold text-foreground">
              Category Code <span className="text-destructive">*</span>
            </Label>
            <Input
              id="edit-cat-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. IT_SOFTWARE"
              className="h-9 font-medium"
              required
            />
          </div>

          {/* Category Name */}
          <div className="space-y-1.5">
            <Label htmlFor="edit-cat-name" className="text-xs font-semibold text-foreground">
              Category Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="edit-cat-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. IT Software & Tools"
              className="h-9"
              required
            />
          </div>

          {/* Expense Type & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="edit-cat-expense-type" className="text-xs font-semibold text-foreground">
                Expense Type <span className="text-destructive">*</span>
              </Label>
              <Select value={expenseType} onValueChange={setExpenseType}>
                <SelectTrigger id="edit-cat-expense-type" className="h-9">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CAPEX">CAPEX (Capital Expenditure)</SelectItem>
                  <SelectItem value="OPEX">OPEX (Operating Expenditure)</SelectItem>
                  <SelectItem value="DIRECT">DIRECT</SelectItem>
                  <SelectItem value="INDIRECT">INDIRECT</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-cat-status" className="text-xs font-semibold text-foreground">
                Status
              </Label>
              <Select value={isActive} onValueChange={setIsActive}>
                <SelectTrigger id="edit-cat-status" className="h-9">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="true">Active</SelectItem>
                  <SelectItem value="false">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Oracle Account Code */}
          <div className="space-y-1.5">
            <Label htmlFor="edit-cat-oracle-account" className="text-xs font-semibold text-foreground">
              Oracle Account Code (Optional)
            </Label>
            <Input
              id="edit-cat-oracle-account"
              value={oracleAccountCode}
              onChange={(e) => setOracleAccountCode(e.target.value)}
              placeholder="e.g. ORCL-ACC-1050"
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
