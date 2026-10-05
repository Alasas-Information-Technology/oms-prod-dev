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
      <div className="rounded-lg border border-dashed border-border/70 bg-card/40 p-6 flex flex-col items-center justify-center text-center min-h-[300px] sticky top-4">
        <div className="h-9 w-9 rounded-full bg-muted/60 flex items-center justify-center mb-2 text-muted-foreground">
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
    <Card className="rounded-lg border border-border/70 bg-card/80 backdrop-blur-md shadow-xs p-3.5 space-y-3 sticky top-4 animate-in fade-in-50 duration-200">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/50 pb-2.5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">
            Txn #{transaction.txn_id}
          </span>
          <BucketBadge bucket={transaction.bucket} />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {transaction.txn_date}
          </span>
          {onClose && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-6 w-6 p-0 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span className="sr-only">Close</span>
            </Button>
          )}
        </div>
      </div>

      {/* Amount Box */}
      <div className="rounded-md bg-muted/30 border border-border/50 p-2.5 flex items-center justify-between">
        <div>
          <span className="text-xs text-muted-foreground block">Amount</span>
          <div className="text-base font-semibold text-foreground">
            {formatAED(transaction.amount)}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium px-2 py-0.5 rounded bg-background border border-border/50 text-foreground">
            {transaction.txn_type}
          </span>
          <span className="text-xs font-medium px-2 py-0.5 rounded bg-muted text-foreground">
            {transaction.source_doc_type}
          </span>
        </div>
      </div>

      {/* Details Grid */}
      <div className="rounded-md bg-muted/20 border border-border/40 p-2.5 grid grid-cols-2 gap-x-3 gap-y-2.5">
        <div>
          <span className="text-xs text-muted-foreground block">Budget Line ID</span>
          <span className="text-sm font-medium text-foreground">
            #{transaction.budget_line_id}
          </span>
        </div>

        <div>
          <span className="text-xs text-muted-foreground block">Period ID</span>
          <span className="text-sm font-medium text-foreground">
            #{transaction.period_id}
          </span>
        </div>

        <div>
          <span className="text-xs text-muted-foreground block">Requisition ID</span>
          <span className="text-sm font-medium text-foreground">
            {transaction.requisition_id ? `#${transaction.requisition_id}` : "—"}
          </span>
        </div>

        <div>
          <span className="text-xs text-muted-foreground block">Contract ID</span>
          <span className="text-sm font-medium text-foreground">
            {transaction.contract_id ? `#${transaction.contract_id}` : "—"}
          </span>
        </div>

        <div>
          <span className="text-xs text-muted-foreground block">Revision ID</span>
          <span className="text-sm font-medium text-foreground">
            {transaction.revision_id ? `#${transaction.revision_id}` : "None"}
          </span>
        </div>

        <div>
          <span className="text-xs text-muted-foreground block">Oracle Reference</span>
          <div className="flex items-center gap-1">
            <span className="text-sm font-medium text-foreground truncate max-w-[100px]" title={transaction.oracle_reference}>
              {transaction.oracle_reference || "—"}
            </span>
            {transaction.oracle_reference && (
              <button
                type="button"
                onClick={() => copyOracleRef(transaction.oracle_reference)}
                className="cursor-pointer text-muted-foreground hover:text-foreground"
                title="Copy reference"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Approval & Audit */}
      <div className="rounded-md bg-muted/20 border border-border/40 p-2.5 space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Approved By:</span>
          <span
            className="text-sm font-medium text-foreground truncate max-w-[190px]"
            title={transaction.approved_by}
          >
            {transaction.approved_by_name || transaction.approved_by}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Approved At:</span>
          <span className="text-sm text-foreground">
            {transaction.approved_at}
          </span>
        </div>
      </div>
    </Card>
  );
}
