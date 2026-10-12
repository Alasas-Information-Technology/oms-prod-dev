"use client";

import * as React from "react";
import { Search, FileSpreadsheet } from "lucide-react";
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
}

function formatAED(amount: number): string {
  return new Intl.NumberFormat("en-AE", {
    style: "currency",
    currency: "AED",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

function BucketBadge({ bucket }: { bucket: BudgetTransactionBucket }) {
  const normalized = (bucket || "").toUpperCase();
  switch (normalized) {
    case "LOCKED":
      return (
        <Badge tone="accent" className="h-5 gap-1.5 font-semibold px-2 text-[11px] leading-none">
          <span className="size-1.5 rounded-full bg-sky-500" />
          LOCKED
        </Badge>
      );
    case "RESERVED":
      return (
        <Badge tone="warning" className="h-5 gap-1.5 font-semibold px-2 text-[11px] leading-none">
          <span className="size-1.5 rounded-full bg-amber-500" />
          RESERVED
        </Badge>
      );
    case "CONSUMED":
      return (
        <Badge tone="success" className="h-5 gap-1.5 font-semibold px-2 text-[11px] leading-none">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          CONSUMED
        </Badge>
      );
    case "BUDGET":
    default:
      return (
        <Badge tone="neutral" className="h-5 gap-1.5 font-semibold px-2 text-[11px] leading-none">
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
}: TransactionsTableProps) {
  const [search, setSearch] = React.useState("");
  const [bucketFilter, setBucketFilter] = React.useState<string>("ALL");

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

  return (
    <div className="space-y-4">
      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-3.5 rounded-lg border border-border/80 shadow-2xs">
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

      {/* Main Table */}
      <div className="rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-border/80 bg-muted/40 hover:bg-muted/40">
              <TableHead className="w-[100px] text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 pl-6">
                Txn ID
              </TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                Date
              </TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                Budget Line
              </TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                Bucket
              </TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                Type
              </TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 text-right">
                Amount
              </TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5">
                Doc
              </TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground uppercase tracking-wider py-3.5 pr-6">
                Oracle Ref
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredList.length === 0 ? (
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
              filteredList.map((item) => {
                const isSelected = selectedTxnId === item.txn_id;
                return (
                  <TableRow
                    key={String(item.txn_id)}
                    onClick={() => onSelectTransaction(item)}
                    className={cn(
                      "cursor-pointer transition-colors border-b border-border/60 select-none",
                      isSelected
                        ? "bg-primary/10 border-l-4 border-l-primary hover:bg-primary/15 font-medium"
                        : "hover:bg-muted/30"
                    )}
                  >
                    {/* Txn ID */}
                    <TableCell className="pl-6 py-3.5 text-xs font-semibold text-foreground tabular-nums">
                      #{item.txn_id}
                    </TableCell>

                    {/* Txn Date */}
                    <TableCell className="py-3.5 text-xs text-muted-foreground whitespace-nowrap tabular-nums">
                      {item.txn_date}
                    </TableCell>

                    {/* Budget Line */}
                    <TableCell className="py-3.5 text-xs text-foreground tabular-nums">
                      #{item.budget_line_id}
                    </TableCell>

                    {/* Bucket */}
                    <TableCell className="py-3.5">
                      <BucketBadge bucket={item.bucket} />
                    </TableCell>

                    {/* Txn Type */}
                    <TableCell className="py-3.5 text-xs font-medium text-muted-foreground">
                      {item.txn_type}
                    </TableCell>

                    {/* Amount */}
                    <TableCell className="py-3.5 text-xs font-semibold tabular-nums text-foreground text-right whitespace-nowrap">
                      {formatAED(item.amount)}
                    </TableCell>

                    {/* Source Doc */}
                    <TableCell className="py-3.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-muted/70 text-foreground border border-border/60">
                        {item.source_doc_type}
                      </span>
                    </TableCell>

                    {/* Oracle Reference */}
                    <TableCell className="pr-6 py-3.5">
                      {item.oracle_reference ? (
                        <span className="text-[11px] font-medium text-foreground bg-muted/40 border border-border/50 px-2 py-0.5 rounded tabular-nums">
                          {item.oracle_reference}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        {/* Footer row with record count */}
        <div className="px-6 py-3 border-t border-border/70 bg-muted/20 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Showing <strong className="text-foreground font-semibold">{filteredList.length}</strong> of{" "}
            <strong className="text-foreground font-semibold">{transactions.length}</strong> transactions
          </span>
          <span className="text-xs text-muted-foreground hidden sm:inline">
            Click any row to view full details
          </span>
        </div>
      </div>
    </div>
  );
}
