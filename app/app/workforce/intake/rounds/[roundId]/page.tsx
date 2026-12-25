"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Check,
  Copy,
  Download,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Send,
  X,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api/axios";
import { Breadcrumb } from "@/components/shared/Breadcrumb";
import { IntakeStatusBadge } from "@/components/intake/IntakeStatusBadge";
import { IntakeVendorPicker } from "@/components/intake/IntakeVendorPicker";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatIntakeDateDubai,
  formatRelativeDaysDubai,
  INTAKE_TERMS,
} from "@/lib/intake/labels";

interface VendorCounts {
  draft: number;
  toReview: number;
  sentBack: number;
  approved: number;
  imported: number;
  total: number;
}

interface RoundVendor {
  roundVendorId: string;
  vendorId: string;
  vendorCode: string;
  vendorName: string;
  maskedEmail: string | null;
  hasEmail: boolean;
  linkState: string;
  linkSentAt: string | null;
  firstOpenedAt: string | null;
  lastOpenedAt: string | null;
  lockedUntil: string | null;
  tokenRevokedAt: string | null;
  submissionCount: number;
  statusCounts?: VendorCounts;
}

interface RoundSummary {
  invited: number;
  opened: number;
  submitted: number;
  toReview: number;
  approved: number;
  imported: number;
  total: number;
}

interface RoundDetail {
  roundId: string;
  name: string;
  instructions: string | null;
  status: string;
  closesAt: string;
  retentionDays: number;
  openedAt: string | null;
  closedAt: string | null;
  summary?: RoundSummary;
  vendors: RoundVendor[];
}

interface IssuedLinkPanel {
  vendorName: string;
  maskedEmail: string;
  url: string;
}

function MiniProgressBar({ counts }: { counts?: VendorCounts }) {
  const total = counts?.total ?? 0;
  if (total === 0) return <span className="text-muted-foreground">—</span>;
  const seg = (n: number) => `${Math.max(0, (n / total) * 100)}%`;
  return (
    <div className="min-w-24 space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-foreground">{total} {total === 1 ? "entry" : "entries"}</span>
      </div>
      <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
        {counts!.imported > 0 && <div className="bg-emerald-700" style={{ width: seg(counts!.imported) }} />}
        {counts!.approved > 0 && <div className="bg-emerald-400" style={{ width: seg(counts!.approved) }} />}
        {counts!.toReview > 0 && <div className="bg-sky-600" style={{ width: seg(counts!.toReview) }} />}
        {counts!.sentBack > 0 && <div className="bg-amber-500" style={{ width: seg(counts!.sentBack) }} />}
        {counts!.draft > 0 && <div className="bg-slate-400/70" style={{ width: seg(counts!.draft) }} />}
      </div>
    </div>
  );
}

