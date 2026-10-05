"use client";

import * as React from "react";
import { usePageBar } from "@/components/ui/layouts/page-bar-context";
import { GlassBackground } from "@/components/ui/GlassBackground";
import {
  TransactionKpisLeft,
  TransactionKpiRight,
  TransactionsTable,
  TransactionDetailPanel,
} from "@/components/budget/transactions";
import { IBudgetTransactionDto } from "@/lib/types/budget-master.types";

// Seed dataset matching [budget].[tbl_Budget_Transactions]
const INITIAL_TRANSACTIONS: IBudgetTransactionDto[] = [
  {
    txn_id: 88452,
    budget_line_id: 1001,
    period_id: 202610,
    revision_id: null,
    requisition_id: 186,
    contract_id: 3001,
    bucket: "LOCKED",
    amount: 271700.0,
    txn_type: "LOCK",
    txn_date: "2026-10-25",
    source_doc_type: "PO",
    approved_by: "3f8a9120-4b5c-4d6e-8f90-123456789abc",
    approved_by_name: "Sarah Jenkins (Finance)",
    approved_at: "2026-10-25 15:20",
    oracle_reference: "OBL-551230",
    created_date: "2026-10-25T15:20:00Z",
  },
  {
    txn_id: 88451,
    budget_line_id: 1001,
    period_id: 202610,
    revision_id: null,
    requisition_id: 186,
    contract_id: null,
    bucket: "RESERVED",
    amount: 271700.0,
    txn_type: "RESERVE",
    txn_date: "2026-10-24",
    source_doc_type: "REQ",
    approved_by: "2e7a8019-3a4b-4c5d-7e89-0123456789ab",
    approved_by_name: "Mark Davies (HOD)",
    approved_at: "2026-10-24 11:45",
    oracle_reference: "OBL-551229",
    created_date: "2026-10-24T11:45:00Z",
  },
  {
    txn_id: 88450,
    budget_line_id: 1002,
    period_id: 202610,
    revision_id: null,
    requisition_id: 175,
    contract_id: 2980,
    bucket: "CONSUMED",
    amount: 425000.0,
    txn_type: "CONSUME",
    txn_date: "2026-10-22",
    source_doc_type: "INVOICE",
    approved_by: "3f8a9120-4b5c-4d6e-8f90-123456789abc",
    approved_by_name: "Sarah Jenkins (Finance)",
    approved_at: "2026-10-22 09:30",
    oracle_reference: "OBL-549810",
    created_date: "2026-10-22T09:30:00Z",
  },
  {
    txn_id: 88449,
    budget_line_id: 1003,
    period_id: 202609,
    revision_id: null,
    requisition_id: null,
    contract_id: null,
    bucket: "BUDGET",
    amount: 1200000.0,
    txn_type: "ALLOCATE",
    txn_date: "2026-10-01",
    source_doc_type: "DIRECT",
    approved_by: "1d6a7018-2a3b-3c4d-6e78-90123456789a",
    approved_by_name: "System Controller",
    approved_at: "2026-10-01 08:00",
    oracle_reference: "OBL-548001",
    created_date: "2026-10-01T08:00:00Z",
  },
  {
    txn_id: 88448,
    budget_line_id: 1001,
    period_id: 202609,
    revision_id: 12,
    requisition_id: null,
    contract_id: null,
    bucket: "BUDGET",
    amount: 500000.0,
    txn_type: "REVISION",
    txn_date: "2026-09-15",
    source_doc_type: "DIRECT",
    approved_by: "3f8a9120-4b5c-4d6e-8f90-123456789abc",
    approved_by_name: "Sarah Jenkins (Finance)",
    approved_at: "2026-09-15 14:10",
    oracle_reference: "OBL-547210",
    created_date: "2026-09-15T14:10:00Z",
  },
  {
    txn_id: 88447,
    budget_line_id: 1004,
    period_id: 202610,
    revision_id: null,
    requisition_id: 190,
    contract_id: 3015,
    bucket: "LOCKED",
    amount: 145000.0,
    txn_type: "LOCK",
    txn_date: "2026-10-26",
    source_doc_type: "PO",
    approved_by: "3f8a9120-4b5c-4d6e-8f90-123456789abc",
    approved_by_name: "Sarah Jenkins (Finance)",
    approved_at: "2026-10-26 16:05",
    oracle_reference: "OBL-551340",
    created_date: "2026-10-26T16:05:00Z",
  },
];

export default function BudgetTransactionsPage() {
  const { setCustomCrumbs } = usePageBar();
  const [transactions] = React.useState<IBudgetTransactionDto[]>(INITIAL_TRANSACTIONS);
  const [selectedTxn, setSelectedTxn] = React.useState<IBudgetTransactionDto | null>(
    INITIAL_TRANSACTIONS[0]
  );

  // Set breadcrumbs on mount
  React.useEffect(() => {
    setCustomCrumbs([
      { label: "Administration", href: "/app/administration" },
      { label: "Budget", href: "/app/budget" },
      { label: "Transactions", isCurrent: true },
    ]);
    return () => setCustomCrumbs(null);
  }, [setCustomCrumbs]);

  // Aggregate KPI summary stats
  const totalVolume = React.useMemo(() => {
    return transactions.reduce((acc, curr) => acc + curr.amount, 0);
  }, [transactions]);

  const lockedAmount = React.useMemo(() => {
    return transactions
      .filter((t) => t.bucket === "LOCKED" || t.bucket === "RESERVED")
      .reduce((acc, curr) => acc + curr.amount, 0);
  }, [transactions]);

  const consumedAmount = React.useMemo(() => {
    return transactions
      .filter((t) => t.bucket === "CONSUMED")
      .reduce((acc, curr) => acc + curr.amount, 0);
  }, [transactions]);

  return (
    <div className="flex flex-col flex-1 h-full w-full p-4 sm:p-5 md:p-6 space-y-3.5 animate-in fade-in-50 duration-200">
      <GlassBackground />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 pb-1 border-b border-border/40">
        <div className="flex flex-wrap items-baseline gap-2">
          <h1 className="text-base font-semibold text-foreground">Budget Transactions</h1>
          <span className="text-xs text-muted-foreground hidden sm:inline">
            Audit ledger of fund allocations, reservations, PO commitments, and consumed actuals
          </span>
        </div>
      </div>

      {/* Main Split Layout: Left Column (3 KPIs + Table) and Right Column (1 KPI + Summary) */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-4 items-start">
        {/* Left Column: 3 KPI Cards + Transactions Table */}
        <div className="min-w-0 space-y-3">
          <TransactionKpisLeft
            totalCount={transactions.length}
            totalVolume={totalVolume}
            lockedAmount={lockedAmount}
          />
          <TransactionsTable
            transactions={transactions}
            selectedTxnId={selectedTxn?.txn_id ?? null}
            onSelectTransaction={(txn) => setSelectedTxn(txn)}
          />
        </div>

        {/* Right Column: 1 KPI Card + Summary Details Panel */}
        <div className="space-y-3">
          <TransactionKpiRight
            consumedAmount={consumedAmount}
          />
          <TransactionDetailPanel
            transaction={selectedTxn}
            onClose={() => setSelectedTxn(null)}
          />
        </div>
      </div>
    </div>
  );
}
