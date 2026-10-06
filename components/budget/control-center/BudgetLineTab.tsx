"use client";

import * as React from "react";
import { Plus, Search, FileSpreadsheet, Layers, User, Calendar, Tag, Building2, CreditCard, ChevronLeft, ChevronRight } from "lucide-react";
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
import { IBudgetLineItemDto } from "@/lib/types/budget-control-center.types";

// Seed dataset matching [budget].[tbl_Budget_Lines]
const INITIAL_BUDGET_LINES: IBudgetLineItemDto[] = [
  {
    budget_line_id: 1001,
    fiscal_year_id: "fy-2026",
    fiscal_year_name: "FY 2026",
    org_unit_id: "org-it",
    org_unit_name: "Information Technology",
    budget_category_id: "cat-sw",
    budget_category_name: "Software & Cloud Services",
    line_code: "BL-FY26-IT-001",
    line_name: "Enterprise Cloud Infrastructure & AWS Services",
    oracle_account_string: "01-510-6210-0000-000",
    currency_code: "AED",
    status: "ACTIVE",
    owner_user_id: "usr-sarah",
    owner_user_name: "Sarah Jenkins (Finance)",
    created_date: "2026-01-10T09:00:00Z",
  },
  {
    budget_line_id: 1002,
    fiscal_year_id: "fy-2026",
    fiscal_year_name: "FY 2026",
    org_unit_id: "org-it",
    org_unit_name: "Information Technology",
    budget_category_id: "cat-hw",
    budget_category_name: "Hardware & Network Equipment",
    line_code: "BL-FY26-IT-002",
    line_name: "Network Hardware Upgrade & Server Refresh",
    oracle_account_string: "01-510-6220-0000-000",
    currency_code: "AED",
    status: "ACTIVE",
    owner_user_id: "usr-alex",
    owner_user_name: "Alex Mercer (IT Ops)",
    created_date: "2026-01-12T10:30:00Z",
  },
  {
    budget_line_id: 1003,
    fiscal_year_id: "fy-2026",
    fiscal_year_name: "FY 2026",
    org_unit_id: "org-hr",
    org_unit_name: "Human Resources",
    budget_category_id: "cat-train",
    budget_category_name: "Training & Development",
    line_code: "BL-FY26-HR-001",
    line_name: "Executive Leadership & Technical Training",
    oracle_account_string: "01-520-6310-0000-000",
    currency_code: "AED",
    status: "ACTIVE",
    owner_user_id: "usr-fatima",
    owner_user_name: "Fatima Al-Mansoori (HR)",
    created_date: "2026-01-15T11:15:00Z",
  },
  {
    budget_line_id: 1004,
    fiscal_year_id: "fy-2026",
    fiscal_year_name: "FY 2026",
    org_unit_id: "org-ops",
    org_unit_name: "Corporate Operations",
    budget_category_id: "cat-consult",
    budget_category_name: "Consulting & Professional Services",
    line_code: "BL-FY26-OPS-001",
    line_name: "Strategic Process Automation Consulting",
    oracle_account_string: "01-530-6410-0000-000",
    currency_code: "AED",
    status: "FROZEN",
    owner_user_id: "usr-mark",
    owner_user_name: "Mark Davies (HOD)",
    created_date: "2026-01-18T14:20:00Z",
  },
  {
    budget_line_id: 1005,
    fiscal_year_id: "fy-2025",
    fiscal_year_name: "FY 2025",
    org_unit_id: "org-fin",
    org_unit_name: "Finance & Accounting",
    budget_category_id: "cat-audit",
    budget_category_name: "External Audit & Advisory",
    line_code: "BL-FY25-FIN-003",
    line_name: "Annual Financial Audit Services",
    oracle_account_string: "01-540-6510-0000-000",
    currency_code: "AED",
    status: "CLOSED",
    owner_user_id: "usr-sarah",
    owner_user_name: "Sarah Jenkins (Finance)",
    created_date: "2025-01-05T08:00:00Z",
  },
];

function StatusBadge({ status }: { status: string }) {
  const norm = (status || "").toUpperCase();
  if (norm === "ACTIVE" || norm === "OPEN") {
    return (
      <Badge tone="success" className="gap-1 font-medium px-2 py-0.5 text-xs">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
        ACTIVE
      </Badge>
    );
  }
  if (norm === "FROZEN") {
    return (
      <Badge tone="accent" className="gap-1 font-medium px-2 py-0.5 text-xs text-sky-700 dark:text-sky-300 bg-sky-500/10 border-sky-500/20">
        <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
        FROZEN
      </Badge>
    );
  }
  return (
    <Badge tone="neutral" className="gap-1 font-medium px-2 py-0.5 text-xs">
      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60" />
      {norm || "CLOSED"}
    </Badge>
  );
}

