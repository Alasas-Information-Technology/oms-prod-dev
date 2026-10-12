"use client";

import { Amount } from "@/components/budget/Amount";
import { RequisitionDetail } from "@/components/oms/requests/foundation/requisition.types";
import styles from "@/components/oms/salary-grade/SalaryGrade.module.css";
import { DataTable, type ColumnDef } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ALL_MOCK_BUDGET_LINES,
  computeKpis,
  countPositions,
  deriveListStatus,
  getRequestAmount,
  getRequisitionHref,
  isRequestOverBudget,
  lookupOrgUnits,
} from "@/lib/requisition/mock-service";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  Banknote,
  ChevronRight,
  CircleCheck,
  FilterX,
  Flag,
  Layers,
  Plus,
  Search,
  Users
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RequisitionSummaryPane } from "./RequisitionSummaryPane";

export interface RequestsListProps {
  requests: RequisitionDetail[];
  personaRole: string;
  personaId: string;
  initialFilter?: "all" | "mine";
  isLoading?: boolean;
}

type TabType = "approved" | "inProcess" | "rejected" | "requireAction";
type LensType = "requisitions" | "budget" | "resources" | "salary";

export function RequestsList({
  requests,
  personaRole,
  personaId,
  initialFilter = "all",
  isLoading = false,
}: RequestsListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Read initial values from URL query parameters
  const initialTab = (searchParams.get("tab") as TabType) || "inProcess";
  const initialSearch = searchParams.get("q") || "";
  const initialOrg = searchParams.get("org") || "all";
  const initialDept = searchParams.get("dept") || "all";
  const initialSec = searchParams.get("sec") || "all";
  const initialLens = (searchParams.get("lens") as LensType | null) || null;
  const initialSelectedId = searchParams.get("selected") || null;

  const [tab, setTab] = useState<TabType>(initialTab);
  const [search, setSearch] = useState(initialSearch);
  const [orgId, setOrgId] = useState<string>(initialOrg);
  const [deptId, setDeptId] = useState<string>(initialDept);
  const [sectionId, setSectionId] = useState<string>(initialSec);
  const [lens, setLens] = useState<LensType | null>(initialLens);
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId);
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);

  // Scope filter authorization per Task 2:
  // Enabled for Admin and Global HR Manager; fixed with "Your scope" for restricted personas.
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
    if (search.trim()) params.set("q", search.trim());
    if (orgId !== "all") params.set("org", orgId);
    if (deptId !== "all") params.set("dept", deptId);
    if (sectionId !== "all") params.set("sec", sectionId);
    if (lens) params.set("lens", lens);
    if (selectedId) params.set("selected", selectedId);

    const query = params.toString();
    const newUrl = query ? `?${query}` : window.location.pathname;
    window.history.replaceState(null, "", newUrl);
  }, [tab, search, orgId, deptId, sectionId, lens, selectedId]);

  // Handle ESC key to close sheet or deselect
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMobileSheetOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // 1. Persona scoping (§3.13 table: Ahmed K. sees nothing on purpose, Omar sees his own)
  const isMineOnly = initialFilter === "mine";
  const isRequester =
    personaRole === "REQUESTOR" ||
    personaRole === "Requester" ||
    personaId === "usr-ahmed-k" ||
    personaId === "usr-omar";

  const baseRequests = useMemo(() => {
    if (personaId === "usr-ahmed-k") {
      return []; // Deliberate empty state demo
    }
    if (isMineOnly || isRequester) {
      return requests.filter((r) => r.requestorId === personaId);
    }
    return requests;
  }, [requests, isMineOnly, personaId, isRequester]);

  // 2. Organization / Department / Section Scope Filters
  const scopedRequests = useMemo(() => {
    if (!isScopeFilterEnabled) {
      return baseRequests;
    }

    return baseRequests.filter((r) => {
      if (deptId !== "all") {
        const matchesDept =
          r.role?.orgUnit?.id === deptId ||
          (r as any).departmentId === deptId ||
          r.role?.orgUnit?.name?.toLowerCase() === deptId.toLowerCase();
        if (!matchesDept) return false;
      }

      if (sectionId !== "all") {
        const matchesSec =
          r.role?.orgUnit?.id === sectionId ||
          r.lines?.some((l) => l.assignment?.departmentOrgUnitId === sectionId);
        if (!matchesSec) return false;
      }

      return true;
    });
  }, [baseRequests, isScopeFilterEnabled, deptId, sectionId]);

  // 3. Search Filter
  const searchedRequests = useMemo(() => {
    if (!search.trim()) return scopedRequests;
    const q = search.toLowerCase();
    return scopedRequests.filter((r) => {
      const matchNo = r.requestNo?.toLowerCase().includes(q);
      const matchTitle = r.title?.toLowerCase().includes(q);
      const matchDept = r.role?.orgUnit?.name?.toLowerCase().includes(q);
      const matchLines = r.lines?.some((l) =>
        l.designation?.name?.toLowerCase().includes(q)
      );
      return matchNo || matchTitle || matchDept || matchLines;
    });
  }, [scopedRequests, search]);

  // 4. Compute KPIs on searchedRequests (not affected by tab, follows scope and search)
  const kpis = useMemo(() => {
    return computeKpis(searchedRequests, ALL_MOCK_BUDGET_LINES);
  }, [searchedRequests]);

  // 5. Tab Counts on searchedRequests (fixed order: Approved, In process, Rejected, Require further action)
  const tabCounts = useMemo(() => {
    const counts = { approved: 0, inProcess: 0, rejected: 0, requireAction: 0 };
    searchedRequests.forEach((r) => {
      const t = deriveListStatus(r);
      counts[t] = (counts[t] || 0) + 1;
    });
    return counts;
  }, [searchedRequests]);

  // 6. Filter by Tab
  const tabbedRequests = useMemo(() => {
    return searchedRequests.filter((r) => deriveListStatus(r) === tab);
  }, [searchedRequests, tab]);

  // 7. Sort by Lens or Default
  const sortedRequests = useMemo(() => {
    const res = [...tabbedRequests];
    if (lens === "requisitions") {
      res.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    } else if (lens === "budget") {
      res.sort((a, b) => {
        const aOver = isRequestOverBudget(a) ? 1 : 0;
        const bOver = isRequestOverBudget(b) ? 1 : 0;
        if (bOver !== aOver) return bOver - aOver;
        return getRequestAmount(b) - getRequestAmount(a);
      });
    } else if (lens === "resources") {
      res.sort((a, b) => countPositions(b).requested - countPositions(a).requested);
    } else if (lens === "salary") {
      res.sort((a, b) => getRequestAmount(b) - getRequestAmount(a));
    } else {
      res.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    }
    return res;
  }, [tabbedRequests, lens]);

  // 8. Auto-select first row on load / tab change
  useEffect(() => {
    if (sortedRequests.length > 0) {
      const exists = sortedRequests.some((r) => r.id === selectedId);
      if (!exists) {
        setSelectedId(sortedRequests[0].id);
      }
    } else {
      setSelectedId(null);
    }
  }, [sortedRequests, selectedId]);

  const selectedRequest = useMemo(() => {
    return sortedRequests.find((r) => r.id === selectedId) || null;
  }, [sortedRequests, selectedId]);

  // Handle row selection
  const handleRowSelect = useCallback((row: RequisitionDetail) => {
    setSelectedId(row.id);
    setIsMobileSheetOpen(true);
  }, []);

  const handleClearFilters = useCallback(() => {
    setSearch("");
    setOrgId("all");
    setDeptId("all");
    setSectionId("all");
    setLens(null);
  }, []);

  // Format budget consumed
  const formattedConsumed = `AED ${(kpis.budgetConsumed.amount / 100).toLocaleString()}`;
  const formattedAllocated = `AED ${(kpis.budgetConsumed.allocated / 100).toLocaleString()}`;
  const formattedSalary = `AED ${(kpis.averageSalary.amount / 100).toLocaleString()}`;



  // KPI cards definition per Task 2
  const cards = [
    {
      id: "requisitions" as const,
      title: "Requisitions",
      count: kpis.requisitions.count,
      caption: `${kpis.requisitions.overBudget} over budget`,
      Icon: Layers,
      iconColor: "text-primary",
      iconBg: "bg-primary/10",
      className: "",
    },
    {
      id: "budget" as const,
      title: "Budget consumed",
      count: formattedConsumed,
      caption: `of ${formattedAllocated} allocated`,
      Icon: CircleCheck,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-500/10",
      className: styles.activeCard,
    },
    {
      id: "resources" as const,
      title: "Resources",
      count: kpis.resources.requested,
      caption: `${kpis.resources.filled} filled`,
      Icon: Users,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-500/10",
      className: styles.inactiveCard,
    },
    {
      id: "salary" as const,
      title: "Average salary",
      count: formattedSalary,
      caption: "per month",
      Icon: Banknote,
      iconColor: "text-primary",
      iconBg: "bg-primary/10",
      className: "",
    },
  ];

  // Table columns strictly per 2.1 (Rule 5)
  // Request, Positions, Amount, Status, row menu
  const columns: ColumnDef<RequisitionDetail>[] = [
    {
      key: "request",
      header: "Request",
      width: "40%",
      render: (_, record) => {
        const title =
          record.title ||
          (record.lines && record.lines[0]?.designation?.name
            ? `${record.lines[0].designation.name}${record.lines.length > 1 ? " +" + (record.lines.length - 1) : ""
            }`
            : "Untitled Request");

        const deptName =
          record.role?.orgUnit?.name ||
          record.lines?.[0]?.assignment?.departmentOrgUnitId ||
          "Digital Security";

        return (
          <div className="space-y-0.5 text-left py-1">
            <p className="font-semibold text-foreground text-sm leading-tight truncate">
              {title}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              <span className="font-medium text-foreground">{record.requestNo}</span> · {deptName}
            </p>
          </div>
        );
      },
    },
    {
      key: "positions",
      header: "Positions",
      width: "16%",
      render: (_, record) => {
        const pos = countPositions(record);
        return (
          <div className="space-y-0.5 text-left py-1">
            <p className="font-semibold text-foreground text-sm">
              {pos.requested}
            </p>
            <p className="text-xs text-muted-foreground">
              {pos.filled} filled
            </p>
          </div>
        );
      },
    },
    {
      key: "amount",
      header: "Amount",
      width: "20%",
      render: (_, record) => {
        const amt = getRequestAmount(record);
        const over = isRequestOverBudget(record);
        return (
          <div className="flex items-center gap-2 text-left py-1">
            <Amount value={amt} className="font-semibold text-sm" />
            {over && (
              <Flag
                className="size-3.5 text-warning shrink-0"
                aria-label="Over budget flag"
              />
            )}
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      width: "24%",
      render: (_, record) => {
        const t = deriveListStatus(record);

        let chipLabel = "In process";
        let dotColor = "bg-blue-600";
        const activeLine = record.lines?.find((l) => l.waitingOn) || record.lines?.[0];
        const waitingPerson =
          (record as any).waitingOn ||
          (typeof activeLine?.waitingOn === "string" ? activeLine.waitingOn : (activeLine?.waitingOn as any)?.name || (activeLine?.waitingOn as any)?.role) ||
          "Line Manager";
        const daysLeft = (record as any).daysLeft !== undefined ? (record as any).daysLeft : 3;
        let caption = `waiting on ${waitingPerson} · ${daysLeft}d left`;

        if (t === "approved") {
          chipLabel = "Approved";
          dotColor = "bg-emerald-500";
          caption = "Approved · completed";
        } else if (t === "rejected") {
          chipLabel = "Rejected";
          dotColor = "bg-red-500";
          caption = "Declined";
        } else if (t === "requireAction") {
          chipLabel = "Require action";
          dotColor = "bg-amber-500";
          caption = "Action required";
        }

        return (
          <div className="space-y-1 text-left py-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-muted border border-border/60">
              <span className={cn("size-2 rounded-full shrink-0", dotColor)} />
              <span>{chipLabel}</span>
            </div>
            <p className="text-[11px] text-muted-foreground truncate">
              {caption}
            </p>
          </div>
        );
      },
    },
  ];



  return (
    <div className={`${styles.workspace} min-h-full bg-background flex flex-col`}>


      <div className="sticky top-0 z-20 w-full border-b border-border/80 bg-background/95 backdrop-blur-md shadow-2xs">
        <div className="mx-auto flex w-full max-w-[1680px] items-center justify-between px-4 sm:px-6 lg:px-8 py-2">
          {/* Scope Filters */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 w-full">

            {/* Organization */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground hidden sm:inline">
                Organization
              </span>
              <Select
                value={isScopeFilterEnabled ? orgId : "your-scope"}
                onValueChange={(val) => {
                  setOrgId(val);
                  setDeptId("all");
                  setSectionId("all");
                }}
                disabled={!isScopeFilterEnabled}
              >
                <SelectTrigger
                  size="sm"
                  className="h-8 min-h-[32px] w-[140px] sm:w-[160px] py-1 px-2.5 text-xs font-medium bg-card border-border/80"
                  aria-label="Organization scope"
                >
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="your-scope" disabled>
                    Your scope
                  </SelectItem>
                  <SelectItem value="all">All</SelectItem>
                  {lookupOrgUnits("ORGANIZATION").map((o) => (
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
                value={isScopeFilterEnabled ? deptId : "your-scope"}
                onValueChange={(val) => {
                  setDeptId(val);
                  setSectionId("all");
                }}
                disabled={!isScopeFilterEnabled}
              >
                <SelectTrigger
                  size="sm"
                  className="h-8 min-h-[32px] w-[150px] sm:w-[170px] py-1 px-2.5 text-xs font-medium bg-card border-border/80"
                  aria-label="Department scope"
                >
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="your-scope" disabled>
                    Your scope
                  </SelectItem>
                  <SelectItem value="all">All</SelectItem>
                  {lookupOrgUnits(
                    "DEPARTMENT",
                    orgId !== "all" ? orgId : undefined
                  ).map((d) => (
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
                value={isScopeFilterEnabled ? sectionId : "your-scope"}
                onValueChange={setSectionId}
                disabled={!isScopeFilterEnabled}
              >
                <SelectTrigger
                  size="sm"
                  className="h-8 min-h-[32px] w-[140px] sm:w-[160px] py-1 px-2.5 text-xs font-medium bg-card border-border/80"
                  aria-label="Section scope"
                >
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="your-scope" disabled>
                    Your scope
                  </SelectItem>
                  <SelectItem value="all">All</SelectItem>
                  {lookupOrgUnits(
                    "SECTION",
                    deptId !== "all" ? deptId : undefined
                  ).map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {/* Right side: Reset scope button if active */}
            {(orgId !== "all" || deptId !== "all" || sectionId !== "all") && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setOrgId("all");
                  setDeptId("all");
                  setSectionId("all");
                }}
                className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
              >
                Reset scope
              </Button>
            )}
            <div className="flex flex-1" />

            <Button
              type="button"
              onClick={() => router.push("/app/requests/new")}
            >
              <Plus />
              Add New Requisition
            </Button>
          </div>


        </div>
      </div>

      {/* Main Workspace Body */}
      <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-6 p-4 md:p-6 lg:p-8 flex-1">

        {/* TASK 1 & 2: Five equal columns on ONE row (four KPI cards + Add card) */}
        <section aria-label="Key Performance Indicators">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {cards.map((card) => {
              const isLensActive = lens === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  aria-pressed={isLensActive}
                  onClick={() => setLens(isLensActive ? null : card.id)}
                  className={cn(
                    styles.raised,
                    card.className,
                    "group relative flex flex-col justify-between text-left p-4.5 rounded-xl transition-all duration-200 cursor-pointer min-h-[118px] w-full",
                    "border border-border/80 hover:border-border",
                    "hover:-translate-y-0.5 active:translate-y-0",
                    isLensActive
                      ? "ring-2 ring-primary ring-offset-2 ring-offset-background shadow-md scale-[1.01]"
                      : "hover:shadow-sm"
                  )}
                >
                  <div className="flex items-center justify-between w-full">
                    {/* Icon in refined tint square */}
                    <span
                      className={cn(
                        "size-8 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-105",
                        card.iconBg,
                        card.iconColor
                      )}
                    >
                      <card.Icon aria-hidden="true" className="size-4.5" />
                    </span>
                    {isLensActive && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary text-primary-foreground shadow-2xs">
                        Active Lens
                      </span>
                    )}
                  </div>

                  <div className="mt-2 min-w-0">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {card.title}
                    </span>
                    <span className="mt-1 block text-2xl font-bold tracking-tight text-foreground tabular-nums leading-none">
                      {card.count}
                    </span>
                    <span className="mt-1.5 block text-xs text-muted-foreground truncate font-normal">
                      {card.caption}
                    </span>
                  </div>
                </button>
              );
            })}


          </div>
        </section>

        {/* TASK 1 & 2: Tabs on left, Search on right of ONE row */}
        <section aria-label="Requisition filters" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Tabs on left: Approved, In process, Rejected, Require further action */}
            <div
              role="tablist"
              aria-label="Requisition status tabs"
              className="inline-flex items-center rounded-lg bg-muted/60 p-1 border border-border/60 text-xs font-semibold overflow-x-auto max-w-full"
            >
              {/* 1. Approved */}
              <button
                type="button"
                role="tab"
                aria-selected={tab === "approved"}
                onClick={() => setTab("approved")}
                className={cn(
                  "inline-flex items-center gap-2 rounded-md px-3 py-2 transition-all whitespace-nowrap text-xs",
                  tab === "approved"
                    ? "bg-card text-foreground shadow-xs border border-border/80 font-bold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span className="size-2 rounded-full bg-emerald-500 shrink-0" />
                <span>Approved</span>
                <span className="text-muted-foreground font-normal ml-0.5">
                  ({tabCounts.approved})
                </span>
              </button>

              {/* 2. In process */}
              <button
                type="button"
                role="tab"
                aria-selected={tab === "inProcess"}
                onClick={() => setTab("inProcess")}
                className={cn(
                  "inline-flex items-center gap-2 rounded-md px-3 py-2 transition-all whitespace-nowrap text-xs",
                  tab === "inProcess"
                    ? "bg-card text-foreground shadow-xs border border-border/80 font-bold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span className="size-2 rounded-full bg-blue-600 shrink-0" />
                <span>In process</span>
                <span className="text-muted-foreground font-normal ml-0.5">
                  ({tabCounts.inProcess})
                </span>
              </button>

              {/* 3. Rejected */}
              <button
                type="button"
                role="tab"
                aria-selected={tab === "rejected"}
                onClick={() => setTab("rejected")}
                className={cn(
                  "inline-flex items-center gap-2 rounded-md px-3 py-2 transition-all whitespace-nowrap text-xs",
                  tab === "rejected"
                    ? "bg-card text-foreground shadow-xs border border-border/80 font-bold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span className="size-2 rounded-full bg-red-500 shrink-0" />
                <span>Rejected</span>
                <span className="text-muted-foreground font-normal ml-0.5">
                  ({tabCounts.rejected})
                </span>
              </button>

              {/* 4. Require further action */}
              <button
                type="button"
                role="tab"
                aria-selected={tab === "requireAction"}
                onClick={() => setTab("requireAction")}
                className={cn(
                  "inline-flex items-center gap-2 rounded-md px-3 py-2 transition-all whitespace-nowrap text-xs",
                  tab === "requireAction"
                    ? "bg-card text-foreground shadow-xs border border-border/80 font-bold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span className="size-2 rounded-full bg-amber-500 shrink-0" />
                <span>Require further action</span>
                <span className="text-muted-foreground font-normal ml-0.5">
                  ({tabCounts.requireAction})
                </span>
              </button>
            </div>

            {/* Search on right of the same row (sitting over the 440px summary pane column) */}
            <div className="relative w-full sm:w-[300px] lg:w-[440px]">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Search className="size-4 text-muted-foreground" />
              </div>
              <input
                type="search"
                placeholder="Search requests..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="block w-full rounded-md border border-border bg-card py-2 pl-9 pr-3 text-xs ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary shadow-2xs"
              />
            </div>
          </div>

          {/* TASK 1 & 5: Below Tabs: Transactions Table and Summary Pane (440px) side-by-side at >= 1280px */}
          <div className="flex gap-5 items-stretch xl:h-[780px]">
            {/* Left: Transactions Table (flexible) */}
            <div className="flex-1 min-w-0 h-full flex flex-col">
              {sortedRequests.length === 0 ? (
                /* Empty state (§3.1) */
                <div className="h-full rounded-xl border border-border/80 bg-card p-12 text-center flex flex-col items-center justify-center gap-3">
                  <div className="size-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                    <FilterX className="size-6" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">
                    No requisitions match
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-sm">
                    No hiring requests match your current scope, search, or status filter.
                  </p>
                  {(search || orgId !== "all" || deptId !== "all" || sectionId !== "all" || lens) && (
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
                <DataTable<RequisitionDetail>
                  key={`${tab}-${lens}-${selectedId}`}
                  columns={columns}
                  data={sortedRequests}
                  keyField="id"
                  loading={isLoading}
                  pageSize={10}
                  pageSizeOptions={[10, 20, 50]}
                  selectedRowKey={selectedId}
                  onRowClick={handleRowSelect}
                  rowActions={[
                    {
                      label: "Open full request",
                      icon: <ChevronRight className="size-4" />,
                      onClick: (record) => router.push(getRequisitionHref(record)),
                    },
                    {
                      label: "Copy request ID",
                      onClick: (record) => {
                        if (navigator.clipboard) {
                          navigator.clipboard.writeText(record.requestNo);
                        }
                      },
                    },
                  ]}
                  emptyMessage="No requisitions match"
                  className="h-full space-y-0 [&>div]:h-full [&>div]:flex [&>div]:flex-col [&>div]:justify-between [&_[data-slot=table-container]]:flex-1 [&_[data-slot=table-container]]:overflow-y-auto [&_thead]:sticky [&_thead]:top-0 [&_thead]:z-10 [&_thead]:bg-card"
                />
              )}
            </div>

            {/* Right: Summary Pane (440px) - always visible at >= 1280px (xl) */}
            <div className="w-[440px] shrink-0 hidden xl:block h-full">
              <RequisitionSummaryPane
                request={selectedRequest}
                personaRole={personaRole}
                personaId={personaId}
                className="h-full"
              />
            </div>
          </div>
        </section>

        {/* TASK 5: Sheet/Drawer for Summary Pane at < 1280px (1024-1279px right sheet, < 1024px full sheet) */}
        {isMobileSheetOpen && selectedRequest && (
          <div
            className="fixed inset-0 z-50 xl:hidden flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label="Requisition summary details"
          >
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-background/80 backdrop-blur-xs transition-opacity"
              onClick={() => setIsMobileSheetOpen(false)}
            />

            {/* Sheet Content: 440px on lg (1024-1279), full width on < 1024 */}
            <div className="relative w-full lg:w-[440px] h-full bg-card shadow-2xl z-10 flex flex-col overflow-hidden border-l border-border animate-in slide-in-from-right duration-200">
              <RequisitionSummaryPane
                request={selectedRequest}
                personaRole={personaRole}
                personaId={personaId}
                onClose={() => setIsMobileSheetOpen(false)}
                className="h-full rounded-none border-0"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
