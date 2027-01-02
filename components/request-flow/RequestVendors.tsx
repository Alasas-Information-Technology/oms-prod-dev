"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { type RequestVendors as VendorData, type RequestVendorSummary, type VendorSelection, vendorSelectionFrom } from "@/lib/request-flow/vendors";
import { vendorErrors } from "@/lib/api/vendor-groups";

const PAGE_SIZES = [12, 24, 48];
const filterClass = "flex min-w-0 flex-col gap-1.5 text-sm font-medium";
const selectClass = "min-h-11 w-full rounded-md border border-[var(--field-border)] bg-surface-2 px-3 focus-visible:ring-2 focus-visible:ring-ring";
const vendorOrder = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
type Availability = "available" | "unavailable" | "all";
type SelectionFilter = "all" | "selected" | "unselected";
type LicenceFilter = "all" | "warning" | "clear";

function indexVendors(data?: VendorData) {
  const byId = new Map(
    [...(data?.chosen ?? []), ...(data?.available ?? [])].map(vendor => [vendor.vendorId, vendor]),
  );
  for (const vendor of data?.unavailable ?? []) {
    byId.set(vendor.vendorId, { code: "", ...byId.get(vendor.vendorId), ...vendor, eligible: false });
  }
  return Array.from(byId.values(), vendor => ({
    ...vendor,
    searchText: `${vendor.name} ${vendor.code} ${vendor.reasonText ?? ""}`.toLowerCase(),
  })).sort((a, b) => vendorOrder.compare(a.name, b.name)
    || vendorOrder.compare(a.code, b.code) || a.vendorId.localeCompare(b.vendorId));
}

export function RequestVendorNames({ vendors }: { vendors?: RequestVendorSummary | null }) {
  if (!vendors || (!vendors.names.length && !vendors.ignoredText)) return null;
  return <div className="min-w-0 space-y-1 break-words text-sm">
    {vendors.names.length > 0 && <p><strong>Vendors:</strong> {vendors.names.map((name, index) => <bdi key={index}>{index > 0 && ", "}{name}</bdi>)}</p>}
    {vendors.singleSourceReason && <p><strong>Why only one vendor?</strong> {vendors.singleSourceReason}</p>}
    {vendors.ignoredText && <p>{vendors.ignoredText}</p>}
  </div>;
}

