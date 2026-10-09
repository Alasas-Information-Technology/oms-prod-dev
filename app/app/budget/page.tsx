"use client";

import * as React from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { usePageBar } from "@/components/ui/layouts/page-bar-context";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Upload, CalendarCog } from "lucide-react";
import {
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
      <Tabs value={activeTab} onValueChange={handleTabChange} className="gap-5 mt-1">
        {/* Header row: Tabs on the left, Upload budget & Manage period buttons inline on the right */}
        <div className="flex flex-col gap-3 border-b border-border/80 sm:flex-row sm:items-center sm:justify-between">
          <TabsList className="h-auto justify-start gap-6 sm:gap-8 rounded-none border-0 bg-transparent p-0 shadow-none">
            {CONTROL_CENTER_TABS.map((tab) => (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                id={`budget-control-tab-${tab.id}`}
                className="relative flex-none rounded-none border-0 bg-transparent px-1 pb-2.5 pt-1 text-sm font-medium text-muted-foreground shadow-none hover:bg-transparent hover:text-foreground data-[state=active]:border-0 data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-foreground data-[state=active]:shadow-none after:absolute after:inset-x-0 after:-bottom-px after:h-[2.5px] after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity data-[state=active]:after:opacity-100 cursor-pointer"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* Inline Action Buttons: Upload budget (outline) & Manage period (primary) */}
          <div className="flex items-center gap-2.5 sm:ml-auto pb-2">
            <Button
              variant="outline"
              size="sm"
              disabled={isClosed}
              onClick={() => setUploadDialogOpen(true)}
              className="h-9 px-3.5 gap-1.5 text-xs font-semibold rounded-md border-border/70 shadow-2xs transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Upload className="size-3.5 text-muted-foreground" />
              <span>Upload budget</span>
            </Button>

            <Button
              variant="default"
              size="sm"
              onClick={() => setManagePeriodDialogOpen(true)}
              className="h-9 px-3.5 gap-1.5 text-xs font-semibold rounded-md shadow-xs transition-all cursor-pointer"
            >
              <CalendarCog className="size-3.5" />
              <span>Manage period</span>
            </Button>
          </div>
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
