"use client";

import React, { useState, useEffect, useTransition, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FileText,
  Search,
  Users,
  ChevronRight,
  AlertCircle,
  ExternalLink,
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
import { getVendorInvitations } from "@/lib/sourcing/api";
import { VendorInvitationListItem, VendorInvitationsResponse } from "@/lib/sourcing/types";
import { formatSourcingDate } from "@/lib/sourcing/date-utils";

type TabKey = "OPEN" | "ANSWERED" | "CLOSED";

function VendorRequisitionsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const activeTab = (searchParams.get("tab") as TabKey) || "OPEN";
  const [searchQuery, setSearchQuery] = useState("");
  const [data, setData] = useState<VendorInvitationsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const fetchInvitations = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await getVendorInvitations({ tab: activeTab });
        if (active) {
          setData(res);
          setLoading(false);
        }
      } catch (err: unknown) {
        if (active) {
          const apiMsg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
          setError(apiMsg || "Failed to load requirements.");
          setLoading(false);
        }
      }
    };

    fetchInvitations();
    return () => {
      active = false;
    };
  }, [activeTab]);

  const handleTabChange = (newTab: TabKey) => {
    startTransition(() => {
      const sp = new URLSearchParams(searchParams.toString());
      sp.set("tab", newTab);
      router.replace(`?${sp.toString()}`);
    });
  };

  const rawCounts = (data?.counts || {}) as Record<string, number>;
  const counts = {
    OPEN: rawCounts.OPEN ?? rawCounts.open ?? 0,
    ANSWERED: rawCounts.ANSWERED ?? rawCounts.answered ?? 0,
    CLOSED: rawCounts.CLOSED ?? rawCounts.closed ?? 0,
  };
  const items = data?.items || [];

  const filteredItems = items.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.requestNo.toLowerCase().includes(q) ||
      item.designation.toLowerCase().includes(q) ||
      item.level.toLowerCase().includes(q)
    );
  });

  const renderStatusChip = (status: string, statusText: string) => {
    switch (status) {
      case "ACCEPTED":
        return (
          <Badge className="bg-[var(--success)]/10 text-[var(--success)] border border-[var(--success)]/30 font-medium text-xs py-0.5 px-2">
            {statusText || "Accepted"}
          </Badge>
        );
      case "INVITED":
        return (
          <Badge className="bg-[var(--warning)]/10 text-[var(--warning)] border border-[var(--warning)]/30 font-medium text-xs py-0.5 px-2">
            No answer yet
          </Badge>
        );
      case "DECLINED":
        return (
          <Badge className="bg-[var(--danger)]/10 text-[var(--danger)] border border-[var(--danger)]/30 font-medium text-xs py-0.5 px-2">
            {statusText || "Declined"}
          </Badge>
        );
      case "EXPIRED":
        return (
          <Badge variant="outline" className="border-[var(--border)] text-[var(--text-muted)] text-xs py-0.5 px-2">
            {statusText || "Expired"}
          </Badge>
        );
      case "WITHDRAWN_BY_DIEZ":
        return (
          <Badge variant="outline" className="border-[var(--border)] text-[var(--text-muted)] text-xs py-0.5 px-2">
            {statusText || "Withdrawn"}
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="border-[var(--border)] text-[var(--text-muted)] text-xs py-0.5 px-2">
            {statusText || "Closed"}
          </Badge>
        );
    }
  };

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto p-6 sm:p-8 space-y-6">
      {/* Page Header */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
          Requirements
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Review talent requirements from DIEZ, submit matching candidates, and manage agency submissions.
        </p>
      </div>

      {/* Tabs Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-2">
        <div className="flex items-center gap-2">
          <Button
            variant={activeTab === "OPEN" ? "default" : "ghost"}
            size="sm"
            onClick={() => handleTabChange("OPEN")}
            className="text-xs h-8 gap-1.5"
          >
            <span>Open</span>
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${activeTab === "OPEN"
                ? "bg-white/20 text-white"
                : "bg-[var(--surface-2)] text-[var(--text-secondary)]"
                }`}
            >
              {counts.OPEN}
            </span>
          </Button>

          <Button
            variant={activeTab === "ANSWERED" ? "default" : "ghost"}
            size="sm"
            onClick={() => handleTabChange("ANSWERED")}
            className="text-xs h-8 gap-1.5"
          >
            <span>Answered</span>
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${activeTab === "ANSWERED"
                ? "bg-white/20 text-white"
                : "bg-[var(--surface-2)] text-[var(--text-secondary)]"
                }`}
            >
              {counts.ANSWERED}
            </span>
          </Button>

          <Button
            variant={activeTab === "CLOSED" ? "default" : "ghost"}
            size="sm"
            onClick={() => handleTabChange("CLOSED")}
            className="text-xs h-8 gap-1.5"
          >
            <span>Closed</span>
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${activeTab === "CLOSED"
                ? "bg-white/20 text-white"
                : "bg-[var(--surface-2)] text-[var(--text-secondary)]"
                }`}
            >
              {counts.CLOSED}
            </span>
          </Button>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-2.5 size-4 text-[var(--text-muted)]" />
          <Input
            placeholder="Search request or role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-9 text-xs bg-[var(--surface)] border-[var(--border)]"
          />
        </div>
      </div>

      {/* Content Table / States */}
      {loading ? (
        <div className="py-16 text-center text-sm text-[var(--text-muted)]">
          Loading requirements...
        </div>
      ) : error ? (
        <div className="p-6 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/5 text-sm text-[var(--danger)]">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="size-4" />
            <span>Error loading requirements</span>
          </div>
          <p className="mt-1 text-xs text-[var(--danger)]/80">{error}</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-16 text-center rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)]">
          <FileText className="size-10 text-[var(--text-muted)] mx-auto mb-3 opacity-60" />
          <p className="text-sm font-medium text-[var(--text-primary)]">
            {activeTab === "OPEN"
              ? "No open requirements awaiting response."
              : activeTab === "ANSWERED"
                ? "No answered requirements currently active."
                : "No closed requirements found."}
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            New requirements sent to your agency will appear here.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-sm">
          <Table>
            <TableHeader className="bg-[var(--surface-2)]/60">
              <TableRow className="border-b border-[var(--border)]">
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                  Request and role
                </TableHead>
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                  Positions
                </TableHead>
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                  Deadline
                </TableHead>
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                  CVs sent
                </TableHead>
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                  Answer
                </TableHead>
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4 text-right">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.map((row) => (
                <TableRow
                  key={row.invitationId}
                  className="border-b border-[var(--border)]/70 hover:bg-[var(--surface-2)]/40 transition-colors"
                >
                  {/* Request and role */}
                  <TableCell className="py-3.5 px-4">
                    <span className="font-mono text-xs font-semibold text-[var(--primary-dark)] block">
                      {row.requestNo}
                    </span>
                    <span className="font-medium text-sm text-[var(--text-primary)] block">
                      {row.designation}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {row.level} · Batch {row.batchNo}
                    </span>
                  </TableCell>

                  {/* Positions */}
                  <TableCell className="py-3.5 px-4 text-xs font-medium text-[var(--text-secondary)]">
                    <div className="flex items-center gap-1.5">
                      <Users className="size-3.5 text-[var(--text-muted)]" />
                      <span>{row.positions} position{row.positions === 1 ? "" : "s"}</span>
                    </div>
                  </TableCell>

                  {/* Deadline in words and date */}
                  <TableCell className="py-3.5 px-4">
                    <span className="text-sm font-medium text-[var(--text-primary)] block">
                      {row.deadlineText}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {formatSourcingDate(row.deadlineAt)}
                    </span>
                  </TableCell>

                  {/* CVs sent */}
                  <TableCell className="py-3.5 px-4 text-xs font-medium text-[var(--text-secondary)]">
                    <span className="text-[var(--text-primary)] font-semibold">
                      {row.cvActive}
                    </span>{" "}
                    of {row.cvLimit} CVs sent
                  </TableCell>

                  {/* Answer chip */}
                  <TableCell className="py-3.5 px-4">
                    {renderStatusChip(row.status, row.statusText)}
                  </TableCell>

                  {/* Action button */}
                  <TableCell className="py-3.5 px-4 text-right">
                    <Button asChild size="sm" variant="outline" className="h-8 text-xs gap-1">
                      <Link href={`/vendor/requisitions/${row.invitationId}`}>
                        <span>Open</span>
                        <ChevronRight className="size-3.5 text-[var(--text-muted)]" />
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

export function VendorRequisitionsWorkspace() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 w-full max-w-7xl mx-auto p-6 sm:p-8 text-center text-sm text-[var(--text-muted)]">
          Loading requirements...
        </div>
      }
    >
      <VendorRequisitionsContent />
    </Suspense>
  );
}