export default function IntakeRoundDetailPage() {
  const { roundId } = useParams<{ roundId: string }>();
  const [round, setRound] = useState<RoundDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Side sheet: Add vendors
  const [addOpen, setAddOpen] = useState(false);
  const [newVendorIds, setNewVendorIds] = useState<string[]>([]);

  // Inline link issued panel
  const [issuedLink, setIssuedLink] = useState<IssuedLinkPanel | null>(null);
  const [copied, setCopied] = useState(false);

  // Resend confirmation
  const [confirmResendId, setConfirmResendId] = useState<string | null>(null);

  // Edit round/message inline panel
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editInstructions, setEditInstructions] = useState("");
  const [editReason, setEditReason] = useState("");

  const fetchRound = useCallback(async () => {
    const res = await api.get<RoundDetail>(`/intake/rounds/${encodeURIComponent(roundId)}`);
    return res.data;
  }, [roundId]);

  const reload = useCallback(async () => {
    try {
      const data = await fetchRound();
      setRound(data);
      setError("");
    } catch {
      setError(`Could not load this intake ${INTAKE_TERMS.batch}.`);
    } finally {
      setLoading(false);
    }
  }, [fetchRound]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const data = await fetchRound();
        if (!cancelled) {
          setRound(data);
          setError("");
        }
      } catch {
        if (!cancelled) setError(`Could not load this intake ${INTAKE_TERMS.batch}.`);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [fetchRound]);

  const openRound = async () => {
    setBusyKey("open");
    try {
      await api.post(`/intake/rounds/${encodeURIComponent(roundId)}/open`);
      toast.success("Batch opened.");
      await reload();
    } catch {
      toast.error("Could not open this batch.");
    } finally {
      setBusyKey(null);
    }
  };

  const closeRound = async () => {
    setBusyKey("close");
    try {
      await api.post(`/intake/rounds/${encodeURIComponent(roundId)}/close`);
      toast.success("Batch closed.");
      await reload();
    } catch {
      toast.error("Could not close this batch.");
    } finally {
      setBusyKey(null);
    }
  };

  const sendLink = async (vendor: RoundVendor) => {
    setBusyKey(`send:${vendor.roundVendorId}`);
    setConfirmResendId(null);
    try {
      const res = await api.post<{
        link: string;
        emailSent?: boolean;
        emailError?: string;
        maskedEmail?: string;
      }>(
        `/intake/round-vendors/${encodeURIComponent(vendor.roundVendorId)}/send-link`,
      );
      const rawPath = res.data?.link || "";
      const fullUrl =
        typeof window !== "undefined" && rawPath.startsWith("/")
          ? `${window.location.origin}${rawPath}`
          : rawPath;
      setIssuedLink({
        vendorName: vendor.vendorName,
        maskedEmail: res.data?.maskedEmail || vendor.maskedEmail || "the vendor contact",
        url: fullUrl,
      });
      setCopied(false);
      if (res.data?.emailSent === false) {
        toast.warning(
          `Link created, but email was not sent: ${res.data.emailError || "check email settings."}`,
        );
      } else {
        toast.success(`Link sent to ${res.data?.maskedEmail || vendor.maskedEmail || vendor.vendorName}.`);
      }
      await reload();
    } catch {
      toast.error("Could not send the vendor link.");
    } finally {
      setBusyKey(null);
    }
  };

  const sendAllUnsent = async () => {
    if (!round) return;
    const unsent = round.vendors.filter((v) => v.linkState === "NOT_SENT" && v.hasEmail);
    if (unsent.length === 0) {
      toast.info("Every vendor with an email already has a link.");
      return;
    }
    setBusyKey("send-all");
    try {
      let sent = 0;
      let failed = 0;
      for (const v of unsent) {
        const res = await api.post<{ emailSent?: boolean }>(
          `/intake/round-vendors/${encodeURIComponent(v.roundVendorId)}/send-link`,
        );
        if (res.data?.emailSent === false) {
          failed++;
        } else {
          sent++;
        }
      }
      if (failed > 0) {
        toast.warning(`Created ${sent + failed} link(s): ${sent} emailed, ${failed} not emailed.`);
      } else {
        toast.success(`Sent ${sent} ${sent === 1 ? "link" : "links"}.`);
      }
      await reload();
    } catch {
      toast.error("Could not send all pending links.");
    } finally {
      setBusyKey(null);
    }
  };

  const revokeLink = async (vendor: RoundVendor) => {
    setBusyKey(`revoke:${vendor.roundVendorId}`);
    try {
      await api.post(`/intake/round-vendors/${encodeURIComponent(vendor.roundVendorId)}/revoke`);
      toast.success(`Revoked link for ${vendor.vendorName}.`);
      await reload();
    } catch {
      toast.error("Could not revoke the link.");
    } finally {
      setBusyKey(null);
    }
  };

  const removeVendor = async (vendor: RoundVendor) => {
    setBusyKey(`rm:${vendor.vendorId}`);
    try {
      await api.delete(
        `/intake/rounds/${encodeURIComponent(roundId)}/vendors/${encodeURIComponent(vendor.vendorId)}`,
      );
      toast.success(`Removed ${vendor.vendorName} from this batch.`);
      await reload();
    } catch {
      toast.error("Only vendors with no entries and no link history can be removed.");
    } finally {
      setBusyKey(null);
    }
  };

  const addVendors = async () => {
    if (newVendorIds.length === 0) return;
    setBusyKey("add-vendors");
    try {
      await api.post(`/intake/rounds/${encodeURIComponent(roundId)}/vendors`, {
        vendorIds: newVendorIds,
      });
      toast.success(`Added ${newVendorIds.length} ${newVendorIds.length === 1 ? "vendor" : "vendors"}.`);
      setNewVendorIds([]);
      setAddOpen(false);
      await reload();
    } catch {
      toast.error("Could not add selected vendors.");
    } finally {
      setBusyKey(null);
    }
  };

  const copyIssuedLink = async () => {
    if (!issuedLink?.url) return;
    try {
      await navigator.clipboard.writeText(issuedLink.url);
    } catch {
      // Fallback for headless/non-HTTPS contexts
      const input = document.createElement("input");
      input.value = issuedLink.url;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
    }
    setCopied(true);
    toast.success("Link copied to clipboard.");
  };

  const openEditPanel = () => {
    if (!round) return;
    setEditName(round.name);
    setEditInstructions(round.instructions || "");
    setEditReason("");
    setEditOpen(true);
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editReason.trim()) {
      toast.error("Enter a short reason for the change.");
      return;
    }
    setBusyKey("edit");
    try {
      await api.put(`/intake/rounds/${encodeURIComponent(roundId)}`, {
        name: editName.trim(),
        instructions: editInstructions.trim() || null,
        reason: editReason.trim(),
      });
      toast.success("Batch updated.");
      setEditOpen(false);
      await reload();
    } catch {
      toast.error("Could not update this batch.");
    } finally {
      setBusyKey(null);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-lg" />
      </main>
    );
  }

  if (error || !round) {
    return (
      <main className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
        <Breadcrumb
          items={[
            { label: "Employee data collection", href: "/app/workforce/intake" },
            { label: INTAKE_TERMS.Batch },
          ]}
        />
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          <span>{error || `${INTAKE_TERMS.Batch} not found.`}</span>
          <Button type="button" variant="outline" size="sm" onClick={() => void reload()}>
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Retry
          </Button>
        </div>
      </main>
    );
  }

  const summary: RoundSummary = round.summary ?? {
    invited: round.vendors.length,
    opened: round.vendors.filter((v) => Boolean(v.firstOpenedAt)).length,
    submitted: 0,
    toReview: 0,
    approved: 0,
    imported: 0,
    total: 0,
  };

  const unsentCount = round.vendors.filter((v) => v.linkState === "NOT_SENT" && v.hasEmail).length;
  const rel = formatRelativeDaysDubai(round.closesAt);
  const tiles = [
    { label: "Invited", value: summary.invited, href: `/app/workforce/intake?tab=review&roundId=${encodeURIComponent(round.roundId)}`, tone: "text-foreground", bar: "bg-secondary/70" },
    { label: "Opened", value: summary.opened, href: `/app/workforce/intake?tab=review&roundId=${encodeURIComponent(round.roundId)}`, tone: "text-emerald-700 dark:text-emerald-300", bar: "bg-emerald-500" },
    { label: "Submitted", value: summary.submitted, href: `/app/workforce/intake?tab=review&roundId=${encodeURIComponent(round.roundId)}&status=SUBMITTED`, tone: "text-sky-700 dark:text-sky-300", bar: "bg-sky-500" },
    { label: "To review", value: summary.toReview, href: `/app/workforce/intake?tab=review&roundId=${encodeURIComponent(round.roundId)}&status=NEEDS_REVIEW`, tone: "text-amber-700 dark:text-amber-300", bar: "bg-amber-500" },
    { label: "Approved", value: summary.approved, href: `/app/workforce/intake?tab=review&roundId=${encodeURIComponent(round.roundId)}&status=APPROVED`, tone: "text-emerald-700 dark:text-emerald-300", bar: "bg-emerald-400" },
    { label: "Imported", value: summary.imported, href: `/app/workforce/intake?tab=review&roundId=${encodeURIComponent(round.roundId)}&status=IMPORTED`, tone: "text-emerald-800 dark:text-emerald-200", bar: "bg-emerald-700" },
  ];

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="space-y-2">
        <Breadcrumb
          items={[
            { label: "Employee data collection", href: "/app/workforce/intake" },
            { label: round.name },
          ]}
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                <bdi>{round.name}</bdi>
              </h1>
              <IntakeStatusBadge kind="round" code={round.status} />
            </div>
            <p className="text-sm text-muted-foreground">
              {round.status === "CLOSED" ? "Closed" : "Closes"} {formatIntakeDateDubai(round.closesAt)}
              {rel ? ` (${rel})` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {round.status === "DRAFT" && (
              <Button
                type="button"
                className="min-h-11 text-secondary"
                disabled={busyKey === "open"}
                onClick={() => void openRound()}
              >
                Open batch
              </Button>
            )}
            {round.status === "OPEN" && (
              <Button
                type="button"
                className="min-h-11 text-secondary"
                disabled={busyKey === "send-all" || unsentCount === 0}
                onClick={() => void sendAllUnsent()}
              >
                <Send className="size-4" aria-hidden="true" />
                Send links to all not sent in this batch{unsentCount > 0 ? ` (${unsentCount})` : ""}
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline" className="min-h-11">
                  More
                  <MoreHorizontal className="size-4" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={openEditPanel}>Edit batch</DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <a href={`/api/intake/rounds/${encodeURIComponent(round.roundId)}/export.xlsx`}>
                    <Download className="size-4" aria-hidden="true" />
                    Export Excel
                  </a>
                </DropdownMenuItem>
                {round.status !== "CLOSED" && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => void closeRound()}>Close batch</DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Closed banner */}
      {round.status === "CLOSED" && (
        <div
          role="status"
          className="rounded-lg border border-border bg-muted/40 p-4 text-sm text-foreground"
        >
          Closed on {formatIntakeDateDubai(round.closedAt || round.closesAt)}. Vendors can&rsquo;t change entries; you can still review and import.
        </div>
      )}

      {/* Message to vendors */}
      <section className="rounded-xl border border-border/70 bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Message to vendors
            </h2>
            <p className="text-sm text-foreground">
              {round.instructions || "No message set yet."}
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={openEditPanel}>
            Edit
          </Button>
        </div>

        {editOpen && (
          <form onSubmit={saveEdit} className="mt-4 space-y-3 border-t border-border pt-4">
            <div className="space-y-1">
              <Label htmlFor="edit-round-name">{INTAKE_TERMS.Batch} name</Label>
              <Input
                id="edit-round-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="min-h-10"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-round-msg">Message to vendors</Label>
              <textarea
                id="edit-round-msg"
                value={editInstructions}
                onChange={(e) => setEditInstructions(e.target.value)}
                rows={3}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-round-reason">Reason for change</Label>
              <Input
                id="edit-round-reason"
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
                placeholder="e.g. Updated instructions"
                className="min-h-10"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" className="text-secondary" disabled={busyKey === "edit"}>
                Save changes
              </Button>
            </div>
          </form>
        )}
      </section>

      {/* Link issued panel (shown once after sending) */}
      {issuedLink && (
        <section
          role="status"
          aria-live="polite"
          className="space-y-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                Link sent to <bdi>{issuedLink.maskedEmail}</bdi>
              </h2>
              <p className="text-xs text-emerald-800 dark:text-emerald-300">
                You can also copy it now; it won&rsquo;t be shown again.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIssuedLink(null)}
              aria-label="Dismiss link panel"
              className="rounded-md p-1 text-emerald-800 hover:bg-emerald-500/20"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              readOnly
              value={issuedLink.url}
              aria-label="Vendor intake link"
              className="min-h-10 bg-background font-mono text-xs"
            />
            <Button
              type="button"
              variant="outline"
              className="min-h-10 shrink-0 bg-background"
              onClick={() => void copyIssuedLink()}
            >
              {copied ? <Check className="size-4 text-emerald-700" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              {copied ? "Copied" : "Copy link"}
            </Button>
          </div>
        </section>
      )}

      {/* Six clickable summary tiles */}
      <section aria-label={`${INTAKE_TERMS.Batch} summary`} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {tiles.map((t) => (
          <Link
            key={t.label}
            href={t.href}
            className="group rounded-xl border border-border/70 bg-card p-3.5 shadow-xs transition-all hover:border-secondary/40 hover:shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">{t.label}</p>
              <span className={`size-2 rounded-full ${t.bar}`} aria-hidden="true" />
            </div>
            <p className={`mt-2 text-2xl font-bold font-display tabular-nums ${t.tone}`}>{t.value}</p>
          </Link>
        ))}
      </section>

      {/* Vendors table */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-foreground">
            Vendors ({round.vendors.length})
          </h2>
          {round.status !== "CLOSED" && (
            <Button type="button" variant="outline" className="min-h-10" onClick={() => setAddOpen(true)}>
              <Plus className="size-4" aria-hidden="true" />
              Add vendors
            </Button>
          )}
        </div>

        {round.vendors.length === 0 ? (
          <div className="rounded-lg border border-border bg-muted/20 p-6 text-center text-sm text-muted-foreground">
            No vendors invited yet. Add vendors to send intake links.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border/70 bg-card shadow-xs">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-border/60 bg-muted/30 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-start font-semibold">Vendor</th>
                  <th className="px-4 py-3 text-start font-semibold">Contact</th>
                  <th className="px-4 py-3 text-start font-semibold">Link state</th>
                  <th className="px-4 py-3 text-start font-semibold">Entries</th>
                  <th className="px-4 py-3 text-end font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {round.vendors.map((v) => {
                  const canRemove = v.submissionCount === 0;
                  const timeHint = v.lastOpenedAt
                    ? formatIntakeDateDubai(v.lastOpenedAt)
                    : v.linkSentAt
                      ? formatIntakeDateDubai(v.linkSentAt)
                      : null;
                  const lockedUntil = v.lockedUntil ? formatIntakeDateDubai(v.lockedUntil) : null;
                  const isConfirmingResend = confirmResendId === v.roundVendorId;

                  return (
                    <tr key={v.roundVendorId} className="border-t border-border hover:bg-muted/20">
                      <td className="p-3 align-top">
                        <p className="font-medium text-foreground"><bdi>{v.vendorName}</bdi></p>
                        <p className="text-xs text-muted-foreground"><bdi>{v.vendorCode}</bdi></p>
                      </td>
                      <td className="p-3 align-top text-muted-foreground">
                        {v.hasEmail ? <bdi>{v.maskedEmail}</bdi> : "Not given"}
                      </td>
                      <td className="p-3 align-top">
                        <div className="flex flex-col gap-1">
                          <IntakeStatusBadge kind="link" code={v.linkState} lockedUntilLabel={lockedUntil} />
                          {timeHint && <span className="text-xs text-muted-foreground">{timeHint}</span>}
                        </div>
                      </td>
                      <td className="p-3 align-top">
                        <MiniProgressBar counts={v.statusCounts} />
                      </td>
                      <td className="p-3 text-end align-top">
                        {isConfirmingResend ? (
                          <div className="inline-flex flex-wrap items-center justify-end gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs">
                            <span className="text-amber-900 dark:text-amber-200">
                              Stops the old link from working.
                            </span>
                            <Button type="button" variant="outline" size="sm" onClick={() => setConfirmResendId(null)}>
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              className="text-secondary"
                              disabled={busyKey === `send:${v.roundVendorId}`}
                              onClick={() => void sendLink(v)}
                            >
                              Send anyway
                            </Button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            {round.status === "OPEN" && v.hasEmail && (
                              v.linkState === "NOT_SENT" || v.linkState === "REVOKED" ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  className="min-h-9 text-secondary"
                                  disabled={busyKey === `send:${v.roundVendorId}`}
                                  onClick={() => void sendLink(v)}
                                >
                                  Send link
                                </Button>
                              ) : (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="min-h-9"
                                  disabled={busyKey === `send:${v.roundVendorId}`}
                                  onClick={() => setConfirmResendId(v.roundVendorId)}
                                >
                                  Send again
                                </Button>
                              )
                            )}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon"
                                  className="size-9"
                                  aria-label={`More actions for ${v.vendorName}`}
                                >
                                  <MoreHorizontal className="size-4" aria-hidden="true" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem asChild>
                                  <Link
                                    href={`/app/workforce/intake?tab=review&roundId=${encodeURIComponent(round.roundId)}&vendorId=${encodeURIComponent(v.vendorId)}`}
                                  >
                                    View entries
                                  </Link>
                                </DropdownMenuItem>
                                {v.linkState !== "NOT_SENT" && v.linkState !== "REVOKED" && (
                                  <DropdownMenuItem onClick={() => void revokeLink(v)}>
                                    Revoke link
                                  </DropdownMenuItem>
                                )}
                                {canRemove && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      className="text-destructive focus:text-destructive"
                                      onClick={() => void removeVendor(v)}
                                    >
                                      Remove from batch
                                    </DropdownMenuItem>
                                  </>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add vendors side sheet */}
      <Sheet open={addOpen} onOpenChange={setAddOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>Add vendors to {INTAKE_TERMS.batch}</SheetTitle>
            <SheetDescription>
              Pick active vendors with a contact email to invite to &ldquo;{round.name}&rdquo;.
            </SheetDescription>
          </SheetHeader>
          <div className="mt-4 space-y-4 px-4 pb-6">
            <IntakeVendorPicker
              selectedIds={newVendorIds}
              onChange={setNewVendorIds}
              excludeIds={round.vendors.map((v) => v.vendorId)}
            />
            <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                className="text-secondary"
                disabled={newVendorIds.length === 0 || busyKey === "add-vendors"}
                onClick={() => void addVendors()}
              >
                Add {newVendorIds.length > 0 ? `${newVendorIds.length} ` : ""}vendors
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </main>
  );
}
