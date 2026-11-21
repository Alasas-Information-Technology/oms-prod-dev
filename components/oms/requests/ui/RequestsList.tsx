"use client";

import { NextActionButton } from "@/components/approval/NextActionButton";
import { Amount } from "@/components/budget/Amount";
import { DataTable, type ColumnDef } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  requestsApi,
  type RequisitionListItemDto,
} from "@/lib/requisition/requests-api";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  FileStack,
  FileText,
  FilterX,
  Network,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { toast } from "sonner";
import { RequestsKpiCards } from "./RequestsKpiCards";
import { RequisitionDraftsDialog } from "./RequisitionDraftsDialog";
import { RequisitionSummaryPane } from "./RequisitionSummaryPane";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export interface RequestsListProps {
  personaRole?: string;
  personaId?: string;
  initialFilter?: "all" | "mine";
}

type LensType = "requisitions" | "budget" | "resources" | "salary";

const TABS = [
  { label: "Approved", value: "approved" },
  { label: "In Process", value: "inProcess" },
  { label: "Rejected", value: "rejected" },
  { label: "Require further action", value: "requireAction" },
] as const;

type TabType = (typeof TABS)[number]["value"];

const TAB_MAP: Record<string, TabType> = {
  approved: "approved",
  rejected: "rejected",
  requireAction: "requireAction",
  "needs-my-action": "requireAction",
  waiting: "requireAction",
};

const ROUTE_OPTIONS = [
  { value: "all", label: "All routes" },
  { value: "F", label: "Route F · Direct hire" },
  { value: "L", label: "Route L · Agency temp" },
  { value: "E", label: "Route E · Contractor" },
  { value: "X", label: "Route X · Statement of work" },
  { value: "I", label: "Route I · Interim" },
  { value: "S", label: "Route S · Secondment" },
  { value: "AI", label: "Route AI · AI digital worker" },
] as const;

function getStatusStyle(record: RequisitionListItemDto) {
  if (record.isDraft || record.status?.code === "DRAFT") {
    return {
      chipLabel: "Draft",
      pillStyle: "bg-slate-50 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
      dotStyle: "bg-slate-400",
    };
  }
  const chipLabel = record.status?.label || "In Process";
  const tabCode = record.status?.tab || "IN_PROCESS";
  if (tabCode === "APPROVED" || record.status?.code === "LIVE") {
    return {
      chipLabel,
      pillStyle: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800",
      dotStyle: "bg-emerald-500",
    };
  }
  if (tabCode === "REJECTED" || record.status?.code === "DECLINED") {
    return {
      chipLabel,
      pillStyle: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-800",
      dotStyle: "bg-rose-500",
    };
  }
  if (tabCode === "REQUIRE_ACTION" || record.status?.code === "SENT_BACK") {
    return {
      chipLabel,
      pillStyle: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800",
      dotStyle: "bg-amber-500",
    };
  }
  return {
    chipLabel,
    pillStyle: "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:ring-blue-800",
    dotStyle: "bg-blue-500",
  };
}

