"use client";

import * as React from "react";
import { Search, FileSpreadsheet, Calendar, User, CheckCircle2, Clock, XCircle, FileText, Hash, ChevronLeft, ChevronRight } from "lucide-react";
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
import { IBudgetRevisionItemDto } from "@/lib/types/budget-control-center.types";

// Seed dataset matching [budget].[tbl_Budget_Revision]
const INITIAL_REVISIONS: IBudgetRevisionItemDto[] = [
  {
    revision_id: 101,
    fiscal_year_id: "fy-2026",
    fiscal_year_name: "FY 2026",
    revision_type: "TOP_UP",
    reference_no: "REV-2026-001",
    reason: "Additional cloud capacity allocation for Q3 customer onboarding spike",
    approval_status: "APPROVED",
    approved_by: "usr-cfo",
    approved_by_name: "Michael Ross (CFO)",
    approved_at: "2026-10-15T14:30:00Z",
    created_date: "2026-10-14T10:00:00Z",
  },
  {
    revision_id: 102,
    fiscal_year_id: "fy-2026",
    fiscal_year_name: "FY 2026",
    revision_type: "TRANSFER",
    reference_no: "REV-2026-002",
    reason: "Reallocation of hardware savings to software security subscriptions",
    approval_status: "APPROVED",
    approved_by: "usr-cfo",
    approved_by_name: "Michael Ross (CFO)",
    approved_at: "2026-10-18T16:15:00Z",
    created_date: "2026-10-17T11:20:00Z",
  },
  {
    revision_id: 103,
    fiscal_year_id: "fy-2026",
    fiscal_year_name: "FY 2026",
    revision_type: "AMENDMENT",
    reference_no: "REV-2026-003",
    reason: "Mid-year budget expansion for AI initiative pilot program",
    approval_status: "PENDING",
    approved_by: "usr-bod",
    approved_by_name: "Board Approval Pending",
    approved_at: "-",
    created_date: "2026-10-22T09:45:00Z",
  },
  {
    revision_id: 104,
    fiscal_year_id: "fy-2026",
    fiscal_year_name: "FY 2026",
    revision_type: "REALLOCATION",
    reference_no: "REV-2026-004",
    reason: "Shift travel expenses to online training and certifications",
    approval_status: "APPROVED",
    approved_by: "usr-hod",
    approved_by_name: "Mark Davies (HOD)",
    approved_at: "2026-10-24T11:00:00Z",
    created_date: "2026-10-23T14:10:00Z",
  },
  {
    revision_id: 105,
    fiscal_year_id: "fy-2025",
    fiscal_year_name: "FY 2025",
    revision_type: "TOP_UP",
    reference_no: "REV-2025-089",
    reason: "Unplanned server replacement due to hardware failure",
    approval_status: "REJECTED",
    approved_by: "usr-cfo",
    approved_by_name: "Michael Ross (CFO)",
    approved_at: "2025-11-05T09:30:00Z",
    created_date: "2025-11-04T15:00:00Z",
  },
];

