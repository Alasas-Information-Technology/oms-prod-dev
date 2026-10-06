"use client";

import * as React from "react";
import { Search, FileSpreadsheet, Layers, Calendar, DollarSign, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatAmount } from "@/lib/money";
import { IBudgetBalanceItemDto } from "@/lib/types/budget-control-center.types";

// Seed dataset matching [budget].[tbl_Budget_Balance]
// Note: monetary values are stored in Fils (or AED * 100 for exact integer math)
const INITIAL_BALANCES: IBudgetBalanceItemDto[] = [
  {
    budget_line_id: 1001,
    budget_line_code: "BL-FY26-IT-001",
    budget_line_name: "Enterprise Cloud Infrastructure & AWS Services",
    period_id: 202610,
    period_name: "October 2026 (FY26)",
    budget_amount: 2480000000, // 24.8M AED
    reserved_amount: 540000000, // 5.4M AED
    locked_amount: 710000000,   // 7.1M AED
    consumed_amount: 210000000, // 2.1M AED
    available_amount: 1020000000, // 10.2M AED
  },
  {
    budget_line_id: 1002,
    budget_line_code: "BL-FY26-IT-002",
    budget_line_name: "Network Hardware Upgrade & Server Refresh",
    period_id: 202610,
    period_name: "October 2026 (FY26)",
    budget_amount: 1500000000, // 15.0M AED
    reserved_amount: 200000000, // 2.0M AED
    locked_amount: 450000000,   // 4.5M AED
    consumed_amount: 350000000, // 3.5M AED
    available_amount: 500000000,  // 5.0M AED
  },
  {
    budget_line_id: 1003,
    budget_line_code: "BL-FY26-HR-001",
    budget_line_name: "Executive Leadership & Technical Training",
    period_id: 202610,
    period_name: "October 2026 (FY26)",
    budget_amount: 800000000,  // 8.0M AED
    reserved_amount: 120000000, // 1.2M AED
    locked_amount: 180000000,  // 1.8M AED
    consumed_amount: 150000000, // 1.5M AED
    available_amount: 350000000, // 3.5M AED
  },
  {
    budget_line_id: 1004,
    budget_line_code: "BL-FY26-OPS-001",
    budget_line_name: "Strategic Process Automation Consulting",
    period_id: 202610,
    period_name: "October 2026 (FY26)",
    budget_amount: 1200000000, // 12.0M AED
    reserved_amount: 300000000, // 3.0M AED
    locked_amount: 400000000,  // 4.0M AED
    consumed_amount: 100000000, // 1.0M AED
    available_amount: 400000000, // 4.0M AED
  },
  {
    budget_line_id: 1005,
    budget_line_code: "BL-FY25-FIN-003",
    budget_line_name: "Annual Financial Audit Services",
    period_id: 202512,
    period_name: "December 2025 (FY25)",
    budget_amount: 600000000,  // 6.0M AED
    reserved_amount: 0,
    locked_amount: 0,
    consumed_amount: 600000000, // 6.0M AED
    available_amount: 0,        // 0 AED
  },
];

