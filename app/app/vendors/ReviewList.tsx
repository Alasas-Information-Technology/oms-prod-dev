"use client";

import * as React from "react";
import Link from "next/link";
import {
  Clock,
  FileSearch,
  Hourglass,
  Search,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getReviewList } from "@/lib/vendor-compliance/api";
import type { ReviewListItem, ReviewTab } from "@/lib/vendor-compliance/types";
import { cn } from "@/lib/utils";

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "VN";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

const TONE_DOT_CLASS: Record<ReviewListItem["tone"], string> = {
  info: "bg-blue-600 dark:bg-blue-400",
  warning: "bg-amber-500 dark:bg-amber-400",
  danger: "bg-rose-600 dark:bg-rose-400",
  success: "bg-emerald-600 dark:bg-emerald-400",
  neutral: "bg-muted-foreground",
};

export default function VendorDocumentsReviewPage() {
  const [tab, setTab] = React.useState<ReviewTab>("WAITING");
  const [items, setItems] = React.useState<ReviewListItem[]>([]);
  const [counts, setCounts] = React.useState({
    WAITING: 0,
    REJECTED: 0,
    EXPIRING: 0,
  });
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [docTypeFilter, setDocTypeFilter] = React.useState("ALL");

  const load = React.useCallback(
    async (nextPage: number, append: boolean, fromEffect = false) => {
      if (!fromEffect) {
        if (!append) setLoading(true);
        setError(null);
      }
      try {
        const res = await getReviewList(tab, nextPage);
        setItems((prev) => (append ? [...prev, ...res.items] : res.items));
        setCounts(res.counts);
        setTotal(res.total);
        setPage(nextPage);
        setError(null);
      } catch {
        setError("Could not load vendor documents to check.");
      } finally {
        setLoading(false);
      }
    },
    [tab],
  );

  React.useEffect(() => {
    void Promise.resolve().then(() => load(1, false, true));
  }, [load]);

  const docTypes = React.useMemo(() => {
    const unique = new Set<string>();
    for (const item of items) {
      if (item.requirementName) unique.add(item.requirementName);
    }
    return Array.from(unique).sort();
  }, [items]);

  const filteredItems = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (docTypeFilter !== "ALL" && item.requirementName !== docTypeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.vendorName.toLowerCase().includes(q) ||
        item.requirementName.toLowerCase().includes(q) ||
        item.stateText.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, docTypeFilter]);

  const tabs: Array<{
    key: ReviewTab;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      key: "WAITING",
      label: "Waiting for check",
      count: counts.WAITING,
      icon: Hourglass,
    },
    { key: "REJECTED", label: "Rejected", count: counts.REJECTED, icon: XCircle },
    {
      key: "EXPIRING",
      label: "Expiring in 30 days",
      count: counts.EXPIRING,
      icon: Clock,
    },
  ];

  return (
    <div className="w-full space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            Vendor documents to check
          </h1>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Review uploaded supplier compliance documents, verify expiry dates,
            and approve or reject submissions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 font-medium text-primary">
            <span className="size-2 rounded-full bg-primary" />
            {counts.WAITING} Waiting for check
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
            <span className="size-2 rounded-full bg-rose-600 dark:bg-rose-400" />
            {counts.REJECTED} Rejected
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 font-medium text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
            <span className="size-2 rounded-full bg-amber-500 dark:bg-amber-400" />
            {counts.EXPIRING} Expiring in 30d
          </span>
        </div>
      </header>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div
            role="tablist"
            aria-label="Document status"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/40 p-0.5"
          >
            {tabs.map((t) => {
              const Icon = t.icon;
              const isActive = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    if (tab !== t.key) {
                      setLoading(true);
                      setDocTypeFilter("ALL");
                      setTab(t.key);
                    }
                  }}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors",
                    isActive
                      ? "bg-card font-semibold text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5" aria-hidden />
                  <span>{t.label}</span>
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[11px] tabular-nums">
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
            <div className="min-w-[200px] flex-1 sm:flex-initial">
              <Input
                type="search"
                inputSize="sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter vendor or document..."
                aria-label="Filter vendor or document"
                startIcon={<Search className="size-3.5" aria-hidden />}
                className="h-8 min-h-8 rounded-xl text-xs"
              />
            </div>

            <Select value={docTypeFilter} onValueChange={setDocTypeFilter}>
              <SelectTrigger
                aria-label="Document type"
                size="sm"
                className="h-8 w-auto min-w-[160px] rounded-xl bg-background text-xs"
              >
                <SelectValue placeholder="All document types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All document types</SelectItem>
                {docTypes.map((typeName) => (
                  <SelectItem key={typeName} value={typeName}>
                    {typeName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Table / States */}
        {loading ? (
          <div className="space-y-3 p-4">
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        ) : error ? (
          <div className="space-y-3 p-6 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void load(1, false)}
            >
              Retry
            </Button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-10 text-center text-xs text-muted-foreground">
            No documents in this tab.
          </div>
        ) : (
          <Table scrollLabel="Vendor documents to check" className="w-full text-xs">
            <TableHeader className="border-b border-border bg-muted/30 text-muted-foreground">
              <TableRow>
                <TableHead className="px-5 py-2.5 text-start font-medium normal-case tracking-normal">
                  Vendor
                </TableHead>
                <TableHead className="px-4 py-2.5 text-start font-medium normal-case tracking-normal">
                  Document &amp; Version
                </TableHead>
                <TableHead className="px-4 py-2.5 text-start font-medium normal-case tracking-normal">
                  Uploaded
                </TableHead>
                <TableHead className="px-4 py-2.5 text-start font-medium normal-case tracking-normal">
                  Expiry
                </TableHead>
                <TableHead className="px-4 py-2.5 text-start font-medium normal-case tracking-normal">
                  State
                </TableHead>
                <TableHead className="px-5 py-2.5 text-end font-medium normal-case tracking-normal">
                  Action
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-border">
              {filteredItems.map((row) => (
                <TableRow key={row.documentId} className="hover:bg-muted/20">
                  <TableCell className="px-5 py-3 align-middle">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/60 text-[11px] font-bold text-foreground"
                      >
                        {getInitials(row.vendorName)}
                      </span>
                      <Link
                        href={`/app/vendors/documents/${row.documentId}`}
                        className="font-medium text-foreground hover:underline"
                      >
                        {row.vendorName}
                      </Link>
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-3 align-middle">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">
                        {row.requirementName}
                      </span>
                      <span className="rounded-md border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                        v{row.version}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap px-4 py-3 align-middle text-muted-foreground">
                    {row.uploadedText}
                  </TableCell>
                  <TableCell className="whitespace-nowrap px-4 py-3 align-middle text-muted-foreground">
                    {row.expiryText ?? "No expiry"}
                  </TableCell>
                  <TableCell className="whitespace-nowrap px-4 py-3 align-middle">
                    <Badge
                      tone={row.tone}
                      className="gap-1.5 rounded-full border-transparent px-2.5 py-0.5 text-[11px] font-medium"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "size-1.5 rounded-full",
                          TONE_DOT_CLASS[row.tone] || TONE_DOT_CLASS.neutral,
                        )}
                      />
                      {row.stateText}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap px-5 py-3 text-end align-middle">
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 rounded-lg border-primary/30 bg-primary/10 px-3 text-xs font-medium text-foreground hover:bg-primary/20"
                    >
                      <Link href={`/app/vendors/documents/${row.documentId}`}>
                        <FileSearch className="size-3.5" aria-hidden />
                        <span>Review</span>
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {items.length < total && (
          <div className="flex justify-center border-t border-border p-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 rounded-xl px-4 text-xs"
              onClick={() => void load(page + 1, true)}
            >
              Show more
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
