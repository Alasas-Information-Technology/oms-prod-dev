"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams, usePathname } from "next/navigation";
import {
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
} from "@/lib/approval/types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { getHubInstances, getHubSummary } from "@/lib/approval/api";
import { HubKpiStrip } from "./hub/HubKpiStrip";
import { HubFilterBar, FilterBarValues } from "./hub/HubFilterBar";
import { HubRowCard } from "./hub/HubRowCard";
import { HubGroupCard } from "./hub/HubGroupCard";
import { HubBulkApproveModal } from "./hub/HubBulkApproveModal";
import { canBulkApprove } from "./hub/approval-row";
import { HubEmptyState } from "./hub/HubEmptyState";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const tabs = [
  { id: "mine", label: "Needs my action" },
  { id: "progress", label: "In progress" },
  { id: "completed", label: "Completed" },
  { id: "raised", label: "Raised by me" },
] as const;

const demoSummary: HubSummaryResponse = {
  counts: { mine: 3, progress: 8, completed: 14, raised: 5 },
  kpis: {
    waitingForMe: 3,
    overdue: 1,
    inProgress: 8,
    approvedThisMonth: 12,
    rejectedThisMonth: 2,
    avgTurnaroundDays: 2.4,
  },
};

function demoList(groupBy: HubGroupBy): HubInstancesResponse {
  const sampleRows: HubInstanceRow[] = [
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

  const groups = groupBy === "request" ? [sampleRows.slice(0, 2), sampleRows.slice(2)].map(items => ({
    parent: items[0].parent!,
    totalLines: items.length,
    waitingForMe: items.filter(item => item.myTask).length,
    items,
  })) : undefined;
  return { items: sampleRows, groups, total: sampleRows.length, page: 1, pageSize: 20 };
}

export function ApprovalInboxPage() {
  const { user, isLoading: authLoading } = useAuth();
  const client = useQueryClient();
  const pathname = usePathname();
  const searchParams = useSearchParams();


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

  // Bulk selection state (for mine tab)
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [batch, setBatch] = useState<{ reviewerId: string; items: HubInstanceRow[]; anchor: HTMLElement } | null>(null);
  const activeQueueTab = useRef<HTMLButtonElement>(null);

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
      window.history.replaceState(null, "", `${pathname}?${params}`);
    },
    [pathname, searchParams],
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
  const isDemo = process.env.NODE_ENV !== "production" && searchParams.get("demo") === "1";
  const inboxKey = ["approval-inbox", user?.userId, isDemo] as const;
  const enabled = isDemo || Boolean(user?.userId && !authLoading);
  const summary = useQuery({
    queryKey: [...inboxKey, "summary"],
    queryFn: ({ signal }) => isDemo ? demoSummary : getHubSummary(undefined, signal),
    enabled,
    retry: false,
  });
  const list = useQuery({
    queryKey: [...inboxKey, "list", currentTab, currentGroupBy, queryParams] as const,
    queryFn: ({ signal }) => isDemo ? demoList(currentGroupBy) : getHubInstances(queryParams, signal),
    enabled,
    retry: false,
    placeholderData: (previous, query) => {
      const key = query?.queryKey;
      return key && inboxKey.every((value, index) => value === key[index])
        && key[4] === currentTab && key[5] === currentGroupBy ? previous : undefined;
    },
  });
  const listData = list.data;
  const summaryData = summary.data;
  const isLoading = list.isPending;
  const isRefreshing = list.isFetching || summary.isFetching;
  const handleRefresh = () => client.invalidateQueries({ queryKey: inboxKey });

  // Clear selections when tab or filters change
  useEffect(() => {
    setSelectedTaskIds([]);
  }, [currentTab, currentSubjectType, currentStepKey, currentStatus, currentOverdue, currentQ, currentPage, currentFrom, currentTo, currentSort, currentGroupBy, user?.userId]);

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

  const allFlattenedRows = listData?.items ?? [];
  const allActionableTasks = (currentGroupBy === "request" && listData?.groups?.length
    ? listData.groups.flatMap(group => group.items)
    : allFlattenedRows).filter(canBulkApprove);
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

  const selectedItemsList = allActionableTasks.filter(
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

  const queueGrid = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,48rem),1fr))] items-start gap-3";

  return (
    <div className="flex w-full min-w-0 flex-col gap-4 p-4 sm:gap-6 sm:p-6 lg:p-8">
      {/* ─── Top Header (§3.2) ──────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground font-display">
            Approvals
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {summaryData
              ? `${summaryData.counts.mine} ${summaryData.counts.mine === 1 ? "approval needs" : "approvals need"} your decision.`
              : "Review requests waiting for your decision."}
          </p>
        </div>

      </div>

      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_clamp(18rem,18%,26rem)]">
        <section aria-label="Approval queue" className="min-w-0 space-y-4">
      {/* ─── Four Tabs (§3.1) ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 items-center gap-1 border-b border-border pb-1 sm:flex sm:flex-wrap sm:gap-2">
        {tabs.map((tab) => {
          const isActive = currentTab === tab.id;
          const count = summaryData?.counts[tab.id];
          return (
            <button
              key={tab.id}
              type="button"
              ref={isActive ? activeQueueTab : undefined}
              aria-pressed={isActive}
              onClick={() => handleTabChange(tab.id)}
              className={cn(
                "flex min-h-11 min-w-0 items-center gap-1.5 border-b-2 px-2.5 py-2.5 text-xs font-semibold transition-colors sm:gap-2 sm:px-4.5",
                isActive
                  ? "border-primary text-foreground bg-primary/[0.04] shadow-2xs font-bold"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50",
              )}
            >
              {isActive && list.isFetching && <Loader2 aria-hidden="true" className="size-3.5 shrink-0 motion-safe:animate-spin" />}
              <span>{tab.label}</span>
              {count != null && (
                <span
                  className={cn(
                    "shrink-0 rounded-full px-1.5 py-0.5 text-[11px] font-bold sm:px-2",
                    isActive
                      ? "bg-primary text-secondary-foreground dark:text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ─── Filter Bar (§3.2) ───────────────────────────────────────────────── */}
      <div role="group" aria-label="Approval filters and refresh" className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-2.5">
          <div className="relative min-w-0 basis-full sm:basis-48 sm:grow">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              aria-label="Search approvals"
              value={searchInputValue}
              onChange={(e) => setSearchInputValue(e.target.value)}
              placeholder="Search code, title, requester..."
              className="h-9 min-h-0 pl-9 pr-10 text-xs bg-card border-border shadow-xs placeholder:text-muted-foreground"
            />
            {searchInputValue && (
              <button
                aria-label="Clear approval search"
                type="button"
                onClick={() => setSearchInputValue("")}
                className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
      <HubFilterBar
        values={filterValues}
        onChange={handleFilterChange}
        onReset={handleResetFilters}
      />
      <Button variant="ghost" size="sm" aria-label="Refresh approvals" title="Refresh approvals" disabled={!enabled || isRefreshing} onClick={handleRefresh}>
        <RefreshCw className={cn("size-4", isRefreshing && "motion-safe:animate-spin")} />
      </Button>

          </div>

      {/* ─── Bulk Approve Bar (Needs my action tab) ─────────────────────────── */}
      {!isDemo && !list.isPlaceholderData && currentTab === "mine" && allActionableIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 p-3 rounded-lg bg-card border border-border shadow-xs">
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
                Select all ({allActionableIds.length} can be approved)
            </label>

            {selectedTaskIds.length > 0 && (
              <Badge variant="outline" className="text-xs bg-primary/10 text-foreground border-primary/20 font-bold">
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
                onClick={(event) => user?.userId && setBatch({
                  reviewerId: user.userId,
                  items: selectedItemsList,
                  anchor: event.currentTarget,
                })}
                disabled={selectedItemsList.length === 0}
                className="h-11 min-h-[44px] px-5 gap-2 text-xs font-semibold bg-primary hover:bg-primary-dark text-secondary-foreground dark:text-primary-foreground shadow-xs cursor-pointer"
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
        <div role="status" className="text-xs text-muted-foreground">
          {(isLoading || list.isFetching) && `${isLoading ? "Loading" : "Updating"} ${tabs.find(tab => tab.id === currentTab)?.label ?? "approvals"}…`}
        </div>
        {list.isError && <p role="alert">Could not refresh approvals. Use Refresh to retry.</p>}
        {isLoading ? (
          <div className={queueGrid}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-lg" />
            ))}
          </div>
        ) : list.isError && !listData ? null : !listData || (listData.items.length === 0 && (!listData.groups || listData.groups.length === 0)) ? (
          <HubEmptyState
            tab={currentTab}
            isFiltered={isFiltered}
            onResetFilters={handleResetFilters}
            onSwitchTab={handleTabChange}
          />
        ) : (
          <div className={queueGrid}>
            {currentGroupBy === "request" && listData.groups?.length ? (
              listData.groups.map((group, idx) => (
                <HubGroupCard
                  key={group.parent.id || group.parent.code || idx}
                  group={group}
                  selectedTaskIds={selectedTaskIds}
                  onToggleSelect={handleToggleSelect}
                  showCheckbox={!isDemo && !list.isPlaceholderData && currentTab === "mine"}
                />
              ))
            ) : (
              listData.items.map((item, idx) => (
                <HubRowCard
                  key={item.instanceId || idx}
                  item={item}
                  selected={Boolean(item.myTask && selectedTaskIds.includes(item.myTask.taskId))}
                  onToggleSelect={handleToggleSelect}
                  showCheckbox={!isDemo && !list.isPlaceholderData && currentTab === "mine"}
                />
              ))
            )}
          </div>
        )}
      </div>

      {/* ─── Pagination ─────────────────────────────────────────────────────── */}
      {!list.isPlaceholderData && listData && listData.total > 0 && totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-border text-xs text-muted-foreground">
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

        </section>
        <aside aria-label="Approval summary" className="min-w-0 xl:sticky xl:top-5">
      {summary.isError && <p role="alert">Could not refresh the approval summary. Use Refresh to retry.</p>}
      <HubKpiStrip
        kpis={summaryData?.kpis}
        counts={summaryData?.counts}
        isLoading={summary.isPending}
      />

        </aside>
      </div>

      {/* ─── Large Bulk Approve Modal (§3.2) ─────────────────────────────────── */}
      {batch && batch.reviewerId === user?.userId && (
        <HubBulkApproveModal
          anchor={batch.anchor}
          onClose={() => setBatch(null)}
          onRestoreFocus={() => activeQueueTab.current?.focus({ preventScroll: true })}
          selectedItems={batch.items}
          onResults={() => {
            setSelectedTaskIds([]);
            void handleRefresh();
          }}
        />
      )}
    </div>
  );
}
