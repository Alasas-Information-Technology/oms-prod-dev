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
import {
  IBudgetCategory,
  ICreateBudgetCategoryDto,
  IUpdateBudgetCategoryDto,
  budgetCategoriesApi,
} from "@/lib/api/budget-categories";
import { AddBudgetCategoryDialog } from "./AddBudgetCategoryDialog";
import { EditBudgetCategoryDialog } from "./EditBudgetCategoryDialog";

// Fallback seed data in case backend is temporarily unreachable
const FALLBACK_CATEGORIES: IBudgetCategory[] = [
  {
    budgetCategoryId: "6f19e420-1a3b-4c5d-8e7f-9012a3b4c5d1",
    code: "CAPEX-IT",
    name: "IT Infrastructure & Cloud Platforms",
    expenseType: "CAPEX",
    oracleAccountCode: "1010-00-5020-0000",
    isActive: true,
  },
  {
    budgetCategoryId: "7a20f531-2b4c-5d6e-9f80-0123b4c5d6e2",
    code: "OPEX-SEC",
    name: "Cybersecurity Operations & Threat Defense",
    expenseType: "OPEX",
    oracleAccountCode: "2020-01-6010-0000",
    isActive: true,
  },
  {
    budgetCategoryId: "8b31a642-3c5d-6e7f-a091-1234c5d6e7f3",
    code: "OPEX-HR",
    name: "Talent Acquisition & Workforce Scaling",
    expenseType: "OPEX",
    oracleAccountCode: "3030-00-6020-0000",
    isActive: true,
  },
  {
    budgetCategoryId: "9c42b753-4d6e-7f80-b1a2-2345d6e7f8a4",
    code: "CAPEX-FAC",
    name: "Office Automation & Facilities Expansion",
    expenseType: "CAPEX",
    oracleAccountCode: "1020-02-5010-0000",
    isActive: false,
  },
  {
    budgetCategoryId: "ad53c864-5e7f-8091-c2b3-3456e7f8a9b5",
    code: "DIR-CONS",
    name: "Professional Consultancy & Advisory",
    expenseType: "DIRECT",
    oracleAccountCode: "4040-00-6030-0000",
    isActive: true,
  },
];



function ActiveStatusBadge({ isActive }: { isActive: boolean }) {
  if (isActive) {
    return (
      <Badge tone="success" className="h-5 gap-1.5 font-normal px-2 text-xs leading-none">
        <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
        Active
      </Badge>
    );
  }
  return (
    <Badge tone="neutral" className="h-5 gap-1.5 font-normal px-2 text-xs leading-none">
      <span className="size-1.5 rounded-full bg-muted-foreground/60" />
      Inactive
    </Badge>
  );
}

export interface BudgetCategoriesTabProps {
  search?: string;
  isAddOpen?: boolean;
  onAddOpenChange?: (open: boolean) => void;
}

