"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, RefreshCw, Search, Upload, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api/axios";
import { IntakeStatusBadge } from "@/components/intake/IntakeStatusBadge";
import { IntakeImportSheet } from "@/components/intake/IntakeImportSheet";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  displayOrNotGiven,
  formatIntakeDateDubai,
  formatPassportMask,
  getLocationTypeLabel,
} from "@/lib/intake/labels";

const DEFAULT_IMPORT_ENABLED = false;

export interface QueueSubmission {
  submission_id: string;
  round_id?: string;
  round_name?: string;
  vendor_id?: string;
  vendor_name: string;
  vendor_staff_no: string | null;
  passportMasked?: string | null;
  location_type?: string | null;
  full_name: string | null;
  status: string;
  match_result: string | null;
  submitted_at?: string | null;
  validation_json?: string | null;
  ocr_mismatch_json?: string | null;
  _warningCount?: number;
}

interface QueueCounts {
  needsReview: number;
  sentBack: number;
  approved: number;
  imported: number;
  linked: number;
  all: number;
}

interface RoundOption {
  roundId: string;
  name: string;
}

interface IntakeReviewQueueProps {
  initialRounds?: RoundOption[];
  onCountsChange?: (counts?: { needsReview: number; all: number }) => void;
}

function warningCount(s: QueueSubmission): number {
  let n = 0;
  try {
    const v = s.validation_json ? JSON.parse(s.validation_json) : null;
    if (Array.isArray(v?.warnings)) n += v.warnings.length;
    if (Array.isArray(v?.errors)) n += v.errors.length;
  } catch { /* ignore */ }
  try {
    const m = s.ocr_mismatch_json ? JSON.parse(s.ocr_mismatch_json) : null;
    if (Array.isArray(m)) n += m.length;
  } catch { /* ignore */ }
  return n;
}

function withWarningCounts(list: QueueSubmission[]): QueueSubmission[] {
  return list.map((s) => ({ ...s, _warningCount: warningCount(s) }));
}

