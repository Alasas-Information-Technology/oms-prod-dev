"use client";

import * as React from "react";
import { usePageBar } from "@/components/ui/layouts/page-bar-context";
import {
  TransactionKpiStrip,
  TransactionsTable,
  TransactionDetailPanel,
} from "@/components/budget/transactions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Building2, Briefcase, Layers, RotateCcw } from "lucide-react";
import { IBudgetTransactionDto } from "@/lib/types/budget-master.types";
import { cn } from "@/lib/utils";

// Dummy datasets for Organization, Department, Section hierarchy
const ORGANIZATIONS = [
  { value: "ALL", label: "ALL" },
  { value: "DAFZA", label: "DAFZA" },
  { value: "DSOA", label: "DSOA" },
  { value: "DCC", label: "DCC" },
];

const DEPARTMENTS = [
  { value: "ALL", label: "ALL" },
  { value: "FINANCE", label: "Finance & Accounts" },
  { value: "IT", label: "Information Technology" },
  { value: "OPERATIONS", label: "Operations" },
  { value: "HR", label: "Human Resources" },
  { value: "PROCUREMENT", label: "Procurement" },
];

const SECTIONS = [
  { value: "ALL", label: "ALL" },
  { value: "BUDGET_PLANNING", label: "Budget & Planning" },
  { value: "INFRA_CLOUD", label: "Cloud & Infrastructure" },
  { value: "SOFTWARE_ENG", label: "Software Engineering" },
  { value: "VENDOR_MGMT", label: "Vendor Management" },
  { value: "PAYROLL", label: "Payroll & Accounts Payable" },
];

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
  const [isSummaryOpen, setIsSummaryOpen] = React.useState<boolean>(true);

  // Hierarchy filter state: Organization, Department, Section
  const [selectedOrg, setSelectedOrg] = React.useState("ALL");
  const [selectedDept, setSelectedDept] = React.useState("ALL");
  const [selectedSection, setSelectedSection] = React.useState("ALL");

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
    <div
      className="flex flex-col flex-1 min-h-[calc(100vh-4rem)] h-full w-full p-5 sm:p-6 space-y-5 animate-in fade-in-50 duration-200 font-[family-name:var(--font-ui)] [&_*]:!font-[family-name:var(--font-ui)]"
      style={{ fontFamily: "var(--font-ui), 'Google Sans Flex', sans-serif" }}
    >
      {/* Header with Title and Hierarchy Dropdown Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5 border-b border-border/80 pb-3">
        <div className="flex flex-col gap-0.5 min-w-0">
          <h1 className="text-lg font-bold tracking-tight text-foreground !font-[family-name:var(--font-ui)]">
            Budget Transactions
          </h1>
          <p className="text-xs text-muted-foreground">
            Audit ledger of fund allocations, reservations, PO commitments, and consumed actuals
          </p>
        </div>

        {/* Marked Area: Organization, Department, Section Dropdowns */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {/* Organization */}
          <div className="flex items-center">
            <Select value={selectedOrg} onValueChange={setSelectedOrg}>
              <SelectTrigger
                className="h-10 min-h-0 min-w-[155px] sm:min-w-[175px] text-xs sm:text-sm bg-card border-border/90 shadow-2xs rounded-lg font-medium hover:border-primary/50 hover:bg-muted/30 transition-all px-3 cursor-pointer"
                title="Select Organization"
              >
                <div className="flex items-center gap-2 truncate">
                  <span className="p-1 rounded-md bg-teal-500/10 text-teal-600 dark:text-teal-400 shrink-0">
                    <Building2 className="size-4" />
                  </span>
                  <span className="text-muted-foreground text-xs font-semibold">Org:</span>
                  <SelectValue placeholder="Organization" />
                </div>
              </SelectTrigger>
              <SelectContent align="end" className="min-w-[175px]">
                {ORGANIZATIONS.map((org) => (
                  <SelectItem key={org.value} value={org.value} className="cursor-pointer text-xs sm:text-sm py-2">
                    {org.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Department */}
          <div className="flex items-center">
            <Select value={selectedDept} onValueChange={setSelectedDept}>
              <SelectTrigger
                className="h-10 min-h-0 min-w-[190px] sm:min-w-[225px] text-xs sm:text-sm bg-card border-border/90 shadow-2xs rounded-lg font-medium hover:border-primary/50 hover:bg-muted/30 transition-all px-3 cursor-pointer"
                title="Select Department"
              >
                <div className="flex items-center gap-2 truncate">
                  <span className="p-1 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0">
                    <Briefcase className="size-4" />
                  </span>
                  <span className="text-muted-foreground text-xs font-semibold">Dept:</span>
                  <SelectValue placeholder="Department" />
                </div>
              </SelectTrigger>
              <SelectContent align="end" className="min-w-[225px]">
                {DEPARTMENTS.map((dept) => (
                  <SelectItem key={dept.value} value={dept.value} className="cursor-pointer text-xs sm:text-sm py-2">
                    {dept.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Section */}
          <div className="flex items-center">
            <Select value={selectedSection} onValueChange={setSelectedSection}>
              <SelectTrigger
                className="h-10 min-h-0 min-w-[190px] sm:min-w-[225px] text-xs sm:text-sm bg-card border-border/90 shadow-2xs rounded-lg font-medium hover:border-primary/50 hover:bg-muted/30 transition-all px-3 cursor-pointer"
                title="Select Section"
              >
                <div className="flex items-center gap-2 truncate">
                  <span className="p-1 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
                    <Layers className="size-4" />
                  </span>
                  <span className="text-muted-foreground text-xs font-semibold">Section:</span>
                  <SelectValue placeholder="Section" />
                </div>
              </SelectTrigger>
              <SelectContent align="end" className="min-w-[225px]">
                {SECTIONS.map((sec) => (
                  <SelectItem key={sec.value} value={sec.value} className="cursor-pointer text-xs sm:text-sm py-2">
                    {sec.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Quick Reset Button if any filter is active */}
          {(selectedOrg !== "ALL" || selectedDept !== "ALL" || selectedSection !== "ALL") && (
            <button
              type="button"
              onClick={() => {
                setSelectedOrg("ALL");
                setSelectedDept("ALL");
                setSelectedSection("ALL");
              }}
              className="h-10 px-3 rounded-lg border border-border/80 bg-card hover:bg-muted text-xs font-medium text-muted-foreground hover:text-foreground flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
              title="Reset filters"
            >
              <RotateCcw className="size-3.5" />
              <span className="text-xs font-semibold hidden sm:inline">Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards Strip */}
      <TransactionKpiStrip
        totalCount={transactions.length}
        totalVolume={totalVolume}
        lockedAmount={lockedAmount}
        consumedAmount={consumedAmount}
      />

      {/* Main Content Area: Smoothly expanding/collapsing Table and Summary Panel */}
      <div className="flex flex-col xl:flex-row w-full flex-1 min-h-0 items-stretch">
        {/* Left: Transactions Table (expands smoothly to 100% when summary is closed) */}
        <div className="flex-1 min-w-0 w-full flex flex-col h-full min-h-0 transition-all duration-300 ease-in-out">
          <TransactionsTable
            transactions={transactions}
            selectedTxnId={isSummaryOpen ? selectedTxn?.txn_id ?? null : null}
            onSelectTransaction={(txn) => {
              setSelectedTxn(txn);
              setIsSummaryOpen(true);
            }}
          />
        </div>

        {/* Right: Summary Details Panel (smoothly collapses/expands with drawer animation) */}
        <div
          className={cn(
            "transition-all duration-300 ease-in-out overflow-hidden shrink-0",
            isSummaryOpen
              ? "w-full xl:w-[380px] mt-6 xl:mt-0 xl:ml-6 opacity-100 max-h-[1600px] xl:max-h-full xl:h-full pointer-events-auto"
              : "w-0 xl:w-0 mt-0 xl:ml-0 opacity-0 max-h-0 pointer-events-none"
          )}
        >
          <div className="w-full xl:w-[380px] h-full overflow-y-auto">
            <TransactionDetailPanel
              transaction={selectedTxn}
              onClose={() => setIsSummaryOpen(false)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
