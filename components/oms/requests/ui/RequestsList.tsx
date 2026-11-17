"use client";

import { Amount } from "@/components/budget/Amount";
import styles from "@/components/oms/salary-grade/SalaryGrade.module.css";
import { DataTable, type ColumnDef } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import {
  HaloTabs,
  HaloTabsIndicator,
  HaloTabsList,
  HaloTabsTrigger,
} from "@/components/ui/halo-tabs";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  requestsApi,
  type RequisitionListItemDto,
} from "@/lib/requisition/requests-api";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ChevronRight,
  FileStack,
  FileText,
  FilterX,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { RequisitionDraftsDialog } from "./RequisitionDraftsDialog";
import { RequestsKpiCards } from "./RequestsKpiCards";
import { RequisitionSummaryPane } from "./RequisitionSummaryPane";
import { NextActionButton } from "@/components/approval/NextActionButton";

export interface RequestsListProps {
  requests?: any[];
  personaRole?: string;
  personaId?: string;
  initialFilter?: "all" | "mine";
  isLoading?: boolean;
}

type TabType = "approved" | "inProcess" | "rejected" | "requireAction";
type LensType = "requisitions" | "budget" | "resources" | "salary";

const TABS = [
  {
    label: "Approved",
    value: "approved",
  },
  {
    label: "In Process",
    value: "inProcess",
  },
  {
    label: "Rejected",
    value: "rejected",
  },
  {
    label: "Require further action",
    value: "requireAction",
  },
];