function formatDate(dateStr: string): string {
  if (!dateStr || dateStr === "-") return "-";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

function ApprovalStatusBadge({ status }: { status: string }) {
  const norm = (status || "").toUpperCase();
  if (norm === "APPROVED") {
    return (
      <Badge tone="success" className="gap-1 font-medium px-2 py-0.5 text-xs">
        <CheckCircle2 className="h-3 w-3 text-emerald-500" />
        APPROVED
      </Badge>
    );
  }
  if (norm === "PENDING" || norm === "AWAITING_APPROVAL") {
    return (
      <Badge tone="warning" className="gap-1 font-medium px-2 py-0.5 text-xs">
        <Clock className="h-3 w-3 text-amber-500" />
        PENDING
      </Badge>
    );
  }
  return (
    <Badge tone="danger" className="gap-1 font-medium px-2 py-0.5 text-xs">
      <XCircle className="h-3 w-3 text-rose-500" />
      {norm || "REJECTED"}
    </Badge>
  );
}

function RevisionTypeBadge({ type }: { type: string }) {
  const norm = (type || "").toUpperCase();
  return (
    <Badge tone="neutral" className="font-mono text-xs font-semibold px-2 py-0.5">
      {norm}
    </Badge>
  );
}

export function BudgetRevisionTab() {
  const [revisions] = React.useState<IBudgetRevisionItemDto[]>(INITIAL_REVISIONS);
  const [search, setSearch] = React.useState("");

  // Pagination State
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const filteredList = React.useMemo(() => {
    if (!search.trim()) return revisions;
    const q = search.toLowerCase();
    return revisions.filter(
      (r) =>
        r.reference_no.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q) ||
        (r.fiscal_year_name && r.fiscal_year_name.toLowerCase().includes(q)) ||
        (r.approved_by_name && r.approved_by_name.toLowerCase().includes(q)) ||
        r.revision_type.toLowerCase().includes(q)
    );
  }, [revisions, search]);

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
        <div className="relative flex-1 max-w-md w-full sm:w-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search revisions by reference no, reason, fiscal year, approver..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-10 min-h-[40px] text-sm bg-surface-2/60 border-border/80"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">
            Total Revisions: <strong className="text-foreground font-semibold">{filteredList.length}</strong>
          </span>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="flex flex-col flex-1 justify-between rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs">
        <div className="flex-1 overflow-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/80 bg-muted/40 hover:bg-muted/40 sticky top-0 z-10">
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 pl-6">
                  Revision
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Fiscal Year
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Revision Type
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Reference No
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Reason
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Approval Status
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                  Approved By
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 pr-6">
                  Approved At
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedList.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-14 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="h-12 w-12 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground">
                        <FileSpreadsheet className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-semibold text-foreground">No budget revisions found</p>
                      <p className="text-xs text-muted-foreground max-w-sm">
                        Try clearing or modifying your search query.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedList.map((item) => (
                  <TableRow
                    key={String(item.revision_id)}
                    className="hover:bg-muted/30 transition-colors border-b border-border/60"
                  >
                    {/* Revision (ID Badge / Code) */}
                    <TableCell className="pl-6 py-3.5">
                      <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-foreground">
                        <Hash className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
                        <span>REV-{item.revision_id}</span>
                      </div>
                    </TableCell>

                    {/* Fiscal Year */}
                    <TableCell className="py-3.5 text-xs sm:text-sm">
                      <div className="flex items-center gap-1.5 text-foreground">
                        <Calendar className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
                        <span>{item.fiscal_year_name || `FY-${item.fiscal_year_id}`}</span>
                      </div>
                    </TableCell>

                    {/* Revision Type */}
                    <TableCell className="py-3.5">
                      <RevisionTypeBadge type={item.revision_type} />
                    </TableCell>

                    {/* Reference No */}
                    <TableCell className="py-3.5">
                      <span className="inline-block font-mono text-xs font-medium text-foreground bg-muted/60 px-2 py-0.5 rounded border border-border/40">
                        {item.reference_no}
                      </span>
                    </TableCell>

                    {/* Reason */}
                    <TableCell className="py-3.5 text-xs sm:text-sm max-w-xs">
                      <div className="flex items-start gap-1.5 text-foreground">
                        <FileText className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{item.reason}</span>
                      </div>
                    </TableCell>

                    {/* Approval Status */}
                    <TableCell className="py-3.5">
                      <ApprovalStatusBadge status={item.approval_status} />
                    </TableCell>

                    {/* Approved By */}
                    <TableCell className="py-3.5 text-xs sm:text-sm">
                      <div className="flex items-center gap-1.5 text-foreground">
                        <User className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
                        <span>{item.approved_by_name || String(item.approved_by)}</span>
                      </div>
                    </TableCell>

                    {/* Approved At */}
                    <TableCell className="pr-6 py-3.5 text-xs text-muted-foreground">
                      {formatDate(item.approved_at)}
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
              of <strong className="text-foreground font-semibold">{filteredList.length}</strong>
            </span>

            <div className="flex items-center gap-1.5">
              <span>Rows:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="h-7 rounded border border-border/70 bg-background/80 px-1.5 text-xs text-foreground font-medium focus:outline-none focus:ring-1 focus:ring-primary"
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
              className="h-8 px-2.5 text-xs font-medium cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5 mr-1" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="h-8 px-2.5 text-xs font-medium cursor-pointer"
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
