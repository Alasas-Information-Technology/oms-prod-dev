"use client";

import * as React from "react";
import { Search, FileSpreadsheet, ChevronLeft, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { IBudgetTransactionDto, BudgetTransactionBucket } from "@/lib/types/budget-master.types";
import { cn } from "@/lib/utils";

interface TransactionsTableProps {
  transactions: IBudgetTransactionDto[];
  selectedTxnId: string | number | null;
  onSelectTransaction: (txn: IBudgetTransactionDto) => void;
  isLoading?: boolean;
}

function formatAED(amount: number): string {
  return new Intl.NumberFormat("en-AE", {
    style: "currency",
    currency: "AED",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function StatusBadge({ status }: { status: BudgetTransactionBucket | string }) {
  const normalized = (status || "").toUpperCase();
  switch (normalized) {
    case "LOCKED":
      return (
        <Badge tone="accent" className="h-5 gap-1.5 font-normal px-2 text-xs leading-none">
          <span className="size-1.5 rounded-full bg-sky-500" />
          LOCKED
        </Badge>
      );
    case "RESERVED":
      return (
        <Badge tone="warning" className="h-5 gap-1.5 font-normal px-2 text-xs leading-none">
          <span className="size-1.5 rounded-full bg-amber-500" />
          RESERVED
        </Badge>
      );
    case "CONSUMED":
      return (
        <Badge tone="success" className="h-5 gap-1.5 font-normal px-2 text-xs leading-none">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          CONSUMED
        </Badge>
      );
    case "BUDGET":
    default:
      return (
        <Badge tone="neutral" className="h-5 gap-1.5 font-normal px-2 text-xs leading-none">
          <span className="size-1.5 rounded-full bg-primary" />
          BUDGET
        </Badge>
      );
  }
}

export function TransactionsTable({
  transactions,
  selectedTxnId,
  onSelectTransaction,
  isLoading = false,
}: TransactionsTableProps) {
  const [search, setSearch] = React.useState("");
  const [bucketFilter, setBucketFilter] = React.useState<string>("ALL");

  // Pagination State
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const filteredList = React.useMemo(() => {
    return transactions.filter((txn) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        String(txn.txn_id).includes(q) ||
        String(txn.budget_line_id).includes(q) ||
        (txn.oracle_reference && txn.oracle_reference.toLowerCase().includes(q)) ||
        (txn.source_doc_type && txn.source_doc_type.toLowerCase().includes(q)) ||
        (txn.txn_type && txn.txn_type.toLowerCase().includes(q));

      const matchesBucket =
        bucketFilter === "ALL" || txn.bucket.toUpperCase() === bucketFilter.toUpperCase();

      return matchesSearch && matchesBucket;
    });
  }, [transactions, search, bucketFilter]);

  React.useEffect(() => {
    setPage(1);
  }, [search, bucketFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const paginatedList = React.useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, page, pageSize]);

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 space-y-4">
      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-3.5 rounded-lg border border-border/80 shadow-2xs shrink-0">
        <div className="relative w-full sm:max-w-md">
          <Input
            placeholder="Search by ID, budget line, or reference..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            startIcon={<Search className="h-4 w-4 text-muted-foreground" />}
            className="h-10 min-h-[40px] text-sm bg-surface-2/60 border-border/80"
          />
        </div>

        <div className="w-full sm:w-[180px]">
          <Select value={bucketFilter} onValueChange={setBucketFilter}>
            <SelectTrigger className="h-10 min-h-[40px] text-sm bg-surface-2/60 border-border/80 cursor-pointer shadow-2xs">
              <SelectValue placeholder="Bucket" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="cursor-pointer">All Buckets</SelectItem>
              <SelectItem value="BUDGET" className="cursor-pointer">Budget</SelectItem>
              <SelectItem value="RESERVED" className="cursor-pointer">Reserved</SelectItem>
              <SelectItem value="LOCKED" className="cursor-pointer">Locked</SelectItem>
              <SelectItem value="CONSUMED" className="cursor-pointer">Consumed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Main Table Container */}
      <div
        className="flex flex-col flex-1 h-full min-h-[calc(100vh-320px)] justify-between rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs"
        style={{ fontFamily: "var(--font-ui), 'Google Sans Flex', system-ui, sans-serif" }}
      >
        <div className="flex-1 overflow-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/80 bg-muted/40 hover:bg-muted/40 sticky top-0 z-10">
                <TableHead className="w-[100px] text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3 pl-6">
                  Txn ID
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3">
                  Date
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3">
                  Budget Line
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3">
                  Bucket
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3">
                  Type
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3 text-right">
                  Amount
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3">
                  Doc
                </TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3 pr-6">
                  Oracle Ref
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <TableRow
                    key={`txn-skeleton-${idx}`}
                    className="border-b border-border/60"
                  >
                    {/* Txn ID */}
                    <TableCell className="py-2.5 pl-6">
                      <Skeleton className="h-4 w-16" />
                    </TableCell>

                    {/* Date */}
                    <TableCell className="py-2.5">
                      <Skeleton className="h-4 w-20" />
                    </TableCell>

                    {/* Budget Line */}
                    <TableCell className="py-2.5">
                      <Skeleton className="h-4 w-16" />
                    </TableCell>

                    {/* Bucket / Status */}
                    <TableCell className="py-2.5">
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </TableCell>

                    {/* Type */}
                    <TableCell className="py-2.5">
                      <Skeleton className="h-4 w-16" />
                    </TableCell>

                    {/* Amount */}
                    <TableCell className="py-2.5 text-right">
                      <Skeleton className="h-4 w-24 ml-auto" />
                    </TableCell>

                    {/* Doc */}
                    <TableCell className="py-2.5">
                      <Skeleton className="h-4 w-12" />
                    </TableCell>

                    {/* Oracle Ref */}
                    <TableCell className="pr-6 py-2.5">
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                  </TableRow>
                ))
              ) : filteredList.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-14 text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2.5">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted/60 text-muted-foreground">
                        <FileSpreadsheet className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-semibold text-foreground">No transactions found</p>
                      <p className="text-xs text-muted-foreground max-w-sm">
                        {search
                          ? `No transactions matching "${search}". Try adjusting your search query.`
                          : "No transactions match the selected bucket filter."}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedList.map((item) => {
                  const isSelected = selectedTxnId === item.txn_id;
                  return (
                    <TableRow
                      key={String(item.txn_id)}
                      onClick={() => onSelectTransaction(item)}
                      className={cn(
                        "cursor-pointer transition-colors border-b border-border/60 select-none hover:bg-muted/30",
                        isSelected ? "bg-muted/50" : "hover:bg-muted/30"
                      )}
                    >
                      {/* Txn ID (Plain text, no decoration) */}
                      <TableCell className="pl-6 py-2.5 text-xs text-foreground font-normal">
                        {item.txn_id}
                      </TableCell>

                      {/* Txn Date (Plain text, no icon) */}
                      <TableCell className="py-2.5 text-xs text-foreground font-normal whitespace-nowrap">
                        {item.txn_date}
                      </TableCell>

                      {/* Budget Line (Plain text, no decoration) */}
                      <TableCell className="py-2.5 text-xs text-foreground font-normal">
                        {item.budget_line_id}
                      </TableCell>

                      {/* Bucket / Status (Status badge decoration kept) */}
                      <TableCell className="py-2.5 whitespace-nowrap">
                        <StatusBadge status={item.bucket} />
                      </TableCell>

                      {/* Txn Type (Plain text) */}
                      <TableCell className="py-2.5 text-xs text-foreground font-normal">
                        {item.txn_type}
                      </TableCell>

                      {/* Amount (Plain text, right-aligned) */}
                      <TableCell className="py-2.5 text-xs text-foreground font-normal text-right whitespace-nowrap">
                        {formatAED(item.amount)}
                      </TableCell>

                      {/* Source Doc (Plain text, no chip decoration) */}
                      <TableCell className="py-2.5 text-xs text-foreground font-normal">
                        {item.source_doc_type}
                      </TableCell>

                      {/* Oracle Reference (Plain text, no border/chip decoration) */}
                      <TableCell className="pr-6 py-2.5 text-xs text-foreground font-normal whitespace-nowrap">
                        {item.oracle_reference || "-"}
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
              of <strong className="text-foreground font-semibold">{filteredList.length}</strong> transactions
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