export function RequestsList({
  personaRole = "REQUESTOR",
  personaId = "usr-omar",
  initialFilter = "all",
}: RequestsListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Read initial values from URL query parameters
  const rawTab = searchParams.get("tab");
  let resolvedInitialTab: TabType = "inProcess";
  if (rawTab === "approved") resolvedInitialTab = "approved";
  else if (rawTab === "rejected") resolvedInitialTab = "rejected";
  else if (rawTab === "requireAction" || rawTab === "needs-my-action" || rawTab === "waiting")
    resolvedInitialTab = "requireAction";
  else resolvedInitialTab = "inProcess";

  const initialSearch = searchParams.get("q") || "";
  const initialOrg = searchParams.get("org") || "all";
  const initialDept = searchParams.get("dept") || "all";
  const initialSec = searchParams.get("sec") || "all";
  const initialRoute = searchParams.get("route") || "all";
  const initialLens = (searchParams.get("lens") as LensType | null) || null;
  const initialSelectedId = searchParams.get("selected") || null;
  const queryScope = searchParams.get("scope");
  const activeScope: "all" | "mine" =
    queryScope === "mine" ? "mine" : queryScope === "all" ? "all" : initialFilter;

  const [tab, setTab] = useState<TabType>(resolvedInitialTab);
  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [orgId, setOrgId] = useState<string>(initialOrg);
  const [deptId, setDeptId] = useState<string>(initialDept);
  const [sectionId, setSectionId] = useState<string>(initialSec);
  const [routeFilter, setRouteFilter] = useState<string>(initialRoute);
  const [lens, setLens] = useState<LensType | null>(initialLens);
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId);
  const [isSummaryOpen, setIsSummaryOpen] = useState(Boolean(initialSelectedId));
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);
  const [draftManagementOpen, setDraftManagementOpen] = useState(false);

  // Debounce search input for snappy typing and efficient queries
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const isMineOnly = activeScope === "mine";

  // Scope filter authorization
  const isScopeFilterEnabled = useMemo(() => {
    return (
      personaRole === "Admin" ||
      personaRole === "ADMIN" ||
      personaRole === "Global HR Manager" ||
      personaRole === "GLOBAL_HR_MANAGER" ||
      personaId === "usr-deepak" ||
      personaId === "usr-admin"
    );
  }, [personaRole, personaId]);

  // URL state synchronization
  useEffect(() => {
    const params = new URLSearchParams();
    if (tab !== "inProcess") params.set("tab", tab);
    if (debouncedSearch.trim()) params.set("q", debouncedSearch.trim());
    if (orgId !== "all") params.set("org", orgId);
    if (deptId !== "all") params.set("dept", deptId);
    if (sectionId !== "all") params.set("sec", sectionId);
    if (routeFilter !== "all") params.set("route", routeFilter);
    if (lens) params.set("lens", lens);
    if (selectedId && isSummaryOpen) params.set("selected", selectedId);

    const query = params.toString();
    const newUrl = query ? `?${query}` : window.location.pathname;
    window.history.replaceState(null, "", newUrl);
  }, [tab, debouncedSearch, orgId, deptId, sectionId, routeFilter, lens, selectedId, isSummaryOpen]);

  // Handle ESC key to close sheet or deselect
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMobileSheetOpen(false);
        setIsSummaryOpen(false);
        setSelectedId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // ── React Query: Live Data Only (namespaced: requisition-*-api) ──

  // 1. Live Requisition Listing
  const listQuery = useQuery({
    queryKey: [
      "requisition-list-api",
      activeScope,
      tab,
      orgId,
      deptId,
      sectionId,
      debouncedSearch,
      lens,
      routeFilter,
    ],
    queryFn: () =>
      requestsApi.list({
        scope: activeScope,
        tab,
        organizationId: orgId,
        departmentId: deptId,
        sectionId: sectionId,
        q: debouncedSearch,
        route: routeFilter !== "all" ? routeFilter : undefined,
        lens:
          lens === "budget"
            ? "consumed"
            : lens === "resources"
              ? "resources"
              : lens === "salary"
                ? "salary"
                : undefined,
      }),
    staleTime: 15000,
  });

  // 2. Live Summary for Selected Row
  const summaryQuery = useQuery({
    queryKey: ["requisition-summary-api", selectedId],
    queryFn: () => requestsApi.summary(selectedId!),
    enabled: Boolean(selectedId && isSummaryOpen),
    staleTime: 30000,
  });

  // 3. Live Org Units for filters
  const orgsQuery = useQuery({
    queryKey: ["requisition-org-units-api", "ORGANIZATION"],
    queryFn: () => requestsApi.orgUnits("ORGANIZATION"),
    staleTime: 60000,
  });

  const deptsQuery = useQuery({
    queryKey: ["requisition-org-units-api", "DEPARTMENT", orgId],
    queryFn: () =>
      requestsApi.orgUnits(
        "DEPARTMENT",
        orgId !== "all" && orgId !== "your-scope" ? orgId : undefined
      ),
    enabled: Boolean(orgId && orgId !== "all" && orgId !== "your-scope"),
    staleTime: 60000,
  });

  const sectionsQuery = useQuery({
    queryKey: ["requisition-org-units-api", "SECTION", deptId],
    queryFn: () =>
      requestsApi.orgUnits(
        "SECTION",
        deptId !== "all" && deptId !== "your-scope" ? deptId : undefined
      ),
    enabled: Boolean(deptId && deptId !== "all" && deptId !== "your-scope"),
    staleTime: 60000,
  });

  const items = listQuery.data?.items || [];
  const tabCounts = listQuery.data?.tabs || {
    approved: 0,
    inProcess: 0,
    rejected: 0,
    requireAction: 0,
  };
  const kpis = listQuery.data?.kpis || {
    requisitions: { count: 0, overBudget: null },
    budgetConsumed: { amount: 0, requested: 0 },
    resources: { requested: 0, filled: 0 },
    averageSalary: { amount: 0, per: "MONTH" as const },
  };

  const scopeMetadata = listQuery.data?.scope;
  const isOrgDisabled = !isScopeFilterEnabled || scopeMetadata?.organizationFixed;
  const isDeptDisabled = !isScopeFilterEnabled || scopeMetadata?.departmentFixed;
  const isSecDisabled = !isScopeFilterEnabled || scopeMetadata?.sectionFixed;

  const orgOptions = orgsQuery.data || [];
  const deptOptions = deptsQuery.data || [];
  const secOptions = sectionsQuery.data || [];

  // Keep selectedId valid when summary pane is open
  useEffect(() => {
    if (!isSummaryOpen) return;
    if (items.length > 0) {
      const exists = items.some((r) => r.id === selectedId);
      if (!exists) {
        setSelectedId(items[0].id);
      }
    } else {
      setSelectedId(null);
    }
  }, [isSummaryOpen, items, selectedId]);

  // Handle row selection
  const handleRowSelect = useCallback(
    (row: RequisitionListItemDto) => {
      if (row.isDraft || row.allowedActions?.includes("EDIT_DRAFT")) {
        const path = isMineOnly
          ? `/app/requests/mine/new?draft=${row.id}`
          : `/app/requests/new?draft=${row.id}`;
        router.push(path);
        return;
      }
      setSelectedId(row.id);
      setIsSummaryOpen(true);
      setIsMobileSheetOpen(true);
    },
    [isMineOnly, router]
  );

  const handleClearFilters = useCallback(() => {
    setSearch("");
    setDebouncedSearch("");
    setOrgId("all");
    setDeptId("all");
    setSectionId("all");
    setRouteFilter("all");
    setLens(null);
  }, []);

  // Table columns: Essential live data matching Employee Directory standard
  const columns: ColumnDef<RequisitionListItemDto>[] = [
    {
      key: "requestNo",
      header: "Request ID",
      width: "12%",
      render: (_, record) => (
        <span className="whitespace-nowrap font-mono text-xs font-semibold text-[#252d55] dark:text-blue-400">
          {record.requestNo}
        </span>
      ),
    },
    {
      key: "request",
      header: "Requisition Title",
      width: "24%",
      render: (_, record) => {
        const title = record.title || "Untitled Request";
        const deptName = record.department?.name || "Digital Security";

        return (
          <div className="flex items-center gap-2.5 min-w-[170px]">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#e5ecff] text-[11px] font-bold text-[#38518b] dark:bg-blue-950/60 dark:text-blue-300">
              <FileText className="size-4" />
            </span>
            <div className="min-w-0 max-w-[240px]">
              <p className="truncate text-xs font-semibold text-[#252d55] dark:text-slate-100" title={title}>
                {title}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {deptName}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: "route",
      header: "Route",
      width: "12%",
      render: (_, record) => {
        if (!record.routeCode) {
          return (
            <span
              data-testid="route-chip-empty"
              className="inline-flex items-center text-xs text-muted-foreground"
            >
              —
            </span>
          );
        }
        return (
          <span
            data-testid="route-chip"
            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 whitespace-nowrap"
          >
            Route {record.routeCode}
            {record.routeName ? ` · ${record.routeName}` : ""}
          </span>
        );
      },
    },
    {
      key: "funding",
      header: "Funding",
      width: "10%",
      render: (_, record) => {
        const text = record.fundingType || record.fundingClass;
        if (!text) {
          return <span className="text-xs text-muted-foreground">—</span>;
        }
        return (
          <span
            data-testid="funding-type-chip"
            className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 capitalize whitespace-nowrap"
          >
            {text.toLowerCase().replace(/_/g, " ")}
          </span>
        );
      },
    },
    {
      key: "positions",
      header: "Positions",
      width: "10%",
      render: (_, record) => {
        const requested = record.resources?.requested ?? 1;
        return (
          <div className="flex items-center gap-1.5 text-left py-0.5">
            <span className="text-xs text-slate-600 dark:text-slate-300">
              <strong className="font-semibold text-[#252d55] dark:text-slate-100 tabular-nums">{requested}</strong>{" "}
              {requested === 1 ? "position" : "positions"}
            </span>
          </div>
        );
      },
    },
    {
      key: "amount",
      header: "Amount",
      width: "12%",
      render: (_, record) => {
        return (
          <div className="flex items-center gap-2 text-left py-0.5">
            <Amount
              value={record.amount}
              className="text-xs font-semibold text-[#252d55] dark:text-slate-100 tabular-nums whitespace-nowrap"
            />
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      width: "16%",
      render: (_, record) => {
        let chipLabel = "In Process";
        let pillStyle = "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:ring-blue-800";
        let dotStyle = "bg-blue-500";

        if (record.isDraft || record.status?.code === "DRAFT") {
          chipLabel = "Draft";
          pillStyle = "bg-slate-50 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700";
          dotStyle = "bg-slate-400";
        } else {
          chipLabel = record.status?.label || "In Process";
          const tabCode = record.status?.tab || "IN_PROCESS";
          if (tabCode === "APPROVED" || record.status?.code === "LIVE") {
            pillStyle = "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800";
            dotStyle = "bg-emerald-500";
          } else if (tabCode === "REJECTED" || record.status?.code === "DECLINED") {
            pillStyle = "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-800";
            dotStyle = "bg-rose-500";
          } else if (tabCode === "REQUIRE_ACTION" || record.status?.code === "SENT_BACK") {
            pillStyle = "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800";
            dotStyle = "bg-amber-500";
          }
        }

        const isOverruled =
          record.adviceDecision === "OVERRIDDEN" ||
          record.adviceDecision === "OVERRULED";

        return (
          <div className="flex flex-wrap items-center gap-1.5 text-left py-0.5">
            <span
              data-testid="status-chip"
              className={cn(
                "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
                pillStyle
              )}
            >
              <span className={cn("size-1.5 rounded-full shrink-0", dotStyle)} />
              <span>{chipLabel}</span>
            </span>

            {isOverruled ? (
              <span
                data-testid="advice-overruled-mark"
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 ring-1 ring-inset ring-amber-300 dark:ring-amber-800 whitespace-nowrap"
                title="Advice overruled by manager"
              >
                Overruled
              </span>
            ) : record.fitPct !== null && record.fitPct !== undefined ? (
              <span
                data-testid="advice-fit-mark"
                className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 ring-1 ring-inset ring-blue-300 dark:ring-blue-800 whitespace-nowrap"
                title={`${record.fitPct}% fit`}
              >
                {record.fitPct}% fit
              </span>
            ) : null}
          </div>
        );
      },
    },
    {
      key: "action",
      header: "Action",
      width: "12%",
      render: (_, record) => {
        return (
          <div className="text-left py-0.5" onClick={(e) => e.stopPropagation()}>
            {record.nextAction ? (
              <NextActionButton
                action={record.nextAction}
                size="sm"
                className="whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1 text-[11px] font-semibold text-[#34416f] dark:text-slate-200 hover:border-blue-200 hover:bg-blue-50 dark:hover:bg-slate-700 shadow-2xs transition-colors h-8 min-h-[32px]"
              />
            ) : (
              <button
                type="button"
                onClick={() => router.push(`/app/requests/${record.id}`)}
                className="whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-[11px] font-semibold text-[#34416f] dark:text-slate-200 hover:border-blue-200 hover:bg-blue-50 dark:hover:bg-slate-700 shadow-2xs transition-colors"
              >
                View Details
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className={`${styles.workspace} min-h-full bg-card dark:bg-background flex flex-col`}>
      {/* Scope Bar */}


      <div className="sticky top-0 z-20 w-full border-b border-border/80 bg-background/95 backdrop-blur-md shadow-2xs">
        <div className="mx-auto flex w-full max-w-[1680px] items-center justify-between px-4 sm:px-6 lg:px-8 py-2">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 w-full">
            {/* Organization */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground hidden sm:inline">
                Organization
              </span>
              <Select
                value={isOrgDisabled ? "your-scope" : orgId}
                onValueChange={(val) => {
                  setOrgId(val);
                  setDeptId("all");
                  setSectionId("all");
                }}
                disabled={isOrgDisabled}
              >
                <SelectTrigger
                  size="sm"
                  className="h-8 min-h-[32px] w-[140px] sm:w-[160px] py-1 px-2.5 text-xs font-medium bg-card border-border/80"
                  aria-label="Organization scope"
                >
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  {isOrgDisabled && (
                    <SelectItem value="your-scope" disabled>
                      Your scope
                    </SelectItem>
                  )}
                  <SelectItem value="all">All</SelectItem>
                  {orgOptions.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Department */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground hidden sm:inline">
                Department
              </span>
              <Select
                value={isDeptDisabled ? "your-scope" : deptId}
                onValueChange={(val) => {
                  setDeptId(val);
                  setSectionId("all");
                }}
                disabled={isDeptDisabled}
              >
                <SelectTrigger
                  size="sm"
                  className="h-8 min-h-[32px] w-[150px] sm:w-[170px] py-1 px-2.5 text-xs font-medium bg-card border-border/80"
                  aria-label="Department scope"
                >
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  {isDeptDisabled && (
                    <SelectItem value="your-scope" disabled>
                      Your scope
                    </SelectItem>
                  )}
                  <SelectItem value="all">All</SelectItem>
                  {deptOptions.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Section */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground hidden sm:inline">
                Section
              </span>
              <Select
                value={isSecDisabled ? "your-scope" : sectionId}
                onValueChange={setSectionId}
                disabled={isSecDisabled}
              >
                <SelectTrigger
                  size="sm"
                  className="h-8 min-h-[32px] w-[140px] sm:w-[160px] py-1 px-2.5 text-xs font-medium bg-card border-border/80"
                  aria-label="Section scope"
                >
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  {isSecDisabled && (
                    <SelectItem value="your-scope" disabled>
                      Your scope
                    </SelectItem>
                  )}
                  <SelectItem value="all">All</SelectItem>
                  {secOptions.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Route */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground hidden sm:inline">
                Route
              </span>
              <Select
                value={routeFilter}
                onValueChange={(val) => setRouteFilter(val)}
              >
                <SelectTrigger
                  size="sm"
                  className="h-8 min-h-[32px] w-[140px] sm:w-[160px] py-1 px-2.5 text-xs font-medium bg-card border-border/80"
                  aria-label="Route filter"
                  data-testid="route-filter-select"
                >
                  <SelectValue placeholder="All routes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All routes</SelectItem>
                  <SelectItem value="F">Route F · Direct hire</SelectItem>
                  <SelectItem value="L">Route L · Agency temp</SelectItem>
                  <SelectItem value="E">Route E · Contractor</SelectItem>
                  <SelectItem value="X">Route X · Statement of work</SelectItem>
                  <SelectItem value="I">Route I · Interim</SelectItem>
                  <SelectItem value="S">Route S · Secondment</SelectItem>
                  <SelectItem value="AI">Route AI · AI digital worker</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Reset scope */}
            {(orgId !== "all" || deptId !== "all" || sectionId !== "all" || routeFilter !== "all") && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setOrgId("all");
                  setDeptId("all");
                  setSectionId("all");
                  setRouteFilter("all");
                }}
                className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
              >
                Reset scope
              </Button>
            )}

            <div className="flex flex-1" />

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDraftManagementOpen(true)}
              className="h-9 px-3 text-xs font-semibold border-border/80 text-foreground hover:bg-muted/60 cursor-pointer flex items-center gap-1.5"
            >
              <FileStack className="size-4 text-primary" />
              <span>Drafts</span>
            </Button>

            <Button
              type="button"
              effect="expandIcon"
              icon={Plus}
              iconPlacement="left"
              onClick={() =>
                router.push(isMineOnly ? "/app/requests/mine/new" : "/app/requests/new")
              }
            >
              Add New Requisition
            </Button>
          </div>
        </div>
      </div>

      {/* Main Workspace Body */}
      <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-6 p-4 md:p-6 lg:p-8 flex-1">
        {/* KPI Cards: Connected directly to API KPIs */}
        <RequestsKpiCards
          kpis={kpis}
          lens={lens}
          onLensChange={(value) => setLens(value)}
        />

        {/* Filter and Search Bar matching Employee Directory standard */}
        <section
          aria-label="Requisition filters"
          className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 shadow-[0_4px_0_rgba(30,41,75,.03),0_12px_26px_rgba(30,41,75,.06)] dark:border-slate-800 dark:bg-card"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 overflow-hidden">
            <HaloTabs
              className="w-full! mt-0.5"
              value={tab}
              onValueChange={(value) => {
                if (
                  typeof value === "string" &&
                  ["approved", "inProcess", "rejected", "requireAction"].includes(value)
                ) {
                  setTab(value as TabType);
                  setSearch("");
                  setDebouncedSearch("");
                }
              }}
            >
              <HaloTabsList variant="underline" className="border-none!">
                {TABS.map((item, index) => {
                  const count = tabCounts[item.value as keyof typeof tabCounts] ?? 0;
                  return (
                    <HaloTabsTrigger
                      className="cursor-pointer text-xs sm:text-sm font-semibold text-[#252d55] dark:text-slate-200"
                      value={item.value}
                      key={index}
                      onClick={() => setTab(item.value as TabType)}
                    >
                      {item.label}
                      <span className="text-muted-foreground font-normal ml-0.5">
                        ({count})
                      </span>
                    </HaloTabsTrigger>
                  );
                })}
                <HaloTabsIndicator variant="underline" className="bottom-[-3]" />
              </HaloTabsList>
            </HaloTabs>

            {/* Search on right */}
            <div className="relative min-w-0 sm:max-w-xs w-full">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                aria-label="Search Requests"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search requests..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-9 text-xs text-[#252d55] outline-none transition-colors focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-blue-400"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Transactions Table and Summary Pane */}
        <section
          aria-label="Requisitions table workspace"
          className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_4px_0_rgba(30,41,75,.035),0_12px_24px_rgba(30,41,75,.06)] dark:border-slate-800 dark:bg-card"
        >
          <div className="flex gap-0 items-stretch xl:h-[780px]">
            <div className="flex-1 min-w-0 h-full flex flex-col">
              {listQuery.isError ? (
                /* Inline Error State per Task 2 (Never fall back to mock) */
                <div className="h-full rounded-xl border border-rose-500/30 bg-rose-500/5 p-12 text-center flex flex-col items-center justify-center gap-3">
                  <div className="size-12 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-600 dark:text-rose-400">
                    <AlertCircle className="size-6" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">
                    Failed to load requisitions
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-sm">
                    {listQuery.error instanceof Error
                      ? listQuery.error.message
                      : "An unexpected error occurred while communicating with the requisition service."}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => listQuery.refetch()}
                    className="mt-2 text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="size-3.5" />
                    <span>Retry</span>
                  </Button>
                </div>
              ) : items.length === 0 && !listQuery.isLoading ? (
                /* Empty state */
                <div className="h-full p-12 text-center flex flex-col items-center justify-center gap-3">
                  <div className="size-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                    <FilterX className="size-6" />
                  </div>
                  <h3 className="text-base font-semibold text-[#252d55] dark:text-slate-100">
                    No requisitions match
                  </h3>
                  <p className="text-xs text-slate-500 max-w-sm">
                    No hiring requests match your current scope, search, or status filter.
                  </p>
                  {(debouncedSearch ||
                    orgId !== "all" ||
                    deptId !== "all" ||
                    sectionId !== "all" ||
                    lens) && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleClearFilters}
                        className="mt-2 text-xs"
                      >
                        Clear filters
                      </Button>
                    )}
                </div>
              ) : (
                <DataTable<RequisitionListItemDto>
                  key={`${tab}-${lens}`}
                  columns={columns}
                  data={items}
                  keyField="id"
                  loading={listQuery.isLoading}
                  pageSize={10}
                  pageSizeOptions={[10, 20, 50]}
                  selectedRowKey={isSummaryOpen ? selectedId : null}
                  onRowClick={handleRowSelect}
                  rowActions={[
                    {
                      label: (record: RequisitionListItemDto) =>
                        record.isDraft ? "Continue draft" : "Open full request",
                      icon: <ChevronRight className="size-4" />,
                      onClick: (record) => {
                        if (record.isDraft || record.allowedActions?.includes("EDIT_DRAFT")) {
                          const path = isMineOnly
                            ? `/app/requests/mine/new?draft=${record.id}`
                            : `/app/requests/new?draft=${record.id}`;
                          router.push(path);
                        } else {
                          router.push(`/app/requests/${record.id}`);
                        }
                      },
                    },
                    {
                      label: () => "Copy request ID",
                      onClick: (record: RequisitionListItemDto) => {
                        if (navigator.clipboard) {
                          navigator.clipboard.writeText(record.requestNo);
                          toast.success("Copied request ID");
                        }
                      },
                    },
                  ]}
                  emptyMessage="No requisitions match"
                  className="h-full border-none! shadow-none! rounded-none! space-y-0 [&>div]:h-full [&>div]:flex [&>div]:flex-col [&>div]:justify-between [&>div]:rounded-none! [&>div]:border-none! [&>div]:shadow-none! [&_[data-slot=table-container]]:flex-1 [&_[data-slot=table-container]]:overflow-y-auto [&_thead]:sticky [&_thead]:top-0 [&_thead]:z-10"
                />
              )}
            </div>

            {/* Right: Summary Pane (440px) */}
            <AnimatePresence initial={false}>
              {isSummaryOpen && selectedId && (
                <motion.div
                  key="desktop-summary-pane"
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 440, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="shrink-0 hidden xl:block h-full overflow-hidden border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-card"
                >
                  <div className="w-[440px] h-full">
                    <RequisitionSummaryPane
                      summaryData={summaryQuery.data}
                      isLoading={summaryQuery.isLoading}
                      personaRole={personaRole}
                      personaId={personaId}
                      className="h-full rounded-none border-0"
                      onClose={() => {
                        setIsSummaryOpen(false);
                        setSelectedId(null);
                      }}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* Sheet/Drawer for Summary Pane at < 1280px */}
        <AnimatePresence>
          {isMobileSheetOpen && isSummaryOpen && selectedId && (
            <div
              className="fixed inset-0 z-50 xl:hidden flex justify-end"
              role="dialog"
              aria-modal="true"
              aria-label="Requisition summary details"
            >
              <motion.div
                key="mobile-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 bg-background/80 backdrop-blur-xs"
                onClick={() => {
                  setIsMobileSheetOpen(false);
                  setIsSummaryOpen(false);
                }}
              />

              <motion.div
                key="mobile-sheet-content"
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-full lg:w-[440px] h-full bg-card shadow-2xl z-10 flex flex-col overflow-hidden border-l border-border"
              >
                <RequisitionSummaryPane
                  summaryData={summaryQuery.data}
                  isLoading={summaryQuery.isLoading}
                  personaRole={personaRole}
                  personaId={personaId}
                  onClose={() => {
                    setIsMobileSheetOpen(false);
                    setIsSummaryOpen(false);
                    setSelectedId(null);
                  }}
                  className="h-full rounded-none border-0"
                />
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>

      <RequisitionDraftsDialog
        open={draftManagementOpen}
        onOpenChange={setDraftManagementOpen}
        onDraftsChange={() => {
          listQuery.refetch();
        }}
      />
    </div>
  );
}
