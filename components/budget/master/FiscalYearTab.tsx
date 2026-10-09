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
import { IFiscalYearDto, ICreateFiscalYearDto } from "@/lib/types/budget-master.types";
import { AddFiscalYearDialog } from "./AddFiscalYearDialog";

// Initial seed data with UUID fiscal_year_id matching [masters].[tbl_Fiscal_Year]
const INITIAL_FISCAL_YEARS: IFiscalYearDto[] = [
  {
    fiscal_year_id: "c8e1a720-3b95-4d64-9a82-1205fbc31a01",
    code: "FY 2026",
    start_date: "2026-01-01",
    end_date: "2026-12-31",
    status: "OPEN",
    oracle_budget_name: "OB_DEZ_CORP_2026",
    is_delete: false,
    created_date: "2025-11-15T08:30:00Z",
    created_by: "system_admin",
  },
  {
    fiscal_year_id: "b4f2c910-1e84-4c53-8b71-0194eab20b02",
    code: "FY 2025",
    start_date: "2025-01-01",
    end_date: "2025-12-31",
    status: "CLOSED",
    oracle_budget_name: "OB_DEZ_CORP_2025",
    is_delete: false,
    created_date: "2024-11-10T09:00:00Z",
    created_by: "system_admin",
  },
  {
    fiscal_year_id: "a3d1b800-0d73-4b42-7a60-9083d9a10c03",
    code: "FY 2024",
    start_date: "2024-01-01",
    end_date: "2024-12-31",
    status: "CLOSED",
    oracle_budget_name: "OB_DEZ_CORP_2024",
    is_delete: false,
    created_date: "2023-11-20T10:15:00Z",
    created_by: "system_admin",
  },
  {
    fiscal_year_id: "e5a3d030-2f96-4e65-ab93-2316acd42d04",
    code: "FY 2027",
    start_date: "2027-01-01",
    end_date: "2027-12-31",
    status: "DRAFT",
    oracle_budget_name: "OB_DEZ_CORP_2027",
    is_delete: false,
    created_date: "2026-08-01T14:00:00Z",
    created_by: "system_admin",
  },
];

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
  const [fiscalYears, setFiscalYears] = React.useState<IFiscalYearDto[]>(INITIAL_FISCAL_YEARS);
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
    return fiscalYears.filter((item) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        item.code.toLowerCase().includes(q) ||
        String(item.fiscal_year_id).toLowerCase().includes(q) ||
        (item.oracle_budget_name && item.oracle_budget_name.toLowerCase().includes(q))
      );
    });
  }, [fiscalYears, search]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const paginatedList = React.useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, page, pageSize]);

  const handleCreateFiscalYear = (data: ICreateFiscalYearDto) => {
    // Generate UUID for fiscal_year_id
    const newId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0;
          const v = c === "x" ? r : (r & 0x3) | 0x8;
          return v.toString(16);
        });

    const newRecord: IFiscalYearDto = {
      fiscal_year_id: newId,
      code: data.code,
      start_date: data.start_date,
      end_date: data.end_date,
      status: data.status,
      oracle_budget_name: data.oracle_budget_name,
      is_delete: false,
      created_date: new Date().toISOString(),
      created_by: "super_admin",
    };

    setFiscalYears((prev) => [newRecord, ...prev]);
  };

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 space-y-4 animate-in fade-in-50 duration-200">
      {/* Action Toolbar (rendered only if not controlled externally via header) */}
      {externalSearch === undefined && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-3.5 rounded-lg border border-border/80 shadow-2xs shrink-0">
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
      <div className="flex flex-col flex-1 h-full rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs justify-between">
        <div className="flex-1 overflow-auto">
          <Table>
          <TableHeader>
            <TableRow className="border-b border-border/80 bg-muted/40 hover:bg-muted/40">
              <TableHead className="w-[300px] text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 pl-6">
                Fiscal Year ID (UUID)
              </TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                Code
              </TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                Start Date
              </TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                End Date
              </TableHead>
              <TableHead className="w-[120px] text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                Status
              </TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 pr-6">
                Oracle Budget Name
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedList.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-14 text-muted-foreground">
                  <div className="flex flex-col items-center justify-center gap-2.5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted/60 text-muted-foreground">
                      <FileSpreadsheet className="h-6 w-6" />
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
                  key={String(item.fiscal_year_id)}
                  className="hover:bg-muted/30 transition-colors border-b border-border/60"
                >
                  {/* fiscal_year_id (UUID) */}
                  <TableCell className="pl-6 py-3.5 font-mono text-[11px] text-muted-foreground select-all">
                    <span className="inline-block px-2 py-0.5 rounded bg-muted/50 border border-border/60 tracking-tight">
                      {String(item.fiscal_year_id)}
                    </span>
                  </TableCell>

                  {/* code */}
                  <TableCell className="py-3.5">
                    <span className="font-semibold text-foreground text-sm tracking-tight">
                      {item.code}
                    </span>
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

                  {/* oracle_budget_name */}
                  <TableCell className="pr-6 py-3.5">
                    {item.oracle_budget_name ? (
                      <span className="inline-block font-mono text-[11px] text-foreground bg-muted/50 px-2 py-0.5 rounded border border-border/60">
                        {item.oracle_budget_name}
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

      {/* Add Fiscal Year Modal Dialog */}
      <AddFiscalYearDialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        onSubmit={handleCreateFiscalYear}
      />
    </div>
  );
}
