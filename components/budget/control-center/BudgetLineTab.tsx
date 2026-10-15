"use client";

import * as React from "react";
import {
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { IBudgetLine, budgetLinesApi } from "@/lib/api/budget-lines";
import { BudgetLineDetailPanel } from "./BudgetLineDetailPanel";
import { BudgetLineEditDialog } from "./BudgetLineEditDialog";
import { BudgetLineDeleteDialog } from "./BudgetLineDeleteDialog";
import { UploadBudgetDialog } from "@/components/budget/UploadBudgetDialog";
import { toast } from "sonner";

function StatusBadge({ status }: { status: string }) {
  const norm = (status || "").toUpperCase();
  if (norm === "ACTIVE" || norm === "OPEN") {
    return (
      <Badge tone="success" className="h-5 gap-1.5 font-normal px-2 text-xs leading-none">
        <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
        ACTIVE
      </Badge>
    );
  }
  if (norm === "FROZEN" || norm === "HOLD") {
    return (
      <Badge
        tone="accent"
        className="h-5 gap-1.5 font-normal px-2 text-xs leading-none text-sky-700 dark:text-sky-300 bg-sky-500/10 border-sky-500/20"
      >
        <span className="size-1.5 rounded-full bg-sky-500" />
        FROZEN
      </Badge>
    );
  }
  return (
    <Badge tone="neutral" className="h-5 gap-1.5 font-normal px-2 text-xs leading-none">
      <span className="size-1.5 rounded-full bg-muted-foreground/60" />
      {norm || "CLOSED"}
    </Badge>
  );
}

function formatAED(amount: number): string {
  return new Intl.NumberFormat("en-AE", {
    style: "currency",
    currency: "AED",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export interface BudgetLineTabProps {
  search?: string;
  onOpenUpload?: () => void;
}

export function BudgetLineTab({ search = "", onOpenUpload }: BudgetLineTabProps) {
  const [lines, setLines] = React.useState<IBudgetLine[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  // Summary Detail Panel State (same pattern as Budget Transactions page)
  const [selectedLine, setSelectedLine] = React.useState<IBudgetLine | null>(null);
  const [isSummaryOpen, setIsSummaryOpen] = React.useState<boolean>(false);

  // Dialog States
  const [editingLine, setEditingLine] = React.useState<IBudgetLine | null>(null);
  const [editDialogOpen, setEditDialogOpen] = React.useState(false);

  const [deletingLine, setDeletingLine] = React.useState<IBudgetLine | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);

  const [uploadDialogOpen, setUploadDialogOpen] = React.useState(false);

  // Pagination State
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  // Fetch all budget lines from GET /api/v1/budget-lines
  const fetchBudgetLines = React.useCallback(async (quiet = false) => {
    if (!quiet) setIsLoading(true);
    try {
      const data = await budgetLinesApi.getAll();
      setLines(data);
      // If a line is currently selected, update its reference
      setSelectedLine((prev) => {
        if (!prev) return data.length > 0 ? data[0] : null;
        const matched = data.find((l) => l.budgetLineId === prev.budgetLineId);
        return matched || (data.length > 0 ? data[0] : null);
      });
    } catch (err: any) {
      console.error("Failed to fetch budget lines:", err);
      toast.error("Failed to load budget lines from server.");
    } finally {
      if (!quiet) setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchBudgetLines();
  }, [fetchBudgetLines]);

  // Filtering
  const filteredList = React.useMemo(() => {
    if (!search.trim()) return lines;
    const q = search.toLowerCase();
    return lines.filter(
      (l) =>
        (l.lineCode && l.lineCode.toLowerCase().includes(q)) ||
        (l.lineName && l.lineName.toLowerCase().includes(q)) ||
        (l.fiscalYearCode && l.fiscalYearCode.toLowerCase().includes(q)) ||
        (l.orgUnitName && l.orgUnitName.toLowerCase().includes(q)) ||
        (l.orgUnitCode && l.orgUnitCode.toLowerCase().includes(q)) ||
        (l.budgetCategoryName && l.budgetCategoryName.toLowerCase().includes(q)) ||
        (l.ownerDisplayName && l.ownerDisplayName.toLowerCase().includes(q)) ||
        (l.ownerUsername && l.ownerUsername.toLowerCase().includes(q)) ||
        (l.oracleAccountString && l.oracleAccountString.toLowerCase().includes(q))
    );
  }, [lines, search]);

  React.useEffect(() => {
    setPage(1);
  }, [search]);

  const totalPages = Math.ceil(filteredList.length / pageSize) || 1;
  const paginatedList = React.useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, page, pageSize]);

  // Handle Edit Action
  const handleEditClick = (line: IBudgetLine, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingLine(line);
    setEditDialogOpen(true);
  };

  // Handle Delete Action
  const handleDeleteClick = (line: IBudgetLine, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setDeletingLine(line);
    setDeleteDialogOpen(true);
  };

  // Handle Row Selection (Opens Summary section like Transactions Page)
  const handleRowClick = (line: IBudgetLine) => {
    setSelectedLine(line);
    setIsSummaryOpen(true);
  };

  return (
    <div className="flex flex-col flex-1 min-h-[calc(100vh-320px)] space-y-4 animate-in fade-in-50 duration-200">
      {/* Main Content Area: Smoothly expanding/collapsing Table and Summary Panel */}
      <div className="flex flex-col xl:flex-row w-full flex-1 min-h-0 items-stretch">
        {/* Left: Budget Lines Table (expands smoothly to 100% when summary is closed) */}
        <div className="flex-1 min-w-0 w-full flex flex-col h-full min-h-0 transition-all duration-300 ease-in-out">
          <div
            className="flex flex-col flex-1 h-full min-h-[calc(100vh-320px)] justify-between rounded-xl border border-border/80 bg-card overflow-hidden shadow-2xs"
            style={{ fontFamily: "var(--font-ui), 'Google Sans Flex', system-ui, sans-serif" }}
          >
            <div className="flex-1 overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border/80 bg-muted/40 hover:bg-muted/40 sticky top-0 z-10">
                    <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3 pl-6">
                      Budget Line
                    </TableHead>
                    <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3">
                      Annual Budget
                    </TableHead>
                    <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3">
                      Fiscal Year
                    </TableHead>
                    <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3">
                      Budget Category
                    </TableHead>
                    <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3">
                      Status
                    </TableHead>
                    <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3">
                      Owner
                    </TableHead>
                    {/* Actions Column Header */}
                    <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3 pr-6 text-right">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, idx) => (
                      <TableRow
                        key={`bl-skeleton-${idx}`}
                        className="border-b border-border/60"
                      >
                        {/* Budget Line */}
                        <TableCell className="py-2.5 pl-6">
                          <Skeleton className="h-4 w-40" />
                        </TableCell>

                        {/* Annual Budget */}
                        <TableCell className="py-2.5">
                          <Skeleton className="h-4 w-24" />
                        </TableCell>

                        {/* Fiscal Year */}
                        <TableCell className="py-2.5">
                          <Skeleton className="h-4 w-16" />
                        </TableCell>

                        {/* Budget Category */}
                        <TableCell className="py-2.5">
                          <Skeleton className="h-4 w-28" />
                        </TableCell>

                        {/* Status */}
                        <TableCell className="py-2.5">
                          <Skeleton className="h-5 w-16 rounded-full" />
                        </TableCell>

                        {/* Owner User */}
                        <TableCell className="py-2.5">
                          <Skeleton className="h-4 w-24" />
                        </TableCell>

                        {/* Actions */}
                        <TableCell className="pr-6 py-2.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Skeleton className="h-7 w-7 rounded-md" />
                            <Skeleton className="h-7 w-7 rounded-md" />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : paginatedList.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-14 text-muted-foreground">
                        <div className="flex flex-col items-center justify-center gap-2.5">
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted/60 text-muted-foreground">
                            <FileSpreadsheet className="h-6 w-6" />
                          </div>
                          <p className="text-sm font-semibold text-foreground">No budget lines found</p>
                          <p className="text-xs text-muted-foreground max-w-sm">
                            {search
                              ? `No records matching "${search}". Try clearing your search query.`
                              : "No budget lines found. Click 'Upload budget' to import an Excel sheet."}
                          </p>
                          {!search && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                onOpenUpload ? onOpenUpload() : setUploadDialogOpen(true)
                              }
                              className="mt-2 text-xs font-semibold h-8"
                            >
                              <Upload className="size-3.5 mr-1.5" />
                              Upload Budget Baseline
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedList.map((item) => {
                      const isSelected =
                        isSummaryOpen && selectedLine?.budgetLineId === item.budgetLineId;

                      return (
                        <TableRow
                          key={item.budgetLineId}
                          onClick={() => handleRowClick(item)}
                          className={cn(
                            "cursor-pointer transition-colors border-b border-border/60 hover:bg-muted/30",
                            isSelected ? "bg-muted/50" : "hover:bg-muted/30"
                          )}
                        >
                          {/* Budget Line */}
                          <TableCell className="pl-6 py-2.5 text-xs text-foreground font-normal">
                            <div className="flex flex-col min-w-[180px] max-w-[280px]">
                              <span
                                className="truncate"
                                title={item.lineName}
                              >
                                {item.lineName}
                              </span>
                              <span className="text-[11px] text-muted-foreground">
                                {item.lineCode}
                              </span>
                            </div>
                          </TableCell>

                          {/* Annual Budget */}
                          <TableCell className="py-2.5 text-xs text-foreground font-normal whitespace-nowrap">
                            {formatAED(item.annualBudget || 0)}
                          </TableCell>

                          {/* Fiscal Year (Plain text, no icon) */}
                          <TableCell className="py-2.5 text-xs text-foreground font-normal whitespace-nowrap">
                            {item.fiscalYearCode || item.fiscalYearId}
                          </TableCell>

                          {/* Budget Category (Plain text, no icon) */}
                          <TableCell className="py-2.5 text-xs text-foreground font-normal">
                            <span
                              className="truncate block max-w-[180px]"
                              title={item.budgetCategoryName || item.budgetCategoryCode || item.budgetCategoryId}
                            >
                              {item.budgetCategoryName || item.budgetCategoryCode || item.budgetCategoryId}
                            </span>
                          </TableCell>

                          {/* Status (Badge decoration kept) */}
                          <TableCell className="py-2.5 whitespace-nowrap">
                            <StatusBadge status={item.status} />
                          </TableCell>

                          {/* Owner User (Plain text, no icon) */}
                          <TableCell className="py-2.5 text-xs text-foreground font-normal whitespace-nowrap">
                            <span
                              className="truncate block max-w-[140px]"
                              title={item.ownerDisplayName || item.ownerUsername || item.ownerUserId}
                            >
                              {item.ownerDisplayName || item.ownerUsername || item.ownerUserId}
                            </span>
                          </TableCell>

                          {/* Actions Column (Update & Delete) */}
                          <TableCell className="pr-6 py-2.5 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => handleEditClick(item, e)}
                                className="h-7 w-7 p-0 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/70 cursor-pointer"
                                title="Update budget line"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                <span className="sr-only">Edit</span>
                              </Button>

                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => handleDeleteClick(item, e)}
                                className="h-7 w-7 p-0 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                                title="Delete budget line"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span className="sr-only">Delete</span>
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Footer row with record count & pagination */}
            <div className="px-6 py-3 border-t border-border/70 bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground shrink-0 mt-auto">
              <div className="flex items-center gap-4">
                <span>
                  Showing{" "}
                  <strong className="text-foreground font-semibold">
                    {filteredList.length === 0 ? 0 : (page - 1) * pageSize + 1}
                  </strong>
                  –
                  <strong className="text-foreground font-semibold">
                    {Math.min(page * pageSize, filteredList.length)}
                  </strong>{" "}
                  of <strong className="text-foreground font-semibold">{filteredList.length}</strong> lines
                </span>

                <div className="flex items-center gap-1.5">
                  <span>Rows:</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                    className="h-8 px-2.5 rounded-md border border-border/80 bg-card text-foreground text-xs shadow-2xs focus:outline-none cursor-pointer"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-medium mr-1">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="h-8 px-2.5 text-xs font-medium rounded-md shadow-2xs cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="h-8 px-2.5 text-xs font-medium rounded-md shadow-2xs cursor-pointer"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Summary Details Panel (smoothly collapses/expands with drawer animation) */}
        <div
          className={cn(
            "transition-all duration-300 ease-in-out shrink-0 flex flex-col",
            isSummaryOpen
              ? "w-full xl:w-[360px] mt-4 xl:mt-0 xl:ml-5 opacity-100 pointer-events-auto h-auto xl:h-full min-h-0"
              : "w-0 xl:w-0 mt-0 xl:ml-0 opacity-0 max-h-0 pointer-events-none overflow-hidden"
          )}
        >
          <div className="w-full xl:w-[360px] h-full flex flex-col min-h-0">
            <BudgetLineDetailPanel
              budgetLine={selectedLine}
              onClose={() => setIsSummaryOpen(false)}
              onEdit={(line) => handleEditClick(line)}
              onDelete={(line) => handleDeleteClick(line)}
            />
          </div>
        </div>
      </div>

      {/* Edit Budget Line Modal */}
      <BudgetLineEditDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        budgetLine={editingLine}
        onSuccess={(updated) => {
          fetchBudgetLines(true);
          if (selectedLine?.budgetLineId === updated.budgetLineId) {
            setSelectedLine(updated);
          }
        }}
      />

      {/* Delete Budget Line Dialog */}
      <BudgetLineDeleteDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        budgetLine={deletingLine}
        onSuccess={() => {
          if (selectedLine?.budgetLineId === deletingLine?.budgetLineId) {
            setSelectedLine(null);
            setIsSummaryOpen(false);
          }
          fetchBudgetLines(true);
        }}
      />

      {/* Local Upload Budget Dialog fallback */}
      <UploadBudgetDialog
        open={uploadDialogOpen}
        onOpenChange={setUploadDialogOpen}
        onSuccess={() => fetchBudgetLines(true)}
      />
    </div>
  );
}
