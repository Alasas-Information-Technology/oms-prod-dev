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
        <Badge tone="accent" className="gap-1 font-medium px-2 py-0.5 text-xs text-sky-700 dark:text-sky-300 bg-sky-500/10 border-sky-500/20">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
          LOCKED
        </Badge>
      );
    case "RESERVED":
      return (
        <Badge tone="warning" className="gap-1 font-medium px-2 py-0.5 text-xs">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          RESERVED
        </Badge>
      );
    case "CONSUMED":
      return (
        <Badge tone="success" className="gap-1 font-medium px-2 py-0.5 text-xs">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          CONSUMED
        </Badge>
      );
    case "BUDGET":
    default:
      return (
        <Badge tone="neutral" className="gap-1 font-medium px-2 py-0.5 text-xs">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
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
    <div className="space-y-2.5">
      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-3 bg-card/60 p-4 rounded-lg border border-border/60">
        <div className="flex-1 max-w-sm">
          <Input
            label="Search Transactions"
            placeholder="Search by ID, category, or note..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            startIcon={<Search className="h-4 w-4" />}
          />
        </div>

        <div className="flex flex-col gap-1.5 w-full sm:w-[180px]">
          <label className="text-[16px] leading-[1.5] font-semibold text-foreground">
            Filter Bucket
          </label>
          <Select value={bucketFilter} onValueChange={setBucketFilter}>
            <SelectTrigger className="cursor-pointer">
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
      <div className="rounded-lg border border-border/70 bg-card/60 backdrop-blur-sm overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-border/70 bg-muted/40 hover:bg-muted/40">
              <TableHead className="w-[90px] text-xs font-medium text-muted-foreground py-2.5 pl-4">
                Txn ID
              </TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground py-2.5">
                Date
              </TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground py-2.5">
                Budget Line
              </TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground py-2.5">
                Bucket
              </TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground py-2.5">
                Type
              </TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground py-2.5 text-right">
                Amount
              </TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground py-2.5">
                Doc
              </TableHead>
              <TableHead className="text-xs font-medium text-muted-foreground py-2.5 pr-4">
                Oracle Ref
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredList.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <FileSpreadsheet className="h-6 w-6 text-muted-foreground/40" />
                    <p className="text-sm font-medium">No transactions found.</p>
                    <p className="text-xs text-muted-foreground">
                      Try adjusting your search or bucket filter.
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
                      "cursor-pointer transition-colors border-b border-border/50 select-none",
                      isSelected
                        ? "bg-primary/10 border-l-4 border-l-primary hover:bg-primary/15"
                        : "hover:bg-muted/30"
                    )}
                  >
                    {/* Txn ID */}
                    <TableCell className="pl-4 py-2.5 text-sm font-medium text-foreground">
                      #{item.txn_id}
                    </TableCell>

                    {/* Txn Date */}
                    <TableCell className="py-2.5 text-sm text-muted-foreground whitespace-nowrap">
                      {item.txn_date}
                    </TableCell>

                    {/* Budget Line */}
                    <TableCell className="py-2.5 text-sm text-foreground">
                      #{item.budget_line_id}
                    </TableCell>

                    {/* Bucket */}
                    <TableCell className="py-2.5">
                      <BucketBadge bucket={item.bucket} />
                    </TableCell>

                    {/* Txn Type */}
                    <TableCell className="py-2.5 text-sm text-muted-foreground">
                      {item.txn_type}
                    </TableCell>

                    {/* Amount */}
                    <TableCell className="py-2.5 text-sm font-semibold text-foreground text-right whitespace-nowrap">
                      {formatAED(item.amount)}
                    </TableCell>

                    {/* Source Doc */}
                    <TableCell className="py-2.5">
                      <span className="inline-block px-1.5 py-0.5 rounded text-xs font-medium bg-muted text-foreground">
                        {item.source_doc_type}
                      </span>
                    </TableCell>

                    {/* Oracle Reference */}
                    <TableCell className="pr-4 py-2.5 text-sm text-foreground">
                      {item.oracle_reference || "—"}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>

        {/* Footer row with record count */}
        <div className="px-4 py-2 border-t border-border/60 bg-muted/20 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Showing <strong className="text-foreground">{filteredList.length}</strong> of{" "}
            <strong className="text-foreground">{transactions.length}</strong> transactions
          </span>
          <span className="text-xs text-muted-foreground">
            Click any row to view full details
          </span>
        </div>
      </div>
    </div>
  );
}
