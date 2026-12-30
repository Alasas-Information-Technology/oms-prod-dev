"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader } from "@/components/ui/loader";
import { Skeleton } from "@/components/ui/skeleton";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  ChevronLeft,
  ChevronRight,
  Folder,
  Info,
  LayoutGrid,
  List,
  Plus,
  Search,
  CalendarClock,
  UserRoundX,
  X,
} from "lucide-react";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
  TableCaption,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Accreditation, VendorStatus } from "./VendorStatus";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { directory } from "@/lib/api/vendors";
import { cn } from "@/lib/utils";
import type { VendorDirectoryItem as Vendor } from "@/lib/vendor-portal/types";

import { accreditation } from "./accreditation";
import {
  CompareBar,
  CompareChoice,
  limit,
  type Selection,
} from "./CompareVendors";
import { Icon } from "@iconify/react";
const VENDOR_PAGE_SIZE = 6;

const filters = [
  "q",
  "accreditation",
  "active",
  "licenceExpiring",
  "noAdmin",
] as const;
const empty = Object.fromEntries(filters.map((key) => [key, ""]));

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "VN";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function DocsProgress({
  accepted,
  total,
  showPercent = false,
}: {
  accepted: number;
  total: number;
  showPercent?: boolean;
}) {
  const pct = total > 0 ? Math.min(100, Math.round((accepted / total) * 100)) : 0;
  const label = total ? `${accepted} of ${total}` : "None required";
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs font-medium tabular-nums">
        <span>{label}</span>
        {showPercent && total > 0 && (
          <span className="text-[11px] text-muted-foreground">{pct}%</span>
        )}
      </div>
      {total > 0 && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={`h-full rounded-full transition-all ${accepted >= total
                ? "bg-emerald-600 dark:bg-emerald-500"
                : "bg-primary"
              }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
}

function VendorLink({
  vendor,
  card = false,
}: {
  vendor: Vendor;
  card?: boolean;
}) {
  return (
    <Link
      href={"/app/vendors/" + encodeURIComponent(vendor.vendorId)}
      prefetch={false}
      className={`group flex min-w-0 items-center justify-between gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 ${card ? "after:absolute after:inset-0 after:rounded-2xl" : ""}`}
    >
      <span className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden
          className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/60 text-xs font-bold text-foreground"
        >
          {getInitials(vendor.name)}
        </span>
        <span className="min-w-0 [overflow-wrap:anywhere]">
          <bdi className="block truncate text-sm font-semibold leading-snug text-foreground group-hover:underline">
            {vendor.name}
          </bdi>
          <bdi
            className="mt-0.5 block text-xs font-normal text-muted-foreground"
            dir="ltr"
          >
            {vendor.code}
          </bdi>
        </span>
      </span>
      {card && (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors group-hover:border-primary/40 group-hover:text-foreground">
          <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden />
        </span>
      )}
    </Link>
  );
}

function Results({
  items,
  cards,
  selection,
}: {
  items: Vendor[];
  cards: boolean;
  selection: Selection;
}) {
  if (cards)
    return (
      <ul className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2 bg-background">
        {items.map((v) => (
          <li key={v.vendorId}>
            <Card
              padding="none"
              surface="bordered"
              className="relative flex min-w-0 flex-col gap-3.5 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/40 focus-within:border-primary has-[[aria-checked=true]]:border-primary has-[[aria-checked=true]]:bg-primary/5"
            >
              <VendorLink vendor={v} card />

              <dl className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="mb-1 text-[11px] font-medium text-muted-foreground">
                    Accreditation
                  </dt>
                  <dd>
                    <Accreditation v={v} hideReason />
                  </dd>
                </div>
                <div>
                  <dt className="mb-1 text-[11px] font-medium text-muted-foreground">
                    Vendor status
                  </dt>
                  <dd>
                    <VendorStatus v={v} />
                  </dd>
                </div>
              </dl>

              {v.accreditationReason && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/25 dark:text-amber-200">
                  <AlertTriangle
                    aria-hidden
                    className="mt-0.5 size-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                  />
                  <span className="leading-snug [overflow-wrap:anywhere]">
                    {v.accreditationReason}
                  </span>
                </div>
              )}

              <dl className="mt-auto grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-xl border border-border bg-muted/25 p-3">
                <div className="flex flex-col">
                  <dt className="text-[11px] text-muted-foreground">
                    Licence expiry
                  </dt>
                  <dd className="mt-0.5 text-xs font-medium tabular-nums">
                    {v.tradeLicenseExpiry ?? "Not recorded"}
                  </dd>
                </div>
                <div className="flex flex-col">
                  <dt className="text-[11px] text-muted-foreground">
                    Required docs accepted
                  </dt>
                  <dd className="mt-0.5">
                    <DocsProgress
                      accepted={v.acceptedMandatory}
                      total={v.totalMandatory}
                    />
                  </dd>
                </div>
                <div className="flex flex-col">
                  <dt className="text-[11px] text-muted-foreground">
                    Portal users
                  </dt>
                  <dd className="mt-0.5 text-xs font-medium tabular-nums">
                    {v.portalUsers}
                  </dd>
                </div>
                <div className="flex flex-col">
                  <dt className="text-[11px] text-muted-foreground">
                    Departments
                  </dt>
                  <dd className="mt-0.5 text-xs font-medium tabular-nums">
                    {v.departments}
                  </dd>
                </div>
              </dl>

              <div className="relative z-10 flex items-center justify-between border-t border-border/70 pt-2">
                <CompareChoice card vendor={v} selection={selection} />
                <Link
                  href={"/app/vendors/" + encodeURIComponent(v.vendorId)}
                  prefetch={false}
                  className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  View profile
                </Link>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    );
  return (
    <Table
      scrollLabel="Vendor directory"
      className="w-full text-start text-xs"
    >
      <TableCaption className="sr-only">
        Vendors and company compliance
      </TableCaption>
      <TableHeader className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
        <TableRow>
          <TableHead
            scope="col"
            className="min-w-[220px] whitespace-nowrap normal-case tracking-normal text-muted-foreground px-3 py-2.5 text-start font-medium"
          >
            Vendor
          </TableHead>
          <TableHead
            scope="col"
            className="whitespace-nowrap normal-case tracking-normal text-muted-foreground px-3 py-2.5 text-start font-medium"
          >
            Accreditation
          </TableHead>
          <TableHead
            scope="col"
            className="min-w-[130px] whitespace-nowrap normal-case tracking-normal text-muted-foreground px-3 py-2.5 text-start font-medium"
          >
            Status
          </TableHead>
          <TableHead
            scope="col"
            className="whitespace-nowrap normal-case tracking-normal text-muted-foreground px-3 py-2.5 text-start font-medium"
          >
            Licence expiry
          </TableHead>
          <TableHead
            scope="col"
            className="min-w-[125px] whitespace-nowrap normal-case tracking-normal text-muted-foreground px-3 py-2.5 text-start font-medium"
          >
            Required docs
          </TableHead>
          <TableHead
            scope="col"
            className="whitespace-nowrap normal-case tracking-normal text-muted-foreground px-3 py-2.5 text-end font-medium"
          >
            Users / Depts
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody className="divide-y divide-border">
        {items.map((v) => (
          <TableRow
            key={v.vendorId}
            className="hover:bg-muted/30 focus-within:bg-muted/30 has-[[aria-checked=true]]:bg-primary/5"
          >
            <TableHead
              scope="row"
              className="whitespace-normal normal-case tracking-normal text-foreground px-3 py-3 text-start align-middle"
            >
              <div className="flex items-center gap-2.5">
                <CompareChoice vendor={v} selection={selection} />
                <VendorLink vendor={v} />
              </div>
            </TableHead>
            <TableCell className="whitespace-nowrap text-xs px-3 py-3 align-middle">
              <Accreditation v={v} showPendingPopover />
            </TableCell>
            <TableCell className="whitespace-nowrap text-xs px-3 py-3 align-middle">
              <VendorStatus v={v} />
            </TableCell>
            <TableCell className="whitespace-nowrap text-xs px-3 py-3 align-middle tabular-nums">
              {v.tradeLicenseExpiry ?? "Not recorded"}
            </TableCell>
            <TableCell className="whitespace-nowrap text-xs px-3 py-3 align-middle">
              <DocsProgress
                accepted={v.acceptedMandatory}
                total={v.totalMandatory}
                showPercent
              />
            </TableCell>
            <TableCell className="whitespace-nowrap text-xs px-3 py-3 align-middle text-end tabular-nums">
              {v.portalUsers} / {v.departments}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function getPaginationItems(
  currentPage: number,
  totalPages: number,
): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const items: Array<number | "ellipsis"> = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);

  if (windowStart > 2) {
    items.push("ellipsis");
  }

  for (let pageNumber = windowStart; pageNumber <= windowEnd; pageNumber += 1) {
    items.push(pageNumber);
  }

  if (windowEnd < totalPages - 1) {
    items.push("ellipsis");
  }

  items.push(totalPages);
  return items;
}

function VendorPagination({
  loading,
  start,
  end,
  total,
  currentPage,
  totalPages,
  onPageChange,
}: {
  loading: boolean;
  start: number;
  end: number;
  total: number;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (loading && total <= 0) {
    return (
      <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-4 w-52 rounded-md" />
        <div className="flex items-center gap-1.5">
          <Skeleton className="h-8 w-16 rounded-lg" />
          <Skeleton className="h-8 w-8 rounded-lg" />
          <Skeleton className="h-8 w-8 rounded-lg" />
          <Skeleton className="h-8 w-16 rounded-lg" />
        </div>
      </div>
    );
  }

  if (total <= 0) {
    return null;
  }

  const pageItems = getPaginationItems(currentPage, totalPages);

  return (
    <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs font-medium tabular-nums text-muted-foreground">
        Showing {start}–{end} of {total} vendors
      </p>

      <nav
        aria-label="Vendor pages"
        className="flex flex-wrap items-center justify-between gap-2 sm:justify-end"
      >
        <span className="text-xs font-medium tabular-nums text-muted-foreground sm:hidden">
          Page {currentPage} of {totalPages}
        </span>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Previous page"
            disabled={loading || currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="h-8 gap-1 rounded-lg border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40"
          >
            <ChevronLeft className="size-3.5" aria-hidden />
            <span className="hidden sm:inline">Prev</span>
          </Button>

          <div className="hidden items-center gap-1 sm:flex">
            {pageItems.map((item, index) => {
              if (item === "ellipsis") {
                return (
                  <span
                    key={`ellipsis-${index}`}
                    aria-hidden="true"
                    className="px-1.5 text-xs text-muted-foreground"
                  >
                    …
                  </span>
                );
              }

              const isActive = item === currentPage;

              return (
                <Button
                  key={item}
                  type="button"
                  variant={isActive ? "default" : "outline"}
                  size="sm"
                  disabled={loading}
                  aria-label={`Page ${item}`}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => onPageChange(item)}
                  className={cn(
                    "h-8 min-w-8 rounded-lg px-2.5 text-xs font-semibold tabular-nums",
                    isActive
                      ? "border-primary bg-primary text-secondary hover:bg-primary/90"
                      : "border-border bg-background text-foreground hover:bg-muted",
                  )}
                >
                  {item}
                </Button>
              );
            })}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Next page"
            disabled={loading || currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            className="h-8 gap-1 rounded-lg border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-40"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="size-3.5" aria-hidden />
          </Button>
        </div>
      </nav>
    </div>
  );
}

export interface DirectoryCollection {
  orgUnitId: string;
  code: string;
  name: string;
  vendorCount: number;
}

export default function Directory({
  manage,
  collections = [],
  onOpenCollections,
  onTotalChange,
}: {
  manage: boolean;
  collections?: DirectoryCollection[];
  onOpenCollections?: (orgUnitId?: string) => void;
  onTotalChange?: (total: number) => void;
}) {
  const params = useSearchParams();
  const [picked, setPicked] = useState<Vendor[]>([]);
  const [collectionSearch, setCollectionSearch] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const query = params.get("q") ?? "";
  useEffect(() => {
    if (search.current && search.current.value.trim() !== query)
      search.current.value = query;
  }, [query]);
  const panel = useRef<HTMLElement>(null);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setCompact(entry.contentRect.width < 768),
    );
    observer.observe(panel.current!);
    return () => observer.disconnect();
  }, []);
  const cards = params.has("view") ? params.get("view") === "cards" : compact;
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const selected = Object.fromEntries(
    filters.filter((k) => params.get(k)).map((k) => [k, params.get(k)!]),
  );
  const result = useQuery({
    queryKey: ["vendors", "directory", selected, page, VENDOR_PAGE_SIZE],
    queryFn: async ({ signal }) => {
      const first = await directory(
        { ...selected, page: "1", pageSize: String(VENDOR_PAGE_SIZE) },
        signal,
      );
      const serverPageSize = Math.max(1, first.pageSize || VENDOR_PAGE_SIZE);
      if (serverPageSize <= VENDOR_PAGE_SIZE) {
        if (page === 1) return first;
        return directory(
          { ...selected, page: String(page), pageSize: String(VENDOR_PAGE_SIZE) },
          signal,
        );
      }

      const startIdx = (page - 1) * VENDOR_PAGE_SIZE;
      const endIdx = startIdx + VENDOR_PAGE_SIZE;
      const firstServerPage = Math.floor(startIdx / serverPageSize) + 1;
      const lastServerPage =
        Math.floor(Math.max(0, endIdx - 1) / serverPageSize) + 1;

      const pageA =
        firstServerPage === 1
          ? first
          : await directory(
              {
                ...selected,
                page: String(firstServerPage),
                pageSize: String(VENDOR_PAGE_SIZE),
              },
              signal,
            );

      let combined = pageA.items;
      if (lastServerPage > firstServerPage) {
        const pageB = await directory(
          {
            ...selected,
            page: String(lastServerPage),
            pageSize: String(VENDOR_PAGE_SIZE),
          },
          signal,
        );
        combined = [...combined, ...pageB.items];
      }

      const localOffset = startIdx - (firstServerPage - 1) * serverPageSize;
      return {
        ...first,
        page,
        pageSize: VENDOR_PAGE_SIZE,
        items: combined.slice(localOffset, localOffset + VENDOR_PAGE_SIZE),
      };
    },
    placeholderData: keepPreviousData,
    retry: false,
  });
  const data = result.data;
  const visibleItems = data ? data.items.slice(0, VENDOR_PAGE_SIZE) : [];
  const loading = result.isPending || result.isPlaceholderData;
  useEffect(() => {
    if (typeof data?.total === "number") {
      onTotalChange?.(data.total);
    }
  }, [data?.total, onTotalChange]);
  const selection: Selection = {
    vendors: picked.map(
      (item) => data?.items.find((v) => v.vendorId === item.vendorId) ?? item,
    ),
    toggle: (vendor) =>
      setPicked((current) =>
        current.some((v) => v.vendorId === vendor.vendorId)
          ? current.filter((v) => v.vendorId !== vendor.vendorId)
          : current.length < limit
            ? [...current, vendor]
            : current,
      ),
  };
  const pages = data ? Math.max(1, Math.ceil(data.total / VENDOR_PAGE_SIZE)) : 1;
  const start = data ? (data.page - 1) * VENDOR_PAGE_SIZE : 0;
  function update(changes: Record<string, string>, move = false) {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(changes)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(null, "", url);
    if (move) {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "start" });
    }
  }
  function filter(key: string, value: string) {
    update({ [key]: value, page: "" });
  }
  const clear = () => {
    clearTimeout(timer.current);
    if (search.current) search.current.value = "";
    update({ ...empty, page: "" });
  };
  const filteredCollections = collections.filter((group) => {
    const q = collectionSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      group.name.toLowerCase().includes(q) ||
      group.code.toLowerCase().includes(q)
    );
  });

  return (
    <section
      ref={panel}
      onFocusCapture={(event) => {
        const target = event.target;
        const tray = event.currentTarget.querySelector(
          "[data-comparison-tray]",
        );
        if (
          !tray ||
          tray.contains(target) ||
          !event.currentTarget.contains(target)
        )
          return;
        requestAnimationFrame(() => {
          if (document.activeElement !== target || !tray.isConnected) return;
          const rect = target.getBoundingClientRect();
          const bar = tray.getBoundingClientRect();
          if (rect.bottom > bar.top && rect.top < bar.bottom) {
            target.scrollIntoView({
              block: "center",
              inline: "nearest",
              behavior: "instant",
            });
          }
        });
      }}
      tabIndex={-1}
      aria-label="Vendor directory"
      className="w-full min-w-0 text-foreground antialiased outline-none"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1 space-y-3 pt-2">
          <div
            role="search"
            aria-label="Filter vendors"
            className="flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Quick accreditation status"
                className="inline-flex gap-1 rounded-xl border border-border bg-muted/40 p-0.5"
              >
                {[
                  { label: "All", value: "" },
                  { label: "Accredited", value: "APPROVED" },
                  { label: "Needs Action", value: "PENDING" },
                ].map((item) => {
                  const isSelected = (selected.accreditation ?? "") === item.value;
                  return (
                    <Button
                      key={item.label}
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-pressed={isSelected}
                      onClick={() => filter("accreditation", item.value)}
                      className="h-8 rounded-lg px-2 text-xs font-medium text-muted-foreground aria-pressed:bg-card aria-pressed:font-semibold aria-pressed:text-foreground aria-pressed:shadow-2xs"
                    >
                      {item.label}
                    </Button>
                  );
                })}
              </div>

              {Object.entries({
                accreditation: { "": "All", ...accreditation },
                active: { "": "All", true: "Active", false: "Inactive" },
              }).map(([key, options]) => (
                <Select
                  key={key}
                  value={selected[key] || "all"}
                  onValueChange={(value) =>
                    filter(key, value === "all" ? "" : value)
                  }
                >
                  <SelectTrigger
                    id={`vendor-${key}`}
                    aria-label={key === "active" ? "Vendor status" : "Accreditation"}
                    size="sm"
                    className="h-9 w-auto min-w-[100px] rounded-xl bg-card text-xs"
                  >
                    <span className="flex items-center gap-1 truncate">
                      <span className="text-muted-foreground">
                        {key === "active" ? "Status:" : "Accreditation:"}
                      </span>
                      <SelectValue />
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(options).map(([value, label]) => (
                      <SelectItem key={value} value={value || "all"}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ))}
            </div>

            <div className="flex items-center gap-2 max-sm:w-full">
              <div
                role="group"
                aria-label="Vendor list layout"
                className="inline-flex rounded-xl border border-border bg-muted/40 p-0.5"
              >
                {(["table", "cards"] as const).map((view) => {
                  const Icon = view === "cards" ? LayoutGrid : List;
                  return (
                    <Button
                      key={view}
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 gap-1.5 rounded-lg px-2.5 text-xs text-muted-foreground aria-pressed:bg-card aria-pressed:font-semibold aria-pressed:text-foreground aria-pressed:shadow-2xs"
                      aria-pressed={cards === (view === "cards")}
                      onClick={() => update({ view })}
                    >
                      <Icon aria-hidden className="size-3.5" />
                      {view === "cards" ? "Cards" : "List"}
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>
          {Object.keys(selected).length > 0 && (
            <div className="flex flex-wrap items-center gap-2 px-4 py-1 bg-surface border border-border rounded-xl">
              {Object.entries(selected)
                .filter(([k]) => ["q", "active", "accreditation"].includes(k))
                .map(([key, value]) => {
                  const label =
                    key === "q"
                      ? `Search: ${value}`
                      : key === "active"
                        ? value === "true"
                          ? "Active"
                          : "Inactive"
                        : (accreditation[value as keyof typeof accreditation] ??
                          value);
                  return (
                    <Button
                      variant="outline"
                      key={key}
                      type="button"
                      className="flex h-6  text-xs max-w-full items-center gap-2 rounded-lg bg-muted px-3"
                      aria-label={`Remove ${label}`}
                      onClick={() => {
                        if (key === "q") clearTimeout(timer.current);
                        filter(key, "");
                      }}
                    >
                      <bdi className="truncate">{label}</bdi>
                      <X aria-hidden className="size-4 shrink-0" />
                    </Button>
                  );
                })}
              <Button
                variant="ghost"
                className="min-h-6 max-h-8 underline text-xs bg-red-600/10 border-red-200"
                onClick={clear}
              >
                <Icon icon="solar:restart-broken" className="text-red-400" />
                Clear
              </Button>
            </div>
          )}
          <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/20 px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <p
                  role="status"
                  aria-atomic="true"
                  className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground tabular-nums"
                >
                  {result.isFetching ? (
                    <Loader size={14} decorative />
                  ) : (
                    <Info aria-hidden className="size-3.5 shrink-0" />
                  )}
                  {result.isError
                    ? null
                    : loading || !data
                      ? page > 1
                        ? `Loading page ${page}…`
                        : "Loading vendors…"
                      : !visibleItems.length
                        ? null
                        : data.total === 1
                          ? "1 vendor"
                          : `${start + 1}–${start + visibleItems.length} of ${data.total} vendors`}
                </p>
                {!!visibleItems.length && (
                  <p className="hidden text-xs text-muted-foreground sm:block">
                    · Select 2 or 3 vendors to compare
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 max-md:w-full">
                {picked.length > 0 && (
                  <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                    {picked.length} of {limit} selected
                  </span>
                )}
                <form
                  className="w-full min-w-0 md:w-64"
                  onSubmit={(e) => {
                    e.preventDefault();
                    clearTimeout(timer.current);
                    filter(
                      "q",
                      String(new FormData(e.currentTarget).get("q")).trim(),
                    );
                  }}
                >
                  <Input
                    inputSize="sm"
                    type="search"
                    ref={search}
                    name="q"
                    defaultValue={selected.q}
                    aria-label="Search vendors"
                    placeholder="Search vendors, codes or licences..."
                    className="h-8 rounded-xl bg-background pe-9 text-xs placeholder:text-muted-foreground"
                    onChange={(e) => {
                      clearTimeout(timer.current);
                      const value = e.target.value.trim();
                      if (value === query) return;
                      if (!value) filter("q", "");
                      else timer.current = setTimeout(() => filter("q", value), 300);
                    }}
                    endIcon={
                      <Button
                        variant="ghost"
                        className="grid size-8 place-items-center rounded-lg p-0 hover:bg-muted"
                        aria-label="Search vendors"
                        type="submit"
                      >
                        <Search aria-hidden className="size-3.5" />
                      </Button>
                    }
                  />
                </form>
              </div>
            </div>
            <div aria-busy={loading}>
              {result.isError ? (
                <div role="alert" className="space-y-3 py-10 text-center">
                  <p className="font-semibold">We couldn’t load the vendor list.</p>
                  <p className="text-sm text-muted-foreground">
                    If the problem continues, contact your system administrator.
                  </p>
                  <Button
                    variant="outline"
                    className="min-h-11 md:h-8 md:min-h-8 md:px-3 md:text-xs"
                    onClick={() => result.refetch()}
                  >
                    Reload vendors
                  </Button>
                </div>
              ) : data && !visibleItems.length ? (
                <div className="space-y-3 py-10 text-center" role="status">
                  {page > 1 ? (
                    <>
                      <p>This page is no longer available.</p>
                      <Button
                        variant="outline"
                        className="min-h-11 md:h-8 md:min-h-8 md:px-3 md:text-xs"
                        onClick={() => update({ page: "" })}
                      >
                        Go to the first page
                      </Button>
                    </>
                  ) : Object.keys(selected).length ? (
                    <>
                      <p className="font-semibold">No matching vendors</p>
                      <p className="text-sm text-muted-foreground">
                        {selected.q
                          ? "Check the spelling or try a shorter name, code or licence number."
                          : "Remove a filter to broaden your search."}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-semibold">No vendors yet</p>
                      <p className="text-sm text-muted-foreground">
                        {manage
                          ? "Select New vendor to add the first vendor."
                          : "Vendors will appear here when they’re added."}
                      </p>
                    </>
                  )}
                </div>
              ) : data ? (
                <div inert={loading} className={loading ? "opacity-50" : undefined}>
                  <Results items={visibleItems} cards={cards} selection={selection} />
                </div>
              ) : (
                <div
                  aria-hidden
                  className={
                    cards
                      ? "grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-3 md:p-3"
                      : "grid gap-3 p-3"
                  }
                >
                  {Array.from({ length: VENDOR_PAGE_SIZE }, (_, i) => (
                    <Skeleton
                      key={i}
                      className={
                        cards
                          ? "h-72 motion-reduce:after:animate-none"
                          : "h-10 motion-reduce:after:animate-none"
                      }
                    />
                  ))}
                </div>
              )}
            </div>
            {!result.isError && (
              <VendorPagination
                loading={loading}
                start={data && visibleItems.length > 0 ? start + 1 : 0}
                end={data ? start + visibleItems.length : 0}
                total={data?.total ?? 0}
                currentPage={page}
                totalPages={pages}
                onPageChange={(nextPage) => update({ page: String(nextPage) }, true)}
              />
            )}
          </div>
          {picked.length > 0 && (
            <CompareBar {...selection} clear={() => setPicked([])} />
          )}
        </div>

        <aside
          aria-label="Collections"
          className={cn(
            "h-full overflow-y-auto relative hidden bg-background lg:block w-full shrink-0 space-y-3 lg:w-56 border-l border-border pl-5",
            cards ? "max-h-[calc(100vh+520px)]" : "max-h-[calc(100vh-200px)]",
          )}
        >
          <div className="bg-background lg:sticky lg:top-0 space-y-2.5 pb-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">
                Collections
              </h2>
              {onOpenCollections && (
                <button
                  type="button"
                  aria-label="Manage department collections"
                  onClick={() => onOpenCollections()}
                  className="flex size-7 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Plus className="size-3.5" aria-hidden />
                </button>
              )}
            </div>
            <Input
              type="search"
              inputSize="sm"
              value={collectionSearch}
              onChange={(e) => setCollectionSearch(e.target.value)}
              placeholder="Search collections..."
              aria-label="Search collections"
              startIcon={<Search className="size-3.5" aria-hidden />}
              className="h-8 min-h-8 rounded-lg text-xs"
            />
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={clear}
              className="flex w-full flex-col items-start gap-1 rounded-2xl border border-primary bg-primary/5 p-3.5 text-left transition-colors"
            >
              <Folder className="size-4 text-foreground" aria-hidden />
              <span className="mt-1 text-xs font-semibold text-foreground">
                All Vendors
              </span>
              <span className="text-[11px] text-muted-foreground">
                {data?.total ?? 0} vendors · {collections.length} departments
              </span>
            </button>

            {filteredCollections.length === 0 ? (
              <p className="px-1 py-3 text-center text-xs text-muted-foreground">
                No matching collections.
              </p>
            ) : (
              filteredCollections.map((group) => (
                <button
                  key={group.orgUnitId}
                  type="button"
                  onClick={() => onOpenCollections?.(group.orgUnitId)}
                  className="flex w-full flex-col items-start gap-1 rounded-2xl border border-border bg-card p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-muted/30"
                >
                  <Building2 className="size-4 text-muted-foreground" aria-hidden />
                  <span className="mt-1 text-xs font-semibold text-foreground">
                    {group.name}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {group.vendorCount} {group.vendorCount === 1 ? "vendor" : "vendors"}
                  </span>
                </button>
              ))
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
