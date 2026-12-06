"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Clock,
  Building,
  ArrowRight,
  FolderOpen,
  UserPlus,
  FileText,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { getCases } from "@/lib/sourcing/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { MagicCard } from "@/components/ui/magic-card";
import { getComplementaryColor } from "@/lib/utils/colors";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "TO_INVITE", label: "To invite" },
  { key: "COLLECTING", label: "Collecting" },
  { key: "CVS_RECEIVED", label: "CVs received" },
  { key: "CLOSED", label: "Closed" },
] as const;

type TabKey = (typeof TABS)[number]["key"];
const PAGE_SIZE = 20;

const PAGE_HEAD = "Vendor Invitations";
const PAGE_DESC =
  "Monitor and invite approved agencies to fill authorized hiring requests";

function getStageStyle(stageText?: string, stageKey?: string) {
  const normalized = (stageKey || stageText || "").toUpperCase();
  if (normalized.includes("INVITE")) {
    return {
      chipLabel: stageText || "To invite",
      pillStyle: "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:ring-blue-800",
      dotStyle: "bg-blue-500",
    };
  }
  if (normalized.includes("COLLECTING")) {
    return {
      chipLabel: stageText || "Collecting",
      pillStyle: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800",
      dotStyle: "bg-amber-500",
    };
  }
  if (normalized.includes("CVS") || normalized.includes("RECEIVED")) {
    return {
      chipLabel: stageText || "CVs received",
      pillStyle: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-800",
      dotStyle: "bg-emerald-500",
    };
  }
  if (normalized.includes("CLOSED")) {
    return {
      chipLabel: stageText || "Closed",
      pillStyle: "bg-slate-50 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
      dotStyle: "bg-slate-400",
    };
  }
  return {
    chipLabel: stageText || "In process",
    pillStyle: "bg-slate-50 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
    dotStyle: "bg-slate-400",
  };
}

interface SourcingKpiCardProps {
  title: string;
  count: React.ReactNode;
  caption: string;
  Icon: React.ComponentType<{ className?: string }>;
  color: string;
  iconBg: string;
  iconColor: string;
  isActive?: boolean;
  onClick?: () => void;
}

function SourcingKpiCard({
  title,
  count,
  caption,
  Icon,
  color,
  iconBg,
  iconColor,
  isActive = false,
  onClick,
}: SourcingKpiCardProps) {
  const complementary = getComplementaryColor(color);

  return (
    <MagicCard
      gradientColor={`${color}35`}
      gradientFrom={`${complementary}90`}
      gradientTo={`${color}90`}
      onClick={onClick}
      className={cn(
        "group relative flex flex-col justify-between text-left p-3 sm:p-4.5 rounded-lg border border-border/80 transition-all duration-200 min-h-[105px] w-full select-none",
        "bg-card hover:-translate-y-0.5 active:translate-y-0 hover:shadow-md",
        isActive && "ring-2 ring-primary ring-offset-2 ring-offset-background border-primary",
        onClick && "cursor-pointer"
      )}
    >
      <div className="flex items-start justify-between gap-2 w-full">
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground leading-snug">
          {title}
        </span>
        <span
          className={cn(
            "size-6 sm:size-8 rounded-md flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-2xs",
            iconBg,
            iconColor
          )}
        >
          <Icon className="size-3.5 sm:size-4" />
        </span>
      </div>

      <div className="mt-2.5 mb-1">
        <h2 className="block text-3xl sm:text-4xl font-medium tracking-tight text-foreground leading-none">
          {count}
        </h2>
      </div>

      {caption && (
        <div className="truncate text-xs text-muted-foreground mt-auto">
          {caption}
        </div>
      )}
    </MagicCard>
  );
}

