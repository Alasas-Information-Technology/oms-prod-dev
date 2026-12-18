"use client";

import * as React from "react";
import {
  Plus,
  Search,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import {
  IBudgetPeriod,
  ICreateBudgetPeriodDto,
  IUpdateBudgetPeriodDto,
  budgetPeriodsApi,
} from "@/lib/api/budget-periods";
import { IFiscalYear, fiscalYearsApi } from "@/lib/api/fiscal-years";
import { AddBudgetPeriodDialog } from "./AddBudgetPeriodDialog";
import { EditBudgetPeriodDialog } from "./EditBudgetPeriodDialog";

// Fallback seed data if backend is temporarily unreachable
const FALLBACK_BUDGET_PERIODS: IBudgetPeriod[] = [
  {
    periodId: "00743DA8-2D2C-475F-9544-30F5A5FB91DF",
    periodCode: 101,
    fiscalYearId: "C58E6FC4-3DC2-443C-9C81-7C0B1E3F86AC",
    fiscalYearCode: "FY2026",
    periodName: "Jan-2026",
    periodNum: 1,
    startDate: "2026-01-01",
    endDate: "2026-01-31",
    status: "OPEN",
    oraclePeriodName: "JAN-26",
    isDelete: false,
    createdDate: "2026-10-13",
    createdBy: "usr-admin",
  },
];

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "-";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

function StatusBadge({ status }: { status?: string | null }) {
  const normalized = (status || "").toUpperCase();
  if (normalized === "OPEN" || normalized === "ACTIVE") {
    return (
      <Badge tone="success" className="h-5 gap-1.5 font-normal px-2 text-xs leading-none">
        <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
        OPEN
      </Badge>
    );
  }
  if (normalized === "DRAFT" || normalized === "PLANNING") {
    return (
      <Badge tone="warning" className="h-5 gap-1.5 font-normal px-2 text-xs leading-none">
        <span className="size-1.5 rounded-full bg-amber-500" />
        DRAFT
      </Badge>
    );
  }
  if (normalized === "FROZEN") {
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
      {normalized || "CLOSED"}
    </Badge>
  );
}

export interface BudgetPeriodTabProps {
  search?: string;
  isAddOpen?: boolean;
  onAddOpenChange?: (open: boolean) => void;
}

export function BudgetPeriodTab({
  search: externalSearch,
  isAddOpen: externalIsAddOpen,
  onAddOpenChange: externalOnAddOpenChange,
}: BudgetPeriodTabProps = {}) {
  const { user } = useAuth();

  const [budgetPeriods, setBudgetPeriods] = React.useState<IBudgetPeriod[]>([]);
  const [fiscalYears, setFiscalYears] = React.useState<IFiscalYear[]>([]);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = React.useState<boolean>(false);
  const [internalSearch, setInternalSearch] = React.useState("");
  const [internalIsAddDialogOpen, setInternalIsAddDialogOpen] = React.useState(false);

  // Edit State
  const [editingPeriod, setEditingPeriod] = React.useState<IBudgetPeriod | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);

  // Delete State
  const [deletingPeriod, setDeletingPeriod] = React.useState<IBudgetPeriod | null>(null);
  const [deleteAnchor, setDeleteAnchor] = React.useState<HTMLElement>();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);

  // Pagination State
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const search = externalSearch !== undefined ? externalSearch : internalSearch;
  const isAddDialogOpen =
    externalIsAddOpen !== undefined ? externalIsAddOpen : internalIsAddDialogOpen;
  const setIsAddDialogOpen = externalOnAddOpenChange ?? setInternalIsAddDialogOpen;

  // Build fiscal year map by id
  const fiscalYearMap = React.useMemo(() => {
    const map: Record<string, string> = {};
    fiscalYears.forEach((fy) => {
      if (fy.fiscalYearId) {
        map[fy.fiscalYearId] = fy.code;
        map[fy.fiscalYearId.toLowerCase()] = fy.code;
      }
    });
    return map;
  }, [fiscalYears]);

  // Load all budget periods from API
  const loadBudgetPeriods = React.useCallback(async (showRefreshing = false) => {
    try {
      if (showRefreshing) setIsRefreshing(true);
      else setIsLoading(true);

      const data = await budgetPeriodsApi.getAll();
      if (Array.isArray(data)) {
        setBudgetPeriods(data);
      } else {
        setBudgetPeriods(FALLBACK_BUDGET_PERIODS);
      }
    } catch (err) {
      console.error("Failed to load budget periods from API:", err);
      toast.error((err instanceof Error && err.message) || "Failed to load budget periods from API. Using local cache.");
      setBudgetPeriods((prev) => (prev.length > 0 ? prev : FALLBACK_BUDGET_PERIODS));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Load fiscal years from API for reference and dropdowns
  const loadFiscalYears = React.useCallback(async () => {
    try {
      const data = await fiscalYearsApi.getAll();
      if (Array.isArray(data)) {
        setFiscalYears(data);
      }
    } catch (err) {
      console.error("Failed to load fiscal years for budget periods:", err);
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      void loadBudgetPeriods();
      void loadFiscalYears();
    });
    return () => { cancelled = true; };
  }, [loadBudgetPeriods, loadFiscalYears]);

  const [previousSearch, setPreviousSearch] = React.useState(search);
  if (previousSearch !== search) {
    setPreviousSearch(search);
    setPage(1);
  }

  // Filtered list
  const filteredList = React.useMemo(() => {
    return budgetPeriods.filter((item) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      const fyCode = item.fiscalYearCode || (item.fiscalYearId ? fiscalYearMap[item.fiscalYearId] || fiscalYearMap[item.fiscalYearId.toLowerCase()] : "");
      return (
        String(item.periodCode ?? "").toLowerCase().includes(q) ||
        (item.periodName && item.periodName.toLowerCase().includes(q)) ||
        (fyCode && fyCode.toLowerCase().includes(q)) ||
        (item.status && item.status.toLowerCase().includes(q)) ||
        (item.oraclePeriodName && item.oraclePeriodName.toLowerCase().includes(q))
      );
    });
  }, [budgetPeriods, search, fiscalYearMap]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const paginatedList = React.useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, page, pageSize]);

  // CREATE API handler
  const handleCreateBudgetPeriod = async (data: ICreateBudgetPeriodDto) => {
    const createdBy = user?.userId || "usr-admin";
    await budgetPeriodsApi.create({
      ...data,
      createdBy,
    });
    await loadBudgetPeriods(true);
  };

  // UPDATE API handler
  const handleUpdateBudgetPeriod = async (data: IUpdateBudgetPeriodDto) => {
    const modifiedBy = user?.userId || "usr-admin";
    await budgetPeriodsApi.update({
      ...data,
      modifiedBy,
    });
    await loadBudgetPeriods(true);
  };

  // DELETE API handler
  const handleDeleteBudgetPeriod = async () => {
    if (!deletingPeriod) return;
    try {
      setIsDeleting(true);
      await budgetPeriodsApi.delete(deletingPeriod.periodId);
      toast.success(`Budget period "${deletingPeriod.periodName || deletingPeriod.periodCode}" deleted successfully.`);
      setIsDeleteDialogOpen(false);
      setDeletingPeriod(null);
      await loadBudgetPeriods(true);
    } catch (err) {
      console.error("Delete failed:", err);
      toast.error((err instanceof Error && err.message) || "Failed to delete budget period.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 space-y-3.5 animate-in fade-in-50 duration-200">
      {/* Action Toolbar (rendered only if not controlled externally via header) */}
      {externalSearch === undefined && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-3.5 rounded-lg border border-border/80 shadow-2xs shrink-0">
          <div className="relative w-full sm:max-w-md">
            <Input
              placeholder="Search periods, code, fiscal year, Oracle name..."
              value={search}
              onChange={(e) => setInternalSearch(e.target.value)}
              startIcon={<Search className="h-4 w-4 text-muted-foreground" />}
              className="h-10 min-h-[40px] text-sm bg-surface-2/60 border-border/80"
            />
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                loadBudgetPeriods(true);
                loadFiscalYears();
              }}
              disabled={isLoading || isRefreshing}
              className="h-10 px-3 gap-1.5 cursor-pointer text-xs rounded-md shadow-2xs"
              title="Refresh from server"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button
              onClick={() => setIsAddDialogOpen(true)}
              variant="primary"
              className="h-10 min-h-[40px] px-4 gap-2 cursor-pointer rounded-md font-medium text-sm shadow-2xs"
            >
              <Plus className="h-4 w-4" />
              Add Budget Period
            </Button>
          </div>
        </div>
      )}

      {/* Main Table Container */}
      <div
        className="flex flex-col flex-1 h-full rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs justify-between"
        style={{ fontFamily: "var(--font-ui), 'Google Sans Flex', system-ui, sans-serif" }}
      >
        <div className="flex-1 overflow-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/80 bg-muted/40 hover:bg-muted/40">
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 pl-6">
                  Period Code
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Fiscal Year
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Period Name
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Period #
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Start Date
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  End Date
                </TableHead>
                <TableHead className="w-[110px] text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Status
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Oracle Period Name
                </TableHead>
                <TableHead className="w-[90px] text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 pr-6">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <TableRow
                    key={`bp-skeleton-${idx}`}
                    className="border-b border-border/60"
                  >
                    {/* periodCode */}
                    <TableCell className="py-3.5 pl-6">
                      <Skeleton className="h-4 w-16" />
                    </TableCell>

                    {/* fiscalYear */}
                    <TableCell className="py-3.5">
                      <Skeleton className="h-4 w-16" />
                    </TableCell>

                    {/* periodName */}
                    <TableCell className="py-3.5">
                      <Skeleton className="h-4 w-24" />
                    </TableCell>

                    {/* periodNum */}
                    <TableCell className="py-3.5">
                      <Skeleton className="h-4 w-8" />
                    </TableCell>

                    {/* startDate */}
                    <TableCell className="py-3.5">
                      <Skeleton className="h-4 w-24" />
                    </TableCell>

                    {/* endDate */}
                    <TableCell className="py-3.5">
                      <Skeleton className="h-4 w-24" />
                    </TableCell>

                    {/* status */}
                    <TableCell className="py-3.5">
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </TableCell>

                    {/* oraclePeriodName */}
                    <TableCell className="py-3.5">
                      <Skeleton className="h-4 w-20" />
                    </TableCell>

                    {/* actions */}
                    <TableCell className="pr-6 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Skeleton className="h-7 w-7 rounded-md" />
                        <Skeleton className="h-7 w-7 rounded-md" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : paginatedList.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-14 text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2.5">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted/60 text-muted-foreground">
                        <FileSpreadsheet className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-semibold text-foreground">No budget periods found</p>
                      <p className="text-xs text-muted-foreground max-w-sm">
                        {search
                          ? `No records matching "${search}". Try clearing your search query.`
                          : "No budget periods have been configured yet. Click 'Add Budget Period' above to create one."}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedList.map((item) => {
                  const fyCode =
                    item.fiscalYearCode ||
                    (item.fiscalYearId ? fiscalYearMap[item.fiscalYearId] || fiscalYearMap[item.fiscalYearId.toLowerCase()] : "") ||
                    "FY";
                  return (
                    <TableRow
                      key={String(item.periodId)}
                      className="hover:bg-muted/30 transition-colors border-b border-border/60"
                    >
                      {/* periodCode */}
                      <TableCell className="py-3.5 pl-6 text-xs text-foreground font-normal">
                        {item.periodCode}
                      </TableCell>

                      {/* Fiscal Year */}
                      <TableCell className="py-3.5 text-xs text-foreground font-normal">
                        {fyCode}
                      </TableCell>

                      {/* periodName */}
                      <TableCell className="py-3.5 text-xs text-foreground font-normal">
                        {item.periodName}
                      </TableCell>

                      {/* periodNum */}
                      <TableCell className="py-3.5 text-xs text-foreground font-normal">
                        {item.periodNum !== undefined && item.periodNum !== null ? item.periodNum : "-"}
                      </TableCell>

                      {/* startDate */}
                      <TableCell className="py-3.5 text-xs text-foreground font-normal">
                        {formatDate(item.startDate)}
                      </TableCell>

                      {/* endDate */}
                      <TableCell className="py-3.5 text-xs text-foreground font-normal">
                        {formatDate(item.endDate)}
                      </TableCell>

                      {/* status */}
                      <TableCell className="py-3.5 text-xs font-normal">
                        <StatusBadge status={item.status} />
                      </TableCell>

                      {/* oraclePeriodName */}
                      <TableCell className="py-3.5 text-xs text-foreground font-normal">
                        {item.oraclePeriodName || (
                          <span className="text-muted-foreground text-xs italic">-</span>
                        )}
                      </TableCell>

                      {/* actions */}
                      <TableCell className="pr-6 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditingPeriod(item);
                              setIsEditDialogOpen(true);
                            }}
                            className="h-7 w-7 p-0 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/70 cursor-pointer"
                            title="Edit Budget Period"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span className="sr-only">Edit</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(event) => {
                              setDeletingPeriod(item);
                              setDeleteAnchor(event.currentTarget);
                              setIsDeleteDialogOpen(true);
                            }}
                            className="h-7 w-7 p-0 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                            title="Delete Budget Period"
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
        <div className="px-6 py-3 border-t border-border/60 bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground shrink-0 mt-auto">
          <div className="flex items-center gap-4">
            <span>
              <strong className="text-foreground">
                {filteredList.length === 0 ? 0 : (page - 1) * pageSize + 1}
              </strong>
              –
              <strong className="text-foreground">
                {Math.min(page * pageSize, filteredList.length)}
              </strong>{" "}
              of <strong className="text-foreground">{filteredList.length}</strong>
            </span>

            <div className="flex items-center gap-1.5">
              <span>Rows:</span>
              <select
                aria-label="Rows per page"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="h-7 rounded border border-border/60 bg-background/80 px-1.5 text-xs text-foreground font-medium focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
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
              className="h-7 px-2 text-xs font-medium cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5 mr-1" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="h-7 px-2 text-xs font-medium cursor-pointer"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>
        </div>
      </div>

      {/* Add Budget Period Modal Dialog */}
      <AddBudgetPeriodDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        fiscalYears={fiscalYears}
        onSubmit={handleCreateBudgetPeriod}
      />

      {/* Edit Budget Period Modal Dialog */}
      <EditBudgetPeriodDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        period={editingPeriod}
        fiscalYears={fiscalYears}
        onSubmit={handleUpdateBudgetPeriod}
      />

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog anchor={deleteAnchor} open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Budget Period</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete budget period{" "}
              <strong className="text-foreground">
                {deletingPeriod?.periodName || deletingPeriod?.periodCode}
              </strong>
              ? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel disabled={isDeleting} className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDeleteBudgetPeriod();
              }}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 cursor-pointer"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
