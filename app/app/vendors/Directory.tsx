"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader } from "@/components/ui/loader";
import { Skeleton } from "@/components/ui/skeleton";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Plus,
  Search,
  CalendarClock,
  UserRoundX,
  X,
} from "lucide-react";
import { Label } from "@/components/ui/label";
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
import type { VendorDirectoryItem as Vendor } from "@/lib/vendor-portal/types";

import { accreditation } from "./accreditation";
import {
  CompareBar,
  CompareChoice,
  limit,
  type Selection,
} from "./CompareVendors";
const filters = [
  "q",
  "accreditation",
  "active",
  "licenceExpiring",
  "noAdmin",
] as const;
const empty = Object.fromEntries(filters.map((key) => [key, ""]));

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
      className={`group flex min-h-11 md:min-h-9 min-w-0 items-start justify-between gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 ${card ? "after:absolute after:inset-0 after:rounded-xl" : ""}`}
    >
      <span className="min-w-0 [overflow-wrap:anywhere]">
        <bdi className="block font-semibold leading-snug group-hover:underline">
          {vendor.name}
        </bdi>
        <bdi
          className="mt-0.5 block text-xs md:text-[11px] font-normal text-muted-foreground"
          dir="ltr"
        >
          {vendor.code}
        </bdi>
      </span>
      {card && (
        <ArrowUpRight
          className="size-4 shrink-0 text-muted-foreground rtl:-scale-x-100"
          aria-hidden
        />
      )}
    </Link>
  );
}