function formatCurrencyFils(amountFils: number): string {
  try {
    return `AED ${formatAmount(BigInt(amountFils))}`;
  } catch {
    return `AED ${amountFils.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
  }
}

export function BudgetBalanceTab() {
  const [balances] = React.useState<IBudgetBalanceItemDto[]>(INITIAL_BALANCES);
  const [search, setSearch] = React.useState("");

  // Pagination State
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const filteredList = React.useMemo(() => {
    if (!search.trim()) return balances;
    const q = search.toLowerCase();
    return balances.filter(
      (b) =>
        (b.budget_line_code && b.budget_line_code.toLowerCase().includes(q)) ||
        (b.budget_line_name && b.budget_line_name.toLowerCase().includes(q)) ||
        (b.period_name && b.period_name.toLowerCase().includes(q)) ||
        String(b.budget_line_id).toLowerCase().includes(q) ||
        String(b.period_id).toLowerCase().includes(q)
    );
  }, [balances, search]);

  React.useEffect(() => {
    setPage(1);
  }, [search]);

  const totalPages = Math.ceil(filteredList.length / pageSize) || 1;
  const paginatedList = React.useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, page, pageSize]);

  return (
    <div className="flex flex-col flex-1 min-h-[calc(100vh-280px)] space-y-4 animate-in fade-in-50 duration-200">
      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-3.5 rounded-lg border border-border/80 shadow-2xs">
        <div className="relative w-full sm:max-w-md">
          <Input
            placeholder="Search balance records by line code, name, period..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            startIcon={<Search className="h-4 w-4 text-muted-foreground" />}
            className="h-10 min-h-[40px] text-sm bg-surface-2/60 border-border/80"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            Total Balance Records: <strong className="text-foreground font-semibold">{filteredList.length}</strong>
          </span>
        </div>
      </div>

      {/* Main Table Container (Flexed to fill remaining height) */}
      <div className="flex flex-col flex-1 justify-between rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs">
        <div className="flex-1 overflow-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/80 bg-muted/40 hover:bg-muted/40 sticky top-0 z-10">
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 pl-6">
                  Budget Line
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Period
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 text-right">
                  Budget Amount
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 text-right">
                  Reserved Amount
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 text-right">
                  Locked Amount
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 text-right">
                  Consumed Amount
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 text-right pr-6">
                  Available Amount
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedList.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-14 text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2.5">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted/60 text-muted-foreground">
                        <FileSpreadsheet className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-semibold text-foreground">No budget balance records found</p>
                      <p className="text-xs text-muted-foreground max-w-sm">
                        {search
                          ? `No records matching "${search}". Try clearing your search query.`
                          : "No budget balance records have been configured yet."}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedList.map((item, index) => (
                  <TableRow
                    key={`${item.budget_line_id}-${item.period_id}-${index}`}
                    className="hover:bg-muted/30 transition-colors border-b border-border/60"
                  >
                    {/* Budget Line */}
                    <TableCell className="pl-6 py-3.5">
                      <div className="flex flex-col">
                        <span className="font-semibold text-foreground text-xs sm:text-sm">
                          {item.budget_line_name || `Line #${item.budget_line_id}`}
                        </span>
                        <span className="text-[11px] text-muted-foreground font-mono">
                          {item.budget_line_code || `BL-${item.budget_line_id}`}
                        </span>
                      </div>
                    </TableCell>

                    {/* Period */}
                    <TableCell className="py-3.5 text-xs sm:text-sm">
                      <div className="flex items-center gap-1.5 text-foreground">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
                        <span>{item.period_name || `Period ${item.period_id}`}</span>
                      </div>
                    </TableCell>

                    {/* Budget Amount */}
                    <TableCell className="py-3.5 text-right text-xs sm:text-sm font-semibold tabular-nums text-foreground">
                      {formatCurrencyFils(item.budget_amount)}
                    </TableCell>

                    {/* Reserved Amount */}
                    <TableCell className="py-3.5 text-right text-xs sm:text-sm font-medium tabular-nums text-amber-600 dark:text-amber-400">
                      {formatCurrencyFils(item.reserved_amount)}
                    </TableCell>

                    {/* Locked Amount */}
                    <TableCell className="py-3.5 text-right text-xs sm:text-sm font-medium tabular-nums text-indigo-600 dark:text-indigo-400">
                      {formatCurrencyFils(item.locked_amount)}
                    </TableCell>

                    {/* Consumed Amount */}
                    <TableCell className="py-3.5 text-right text-xs sm:text-sm font-medium tabular-nums text-zinc-600 dark:text-zinc-400">
                      {formatCurrencyFils(item.consumed_amount)}
                    </TableCell>

                    {/* Available Amount */}
                    <TableCell className="pr-6 py-3.5 text-right text-xs sm:text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatCurrencyFils(item.available_amount)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Footer row with record count & pagination */}
        <div className="px-6 py-3 border-t border-border/70 bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground shrink-0">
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
              of <strong className="text-foreground font-semibold">{filteredList.length}</strong> records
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
  );
}
