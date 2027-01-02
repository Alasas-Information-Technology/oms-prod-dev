import { useState } from "react";
import Link from "next/link";
import { Columns3, X } from "lucide-react";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import type { VendorDirectoryItem as Vendor } from "@/lib/vendor-portal/types";

import { accreditation } from "./accreditation";
import { useQuery } from "@tanstack/react-query";
import { directory } from "@/lib/api/vendors";

export const limit = 3;
export type Selection = { vendors: Vendor[]; toggle: (v: Vendor) => void };

export function CompareChoice({
  vendor,
  selection,
  card = false,
}: {
  vendor: Vendor;
  selection: Selection;
  card?: boolean;
}) {
  const checked = selection.vendors.some((v) => v.vendorId === vendor.vendorId);
  const disabled = !checked && selection.vendors.length === limit;
  return (
    <Label
      className={`relative flex min-h-11 md:min-h-8 md:text-xs shrink-0 items-center gap-2 text-sm font-medium ${card ? "w-fit" : "w-11 md:w-8 justify-center"} ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
    >
      <Checkbox
        className="size-4 cursor-inherit"
        checked={checked}
        disabled={disabled}
        onCheckedChange={() => selection.toggle(vendor)}
        aria-label={`Compare ${vendor.name} ${vendor.code}`}
      />
      {card && "Compare"}
    </Label>
  );
}

const rows: Record<string, (v: Vendor) => string | number> = {
  Accreditation: (v) =>
    accreditation[v.accreditationStatus] ?? v.accreditationStatus,
  "Vendor status": (v) => (v.isActive ? "Active" : "Inactive"),
  "Licence expiry": (v) => v.tradeLicenseExpiry ?? "Not recorded",
  "Required documents not yet accepted": (v) =>
    Math.max(0, v.totalMandatory - v.acceptedMandatory),
  "Required documents accepted": (v) =>
    v.totalMandatory
      ? `${v.acceptedMandatory} of ${v.totalMandatory}`
      : "None required",
  "Active administrator": (v) => (v.noAdmin ? "No" : "Yes"),
  "Portal users": (v) => v.portalUsers,
  Departments: (v) => v.departments,
  "Accreditation reason": (v) => v.accreditationReason || "Not provided",
};

export function CompareBar({
  vendors,
  toggle,
  clear,
}: Selection & { clear: () => void }) {
  return (
    <aside
      data-comparison-tray
      aria-label="Selected vendors"
      className="sticky bottom-2 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card px-4 py-2.5 shadow-lg"
    >
      <span
        className="w-full px-1 text-xs font-semibold text-foreground sm:w-auto sm:max-w-48"
        role="status"
      >
        {vendors.length === 1
          ? "Select one more vendor"
          : vendors.length === limit
            ? "3 selected. Remove one to choose another."
            : `${vendors.length} vendors selected`}
      </span>
      <div className="order-last flex w-full min-w-0 gap-1.5 overflow-x-auto sm:order-none sm:w-auto sm:flex-1">
        {vendors.map((v) => (
          <Button
            variant="ghost"
            key={v.vendorId}
            type="button"
            aria-label={`Remove ${v.name} ${v.code} from comparison`}
            onClick={() => toggle(v)}
            className="flex h-8 min-w-0 items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-2.5 text-xs text-foreground hover:bg-muted"
          >
            <bdi className="truncate max-sm:hidden">{v.name}</bdi>
            <bdi dir="ltr" className="truncate sm:hidden">
              {v.code}
            </bdi>
            <X aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
          </Button>
        ))}
      </div>
      <Button
        variant="outline"
        size="sm"
        className="h-9 rounded-xl border-border px-3 text-xs font-semibold sm:ms-auto"
        onClick={clear}
      >
        Clear selection
      </Button>
      <Dialog>
        <DialogTrigger asChild>
          <Button
            disabled={vendors.length < 2}
            size="sm"
            className="ms-auto h-9 gap-1.5 rounded-xl px-4 text-xs font-semibold sm:ms-0"
          >
            <Columns3 className="hidden size-3.5 sm:block" aria-hidden />
            Compare vendors
          </Button>
        </DialogTrigger>
        <DialogContent className="max-h-[90dvh] gap-4 p-3 sm:max-w-5xl sm:p-6">
          <div className="pe-8">
            <DialogTitle>Compare vendors</DialogTitle>
            <DialogDescription className="mt-1 text-sm">
              Open a vendor’s record by selecting its name.
            </DialogDescription>
          </div>
          <Comparison selected={vendors} />
        </DialogContent>
      </Dialog>
    </aside>
  );
}

// The detail route omits directory counts. Code search can return partial
// matches, so only accept the selected ID and stop on the final page.
async function currentVendor(vendor: Vendor, signal: AbortSignal) {
  for (let page = 1; ; page++) {
    const result = await directory(
      { q: vendor.code, page: String(page) },
      signal,
    );
    const match = result.items.find(
      (item) => item.vendorId === vendor.vendorId,
    );
    if (match) return match;
    if (!result.items.length || page * result.pageSize >= result.total)
      throw new Error("Vendor unavailable");
  }
}

function Comparison({ selected }: { selected: Vendor[] }) {
  const result = useQuery({
    queryKey: ["vendors", "compare", selected.map((v) => v.vendorId)],
    queryFn: ({ signal }) =>
      Promise.all(selected.map((v) => currentVendor(v, signal))),
    retry: false,
    gcTime: 0,
    refetchOnMount: "always",
  });
  const vendors = result.data ?? [];
  const [different, setDifferent] = useState(false);
  const fields = Object.entries(rows).filter(
    ([, value]) => !different || new Set(vendors.map(value)).size > 1,
  );

  if (result.isError)
    return (
      <div role="alert" className="space-y-3">
        <p>
          We couldn’t refresh all selected vendors. Retry or change your
          selection.
        </p>
        <Button variant="outline" onClick={() => result.refetch()}>
          Retry comparison
        </Button>
      </div>
    );
  if (result.isPending) return <p role="status">Refreshing vendor details…</p>;
  return (
    <>
      <Label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-medium">
        <Checkbox
          className="size-4"
          checked={different}
          onCheckedChange={(checked) => setDifferent(checked === true)}
        />
        Show differences only
      </Label>
      <div className="[&>[data-slot=table-container]]:overflow-visible">
        <Table
          scrollLabel="Vendor comparison"
          className="w-full table-fixed text-start text-xs sm:text-sm [overflow-wrap:anywhere]"
        >
          <TableHeader className="sticky -top-3 bg-card sm:-top-6">
            <TableRow>
              <TableHead
                scope="col"
                className="whitespace-normal normal-case tracking-normal text-foreground hidden w-1/4 px-3 py-3 text-start align-top text-muted-foreground md:table-cell"
              >
                Vendor
              </TableHead>
              {vendors.map((v) => (
                <TableHead
                  key={v.vendorId}
                  scope="col"
                  className="whitespace-normal normal-case tracking-normal text-foreground px-1 py-3 text-start align-top sm:px-3"
                >
                  <Link
                    prefetch={false}
                    className="block hover:underline underline-offset-4"
                    href={"/app/vendors/" + encodeURIComponent(v.vendorId)}
                  >
                    <bdi>{v.name}</bdi>
                  </Link>
                  <bdi
                    className="mt-2 block text-xs font-normal text-muted-foreground"
                    dir="ltr"
                  >
                    {v.code}
                  </bdi>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          {fields.map(([label, value]) => (
            <TableBody key={label} className="md:border-t md:border-border">
              <TableRow className="md:hidden">
                <TableHead
                  scope="rowgroup"
                  colSpan={vendors.length}
                  className="whitespace-normal normal-case tracking-normal text-foreground bg-muted px-2 py-2 text-start font-medium text-muted-foreground sm:px-3"
                >
                  {label}
                </TableHead>
              </TableRow>
              <TableRow>
                <TableHead
                  scope="row"
                  className="whitespace-normal normal-case tracking-normal text-foreground hidden bg-muted/50 px-3 py-3 text-start align-top font-medium md:table-cell"
                >
                  {label}
                </TableHead>
                {vendors.map((v) => (
                  <TableCell
                    key={v.vendorId}
                    className="whitespace-normal text-xs px-1 py-3 align-top tabular-nums sm:px-3"
                  >
                    {label === "Accreditation" ? (
                      <Badge
                        className="max-w-full whitespace-normal px-1 sm:px-2"
                        tone={
                          v.accreditationStatus === "APPROVED"
                            ? "success"
                            : v.accreditationStatus === "SUSPENDED"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {value(v)}
                      </Badge>
                    ) : (
                      <bdi>{value(v)}</bdi>
                    )}
                  </TableCell>
                ))}
              </TableRow>
            </TableBody>
          ))}
        </Table>
      </div>
      {!fields.length && (
        <p role="status" className="py-6 text-center text-sm">
          All fields match. Turn off “Show differences only” to see the full
          comparison.
        </p>
      )}
    </>
  );
}
