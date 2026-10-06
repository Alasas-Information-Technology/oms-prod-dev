"use client";

import * as React from "react";
import { Plus, Search, FileSpreadsheet, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { IBudgetCategoryDto, ICreateBudgetCategoryDto } from "@/lib/types/budget-master.types";
import { AddBudgetCategoryDialog } from "./AddBudgetCategoryDialog";

// Initial seed data with UUIDs matching [masters].[tbl_Budget_Categories]
const INITIAL_BUDGET_CATEGORIES: IBudgetCategoryDto[] = [
  {
    budget_category_id: "6f19e420-1a3b-4c5d-8e7f-9012a3b4c5d1",
    code: "CAPEX-IT",
    name: "IT Infrastructure & Cloud Platforms",
    expense_type: "CAPEX",
    oracle_account_code: "1010-00-5020-0000",
    is_active: true,
    is_delete: false,
    created_date: "2025-11-15T08:30:00Z",
    created_by: "system_admin",
  },
  {
    budget_category_id: "7a20f531-2b4c-5d6e-9f80-0123b4c5d6e2",
    code: "OPEX-SEC",
    name: "Cybersecurity Operations & Threat Defense",
    expense_type: "OPEX",
    oracle_account_code: "2020-01-6010-0000",
    is_active: true,
    is_delete: false,
    created_date: "2025-11-15T08:30:00Z",
    created_by: "system_admin",
  },
  {
    budget_category_id: "8b31a642-3c5d-6e7f-a091-1234c5d6e7f3",
    code: "OPEX-HR",
    name: "Talent Acquisition & Workforce Scaling",
    expense_type: "OPEX",
    oracle_account_code: "3030-00-6020-0000",
    is_active: true,
    is_delete: false,
    created_date: "2025-11-15T08:30:00Z",
    created_by: "system_admin",
  },
  {
    budget_category_id: "9c42b753-4d6e-7f80-b1a2-2345d6e7f8a4",
    code: "CAPEX-FAC",
    name: "Office Automation & Facilities Expansion",
    expense_type: "CAPEX",
    oracle_account_code: "1020-02-5010-0000",
    is_active: false,
    is_delete: false,
    created_date: "2024-11-10T09:00:00Z",
    created_by: "system_admin",
  },
  {
    budget_category_id: "ad53c864-5e7f-8091-c2b3-3456e7f8a9b5",
    code: "DIR-CONS",
    name: "Professional Consultancy & Advisory",
    expense_type: "DIRECT",
    oracle_account_code: "4040-00-6030-0000",
    is_active: true,
    is_delete: false,
    created_date: "2025-11-15T08:30:00Z",
    created_by: "system_admin",
  },
];

function ExpenseTypeBadge({ type }: { type: string }) {
  const normalized = (type || "").toUpperCase();
  if (normalized === "CAPEX") {
    return (
      <Badge tone="accent" className="h-5 font-semibold text-sky-700 dark:text-sky-300 bg-sky-500/10 border-sky-500/20 px-2 text-[11px] leading-none">
        CAPEX
      </Badge>
    );
  }
  if (normalized === "OPEX") {
    return (
      <Badge tone="success" className="h-5 font-semibold px-2 text-[11px] leading-none">
        OPEX
      </Badge>
    );
  }
  if (normalized === "DIRECT") {
    return (
      <Badge tone="warning" className="h-5 font-semibold text-purple-700 dark:text-purple-300 bg-purple-500/10 border-purple-500/20 px-2 text-[11px] leading-none">
        DIRECT
      </Badge>
    );
  }
  return (
    <Badge tone="neutral" className="h-5 font-semibold px-2 text-[11px] leading-none">
      {normalized || "INDIRECT"}
    </Badge>
  );
}

function ActiveStatusBadge({ isActive }: { isActive: boolean }) {
  if (isActive) {
    return (
      <Badge tone="success" className="h-5 gap-1.5 font-semibold px-2 text-[11px] leading-none">
        <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
        Active
      </Badge>
    );
  }
  return (
    <Badge tone="neutral" className="h-5 gap-1.5 font-semibold px-2 text-[11px] leading-none">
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
  const [categories, setCategories] = React.useState<IBudgetCategoryDto[]>(INITIAL_BUDGET_CATEGORIES);
  const [internalSearch, setInternalSearch] = React.useState("");
  const [internalIsAddDialogOpen, setInternalIsAddDialogOpen] = React.useState(false);

  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const search = externalSearch !== undefined ? externalSearch : internalSearch;
  const isAddDialogOpen = externalIsAddOpen !== undefined ? externalIsAddOpen : internalIsAddDialogOpen;
  const setIsAddDialogOpen = externalOnAddOpenChange ?? setInternalIsAddDialogOpen;

  React.useEffect(() => {
    setPage(1);
  }, [search]);

  // Filtered list
  const filteredList = React.useMemo(() => {
    return categories.filter((item) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        String(item.budget_category_id).toLowerCase().includes(q) ||
        (item.expense_type && item.expense_type.toLowerCase().includes(q)) ||
        (item.oracle_account_code && item.oracle_account_code.toLowerCase().includes(q))
      );
    });
  }, [categories, search]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const paginatedList = React.useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, page, pageSize]);

  const handleCreateCategory = (data: ICreateBudgetCategoryDto) => {
    // Generate UUID for budget_category_id
    const newId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0;
          const v = c === "x" ? r : (r & 0x3) | 0x8;
          return v.toString(16);
        });

    const newRecord: IBudgetCategoryDto = {
      budget_category_id: newId,
      code: data.code,
      name: data.name,
      expense_type: data.expense_type,
      oracle_account_code: data.oracle_account_code,
      is_active: data.is_active,
      is_delete: false,
      created_date: new Date().toISOString(),
      created_by: "super_admin",
    };

    setCategories((prev) => [newRecord, ...prev]);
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
      <div className="flex flex-col flex-1 h-full rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs justify-between">
        <div className="flex-1 overflow-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/80 bg-muted/40 hover:bg-muted/40">
                <TableHead className="w-[280px] text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3 pl-6">
                  Budget Category ID (UUID)
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3">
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
                <TableHead className="w-[110px] text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3 pr-6">
                  Status
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedList.length === 0 ? (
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
                    key={String(item.budget_category_id)}
                    className="hover:bg-muted/30 transition-colors border-b border-border/60"
                  >
                    {/* budget_category_id (UUID) */}
                    <TableCell className="pl-6 py-2.5 font-mono text-[11px] text-muted-foreground select-all">
                      <span className="inline-block px-2 py-0.5 rounded bg-muted/50 border border-border/60 tracking-tight">
                        {String(item.budget_category_id)}
                      </span>
                    </TableCell>

                    {/* code */}
                    <TableCell className="py-2.5">
                      <span className="font-semibold text-foreground text-sm tracking-tight">
                        {item.code}
                      </span>
                    </TableCell>

                    {/* name */}
                    <TableCell className="py-2.5 text-xs sm:text-sm text-foreground font-medium">
                      {item.name}
                    </TableCell>

                    {/* expense_type */}
                    <TableCell className="py-2.5">
                      <ExpenseTypeBadge type={item.expense_type} />
                    </TableCell>

                    {/* oracle_account_code */}
                    <TableCell className="py-2.5">
                      {item.oracle_account_code ? (
                        <span className="inline-block font-mono text-[11px] text-foreground bg-muted/50 px-2 py-0.5 rounded border border-border/60">
                          {item.oracle_account_code}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-xs italic">-</span>
                      )}
                    </TableCell>

                    {/* is_active */}
                    <TableCell className="pr-6 py-2.5">
                      <ActiveStatusBadge isActive={item.is_active} />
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
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="h-7 rounded border border-border/60 bg-background/80 px-1.5 text-xs text-foreground font-medium focus:outline-none focus:ring-1 focus:ring-primary"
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
    </div>
  );
}
