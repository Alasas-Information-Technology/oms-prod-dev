"use client";

import { usePermission } from "@/hooks/usePermission";
import { RoutesPanel } from "@/components/request-flow/RouteExplorer";
import { NextActionButton } from "@/components/approval/NextActionButton";
import { Amount } from "@/components/budget/Amount";
import { DataTable, type ColumnDef } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Dialog, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useIsMobile } from "@/components/ui/use-mobile";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  requestsApi,
  type RequisitionListItemDto,
} from "@/lib/requisition/requests-api";
import { cn } from "@/lib/utils";
import { Content as DialogPanel } from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import { useOrgUnitTypes } from "@/hooks/useOrganization";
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
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { RequestsKpiCards, type LensType } from "./RequestsKpiCards";
import { RequisitionDraftsDialog } from "./RequisitionDraftsDialog";
import { RequisitionSummaryPane } from "./RequisitionSummaryPane";

export interface RequestsListProps {
  personaRole?: string;
  personaId?: string;
}

const REQUEST_VIEWS = [
  { key: "all", label: "All", status: "inProcess" },
  { key: "mine", label: "Mine", status: "inProcess" },
  { key: "needs-my-action", label: "Needs my action", status: "requireAction" },
] as const;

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

const STATUS_STYLES = {
  draft: ["bg-slate-400", "bg-slate-50 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"],
  approved: ["bg-emerald-500", "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800"],
  rejected: ["bg-rose-500", "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-800"],
  requireAction: ["bg-amber-500", "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800"],
  inProcess: ["bg-blue-500", "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:ring-blue-800"],
} as const;

function getStatusStyle({ status, isDraft }: RequisitionListItemDto) {
  if (isDraft || status?.code === "DRAFT") return { chipLabel: "Draft", style: STATUS_STYLES.draft };

  const { code, tab } = status ?? {};
  const chipLabel = status?.label || "In Process";
  if (tab === "APPROVED" || code === "LIVE") return { chipLabel, style: STATUS_STYLES.approved };
  if (tab === "REJECTED" || code === "DECLINED") return { chipLabel, style: STATUS_STYLES.rejected };
  if (tab === "REQUIRE_ACTION" || code === "SENT_BACK") return { chipLabel, style: STATUS_STYLES.requireAction };
  return { chipLabel, style: STATUS_STYLES.inProcess };
}

