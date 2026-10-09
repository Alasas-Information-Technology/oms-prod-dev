"use client";

import * as React from "react";
import { Plus, Search, Calendar, FileSpreadsheet, ChevronLeft, ChevronRight } from "lucide-react";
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
import { IBudgetPeriodDto, ICreateBudgetPeriodDto } from "@/lib/types/budget-master.types";
import { AddBudgetPeriodDialog } from "./AddBudgetPeriodDialog";

// Initial seed data with UUIDs matching [masters].[tbl_Budget_Period]
const INITIAL_BUDGET_PERIODS: IBudgetPeriodDto[] = [
  {
    period_id: "7d10e53a-4a21-4f81-8b92-628d01f92e01",
    period_code: "P01-2026",
    fiscal_year_id: "c8e1a720-3b95-4d64-9a82-1205fbc31a01",
    fiscal_year_code: "FY 2026",
    period_name: "January 2026",
    period_num: 1,
    start_date: "2026-01-01",
    end_date: "2026-01-31",
    status: "OPEN",
    oracle_period_name: "JAN-26",
    is_delete: false,
    created_date: "2025-11-20T10:00:00Z",
    created_by: "system_admin",
  },
  {
    period_id: "8e21f64b-5b32-4e92-9ca3-739e12fa3f02",
    period_code: "P02-2026",
    fiscal_year_id: "c8e1a720-3b95-4d64-9a82-1205fbc31a01",
    fiscal_year_code: "FY 2026",
    period_name: "February 2026",
    period_num: 2,
    start_date: "2026-02-01",
    end_date: "2026-02-28",
    status: "OPEN",
    oracle_period_name: "FEB-26",
    is_delete: false,
    created_date: "2025-11-20T10:00:00Z",
    created_by: "system_admin",
  },
  {
    period_id: "9f32a75c-6c43-4fa3-adb4-84af23fb4a03",
    period_code: "P03-2026",
    fiscal_year_id: "c8e1a720-3b95-4d64-9a82-1205fbc31a01",
    fiscal_year_code: "FY 2026",
    period_name: "March 2026",
    period_num: 3,
    start_date: "2026-03-01",
    end_date: "2026-03-31",
    status: "DRAFT",
    oracle_period_name: "MAR-26",
    is_delete: false,
    created_date: "2025-11-20T10:00:00Z",
    created_by: "system_admin",
  },
  {
    period_id: "a043b86d-7d54-4ab4-bec5-95ba34fc5b04",
    period_code: "P12-2025",
    fiscal_year_id: "b4f2c910-1e84-4c53-8b71-0194eab20b02",
    fiscal_year_code: "FY 2025",
    period_name: "December 2025",
    period_num: 12,
    start_date: "2025-12-01",
    end_date: "2025-12-31",
    status: "CLOSED",
    oracle_period_name: "DEC-25",
    is_delete: false,
    created_date: "2024-11-20T10:00:00Z",
    created_by: "system_admin",
  },
  {
    period_id: "b154c97e-8e65-4bc5-cfd6-06cb45fd6c05",
    period_code: "P11-2025",
    fiscal_year_id: "b4f2c910-1e84-4c53-8b71-0194eab20b02",
    fiscal_year_code: "FY 2025",
    period_name: "November 2025",
    period_num: 11,
    start_date: "2025-11-01",
    end_date: "2025-11-30",
    status: "FROZEN",
    oracle_period_name: "NOV-25",
    is_delete: false,
    created_date: "2024-11-20T10:00:00Z",
    created_by: "system_admin",
  },
];

const FISCAL_YEAR_MAP: Record<string, string> = {
  "c8e1a720-3b95-4d64-9a82-1205fbc31a01": "FY 2026",
  "b4f2c910-1e84-4c53-8b71-0194eab20b02": "FY 2025",
  "a3d1b800-0d73-4b42-7a60-9083d9a10c03": "FY 2024",
  "e5a3d030-2f96-4e65-ab93-2316acd42d04": "FY 2027",
};

