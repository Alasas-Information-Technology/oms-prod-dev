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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  SourcingOverviewResponse,
} from "@/lib/sourcing/types";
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
      setError(errorObj?.response?.data?.message || "Failed to load sourcing overview.");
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
          setError(errorObj?.response?.data?.message || "Failed to load sourcing overview.");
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

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Back link */}
      <div>
        <Link
          href="/app/sourcing"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--primary-dark)] hover:underline min-h-[32px]"
        >
          <ArrowLeft className="size-4" />
          Back to My sourcing
        </Link>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Sourcing Overview
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            Department-wide visibility across all sourcing cases and accredited vendor response metrics.
          </p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[var(--text-muted)] pointer-events-none" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search request number, role, owner, department..."
              className="pl-9 min-h-[44px] text-sm"
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {["ALL", "TO_INVITE", "COLLECTING", "CVS_RECEIVED", "CLOSED"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap min-h-[36px] ${
                  statusFilter === st
                    ? "bg-[var(--primary-dark)] text-white font-semibold"
                    : "bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {st === "ALL" ? "All stages" : st.replace("_", " ")}
              </button>
            ))}
          </div>

          {/* Route Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {["ALL", "X", "I", "E"].map((rt) => (
              <button
                key={rt}
                type="button"
                onClick={() => setRouteFilter(rt)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors min-h-[36px] ${
                  routeFilter === rt
                    ? "bg-[var(--primary-tint)]/40 text-[var(--primary-dark)] font-semibold border border-[var(--primary-dark)]/30"
                    : "bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {rt === "ALL" ? "All routes" : `Route ${rt}`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 text-xs font-medium text-[var(--danger)] flex items-start gap-2">
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Cases Table Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Briefcase className="size-4 text-[var(--primary-dark)]" />
            <span>Sourcing Cases ({filteredCases.length})</span>
          </h2>
        </div>

        <div data-testid="overview-cases-table" className="rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-[var(--surface-2)]/60">
                <TableRow className="border-b border-[var(--border)] hover:bg-transparent">
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Request & Role
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Owner
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Stage
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Days open
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Invited
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Answered
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Declined
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    CVs
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Deadline
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4 text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-10 text-xs text-[var(--text-muted)]">
                      Loading sourcing cases...
                    </TableCell>
                  </TableRow>
                ) : filteredCases.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-10 text-xs text-[var(--text-muted)]">
                      No sourcing cases found matching the criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredCases.map((c) => (
                    <TableRow
                      key={c.caseId}
                      className="border-b border-[var(--border)]/70 hover:bg-[var(--surface-2)]/40 transition-colors"
                    >
                      {/* Request & Role */}
                      <TableCell className="py-3 px-4">
                        <Link
                          href={`/app/sourcing/${c.caseId}`}
                          className="font-medium text-sm text-[var(--primary-dark)] hover:underline block"
                        >
                          {c.requestNo} · {c.designation}
                        </Link>
                        <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] mt-0.5">
                          <span>{c.route.name}</span>
                          <span>•</span>
                          <span>{c.department}</span>
                          <span>•</span>
                          <span>{c.positions} pos</span>
                        </div>
                      </TableCell>

                      {/* Owner & No Procurement role chip */}
                      <TableCell className="py-3 px-4">
                        <span className="text-xs font-medium text-[var(--text-primary)] block">
                          {c.owner.displayName}
                        </span>
                        {!c.ownerCanAct && (
                          <Badge
                            variant="outline"
                            className="border-[var(--warning)]/50 bg-[var(--warning)]/10 text-[var(--warning)] text-[10px] font-medium py-0 px-1.5 mt-0.5"
                          >
                            <AlertTriangle className="size-2.5 mr-1" />
                            No Procurement role
                          </Badge>
                        )}
                      </TableCell>

                      {/* Stage */}
                      <TableCell className="py-3 px-4 text-xs font-medium text-[var(--text-secondary)]">
                        {c.stageText || c.status}
                      </TableCell>

                      {/* Days open */}
                      <TableCell className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                        {c.daysOpen != null ? `${c.daysOpen}d` : "—"}
                      </TableCell>

                      {/* Invited */}
                      <TableCell className="py-3 px-4 text-xs font-medium text-[var(--text-primary)]">
                        {c.invited}
                      </TableCell>

                      {/* Answered */}
                      <TableCell className="py-3 px-4 text-xs font-medium text-[var(--success)]">
                        {c.answered}
                      </TableCell>

                      {/* Declined */}
                      <TableCell className="py-3 px-4 text-xs font-medium text-[var(--danger)]">
                        {c.declined}
                      </TableCell>

                      {/* CVs */}
                      <TableCell className="py-3 px-4 text-xs font-semibold text-[var(--text-primary)]">
                        {c.cvCount}
                      </TableCell>

                      {/* Deadline */}
                      <TableCell className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                        {c.nextDeadlineText || (c.nextDeadlineAt ? formatSourcingDate(c.nextDeadlineAt) : "—")}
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
                          className="min-h-[32px] text-xs font-medium border-[var(--border)]"
                        >
                          <UserCheck className="size-3.5 mr-1" />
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
          <h2 className="text-base font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Users className="size-4 text-[var(--primary-dark)]" />
            <span>Accredited Vendor Response Performance (Last 90 Days)</span>
          </h2>
        </div>

        <div data-testid="overview-vendors-table" className="rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-[var(--surface-2)]/60">
                <TableRow className="border-b border-[var(--border)] hover:bg-transparent">
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Vendor
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Invited
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Answered
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Response share
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Declined (Top reason)
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    CVs sent
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Avg days to 1st CV
                  </TableHead>
                  <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                    Duplicates flagged
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-10 text-xs text-[var(--text-muted)]">
                      Loading vendor response performance...
                    </TableCell>
                  </TableRow>
                ) : vendors.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-10 text-xs text-[var(--text-muted)]">
                      No vendor responses recorded in the last 90 days.
                    </TableCell>
                  </TableRow>
                ) : (
                  vendors.map((v) => (
                    <TableRow
                      key={v.vendor.vendorId}
                      className="border-b border-[var(--border)]/70 hover:bg-[var(--surface-2)]/40 transition-colors"
                    >
                      <TableCell className="py-3 px-4">
                        <span className="font-medium text-sm text-[var(--text-primary)] block">
                          {v.vendor.name}
                        </span>
                        <span className="text-xs text-[var(--text-muted)] font-mono">
                          {v.vendor.code}
                        </span>
                      </TableCell>

                      <TableCell className="py-3 px-4 text-xs font-medium text-[var(--text-primary)]">
                        {v.invited}
                      </TableCell>

                      <TableCell className="py-3 px-4 text-xs font-medium text-[var(--success)]">
                        {v.answered}
                      </TableCell>

                      <TableCell className="py-3 px-4 text-xs font-semibold text-[var(--text-primary)]">
                        {Math.round(v.answeredShare * 100)}%
                      </TableCell>

                      <TableCell className="py-3 px-4 text-xs">
                        <span className="text-[var(--danger)] font-medium block">
                          {v.declined}
                        </span>
                        {v.topDeclineReason && (
                          <span className="text-[11px] text-[var(--text-muted)] block">
                            {v.topDeclineReason}
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="py-3 px-4 text-xs font-semibold text-[var(--text-primary)]">
                        {v.cvs}
                      </TableCell>

                      <TableCell className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                        {v.avgDaysToFirstCv != null ? `${v.avgDaysToFirstCv}d` : "—"}
                      </TableCell>

                      <TableCell className="py-3 px-4 text-xs">
                        {v.duplicatesFlagged > 0 ? (
                          <span className="text-[var(--warning)] font-medium">
                            {v.duplicatesFlagged} flagged
                          </span>
                        ) : (
                          <span className="text-[var(--text-muted)]">0</span>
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
          <div className="p-8 text-center text-sm text-[var(--text-muted)]">
            Loading overview...
          </div>
        </div>
      }
    >
      <SourcingOverviewContent />
    </Suspense>
  );
}