export function BudgetLineTab() {
  const [lines, setLines] = React.useState<IBudgetLineItemDto[]>(INITIAL_BUDGET_LINES);
  const [search, setSearch] = React.useState("");

  // Pagination State
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const filteredList = React.useMemo(() => {
    if (!search.trim()) return lines;
    const q = search.toLowerCase();
    return lines.filter(
      (l) =>
        l.line_code.toLowerCase().includes(q) ||
        l.line_name.toLowerCase().includes(q) ||
        (l.fiscal_year_name && l.fiscal_year_name.toLowerCase().includes(q)) ||
        (l.org_unit_name && l.org_unit_name.toLowerCase().includes(q)) ||
        (l.budget_category_name && l.budget_category_name.toLowerCase().includes(q)) ||
        (l.owner_user_name && l.owner_user_name.toLowerCase().includes(q)) ||
        l.oracle_account_string.toLowerCase().includes(q)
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

  return (
    <div className="flex flex-col flex-1 min-h-[calc(100vh-280px)] space-y-4 animate-in fade-in-50 duration-200">
      {/* Filter / Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-3.5 rounded-lg border border-border/80 shadow-2xs">
        <div className="relative w-full sm:max-w-md">
          <Input
            placeholder="Search by line code, name, fiscal year, org unit, category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            startIcon={<Search className="h-4 w-4 text-muted-foreground" />}
            className="h-10 min-h-[40px] text-sm bg-surface-2/60 border-border/80"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            Total Lines: <strong className="text-foreground font-semibold">{filteredList.length}</strong>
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
                  Fiscal Year
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Organization Unit
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Budget Category
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Line Code
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Oracle Account String
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Currency
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Status
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 pr-6">
                  Owner User
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedList.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-14 text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2.5">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted/60 text-muted-foreground">
                        <FileSpreadsheet className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-semibold text-foreground">No budget lines found</p>
                      <p className="text-xs text-muted-foreground max-w-sm">
                        {search
                          ? `No records matching "${search}". Try clearing your search query.`
                          : "No budget lines have been configured yet."}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedList.map((item) => (
                  <TableRow
                    key={String(item.budget_line_id)}
                    className="hover:bg-muted/30 transition-colors border-b border-border/60"
                  >
                    {/* Budget Line (Line Name + ID badge) */}
                    <TableCell className="pl-6 py-3.5">
                      <div className="flex flex-col">
                        <span className="font-semibold text-foreground text-xs sm:text-sm">
                          {item.line_name}
                        </span>
                        <span className="text-[11px] text-muted-foreground font-mono">
                          BL-{item.budget_line_id}
                        </span>
                      </div>
                    </TableCell>

                    {/* Fiscal Year */}
                    <TableCell className="py-3.5 text-xs sm:text-sm">
                      <div className="flex items-center gap-1.5 text-foreground">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
                        <span>{item.fiscal_year_name || `FY-${item.fiscal_year_id}`}</span>
                      </div>
                    </TableCell>

                    {/* Organization Unit */}
                    <TableCell className="py-3.5 text-xs sm:text-sm">
                      <div className="flex items-center gap-1.5 text-foreground">
                        <Building2 className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
                        <span>{item.org_unit_name || String(item.org_unit_id)}</span>
                      </div>
                    </TableCell>

                    {/* Budget Category */}
                    <TableCell className="py-3.5 text-xs sm:text-sm">
                      <div className="flex items-center gap-1.5 text-foreground">
                        <Tag className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
                        <span>{item.budget_category_name || String(item.budget_category_id)}</span>
                      </div>
                    </TableCell>

                    {/* Line Code */}
                    <TableCell className="py-3.5">
                      <span className="inline-block font-mono text-xs font-medium text-foreground bg-muted/60 px-2 py-0.5 rounded border border-border/60">
                        {item.line_code}
                      </span>
                    </TableCell>

                    {/* Oracle Account String */}
                    <TableCell className="py-3.5">
                      <span className="inline-block font-mono text-[11px] text-muted-foreground bg-muted/50 px-2 py-0.5 rounded border border-border/60">
                        {item.oracle_account_string}
                      </span>
                    </TableCell>

                    {/* Currency */}
                    <TableCell className="py-3.5 text-xs font-semibold text-foreground">
                      {item.currency_code}
                    </TableCell>

                    {/* Status */}
                    <TableCell className="py-3.5">
                      <StatusBadge status={item.status} />
                    </TableCell>

                    {/* Owner User */}
                    <TableCell className="pr-6 py-3.5 text-xs sm:text-sm">
                      <div className="flex items-center gap-1.5 text-foreground">
                        <User className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
                        <span>{item.owner_user_name || String(item.owner_user_id)}</span>
                      </div>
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
  );
}