export function RequestsList({
  personaRole = "REQUESTOR",
  personaId,
}: RequestsListProps) {
  const { can } = usePermission();
  const router = useRouter();
  const searchParams = useSearchParams();
  const scopeHeadingId = useId();
  const resultsId = useId();
  const isMobile = useIsMobile();

  const rawTab = searchParams.get("tab");
  const resolvedInitialTab: TabType = (rawTab && TAB_MAP[rawTab]) || "inProcess";

  const initialSearch = searchParams.get("q") || "";
  const initialOrg = searchParams.get("org") || "all";
  const initialDept = searchParams.get("dept") || "all";
  const initialSec = searchParams.get("sec") || "all";
  const initialRoute = searchParams.get("route") || "all";
  const initialLens = (searchParams.get("lens") as LensType | null) || null;
  const initialSelectedId = searchParams.get("selected") || null;
  const view = searchParams.get("view") ?? searchParams.get("scope");
  const activeScope = view === "mine" ? "mine" : "all";
  const tab = view === "needs-my-action" ? "requireAction" : resolvedInitialTab;
  const activeView = tab === "requireAction" && activeScope === "all" ? "needs-my-action" : activeScope;

  function switchView(scope: string, status: TabType) {
    const params = new URLSearchParams(searchParams);
    params.delete("scope");
    params.set("view", scope);
    params.set("tab", status);
    params.delete("selected");
    setSelectedId(null);
    window.history.pushState(null, "", `?${params}`);
  }
  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [orgId, setOrgId] = useState<string>(initialOrg);
  const [deptId, setDeptId] = useState<string>(initialDept);
  const [sectionId, setSectionId] = useState<string>(initialSec);
  const [routeFilter, setRouteFilter] = useState<string>(initialRoute);
  const [lens, setLens] = useState<LensType | null>(initialLens);
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId);
  const summaryTrigger = useRef<HTMLElement | null>(null);
  const [draftManagementOpen, setDraftManagementOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const isScopeFilterEnabled =
    can("REQUISITION_VIEW_ALL") || can("REQUISITION.VIEW_ALL");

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
    selectedId && (items.some((row) => row.id === selectedId) ? selectedId : items[0]?.id ?? null);

  const summaryQuery = useQuery({
    queryKey: ["requisition-summary-api", effectiveSelectedId],
    queryFn: () => requestsApi.summary(effectiveSelectedId!),
    enabled: Boolean(effectiveSelectedId),
    staleTime: 30000,
  });

  const { data: orgUnitTypes } = useOrgUnitTypes();
  const orgTypesByCode = useMemo(
    () => new Map((orgUnitTypes ?? []).map((t) => [t.code.toUpperCase(), t])),
    [orgUnitTypes],
  );
  const deptTypeCode =
    orgUnitTypes?.find((t) => t.code.toUpperCase() === "DEPARTMENT")?.code ?? "DEPARTMENT";
  const sectionTypeCode =
    orgUnitTypes?.find((t) => t.code.toUpperCase() === "SECTION")?.code ?? "SECTION";

  const orgsQuery = useQuery({
    queryKey: ["requisition-org-units-api", "ORGANIZATION"],
    queryFn: () => requestsApi.orgUnits("ORGANIZATION"),
    staleTime: 60000,
  });

  const deptsQuery = useQuery({
    queryKey: ["requisition-org-units-api", deptTypeCode, orgId],
    queryFn: () =>
      requestsApi.orgUnits(
        deptTypeCode,
        orgId !== "all" && orgId !== "your-scope" ? orgId : undefined
      ),
    enabled: Boolean(orgId && orgId !== "all" && orgId !== "your-scope"),
    staleTime: 60000,
  });

  const sectionsQuery = useQuery({
    queryKey: ["requisition-org-units-api", sectionTypeCode, deptId],
    queryFn: () =>
      requestsApi.orgUnits(
        sectionTypeCode,
        deptId !== "all" && deptId !== "your-scope" ? deptId : undefined
      ),
    enabled: Boolean(deptId && deptId !== "all" && deptId !== "your-scope"),
    staleTime: 60000,
  });

  const scopeMetadata = listQuery.data?.scope;
  const hasServerEditableScope = Boolean(
    scopeMetadata &&
    (!scopeMetadata.organizationFixed ||
      !scopeMetadata.departmentFixed ||
      !scopeMetadata.sectionFixed),
  );
  const scopeFilterActive = isScopeFilterEnabled || hasServerEditableScope;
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
      label: orgTypesByCode.get(deptTypeCode.toUpperCase())?.name ?? "Department",
      value: deptId,
      fixed: scopeMetadata?.departmentFixed,
      options: deptsQuery.data ?? [],
      onChange: (value: string) => {
        setDeptId(value);
        setSectionId("all");
      },
    },
    {
      label: orgTypesByCode.get(sectionTypeCode.toUpperCase())?.name ?? "Section",
      value: sectionId,
      fixed: scopeMetadata?.sectionFixed,
      options: sectionsQuery.data ?? [],
      onChange: setSectionId,
    },
  ];

  const editableScopeFields = scopeFields.filter(
    ({ fixed }) => scopeFilterActive && !fixed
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
    params.set("view", activeView);
    if (tab !== "inProcess") params.set("tab", tab);
    if (debouncedSearch.trim()) params.set("q", debouncedSearch.trim());
    if (orgId !== "all") params.set("org", orgId);
    if (deptId !== "all") params.set("dept", deptId);
    if (sectionId !== "all") params.set("sec", sectionId);
    if (routeFilter !== "all") params.set("route", routeFilter);
    if (lens) params.set("lens", lens);
    if (effectiveSelectedId) params.set("selected", effectiveSelectedId);

    const query = params.toString();
    const newUrl = query ? `?${query}` : window.location.pathname;
    window.history.replaceState(null, "", newUrl);
  }, [activeView, tab, debouncedSearch, orgId, deptId, sectionId, routeFilter, lens, effectiveSelectedId]);

  const handleRowSelect = useCallback(
    (row: RequisitionListItemDto) => {
      if (row.isDraft || row.allowedActions?.includes("EDIT_DRAFT")) {
        router.push(`/app/requests/${encodeURIComponent(row.id)}/edit`);
        return;
      }
      summaryTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setSelectedId(row.id);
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
            <span className="flex items-center gap-2.5 md:min-w-[170px]">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#e5ecff] text-[11px] font-bold text-[#38518b] dark:bg-blue-950/60 dark:text-blue-300">
                <FileText aria-hidden="true" className="size-4" />
              </span>
              <span className="min-w-0 md:max-w-[240px]">
                <span className="block break-words text-[15px] leading-snug font-semibold text-[#252d55] md:truncate md:text-xs dark:text-slate-100" title={title}>
                  {title}
                </span>
                <span className="block mt-0.5 break-words text-xs text-muted-foreground md:mt-0 md:truncate md:text-[11px] md:text-slate-500 dark:md:text-slate-400">
                  {deptName}
                </span>
              </span>
            </span>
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
          const { chipLabel, style: [dotStyle, pillStyle] } = getStatusStyle(record);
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
              {record.adviceDecisionText ? (
                <span data-testid="advice-decision-text" className="text-[10px] text-muted-foreground">
                  {record.adviceDecisionText}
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
    setSelectedId(null);
  }, []);

  const scopeControls = scopeFields.map(({ label, value, fixed, options, onChange }) => {
    const disabled = !scopeFilterActive || fixed;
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
          <SelectTrigger id={fieldId} size="lg" className="min-w-0 bg-card text-sm max-md:min-h-11">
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
  });

  const routeControl = (
    <Select value={routeFilter} onValueChange={setRouteFilter}>
      <SelectTrigger
        size="sm"
        className="h-11 w-full min-w-0 shrink bg-card md:h-10 md:w-44"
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
  );

  const searchControls = (
    <div className="flex min-w-0 items-center w-full gap-2 @[48rem]:ms-auto @[48rem]:w-64 @[48rem]:shrink-0">
      <Input
        aria-label="Search Requests"
        type="search"
        inputSize="md"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search requests..."
        className="pr-11 max-md:min-h-11 max-md:text-base [&::-webkit-search-cancel-button]:hidden"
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
      {isMobile && (
        <Sheet>
          <SheetTrigger asChild>
            <Button type="button" variant="outline" className={cn("h-11 shrink-0 gap-1.5 px-2.5", hasToolbarFilters && "border-primary/50 bg-primary/5")}>
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              Filters{hasToolbarFilters && <span className="sr-only"> applied</span>}
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" aria-describedby={undefined} className="gap-4 overflow-y-auto p-4 [--touch-sheet-padding-bottom:1rem]!">
            <SheetTitle className="pr-12 text-lg">Requisition filters</SheetTitle>
            <div className="grid gap-3">
              {scopeControls}
              <div className="grid gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">Route</span>
                {routeControl}
              </div>
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="h-11 flex-1" disabled={!hasToolbarFilters} onClick={resetToolbarFilters}>Reset filters</Button>
              <SheetClose asChild><Button type="button" className="h-11 flex-1">Done</Button></SheetClose>
            </div>
          </SheetContent>
        </Sheet>
      )}
    </div>
  );

  return (
    <div className="w-full mx-auto flex max-w-420 bg-background min-w-0 flex-col gap-4 px-3 py-4 sm:px-6 sm:py-7 lg:px-8">
      <header className="flex items-center justify-between gap-2 md:items-end md:gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-2xl">
            Requisitions
          </h1>
          <p className="mt-1 hidden text-sm text-muted-foreground md:block">
            Track open roles, approvals, and budget requests.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div role="group" aria-label="Requisition toolbar" className="hidden min-w-0 items-center gap-2 md:flex">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label="Organization scope"
                  title={selectedScope || "Organization scope"}
                  className={cn(
                    "h-10 min-w-[4.5rem] justify-start gap-1.5 px-2 sm:min-w-[7rem] sm:max-w-xs sm:px-3",
                    hasSelectedScope && "border-primary/50 bg-primary/5"
                  )}
                >
                  <Network aria-hidden="true" className="size-4 text-primary" />
                  <span className="truncate">
                    {selectedScope || (editableScopeFields.length ? "Scope" : "Your scope")}
                  </span>
                  <ChevronDown aria-hidden="true" className="size-3.5 text-muted-foreground" />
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
                {scopeControls}
              </PopoverContent>
            </Popover>

            {!isMobile && routeControl}

            {hasToolbarFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetToolbarFilters}
                aria-label="Reset scope"
                title="Reset scope and route"
                className="size-11 shrink-0 p-0 text-muted-foreground"
              >
                <RotateCcw aria-hidden="true" className="size-4" />
              </Button>
            )}
          </div>

        </div>
      </header>

{/* header card */}
      <div className="w-full overflow-hidden bg-secondary dark:bg-card dark:border dark:border-border/80 rounded-2xl flex flex-col items-end lg:flex-row justify-between lg:items-stretch">
        <RequestsKpiCards kpis={kpis} lens={lens} onLensChange={setLens} className="w-full" />
        <div className="w-full lg:w-min flex gap-2 justify-end items-center bg-secondary-dark dark:bg-surface-2 dark:border-t dark:lg:border-t-0 dark:lg:border-l dark:border-border/80 rounded-bl-2xl lg:rounded-bl-none lg:rounded-tr-2xl rounded-br-2xl md:px-6 p-4">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setDraftManagementOpen(true)}
            aria-label="Drafts"
            title="Drafts"
            className="min-w-11 text-white hover:bg-white/10 hover:text-white dark:text-foreground dark:bg-card/60 dark:border-border dark:hover:bg-muted bg-transparent border border-accent-light/60 shrink-0 px-2.5 max-md:min-h-8 sm:px-3 rounded-md"
          >
            <FileStack aria-hidden="true" className="size-4 text-primary" />
            <span className="inline">Drafts</span>
          </Button>
          <Button
            type="button"
            aria-label="Add New Requisition"
            title="Add New Requisition"
            className="min-w-11 shrink-0 px-2.5 max-md:min-h-8 sm:px-4 rounded-md"
            onClick={() => router.push("/app/requests/new")}

          >
            <Plus aria-hidden="true" className="size-4 text-secondary dark:text-secondary!" />
            <span className="hidden lg:inline text-secondary dark:text-secondary!">Add Requisition</span>
            <span className="lg:hidden text-secondary dark:text-secondary!">Add New</span>
          </Button>
        </div>
      </div>

      <section
        aria-label="Request pipeline"
        className="@container min-w-0 md:overflow-hidden md:rounded-2xl md:border md:border-border/80 md:bg-background"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2 pb-2 md:px-3 md:pt-3">
          <nav aria-label="Request views" className="flex min-w-0 flex-wrap items-center gap-1 rounded-lg bg-muted/60 p-1">
            {REQUEST_VIEWS.map(({ key, label, status }) => (
              <Button
                key={key}
                type="button"
                size="sm"
                variant={activeView === key ? "default" : "ghost"}
                aria-pressed={activeView === key}
                className="min-w-11 max-md:min-h-11 max-sm:px-2 aria-[pressed=false]:bg-transparent aria-[pressed=false]:hover:bg-card"
                onClick={() => switchView(key, status)}
              >
                {label}
              </Button>
            ))}
          </nav>
          <RoutesPanel />
          {searchControls}
        </div>
        <div className="min-w-0 border-b border-border/80 max-md:mb-3 md:px-3">
          <Tabs
            activationMode="manual"
            value={tab}
            className="w-full @[48rem]:w-auto"
            onValueChange={(value) => {
              const nextTab = TABS.find((item) => item.value === value);
              if (!nextTab) return;
              switchView(activeScope, nextTab.value);
              setSearch("");
              setDebouncedSearch("");
            }}
          >
            <TabsList
              aria-label="Requisition status"
              variant="line"
              className="w-full justify-start gap-4 border-0 bg-transparent p-0 shadow-none md:w-auto md:gap-6 md:border-b-0 max-md:grid max-md:grid-cols-4 max-md:gap-0"
            >
              {TABS.map(({ label, value }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  id={`${resultsId}-${value}`}
                  aria-controls={resultsId}
                  className="group relative flex-row gap-1.5 rounded-none border-0 bg-transparent px-1 pb-2.5 pt-2 text-xs sm:text-sm font-medium text-muted-foreground shadow-none hover:text-foreground data-[state=active]:border-0 data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:font-semibold data-[state=active]:shadow-none after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-primary after:opacity-100 after:transition-transform after:duration-300 after:ease-out data-[state=active]:after:scale-x-100 motion-reduce:after:transition-none max-md:min-h-11 max-md:min-w-0 max-md:flex-col max-md:gap-0.5 max-md:px-0 max-md:py-1.5 max-md:focus-visible:ring-inset"
                >
                  <span>{isMobile && value === "requireAction" ? "Needs action" : label}</span>
                  <span className="rounded-xl bg-accent/10 px-1.5 py-0.5 shrink-0 text-[11px] font-normal tabular-nums text-muted-foreground transition-colors group-data-[state=active]:bg-primary/15 group-data-[state=active]:font-semibold group-data-[state=active]:text-primary">
                    ({tabCounts?.[value] ?? 0})
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
        <div id={resultsId} role="tabpanel" aria-labelledby={`${resultsId}-${tab}`} tabIndex={0}>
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
              {(debouncedSearch || hasToolbarFilters || lens) && (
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
              renderCard={isMobile ? (record, cell) => (
                // table data card
                <article className="flex flex-col gap-2 rounded-2xl border border-border/80 bg-card px-3.5 pb-1.5 pt-2 shadow-2xs">
                  <div className="w-full flex justify-between">
                    <span className="block">{cell("requestNo")}</span>
                    <div className="flex flex-wrap">
                      {cell("status")}
                      {/* {cell("action")} */}
                    </div>
                  </div>
                  <div className="flex items-start gap-1">
                    <button
                      type="button"
                      onClick={() => handleRowSelect(record)}
                      className="min-w-0 flex-1 space-y-1 rounded-lg py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:transition-colors active:bg-muted"
                    >
                      {cell("request")}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-x-1 border-t border-border/60 pt-4">
                    <div>
                      <dt className="text-sm text-muted-foreground">Positions</dt>
                      <dd>{cell("positions")}</dd>
                    </div>
                    <div>
                      <dt className="text-sm text-muted-foreground">Amount</dt>
                      <dd>{cell("amount")}</dd>
                    </div>
                    <div>
                      <dt className="sr-only">Route and funding</dt>
                      <dd
                        className="flex flex-wrap items-end justify-end gap-1 
                      [&_[data-testid=route-chip]]:whitespace-normal[&_[data-testid=route-chip]]:break-words"
                      >
                        {cell("route")}{cell("funding")}

                      </dd>
                    </div>
                  </div>
                  <div className="flex w-full items-center justify-end gap-2">
                    <div className="w-full text-center [&_button]:min-h-11 [&_a]:min-h-10">
                      {cell("action")}
                    </div>
                    <div className="[&>div]:pr-0 [&_button]:size-10">
                      {cell("actions")}
                    </div>
                  </div>
                </article>
                // table data card end
              ) : undefined}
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
        </div>
      </section>

      <Dialog
        open={Boolean(effectiveSelectedId)}
        onOpenChange={(open) => {
          if (!open) closeSummary();
        }}
      >
        <DialogPortal>
          <DialogOverlay />
          <DialogPanel
            onCloseAutoFocus={(event) => {
              if (!summaryTrigger.current?.isConnected) return;
              event.preventDefault();
              summaryTrigger.current.focus();
              summaryTrigger.current = null;
            }}
            aria-describedby={undefined}
            className="touch-sheet touch-sheet-tall fixed inset-y-0 right-0 z-50 h-dvh w-full max-w-[27rem] overflow-hidden border-border bg-card shadow-2xl duration-200 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 motion-reduce:animate-none sm:border-l"
          >
            <DialogTitle className="sr-only">Requisition summary</DialogTitle>
            {!summaryQuery.data && (
              <Button
                type="button"
                variant="ghost"
                aria-label="Close summary"
                onClick={closeSummary}
                className="absolute right-3 top-3 size-11 p-0"
              >
                <X aria-hidden="true" />
              </Button>
            )}
            <RequisitionSummaryPane
              summaryData={summaryQuery.data}
              isLoading={summaryQuery.isLoading}
              personaRole={personaRole}
              personaId={personaId}
              className="h-full min-h-0 rounded-none border-0"
              onClose={closeSummary}
            />
          </DialogPanel>
        </DialogPortal>
      </Dialog>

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
