"use client";

import React, { useState, useEffect, useCallback, useTransition } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import {
  Inbox,
  Clock,
  CheckCircle2,
  FileQuestion,
  Search,
  X,
  RefreshCw,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  HubTabType,
  HubSortType,
  HubGroupBy,
  HubInstancesResponse,
  HubSummaryResponse,
  HubInstanceRow,
  HubGroup,
} from "@/lib/approval/types";
import { getHubInstances, getHubSummary } from "@/lib/approval/api";
import { HubKpiStrip } from "./hub/HubKpiStrip";
import { HubFilterBar, FilterBarValues } from "./hub/HubFilterBar";
import { HubRowCard } from "./hub/HubRowCard";
import { HubGroupCard } from "./hub/HubGroupCard";
import { HubBulkApproveModal } from "./hub/HubBulkApproveModal";
import { HubEmptyState } from "./hub/HubEmptyState";
import { HubPersonaSwitcher, HUB_PERSONAS, PersonaDefinition } from "./hub/HubPersonaSwitcher";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function ApprovalInboxPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Read URL parameters
  const currentTab = (searchParams.get("tab") as HubTabType) || "mine";
  const currentSubjectType = searchParams.get("subjectType") || "ALL";
  const currentStepKey = searchParams.get("stepKey") || "ALL";
  const currentStatus = searchParams.get("status") || "ALL";
  const currentOverdue = searchParams.get("overdue") === "true";
  const currentQ = searchParams.get("q") || "";
  const currentFrom = searchParams.get("from") || "";
  const currentTo = searchParams.get("to") || "";
  const currentGroupBy = (searchParams.get("groupBy") as HubGroupBy) || (currentTab === "mine" || currentTab === "progress" ? "request" : "none");
  const currentSort = (searchParams.get("sort") as HubSortType) || "due";
  const currentPage = parseInt(searchParams.get("page") || "1", 10);

  // Search input state (debounced)
  const [searchInputValue, setSearchInputValue] = useState(currentQ);

  // Data states
  const [listData, setListData] = useState<HubInstancesResponse | null>(null);
  const [summaryData, setSummaryData] = useState<HubSummaryResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Bulk selection state (for mine tab)
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState<boolean>(false);

  // Update URL helper
  const updateUrlParams = useCallback(
    (updates: Record<string, string | null | undefined>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([key, val]) => {
        if (val === null || val === undefined || val === "" || val === "ALL") {
          params.delete(key);
        } else {
          params.set(key, val);
        }
      });
      startTransition(() => {
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      });
    },
    [pathname, router, searchParams],
  );

  // Debounced search sync to URL
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInputValue !== currentQ) {
        updateUrlParams({ q: searchInputValue || null, page: "1" });
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInputValue, currentQ, updateUrlParams]);

  // Sync searchInputValue if URL changes externally
  useEffect(() => {
    setSearchInputValue(currentQ);
  }, [currentQ]);

  // Load Data
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const queryParams = {
        tab: currentTab,
        subjectType: currentSubjectType === "ALL" ? undefined : currentSubjectType,
        stepKey: currentStepKey === "ALL" ? undefined : currentStepKey,
        status: currentStatus === "ALL" ? undefined : currentStatus,
        overdue: currentOverdue ? true : undefined,
        q: currentQ.trim() || undefined,
        from: currentFrom || undefined,
        to: currentTo || undefined,
        groupBy: currentGroupBy,
        sort: currentSort,
        page: currentPage,
        pageSize: 20,
      };

      const isDemo = searchParams.get("demo") === "1";

      if (isDemo) {
        const sampleRows: any[] = [
          {
            instanceId: "inst-101",
            subjectType: "REQUISITION_LINE",
            subjectId: "line-01",
            parent: { type: "REQUISITION", id: "req-101", code: "REQ-2026-0186" },
            title: "REQ-2026-0186 · Software Engineer",
            subtitle: "3 resources · 12 months",
            amountMinor: 1260000000,
            currency: "AED",
            requester: { userId: "user-ahmed", name: "Ahmed Al Suwaidi", orgUnit: "Digital Services" },
            status: "ACTIVE",
            round: 1,
            currentStep: { key: "DEPT_HEAD", label: "Department Head", stage: 2 },
            waitingOn: [
              { userId: "user-layla", name: "Layla Hassan", actingFor: null },
              { userId: "user-khalid", name: "Khalid Mansoor", actingFor: null },
            ],
            submittedAt: new Date(Date.now() - 4 * 86400000).toISOString(),
            dueAt: new Date(Date.now() + 86400000).toISOString(),
            ageDays: 4,
            overdue: false,
            myTask: {
              taskId: "task-001",
              allowedActions: ["APPROVE", "REJECT", "SEND_BACK"],
              actingFor: null,
            },
            link: "/app/requests/req-101",
          },
          {
            instanceId: "inst-102",
            subjectType: "REQUISITION_LINE",
            subjectId: "line-02",
            parent: { type: "REQUISITION", id: "req-101", code: "REQ-2026-0186" },
            title: "REQ-2026-0186 · DevOps Specialist",
            subtitle: "1 resource · 6 months",
            amountMinor: 48000000,
            currency: "AED",
            requester: { userId: "user-ahmed", name: "Ahmed Al Suwaidi", orgUnit: "Digital Services" },
            status: "ACTIVE",
            round: 1,
            currentStep: { key: "DEPT_HEAD", label: "Department Head", stage: 2 },
            waitingOn: [{ userId: "user-layla", name: "Layla Hassan", actingFor: null }],
            submittedAt: new Date(Date.now() - 4 * 86400000).toISOString(),
            dueAt: new Date(Date.now() - 86400000).toISOString(),
            ageDays: 4,
            overdue: true,
            myTask: {
              taskId: "task-002",
              allowedActions: ["APPROVE", "REJECT", "SEND_BACK"],
              actingFor: { userId: "user-layla", name: "Layla Hassan" },
            },
            link: "/app/requests/req-101",
          },
          {
            instanceId: "inst-103",
            subjectType: "REQUISITION_LINE",
            subjectId: "line-03",
            parent: { type: "REQUISITION", id: "req-202", code: "REQ-2026-0204" },
            title: "REQ-2026-0204 · Cloud Infrastructure Architect",
            subtitle: "2 resources · 24 months",
            amountMinor: 240000000,
            currency: "AED",
            requester: { userId: "user-salma", name: "Salma Al Ketbi", orgUnit: "Recruitment Section" },
            status: "ACTIVE",
            round: 1,
            currentStep: { key: "BU_HEAD", label: "BU / VP Head", stage: 3 },
            waitingOn: [{ userId: "user-mariam", name: "Mariam Al Mansoori", actingFor: null }],
            submittedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
            dueAt: new Date(Date.now() + 3 * 86400000).toISOString(),
            ageDays: 2,
            overdue: false,
            myTask: {
              taskId: "task-003",
              allowedActions: ["APPROVE", "REJECT"],
              actingFor: null,
            },
            link: "/app/requests/req-202",
          },
        ];

        let items: any[] = sampleRows;
        if (currentGroupBy === "request") {
          items = [
            {
              parent: { type: "REQUISITION", id: "req-101", code: "REQ-2026-0186" },
              totalLines: 2,
              linesWaitingForMe: 2,
              lines: [sampleRows[0], sampleRows[1]],
            },
            {
              parent: { type: "REQUISITION", id: "req-202", code: "REQ-2026-0204" },
              totalLines: 1,
              linesWaitingForMe: 1,
              lines: [sampleRows[2]],
            },
          ];
        }

        setListData({
          items,
          total: items.length,
          page: 1,
          pageSize: 20,
        });

        setSummaryData({
          counts: { mine: 3, progress: 8, completed: 14, raised: 5 },
          kpis: {
            waitingForMe: 3,
            overdue: 1,
            inProgress: 8,
            approvedThisMonth: 12,
            rejectedThisMonth: 2,
            avgTurnaroundDays: 2.4,
          },
        });
        return;
      }

      const [instances, summary] = await Promise.all([
        getHubInstances(queryParams),
        getHubSummary(queryParams),
      ]);

      setListData(instances);
      setSummaryData(summary);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to load approval instances.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [
    currentTab,
    currentSubjectType,
    currentStepKey,
    currentStatus,
    currentOverdue,
    currentQ,
    currentFrom,
    currentTo,
    currentGroupBy,
    currentSort,
    currentPage,
  ]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Clear selections when tab or filters change
  useEffect(() => {
    setSelectedTaskIds([]);
  }, [currentTab, currentSubjectType, currentStepKey, currentStatus, currentOverdue, currentQ, currentPage]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchData();
  };

  const handleTabChange = (newTab: HubTabType) => {
    // When changing tab, auto-set default group by: "request" for mine/progress, "none" for others
    const defaultGroup = newTab === "mine" || newTab === "progress" ? "request" : "none";
    updateUrlParams({
      tab: newTab,
      page: "1",
      groupBy: defaultGroup,
    });
  };

  const handleFilterChange = (updates: Partial<FilterBarValues>) => {
    const urlUpdates: Record<string, string | null> = {};
    if (updates.subjectType !== undefined) urlUpdates.subjectType = updates.subjectType;
    if (updates.stepKey !== undefined) urlUpdates.stepKey = updates.stepKey;
    if (updates.status !== undefined) urlUpdates.status = updates.status;
    if (updates.overdue !== undefined) urlUpdates.overdue = updates.overdue ? "true" : null;
    if (updates.from !== undefined) urlUpdates.from = updates.from || null;
    if (updates.to !== undefined) urlUpdates.to = updates.to || null;
    if (updates.groupBy !== undefined) urlUpdates.groupBy = updates.groupBy;
    if (updates.sort !== undefined) urlUpdates.sort = updates.sort;
    urlUpdates.page = "1";

    updateUrlParams(urlUpdates);
  };

  const handleResetFilters = () => {
    updateUrlParams({
      subjectType: null,
      stepKey: null,
      status: null,
      overdue: null,
      from: null,
      to: null,
      q: null,
      page: "1",
    });
    setSearchInputValue("");
  };

  // Bulk selection handling: extract rows whether flat or grouped
  const allFlattenedRows: HubInstanceRow[] = (listData?.items || []).flatMap((item: any) => {
    if (item && "lines" in item && Array.isArray(item.lines)) {
      return item.lines;
    }
    return [item];
  });

  const allActionableTasks = allFlattenedRows.filter((item) => Boolean(item?.myTask));
  const allActionableIds = allActionableTasks.map((item) => item.myTask!.taskId);

  const isAllSelected =
    allActionableIds.length > 0 &&
    allActionableIds.every((id) => selectedTaskIds.includes(id));

  const handleToggleSelect = (taskId: string) => {
    setSelectedTaskIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId],
    );
  };

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedTaskIds([]);
    } else {
      setSelectedTaskIds(allActionableIds.slice(0, 25)); // Cap at 25
      if (allActionableIds.length > 25) {
        toast.info("Maximum 25 tasks selected for bulk approval.");
      }
    }
  };

  const selectedItemsList = allFlattenedRows.filter(
    (item) => item?.myTask && selectedTaskIds.includes(item.myTask.taskId),
  );

  const filterValues: FilterBarValues = {
    subjectType: currentSubjectType,
    stepKey: currentStepKey,
    status: currentStatus,
    overdue: currentOverdue,
    from: currentFrom,
    to: currentTo,
    groupBy: currentGroupBy,
    sort: currentSort,
  };

  const isFiltered =
    currentSubjectType !== "ALL" ||
    currentStepKey !== "ALL" ||
    currentStatus !== "ALL" ||
    currentOverdue ||
    Boolean(currentFrom) ||
    Boolean(currentTo) ||
    Boolean(currentQ);

  const totalPages = listData ? Math.ceil(listData.total / (listData.pageSize || 20)) : 1;

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      {/* ─── Top Header (§3.2) ──────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground font-display">
            Approvals
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Review, track, and take action on workflow approvals across departments
          </p>
        </div>

        {/* Global Search + Persona Switcher + Refresh */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Global Search Input */}
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchInputValue}
              onChange={(e) => setSearchInputValue(e.target.value)}
              placeholder="Search code, title, requester..."
              className="h-11 min-h-[44px] pl-9 pr-8 text-xs bg-card border-border shadow-xs"
            />
            {searchInputValue && (
              <button
                type="button"
                onClick={() => setSearchInputValue("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Persona Switcher Dropdown */}
          <HubPersonaSwitcher onPersonaChange={() => fetchData()} />

          {/* Refresh Button */}
          <Button
            variant="outline"
            size="icon"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            className="h-11 min-h-[44px] w-11 border-border bg-card shadow-xs cursor-pointer"
            title="Refresh list"
          >
            <RefreshCw
              className={cn("h-4 w-4 text-muted-foreground", isRefreshing && "animate-spin")}
            />
          </Button>
        </div>
      </div>

      {/* ─── KPI Strip (§3.2) ───────────────────────────────────────────────── */}
      <HubKpiStrip
        kpis={summaryData?.kpis}
        counts={summaryData?.counts}
        activeTab={currentTab}
        overdueOnly={currentOverdue}
        onSelectTab={handleTabChange}
        onToggleOverdue={() => handleFilterChange({ overdue: !currentOverdue })}
        isLoading={isLoading}
      />

      {/* ─── Four Tabs (§3.1) ────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-1">
        {[
          { id: "mine", label: "Needs my action", count: summaryData?.counts.mine },
          { id: "progress", label: "In progress", count: summaryData?.counts.progress },
          { id: "completed", label: "Completed", count: summaryData?.counts.completed },
          { id: "raised", label: "Raised by me", count: summaryData?.counts.raised },
        ].map((tab) => {
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id as HubTabType)}
              className={cn(
                "h-11 min-h-[44px] px-4.5 py-2.5 rounded-t-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer border-b-2",
                isActive
                  ? "border-primary text-primary bg-primary/[0.04] shadow-2xs font-bold"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50",
              )}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count !== null && (
                <span
                  className={cn(
                    "text-[11px] px-2 py-0.5 rounded-full font-bold",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ─── Filter Bar (§3.2) ───────────────────────────────────────────────── */}
      <HubFilterBar
        values={filterValues}
        onChange={handleFilterChange}
        onReset={handleResetFilters}
        activeTab={currentTab}
      />

      {/* ─── Bulk Approve Bar (Needs my action tab) ─────────────────────────── */}
      {currentTab === "mine" && allActionableIds.length > 0 && (
        <div className="flex items-center justify-between gap-4 p-3 rounded-lg bg-card border border-border shadow-xs">
          <div className="flex items-center gap-3">
            <Checkbox
              id="select-all"
              checked={isAllSelected}
              onCheckedChange={handleToggleSelectAll}
              className="h-5 w-5 rounded-md border-border"
            />
            <label
              htmlFor="select-all"
              className="text-xs font-semibold text-foreground cursor-pointer select-none"
            >
              Select all ({allActionableIds.length} actionable)
            </label>

            {selectedTaskIds.length > 0 && (
              <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/20 font-bold">
                {selectedTaskIds.length} selected
              </Badge>
            )}
          </div>

          {selectedTaskIds.length > 0 && (
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedTaskIds([])}
                className="h-10 px-3 text-xs text-muted-foreground hover:text-foreground"
              >
                Clear selection
              </Button>
              <Button
                onClick={() => setIsBulkModalOpen(true)}
                className="h-11 min-h-[44px] px-5 gap-2 text-xs font-semibold bg-primary hover:bg-primary-dark text-primary-foreground shadow-xs cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Approve selected ({selectedTaskIds.length})</span>
              </Button>
            </div>
          )}
        </div>
      )}

      {/* ─── Main List Content ──────────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 min-h-[300px]">
        {isLoading ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-lg" />
            ))}
          </div>
        ) : !listData || (listData.items.length === 0 && (!listData.groups || listData.groups.length === 0)) ? (
          <HubEmptyState
            tab={currentTab}
            isFiltered={isFiltered}
            onResetFilters={handleResetFilters}
            onSwitchTab={handleTabChange}
          />
        ) : currentGroupBy === "request" && listData.items.length > 0 && "lines" in (listData.items[0] as any) ? (
          /* Grouped by Request View */
          (listData.items as unknown as HubGroup[]).map((group, idx) => (
            <HubGroupCard
              key={group.parent.id || group.parent.code || idx}
              group={group}
              selectedTaskIds={selectedTaskIds}
              onToggleSelect={handleToggleSelect}
              showCheckbox={currentTab === "mine"}
            />
          ))
        ) : (
          /* Flat Row Cards View */
          (listData.items as HubInstanceRow[]).map((item, idx) => (
            <HubRowCard
              key={item.instanceId || idx}
              item={item}
              selected={Boolean(item.myTask && selectedTaskIds.includes(item.myTask.taskId))}
              onToggleSelect={handleToggleSelect}
              showCheckbox={currentTab === "mine"}
            />
          ))
        )}
      </div>

      {/* ─── Pagination ─────────────────────────────────────────────────────── */}
      {listData && listData.total > 0 && totalPages > 1 && (
        <div className="flex items-center justify-between gap-4 pt-4 border-t border-border text-xs text-muted-foreground">
          <div>
            Showing <strong className="text-foreground">{(currentPage - 1) * listData.pageSize + 1}</strong> to{" "}
            <strong className="text-foreground">
              {Math.min(currentPage * listData.pageSize, listData.total)}
            </strong>{" "}
            of <strong className="text-foreground">{listData.total}</strong> approvals
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => updateUrlParams({ page: String(currentPage - 1) })}
              disabled={currentPage <= 1 || isLoading}
              className="h-11 min-h-[44px] px-3 gap-1 border-border"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </Button>
            <span className="font-semibold px-2 text-foreground">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => updateUrlParams({ page: String(currentPage + 1) })}
              disabled={currentPage >= totalPages || isLoading}
              className="h-11 min-h-[44px] px-3 gap-1 border-border"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ─── Large Bulk Approve Modal (§3.2) ─────────────────────────────────── */}
      <HubBulkApproveModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        selectedItems={selectedItemsList}
        onSuccess={() => {
          setSelectedTaskIds([]);
          fetchData();
        }}
      />
    </div>
  );
}