export function RequestsList({
  personaRole = "REQUESTOR",
  personaId = "usr-omar",
  initialFilter = "all",
}: RequestsListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const scopeHeadingId = useId();

  const rawTab = searchParams.get("tab");
  const resolvedInitialTab: TabType = (rawTab && TAB_MAP[rawTab]) || "inProcess";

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
  const [draftManagementOpen, setDraftManagementOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const isMineOnly = activeScope === "mine";

  const isScopeFilterEnabled =
    ["Admin", "ADMIN", "Global HR Manager", "GLOBAL_HR_MANAGER"].includes(personaRole) ||
    ["usr-deepak", "usr-admin"].includes(personaId);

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
        sectionId,
        q: debouncedSearch,
        route: routeFilter !== "all" ? routeFilter : undefined,
        lens: lens === "budget" ? "consumed" : lens === "resources" || lens === "salary" ? lens : undefined,
      }),
    staleTime: 15000,
  });

  const items = useMemo(() => listQuery.data?.items ?? [], [listQuery.data?.items]);
  const tabCounts = listQuery.data?.tabs;
  const kpis = listQuery.data?.kpis;

  const effectiveSelectedId =
    isSummaryOpen && items.length > 0
      ? selectedId && items.some((r) => r.id === selectedId)
        ? selectedId
        : items[0].id
      : null;

  const summaryQuery = useQuery({
    queryKey: ["requisition-summary-api", effectiveSelectedId],
    queryFn: () => requestsApi.summary(effectiveSelectedId!),
    enabled: Boolean(effectiveSelectedId && isSummaryOpen),
    staleTime: 30000,
  });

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

  const scopeMetadata = listQuery.data?.scope;
  const scopeFields = [
    {
      label: "Organization",
      value: orgId,
      fixed: scopeMetadata?.organizationFixed,
      options: orgsQuery.data ?? [],
      onChange: (value: string) => {
        setOrgId(value);
        setDeptId("all");
        setSectionId("all");
      },
    },
    {
      label: "Department",
      value: deptId,
      fixed: scopeMetadata?.departmentFixed,
      options: deptsQuery.data ?? [],
      onChange: (value: string) => {
        setDeptId(value);
        setSectionId("all");
      },
    },
    {
      label: "Section",
      value: sectionId,
      fixed: scopeMetadata?.sectionFixed,
      options: sectionsQuery.data ?? [],
      onChange: setSectionId,
    },
  ];

  const editableScopeFields = scopeFields.filter(
    ({ fixed }) => isScopeFilterEnabled && !fixed
  );
  const selectedScope = editableScopeFields
    .map(({ options, value }) => options.find(({ id }) => id === value)?.name)
    .filter(Boolean)
    .join(" / ");
  const hasSelectedScope = editableScopeFields.some(({ value }) => value !== "all");
  const hasToolbarFilters =
    scopeFields.some(({ value }) => value !== "all") || routeFilter !== "all";

  useEffect(() => {
    const params = new URLSearchParams();
    if (queryScope) params.set("scope", queryScope);
    else if (activeScope) params.set("scope", activeScope);
    if (tab !== "inProcess") params.set("tab", tab);
    if (debouncedSearch.trim()) params.set("q", debouncedSearch.trim());
    if (orgId !== "all") params.set("org", orgId);
    if (deptId !== "all") params.set("dept", deptId);
    if (sectionId !== "all") params.set("sec", sectionId);
    if (routeFilter !== "all") params.set("route", routeFilter);
    if (lens) params.set("lens", lens);
    if (effectiveSelectedId && isSummaryOpen) params.set("selected", effectiveSelectedId);

    const query = params.toString();
    const newUrl = query ? `?${query}` : window.location.pathname;
    window.history.replaceState(null, "", newUrl);
  }, [queryScope, activeScope, tab, debouncedSearch, orgId, deptId, sectionId, routeFilter, lens, effectiveSelectedId, isSummaryOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsSummaryOpen(false);
        setSelectedId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleRowSelect = useCallback(
    (row: RequisitionListItemDto) => {
      if (row.isDraft || row.allowedActions?.includes("EDIT_DRAFT")) {
        router.push(`/app/requests/${encodeURIComponent(row.id)}/edit`);
        return;
      }
      setSelectedId(row.id);
      setIsSummaryOpen(true);
    },
    [router]
  );

  const resetToolbarFilters = useCallback(() => {
    setOrgId("all");
    setDeptId("all");
    setSectionId("all");
    setRouteFilter("all");
  }, []);

  const handleClearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setLens(null);
    resetToolbarFilters();
  };

  const columns: ColumnDef<RequisitionListItemDto>[] = useMemo(
    () => [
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
              <span data-testid="route-chip-empty" className="inline-flex items-center text-xs text-muted-foreground">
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
          if (!text) return <span className="text-xs text-muted-foreground">—</span>;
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
        render: (_, record) => (
          <div className="flex items-center gap-2 text-left py-0.5">
            <Amount
              value={record.amount}
              className="text-xs font-semibold text-[#252d55] dark:text-slate-100 tabular-nums whitespace-nowrap"
            />
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        width: "16%",
        render: (_, record) => {
          const { chipLabel, pillStyle, dotStyle } = getStatusStyle(record);
          const isOverruled = record.adviceDecision === "OVERRIDDEN" || record.adviceDecision === "OVERRULED";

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
        render: (_, record) => (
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
        ),
      },
    ],
    [router]
  );

  const closeSummary = useCallback(() => {
    setIsSummaryOpen(false);
    setSelectedId(null);
  }, []);

  const summaryPaneContent = (
    <RequisitionSummaryPane
      summaryData={summaryQuery.data}
      isLoading={summaryQuery.isLoading}
      personaRole={personaRole}
      personaId={personaId}
      className="h-full rounded-none border-0"
      onClose={closeSummary}
    />
  );

  return (
    <>
      <div className="mx-auto flex w-full max-w-[1680px] min-w-0 flex-col gap-4 px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
        <header className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Requisitions</h1>
            <p className="mt-1 text-sm text-muted-foreground">Track open roles, approvals, and budget requests.</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDraftManagementOpen(true)}
              aria-label="Drafts"
              title="Drafts"
              className="min-w-11 shrink-0 px-2.5 sm:px-3"
            >
              <FileStack aria-hidden="true" className="size-4 text-primary" />
              <span className="hidden sm:inline">Drafts</span>
            </Button>

            <Button
              type="button"
              aria-label="Add New Requisition"
              title="Add New Requisition"
              className="min-w-11 shrink-0 px-2.5 sm:px-4"
              onClick={() => router.push("/app/requests/new")}
            >
              <Plus aria-hidden="true" className="size-4" />
              <span className="hidden lg:inline">Add New Requisition</span>
              <span className="hidden sm:inline lg:hidden">New</span>
            </Button>
          </div>
        </header>

        <div role="group" aria-label="Requisition toolbar" className="flex min-w-0 items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  aria-label="Organization scope"
                  title={selectedScope || "Organization scope"}
                  className={cn(
                    "h-10 min-w-[4.5rem] justify-start gap-1.5 px-2 sm:min-w-[7rem] sm:max-w-xs sm:px-3",
                    hasSelectedScope && "border-primary/50 bg-primary/5"
                  )}
                >
                  <Network aria-hidden="true" className="size-4 text-primary" />
                  <span className="truncate sm:hidden">Scope</span>
                  <span className="hidden truncate sm:block">
                    {selectedScope || (editableScopeFields.length ? "Scope" : "Your scope")}
                  </span>
                  <ChevronDown aria-hidden="true" className="hidden size-3.5 text-muted-foreground sm:block" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                sideOffset={8}
                aria-labelledby={scopeHeadingId}
                className="grid max-h-(--radix-popover-content-available-height) w-72 max-w-[calc(100vw-1.5rem)] gap-3 overflow-y-auto"
              >
                <h2 id={scopeHeadingId} className="text-sm font-semibold">
                  Organization scope
                </h2>
                {scopeFields.map(({ label, value, fixed, options, onChange }) => {
                  const disabled = !isScopeFilterEnabled || fixed;
                  const fieldId = `${scopeHeadingId}-${label}`;
                  return (
                    <div key={label} className="grid gap-1.5">
                      <label htmlFor={fieldId} className="text-xs font-medium text-muted-foreground">
                        {label}
                      </label>
                      <Select
                        value={disabled ? "your-scope" : value}
                        onValueChange={onChange}
                        disabled={disabled}
                      >
                        <SelectTrigger id={fieldId} size="lg" className="min-w-0 bg-card text-sm">
                          <SelectValue placeholder="All" />
                        </SelectTrigger>
                        <SelectContent className="max-w-[calc(100vw-1.5rem)]">
                          {disabled && <SelectItem value="your-scope" disabled>Your scope</SelectItem>}
                          <SelectItem value="all">All</SelectItem>
                          {options.map(({ id, name }) => (
                            <SelectItem key={id} value={id}>{name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  );
                })}
              </PopoverContent>
            </Popover>

            <Select value={routeFilter} onValueChange={setRouteFilter}>
              <SelectTrigger
                size="sm"
                className="h-10 w-28 min-w-0 shrink bg-card sm:w-44"
                aria-label="Route filter"
                data-testid="route-filter-select"
              >
                <SelectValue placeholder="All routes" />
              </SelectTrigger>
              <SelectContent className="max-w-[calc(100vw-1.5rem)]">
                {ROUTE_OPTIONS.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasToolbarFilters && (
              <Button
                type="button"
                variant="ghost"
                onClick={resetToolbarFilters}
                aria-label="Reset scope"
                title="Reset scope and route"
                className="size-11 shrink-0 p-0 text-muted-foreground"
              >
                <RotateCcw aria-hidden="true" className="size-4" />
              </Button>
            )}

        </div>

        <RequestsKpiCards kpis={kpis} lens={lens} onLensChange={setLens} />

        <div className="@container min-w-0">
          <div className={cn(
            "grid min-w-0 items-start gap-4",
            effectiveSelectedId && "@[76rem]:grid-cols-[minmax(0,1fr)_clamp(22rem,30cqw,27rem)]"
          )}>
          <section
            aria-labelledby="request-pipeline"
            className="@container min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-card"
          >
            <header className="border-b border-border/80 px-3 py-3 sm:px-4">
              <h2 id="request-pipeline" className="font-semibold">Request pipeline</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">Review and follow up on requisition activity.</p>
            </header>
            <div className="flex min-w-0 flex-col gap-3 border-b border-border/80 p-3 @[48rem]:flex-row @[48rem]:items-center">
              <Tabs
                activationMode="manual"
                className="min-w-0 flex-1"
                value={tab}
                onValueChange={(value) => {
                  const nextTab = TABS.find((item) => item.value === value);
                  if (!nextTab) return;
                  setTab(nextTab.value);
                  setSearch("");
                  setDebouncedSearch("");
                }}
              >
                <TabsList
                  aria-label="Requisition status"
                  className="grid grid-cols-2 gap-1 overflow-visible border-none @[32rem]:flex @[32rem]:gap-2"
                >
                  {TABS.map(({ label, value }) => (
                    <TabsTrigger
                      key={value}
                      value={value}
                    >
                      {label}
                      <span className="shrink-0 font-normal tabular-nums text-muted-foreground">
                        ({tabCounts?.[value] ?? 0})
                      </span>
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>

              <div className="min-w-0 @[48rem]:w-56 @[48rem]:shrink-0">
                <Input
                  aria-label="Search Requests"
                  type="search"
                  inputSize="lg"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search requests..."
                  className="pr-11 [&::-webkit-search-cancel-button]:hidden"
                  startIcon={<Search aria-hidden="true" />}
                  endIcon={search && (
                    <Button
                      type="button"
                      variant="ghost"
                      aria-label="Clear search"
                      onClick={() => setSearch("")}
                      className="-mr-3 size-11 p-0"
                    >
                      <X aria-hidden="true" />
                    </Button>
                  )}
                />
              </div>
            </div>
                {listQuery.isError ? (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-6 text-center sm:p-12 flex flex-col items-center justify-center gap-3">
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
                  <div className="flex min-h-56 flex-col items-center justify-center gap-3 p-6 text-center sm:p-12">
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
                    selectedRowKey={effectiveSelectedId}
                    onRowClick={handleRowSelect}
                    rowActions={[
                      {
                        label: (record: RequisitionListItemDto) =>
                          record.isDraft ? "Continue draft" : "Open full request",
                        icon: <ChevronRight className="size-4" />,
                        onClick: (record) => {
                          if (record.isDraft || record.allowedActions?.includes("EDIT_DRAFT")) {
                            router.push(`/app/requests/${encodeURIComponent(record.id)}/edit`);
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
                    className="border-none! shadow-none! rounded-none! space-y-0 [&>div]:rounded-none! [&>div]:border-none! [&>div]:shadow-none!"
                  />
                )}
          </section>

          {effectiveSelectedId && (
            <>
              <div
                aria-hidden="true"
                className="fixed inset-0 z-50 bg-black/30 @[76rem]:hidden"
                onClick={closeSummary}
              />
              <div className="fixed inset-y-0 right-0 z-50 h-dvh w-full max-w-[27rem] overflow-hidden border-border bg-card shadow-xl sm:border-l @[76rem]:sticky @[76rem]:top-4 @[76rem]:z-auto @[76rem]:h-[calc(100dvh-7rem)] @[76rem]:max-w-none @[76rem]:rounded-2xl @[76rem]:border @[76rem]:shadow-none">
                {summaryPaneContent}
              </div>
            </>
          )}
          </div>
        </div>

        <RequisitionDraftsDialog
          open={draftManagementOpen}
          onOpenChange={setDraftManagementOpen}
          onDraftsChange={() => {
            listQuery.refetch();
          }}
        />

      </div>

    </>
  );
}
