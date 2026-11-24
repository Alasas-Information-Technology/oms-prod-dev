"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  AlertTriangle,
  Users,
  Briefcase,
  AlertCircle,
  UserCheck,
  Clock,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { SourcingOverviewResponse } from "@/lib/sourcing/types";
import { getSourcingOverview } from "@/lib/sourcing/api";
import { formatSourcingDate } from "@/lib/sourcing/date-utils";
import { ReassignCaseDialog } from "@/components/sourcing/ReassignCaseDialog";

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

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Back link */}
      <div>
        <Button
          variant="link"
          asChild
          className="p-0 h-auto text-xs font-medium text-primary hover:underline gap-1.5"
        >
          <Link href="/app/sourcing">
            <ArrowLeft className="size-3.5" />
            <span>Back to My sourcing</span>
          </Link>
        </Button>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            Sourcing Overview
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Department-wide visibility across all sourcing cases and accredited vendor response metrics.
          </p>
        </div>
      </div>

      {/* KPI Summary Cards Ribbon */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <Card className="border border-border/80 shadow-2xs">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-medium text-muted-foreground flex items-center justify-between">
              <span>Total Cases</span>
              <Briefcase className="size-3.5 text-primary" />
            </CardDescription>
            <CardTitle className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {loading ? <Skeleton className="h-7 w-12" /> : totalCasesCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <p className="text-[11px] text-muted-foreground">
              Across all sourcing pipelines
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/80 shadow-2xs">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-medium text-muted-foreground flex items-center justify-between">
              <span>Collecting CVs</span>
              <Clock className="size-3.5 text-accent-foreground" />
            </CardDescription>
            <CardTitle className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {loading ? <Skeleton className="h-7 w-12" /> : activeCollectingCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <p className="text-[11px] text-muted-foreground">
              Active submission windows
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/80 shadow-2xs">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-medium text-muted-foreground flex items-center justify-between">
              <span>Total CVs</span>
              <FileText className="size-3.5 text-emerald-600 dark:text-emerald-400" />
            </CardDescription>
            <CardTitle className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {loading ? <Skeleton className="h-7 w-12" /> : totalCvsSubmitted}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <p className="text-[11px] text-muted-foreground">
              Candidates received from vendors
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/80 shadow-2xs">
          <CardHeader className="p-4 pb-2">
            <CardDescription className="text-xs font-medium text-muted-foreground flex items-center justify-between">
              <span>Vendors Tracked</span>
              <Users className="size-3.5 text-primary" />
            </CardDescription>
            <CardTitle className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {loading ? <Skeleton className="h-7 w-12" /> : totalAgenciesEngaged}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <p className="text-[11px] text-muted-foreground">
              90-day performance registry
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters Bar Card */}
      <Card className="border border-border/80 shadow-xs">
        <CardContent className="p-4 sm:p-5 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
              <Input
                value={searchQuery}
                aria-label="Search overview cases"
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search request number, role, owner, department..."
                className="pl-9 h-9 text-xs sm:text-sm bg-background border-border/80 rounded-lg shadow-2xs"
              />
            </div>

            {/* Stage Filters using UI Button components */}
            <div
              role="group"
              aria-label="Stage filters"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0"
            >
              {["ALL", "TO_INVITE", "COLLECTING", "CVS_RECEIVED", "CLOSED"].map(
                (st) => (
                  <Button
                    key={st}
                    type="button"
                    variant={statusFilter === st ? "default" : "outline"}
                    size="sm"
                    onClick={() => setStatusFilter(st)}
                    className={`h-8 px-2.5 text-xs font-medium rounded-lg transition-all shrink-0 ${
                      statusFilter === st
                        ? "shadow-2xs font-semibold"
                        : "text-muted-foreground hover:text-foreground border-border/70 bg-muted/20"
                    }`}
                  >
                    {st === "ALL" ? "All stages" : st.replace("_", " ")}
                  </Button>
                )
              )}
            </div>

            {/* Route Filter Buttons */}
            <div
              role="group"
              aria-label="Route filters"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0"
            >
              {["ALL", "X", "I", "E"].map((rt) => (
                <Button
                  key={rt}
                  type="button"
                  variant={routeFilter === rt ? "secondary" : "ghost"}
                  size="sm"
                  onClick={() => setRouteFilter(rt)}
                  className={`h-8 px-2.5 text-xs font-medium rounded-lg transition-all shrink-0 ${
                    routeFilter === rt
                      ? "bg-primary/10 text-primary border border-primary/25 font-semibold shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {rt === "ALL" ? "All routes" : `Route ${rt}`}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <Card className="border border-destructive/30 bg-destructive/10 p-4">
          <div className="flex items-start gap-2.5 text-xs font-medium text-destructive">
            <AlertCircle className="size-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        </Card>
      )}

      {/* Sourcing Cases Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
            <Briefcase className="size-4 text-primary" />
            <span>Sourcing Cases ({filteredCases.length})</span>
          </h2>
        </div>

        <div
          data-testid="overview-cases-table"
          className="rounded-xl border border-border/80 bg-card shadow-xs overflow-hidden"
        >
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow className="border-b border-border/80 hover:bg-transparent">
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 w-[280px]">
                    Request & Role
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4">
                    Owner
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4">
                    Stage
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4">
                    Days open
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-center">
                    Invited
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-center">
                    Answered
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-center">
                    Declined
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-center">
                    CVs
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4">
                    Deadline
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={`case-skel-${i}`} className="border-b border-border/60">
                      <TableCell className="py-3 px-4">
                        <Skeleton className="h-4 w-36 mb-1" />
                        <Skeleton className="h-3 w-28" />
                      </TableCell>
                      <TableCell className="py-3 px-4">
                        <Skeleton className="h-4 w-24" />
                      </TableCell>
                      <TableCell className="py-3 px-4">
                        <Skeleton className="h-5 w-20 rounded-md" />
                      </TableCell>
                      <TableCell className="py-3 px-4">
                        <Skeleton className="h-4 w-10" />
                      </TableCell>
                      <TableCell className="py-3 px-4 text-center">
                        <Skeleton className="h-4 w-6 mx-auto" />
                      </TableCell>
                      <TableCell className="py-3 px-4 text-center">
                        <Skeleton className="h-4 w-6 mx-auto" />
                      </TableCell>
                      <TableCell className="py-3 px-4 text-center">
                        <Skeleton className="h-4 w-6 mx-auto" />
                      </TableCell>
                      <TableCell className="py-3 px-4 text-center">
                        <Skeleton className="h-4 w-6 mx-auto" />
                      </TableCell>
                      <TableCell className="py-3 px-4">
                        <Skeleton className="h-4 w-20" />
                      </TableCell>
                      <TableCell className="py-3 px-4 text-right">
                        <Skeleton className="h-7 w-20 ml-auto rounded-md" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : filteredCases.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={10}
                      className="text-center py-12 text-xs text-muted-foreground"
                    >
                      No sourcing cases found matching the criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredCases.map((c) => (
                    <TableRow
                      key={c.caseId}
                      className="border-b border-border/70 hover:bg-muted/30 transition-colors"
                    >
                      {/* Request & Role */}
                      <TableCell className="py-3 px-4">
                        <Link
                          href={`/app/sourcing/${c.caseId}`}
                          className="font-semibold text-sm text-primary hover:underline block"
                        >
                          {c.requestNo} · {c.designation}
                        </Link>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                          <Badge
                            variant="outline"
                            tone="neutral"
                            className="text-[10px] font-normal py-0 px-1"
                          >
                            {c.route.name}
                          </Badge>
                          <span>•</span>
                          <span>{c.department}</span>
                          <span>•</span>
                          <span>{c.positions} pos</span>
                        </div>
                      </TableCell>

                      {/* Owner & No Procurement role chip */}
                      <TableCell className="py-3 px-4">
                        <span className="text-xs font-medium text-foreground block">
                          {c.owner.displayName}
                        </span>
                        {!c.ownerCanAct && (
                          <Badge
                            variant="outline"
                            tone="warning"
                            className="text-[10px] font-medium py-0 px-1.5 mt-0.5 border-amber-500/40 text-amber-700 dark:text-amber-300"
                          >
                            <AlertTriangle className="size-2.5 mr-1" />
                            No Procurement role
                          </Badge>
                        )}
                      </TableCell>

                      {/* Stage */}
                      <TableCell className="py-3 px-4">
                        <Badge
                          variant="outline"
                          tone={
                            (c.stageText || c.status)
                              ?.toLowerCase()
                              .includes("collecting")
                              ? "accent"
                              : (c.stageText || c.status)
                                  ?.toLowerCase()
                                  .includes("cvs")
                              ? "success"
                              : "neutral"
                          }
                          className="text-xs font-medium py-0.5 px-2"
                        >
                          {c.stageText || c.status}
                        </Badge>
                      </TableCell>

                      {/* Days open */}
                      <TableCell className="py-3 px-4 text-xs text-muted-foreground font-mono">
                        {c.daysOpen != null ? `${c.daysOpen}d` : "—"}
                      </TableCell>

                      {/* Invited */}
                      <TableCell className="py-3 px-4 text-xs font-medium text-foreground text-center">
                        {c.invited}
                      </TableCell>

                      {/* Answered */}
                      <TableCell className="py-3 px-4 text-xs font-semibold text-emerald-600 dark:text-emerald-400 text-center">
                        {c.answered}
                      </TableCell>

                      {/* Declined */}
                      <TableCell className="py-3 px-4 text-xs font-semibold text-destructive text-center">
                        {c.declined}
                      </TableCell>

                      {/* CVs */}
                      <TableCell className="py-3 px-4 text-center">
                        <Badge
                          variant="outline"
                          tone={c.cvCount > 0 ? "success" : "neutral"}
                          className="text-xs font-semibold px-2 py-0.5 rounded-full"
                        >
                          {c.cvCount}
                        </Badge>
                      </TableCell>

                      {/* Deadline */}
                      <TableCell className="py-3 px-4 text-xs text-muted-foreground">
                        {c.nextDeadlineText ||
                          (c.nextDeadlineAt
                            ? formatSourcingDate(c.nextDeadlineAt)
                            : "—")}
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="py-3 px-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setReassignTarget({
                              caseId: c.caseId,
                              requestNo: c.requestNo,
                              ownerName: c.owner.displayName,
                            })
                          }
                          className="h-7 px-2.5 text-xs font-medium border-border hover:bg-muted/60 shadow-2xs"
                        >
                          <UserCheck className="size-3 mr-1" />
                          Reassign
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      {/* Vendor Response Table Section */}
      <div className="space-y-3 pt-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
            <Users className="size-4 text-primary" />
            <span>Accredited Vendor Response Performance (Last 90 Days)</span>
          </h2>
        </div>

        <div
          data-testid="overview-vendors-table"
          className="rounded-xl border border-border/80 bg-card shadow-xs overflow-hidden"
        >
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow className="border-b border-border/80 hover:bg-transparent">
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 w-[280px]">
                    Vendor
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-center">
                    Invited
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-center">
                    Answered
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-center">
                    Response share
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4">
                    Declined (Top reason)
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-center">
                    CVs sent
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-center">
                    Avg days to 1st CV
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-muted-foreground py-3.5 px-4 text-right">
                    Duplicates flagged
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={`v-skel-${i}`} className="border-b border-border/60">
                      <TableCell className="py-3 px-4">
                        <Skeleton className="h-4 w-40 mb-1" />
                        <Skeleton className="h-3 w-20" />
                      </TableCell>
                      <TableCell className="py-3 px-4 text-center">
                        <Skeleton className="h-4 w-6 mx-auto" />
                      </TableCell>
                      <TableCell className="py-3 px-4 text-center">
                        <Skeleton className="h-4 w-6 mx-auto" />
                      </TableCell>
                      <TableCell className="py-3 px-4 text-center">
                        <Skeleton className="h-4 w-10 mx-auto" />
                      </TableCell>
                      <TableCell className="py-3 px-4">
                        <Skeleton className="h-4 w-28" />
                      </TableCell>
                      <TableCell className="py-3 px-4 text-center">
                        <Skeleton className="h-4 w-6 mx-auto" />
                      </TableCell>
                      <TableCell className="py-3 px-4 text-center">
                        <Skeleton className="h-4 w-8 mx-auto" />
                      </TableCell>
                      <TableCell className="py-3 px-4 text-right">
                        <Skeleton className="h-4 w-8 ml-auto" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : vendors.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="text-center py-12 text-xs text-muted-foreground"
                    >
                      No vendor responses recorded in the last 90 days.
                    </TableCell>
                  </TableRow>
                ) : (
                  vendors.map((v) => (
                    <TableRow
                      key={v.vendor.vendorId}
                      className="border-b border-border/70 hover:bg-muted/30 transition-colors"
                    >
                      <TableCell className="py-3 px-4">
                        <span className="font-semibold text-sm text-foreground block">
                          {v.vendor.name}
                        </span>
                        <span className="text-xs text-muted-foreground font-mono">
                          {v.vendor.code}
                        </span>
                      </TableCell>

                      <TableCell className="py-3 px-4 text-xs font-medium text-foreground text-center">
                        {v.invited}
                      </TableCell>

                      <TableCell className="py-3 px-4 text-xs font-semibold text-emerald-600 dark:text-emerald-400 text-center">
                        {v.answered}
                      </TableCell>

                      <TableCell className="py-3 px-4 text-center">
                        <Badge
                          variant="outline"
                          tone={v.answeredShare >= 0.7 ? "success" : "neutral"}
                          className="text-xs font-semibold px-2 py-0.5"
                        >
                          {Math.round(v.answeredShare * 100)}%
                        </Badge>
                      </TableCell>

                      <TableCell className="py-3 px-4 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="text-destructive font-semibold">
                            {v.declined}
                          </span>
                          {v.topDeclineReason && (
                            <span className="text-[11px] text-muted-foreground truncate max-w-[200px]">
                              ({v.topDeclineReason})
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell className="py-3 px-4 text-xs font-semibold text-foreground text-center">
                        {v.cvs}
                      </TableCell>

                      <TableCell className="py-3 px-4 text-xs text-muted-foreground text-center font-mono">
                        {v.avgDaysToFirstCv != null ? `${v.avgDaysToFirstCv}d` : "—"}
                      </TableCell>

                      <TableCell className="py-3 px-4 text-right">
                        {v.duplicatesFlagged > 0 ? (
                          <Badge
                            variant="outline"
                            tone="warning"
                            className="text-xs font-medium px-2 py-0.5"
                          >
                            {v.duplicatesFlagged} flagged
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">0</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      {/* Reassign Dialog */}
      {reassignTarget && (
        <ReassignCaseDialog
          caseId={reassignTarget.caseId}
          requestNo={reassignTarget.requestNo}
          currentOwnerName={reassignTarget.ownerName}
          open={!!reassignTarget}
          onOpenChange={(open) => {
            if (!open) setReassignTarget(null);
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
        <div className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
          <div className="p-8 text-center text-sm text-muted-foreground">
            Loading overview...
          </div>
        </div>
      }
    >
      <SourcingOverviewContent />
    </Suspense>
  );
}