export function IntakeReviewQueue({ initialRounds, onCountsChange }: IntakeReviewQueueProps) {
  const router = useRouter();
  const params = useSearchParams();

  const statusFilter = (params.get("status") || "NEEDS_REVIEW").toUpperCase();
  const roundId = params.get("roundId") || "";
  const vendorId = params.get("vendorId") || "";
  const matchFilter = (params.get("match") || "").toUpperCase();
  const warningsOnly = params.get("warnings") === "1";
  const q = params.get("q") || "";

  const [items, setItems] = useState<QueueSubmission[]>([]);
  const [counts, setCounts] = useState<QueueCounts>({
    needsReview: 0,
    sentBack: 0,
    approved: 0,
    imported: 0,
    linked: 0,
    all: 0,
  });
  const [rounds, setRounds] = useState<RoundOption[]>(initialRounds ?? []);
  const [importEnabled, setImportEnabled] = useState(DEFAULT_IMPORT_ENABLED);
  const [searchInput, setSearchInput] = useState(q);
  const [prevQ, setPrevQ] = useState(q);
  if (q !== prevQ) {
    setPrevQ(q);
    setSearchInput(q);
  }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  // Inline bulk feedback & send-back panel
  const [bulkSummary, setBulkSummary] = useState<string>("");
  const [sendBackOpen, setSendBackOpen] = useState(false);
  const [sendBackNote, setSendBackNote] = useState("");
  const [importOpen, setImportOpen] = useState(false);

  const updateParams = useCallback(
    (patch: Record<string, string>) => {
      const next = new URLSearchParams(params.toString());
      next.set("tab", "review");
      for (const [k, v] of Object.entries(patch)) {
        if (!v) next.delete(k);
        else next.set(k, v);
      }
      router.replace(`/app/workforce/intake?${next.toString()}`);
    },
    [params, router],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams();
      if (roundId) qs.set("roundId", roundId);
      if (vendorId) qs.set("vendorId", vendorId);
      const [subRes, cntRes, rndRes] = await Promise.all([
        api.get<{ items: QueueSubmission[] }>(`/intake/submissions${qs.toString() ? `?${qs.toString()}` : ""}`),
        api.get<QueueCounts>(`/intake/submissions/counts${qs.toString() ? `?${qs.toString()}` : ""}`),
        initialRounds?.length
          ? Promise.resolve({ data: { items: initialRounds } as { importEnabled?: boolean; items: RoundOption[] } })
          : api.get<{ importEnabled?: boolean; items: RoundOption[] }>("/intake/rounds"),
      ]);
      const nextCounts = cntRes.data ?? { needsReview: 0, sentBack: 0, approved: 0, imported: 0, linked: 0, all: 0 };
      setItems(withWarningCounts(subRes.data?.items ?? []));
      setCounts(nextCounts);
      setRounds(rndRes.data?.items ?? []);
      if (typeof rndRes.data?.importEnabled === "boolean") {
        setImportEnabled(rndRes.data.importEnabled);
      }
      onCountsChange?.(!roundId && !vendorId ? nextCounts : undefined);
    } catch {
      setError("Could not load the review queue. Try again.");
    } finally {
      setLoading(false);
    }
  }, [roundId, vendorId, initialRounds, onCountsChange]);

  useEffect(() => {
    if (searchInput === q) return;
    const t = setTimeout(() => updateParams({ q: searchInput }), 250);
    return () => clearTimeout(t);
  }, [searchInput, q, updateParams]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const qs = new URLSearchParams();
        if (roundId) qs.set("roundId", roundId);
        if (vendorId) qs.set("vendorId", vendorId);
        const [subRes, cntRes, rndRes] = await Promise.all([
          api.get<{ items: QueueSubmission[] }>(`/intake/submissions${qs.toString() ? `?${qs.toString()}` : ""}`),
          api.get<QueueCounts>(`/intake/submissions/counts${qs.toString() ? `?${qs.toString()}` : ""}`),
          initialRounds?.length
            ? Promise.resolve({ data: { items: initialRounds } as { importEnabled?: boolean; items: RoundOption[] } })
            : api.get<{ importEnabled?: boolean; items: RoundOption[] }>("/intake/rounds"),
        ]);
        if (!cancelled) {
          const nextCounts = cntRes.data ?? { needsReview: 0, sentBack: 0, approved: 0, imported: 0, linked: 0, all: 0 };
          setItems(withWarningCounts(subRes.data?.items ?? []));
          setCounts(nextCounts);
          setRounds(rndRes.data?.items ?? []);
          setImportEnabled(Boolean(rndRes.data?.importEnabled));
          setError("");
          onCountsChange?.(!roundId && !vendorId ? nextCounts : undefined);
        }
      } catch {
        if (!cancelled) setError("Could not load the review queue. Try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [roundId, vendorId, initialRounds, onCountsChange]);

  const vendorOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of items) {
      if (s.vendor_id && s.vendor_name) map.set(s.vendor_id, s.vendor_name);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [items]);

  const filtered = useMemo(() => {
    const search = searchInput.trim().toLowerCase();
    return items.filter((s) => {
      const st = String(s.status || "").toUpperCase();
      if (statusFilter === "NEEDS_REVIEW" && !["SUBMITTED", "IN_REVIEW"].includes(st)) return false;
      if (statusFilter === "SENT_BACK" && st !== "SENT_BACK") return false;
      if (statusFilter === "APPROVED" && st !== "APPROVED") return false;
      if (statusFilter === "IMPORTED" && !["IMPORTED", "LINKED"].includes(st)) return false;
      if (statusFilter === "SUBMITTED" && st !== "SUBMITTED") return false;
      if (matchFilter && String(s.match_result || "NONE").toUpperCase() !== matchFilter) return false;
      if (warningsOnly && (s._warningCount ?? 0) === 0) return false;
      if (search) {
        const hay = `${s.full_name || ""} ${s.passportMasked || ""} ${s.vendor_staff_no || ""} ${s.vendor_name || ""}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });
  }, [items, statusFilter, matchFilter, warningsOnly, searchInput]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedRows = useMemo(
    () => items.filter((s) => selectedSet.has(s.submission_id)),
    [items, selectedSet],
  );
  const approvedSelectedIds = useMemo(
    () => selectedRows.filter((s) => s.status === "APPROVED").map((s) => s.submission_id),
    [selectedRows],
  );

  const toggleAll = (checked: boolean) => {
    if (checked) setSelectedIds(filtered.map((s) => s.submission_id));
    else setSelectedIds([]);
  };

  const toggleOne = (id: string, checked: boolean) => {
    if (checked) setSelectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    else setSelectedIds((prev) => prev.filter((x) => x !== id));
  };

  const bulkApprove = async () => {
    if (selectedIds.length === 0) return;
    setBusy(true);
    setBulkSummary("");
    try {
      const res = await api.post<{
        results: Array<{ submissionId: string; ok: boolean; message?: string }>;
      }>("/intake/submissions/bulk-decision", {
        ids: selectedIds,
        decision: "APPROVE",
      });
      const results = res.data?.results ?? [];
      const approved = results.filter((r) => r.ok).length;
      const skipped = results.filter((r) => !r.ok);
      const summary =
        skipped.length > 0
          ? `${approved} approved, ${skipped.length} skipped (${skipped[0].message || "missing required checks"}).`
          : `${approved} ${approved === 1 ? "entry" : "entries"} approved.`;
      setBulkSummary(summary);
      toast.success(summary);
      setSelectedIds([]);
      await loadData();
    } catch {
      toast.error("Could not approve selected entries.");
    } finally {
      setBusy(false);
    }
  };

  const bulkSendBack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sendBackNote.trim()) {
      toast.error("Enter a note explaining what the vendor should fix.");
      return;
    }
    setBusy(true);
    try {
      const res = await api.post<{
        results: Array<{ submissionId: string; ok: boolean; message?: string }>;
      }>("/intake/submissions/bulk-decision", {
        ids: selectedIds,
        decision: "SEND_BACK",
        note: sendBackNote.trim(),
      });
      const sent = (res.data?.results ?? []).filter((r) => r.ok).length;
      toast.success(`Sent back ${sent} ${sent === 1 ? "entry" : "entries"}.`);
      setSendBackOpen(false);
      setSendBackNote("");
      setSelectedIds([]);
      await loadData();
    } catch {
      toast.error("Could not send back selected entries.");
    } finally {
      setBusy(false);
    }
  };

  const chips = [
    { key: "NEEDS_REVIEW", label: "Needs review", count: counts.needsReview },
    { key: "SENT_BACK", label: "Sent back", count: counts.sentBack },
    { key: "APPROVED", label: "Approved", count: counts.approved },
    { key: "IMPORTED", label: "Imported", count: counts.imported + counts.linked },
    { key: "ALL", label: "All", count: counts.all },
  ];

  const returnQuery = params.toString();

  return (
    <section id="intake-panel-review" role="tabpanel" aria-labelledby="intake-tab-review" className="space-y-4">
      {/* Status chips + search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter queue by status">
          {chips.map((c) => {
            const active = statusFilter === c.key;
            return (
              <button
                key={c.key}
                type="button"
                aria-pressed={active}
                onClick={() => updateParams({ status: c.key })}
                className={`min-h-9 rounded-full border px-3 text-xs font-medium transition-colors ${
                  active
                    ? "border-secondary bg-secondary text-white dark:border-primary dark:bg-primary dark:text-secondary"
                    : "border-border bg-background text-foreground hover:bg-muted/60"
                }`}
              >
                {c.label} <span className="opacity-75">{c.count}</span>
              </button>
            );
          })}
        </div>
        <div className="relative w-full lg:max-w-xs">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name or vendor"
            aria-label="Search review queue"
            className="min-h-10 ps-9"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <Select
          value={roundId || "__ALL__"}
          onValueChange={(v) => updateParams({ roundId: v === "__ALL__" ? "" : v })}
        >
          <SelectTrigger aria-label="Filter by batch" size="md" className="min-h-10 w-[190px] bg-background text-sm">
            <SelectValue placeholder="All batches" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__ALL__">All batches</SelectItem>
            {rounds.map((r) => (
              <SelectItem key={r.roundId} value={r.roundId}>
                {r.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={vendorId || "__ALL__"}
          onValueChange={(v) => updateParams({ vendorId: v === "__ALL__" ? "" : v })}
        >
          <SelectTrigger aria-label="Filter by vendor" size="md" className="min-h-10 w-[190px] bg-background text-sm">
            <SelectValue placeholder="All vendors" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__ALL__">All vendors</SelectItem>
            {vendorOptions.map((v) => (
              <SelectItem key={v.id} value={v.id}>
                {v.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={matchFilter || "__ALL__"}
          onValueChange={(v) => updateParams({ match: v === "__ALL__" ? "" : v })}
        >
          <SelectTrigger aria-label="Filter by match" size="md" className="min-h-10 w-[220px] bg-background text-sm">
            <SelectValue placeholder="All matches" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__ALL__">All matches</SelectItem>
            <SelectItem value="EXISTING_EMPLOYEE">Already in OMS</SelectItem>
            <SelectItem value="SAME_VENDOR_TWICE">Entered twice</SelectItem>
            <SelectItem value="OTHER_VENDOR">Also sent by another vendor</SelectItem>
          </SelectContent>
        </Select>

        <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm text-foreground">
          <Checkbox
            checked={warningsOnly}
            onCheckedChange={(v) => updateParams({ warnings: v ? "1" : "" })}
          />
          Has warnings
        </label>
      </div>

      {/* Bulk action summary */}
      {bulkSummary && (
        <div role="status" className="rounded-md border border-success/30 bg-success/10 p-3 text-sm text-success">
          {bulkSummary}
        </div>
      )}

      {/* Bulk selection bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-secondary/30 bg-secondary/5 p-3">
          <span className="text-sm font-medium text-foreground">
            {selectedIds.length} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" className="min-h-9" disabled={busy} onClick={() => void bulkApprove()}>
              <Check className="size-4" aria-hidden="true" />
              Approve
            </Button>
            <Button type="button" variant="outline" size="sm" className="min-h-9" disabled={busy} onClick={() => setSendBackOpen(true)}>
              Send back…
            </Button>
            {importEnabled && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-9"
                disabled={approvedSelectedIds.length === 0 || busy}
                onClick={() => setImportOpen(true)}
              >
                <Upload className="size-4" aria-hidden="true" />
                Import…{approvedSelectedIds.length > 0 ? ` (${approvedSelectedIds.length})` : ""}
              </Button>
            )}
            <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedIds([])}>
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Inline Send back form */}
      {sendBackOpen && (
        <form onSubmit={bulkSendBack} className="space-y-3 rounded-lg border border-warning/40 bg-warning/10 p-4">
          <Label htmlFor="bulk-sendback-note">Note for the vendor (applies to {selectedIds.length} selected entries)</Label>
          <Input
            id="bulk-sendback-note"
            value={sendBackNote}
            onChange={(e) => setSendBackNote(e.target.value)}
            placeholder="e.g. Upload a clearer passport copy"
            className="min-h-10 bg-background"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setSendBackOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={busy}>
              Send back entries
            </Button>
          </div>
        </form>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <span>{error}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => void loadData()}>
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Retry
          </Button>
        </div>
      )}

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-border bg-muted/20 p-6 text-center text-sm text-muted-foreground">
          No entries match the current filters.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-start text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th scope="col" className="w-10 p-3 text-start">
                  <Checkbox
                    aria-label="Select all entries"
                    checked={filtered.length > 0 && filtered.every((s) => selectedSet.has(s.submission_id))}
                    onCheckedChange={(v) => toggleAll(Boolean(v))}
                  />
                </th>
                <th scope="col" className="p-3 text-start font-medium">Name / passport</th>
                <th scope="col" className="p-3 text-start font-medium">Vendor</th>
                <th scope="col" className="p-3 text-start font-medium">Status</th>
                <th scope="col" className="p-3 text-start font-medium">Warnings</th>
                <th scope="col" className="p-3 text-start font-medium">Match</th>
                <th scope="col" className="p-3 text-start font-medium">Submitted</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => {
                const wc = s._warningCount ?? 0;
                const checked = selectedSet.has(s.submission_id);
                return (
                  <tr key={s.submission_id} className={`border-t border-border ${checked ? "bg-primary/5" : "hover:bg-muted/30"}`}>
                    <td className="p-3 align-top">
                      <Checkbox
                        checked={checked}
                        aria-label={`Select ${s.full_name || "Draft"}`}
                        onCheckedChange={(v) => toggleOne(s.submission_id, Boolean(v))}
                      />
                    </td>
                    <td className="p-3 align-top">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/app/workforce/intake/submissions/${encodeURIComponent(s.submission_id)}?back=${encodeURIComponent(returnQuery)}`}
                          className="font-medium text-foreground underline-offset-4 hover:text-secondary hover:underline dark:hover:text-primary"
                        >
                          <bdi>{s.full_name || "Draft"}</bdi>
                        </Link>
                        {s.location_type && (
                          <span className="inline-flex items-center rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                            {getLocationTypeLabel(s.location_type).hrLabel}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        <bdi>{s.passportMasked ? formatPassportMask(s.passportMasked) : displayOrNotGiven(s.vendor_staff_no)}</bdi>
                      </p>
                    </td>
                    <td className="p-3 align-top"><bdi>{s.vendor_name}</bdi></td>
                    <td className="p-3 align-top">
                      <IntakeStatusBadge kind="entry" code={s.status} />
                    </td>
                    <td className="p-3 align-top">
                      {wc > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-warning">
                          <AlertTriangle className="size-3.5" aria-hidden="true" />
                          {wc}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="p-3 align-top">
                      {s.match_result && s.match_result !== "NONE" ? (
                        <IntakeStatusBadge kind="match" code={s.match_result} />
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="p-3 align-top text-muted-foreground">
                      {s.submitted_at ? formatIntakeDateDubai(s.submitted_at) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {importEnabled && (
        <IntakeImportSheet
          open={importOpen}
          onOpenChange={setImportOpen}
          submissionIds={approvedSelectedIds}
          onDone={() => {
            setSelectedIds([]);
            void loadData();
          }}
        />
      )}
    </section>
  );
}
