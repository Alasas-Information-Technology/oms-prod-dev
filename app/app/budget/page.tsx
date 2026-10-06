"use client";

import * as React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { PageBarActions, usePageBar } from "@/components/ui/layouts/page-bar-context";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  BudgetHeaderActions,
  BudgetKpiStrip,
  UploadBudgetDialog,
  ManagePeriodDialog,
  PeriodClosedNotice,
} from "@/components/budget";
import {
  BudgetLineTab,
  BudgetRevisionTab,
  BudgetBalanceTab,
} from "@/components/budget/control-center";
import { useBudgetSummary, useBudgetPeriod } from "@/hooks/useBudget";
import { Skeleton } from "@/components/ui/skeleton";
import { GlassBackground } from "@/components/ui/GlassBackground";

type ControlCenterTabId = "budget-line" | "budget-revision" | "budget-balance";

interface ControlCenterTab {
  id: ControlCenterTabId;
  label: string;
  description: string;
}

const CONTROL_CENTER_TABS: ControlCenterTab[] = [
  {
    id: "budget-line",
    label: "Budget Line",
    description: "Manage budget line items, Oracle account strings, and owners.",
  },
  {
    id: "budget-revision",
    label: "Budget Revision",
    description: "Audit budget revisions, reference numbers, and approval workflows.",
  },
  {
    id: "budget-balance",
    label: "Budget Balance",
    description: "Monitor allocated, reserved, locked, consumed, and available funds.",
  },
];

const DEFAULT_TAB: ControlCenterTabId = CONTROL_CENTER_TABS[0].id;

function BudgetControlCenterContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { setCustomCrumbs } = usePageBar();

  // Period Selection State
  const initialPeriod = searchParams.get("period") || "period-fy26";
  const [selectedPeriod, setSelectedPeriod] = React.useState<string>(initialPeriod);

  // Tab State persisted in ?tab= URL param (shareable + back-button safe, matching Budget Master)
  const tabFromUrl = searchParams.get("tab") as ControlCenterTabId | null;
  const activeTab: ControlCenterTabId = CONTROL_CENTER_TABS.some((t) => t.id === tabFromUrl)
    ? (tabFromUrl as ControlCenterTabId)
    : DEFAULT_TAB;

  const handleTabChange = React.useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value === DEFAULT_TAB) params.delete("tab");
      else params.set("tab", value);
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const handlePeriodChange = React.useCallback(
    (newPeriod: string) => {
      setSelectedPeriod(newPeriod);
      const params = new URLSearchParams(searchParams.toString());
      if (newPeriod && newPeriod !== "period-fy26") params.set("period", newPeriod);
      else params.delete("period");
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  // Modal Dialog States
  const [uploadDialogOpen, setUploadDialogOpen] = React.useState(false);
  const [managePeriodDialogOpen, setManagePeriodDialogOpen] = React.useState(false);

  // Active tab label for breadcrumbs
  const activeTabLabel = CONTROL_CENTER_TABS.find((t) => t.id === activeTab)?.label ?? "";

  // Set explicit Page Bar Breadcrumbs on mount (matching Budget Master pattern)
  React.useEffect(() => {
    setCustomCrumbs([
      { label: "Administration", href: "/app/administration" },
      { label: "Budget", href: "/app/budget" },
      { label: "Control Center", href: "/app/budget" },
      { label: activeTabLabel, isCurrent: true },
    ]);
  }, [setCustomCrumbs, activeTabLabel]);

  React.useEffect(() => () => setCustomCrumbs(null), [setCustomCrumbs]);

  // Fetch Scope-Filtered Budget Summary & Governance Data
  const { data: summaryData, isLoading: isSummaryLoading } = useBudgetSummary({
    periodId: selectedPeriod,
  } as any);

  const { data: periodData } = useBudgetPeriod(selectedPeriod);
  const isClosed = periodData ? periodData.status === "CLOSED" : false;
  const periodCode = periodData?.code || "FY 2026";

  return (
    <div className="flex flex-col flex-1 h-full w-full p-6 space-y-5 animate-in fade-in-50 duration-200">
      <GlassBackground />

      {/* ── Page Bar Portal Actions ── */}
      <PageBarActions>
        <BudgetHeaderActions
          selectedPeriod={selectedPeriod}
          onPeriodChange={handlePeriodChange}
          periodData={periodData}
          onOpenUploadDialog={() => setUploadDialogOpen(true)}
          onOpenManagePeriodDialog={() => setManagePeriodDialogOpen(true)}
        />
      </PageBarActions>

      {/* ── Closed Period Notice ── */}
      {isClosed && (
        <PeriodClosedNotice
          periodCode={periodCode}
          onRequestReopen={() => setManagePeriodDialogOpen(true)}
        />
      )}

      {/* ── 1. Compact Executive KPI Strip Cards ── */}
      <BudgetKpiStrip
        summary={summaryData}
        isLoading={isSummaryLoading}
      />

      {/* ── 2. Three Tabs (Budget Line, Budget Revision, Budget Balance) ── */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="gap-5 mt-2">
        {/* Header row: title on the left, underline-style tabs on the right (matching Budget Master structure) */}
        <div className="flex flex-col gap-3 border-b border-border sm:flex-row sm:items-end sm:justify-between">
          <div className="pb-2.5">
            <h1 className="text-lg font-semibold text-foreground">Budget Control Center</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Overview of budget lines, revision audit logs, and period fund balances
            </p>
          </div>

          <TabsList className="h-auto justify-start gap-8 rounded-none border-0 bg-transparent p-0 shadow-none">
            {CONTROL_CENTER_TABS.map((tab) => (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                id={`budget-control-tab-${tab.id}`}
                className="relative flex-none rounded-none border-0 bg-transparent px-1 pb-2.5 pt-1 text-sm font-medium text-muted-foreground shadow-none hover:bg-transparent hover:text-foreground data-[state=active]:border-0 data-[state=active]:bg-transparent data-[state=active]:font-medium data-[state=active]:text-foreground data-[state=active]:shadow-none after:absolute after:inset-x-0 after:-bottom-px after:h-[3px] after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-[state=active]:after:opacity-100"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {/* Tab 1: Budget Line */}
        <TabsContent value="budget-line" className="mt-4">
          <BudgetLineTab />
        </TabsContent>

        {/* Tab 2: Budget Revision */}
        <TabsContent value="budget-revision" className="mt-4">
          <BudgetRevisionTab />
        </TabsContent>

        {/* Tab 3: Budget Balance */}
        <TabsContent value="budget-balance" className="mt-4">
          <BudgetBalanceTab />
        </TabsContent>
      </Tabs>

      {/* ── Dialog Modals ── */}
      <UploadBudgetDialog
        open={uploadDialogOpen}
        onOpenChange={setUploadDialogOpen}
        periodCode={periodCode}
      />

      <ManagePeriodDialog
        open={managePeriodDialogOpen}
        onOpenChange={setManagePeriodDialogOpen}
        periodData={periodData}
        affectedLinesCount={12}
        openRequestsCount={7}
      />
    </div>
  );
}

export default function BudgetControlCenterPage() {
  return (
    <React.Suspense
      fallback={
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-20 rounded-md" />
            ))}
          </div>
          <Skeleton className="h-12 rounded-md" />
          <Skeleton className="h-80 rounded-md" />
        </div>
      }
    >
      <BudgetControlCenterContent />
    </React.Suspense>
  );
}