function formatDate(dateStr: string): string {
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

function StatusBadge({ status }: { status: string }) {
  const normalized = (status || "").toUpperCase();
  if (normalized === "OPEN" || normalized === "ACTIVE") {
    return (
      <Badge tone="success" className="h-5 gap-1.5 font-semibold px-2 text-[11px] leading-none">
        <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
        OPEN
      </Badge>
    );
  }
  if (normalized === "DRAFT" || normalized === "PLANNING") {
    return (
      <Badge tone="warning" className="h-5 gap-1.5 font-semibold px-2 text-[11px] leading-none">
        <span className="size-1.5 rounded-full bg-amber-500" />
        DRAFT
      </Badge>
    );
  }
  if (normalized === "FROZEN") {
    return (
      <Badge tone="accent" className="h-5 gap-1.5 font-semibold px-2 text-[11px] leading-none text-sky-700 dark:text-sky-300 bg-sky-500/10 border-sky-500/20">
        <span className="size-1.5 rounded-full bg-sky-500" />
        FROZEN
      </Badge>
    );
  }
  return (
    <Badge tone="neutral" className="h-5 gap-1.5 font-semibold px-2 text-[11px] leading-none">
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
  const [budgetPeriods, setBudgetPeriods] = React.useState<IBudgetPeriodDto[]>(INITIAL_BUDGET_PERIODS);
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
    return budgetPeriods.filter((item) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        item.period_code.toLowerCase().includes(q) ||
        item.period_name.toLowerCase().includes(q) ||
        String(item.period_id).toLowerCase().includes(q) ||
        String(item.fiscal_year_id).toLowerCase().includes(q) ||
        (item.fiscal_year_code && item.fiscal_year_code.toLowerCase().includes(q)) ||
        (item.oracle_period_name && item.oracle_period_name.toLowerCase().includes(q))
      );
    });
  }, [budgetPeriods, search]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const paginatedList = React.useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, page, pageSize]);

  const handleCreateBudgetPeriod = (data: ICreateBudgetPeriodDto) => {
    // Generate UUID for period_id
    const newId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0;
          const v = c === "x" ? r : (r & 0x3) | 0x8;
          return v.toString(16);
        });

    const newRecord: IBudgetPeriodDto = {
      period_id: newId,
      period_code: data.period_code,
      fiscal_year_id: data.fiscal_year_id,
      fiscal_year_code: FISCAL_YEAR_MAP[data.fiscal_year_id] || "Fiscal Year",
      period_name: data.period_name,
      period_num: data.period_num,
      start_date: data.start_date,
      end_date: data.end_date,
      status: data.status,
      oracle_period_name: data.oracle_period_name,
      is_delete: false,
      created_date: new Date().toISOString(),
      created_by: "super_admin",
    };

    setBudgetPeriods((prev) => [newRecord, ...prev]);
  };

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 space-y-4 animate-in fade-in-50 duration-200">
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
      <div className="flex flex-col flex-1 h-full rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs justify-between">
        <div className="flex-1 overflow-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/80 bg-muted/40 hover:bg-muted/40">
                <TableHead className="w-[260px] text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 pl-6">
                  Period ID (UUID)
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Period Code
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Fiscal Year
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Period Name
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
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 pr-6">
                  Oracle Period Name
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedList.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-14 text-muted-foreground">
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
                paginatedList.map((item) => (
                  <TableRow
                    key={String(item.period_id)}
                    className="hover:bg-muted/30 transition-colors border-b border-border/60"
                  >
                    {/* period_id (UUID) */}
                    <TableCell className="pl-6 py-3.5 font-mono text-[11px] text-muted-foreground select-all">
                      <span className="inline-block px-2 py-0.5 rounded bg-muted/50 border border-border/60 tracking-tight">
                        {String(item.period_id)}
                      </span>
                    </TableCell>

                    {/* period_code */}
                    <TableCell className="py-3.5">
                      <span className="font-semibold text-foreground text-sm tracking-tight">
                        {item.period_code}
                      </span>
                    </TableCell>

                    {/* Fiscal Year */}
                    <TableCell className="py-3.5 text-xs text-foreground font-medium">
                      <span className="inline-block px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 text-xs font-semibold">
                        {item.fiscal_year_code || "FY"}
                      </span>
                    </TableCell>

                    {/* period_name */}
                    <TableCell className="py-3.5 text-xs sm:text-sm text-foreground">
                      {item.period_name}
                    </TableCell>

                    {/* start_date */}
                    <TableCell className="py-3.5 text-xs text-foreground/90">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span>{formatDate(item.start_date)}</span>
                      </div>
                    </TableCell>

                    {/* end_date */}
                    <TableCell className="py-3.5 text-xs text-foreground/90">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span>{formatDate(item.end_date)}</span>
                      </div>
                    </TableCell>

                    {/* status */}
                    <TableCell className="py-3.5">
                      <StatusBadge status={item.status} />
                    </TableCell>

                    {/* oracle_period_name */}
                    <TableCell className="pr-6 py-3.5">
                      {item.oracle_period_name ? (
                        <span className="inline-block font-mono text-[11px] text-foreground bg-muted/50 px-2 py-0.5 rounded border border-border/60">
                          {item.oracle_period_name}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-xs italic">-</span>
                      )}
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

      {/* Add Budget Period Modal Dialog */}
      <AddBudgetPeriodDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSubmit={handleCreateBudgetPeriod}
      />
    </div>
  );
}