function facts(v: Vendor) {
  return {
    "Licence expiry": v.tradeLicenseExpiry ?? "Not recorded",
    "Required documents accepted": v.totalMandatory
      ? `${v.acceptedMandatory} of ${v.totalMandatory}`
      : "None required",
    "Portal users": v.portalUsers,
    Departments: v.departments,
  };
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
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-3 text-sm md:p-3">
        {items.map((v) => (
          <li key={v.vendorId}>
            <Card
              padding="none"
              surface="bordered"
              className="relative flex min-w-0 has-[[aria-checked=true]]:border-foreground has-[[aria-checked=true]]:bg-muted/40 flex-col gap-2 rounded-lg border border-border bg-card p-3.5 transition-colors hover:border-foreground/50 focus-within:border-foreground"
            >
              <VendorLink vendor={v} card />
              <dl className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="mb-1 text-xs text-muted-foreground">
                    Accreditation
                  </dt>
                  <dd>
                    <Accreditation v={v} />
                  </dd>
                </div>
                <div>
                  <dt className="mb-1 text-xs text-muted-foreground">
                    Vendor status
                  </dt>
                  <dd>
                    <VendorStatus v={v} />
                  </dd>
                </div>
              </dl>
              <dl className="mt-auto grid grid-cols-2 gap-x-3 gap-y-2 border-t border-border pt-2.5">
                {Object.entries(facts(v)).map(([label, value]) => (
                  <div key={label} className="flex flex-col">
                    <dt className="grow text-xs text-muted-foreground">
                      {label}
                    </dt>
                    <dd className="mt-0.5 text-xs font-medium tabular-nums">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
              <CompareChoice card vendor={v} selection={selection} />
            </Card>
          </li>
        ))}
      </ul>
    );
  return (
    <Table
      scrollLabel="Vendor directory"
      className="w-full min-w-[60rem] table-fixed text-start text-xs"
    >
      <TableCaption className="sr-only">
        Vendors and company compliance
      </TableCaption>
      <TableHeader className="border-b border-border bg-muted/60 text-xs text-muted-foreground">
        <TableRow>
          {[
            "Vendor",
            "Accreditation",
            "Vendor status",
            ...Object.keys(facts(items[0])),
          ].map((label) => (
            <TableHead
              key={label}
              scope="col"
              className="whitespace-normal normal-case tracking-normal text-foreground px-3 py-2 text-start font-semibold first:w-[24%] nth-2:w-[14%] nth-3:w-[14%] nth-4:w-[14%] nth-5:w-[14%] nth-6:text-end last:text-end"
            >
              {label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody className="divide-y">
        {items.map((v) => (
          <TableRow
            key={v.vendorId}
            className="hover:bg-muted/40 focus-within:bg-muted/40 has-[[aria-checked=true]]:bg-muted/60"
          >
            <TableHead
              scope="row"
              className="whitespace-normal normal-case tracking-normal text-foreground px-3 py-1.5 text-start"
            >
              <div className="flex items-center">
                <CompareChoice vendor={v} selection={selection} />
                <VendorLink vendor={v} />
              </div>
            </TableHead>
            <TableCell className="whitespace-normal text-xs px-3 py-3 align-top">
              <Accreditation v={v} />
            </TableCell>
            <TableCell className="whitespace-normal text-xs px-3 py-3 align-top">
              <VendorStatus v={v} />
            </TableCell>
            {Object.entries(facts(v)).map(([key, value], i) => (
              <TableCell
                key={key}
                className={`whitespace-normal text-xs px-3 py-2 tabular-nums ${i > 1 ? "text-end" : "text-start"}`}
              >
                {value}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function DirectoryHeader({ manage }: { manage: boolean }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-2 md:items-end md:gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
          Vendors
        </h1>
        <p className="mt-0.5 hidden text-xs text-muted-foreground md:block">
          Check accreditation, track licence expiries and compare vendors.
        </p>
      </div>
      {manage && (
        <Button
          asChild
          className="min-w-11 shrink-0 rounded-full px-2.5 max-md:min-h-11 sm:px-3 md:h-8 md:rounded-md md:text-xs"
        >
          <Link href="/app/vendors/new">
            <Plus aria-hidden />
            New vendor
          </Link>
        </Button>
      )}
    </header>
  );
}

export default function Directory({ manage }: { manage: boolean }) {
  const params = useSearchParams();
  const [picked, setPicked] = useState<Vendor[]>([]);
  const search = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const query = params.get("q") ?? "";
  useEffect(() => {
    if (search.current && search.current.value.trim() !== query)
      search.current.value = query;
  }, [query]);
  const panel = useRef<HTMLElement>(null);
  const [compact, setCompact] = useState(true);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setCompact(entry.contentRect.width < 960),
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
    queryKey: ["vendors", "directory", selected, page],
    queryFn: ({ signal }) =>
      directory({ ...selected, page: String(page) }, signal),
    placeholderData: keepPreviousData,
    retry: false,
  });
  const data = result.data;
  const loading = result.isPending || result.isPlaceholderData;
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
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const start = data ? (data.page - 1) * data.pageSize : 0;
  const first = Math.max(1, Math.min(page - 2, pages - 4));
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
      className="w-full min-w-0 space-y-3 bg-card px-3 py-4 text-foreground antialiased outline-none sm:px-6 sm:py-4 lg:px-8"
    >
      <DirectoryHeader manage={manage} />
      <div
        role="search"
        aria-label="Filter vendors"
        className="flex flex-wrap items-end gap-2"
      >
        <div className="flex min-w-0 flex-wrap gap-2 max-sm:w-full">
          {Object.entries({
            accreditation: { "": "All", ...accreditation },
            active: { "": "All", true: "Active", false: "Inactive" },
          }).map(([key, options]) => (
            <div key={key} className="grid min-w-0 grow gap-1">
              <Label className="text-xs font-medium" htmlFor={`vendor-${key}`}>
                {key === "active" ? "Vendor status" : "Accreditation"}
              </Label>
              <Select
                value={selected[key] || "all"}
                onValueChange={(value) =>
                  filter(key, value === "all" ? "" : value)
                }
              >
                <SelectTrigger
                  id={`vendor-${key}`}
                  size="sm"
                  className="w-full min-w-0 min-h-11 md:min-h-8 md:min-w-28"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(options).map(([value, label]) => (
                    <SelectItem key={value} value={value || "all"}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
        <div
          className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto"
          role="group"
          aria-label="Quick filters"
        >
          {Object.entries({
            licenceExpiring: "Licence expires within 60 days",
            noAdmin: "No active administrator",
          }).map(([key, label]) => {
            const Icon = key === "noAdmin" ? UserRoundX : CalendarClock;
            const active = selected[key] === "true";
            return (
              <Button
                key={key}
                variant="outline"
                aria-pressed={active}
                className="h-auto min-h-11 md:min-h-8 min-w-0 gap-2 whitespace-normal px-2 py-2 text-xs sm:px-3 md:py-1 aria-pressed:bg-foreground aria-pressed:text-background"
                onClick={() => filter(key, active ? "" : "true")}
              >
                <Icon aria-hidden className="size-4" />
                {label}
                {active && <X aria-hidden className="hidden size-4 sm:block" />}
              </Button>
            );
          })}
        </div>
      </div>
      {Object.keys(selected).length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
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
                  variant="ghost"
                  key={key}
                  type="button"
                  className="flex h-11 md:h-8 md:text-xs max-w-full items-center gap-2 rounded-lg bg-muted px-3 text-sm"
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
            className="min-h-11 underline"
            onClick={clear}
          >
            Clear all filters
          </Button>
        </div>
      )}
      <div className="min-w-0 md:overflow-hidden md:rounded-xl md:border md:border-border/80 md:bg-card">
        <div className="flex min-w-0 flex-wrap items-center gap-3 max-md:mb-3 md:border-b md:border-border/80 md:px-3 md:py-2">
          <div
            role="group"
            aria-label="Vendor list layout"
            className="flex rounded-lg border border-border/50 bg-muted/60 p-0.5"
          >
            {(["table", "cards"] as const).map((view) => {
              const Icon = view === "cards" ? LayoutGrid : List;
              return (
                <Button
                  key={view}
                  variant="ghost"
                  className="h-7 max-md:min-h-11 gap-1.5 px-2.5 text-xs aria-pressed:bg-card aria-pressed:shadow-sm aria-pressed:font-semibold"
                  aria-pressed={cards === (view === "cards")}
                  onClick={() => update({ view })}
                >
                  <Icon aria-hidden className="size-4" />
                  {view === "cards" ? "Cards" : "Table"}
                </Button>
              );
            })}
          </div>
          <p
            role="status"
            aria-atomic="true"
            className="flex items-center gap-1.5 text-xs font-medium tabular-nums"
          >
            {result.isFetching && <Loader size={16} decorative />}
            {result.isError
              ? null
              : loading || !data
                ? page > 1
                  ? `Loading page ${page}…`
                  : "Loading vendors…"
                : !data.items.length
                  ? null
                  : data.total === 1
                    ? "1 vendor"
                    : `${start + 1}–${start + data.items.length} of ${data.total} vendors`}
          </p>
          {!cards && !!data?.items.length && (
            <p className="me-auto hidden text-xs text-muted-foreground md:block">
              Select 2 or 3 vendors to compare
            </p>
          )}
          <form
            className="w-full min-w-0 md:ms-auto md:w-72"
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
              placeholder="Search by name, code or licence"
              className="h-11 bg-card pe-11 text-base md:h-8 md:pe-9 md:text-xs placeholder:text-muted-foreground"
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
                  className="grid size-11 p-0 md:size-8 place-items-center rounded-md hover:bg-muted"
                  aria-label="Search vendors"
                  type="submit"
                >
                  <Search aria-hidden className="size-4" />
                </Button>
              }
            />
          </form>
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
          ) : data && !data.items.length ? (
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
              <Results items={data.items} cards={cards} selection={selection} />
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
              {Array.from({ length: cards ? 6 : 12 }, (_, i) => (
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
        {data && pages > 1 && (
          <nav
            aria-label="Vendor pages"
            className="flex flex-wrap items-center justify-center gap-1 border-t border-border/80 py-2"
          >
            <Button
              variant="outline"
              className="min-h-11 md:h-8 md:min-h-8 md:px-3 md:text-xs"
              disabled={loading || page <= 1}
              onClick={() => update({ page: String(page - 1) }, true)}
            >
              <ChevronLeft aria-hidden />
              Previous
            </Button>
            <span className="px-2 text-sm sm:hidden">
              Page {page} of {pages}
            </span>
            {Array.from(
              { length: Math.min(pages, 5) },
              (_, i) => first + i,
            ).map((n) => (
              <Button
                key={n}
                className="hidden size-11 md:size-8 md:text-xs sm:inline-flex aria-[current=page]:bg-foreground aria-[current=page]:text-background"
                disabled={loading}
                aria-label={`Page ${n}`}
                aria-current={n === page ? "page" : undefined}
                variant="ghost"
                onClick={() => update({ page: String(n) }, true)}
              >
                {n}
              </Button>
            ))}
            <Button
              variant="outline"
              className="min-h-11 md:h-8 md:min-h-8 md:px-3 md:text-xs"
              disabled={loading || page >= pages}
              onClick={() => update({ page: String(page + 1) }, true)}
            >
              Next
              <ChevronRight aria-hidden />
            </Button>
          </nav>
        )}
      </div>
      {picked.length > 0 && (
        <CompareBar {...selection} clear={() => setPicked([])} />
      )}
    </section>
  );
}
