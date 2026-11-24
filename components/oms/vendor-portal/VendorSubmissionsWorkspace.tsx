"use client";

import React, { useState, useEffect, Suspense } from "react";
import {
  FileText,
  Search,
  Download,
  AlertCircle,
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
import { getVendorSubmissions } from "@/lib/sourcing/api";
import { VendorSubmissionsResponse } from "@/lib/sourcing/types";
import { formatSourcingDate } from "@/lib/sourcing/date-utils";

function VendorSubmissionsContent() {
  const [data, setData] = useState<VendorSubmissionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  useEffect(() => {
    let active = true;
    const fetchSubmissions = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await getVendorSubmissions({
          status: statusFilter === "ALL" ? undefined : statusFilter,
        });
        if (active) {
          setData(res);
          setLoading(false);
        }
      } catch (err: unknown) {
        if (active) {
          const apiMsg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
          setError(apiMsg || "Failed to load candidate submissions.");
          setLoading(false);
        }
      }
    };

    fetchSubmissions();
    return () => {
      active = false;
    };
  }, [statusFilter]);

  const items = data?.items || [];

  const filteredItems = items.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.candidateRef.toLowerCase().includes(q) ||
      item.fullName.toLowerCase().includes(q) ||
      item.requestNo.toLowerCase().includes(q) ||
      item.designation.toLowerCase().includes(q)
    );
  });

  const renderStatusBadge = (status: string, statusText: string) => {
    if (statusText === "Under review") {
      return (
        <Badge className="bg-[var(--primary-dark)]/10 text-[var(--primary-dark)] border border-[var(--primary-dark)]/30 font-medium text-xs py-0.5 px-2">
          Under review
        </Badge>
      );
    }
    switch (status) {
      case "SUBMITTED":
        return (
          <Badge className="bg-[var(--success)]/10 text-[var(--success)] border border-[var(--success)]/30 font-medium text-xs py-0.5 px-2">
            {statusText || "Submitted"}
          </Badge>
        );
      case "WITHDRAWN":
        return (
          <Badge variant="outline" className="border-[var(--border)] text-[var(--text-muted)] text-xs py-0.5 px-2">
            {statusText || "Withdrawn"}
          </Badge>
        );
      case "REPLACED":
        return (
          <Badge variant="outline" className="border-[var(--border)] text-[var(--text-muted)] text-xs py-0.5 px-2">
            {statusText || "Replaced"}
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="border-[var(--border)] text-[var(--text-muted)] text-xs py-0.5 px-2">
            {statusText || status}
          </Badge>
        );
    }
  };

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto p-6 sm:p-8 space-y-6">
      {/* Page Header */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--text-primary)]">
          Candidate Submissions
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          All candidate CV profiles submitted by your agency across active and closed requirements.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-3">
        <div className="flex items-center gap-2">
          {["ALL", "SUBMITTED", "WITHDRAWN", "REPLACED"].map((st) => (
            <Button
              key={st}
              variant={statusFilter === st ? "default" : "ghost"}
              size="sm"
              onClick={() => setStatusFilter(st)}
              className="text-xs h-8 capitalize"
            >
              {st.toLowerCase().replace("_", " ")}
            </Button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-2.5 top-2.5 size-4 text-[var(--text-muted)]" />
          <Input
            placeholder="Search candidate, role, req..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-9 text-xs bg-[var(--surface)] border-[var(--border)]"
          />
        </div>
      </div>

      {/* Content Table / States */}
      {loading ? (
        <div className="py-16 text-center text-sm text-[var(--text-muted)]">
          Loading candidate submissions...
        </div>
      ) : error ? (
        <div className="p-6 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/5 text-sm text-[var(--danger)]">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="size-4" />
            <span>Error loading submissions</span>
          </div>
          <p className="mt-1 text-xs text-[var(--danger)]/80">{error}</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-16 text-center rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)]">
          <FileText className="size-10 text-[var(--text-muted)] mx-auto mb-3 opacity-60" />
          <p className="text-sm font-medium text-[var(--text-primary)]">
            No candidate submissions found.
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Submitted candidate profiles will appear here once uploaded for an invitation.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-sm">
          <Table>
            <TableHeader className="bg-[var(--surface-2)]/60">
              <TableRow className="border-b border-[var(--border)]">
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                  Reference
                </TableHead>
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                  Candidate name
                </TableHead>
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                  Request and role
                </TableHead>
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                  Submitted
                </TableHead>
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                  Status
                </TableHead>
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4 text-right">
                  File
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.map((row) => (
                <TableRow
                  key={row.candidateId}
                  className="border-b border-[var(--border)]/70 hover:bg-[var(--surface-2)]/40 transition-colors"
                >
                  <TableCell className="py-3 px-4 font-mono text-xs font-semibold text-[var(--primary-dark)]">
                    {row.candidateRef}
                  </TableCell>
                  <TableCell className="py-3 px-4 text-xs font-medium text-[var(--text-primary)]">
                    {row.fullName}
                  </TableCell>
                  <TableCell className="py-3 px-4">
                    <span className="font-mono text-xs font-semibold text-[var(--text-primary)] block">
                      {row.requestNo}
                    </span>
                    <span className="text-xs text-[var(--text-secondary)]">
                      {row.designation}
                    </span>
                  </TableCell>
                  <TableCell className="py-3 px-4 text-xs text-[var(--text-secondary)]">
                    {formatSourcingDate(row.submittedAt)}
                  </TableCell>
                  <TableCell className="py-3 px-4">
                    {renderStatusBadge(row.status, row.statusText)}
                  </TableCell>
                  <TableCell className="py-3 px-4 text-right">
                    <Button asChild size="sm" variant="ghost" className="h-7 text-xs gap-1">
                      <a
                        href={`/api/vendor/sourcing/candidates/${row.candidateId}/file`}
                        target="_blank"
                        rel="noreferrer"
                        download
                      >
                        <Download className="size-3.5 text-[var(--text-muted)]" />
                        <span>CV</span>
                      </a>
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

export function VendorSubmissionsWorkspace() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 w-full max-w-7xl mx-auto p-6 sm:p-8 text-center text-sm text-[var(--text-muted)]">
          Loading candidate submissions...
        </div>
      }
    >
      <VendorSubmissionsContent />
    </Suspense>
  );
}
