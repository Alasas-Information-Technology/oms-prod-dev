"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import api from "@/lib/api/axios";
import { Badge } from "@/components/ui/badge";
import { INTAKE_TERMS } from "@/lib/intake/labels";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export interface PickerVendor {
  vendorId: string;
  code: string;
  name: string;
  maskedEmail: string | null;
  hasEmail: boolean;
  accreditationStatus: string | null;
  inOpenRound: boolean;
}

interface IntakeVendorPickerProps {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  excludeIds?: string[];
}

function accreditationMeta(status?: string | null): { label: string; tone: "success" | "warning" | "neutral" } {
  const s = String(status || "").toUpperCase();
  if (s === "APPROVED" || s === "ACCREDITED") return { label: "Accredited", tone: "success" };
  if (s === "PENDING") return { label: "Not accredited yet", tone: "warning" };
  if (s === "SUSPENDED") return { label: "Not accredited", tone: "neutral" };
  return { label: "Not checked", tone: "neutral" };
}

export function IntakeVendorPicker({
  selectedIds,
  onChange,
  excludeIds = [],
}: IntakeVendorPickerProps) {
  const [vendors, setVendors] = useState<PickerVendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get<{ items: PickerVendor[] }>("/intake/vendor-picker");
      setVendors(res.data?.items ?? []);
    } catch {
      setError("Could not load vendors. Try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const res = await api.get<{ items: PickerVendor[] }>("/intake/vendor-picker");
        if (!cancelled) {
          setVendors(res.data?.items ?? []);
          setError("");
        }
      } catch {
        if (!cancelled) setError("Could not load vendors. Try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  const excludeSet = useMemo(() => new Set(excludeIds.map((x) => x.toLowerCase())), [excludeIds]);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vendors.filter((v) => {
      if (excludeSet.has(v.vendorId.toLowerCase())) return false;
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        v.code.toLowerCase().includes(q) ||
        (v.maskedEmail || "").toLowerCase().includes(q)
      );
    });
  }, [vendors, query, excludeSet]);

  const toggle = (vendorId: string, checked: boolean) => {
    if (checked) {
      if (!selectedSet.has(vendorId)) onChange([...selectedIds, vendorId]);
    } else {
      onChange(selectedIds.filter((id) => id !== vendorId));
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search vendor name or code"
            aria-label="Search vendors"
            className="min-h-11 ps-9"
          />
        </div>
        <p className="text-sm text-muted-foreground">
          Vendor not listed?{" "}
          <a
            href="/app/vendors/new"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-secondary underline-offset-4 hover:underline dark:text-primary"
          >
            Create it in Vendors
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-md border border-border bg-muted/20 p-6 text-center text-sm text-muted-foreground">
          No matching active vendors found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-start text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th scope="col" className="w-10 p-3 text-start font-medium">
                  <span className="sr-only">Select</span>
                </th>
                <th scope="col" className="p-3 text-start font-medium">Vendor</th>
                <th scope="col" className="p-3 text-start font-medium">Contact email</th>
                <th scope="col" className="p-3 text-start font-medium">Accreditation</th>
                <th scope="col" className="p-3 text-start font-medium">Open {INTAKE_TERMS.batch}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((v) => {
                const acc = accreditationMeta(v.accreditationStatus);
                const checked = selectedSet.has(v.vendorId);
                const domId = `vendor-pick-${v.vendorId.toLowerCase()}`;
                return (
                  <tr
                    key={v.vendorId}
                    className={`border-t border-border transition-colors ${
                      !v.hasEmail ? "bg-muted/30 text-muted-foreground" : checked ? "bg-primary/5" : "hover:bg-muted/30"
                    }`}
                  >
                    <td className="p-3 align-top">
                      <Checkbox
                        id={domId}
                        checked={checked}
                        disabled={!v.hasEmail}
                        onCheckedChange={(val) => toggle(v.vendorId, Boolean(val))}
                        aria-label={`Select ${v.name}`}
                      />
                    </td>
                    <td className="p-3 align-top">
                      <label
                        htmlFor={domId}
                        className={`block font-medium ${v.hasEmail ? "cursor-pointer text-foreground" : "text-muted-foreground"}`}
                      >
                        <bdi>{v.name}</bdi>
                      </label>
                      <span className="text-xs text-muted-foreground"><bdi>{v.code}</bdi></span>
                      {!v.hasEmail && (
                        <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
                          Add a contact email in Vendors first.{" "}
                          <a
                            href={`/app/vendors/${encodeURIComponent(v.vendorId)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline underline-offset-2"
                          >
                            Open vendor
                          </a>
                        </p>
                      )}
                    </td>
                    <td className="p-3 align-top">
                      {v.hasEmail ? <bdi>{v.maskedEmail}</bdi> : "Not given"}
                    </td>
                    <td className="p-3 align-top">
                      <Badge tone={acc.tone}>{acc.label}</Badge>
                    </td>
                    <td className="p-3 align-top">
                      {v.inOpenRound ? (
                        <Badge tone="info">Already in an open {INTAKE_TERMS.batch}</Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
