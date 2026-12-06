"use client";

import * as React from "react";
import {
  Upload,
  FileSpreadsheet,
  Download,
  AlertCircle,
  CheckCircle2,
  FileUp,
  X,
  Loader2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { budgetLinesApi } from "@/lib/api/budget-lines";
import {
  downloadBudgetLineTemplate,
  parseBudgetLineExcel,
  ParseResult,
} from "@/lib/utils/budget-excel";

export interface UploadBudgetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  periodCode?: string;
  onSuccess?: () => void;
}

export function UploadBudgetDialog({
  open,
  onOpenChange,
  periodCode = "FY 2026",
  onSuccess,
}: UploadBudgetDialogProps) {
  const { user } = useAuth();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const [isDownloading, setIsDownloading] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const [isDragging, setIsDragging] = React.useState(false);

  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [parseResult, setParseResult] = React.useState<ParseResult | null>(null);
  const [parseError, setParseError] = React.useState<string | null>(null);

  const currentUserId = user?.userId || "3AA581E5-954C-43F3-AB67-E0E7014A5A91";

  // Reset state on open/close
  React.useEffect(() => {
    if (!open) {
      setSelectedFile(null);
      setParseResult(null);
      setParseError(null);
      setIsUploading(false);
    }
  }, [open]);

  // Handle template download
  const handleDownloadTemplate = async () => {
    try {
      setIsDownloading(true);
      toast.info("Preparing template with live fiscal years, categories & org units...");
      await downloadBudgetLineTemplate(currentUserId);
      toast.success("Excel template downloaded successfully!");
    } catch (err: any) {
      console.error("Failed to download template:", err);
      toast.error(err?.message || "Failed to download template.");
    } finally {
      setIsDownloading(false);
    }
  };

  // Process file after select or drop
  const processFile = async (file: File) => {
    setSelectedFile(file);
    setParseError(null);
    setParseResult(null);

    try {
      const result = await parseBudgetLineExcel(file, currentUserId);
      setParseResult(result);

      if (result.validCount === 0) {
        setParseError("No valid budget line records found in the spreadsheet.");
      } else {
        toast.info(`Parsed ${result.rows.length} rows (${result.validCount} valid)`);
      }
    } catch (err: any) {
      console.error("Error reading Excel:", err);
      setParseError(err?.message || "Failed to parse Excel file. Please use the official template.");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    // reset input so user can reselect same file if needed
    e.target.value = "";
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      const ext = file.name.split(".").pop()?.toLowerCase();
      if (ext === "xlsx" || ext === "xls" || ext === "csv") {
        processFile(file);
      } else {
        toast.error("Please drop an Excel file (.xlsx or .xls)");
      }
    }
  };

  // Upload parsed budget lines to backend
  const handleUploadSubmit = async () => {
    if (!parseResult || parseResult.validCount === 0) {
      toast.error("Please provide a spreadsheet with valid budget lines to upload.");
      return;
    }

    const validRows = parseResult.rows.filter((r) => r.isValid);
    const payload = validRows.map((r) => ({
      fiscalYearId: r.fiscalYearId,
      orgUnitId: r.orgUnitId,
      budgetCategoryId: r.budgetCategoryId,
      lineCode: r.lineCode,
      lineName: r.lineName,
      oracleAccountString: r.oracleAccountString,
      currencyCode: r.currencyCode,
      status: "ACTIVE", // defaulted by code
      ownerUserId: r.ownerUserId || currentUserId,
      unitCode: r.unitCode,
      annualBudget: r.annualBudget,
      createdBy: currentUserId, // obtained from code level
    }));

    try {
      setIsUploading(true);
      const res = await budgetLinesApi.createBulk(payload);
      toast.success(
        `Successfully uploaded ${Array.isArray(res) ? res.length : payload.length} budget line(s)!`
      );
      onSuccess?.();
      onOpenChange(false);
    } catch (err: any) {
      console.error("Upload error:", err);
      const msg = err.response?.data?.message || err.message || "Failed to upload budget lines";
      toast.error(`Upload failed: ${msg}`);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl rounded-xl p-6 border-border/80 shadow-xl bg-card">
        <DialogHeader className="space-y-2 text-left">
          <div className="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-1">
            <Upload className="size-5" />
          </div>
          <DialogTitle className="text-lg font-bold font-[family-name:var(--font-ui)]">
            Upload Budget Lines — {periodCode}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
            Upload departmental budget lines via spreadsheet. Records will be validated and
            imported into the financial ledger with active status.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Hidden File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx, .xls, .csv"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* File Dropzone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200 space-y-2.5 ${
              isDragging
                ? "border-primary bg-primary/5 scale-[1.01]"
                : "border-border/80 hover:border-primary/50 bg-muted/20 hover:bg-muted/40"
            }`}
          >
            <div className="size-11 mx-auto rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <FileUp className="size-5" />
            </div>

            <div className="space-y-1">
              <p className="text-xs sm:text-sm font-semibold text-foreground">
                {selectedFile ? selectedFile.name : "Click to browse or drag & drop spreadsheet here"}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Supports Excel (.xlsx, .xls) conforming to the official template columns
              </p>
            </div>
          </div>

          {/* Parsed File Details Card */}
          {selectedFile && parseResult && (
            <div className="rounded-lg border border-border/80 bg-surface-2/60 p-3.5 space-y-2.5 animate-in fade-in-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="size-4 text-emerald-500" />
                  <span className="text-xs font-semibold text-foreground truncate max-w-[260px]">
                    {selectedFile.name}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    ({(selectedFile.size / 1024).toFixed(1)} KB)
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedFile(null);
                    setParseResult(null);
                  }}
                  className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 border-t border-border/60">
                <div className="bg-card/80 p-2 rounded-md border border-border/60 text-center">
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold block">
                    Total Rows
                  </span>
                  <span className="text-sm font-bold text-foreground">
                    {parseResult.rows.length}
                  </span>
                </div>

                <div className="bg-card/80 p-2 rounded-md border border-border/60 text-center">
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold block">
                    Valid Lines
                  </span>
                  <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1">
                    <CheckCircle2 className="size-3" />
                    {parseResult.validCount}
                  </span>
                </div>

                <div className="bg-card/80 p-2 rounded-md border border-border/60 text-center">
                  <span className="text-[10px] text-muted-foreground uppercase font-semibold block">
                    Total Volume
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-foreground truncate block">
                    {new Intl.NumberFormat("en-AE", {
                      style: "currency",
                      currency: "AED",
                      maximumFractionDigits: 0,
                    }).format(parseResult.totalBudget)}
                  </span>
                </div>
              </div>

              {parseResult.invalidCount > 0 && (
                <div className="p-2 rounded bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-400 space-y-1">
                  <div className="flex items-center gap-1.5 font-medium">
                    <AlertCircle className="size-3.5 shrink-0" />
                    <span>{parseResult.invalidCount} row(s) contain missing or invalid fields:</span>
                  </div>
                  <ul className="list-disc list-inside text-[11px] space-y-0.5 max-h-20 overflow-y-auto pl-1">
                    {parseResult.rows
                      .filter((r) => !r.isValid)
                      .slice(0, 5)
                      .map((r) => (
                        <li key={r.rowIndex}>
                          Row {r.rowIndex}: {r.errors.join(", ")}
                        </li>
                      ))}
                    {parseResult.invalidCount > 5 && (
                      <li>...and {parseResult.invalidCount - 5} more rows</li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          )}

          {parseError && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}

          {/* Template Download Link */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-surface-2/40 border border-border/70 text-xs">
            <div className="flex items-center gap-2.5">
              <span className="p-1.5 rounded-md bg-primary/10 text-primary">
                <Download className="size-4" />
              </span>
              <div>
                <span className="font-semibold text-foreground block">Official Excel Template</span>
                <span className="text-[11px] text-muted-foreground">
                  Includes required columns + 2nd Information sheet with all IDs
                </span>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={isDownloading}
              onClick={handleDownloadTemplate}
              className="text-xs font-semibold h-8 px-3 gap-1.5 cursor-pointer shadow-2xs"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="size-3 animate-spin" />
                  <span>Preparing...</span>
                </>
              ) : (
                <>
                  <Download className="size-3" />
                  <span>Download Template</span>
                </>
              )}
            </Button>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-border/60">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isUploading}
            className="rounded-lg text-xs h-9 cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            variant="default"
            size="sm"
            disabled={!parseResult || parseResult.validCount === 0 || isUploading}
            onClick={handleUploadSubmit}
            className="rounded-lg text-xs font-semibold h-9 px-4 gap-1.5 cursor-pointer shadow-xs"
          >
            {isUploading ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Importing Budget Lines...</span>
              </>
            ) : (
              <>
                <Upload className="size-3.5" />
                <span>
                  Upload {parseResult?.validCount ? `${parseResult.validCount} Lines` : "Spreadsheet"}
                </span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