export function BudgetCategoriesTab({
  search: externalSearch,
  isAddOpen: externalIsAddOpen,
  onAddOpenChange: externalOnAddOpenChange,
}: BudgetCategoriesTabProps = {}) {
  const [categories, setCategories] = React.useState<IBudgetCategory[]>([]);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = React.useState<boolean>(false);
  const [internalSearch, setInternalSearch] = React.useState("");
  const [internalIsAddDialogOpen, setInternalIsAddDialogOpen] = React.useState(false);

  // Edit State
  const [editingCategory, setEditingCategory] = React.useState<IBudgetCategory | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);

  // Delete State
  const [deletingCategory, setDeletingCategory] = React.useState<IBudgetCategory | null>(null);
  const [deleteAnchor, setDeleteAnchor] = React.useState<HTMLElement>();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);

  // Pagination State
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const search = externalSearch !== undefined ? externalSearch : internalSearch;
  const isAddDialogOpen = externalIsAddOpen !== undefined ? externalIsAddOpen : internalIsAddDialogOpen;
  const setIsAddDialogOpen = externalOnAddOpenChange ?? setInternalIsAddDialogOpen;

  // Load all categories from API
  const loadCategories = React.useCallback(async (showRefreshing = false) => {
    try {
      if (showRefreshing) setIsRefreshing(true);
      else setIsLoading(true);

      const data = await budgetCategoriesApi.getAll();
      if (Array.isArray(data) && data.length > 0) {
        setCategories(data);
      } else if (Array.isArray(data)) {
        setCategories(data);
      } else {
        setCategories(FALLBACK_CATEGORIES);
      }
    } catch (err) {
      console.error("Failed to load budget categories from API:", err);
      toast.error((err instanceof Error && err.message) || "Failed to load categories from API. Using local cache.");
      setCategories((prev) => (prev.length > 0 ? prev : FALLBACK_CATEGORIES));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      void loadCategories();
    });
    return () => { cancelled = true; };
  }, [loadCategories]);

  const [previousSearch, setPreviousSearch] = React.useState(search);
  if (previousSearch !== search) {
    setPreviousSearch(search);
    setPage(1);
  }

  // Filtered list
  const filteredList = React.useMemo(() => {
    return categories.filter((item) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        item.code?.toLowerCase().includes(q) ||
        item.name?.toLowerCase().includes(q) ||
        item.budgetCategoryId?.toLowerCase().includes(q) ||
        (item.expenseType && item.expenseType.toLowerCase().includes(q)) ||
        (item.oracleAccountCode && item.oracleAccountCode.toLowerCase().includes(q))
      );
    });
  }, [categories, search]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const paginatedList = React.useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, page, pageSize]);

  // CREATE API handler
  const handleCreateCategory = async (data: ICreateBudgetCategoryDto) => {
    await budgetCategoriesApi.create(data);
    await loadCategories(true);
  };

  // UPDATE API handler
  const handleUpdateCategory = async (data: IUpdateBudgetCategoryDto) => {
    await budgetCategoriesApi.update(data);
    await loadCategories(true);
  };

  // DELETE API handler
  const handleDeleteCategory = async () => {
    if (!deletingCategory) return;
    try {
      setIsDeleting(true);
      await budgetCategoriesApi.delete(deletingCategory.budgetCategoryId);
      toast.success(`Category ${deletingCategory.code} deleted successfully.`);
      setIsDeleteDialogOpen(false);
      setDeletingCategory(null);
      await loadCategories(true);
    } catch (err) {
      console.error("Delete failed:", err);
      toast.error((err instanceof Error && err.message) || "Failed to delete category.");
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
              placeholder="Search categories, code, name, Oracle account..."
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
              onClick={() => loadCategories(true)}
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
              Add Budget Category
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
                  Name
                </TableHead>
                <TableHead className="w-[120px] text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3">
                  Expense Type
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3">
                  Oracle Account Code
                </TableHead>
                <TableHead className="w-[110px] text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3">
                  Status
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
                    key={`bc-skeleton-${idx}`}
                    className="border-b border-border/60"
                  >
                    {/* code */}
                    <TableCell className="py-3 pl-6">
                      <Skeleton className="h-4 w-24" />
                    </TableCell>

                    {/* name */}
                    <TableCell className="py-3">
                      <Skeleton className="h-4 w-44" />
                    </TableCell>

                    {/* expenseType */}
                    <TableCell className="py-3">
                      <Skeleton className="h-4 w-16" />
                    </TableCell>

                    {/* oracleAccountCode */}
                    <TableCell className="py-3">
                      <Skeleton className="h-4 w-32" />
                    </TableCell>

                    {/* status */}
                    <TableCell className="py-3">
                      <Skeleton className="h-5 w-16 rounded-full" />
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
                      <p className="text-sm font-semibold text-foreground">No budget categories found</p>
                      <p className="text-xs text-muted-foreground max-w-sm">
                        {search
                          ? `No records matching "${search}". Try clearing your search query.`
                          : "No budget categories have been configured yet. Click 'Add Budget Category' above to create one."}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedList.map((item) => (
                  <TableRow
                    key={item.budgetCategoryId}
                    className="hover:bg-muted/30 transition-colors border-b border-border/60"
                  >
                    {/* code */}
                    <TableCell className="py-2.5 pl-6 text-xs text-foreground font-normal">
                      {item.code}
                    </TableCell>

                    {/* name */}
                    <TableCell className="py-2.5 text-xs text-foreground font-normal">
                      {item.name}
                    </TableCell>

                    {/* expense_type */}
                    <TableCell className="py-2.5 text-xs text-foreground font-normal">
                      {item.expenseType || "-"}
                    </TableCell>

                    {/* oracle_account_code */}
                    <TableCell className="py-2.5 text-xs text-foreground font-normal">
                      {item.oracleAccountCode || (
                        <span className="text-muted-foreground text-xs italic">-</span>
                      )}
                    </TableCell>

                    {/* is_active */}
                    <TableCell className="py-2.5 text-xs font-normal">
                      <ActiveStatusBadge isActive={item.isActive} />
                    </TableCell>

                    {/* actions (Edit & Delete) */}
                    <TableCell className="pr-6 py-2.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingCategory(item);
                            setIsEditDialogOpen(true);
                          }}
                          className="h-7 w-7 p-0 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/70 cursor-pointer"
                          title="Edit Category"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span className="sr-only">Edit</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(event) => {
                            setDeletingCategory(item);
                            setDeleteAnchor(event.currentTarget);
                            setIsDeleteDialogOpen(true);
                          }}
                          className="h-7 w-7 p-0 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                          title="Delete Category"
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

      {/* Add Budget Category Modal Dialog */}
      <AddBudgetCategoryDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSubmit={handleCreateCategory}
      />

      {/* Edit Budget Category Modal Dialog */}
      <EditBudgetCategoryDialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) setEditingCategory(null);
        }}
        category={editingCategory}
        onSubmit={handleUpdateCategory}
      />

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog
        anchor={deleteAnchor}
        open={isDeleteDialogOpen}
        onOpenChange={(open) => {
          setIsDeleteDialogOpen(open);
          if (!open) setDeletingCategory(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Budget Category</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete category{" "}
              <strong className="text-foreground">{deletingCategory?.code}</strong> (
              {deletingCategory?.name})?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting} className="cursor-pointer">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDeleteCategory();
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
                "Delete Category"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
