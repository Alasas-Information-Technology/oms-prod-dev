"use client";

import { Amount } from "@/components/budget/Amount";
import { RequisitionDetail } from "@/components/oms/requests/foundation/requisition.types";
import styles from "@/components/oms/salary-grade/SalaryGrade.module.css";
import { DataTable, type ColumnDef } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import {
  HaloTabs,
  HaloTabsIndicator,
  HaloTabsList,
  HaloTabsTrigger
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
  ChevronRight,
  FilterX,
  Flag,
  Plus,
  Search,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { localDraftRepository } from "@/lib/requisition/repository";
import type { Request as CanonicalDraftRequest } from "@/lib/requisition/types";
import { RequestsKpiCards } from "./RequestsKpiCards";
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

const TABS = [
  {
    label: "Approved",
    value: "approved"
  },
  {
    label: "In Process",
    value: "inProcess"
  },
  {
    label: "Rejected",
    value: "rejected"
  },
  {
    label: "Require further action",
    value: "requireAction"
  }
]

export function RequestsList({
  requests,
  personaRole,
  personaId,
  initialFilter = "all",
  isLoading = false,
}: RequestsListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Read initial values from URL query parameters with robust validation
  const rawTab = searchParams.get("tab");
  let resolvedInitialTab: TabType = "inProcess";
  if (rawTab === "approved") resolvedInitialTab = "approved";
  else if (rawTab === "rejected") resolvedInitialTab = "rejected";
  else if (rawTab === "requireAction" || rawTab === "needs-my-action") resolvedInitialTab = "requireAction";
  else resolvedInitialTab = "inProcess";

  const initialSearch = searchParams.get("q") || "";
  const initialOrg = searchParams.get("org") || "all";
  const initialDept = searchParams.get("dept") || "all";
  const initialSec = searchParams.get("sec") || "all";
  const initialLens = (searchParams.get("lens") as LensType | null) || null;
  const initialSelectedId = searchParams.get("selected") || null;

  const [tab, setTab] = useState<TabType>(resolvedInitialTab);
  const [search, setSearch] = useState(initialSearch);
  const [orgId, setOrgId] = useState<string>(initialOrg);
  const [deptId, setDeptId] = useState<string>(initialDept);
  const [sectionId, setSectionId] = useState<string>(initialSec);
  const [lens, setLens] = useState<LensType | null>(initialLens);
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId);
  const [isSummaryOpen, setIsSummaryOpen] = useState(Boolean(initialSelectedId));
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
    if (selectedId && isSummaryOpen) params.set("selected", selectedId);

    const query = params.toString();
    const newUrl = query ? `?${query}` : window.location.pathname;
    window.history.replaceState(null, "", newUrl);
  }, [tab, search, orgId, deptId, sectionId, lens, selectedId, isSummaryOpen]);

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

  // Local drafts query for active persona (§7 Task 4)
  const [drafts, setDrafts] = useState<CanonicalDraftRequest[]>([]);

  const loadDrafts = useCallback(async () => {
    try {
      const list = await localDraftRepository.list(personaId || "anonymous");
      setDrafts(list);
    } catch {
      setDrafts([]);
    }
  }, [personaId]);

  useEffect(() => {
    loadDrafts();
  }, [loadDrafts]);

  // Convert drafts to RequisitionDetail shape for In Process listing
  const draftRequisitions = useMemo((): RequisitionDetail[] => {
    return drafts.map((d) => {
      let totalAmt = 0;
      let totalResources = 0;
      d.lines.forEach((l) => {
        const res = typeof l.resources === "number" && l.resources > 0 ? l.resources : 1;
        totalResources += res;

        if (typeof l.cost === "number" && l.cost > 0) {
          totalAmt += l.cost;
        } else if (l.amountOverride) {
          totalAmt += l.amountOverride;
        } else if (l.allocations && l.allocations.length > 0) {
          totalAmt += l.allocations.reduce((sum, a) => sum + (a.amount || 0), 0);
        } else if (l.maxSalary && l.months) {
          totalAmt += Math.round(res * l.maxSalary * l.months);
        }
      });

      const firstDesig = d.lines?.[0]?.designationName || (d.lines?.[0] as any)?.designation?.name;
      const draftTitle = firstDesig
        ? `${firstDesig}${d.lines.length > 1 ? " +" + (d.lines.length - 1) : ""}`
        : (d.title && d.title !== "Untitled Requisition" ? d.title : "Untitled draft");

      return {
        id: d.id,
        requestNo: d.code || d.number || "DRAFT",
        title: draftTitle,
        status: "DRAFT" as any,
        createdAt: d.updatedAt,
        updatedAt: d.updatedAt,
        requestorId: d.requestorId || personaId,
        requestorName: d.requestorName || "Draft Creator",
        role: {
          orgUnit: {
            id: "org-diez",
            name: d.orgUnitName || "Dubai Integrated Economic Zones (DIEZ)",
            code: "DIEZ",
          },
        },
        totals: {
          positions: totalResources || d.lines.length,
          positionsFilled: 0,
          estimatedBudget: totalAmt,
          overBudgetLines: 0,
        },
        lines: d.lines.map((l) => ({
          id: l.id,
          lineNo: l.lineNo,
          resources: typeof l.resources === "number" ? l.resources : 1,
          months: l.months,
          status: "DRAFT" as any,
          designation: {
            id: l.designationId,
            name: l.designationName || l.designationId || `Position ${l.lineNo}`,
            code: l.designationId,
          },
          salaryBand: l.band
            ? {
              min: l.band.min,
              max: l.maxSalary || l.band.max,
              midpoint: l.band.midpoint,
            }
            : undefined,
          budgetAllocations: (l.allocations || []).map((a) => ({
            budgetLineId: a.budgetLineId,
            amount: a.amount,
          })),
          fundingRoute: l.fundingRoute || "BUDGETED",
          budget: {
            estimate: l.cost || l.amountOverride || 0,
          },
        })),
        approvalRoute: [],
        isLocalDraft: true,
      } as unknown as RequisitionDetail & { isLocalDraft?: boolean };
    });
  }, [drafts, personaId]);

  // 1. Persona scoping: /app/requests shows all requisitions; /app/requests/mine filters to mine
  const isMineOnly = initialFilter === "mine";

  const baseRequests = useMemo(() => {
    // On /app/requests/mine, filter only to the current user's requests
    if (isMineOnly) {
      // Deliberate empty state demo persona (§3.13 table: Ahmed K. sees nothing on purpose)
      if (personaId === "usr-ahmed-k") {
        return [];
      }
      const userRequests = requests.filter(
        (r) =>
          r.requestorId === personaId ||
          (personaId === "usr-omar" && (r.requestorName === "Omar Tariq" || r.requestorId === "usr-omar")) ||
          (personaId === "usr-mariam" && (r.requestorName === "Mariam Al Mansoori" || r.requestorId === "usr-mariam"))
      );
      return [...draftRequisitions, ...userRequests];
    }
    // On /app/requests (all), display full requisition directory plus drafts
    return [...draftRequisitions, ...requests];
  }, [requests, draftRequisitions, isMineOnly, personaId]);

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


  // 6. Filter by Tab (fallback to inProcess if tab is ever invalid or corrupted)
  const tabbedRequests = useMemo(() => {
    const validTabs: TabType[] = ["approved", "inProcess", "rejected", "requireAction"];
    const targetTab = validTabs.includes(tab) ? tab : "inProcess";
    return searchedRequests.filter((r) => deriveListStatus(r) === targetTab);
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


  // 8. Keep selectedId valid when summary pane is open
  useEffect(() => {
    if (!isSummaryOpen) return;
    if (sortedRequests.length > 0) {
      const exists = sortedRequests.some((r) => r.id === selectedId);
      if (!exists) {
        setSelectedId(sortedRequests[0].id);
      }
    } else {
      setSelectedId(null);
    }
  }, [isSummaryOpen, sortedRequests, selectedId]);

  const selectedRequest = useMemo(() => {
    if (!isSummaryOpen || !selectedId) return null;
    return sortedRequests.find((r) => r.id === selectedId) || null;
  }, [isSummaryOpen, sortedRequests, selectedId]);

  // Handle row selection
  const handleRowSelect = useCallback((row: RequisitionDetail) => {
    if ((row as any).isLocalDraft) {
      const path = isMineOnly
        ? `/app/requests/mine/new?draft=${row.id}`
        : `/app/requests/new?draft=${row.id}`;
      router.push(path);
      return;
    }
    setSelectedId(row.id);
    setIsSummaryOpen(true);
    setIsMobileSheetOpen(true);
  }, [isMineOnly, router]);

  const handleClearFilters = useCallback(() => {
    setSearch("");
    setOrgId("all");
    setDeptId("all");
    setSectionId("all");
    setLens(null);
  }, []);


  // Table columns: Essential data only with elevated typography and pixel-perfect alignment
  // Detailed metadata (e.g. current approver, days left, breakdown) is in RequisitionSummaryPane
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
          <div className="space-y-1 text-left py-0.5">
            <p className="font-semibold text-foreground text-[15px] sm:text-base leading-snug truncate tracking-tight">
              {title}
            </p>
            <div className="flex items-center gap-2 text-xs sm:text-[13px] text-muted-foreground truncate">
              <span className="font-mono font-medium text-foreground/85 bg-muted px-1.5 py-0.5 rounded text-[11px] border border-border/60 shrink-0">
                {record.requestNo}
              </span>
              <span className="text-muted-foreground/40 shrink-0 select-none">·</span>
              <span className="font-medium truncate">{deptName}</span>
            </div>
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
          <div className="flex items-center gap-1.5 text-left py-0.5">
            <span className="font-semibold text-foreground text-[15px] sm:text-base tabular-nums">
              {pos.requested}
            </span>
            <span className="text-xs sm:text-[13px] text-muted-foreground font-medium">
              {pos.requested === 1 ? "position" : "positions"}
            </span>
          </div>
        );
      },
    },
    {
      key: "amount",
      header: "Amount",
      width: "22%",
      render: (_, record) => {
        const amt = getRequestAmount(record);
        const over = isRequestOverBudget(record);
        return (
          <div className="flex items-center gap-2 text-left py-0.5">
            <Amount
              value={amt}
              className="font-semibold text-foreground text-[15px] sm:text-base tabular-nums"
            />
            {over && (
              <span
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30 shrink-0"
                title="Over budget"
              >
                <Flag className="size-3 text-amber-500 fill-amber-500 shrink-0" aria-label="Over budget flag" />
                <span className="hidden 2xl:inline">Over budget</span>
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      width: "22%",
      render: (_, record) => {
        if ((record as any).status === "DRAFT" || (record as any).isLocalDraft) {
          return (
            <div className="text-left py-0.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-[13px] font-semibold border shadow-2xs tracking-tight bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/30">
                <span className="size-2 rounded-full shrink-0 bg-slate-400" />
                <span>Draft</span>
              </span>
            </div>
          );
        }
        const t = deriveListStatus(record);

        let chipLabel = "In Process";
        let badgeStyle = "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30";
        let dotColor = "bg-blue-600";

        if (t === "approved") {
          chipLabel = "Approved";
          badgeStyle = "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
          dotColor = "bg-emerald-500";
        } else if (t === "rejected") {
          chipLabel = "Rejected";
          badgeStyle = "bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/30";
          dotColor = "bg-red-500";
        } else if (t === "requireAction") {
          chipLabel = "Require Action";
          badgeStyle = "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30";
          dotColor = "bg-amber-500";
        }

        return (
          <div className="text-left py-0.5">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-[13px] font-semibold border shadow-2xs tracking-tight",
                badgeStyle
              )}
            >
              <span className={cn("size-2 rounded-full shrink-0", dotColor)} />
              <span>{chipLabel}</span>
            </span>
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
              effect="expandIcon"
              icon={Plus}
              iconPlacement="left"
              onClick={() => router.push("/app/requests/new")}

            >
              {/* <Plus /> */}
              Add New Requisition
            </Button>
          </div>


        </div>
      </div>

      {/* Main Workspace Body */}
      <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-6 p-4 md:p-6 lg:p-8 flex-1">

        <RequestsKpiCards kpis={kpis} requests={requests} lens={lens} onLensChange={(value) => setLens(value)} />

        {/* TASK 1 & 2: Tabs on left, Search on right of ONE row */}
        <section aria-label="Requisition filters" className="border rounded-lg bg-card">

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b overflow-hidden">
            {/* Tabs on left: Approved, In process, Rejected, Require further action */}

            <HaloTabs
              className="w-full! mt-1"
              value={tab}
              onValueChange={(value) => {
                if (typeof value === "string" && ["approved", "inProcess", "rejected", "requireAction"].includes(value)) {
                  setTab(value as TabType);
                  setSearch("");
                }
              }}
            >
              <HaloTabsList variant="underline" className="border-none!">
                {
                  TABS?.map((item, index) => {
                    return (
                      <HaloTabsTrigger className="cursor-pointer text-md" value={item?.value} key={index} onClick={() => setTab(item?.value as any)}>
                        {item?.label}
                        <span className="text-muted-foreground font-normal ml-0.5">
                          ({tabCounts[item?.value as keyof typeof tabCounts]})
                        </span>
                      </HaloTabsTrigger>
                    )
                  })
                }
                <HaloTabsIndicator variant="underline" className="bottom-[-3]" />
              </HaloTabsList>
            </HaloTabs>



            {/* Search on right of the same row */}
            <div className="sm:pr-3">
              <Input
                type="search"
                placeholder="Search requests..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                startIcon={<Search className="size-4" />}
                className="block relative w-full sm:w-[280px] lg:w-[360px] rounded-md border-none! bg-card py-2 pl-9 pr-3 text-xs ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary shadow-2xs"
              />
            </div>


          </div>



          {/* TASK 1 & 5: Below Tabs: Transactions Table and Summary Pane (440px) side-by-side at >= 1280px */}
          <div className="flex gap-0 items-stretch xl:h-[780px]">
            {/* Left: Transactions Table (flexible, expands to 100% when summary pane is closed) */}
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
                  key={`${tab}-${lens}`}
                  columns={columns}
                  data={sortedRequests}
                  keyField="id"
                  loading={isLoading}
                  pageSize={10}
                  pageSizeOptions={[10, 20, 50]}
                  selectedRowKey={isSummaryOpen ? selectedId : null}
                  onRowClick={handleRowSelect}
                  rowActions={[
                    {
                      label: (record: RequisitionDetail) =>
                        (record as any).isLocalDraft ? "Edit draft" : "Open full request",
                      icon: <ChevronRight className="size-4" />,
                      onClick: (record) => {
                        if ((record as any).isLocalDraft) {
                          const path = isMineOnly
                            ? `/app/requests/mine/new?draft=${record.id}`
                            : `/app/requests/new?draft=${record.id}`;
                          router.push(path);
                        } else {
                          router.push(getRequisitionHref(record));
                        }
                      },
                    },
                    {
                      label: (record: RequisitionDetail) =>
                        (record as any).isLocalDraft ? "Discard draft" : "Copy request ID",
                      onClick: async (record) => {
                        if ((record as any).isLocalDraft) {
                          await localDraftRepository.discard(record.id, personaId);
                          toast.success("Draft discarded");
                          loadDrafts();
                        } else {
                          if (navigator.clipboard) {
                            navigator.clipboard.writeText(record.requestNo);
                            toast.success("Copied request ID");
                          }
                        }
                      },
                    },
                  ]}
                  emptyMessage="No requisitions match"
                  className="h-full border-none! space-y-0 [&>div]:h-full [&>div]:flex [&>div]:flex-col [&>div]:justify-between [&_[data-slot=table-container]]:flex-1 [&_[data-slot=table-container]]:overflow-y-auto [&_thead]:sticky [&_thead]:top-0 [&_thead]:z-10 [&_thead]:bg-card [&_th]:text-[12px] [&_th]:font-bold [&_th]:tracking-wider [&_th]:py-3.5 [&_td]:py-4"
                />
              )}
            </div>

            {/* Right: Summary Pane (440px) - animated opening and closing at >= 1280px (xl) */}
            <AnimatePresence initial={false}>
              {isSummaryOpen && selectedRequest && (
                <motion.div
                  key="desktop-summary-pane"
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 440, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="shrink-0 hidden xl:block h-full overflow-hidden border-l border-border bg-card"
                >
                  <div className="w-[440px] h-full">
                    <RequisitionSummaryPane
                      request={selectedRequest}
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

        {/* Sheet/Drawer for Summary Pane at < 1280px with animated slide-in and backdrop fade */}
        <AnimatePresence>
          {isMobileSheetOpen && isSummaryOpen && selectedRequest && (
            <div
              className="fixed inset-0 z-50 xl:hidden flex justify-end"
              role="dialog"
              aria-modal="true"
              aria-label="Requisition summary details"
            >
              {/* Backdrop */}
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

              {/* Sheet Content: 440px on lg (1024-1279), full width on < 1024 */}
              <motion.div
                key="mobile-sheet-content"
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="relative w-full lg:w-[440px] h-full bg-card shadow-2xl z-10 flex flex-col overflow-hidden border-l border-border"
              >
                <RequisitionSummaryPane
                  request={selectedRequest}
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
      </div >
    </div >
  );
}
