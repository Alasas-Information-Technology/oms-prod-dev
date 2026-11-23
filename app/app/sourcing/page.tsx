"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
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

const TABS = [
  { key: "TO_INVITE", label: "To invite" },
  { key: "COLLECTING", label: "Collecting" },
  { key: "CVS_RECEIVED", label: "CVs received" },
  { key: "CLOSED", label: "Closed" },
] as const;

type TabKey = (typeof TABS)[number]["key"];
const PAGE_SIZE = 20;

function SourcingCasesContent() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const canViewAll = Boolean(
    user?.permissions?.some((permission) => ["SOURCING_VIEW_ALL", "*", "ALL"].includes(permission))
  );

  const [activeTab, setActiveTab] = useState<TabKey>(
    () => TABS.find(({ key }) => key === searchParams.get("tab"))?.key ?? "TO_INVITE"
  );
  const [scope, setScope] = useState(() => searchParams.get("scope"));
  const activeScope = scope ?? (canViewAll ? "all" : "mine");
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get("q") ?? "");
  const [debouncedQuery, setDebouncedQuery] = useState(() => searchQuery.trim());
  const [page, setPage] = useState(() => Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1));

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
    queryKey: ["sourcing-cases", user?.userId, activeScope, activeTab, debouncedQuery, page] as const,
    enabled: !isAuthLoading,
    queryFn: ({ signal }) => getCases({
      tab: activeTab,
      scope: activeScope,
      q: debouncedQuery || undefined,
      page,
      pageSize: PAGE_SIZE,
    }, signal),
    retry: false,
    staleTime: 0,
    placeholderData: (previous, query) => {
      const key = query?.queryKey;
      return key?.[1] === user?.userId && key?.[2] === activeScope && key?.[3] === activeTab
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
  const errorMessage = isAxiosError(error) && typeof error.response?.data?.message === "string"
    ? error.response.data.message
    : "Could not load sourcing cases. Try again.";

  function updateView(key: "tab" | "scope", value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set(key, value);
    params.set("page", "1");
    setPage(1);
    router.replace(`?${params}`, { scroll: false });
  }

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            My sourcing
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Track and invite accredited service providers for approved personnel requirements.
          </p>
        </div>

        {/* Scope Switcher (when SOURCING_VIEW_ALL is held) */}
        {canViewAll && (
          <div className="inline-flex items-center p-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] self-start sm:self-auto">
            <button
              type="button"
              aria-pressed={activeScope === "mine"}
              onClick={() => { setScope("mine"); updateView("scope", "mine"); }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${activeScope === "mine"
                  ? "bg-[var(--surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
            >
              My cases
            </button>
            <button
              type="button"
              aria-pressed={activeScope === "all"}
              onClick={() => { setScope("all"); updateView("scope", "all"); }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${activeScope === "all"
                  ? "bg-[var(--surface)] text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
            >
              All cases
            </button>
          </div>
        )}
      </div>

      {/* Tabs & Search Row */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-[var(--border)] pb-2">
        {/* Navigation Tabs with Counts */}
        <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={isActive}
                onClick={() => { setActiveTab(tab.key); updateView("tab", tab.key); }}
                className={`flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border transition-all whitespace-nowrap min-h-[44px] ${isActive
                    ? "border-[var(--primary-dark)] text-[var(--primary-dark)] bg-[var(--primary-tint)]/40 font-semibold"
                    : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-2)]"
                  }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${isActive
                      ? "bg-[var(--primary-dark)] text-white"
                      : "bg-[var(--surface-2)] text-[var(--text-muted)]"
                    }`}
                >
                  {data?.counts[tab.key] ?? "—"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[var(--text-muted)] pointer-events-none" />
          <Input
            value={searchQuery}
            aria-label="Search sourcing cases"
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search request or role..."
            className="pl-9 min-h-[44px] text-sm bg-[var(--surface)]"
          />
        </div>
      </div>

      {data && updating && (
        <p role="status" className="text-xs text-muted-foreground">Updating sourcing cases…</p>
      )}

      {/* Table Container */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-[var(--surface-2)]/60">
              <TableRow className="border-b border-[var(--border)] hover:bg-transparent">
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                  Request and role
                </TableHead>
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                  Positions
                </TableHead>
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                  Route
                </TableHead>
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                  Department
                </TableHead>
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                  Stage
                </TableHead>
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4">
                  Deadline
                </TableHead>
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4 text-center">
                  CVs
                </TableHead>
                <TableHead className="font-semibold text-xs text-[var(--text-secondary)] py-3 px-4 text-right">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody aria-busy={loading || updating}>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-sm text-[var(--text-muted)]">
                    Loading sourcing cases...
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-sm text-[var(--danger)]">
                    <p role="alert">{errorMessage}</p>
                    <Button variant="outline" size="sm" className="mt-3" onClick={() => cases.refetch()}>
                      Retry
                    </Button>
                  </TableCell>
                </TableRow>
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-16 px-4">
                    <p className="text-sm font-medium text-[var(--text-secondary)] max-w-md mx-auto">
                      {activeTab === "TO_INVITE"
                        ? "Nothing to invite. When HR approves a Seasonal, Interim, Limited Term or Expert request of yours, it appears here."
                        : "No sourcing cases in this view."}
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item) => (
                    <TableRow
                      key={item.caseId}
                      className="border-b border-[var(--border)]/70 hover:bg-[var(--surface-2)]/40 transition-colors"
                    >
                      {/* Request & Role */}
                      <TableCell className="py-3.5 px-4">
                        <Link
                          href={`/app/sourcing/${item.caseId}`}
                          className="font-medium text-sm text-[var(--primary-dark)] hover:underline inline-block"
                        >
                          {item.requestNo}
                        </Link>
                        <span className="block text-xs text-[var(--text-secondary)] mt-0.5">
                          {item.designation} ({item.level})
                        </span>
                      </TableCell>

                      {/* Positions */}
                      <TableCell className="py-3.5 px-4 text-sm text-[var(--text-secondary)]">
                        {item.positions} {item.positions === 1 ? "position" : "positions"}
                      </TableCell>

                      {/* Route */}
                      <TableCell className="py-3.5 px-4">
                        <Badge
                          variant="outline"
                          className="border-[var(--border)] text-xs font-normal text-[var(--text-secondary)] py-0.5 px-2"
                        >
                          {item.route.name}
                        </Badge>
                      </TableCell>

                      {/* Department */}
                      <TableCell className="py-3.5 px-4 text-sm text-[var(--text-secondary)]">
                        {item.department}
                      </TableCell>

                      {/* Stage */}
                      <TableCell className="py-3.5 px-4 text-sm font-medium text-[var(--text-primary)]">
                        {item.stageText}
                      </TableCell>

                      {/* Deadline */}
                      <TableCell className="py-3.5 px-4 text-sm text-[var(--text-secondary)]">
                        {item.nextDeadlineText || "—"}
                      </TableCell>

                      {/* CVs */}
                      <TableCell className="py-3.5 px-4 text-sm font-semibold text-center text-[var(--text-primary)]">
                        {item.cvCount}
                      </TableCell>

                      {/* Action Button */}
                      <TableCell className="py-3.5 px-4 text-right">
                        {item.nextAction?.code === "INVITE" ? (
                          <Button
                            size="sm"
                            asChild
                            className="min-h-[38px] bg-[var(--primary-dark)] text-white hover:bg-[var(--primary-dark)]/90 text-xs font-medium"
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
                            className="min-h-[38px] text-xs font-medium border-[var(--border)] hover:bg-[var(--surface-2)]"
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
                            className="min-h-[38px] text-xs text-[var(--text-muted)] cursor-not-allowed"
                          >
                            CVs ready
                          </Button>
                        ) : null}
                      </TableCell>
                    </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination Bar */}
        {!cases.isPlaceholderData && total > PAGE_SIZE && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--border)] text-xs text-[var(--text-secondary)]">
            <div>
              Showing {(page - 1) * PAGE_SIZE + 1} to {Math.min(page * PAGE_SIZE, total)} of {total} cases
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                disabled={page <= 1 || updating}
                className="min-h-[36px] text-xs"
              >
                <ChevronLeft className="size-4 mr-1" />
                Previous
              </Button>
              <span className="font-medium text-[var(--text-primary)]">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                disabled={page >= totalPages || updating}
                className="min-h-[36px] text-xs"
              >
                Next
                <ChevronRight className="size-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SourcingCasesPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
          <div className="p-8 text-center text-sm text-[var(--text-muted)]">
            Loading sourcing cases...
          </div>
        </div>
      }
    >
      <SourcingCasesContent />
    </React.Suspense>
  );
}
