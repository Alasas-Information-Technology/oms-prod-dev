"use client";

import { ReassignCaseDialog } from "@/components/sourcing/ReassignCaseDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MagicCard } from "@/components/ui/magic-card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getSourcingOverview } from "@/lib/sourcing/api";
import { formatSourcingDate } from "@/lib/sourcing/date-utils";
import { SourcingOverviewResponse } from "@/lib/sourcing/types";
import { cn } from "@/lib/utils";
import { getComplementaryColor } from "@/lib/utils/colors";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building,
  Clock,
  FileText,
  RotateCcw,
  Search,
  Users,
} from "lucide-react";
import Link from "next/link";
import React, { Suspense, useCallback, useEffect, useState } from "react";

function getStageStyle(stageText?: string) {
  const normalized = (stageText || "").toUpperCase();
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

interface OverviewKpiCardProps {
  title: string;
  count: React.ReactNode;
  caption: string;
  Icon: React.ComponentType<{ className?: string }>;
  color: string;
  iconBg: string;
  iconColor: string;
}

function OverviewKpiCard({
  title,
  count,
  caption,
  Icon,
  color,
  iconBg,
  iconColor,
}: OverviewKpiCardProps) {
  const complementary = getComplementaryColor(color);

  return (
    <MagicCard
      gradientColor={`${color}35`}
      gradientFrom={`${complementary}90`}
      gradientTo={`${color}90`}
      className={cn(
        "group relative flex flex-col justify-between text-left p-3 sm:p-4.5 rounded-lg border border-border/80 transition-all duration-200 min-h-[105px] w-full select-none",
        "bg-card hover:-translate-y-0.5 active:translate-y-0 hover:shadow-md"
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

      <div className="truncate text-xs text-muted-foreground mt-auto">
        {caption}
      </div>
    </MagicCard>
  );
}

function SourcingOverviewContent() {
  const [data, setData] = useState<SourcingOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [routeFilter, setRouteFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Reassign dialog state
  const [reassignTarget, setReassignTarget] = useState<{
    caseId: string;
    requestNo: string;
    ownerName: string;
  } | null>(null);

  const fetchOverview = useCallback(async () => {
    try {
      setError(null);
      const res = await getSourcingOverview({
        status: statusFilter === "ALL" ? undefined : statusFilter,
        route: routeFilter === "ALL" ? undefined : routeFilter,
      });
      setData(res);
      setLoading(false);
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } };
      setError(
        errorObj?.response?.data?.message || "Failed to load sourcing overview."
      );
      setLoading(false);
    }
  }, [statusFilter, routeFilter]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setError(null);
        const res = await getSourcingOverview({
          status: statusFilter === "ALL" ? undefined : statusFilter,
          route: routeFilter === "ALL" ? undefined : routeFilter,
        });
        if (active) {
          setData(res);
          setLoading(false);
        }
      } catch (err: unknown) {
        if (active) {
          const errorObj = err as { response?: { data?: { message?: string } } };
          setError(
            errorObj?.response?.data?.message ||
            "Failed to load sourcing overview."
          );
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [statusFilter, routeFilter]);

  const cases = data?.cases?.items || [];
  const vendors = data?.vendors || [];

  const filteredCases = cases.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (c.requestNo && c.requestNo.toLowerCase().includes(q)) ||
      (c.roleText && c.roleText.toLowerCase().includes(q)) ||
      (c.designation && c.designation.toLowerCase().includes(q)) ||
      (c.owner?.displayName && c.owner.displayName.toLowerCase().includes(q)) ||
      (c.department && c.department.toLowerCase().includes(q))
    );
  });

  // Calculate summary metrics
  const totalCasesCount = cases.length;
  const activeCollectingCount = cases.filter(
    (c) => c.status === "COLLECTING"
  ).length;
  const totalCvsSubmitted = cases.reduce((acc, c) => acc + (c.cvCount || 0), 0);
  const totalAgenciesEngaged = vendors.length;

  const resetFilters = () => {
    setStatusFilter("ALL");
    setRouteFilter("ALL");
    setSearchQuery("");
  };

  const hasFilters = statusFilter !== "ALL" || routeFilter !== "ALL" || searchQuery.trim().length > 0;

  return (
    <div className="mx-auto flex w-full max-w-[1680px] min-w-0 flex-col gap-4 px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
      {/* Back to Sourcing Navigation */}
      <div>
        <Button
          variant="link"
          asChild
          className="p-0 h-auto text-xs font-medium text-muted-foreground hover:text-foreground gap-1.5 self-start"
        >
          <Link href="/app/sourcing">
            <ArrowLeft className="size-3.5" />
            <span>Back to My sourcing</span>
          </Link>
        </Button>
      </div>

      {/* Header */}
      <header className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl text-foreground">
            Sourcing Overview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Department-wide visibility across all sourcing cases and accredited vendor response metrics.
          </p>
        </div>
      </header>

      {/* KPI Cards Row matching Requests standard */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <OverviewKpiCard
          title="Total Cases"
          count={loading ? <Skeleton className="h-8 w-10" /> : totalCasesCount}
          caption="Across all sourcing pipelines"
          Icon={Briefcase}
          color="#2563eb"
          iconBg="bg-blue-500/10"
          iconColor="text-blue-600 dark:text-blue-400"
        />
        <OverviewKpiCard
          title="Collecting CVs"
          count={loading ? <Skeleton className="h-8 w-10" /> : activeCollectingCount}
          caption="Active submission windows"
          Icon={Clock}
          color="#d97706"
          iconBg="bg-amber-500/10"
          iconColor="text-amber-600 dark:text-amber-400"
        />
        <OverviewKpiCard
          title="Total CVs"
          count={loading ? <Skeleton className="h-8 w-10" /> : totalCvsSubmitted}
          caption="Candidates received from vendors"
          Icon={FileText}
          color="#10b981"
          iconBg="bg-emerald-500/10"
          iconColor="text-emerald-600 dark:text-emerald-400"
        />
        <OverviewKpiCard
          title="Vendors Tracked"
          count={loading ? <Skeleton className="h-8 w-10" /> : totalAgenciesEngaged}
          caption="90-day performance registry"
          Icon={Users}
          color="#6366f1"
          iconBg="bg-indigo-500/10"
          iconColor="text-indigo-600 dark:text-indigo-400"
        />
      </div>

      {/* Filter Toolbar matching Requests standard */}
      <div
        role="group"
        aria-label="Sourcing overview toolbar"
        className="flex flex-wrap items-center gap-2.5"
      >
        {/* Search Input */}
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Input
            inputSize="md"
            type="search"
            value={searchQuery}
            aria-label="Search overview cases"
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search request, role, owner..."
            startIcon={<Search className="size-4" />}
            className="bg-card text-xs sm:text-sm"
          />
        </div>

        {/* Stage Filters as Pill Segment */}
        <div
          role="group"
          aria-label="Stage filters"
          className="inline-flex h-[38px] items-center rounded-lg bg-muted/60 p-1 text-muted-foreground gap-1 border border-border/50 shadow-2xs overflow-x-auto no-scrollbar"
        >
          {[
            { key: "ALL", label: "All stages" },
            { key: "TO_INVITE", label: "To invite" },
            { key: "COLLECTING", label: "Collecting" },
            { key: "CVS_RECEIVED", label: "CVs received" },
            { key: "CLOSED", label: "Closed" },
          ].map((st) => {
            const isActive = statusFilter === st.key;
            return (
              <Button
                key={st.key}
                type="button"
                variant="ghost"
                size="sm"
                aria-pressed={isActive}
                onClick={() => setStatusFilter(st.key)}
                className={cn(
                  "h-7 px-2.5 text-xs font-medium rounded-md transition-all shrink-0",
                  isActive
                    ? "bg-card text-foreground font-semibold shadow-2xs border border-border/60"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {st.label}
              </Button>
            );
          })}
        </div>

        {/* Route Filter as Pill Segment */}
        <div
          role="group"
          aria-label="Route filters"
          className="inline-flex h-[38px] items-center rounded-lg bg-muted/60 p-1 text-muted-foreground gap-1 border border-border/50 shadow-2xs"
        >
          {[
            { key: "ALL", label: "All routes" },
            { key: "X", label: "Route X" },
            { key: "I", label: "Route I" },
            { key: "E", label: "Route E" },
          ].map((rt) => {
            const isActive = routeFilter === rt.key;
            return (
              <Button
                key={rt.key}
                type="button"
                variant="ghost"
                size="sm"
                aria-pressed={isActive}
                onClick={() => setRouteFilter(rt.key)}
                className={cn(
                  "h-7 px-2.5 text-xs font-medium rounded-md transition-all shrink-0",
                  isActive
                    ? "bg-card text-foreground font-semibold shadow-2xs border border-border/60"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {rt.label}
              </Button>
            );
          })}
        </div>

        {hasFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={resetFilters}
            aria-label="Reset filters"
            className="size-9 p-0 text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-4" />
          </Button>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4">
          <div className="flex items-start gap-2.5 text-xs font-medium text-destructive">
            <AlertCircle className="size-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* Sourcing Cases Section */}
      <section
        aria-labelledby="cases-heading"
        className="@container min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-border/80 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <Briefcase className="size-4 text-primary" />
            <h2 id="cases-heading" className="text-base font-semibold text-foreground">
              Sourcing Cases
            </h2>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
              ({filteredCases.length})
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table data-testid="overview-cases-table">
            <TableHeader className="bg-muted/40">
              <TableRow className="border-b border-border/80 hover:bg-transparent">
                <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 w-[280px]">
                  Request and role
                </TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4">
                  Owner
                </TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4">
                  Department
                </TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 w-[120px]">
                  Route
                </TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4">
                  Stage
                </TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-center w-[80px]">
                  CVs
                </TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4">
                  Deadline
                </TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-right w-[120px]">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={`skeleton-case-${i}`} className="border-b border-border/60">
                    <TableCell className="py-4 px-4">
                      <Skeleton className="h-4 w-32 mb-1.5" />
                      <Skeleton className="h-3 w-48" />
                    </TableCell>
                    <TableCell className="py-4 px-4">
                      <Skeleton className="h-4 w-28" />
                    </TableCell>
                    <TableCell className="py-4 px-4">
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell className="py-4 px-4">
                      <Skeleton className="h-5 w-20 rounded-md" />
                    </TableCell>
                    <TableCell className="py-4 px-4">
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell className="py-4 px-4 text-center">
                      <Skeleton className="h-4 w-8 mx-auto" />
                    </TableCell>
                    <TableCell className="py-4 px-4">
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell className="py-4 px-4 text-right">
                      <Skeleton className="h-8 w-20 ml-auto rounded-lg" />
                    </TableCell>
                  </TableRow>
                ))
              ) : filteredCases.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 px-4">
                    <div className="max-w-md mx-auto space-y-1">
                      <p className="text-sm font-medium text-foreground">
                        No sourcing cases match the filter criteria.
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Try adjusting your search terms or filter selection.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredCases.map((c) => {
                  const { chipLabel, pillStyle, dotStyle } = getStageStyle(c.stageText || c.status);
                  return (
                    <TableRow
                      key={c.caseId}
                      className="border-b border-border/70 hover:bg-muted/30 transition-colors"
                    >
                      <TableCell className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5 min-w-[170px]">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#e5ecff] text-[11px] font-bold text-[#38518b] dark:bg-blue-950/60 dark:text-blue-300">
                            <FileText className="size-4" />
                          </span>
                          <div className="min-w-0 max-w-[240px]">
                            <Link
                              href={`/app/sourcing/${c.caseId}`}
                              className="font-mono text-xs font-semibold text-[#252d55] dark:text-blue-400 hover:underline inline-flex items-center gap-1 group"
                            >
                              <span>{c.requestNo}</span>
                              <ArrowRight className="size-3 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-primary" />
                            </Link>
                            <p className="truncate text-xs font-semibold text-foreground dark:text-slate-100" title={c.roleText || c.designation}>
                              {c.roleText || c.designation}
                            </p>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="py-3.5 px-4 text-xs">
                        <div className="space-y-1">
                          <span className="font-medium text-foreground">
                            {c.owner?.displayName || "Unassigned"}
                          </span>
                          {!c.ownerCanAct && (
                            <div>
                              <Badge
                                variant="outline"
                                tone="warning"
                                className="text-[10px] font-semibold px-1.5 py-0 inline-flex items-center gap-1"
                              >
                                <AlertTriangle className="size-2.5" />
                                <span>No Procurement role</span>
                              </Badge>
                            </div>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="py-3.5 px-4 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1.5">
                          <Building className="size-3.5 text-muted-foreground/70 shrink-0" />
                          <span className="truncate">{c.department || "—"}</span>
                        </div>
                      </TableCell>

                      <TableCell className="py-3.5 px-4">
                        <span
                          data-testid="route-chip"
                          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 whitespace-nowrap"
                        >
                          Route {c.route?.code ?? c.route}
                        </span>
                      </TableCell>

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

                      <TableCell className="py-3.5 px-4 text-center">
                        <Badge
                          variant="outline"
                          tone={c.cvCount > 0 ? "success" : "neutral"}
                          className="font-semibold text-xs px-2 py-0.5 rounded-full"
                        >
                          {c.cvCount}
                        </Badge>
                      </TableCell>

                      <TableCell className="py-3.5 px-4 text-xs text-muted-foreground">
                        {c.nextDeadlineText || (c.nextDeadlineAt ? formatSourcingDate(c.nextDeadlineAt) : null) ? (
                          <div className="flex items-center gap-1.5">
                            <Clock className="size-3.5 text-muted-foreground/70 shrink-0" />
                            <span>{c.nextDeadlineText || formatSourcingDate(c.nextDeadlineAt!)}</span>
                          </div>
                        ) : (
                          "—"
                        )}
                      </TableCell>

                      <TableCell className="py-3.5 px-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setReassignTarget({
                              caseId: c.caseId,
                              requestNo: c.requestNo,
                              ownerName: c.owner?.displayName || "Unassigned",
                            })
                          }
                          className="h-8 px-2.5 text-xs font-medium rounded-lg border-border/80 hover:bg-muted/60"
                        >
                          Reassign
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      {/* Vendor Response Performance Section */}
      <section
        aria-labelledby="vendors-heading"
        className="@container min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs"
      >
        <div className="flex items-center justify-between border-b border-border/80 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <Users className="size-4 text-primary" />
            <h2 id="vendors-heading" className="text-base font-semibold text-foreground">
              Accredited Vendor Response Performance (Last 90 Days)
            </h2>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
              ({vendors.length})
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table data-testid="overview-vendors-table">
            <TableHeader className="bg-muted/40">
              <TableRow className="border-b border-border/80 hover:bg-transparent">
                <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 w-[280px]">
                  Vendor
                </TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-center w-[100px]">
                  Invited
                </TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-center w-[100px]">
                  Answered
                </TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-center w-[140px]">
                  Response share
                </TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-center w-[140px]">
                  Avg days to 1st CV
                </TableHead>
                <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-right w-[140px]">
                  Duplicates flagged
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={`skeleton-vendor-${i}`} className="border-b border-border/60">
                    <TableCell className="py-4 px-4">
                      <Skeleton className="h-4 w-40 mb-1" />
                      <Skeleton className="h-3 w-20" />
                    </TableCell>
                    <TableCell className="py-4 px-4 text-center">
                      <Skeleton className="h-4 w-10 mx-auto" />
                    </TableCell>
                    <TableCell className="py-4 px-4 text-center">
                      <Skeleton className="h-4 w-10 mx-auto" />
                    </TableCell>
                    <TableCell className="py-4 px-4 text-center">
                      <Skeleton className="h-4 w-14 mx-auto" />
                    </TableCell>
                    <TableCell className="py-4 px-4 text-center">
                      <Skeleton className="h-4 w-12 mx-auto" />
                    </TableCell>
                    <TableCell className="py-4 px-4 text-right">
                      <Skeleton className="h-4 w-10 ml-auto" />
                    </TableCell>
                  </TableRow>
                ))
              ) : vendors.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 px-4">
                    <p className="text-sm font-medium text-foreground">
                      No vendor performance data available for this period.
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                vendors.map((v) => {
                  const sharePct = Math.round((v.answeredShare || 0) * 100);
                  return (
                    <TableRow
                      key={v.vendor?.vendorId || v.vendor?.code}
                      className="border-b border-border/70 hover:bg-muted/30 transition-colors"
                    >
                      <TableCell className="py-3.5 px-4">
                        <div>
                          <span className="font-semibold text-xs sm:text-sm text-foreground">
                            {v.vendor?.name}
                          </span>
                          <span className="block text-[11px] font-mono text-muted-foreground">
                            {v.vendor?.code}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="py-3.5 px-4 text-center text-xs sm:text-sm tabular-nums text-muted-foreground">
                        {v.invited}
                      </TableCell>

                      <TableCell className="py-3.5 px-4 text-center text-xs sm:text-sm tabular-nums text-muted-foreground">
                        {v.answered}
                      </TableCell>

                      <TableCell className="py-3.5 px-4 text-center">
                        <Badge
                          variant="outline"
                          tone={
                            sharePct >= 80
                              ? "success"
                              : sharePct >= 50
                                ? "warning"
                                : "danger"
                          }
                          className="text-xs font-semibold px-2 py-0.5 rounded-full"
                        >
                          {sharePct}%
                        </Badge>
                      </TableCell>

                      <TableCell className="py-3.5 px-4 text-center text-xs sm:text-sm text-muted-foreground tabular-nums">
                        {v.avgDaysToFirstCv != null
                          ? `${v.avgDaysToFirstCv}d`
                          : "—"}
                      </TableCell>

                      <TableCell className="py-3.5 px-4 text-right text-xs sm:text-sm text-muted-foreground tabular-nums">
                        {v.duplicatesFlagged}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      {/* Reassign Dialog */}
      {reassignTarget && (
        <ReassignCaseDialog
          caseId={reassignTarget.caseId}
          requestNo={reassignTarget.requestNo}
          currentOwnerName={reassignTarget.ownerName}
          open={Boolean(reassignTarget)}
          onOpenChange={(isOpen) => {
            if (!isOpen) setReassignTarget(null);
          }}
          onSuccess={() => {
            setReassignTarget(null);
            fetchOverview();
          }}
        />
      )}
    </div>
  );
}

export default function SourcingOverviewPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-[1680px] min-w-0 flex-col gap-4 px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
          <div className="p-8 text-center text-sm text-muted-foreground">
            Loading sourcing overview...
          </div>
        </div>
      }
    >
      <SourcingOverviewContent />
    </Suspense>
  );
}