function SourcingCasesContent() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const canViewAll = Boolean(
    user?.permissions?.some((permission) =>
      ["SOURCING_VIEW_ALL", "*", "ALL"].includes(permission)
    )
  );

  const [activeTab, setActiveTab] = useState<TabKey>(
    () =>
      TABS.find(({ key }) => key === searchParams.get("tab"))?.key ??
      "TO_INVITE"
  );
  const [scope, setScope] = useState(() => searchParams.get("scope"));
  const activeScope = scope ?? (canViewAll ? "all" : "mine");
  const [searchQuery, setSearchQuery] = useState(
    () => searchParams.get("q") ?? ""
  );
  const [debouncedQuery, setDebouncedQuery] = useState(() =>
    searchQuery.trim()
  );
  const [page, setPage] = useState(() =>
    Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1)
  );

  const searchTerm = searchQuery.trim();
  useEffect(() => {
    if (searchTerm === debouncedQuery) return;
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchTerm);
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchTerm, debouncedQuery]);

  const cases = useQuery({
    queryKey: [
      "sourcing-cases",
      user?.userId,
      activeScope,
      activeTab,
      debouncedQuery,
      page,
    ] as const,
    enabled: !isAuthLoading,
    queryFn: ({ signal }) =>
      getCases(
        {
          tab: activeTab,
          scope: activeScope,
          q: debouncedQuery || undefined,
          page,
          pageSize: PAGE_SIZE,
        },
        signal
      ),
    retry: false,
    staleTime: 0,
    placeholderData: (previous, query) => {
      const key = query?.queryKey;
      return key?.[1] === user?.userId &&
        key?.[2] === activeScope &&
        key?.[3] === activeTab
        ? previous
        : undefined;
    },
  });

  const { data, error } = cases;
  const loading = isAuthLoading || cases.isPending;
  const updating = searchTerm !== debouncedQuery || cases.isFetching;
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const errorMessage =
    isAxiosError(error) && typeof error.response?.data?.message === "string"
      ? error.response.data.message
      : "Could not load sourcing cases. Try again.";

  function updateView(key: "tab" | "scope", value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set(key, value);
    params.set("page", "1");
    setPage(1);
    router.replace(`?${params}`, { scroll: false });
  }

  const kpis = [
    {
      key: "TO_INVITE" as const,
      title: "To invite",
      count: loading ? <Skeleton className="h-8 w-10" /> : data?.counts.TO_INVITE ?? 0,
      caption: "Pending vendor engagement",
      Icon: UserPlus,
      color: "#2563eb",
      iconBg: "bg-blue-500/10",
      iconColor: "text-blue-600 dark:text-blue-400",
    },
    {
      key: "COLLECTING" as const,
      title: "Collecting",
      count: loading ? <Skeleton className="h-8 w-10" /> : data?.counts.COLLECTING ?? 0,
      caption: "Active submission windows",
      Icon: Clock,
      color: "#d97706",
      iconBg: "bg-amber-500/10",
      iconColor: "text-amber-600 dark:text-amber-400",
    },
    {
      key: "CVS_RECEIVED" as const,
      title: "CVs received",
      count: loading ? <Skeleton className="h-8 w-10" /> : data?.counts.CVS_RECEIVED ?? 0,
      caption: "Candidates ready for review",
      Icon: FileText,
      color: "#10b981",
      iconBg: "bg-emerald-500/10",
      iconColor: "text-emerald-600 dark:text-emerald-400",
    },
    {
      key: "CLOSED" as const,
      title: "Closed",
      count: loading ? <Skeleton className="h-8 w-10" /> : data?.counts.CLOSED ?? 0,
      caption: "Finished sourcing cycles",
      Icon: CheckCircle2,
      color: "#64748b",
      iconBg: "bg-slate-500/10",
      iconColor: "text-slate-600 dark:text-slate-400",
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-[1680px] min-w-0 flex-col gap-4 px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
      {/* Header Section */}
      <header className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl text-foreground">
            {PAGE_HEAD}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{PAGE_DESC}</p>
        </div>

        {/* Scope Switcher matching Requests standard */}
        {canViewAll && (
          <div
            role="group"
            aria-label="Case scope filter"
            className="inline-flex h-9 items-center rounded-lg bg-muted/60 p-1 text-muted-foreground gap-1 border border-border/50 shadow-2xs"
          >
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-pressed={activeScope === "mine"}
              onClick={() => {
                setScope("mine");
                updateView("scope", "mine");
              }}
              className={cn(
                "h-7 px-3 text-xs font-medium rounded-md transition-all",
                activeScope === "mine"
                  ? "bg-card text-foreground font-semibold shadow-2xs border border-border/60"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              My cases
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-pressed={activeScope === "all"}
              onClick={() => {
                setScope("all");
                updateView("scope", "all");
              }}
              className={cn(
                "h-7 px-3 text-xs font-medium rounded-md transition-all",
                activeScope === "all"
                  ? "bg-card text-foreground font-semibold shadow-2xs border border-border/60"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              All cases
            </Button>
          </div>
        )}
      </header>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <SourcingKpiCard
            key={kpi.key}
            title={kpi.title}
            count={kpi.count}
            caption={kpi.caption}
            Icon={kpi.Icon}
            color={kpi.color}
            iconBg={kpi.iconBg}
            iconColor={kpi.iconColor}
            isActive={activeTab === kpi.key}
            onClick={() => {
              setActiveTab(kpi.key);
              updateView("tab", kpi.key);
            }}
          />
        ))}
      </div>

      {/* Main Container Section */}
      <section
        aria-labelledby="sourcing-pipeline"
        className="@container min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs"
      >
        <div className="flex min-w-0 flex-col gap-3 border-b border-border/80 p-3 @[48rem]:flex-row @[48rem]:items-center">
          {/* Tabs Row using pill style */}
          <div
            role="group"
            aria-label="Sourcing case stages"
            className="inline-flex h-[38px] items-center rounded-lg bg-muted/60 p-1 text-muted-foreground gap-1 border border-border/50 overflow-x-auto no-scrollbar"
          >
            {TABS.map((tab) => {
              const isActive = activeTab === tab.key;
              const count = data?.counts[tab.key];
              return (
                <Button
                  key={tab.key}
                  type="button"
                  aria-pressed={isActive}
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setActiveTab(tab.key);
                    updateView("tab", tab.key);
                  }}
                  className={cn(
                    "h-7 px-3 text-xs font-medium rounded-md transition-all gap-1.5 shrink-0",
                    isActive
                      ? "bg-card text-foreground font-semibold shadow-2xs border border-border/60"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>{tab.label}</span>
                  <span className="shrink-0 font-normal tabular-nums text-muted-foreground">
                    ({count !== undefined ? count : "—"})
                  </span>
                </Button>
              );
            })}
          </div>

          <div className="flex flex-1" />

          {/* Search Input using UI Input with startIcon */}
          <div className="min-w-0 @[48rem]:w-64 @[48rem]:shrink-0">
            <Input
              inputSize="md"
              type="search"
              value={searchQuery}
              aria-label="Search sourcing cases"
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search request or role..."
              startIcon={<Search className="size-4" />}
              className="bg-card text-xs sm:text-sm"
            />
          </div>
        </div>

        {data && updating && (
          <div className="px-4 py-2 bg-muted/30 border-b border-border/40">
            <p role="status" className="text-xs text-muted-foreground animate-pulse flex items-center gap-2">
              <RefreshCw className="size-3 animate-spin" />
              <span>Updating sourcing cases…</span>
            </p>
          </div>
        )}

        <div className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow className="border-b border-border/80 hover:bg-transparent">
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 w-[280px]">
                    Request and role
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 w-[120px]">
                    Positions
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 w-[140px]">
                    Route
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4">
                    Department
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4">
                    Stage
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4">
                    Deadline
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-center w-[80px]">
                    CVs
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-right w-[140px]">
                    Action
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody aria-busy={loading || updating}>
                {loading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={`skeleton-${i}`} className="border-b border-border/60">
                      <TableCell className="py-4 px-4">
                        <Skeleton className="h-4 w-32 mb-1.5" />
                        <Skeleton className="h-3 w-48" />
                      </TableCell>
                      <TableCell className="py-4 px-4">
                        <Skeleton className="h-4 w-16" />
                      </TableCell>
                      <TableCell className="py-4 px-4">
                        <Skeleton className="h-5 w-20 rounded-md" />
                      </TableCell>
                      <TableCell className="py-4 px-4">
                        <Skeleton className="h-4 w-28" />
                      </TableCell>
                      <TableCell className="py-4 px-4">
                        <Skeleton className="h-4 w-24" />
                      </TableCell>
                      <TableCell className="py-4 px-4">
                        <Skeleton className="h-4 w-24" />
                      </TableCell>
                      <TableCell className="py-4 px-4 text-center">
                        <Skeleton className="h-4 w-8 mx-auto" />
                      </TableCell>
                      <TableCell className="py-4 px-4 text-right">
                        <Skeleton className="h-8 w-24 ml-auto rounded-lg" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : error ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 px-4">
                      <div className="max-w-md mx-auto space-y-3">
                        <div className="size-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
                          <AlertCircle className="size-5" />
                        </div>
                        <p role="alert" className="text-sm font-medium text-destructive">
                          {errorMessage}
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => cases.refetch()}
                          className="h-8 text-xs"
                        >
                          Retry
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-16 px-4">
                      <div className="max-w-md mx-auto space-y-2">
                        <div className="mx-auto size-12 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground mb-3">
                          <FolderOpen className="size-6" />
                        </div>
                        <h3 className="text-base font-semibold text-foreground">
                          {activeTab === "TO_INVITE"
                            ? "Nothing to invite"
                            : "No sourcing cases match"}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {activeTab === "TO_INVITE"
                            ? "When HR approves a Seasonal, Interim, Limited Term or Expert request of yours, it appears here."
                            : "No sourcing cases match your current scope, search, or status filter."}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((item) => {
                    const { chipLabel, pillStyle, dotStyle } = getStageStyle(item.stageText);
                    return (
                      <TableRow
                        key={item.caseId}
                        className="border-b border-border/70 hover:bg-muted/30 transition-colors"
                      >
                        {/* Request & Role */}
                        <TableCell className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5 min-w-[170px]">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#e5ecff] text-[11px] font-bold text-[#38518b] dark:bg-blue-950/60 dark:text-blue-300">
                              <FileText className="size-4" />
                            </span>
                            <div className="min-w-0 max-w-[240px]">
                              <Link
                                href={`/app/sourcing/${item.caseId}`}
                                className="font-mono text-xs font-semibold text-[#252d55] dark:text-blue-400 hover:underline inline-flex items-center gap-1 group"
                              >
                                <span>{item.requestNo}</span>
                                <ArrowRight className="size-3 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-primary" />
                              </Link>
                              <p className="truncate text-xs font-semibold text-foreground dark:text-slate-100" title={item.roleText || `${item.designation} (${item.level})`}>
                                {item.roleText || (
                                  <>
                                    {item.designation} <span className="font-normal text-muted-foreground">({item.level})</span>
                                  </>
                                )}
                              </p>
                            </div>
                          </div>
                        </TableCell>

                        {/* Positions */}
                        <TableCell className="py-3.5 px-4 text-xs sm:text-sm text-muted-foreground">
                          <div className="flex items-center gap-1.5 text-left py-0.5">
                            <span className="text-xs text-slate-600 dark:text-slate-300">
                              <strong className="font-semibold text-foreground dark:text-slate-100 tabular-nums">{item.positions}</strong>{" "}
                              {item.positions === 1 ? "position" : "positions"}
                            </span>
                          </div>
                        </TableCell>

                        {/* Route Badge */}
                        <TableCell className="py-3.5 px-4">
                          <span
                            data-testid="route-chip"
                            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 whitespace-nowrap"
                          >
                            Route {item.route.code}
                            {item.route.name ? ` · ${item.route.name}` : ""}
                          </span>
                        </TableCell>

                        {/* Department */}
                        <TableCell className="py-3.5 px-4 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            <Building className="size-3.5 text-muted-foreground/70 shrink-0" />
                            <span className="truncate">{item.department}</span>
                          </div>
                        </TableCell>

                        {/* Stage */}
                        <TableCell className="py-3.5 px-4">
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
                        </TableCell>

                        {/* Deadline */}
                        <TableCell className="py-3.5 px-4 text-xs text-muted-foreground">
                          {item.nextDeadlineText ? (
                            <div className="flex items-center gap-1.5">
                              <Clock className="size-3.5 text-muted-foreground/70 shrink-0" />
                              <span>{item.nextDeadlineText}</span>
                            </div>
                          ) : (
                            "—"
                          )}
                        </TableCell>

                        {/* CVs Counter */}
                        <TableCell className="py-3.5 px-4 text-center">
                          <Badge
                            variant="outline"
                            tone={item.cvCount > 0 ? "success" : "neutral"}
                            className="font-semibold text-xs px-2 py-0.5 rounded-full"
                          >
                            {item.cvCount}
                          </Badge>
                        </TableCell>

                        {/* Action Button */}
                        <TableCell className="py-3.5 px-4 text-right">
                          {item.nextAction?.code === "INVITE" ? (
                            <Button
                              size="sm"
                              asChild
                              className="whitespace-nowrap rounded-lg px-3 py-1 text-[11px] font-semibold shadow-2xs h-8 min-h-[32px]"
                            >
                              <Link href={`/app/sourcing/${item.caseId}?action=invite`}>
                                Invite vendors
                              </Link>
                            </Button>
                          ) : item.nextAction?.code === "FOLLOW_UP" ? (
                            <Button
                              size="sm"
                              variant="outline"
                              asChild
                              className="whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1 text-[11px] font-semibold text-[#34416f] dark:text-slate-200 hover:border-blue-200 hover:bg-blue-50 dark:hover:bg-slate-700 shadow-2xs transition-colors h-8 min-h-[32px]"
                            >
                              <Link href={`/app/sourcing/${item.caseId}`}>
                                Follow up
                              </Link>
                            </Button>
                          ) : item.nextAction?.code === "REVIEW" ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled
                              className="whitespace-nowrap rounded-lg px-3 py-1 text-[11px] font-semibold text-muted-foreground h-8 min-h-[32px] cursor-not-allowed"
                            >
                              CVs ready
                            </Button>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination Footer */}
          {!cases.isPlaceholderData && total > PAGE_SIZE && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-6 py-3 border-t border-border/70 text-xs text-muted-foreground bg-muted/10">
              <div>
                Showing {(page - 1) * PAGE_SIZE + 1} to{" "}
                {Math.min(page * PAGE_SIZE, total)} of {total} cases
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  disabled={page <= 1 || updating}
                  className="h-8 px-2.5 text-xs font-medium"
                >
                  <ChevronLeft className="size-3.5 mr-1" />
                  Previous
                </Button>
                <span className="font-semibold text-foreground px-1">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                  disabled={page >= totalPages || updating}
                  className="h-8 px-2.5 text-xs font-medium"
                >
                  Next
                  <ChevronRight className="size-3.5 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default function SourcingCasesPage() {
  return (
    <React.Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-[1680px] min-w-0 flex-col gap-4 px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
          <div className="p-8 text-center text-sm text-muted-foreground">
            Loading sourcing cases...
          </div>
        </div>
      }
    >
      <SourcingCasesContent />
    </React.Suspense>
  );
}
