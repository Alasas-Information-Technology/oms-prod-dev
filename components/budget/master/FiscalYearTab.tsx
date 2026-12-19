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
  IFiscalYear,
  ICreateFiscalYearDto,
  IUpdateFiscalYearDto,
  fiscalYearsApi,
} from "@/lib/api/fiscal-years";
import { AddFiscalYearDialog } from "./AddFiscalYearDialog";
import { EditFiscalYearDialog } from "./EditFiscalYearDialog";

// Fallback seed data if backend is temporarily unreachable
const FALLBACK_FISCAL_YEARS: IFiscalYear[] = [
  {
    fiscalYearId: "C58E6FC4-3DC2-443C-9C81-7C0B1E3F86AC",
    code: "FY2026",
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    status: "OPEN",
    oracleBudgetName: "FY2026_ORACLE_BUDGET",
    isDelete: false,
    createdDate: "2026-10-03",
    createdBy: "f9032aa8-f970-4e5e-87d1-08cae7529172",
  },
  {
    fiscalYearId: "B4F2C910-1E84-4C53-8B71-0194EAB20B02",
    code: "FY2025",
    startDate: "2025-01-01",
    endDate: "2025-12-31",
    status: "CLOSED",
    oracleBudgetName: "FY2025_ORACLE_BUDGET",
    isDelete: false,
    createdDate: "2025-10-03",
    createdBy: "f9032aa8-f970-4e5e-87d1-08cae7529172",
  },
  {
    fiscalYearId: "A3D1B800-0D73-4B42-7A60-9083D9A10C03",
    code: "FY2024",
    startDate: "2024-01-01",
    endDate: "2024-12-31",
    status: "CLOSED",
    oracleBudgetName: "FY2024_ORACLE_BUDGET",
    isDelete: false,
    createdDate: "2024-10-03",
    createdBy: "f9032aa8-f970-4e5e-87d1-08cae7529172",
  },
  {
    fiscalYearId: "E5A3D030-2F96-4E65-AB93-2316ACD42D04",
    code: "FY2027",
    startDate: "2027-01-01",
    endDate: "2027-12-31",
    status: "DRAFT",
    oracleBudgetName: "FY2027_ORACLE_BUDGET",
    isDelete: false,
    createdDate: "2026-10-03",
    createdBy: "f9032aa8-f970-4e5e-87d1-08cae7529172",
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
        className="h-5 gap-1.5 font-normal px-2 text-xs leading-none text-sky-800 dark:text-sky-300 bg-sky-500/10 border-sky-500/20"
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

export interface FiscalYearTabProps {
  search?: string;
  isAddOpen?: boolean;
  onAddOpenChange?: (open: boolean) => void;
}

export function FiscalYearTab({
  search: externalSearch,
  isAddOpen: externalIsAddOpen,
  onAddOpenChange: externalOnAddOpenChange,
}: FiscalYearTabProps = {}) {
  const { user } = useAuth();

  const [fiscalYears, setFiscalYears] = React.useState<IFiscalYear[]>([]);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = React.useState<boolean>(false);
  const [internalSearch, setInternalSearch] = React.useState("");
  const [internalIsAddDialogOpen, setInternalIsAddDialogOpen] = React.useState(false);

  // Edit State
  const [editingFiscalYear, setEditingFiscalYear] = React.useState<IFiscalYear | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);

  // Delete State
  const [deletingFiscalYear, setDeletingFiscalYear] = React.useState<IFiscalYear | null>(null);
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

  // Load all fiscal years from API
  const loadFiscalYears = React.useCallback(async (showRefreshing = false) => {
    try {
      if (showRefreshing) setIsRefreshing(true);
      else setIsLoading(true);

      const data = await fiscalYearsApi.getAll();
      if (Array.isArray(data)) {
        setFiscalYears(data);
      } else {
        setFiscalYears(FALLBACK_FISCAL_YEARS);
      }
    } catch (err) {
      console.error("Failed to load fiscal years from API:", err);
      toast.error((err instanceof Error && err.message) || "Failed to load fiscal years from API. Using local cache.");
      setFiscalYears((prev) => (prev.length > 0 ? prev : FALLBACK_FISCAL_YEARS));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      void loadFiscalYears();
    });
    return () => { cancelled = true; };
  }, [loadFiscalYears]);

  const [previousSearch, setPreviousSearch] = React.useState(search);
  if (previousSearch !== search) {
    setPreviousSearch(search);
    setPage(1);
  }

  // Filtered list
  const filteredList = React.useMemo(() => {
    return fiscalYears.filter((item) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        item.code?.toLowerCase().includes(q) ||
        (item.oracleBudgetName && item.oracleBudgetName.toLowerCase().includes(q)) ||
        (item.status && item.status.toLowerCase().includes(q))
      );
    });
  }, [fiscalYears, search]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const paginatedList = React.useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, page, pageSize]);

  // CREATE API handler
  const handleCreateFiscalYear = async (data: ICreateFiscalYearDto) => {
    const createdBy = user?.userId || "f9032aa8-f970-4e5e-87d1-08cae7529172";
    await fiscalYearsApi.create({
      ...data,
      createdBy,
    });
    await loadFiscalYears(true);
  };

  // UPDATE API handler
  const handleUpdateFiscalYear = async (data: IUpdateFiscalYearDto) => {
    const modifiedBy = user?.userId || "f9032aa8-f970-4e5e-87d1-08cae7529172";
    await fiscalYearsApi.update({
      ...data,
      modifiedBy,
    });
    await loadFiscalYears(true);
  };

  // DELETE API handler
  const handleDeleteFiscalYear = async () => {
    if (!deletingFiscalYear) return;
    try {
      setIsDeleting(true);
      await fiscalYearsApi.delete(deletingFiscalYear.fiscalYearId);
      toast.success(`Fiscal year ${deletingFiscalYear.code} deleted successfully.`);
      setIsDeleteDialogOpen(false);
      setDeletingFiscalYear(null);
      await loadFiscalYears(true);
    } catch (err) {
      console.error("Delete failed:", err);
      toast.error((err instanceof Error && err.message) || "Failed to delete fiscal year.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 space-y-3.5 animate-in fade-in-50 duration-200">
      {/* Action Toolbar (rendered only if not controlled externally via header) */}
      {externalSearch === undefined && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-3 rounded-lg border border-border/80 shadow-2xs shrink-0">
          <div className="relative w-full sm:max-w-md">
            <Input
              placeholder="Search fiscal years, code, Oracle name..."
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
              onClick={() => loadFiscalYears(true)}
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
              Add Fiscal Year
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
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3 pl-6">
                  Code
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3">
                  Start Date
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3">
                  End Date
                </TableHead>
                <TableHead className="w-[120px] text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3">
                  Status
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3">
                  Oracle Budget Name
                </TableHead>
                <TableHead className="w-[100px] text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3 pr-6">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <TableRow
                    key={`fy-skeleton-${idx}`}
                    className="border-b border-border/60"
                  >
                    {/* code */}
                    <TableCell className="py-3 pl-6">
                      <Skeleton className="h-4 w-20" />
                    </TableCell>

                    {/* start_date */}
                    <TableCell className="py-3">
                      <Skeleton className="h-4 w-24" />
                    </TableCell>

                    {/* end_date */}
                    <TableCell className="py-3">
                      <Skeleton className="h-4 w-24" />
                    </TableCell>

                    {/* status */}
                    <TableCell className="py-3">
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </TableCell>

                    {/* oracle_budget_name */}
                    <TableCell className="py-3">
                      <Skeleton className="h-4 w-36" />
                    </TableCell>

                    {/* actions */}
                    <TableCell className="pr-6 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Skeleton className="h-7 w-7 rounded-md" />
                        <Skeleton className="h-7 w-7 rounded-md" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : paginatedList.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted/60 text-muted-foreground">
                        <FileSpreadsheet className="h-5 w-5" />
                      </div>
                      <p className="text-sm font-semibold text-foreground">No fiscal years found</p>
                      <p className="text-xs text-muted-foreground max-w-sm">
                        {search
                          ? `No records matching "${search}". Try clearing your search query.`
                          : "No fiscal years have been configured yet. Click 'Add Fiscal Year' above to create one."}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedList.map((item) => (
                  <TableRow
                    key={item.fiscalYearId}
                    className="hover:bg-muted/30 transition-colors border-b border-border/60"
                  >
                    {/* code */}
                    <TableCell className="py-2.5 pl-6 text-xs text-foreground font-normal">
                      {item.code}
                    </TableCell>

                    {/* start_date */}
                    <TableCell className="py-2.5 text-xs text-foreground font-normal">
                      {formatDate(item.startDate)}
                    </TableCell>

                    {/* end_date */}
                    <TableCell className="py-2.5 text-xs text-foreground font-normal">
                      {formatDate(item.endDate)}
                    </TableCell>

                    {/* status */}
                    <TableCell className="py-2.5 text-xs font-normal">
                      <StatusBadge status={item.status} />
                    </TableCell>

                    {/* oracle_budget_name */}
                    <TableCell className="py-2.5 text-xs text-foreground font-normal">
                      {item.oracleBudgetName || (
                        <span className="text-muted-foreground text-xs italic">-</span>
                      )}
                    </TableCell>

                    {/* actions (Edit & Delete) */}
                    <TableCell className="pr-6 py-2.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingFiscalYear(item);
                            setIsEditDialogOpen(true);
                          }}
                          className="h-7 w-7 p-0 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/70 cursor-pointer"
                          title="Edit Fiscal Year"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span className="sr-only">Edit</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(event) => {
                            setDeletingFiscalYear(item);
                            setDeleteAnchor(event.currentTarget);
                            setIsDeleteDialogOpen(true);
                          }}
                          className="h-7 w-7 p-0 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                          title="Delete Fiscal Year"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span className="sr-only">Delete</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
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

      {/* Add Fiscal Year Modal Dialog */}
      <AddFiscalYearDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSubmit={handleCreateFiscalYear}
      />

      {/* Edit Fiscal Year Modal Dialog */}
      <EditFiscalYearDialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) setEditingFiscalYear(null);
        }}
        fiscalYear={editingFiscalYear}
        onSubmit={handleUpdateFiscalYear}
      />

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog
        anchor={deleteAnchor}
        open={isDeleteDialogOpen}
        onOpenChange={(open) => {
          setIsDeleteDialogOpen(open);
          if (!open) setDeletingFiscalYear(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Fiscal Year</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete fiscal year{" "}
              <strong className="text-foreground">{deletingFiscalYear?.code}</strong>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting} className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDeleteFiscalYear();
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
                "Delete Fiscal Year"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
