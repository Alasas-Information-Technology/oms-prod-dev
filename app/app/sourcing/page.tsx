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
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { getCases } from "@/lib/sourcing/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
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

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {PAGE_HEAD}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{PAGE_DESC}</p>
        </div>

        {/* Scope Switcher using modern Button group */}
        {canViewAll && (
          <div
            role="group"
            aria-label="Case scope filter"
            className="inline-flex items-center p-1 rounded-xl border border-border bg-muted/40 self-start sm:self-auto shadow-2xs"
          >
            <Button
              type="button"
              variant={activeScope === "mine" ? "default" : "ghost"}
              size="sm"
              aria-pressed={activeScope === "mine"}
              onClick={() => {
                setScope("mine");
                updateView("scope", "mine");
              }}
              className="h-8 px-3 text-xs font-medium rounded-lg"
            >
              My cases
            </Button>
            <Button
              type="button"
              variant={activeScope === "all" ? "default" : "ghost"}
              size="sm"
              aria-pressed={activeScope === "all"}
              onClick={() => {
                setScope("all");
                updateView("scope", "all");
              }}
              className="h-8 px-3 text-xs font-medium rounded-lg"
            >
              All cases
            </Button>
          </div>
        )}
      </div>

      {/* Main Container Card */}
      <Card className="border border-border/80 shadow-xs">
        <CardHeader className="p-4 sm:p-5 border-b border-border/70 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            {/* Tabs Row using UI Button components */}
            <div
              role="group"
              aria-label="Sourcing case stages"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0"
            >
              {TABS.map((tab) => {
                const isActive = activeTab === tab.key;
                const count = data?.counts[tab.key];
                return (
                  <Button
                    key={tab.key}
                    type="button"
                    aria-pressed={isActive}
                    variant={isActive ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => {
                      setActiveTab(tab.key);
                      updateView("tab", tab.key);
                    }}
                    className={`h-9 px-3 text-xs font-medium rounded-lg transition-all gap-2 shrink-0 ${
                      isActive
                        ? "bg-primary/10 text-primary border border-primary/25 shadow-2xs font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <Badge
                      variant={isActive ? "default" : "outline"}
                      tone={isActive ? "accent" : "neutral"}
                      className="px-1.5 py-0 text-[10px] font-semibold h-4.5 rounded-full"
                    >
                      {count !== undefined ? count : "—"}
                    </Badge>
                  </Button>
                );
              })}
            </div>

            {/* Search Input using UI Input component */}
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
              <Input
                value={searchQuery}
                aria-label="Search sourcing cases"
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search request or role..."
                className="pl-9 h-9 text-xs sm:text-sm bg-background border-border/80 rounded-lg shadow-2xs"
              />
            </div>
          </div>

          {data && updating && (
            <p role="status" className="text-xs text-muted-foreground animate-pulse">
              Updating sourcing cases…
            </p>
          )}
        </CardHeader>

        <CardContent className="p-0">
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
                        <div className="mx-auto size-10 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground mb-3">
                          <FolderOpen className="size-5" />
                        </div>
                        <p className="text-sm font-medium text-foreground">
                          {activeTab === "TO_INVITE"
                            ? "Nothing to invite. When HR approves a Seasonal, Interim, Limited Term or Expert request of yours, it appears here."
                            : "No sourcing cases in this view."}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Approved workforce requisitions awaiting vendor engagement will automatically populate here.
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((item) => (
                    <TableRow
                      key={item.caseId}
                      className="border-b border-border/70 hover:bg-muted/30 transition-colors"
                    >
                      {/* Request & Role */}
                      <TableCell className="py-3.5 px-4">
                        <Link
                          href={`/app/sourcing/${item.caseId}`}
                          className="font-semibold text-sm text-primary hover:underline inline-block group"
                        >
                          <span>{item.requestNo}</span>
                          <ArrowRight className="inline-block size-3 ml-1 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                        </Link>
                        <span className="block text-xs text-muted-foreground mt-0.5">
                          {item.designation} ({item.level})
                        </span>
                      </TableCell>

                      {/* Positions */}
                      <TableCell className="py-3.5 px-4 text-xs sm:text-sm text-muted-foreground">
                        <span className="font-medium text-foreground">{item.positions}</span>{" "}
                        {item.positions === 1 ? "position" : "positions"}
                      </TableCell>

                      {/* Route Badge */}
                      <TableCell className="py-3.5 px-4">
                        <Badge
                          variant="outline"
                          tone="neutral"
                          className="text-xs font-normal border-border/90 py-0.5 px-2"
                        >
                          {item.route.name}
                        </Badge>
                      </TableCell>

                      {/* Department */}
                      <TableCell className="py-3.5 px-4 text-xs sm:text-sm text-muted-foreground">
                        <div className="flex items-center gap-1.5">
                          <Building className="size-3.5 text-muted-foreground/70 shrink-0" />
                          <span>{item.department}</span>
                        </div>
                      </TableCell>

                      {/* Stage */}
                      <TableCell className="py-3.5 px-4">
                        <Badge
                          variant="outline"
                          tone={
                            item.stageText?.toLowerCase().includes("collecting")
                              ? "accent"
                              : item.stageText?.toLowerCase().includes("cvs")
                              ? "success"
                              : item.stageText?.toLowerCase().includes("closed")
                              ? "neutral"
                              : "info"
                          }
                          className="text-xs font-medium py-0.5 px-2"
                        >
                          {item.stageText}
                        </Badge>
                      </TableCell>

                      {/* Deadline */}
                      <TableCell className="py-3.5 px-4 text-xs sm:text-sm text-muted-foreground">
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
                            className="h-8 px-3 text-xs font-medium shadow-2xs"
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
                            className="h-8 px-3 text-xs font-medium border-border hover:bg-muted/60 shadow-2xs"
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
                            className="h-8 px-3 text-xs text-muted-foreground cursor-not-allowed"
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
        </CardContent>
      </Card>
    </div>
  );
}

export default function SourcingCasesPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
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
