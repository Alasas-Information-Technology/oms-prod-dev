"use client";

import * as React from "react";
import { X, Copy, Check, Calendar, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IBudgetTransactionDto, BudgetTransactionBucket } from "@/lib/types/budget-master.types";
import { toast } from "sonner";

interface TransactionDetailPanelProps {
  transaction: IBudgetTransactionDto | null;
  onClose?: () => void;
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

export function TransactionDetailPanel({
  transaction,
  onClose,
}: TransactionDetailPanelProps) {
  const [copied, setCopied] = React.useState(false);

  const copyOracleRef = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Oracle reference copied");
    setTimeout(() => setCopied(false), 1800);
  };

  if (!transaction) {
    return (
      <div className="rounded-lg border border-dashed border-border/80 bg-card p-8 flex flex-col items-center justify-center text-center min-h-[300px] sticky top-4">
        <div className="size-9 rounded-md bg-muted/60 border border-border/60 flex items-center justify-center mb-2.5 text-muted-foreground">
          <Info className="h-4 w-4" />
        </div>
        <h3 className="text-sm font-semibold text-foreground">Transaction Summary</h3>
        <p className="text-xs text-muted-foreground mt-1 max-w-[200px]">
          Click any transaction row in the table to view its full details.
        </p>
      </div>
    );
  }

  return (
    <Card className="rounded-lg border border-border/80 bg-card shadow-2xs p-4 space-y-4 sticky top-4 animate-in fade-in-50 duration-200">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/70 pb-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm font-bold text-foreground">
            Txn #{transaction.txn_id}
          </span>
          <BucketBadge bucket={transaction.bucket} />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-muted-foreground flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            {transaction.txn_date}
          </span>
          {onClose && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-7 w-7 p-0 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span className="sr-only">Close</span>
            </Button>
          )}
        </div>
      </div>

      {/* Amount Box */}
      <div className="rounded-lg bg-surface-2/60 border border-border/80 p-3.5 flex items-center justify-between shadow-[inset_0_1px_3px_rgba(38,44,80,0.06)]">
        <div>
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Amount
          </span>
          <div className="text-lg font-bold tracking-tight text-foreground font-mono tabular-nums mt-0.5">
            {formatAED(transaction.amount)}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium px-2 py-0.5 rounded bg-card border border-border/80 text-foreground shadow-2xs">
            {transaction.txn_type}
          </span>
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-muted/70 text-foreground border border-border/60">
            {transaction.source_doc_type}
          </span>
        </div>
      </div>

      {/* Details Grid */}
      <div className="rounded-lg bg-surface-2/40 border border-border/80 p-3.5 grid grid-cols-2 gap-x-4 gap-y-3">
        <div>
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Budget Line ID
          </span>
          <span className="font-mono text-xs font-semibold text-foreground mt-0.5 block">
            #{transaction.budget_line_id}
          </span>
        </div>

        <div>
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Period ID
          </span>
          <span className="font-mono text-xs font-semibold text-foreground mt-0.5 block">
            #{transaction.period_id}
          </span>
        </div>

        <div>
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Requisition ID
          </span>
          <span className="font-mono text-xs font-semibold text-foreground mt-0.5 block">
            {transaction.requisition_id ? `#${transaction.requisition_id}` : "—"}
          </span>
        </div>

        <div>
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Contract ID
          </span>
          <span className="font-mono text-xs font-semibold text-foreground mt-0.5 block">
            {transaction.contract_id ? `#${transaction.contract_id}` : "—"}
          </span>
        </div>

        <div>
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Revision ID
          </span>
          <span className="font-mono text-xs font-semibold text-foreground mt-0.5 block">
            {transaction.revision_id ? `#${transaction.revision_id}` : "None"}
          </span>
        </div>

        <div>
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Oracle Reference
          </span>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span
              className="font-mono text-xs text-foreground truncate max-w-[110px]"
              title={transaction.oracle_reference || ""}
            >
              {transaction.oracle_reference || "—"}
            </span>
            {transaction.oracle_reference && (
              <button
                type="button"
                onClick={() => copyOracleRef(transaction.oracle_reference)}
                className="cursor-pointer text-muted-foreground hover:text-foreground p-0.5 rounded transition-colors"
                title="Copy reference"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Approval & Audit */}
      <div className="rounded-lg bg-surface-2/40 border border-border/80 p-3.5 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground font-medium">Approved By:</span>
          <span
            className="font-semibold text-foreground truncate max-w-[190px]"
            title={transaction.approved_by}
          >
            {transaction.approved_by_name || transaction.approved_by}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground font-medium">Approved At:</span>
          <span className="font-mono text-foreground">
            {transaction.approved_at}
          </span>
        </div>
      </div>
    </Card>
  );
}