export function RequestVendorsPanel({ data, selection, error, loading, unavailable, onRetry, onChange }: {
  data?: VendorData;
  selection?: VendorSelection;
  error?: unknown;
  loading: boolean;
  unavailable: boolean;
  onRetry: () => void;
  onChange: (input: VendorSelection) => void;
}) {
  const [search, setSearch] = useState("");
  const [availability, setAvailability] = useState<Availability>("available");
  const [selectionFilter, setSelectionFilter] = useState<SelectionFilter>("all");
  const [licenceFilter, setLicenceFilter] = useState<LicenceFilter>("all");
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [page, setPage] = useState(0);
  const [pageEntry, setPageEntry] = useState("");
  const [vendorToFocus, setVendorToFocus] = useState<string | null>(null);
  const resultsStatus = useRef<HTMLParagraphElement>(null);
  const selected = selection ?? (data && vendorSelectionFrom(data));
  const selectedIds = useMemo(() => new Set(selected?.vendorIds), [selected?.vendorIds]);
  const vendors = useMemo(() => indexVendors(data), [data]);
  const query = search.trim().toLowerCase();
  const matches = useMemo(() => vendors.filter(vendor => {
    if (!vendor.searchText.includes(query)) return false;
    if (availability !== "all" && vendor.eligible !== (availability === "available")) return false;
    if (selectionFilter !== "all" && selectedIds.has(vendor.vendorId) !== (selectionFilter === "selected")) return false;
    return licenceFilter === "all" || (vendor.eligible && Boolean(vendor.reasonText) === (licenceFilter === "warning"));
  }), [vendors, query, availability, selectionFilter, licenceFilter, selectedIds]);
  const lastPage = Math.max(0, Math.ceil(matches.length / pageSize) - 1);
  const currentPage = Math.min(page, lastPage);
  const start = currentPage * pageSize;
  const visibleVendors = matches.slice(start, start + pageSize);
  const pageNumber = Number(pageEntry);
  const canJump = /^[0-9]+$/.test(pageEntry) && pageNumber >= 1 && pageNumber <= lastPage + 1;
  const hasCustomFilters = Boolean(search) || availability !== "available" || selectionFilter !== "all" || licenceFilter !== "all";
  const errors = vendorErrors(error);
  const reasonErrors = errors.filter(e => e.code === "SINGLE_SOURCE_REASON_REQUIRED");

  useEffect(() => {
    if (!vendorToFocus) return;
    const row = document.getElementById(`request-vendor-${vendorToFocus}`);
    row?.focus();
  }, [vendorToFocus, currentPage, availability, selectionFilter, licenceFilter, query]);

  function goToPage(nextPage: number) {
    setPage(nextPage);
    setPageEntry("");
    setVendorToFocus(null);
  }

  function clearFilters() {
    setSearch("");
    setAvailability("available");
    setSelectionFilter("all");
    setLicenceFilter("all");
    goToPage(0);
  }

  function jumpToPage() {
    if (!canJump) return;
    goToPage(pageNumber - 1);
    resultsStatus.current?.focus();
  }

  function revealVendor(vendorId: string) {
    const index = vendors.findIndex(vendor => vendor.vendorId === vendorId);
    if (index < 0) return;
    setSearch("");
    setAvailability("all");
    setSelectionFilter("all");
    setLicenceFilter("all");
    goToPage(Math.floor(index / pageSize));
    setVendorToFocus(vendorId);
    // The row can already be visible when the same error is opened again.
    document.getElementById(`request-vendor-${vendorId}`)?.focus();
  }

  return <section id="request-vendor-selection" tabIndex={-1} aria-labelledby="request-vendors-title" className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-4 text-foreground sm:p-5">
    <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
      <div className="min-w-0 space-y-1">
        <h2 id="request-vendors-title" className="text-lg font-semibold">Vendors for this request</h2>
        <p className="max-w-prose text-sm text-muted-foreground">These vendors receive the request when it is approved. You can only pick vendors your department works with.</p>
      </div>
      {data?.department && selected && vendors.length > 0 && (
        <p role="status" className="shrink-0 text-sm font-medium tabular-nums">{selectedIds.size} of at most {data.maxVendors} selected</p>
      )}
    </header>
    {loading && <p role="status">Loading vendors…</p>}
    {unavailable && <div role="alert" className="space-y-2"><p>Couldn’t load vendors for this request.</p><Button type="button" variant="outline" className="min-h-11" onClick={onRetry}>Try again</Button></div>}
    {error != null && <div role="alert" className="space-y-1 text-sm">
      <p>Couldn’t save the vendor selection.</p>
      {errors.map((item, i) => <p key={i}>
        {item.vendorId && vendors.some(vendor => vendor.vendorId === item.vendorId) ? (
          <button type="button" className="min-h-11 text-start underline underline-offset-2" onClick={() => revealVendor(item.vendorId!)}>{item.message}</button>
        ) : item.code === "SINGLE_SOURCE_REASON_REQUIRED" && selectedIds.size === 1 ? (
          <a className="underline" href="#vendor-reason">{item.message}</a>
        ) : item.message}
      </p>)}
    </div>}
    {data && selected && <>
      {!data.department ? <p>{data.emptyText || "Your unit isn't under a department, so no vendors can be picked. Ask the system administrator."}</p>
        : !vendors.length ? <p>{data.emptyText || "No vendors yet. Section heads in this department can't pick vendors until some are added."} Ask Procurement or your department head.</p>
          : <>
            {selectedIds.size === 1 && <div className="space-y-2 border-t border-border pt-4">
              <label htmlFor="vendor-reason" className="font-medium">Why only one vendor?</label>
              <Textarea id="vendor-reason" disabled={!data.editable} required minLength={10} maxLength={300} aria-invalid={reasonErrors.length ? true : undefined}
                aria-describedby="vendor-reason-hint" value={selected.singleSourceReason ?? ""} onChange={event => onChange({ ...selected, singleSourceReason: event.target.value })} />
              <p id="vendor-reason-hint" className="text-sm text-muted-foreground">{reasonErrors.map(item => item.message).join(" ") || "Use 10 to 300 characters."}</p>
            </div>}
            <div className="space-y-3 border-t border-border pt-4">
              <Input type="search" label="Search vendors" placeholder="Name, code or reason" inputSize="lg" startIcon={<Search aria-hidden="true" />} value={search}
                onChange={event => { setSearch(event.target.value); goToPage(0); }} />
              <div className="flex flex-wrap items-end gap-3">
                <label className={`${filterClass} grow basis-36`}>
                  Availability
                  <select className={selectClass} value={availability}
                    onChange={event => { setAvailability(event.target.value as Availability); goToPage(0); }}>
                    <option value="available">Available vendors</option>
                    <option value="unavailable">Can&apos;t be picked</option>
                    <option value="all">All vendors</option>
                  </select>
                </label>
                <label className={`${filterClass} grow basis-36`}>
                  Selection
                  <select className={selectClass} value={selectionFilter}
                    onChange={event => { setSelectionFilter(event.target.value as SelectionFilter); goToPage(0); }}>
                    <option value="all">Any selection</option>
                    <option value="selected">Selected</option>
                    <option value="unselected">Unselected</option>
                  </select>
                </label>
                <label className={`${filterClass} grow basis-40`}>
                  Licence warning
                  <select className={selectClass} value={licenceFilter}
                    onChange={event => { setLicenceFilter(event.target.value as LicenceFilter); goToPage(0); }}>
                    <option value="all">Any licence status</option>
                    <option value="warning">Eligible with warning</option>
                    <option value="clear">Eligible without warning</option>
                  </select>
                </label>
                {hasCustomFilters && <Button type="button" variant="ghost" className="min-h-11" onClick={clearFilters}>Reset filters</Button>}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                <p ref={resultsStatus} role="status" tabIndex={-1} className="text-sm tabular-nums text-muted-foreground">
                  {matches.length ? `Showing ${start + 1}–${start + visibleVendors.length} of ${matches.length.toLocaleString()} vendors` : "No matching vendors"}
                </p>
                {matches.length > 0 && <label className="flex items-center gap-2 text-sm">
                  Rows per page
                  <select className="min-h-11 rounded-md border border-[var(--field-border)] bg-card px-2 focus-visible:ring-2 focus-visible:ring-ring"
                    value={pageSize} onChange={event => { setPageSize(Number(event.target.value)); goToPage(0); }}>
                    {PAGE_SIZES.map(size => <option key={size} value={size}>{size}</option>)}
                  </select>
                </label>}
              </div>
              {lastPage > 0 && <nav aria-label="Vendor pages" className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm tabular-nums">Page {currentPage + 1} of {lastPage + 1}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <input aria-label="Jump to page" inputMode="numeric" value={pageEntry} placeholder={String(currentPage + 1)}
                    className="h-11 w-16 rounded-md border border-[var(--field-border)] bg-card px-2 text-center text-sm tabular-nums focus-visible:ring-2 focus-visible:ring-ring"
                    onChange={event => setPageEntry(event.target.value)}
                    onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); jumpToPage(); } }} />
                  <Button type="button" variant="outline" className="min-h-11" aria-label="Go to page" disabled={!canJump} onClick={jumpToPage}>Go</Button>
                  <Button type="button" variant="outline" size="icon" className="size-11" aria-label="Previous page" disabled={currentPage === 0}
                    onClick={() => goToPage(currentPage - 1)}>
                    <ChevronLeft aria-hidden="true" className="rtl:rotate-180" />
                  </Button>
                  <Button type="button" variant="outline" size="icon" className="size-11" aria-label="Next page" disabled={currentPage === lastPage}
                    onClick={() => goToPage(currentPage + 1)}>
                    <ChevronRight aria-hidden="true" className="rtl:rotate-180" />
                  </Button>
                </div>
              </nav>}
              {!matches.length && <p className="py-2 text-sm">
                {hasCustomFilters ? "Change the filters or try a different search."
                  : "No vendors in this group can be picked right now. Choose “Can’t be picked” to see why."}
              </p>}
              {visibleVendors.length > 0 && <fieldset className="min-w-0 divide-y border-y border-border" disabled={!data.editable}>
                <legend className="sr-only">Pick vendors</legend>
                {visibleVendors.map(vendor => {
                  const checked = selectedIds.has(vendor.vendorId);
                  const messages = errors.filter(item => item.vendorId === vendor.vendorId);
                  const rowId = `request-vendor-${vendor.vendorId}`;
                  const metadata = [vendor.code, vendor.licenceText].filter(Boolean);
                  const copy = <span className="min-w-0 [overflow-wrap:anywhere]">
                    <span className="block font-medium"><bdi>{vendor.name}</bdi></span>
                    {metadata.length > 0 && <span className="block text-sm text-muted-foreground">
                      {metadata.map((value, index) => <bdi key={index}>{index > 0 && " · "}{value}</bdi>)}
                    </span>}
                    {(!vendor.eligible || vendor.reasonText) && <span className="block text-sm text-muted-foreground">{vendor.reasonText || "Can’t be picked"}</span>}
                  </span>;
                  return <div key={vendor.vendorId} id={rowId} tabIndex={-1} className="min-w-0 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
                    {vendor.eligible || checked ? <label className="flex min-h-11 items-center gap-3 px-2 py-2 has-checked:bg-muted/50">
                      <input type="checkbox" checked={checked} aria-invalid={messages.length ? true : undefined}
                        aria-describedby={messages.length ? `${rowId}-error` : undefined} disabled={!checked && selectedIds.size >= data.maxVendors}
                        className="size-4 shrink-0 accent-primary focus-visible:ring-2 focus-visible:ring-ring"
                        onChange={() => {
                          if (selectionFilter !== "all") resultsStatus.current?.focus();
                          onChange({ ...selected, vendorIds: checked ? selected.vendorIds.filter(id => id !== vendor.vendorId) : [...selected.vendorIds, vendor.vendorId] });
                        }} />
                      {copy}
                    </label> : <div className="flex min-h-11 items-center py-2 ps-9 pe-2">{copy}</div>}
                    {messages.length > 0 && <p className="px-2 pb-2 text-sm text-destructive" id={`${rowId}-error`}>{messages.map(item => item.message).join(" ")}</p>}
                  </div>;
                })}
              </fieldset>}
            </div>
          </>}
    </>}
  </section>;
}
