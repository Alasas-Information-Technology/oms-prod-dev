"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import axios from "axios";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Send,
  X,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api/axios";
import {
  PageBarBreadcrumbs,
  type BreadcrumbCrumb,
} from "@/components/ui/layouts/page-bar-context";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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

interface BatchVendor {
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

interface BatchSummary {
  invited: number;
  opened: number;
  submitted: number;
  toReview: number;
  approved: number;
  imported: number;
  total: number;
}

interface BatchDetail {
  roundId: string;
  name: string;
  instructions: string | null;
  status: string;
  closesAt: string;
  retentionDays: number;
  openedAt: string | null;
  closedAt: string | null;
  summary?: BatchSummary;
  vendors: BatchVendor[];
}

interface IssuedLinkPanel {
  vendorName: string;
  maskedEmail: string;
  url: string;
}

interface ParsedError {
  status?: number;
  message: string;
  retryable: boolean;
}

const PAGE_SIZES = [10, 25, 50, 100] as const;

const LINK_STATE_FILTERS = [
  { value: "ALL", label: "All link states" },
  { value: "NOT_SENT", label: "Not sent" },
  { value: "SENT", label: "Sent" },
  { value: "OPENED", label: "Opened" },
  { value: "LOCKED", label: "Locked" },
  { value: "REVOKED", label: "Revoked" },
] as const;

const ENTRY_FILTERS = [
  { value: "ALL", label: "All vendors" },
  { value: "WITH_ENTRIES", label: "With entries" },
  { value: "NO_ENTRIES", label: "No entries" },
  { value: "MISSING_EMAIL", label: "Missing email" },
] as const;

function parseApiError(error: unknown, fallback: string): ParsedError {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED") {
      return {
        message: "The request timed out. Check your connection and try again.",
        retryable: true,
      };
    }
    if (!error.response) {
      return {
        message: "Cannot reach the server. Check your network connection and try again.",
        retryable: true,
      };
    }
    const status = error.response.status;
    const data = error.response.data as
      | { message?: string | string[]; error?: string | { message?: string } }
      | undefined;
    const rawMsg =
      (Array.isArray(data?.message) ? data.message.join(" ") : data?.message) ||
      (typeof data?.error === "string" ? data.error : data?.error?.message);

    if (status === 401) {
      return {
        status,
        message: "Your session has expired. Sign in again to view this batch.",
        retryable: false,
      };
    }
    if (status === 403) {
      return {
        status,
        message: "You don’t have permission to access this batch.",
        retryable: false,
      };
    }
    if (status === 404) {
      return {
        status,
        message: rawMsg || "This batch could not be found. It may have been deleted.",
        retryable: false,
      };
    }
    if (status === 429) {
      return {
        status,
        message: "Too many requests. Wait a moment and try again.",
        retryable: true,
      };
    }
    if (status >= 500) {
      return {
        status,
        message: rawMsg || "A server error occurred while loading this batch. Please try again.",
        retryable: true,
      };
    }
    return {
      status,
      message: rawMsg || fallback,
      retryable: status >= 500,
    };
  }
  if (error instanceof Error && error.message) {
    return { message: error.message, retryable: true };
  }
  return { message: fallback, retryable: true };
}

function MiniProgressBar({ counts }: { counts?: VendorCounts }) {
  const total = counts?.total ?? 0;
  if (total === 0) return <span className="text-muted-foreground">—</span>;
  const seg = (n: number) => `${Math.max(0, (n / total) * 100)}%`;
  const parts = [
    counts!.imported > 0 ? `${counts!.imported} imported` : null,
    counts!.approved > 0 ? `${counts!.approved} approved` : null,
    counts!.toReview > 0 ? `${counts!.toReview} to review` : null,
    counts!.sentBack > 0 ? `${counts!.sentBack} sent back` : null,
    counts!.draft > 0 ? `${counts!.draft} draft` : null,
  ].filter(Boolean);

  return (
    <div className="min-w-24 space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium tabular-nums text-foreground">
          {total} {total === 1 ? "entry" : "entries"}
        </span>
      </div>
      <div
        className="flex h-2 w-full overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={`Entries: ${parts.join(", ")}`}
      >
        {counts!.imported > 0 && <div className="bg-success" style={{ width: seg(counts!.imported) }} />}
        {counts!.approved > 0 && <div className="bg-success/65" style={{ width: seg(counts!.approved) }} />}
        {counts!.toReview > 0 && <div className="bg-info" style={{ width: seg(counts!.toReview) }} />}
        {counts!.sentBack > 0 && <div className="bg-warning" style={{ width: seg(counts!.sentBack) }} />}
        {counts!.draft > 0 && <div className="bg-muted-foreground/45" style={{ width: seg(counts!.draft) }} />}
      </div>
    </div>
  );
}

export default function IntakeBatchDetailPage() {
  const { roundId } = useParams<{ roundId: string }>();
  const [batch, setBatch] = useState<BatchDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<ParsedError | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // Side sheet: Add vendors
  const [addOpen, setAddOpen] = useState(false);
  const [newVendorIds, setNewVendorIds] = useState<string[]>([]);

  // Inline link issued panel
  const [issuedLink, setIssuedLink] = useState<IssuedLinkPanel | null>(null);
  const [copied, setCopied] = useState(false);

  // Resend confirmation
  const [confirmResendId, setConfirmResendId] = useState<string | null>(null);

  // Edit batch/message inline panel
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editInstructions, setEditInstructions] = useState("");
  const [editReason, setEditReason] = useState("");
  const [editFieldErrors, setEditFieldErrors] = useState<{
    name?: string;
    reason?: string;
    form?: string;
  }>({});

  // Vendor search, filters & pagination
  const [vendorSearch, setVendorSearch] = useState("");
  const [linkStateFilter, setLinkStateFilter] = useState<string>("ALL");
  const [entryFilter, setEntryFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const crumbs = useMemo<BreadcrumbCrumb[]>(
    () => [
      { label: "Employee data collection", href: "/app/workforce/intake" },
      { label: batch?.name || (loadError ? "Batch unavailable" : "Batch"), isCurrent: true },
    ],
    [batch?.name, loadError],
  );

  const fetchBatch = useCallback(async (signal?: AbortSignal) => {
    const res = await api.get<BatchDetail>(
      `/intake/rounds/${encodeURIComponent(roundId)}`,
      { signal },
    );
    return res.data;
  }, [roundId]);

  const reload = useCallback(async () => {
    setLoadError(null);
    try {
      const data = await fetchBatch();
      setBatch(data);
    } catch (err) {
      if (axios.isCancel(err)) return;
      setLoadError(parseApiError(err, "Could not load this batch."));
    } finally {
      setLoading(false);
    }
  }, [fetchBatch]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    const run = async () => {
      try {
        const data = await fetchBatch(controller.signal);
        if (!controller.signal.aborted) {
          setBatch(data);
          setLoadError(null);
        }
      } catch (err) {
        if (axios.isCancel(err) || controller.signal.aborted) return;
        setLoadError(parseApiError(err, "Could not load this batch."));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void run();
    return () => controller.abort();
  }, [fetchBatch]);

  // Filtered & paginated vendor list
  const filteredVendors = useMemo(() => {
    const list = batch?.vendors ?? [];
    const q = vendorSearch.trim().toLowerCase();
    return list.filter((v) => {
      if (linkStateFilter !== "ALL" && v.linkState !== linkStateFilter) {
        return false;
      }
      if (entryFilter === "WITH_ENTRIES" && v.submissionCount <= 0) {
        return false;
      }
      if (entryFilter === "NO_ENTRIES" && v.submissionCount > 0) {
        return false;
      }
      if (entryFilter === "MISSING_EMAIL" && v.hasEmail) {
        return false;
      }
      if (!q) return true;
      return (
        v.vendorName.toLowerCase().includes(q) ||
        v.vendorCode.toLowerCase().includes(q) ||
        (v.maskedEmail ?? "").toLowerCase().includes(q)
      );
    });
  }, [batch?.vendors, vendorSearch, linkStateFilter, entryFilter]);

  const totalFiltered = filteredVendors.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage]);

  const paginatedVendors = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredVendors.slice(start, start + pageSize);
  }, [filteredVendors, safePage, pageSize]);

  const hasActiveFilters =
    vendorSearch.trim().length > 0 ||
    linkStateFilter !== "ALL" ||
    entryFilter !== "ALL";

  const clearFilters = () => {
    setVendorSearch("");
    setLinkStateFilter("ALL");
    setEntryFilter("ALL");
    setPage(1);
  };

  const openBatch = async () => {
    setBusyKey("open");
    try {
      await api.post(`/intake/rounds/${encodeURIComponent(roundId)}/open`);
      toast.success("Batch opened.");
      await reload();
    } catch (err) {
      toast.error(parseApiError(err, "Could not open this batch.").message);
    } finally {
      setBusyKey(null);
    }
  };

  const closeBatch = async () => {
    setBusyKey("close");
    try {
      await api.post(`/intake/rounds/${encodeURIComponent(roundId)}/close`);
      toast.success("Batch closed.");
      await reload();
    } catch (err) {
      toast.error(parseApiError(err, "Could not close this batch.").message);
    } finally {
      setBusyKey(null);
    }
  };

  const exportExcel = async () => {
    if (exporting || !batch) return;
    setExporting(true);
    try {
      const response = await fetch(
        `/api/intake/rounds/${encodeURIComponent(batch.roundId)}/export.xlsx`,
        { credentials: "include" },
      );
      if (!response.ok) {
        let message = "Could not export this batch.";
        try {
          const body = await response.json();
          if (body?.message) message = String(body.message);
        } catch {
          // non-JSON error
        }
        toast.error(message);
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${batch.name.replace(/[^\w\-]+/g, "_") || "batch"}-export.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Excel export downloaded.");
    } catch {
      toast.error("Could not download the Excel export. Check your connection and try again.");
    } finally {
      setExporting(false);
    }
  };

  const sendLink = async (vendor: BatchVendor) => {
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
    } catch (err) {
      toast.error(parseApiError(err, "Could not send the vendor link.").message);
    } finally {
      setBusyKey(null);
    }
  };

  const sendAllUnsent = async () => {
    if (!batch) return;
    const unsent = batch.vendors.filter((v) => v.linkState === "NOT_SENT" && v.hasEmail);
    if (unsent.length === 0) {
      toast.info("Every vendor with an email already has a link.");
      return;
    }
    setBusyKey("send-all");
    let sent = 0;
    let emailFailed = 0;
    let requestFailed = 0;
    try {
      for (const v of unsent) {
        try {
          const res = await api.post<{ emailSent?: boolean }>(
            `/intake/round-vendors/${encodeURIComponent(v.roundVendorId)}/send-link`,
          );
          if (res.data?.emailSent === false) emailFailed++;
          else sent++;
        } catch {
          requestFailed++;
        }
      }
      if (requestFailed > 0 || emailFailed > 0) {
        const parts = [`${sent} sent`];
        if (emailFailed > 0) parts.push(`${emailFailed} email failed`);
        if (requestFailed > 0) parts.push(`${requestFailed} could not be processed`);
        toast.warning(`Bulk send finished: ${parts.join(", ")}.`);
      } else {
        toast.success(`Sent ${sent} ${sent === 1 ? "link" : "links"}.`);
      }
      await reload();
    } finally {
      setBusyKey(null);
    }
  };

  const revokeLink = async (vendor: BatchVendor) => {
    setBusyKey(`revoke:${vendor.roundVendorId}`);
    try {
      await api.post(`/intake/round-vendors/${encodeURIComponent(vendor.roundVendorId)}/revoke`);
      toast.success(`Revoked link for ${vendor.vendorName}.`);
      await reload();
    } catch (err) {
      toast.error(parseApiError(err, "Could not revoke the link.").message);
    } finally {
      setBusyKey(null);
    }
  };

  const removeVendor = async (vendor: BatchVendor) => {
    setBusyKey(`rm:${vendor.vendorId}`);
    try {
      await api.delete(
        `/intake/rounds/${encodeURIComponent(roundId)}/vendors/${encodeURIComponent(vendor.vendorId)}`,
      );
      toast.success(`Removed ${vendor.vendorName} from this batch.`);
      await reload();
    } catch (err) {
      toast.error(
        parseApiError(
          err,
          "Only vendors with no entries and no link history can be removed.",
        ).message,
      );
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
    } catch (err) {
      toast.error(parseApiError(err, "Could not add selected vendors.").message);
    } finally {
      setBusyKey(null);
    }
  };

  const copyIssuedLink = async () => {
    if (!issuedLink?.url) return;
    try {
      await navigator.clipboard.writeText(issuedLink.url);
    } catch {
      try {
        const input = document.createElement("input");
        input.value = issuedLink.url;
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
      } catch {
        toast.error("Could not copy automatically. Select the link and copy it manually.");
        return;
      }
    }
    setCopied(true);
    toast.success("Link copied to clipboard.");
  };

  const openEditPanel = () => {
    if (!batch) return;
    setEditName(batch.name);
    setEditInstructions(batch.instructions || "");
    setEditReason("");
    setEditFieldErrors({});
    setEditOpen(true);
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { name?: string; reason?: string; form?: string } = {};
    const trimmedName = editName.trim();
    const trimmedReason = editReason.trim();
    if (!trimmedName) {
      nextErrors.name = "Batch name is required.";
    } else if (trimmedName.length > 150) {
      nextErrors.name = "Batch name must be 150 characters or fewer.";
    }
    if (!trimmedReason) {
      nextErrors.reason = "Enter a short reason for this change.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setEditFieldErrors(nextErrors);
      return;
    }

    setEditFieldErrors({});
    setBusyKey("edit");
    try {
      await api.put(`/intake/rounds/${encodeURIComponent(roundId)}`, {
        name: trimmedName,
        instructions: editInstructions.trim() || null,
        reason: trimmedReason,
      });
      toast.success("Batch updated.");
      setEditOpen(false);
      await reload();
    } catch (err) {
      const parsed = parseApiError(err, "Could not update this batch.");
      setEditFieldErrors({ form: parsed.message });
      toast.error(parsed.message);
    } finally {
      setBusyKey(null);
    }
  };

  if (loading) {
    return (
      <main className="w-full space-y-5 p-4 sm:p-6 lg:px-8" aria-busy="true">
        <PageBarBreadcrumbs crumbs={crumbs} />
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

  if (loadError || !batch) {
    const err = loadError ?? {
      message: "This batch could not be found.",
      retryable: false,
    };
    return (
      <main className="w-full space-y-4 p-4 sm:p-6 lg:px-8">
        <PageBarBreadcrumbs crumbs={crumbs} />
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-5 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">
                {err.status === 404
                  ? "Batch not found"
                  : err.status === 403
                    ? "Access denied"
                    : err.status === 401
                      ? "Session expired"
                      : "Could not load batch"}
              </p>
              <p className="text-xs opacity-90">{err.message}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild type="button" variant="outline" size="sm" className="bg-background">
              <Link href="/app/workforce/intake">Back to batches</Link>
            </Button>
            {err.retryable && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="bg-background"
                onClick={() => {
                  setLoading(true);
                  void reload();
                }}
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Retry
              </Button>
            )}
          </div>
        </div>
      </main>
    );
  }

  const summary: BatchSummary = batch.summary ?? {
    invited: batch.vendors.length,
    opened: batch.vendors.filter((v) => Boolean(v.firstOpenedAt)).length,
    submitted: 0,
    toReview: 0,
    approved: 0,
    imported: 0,
    total: 0,
  };

  const unsentCount = batch.vendors.filter((v) => v.linkState === "NOT_SENT" && v.hasEmail).length;
  const rel = formatRelativeDaysDubai(batch.closesAt);
  const startRow = totalFiltered === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endRow = Math.min(safePage * pageSize, totalFiltered);

  const tiles = [
    { label: "Invited", value: summary.invited, href: `/app/workforce/intake?tab=review&roundId=${encodeURIComponent(batch.roundId)}`, tone: "text-foreground", bar: "bg-secondary/70" },
    { label: "Opened", value: summary.opened, href: `/app/workforce/intake?tab=review&roundId=${encodeURIComponent(batch.roundId)}`, tone: "text-success", bar: "bg-success" },
    { label: "Submitted", value: summary.submitted, href: `/app/workforce/intake?tab=review&roundId=${encodeURIComponent(batch.roundId)}&status=SUBMITTED`, tone: "text-info", bar: "bg-info" },
    { label: "To review", value: summary.toReview, href: `/app/workforce/intake?tab=review&roundId=${encodeURIComponent(batch.roundId)}&status=NEEDS_REVIEW`, tone: "text-warning", bar: "bg-warning" },
    { label: "Approved", value: summary.approved, href: `/app/workforce/intake?tab=review&roundId=${encodeURIComponent(batch.roundId)}&status=APPROVED`, tone: "text-success", bar: "bg-success/65" },
    { label: "Imported", value: summary.imported, href: `/app/workforce/intake?tab=review&roundId=${encodeURIComponent(batch.roundId)}&status=IMPORTED`, tone: "text-success", bar: "bg-success" },
  ];

  return (
    <main className="w-full min-w-0 space-y-6 p-4 sm:p-6 lg:px-8">
      <PageBarBreadcrumbs crumbs={crumbs} />

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="min-w-0 break-words text-2xl font-semibold tracking-tight text-foreground">
              <bdi>{batch.name}</bdi>
            </h1>
            <IntakeStatusBadge kind="round" code={batch.status} />
          </div>
          <p className="text-sm text-muted-foreground">
            {batch.status === "CLOSED" ? "Closed" : "Closes"} {formatIntakeDateDubai(batch.closesAt)}
            {rel ? ` (${rel})` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {batch.status === "DRAFT" && (
            <Button
              type="button"
              className="min-h-11"
              disabled={busyKey !== null}
              onClick={() => void openBatch()}
            >
              {busyKey === "open" ? "Opening…" : "Open batch"}
            </Button>
          )}
          {batch.status === "OPEN" && (
            <Button
              type="button"
              className="min-h-11"
              variant="outline"
              disabled={busyKey !== null || unsentCount === 0}
              onClick={() => void sendAllUnsent()}
            >
              <Send className="size-4" aria-hidden="true" />
              {busyKey === "send-all"
                ? "Sending…"
                : `Send links to unsent${unsentCount > 0 ? ` (${unsentCount})` : ""}`}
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
              <DropdownMenuItem disabled={exporting} onClick={() => void exportExcel()}>
                <Download className="size-4" aria-hidden="true" />
                {exporting ? "Exporting…" : "Export Excel"}
              </DropdownMenuItem>
              {batch.status !== "CLOSED" && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    disabled={busyKey !== null}
                    onClick={() => void closeBatch()}
                  >
                    Close batch
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Closed banner */}
      {batch.status === "CLOSED" && (
        <div
          role="status"
          className="rounded-lg border border-border bg-muted/40 p-4 text-sm text-foreground"
        >
          Closed on {formatIntakeDateDubai(batch.closedAt || batch.closesAt)}. Vendors can&rsquo;t change entries; you can still review and import.
        </div>
      )}

      {/* Message to vendors */}
      <section className="rounded-xl border border-border/70 bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <h2 className="text-sm font-semibold text-foreground">
              Message to vendors
            </h2>
            <p className="break-words text-sm text-muted-foreground">
              {batch.instructions || "No message set yet."}
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={openEditPanel}>
            Edit
          </Button>
        </div>

        {editOpen && (
          <form onSubmit={saveEdit} noValidate className="mt-4 space-y-3 border-t border-border pt-4">
            {editFieldErrors.form && (
              <div
                role="alert"
                className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {editFieldErrors.form}
              </div>
            )}
            <div className="space-y-1">
              <Label htmlFor="edit-batch-name">Batch name</Label>
              <Input
                id="edit-batch-name"
                value={editName}
                maxLength={150}
                aria-invalid={Boolean(editFieldErrors.name)}
                onChange={(e) => {
                  setEditName(e.target.value);
                  if (editFieldErrors.name) setEditFieldErrors((prev) => ({ ...prev, name: undefined }));
                }}
                className="min-h-10 text-base sm:text-sm"
              />
              {editFieldErrors.name && (
                <p className="text-xs text-destructive">{editFieldErrors.name}</p>
              )}
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-batch-msg">Message to vendors</Label>
              <textarea
                id="edit-batch-msg"
                value={editInstructions}
                onChange={(e) => setEditInstructions(e.target.value)}
                rows={3}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-base sm:text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-batch-reason">Reason for change</Label>
              <Input
                id="edit-batch-reason"
                value={editReason}
                aria-invalid={Boolean(editFieldErrors.reason)}
                onChange={(e) => {
                  setEditReason(e.target.value);
                  if (editFieldErrors.reason) setEditFieldErrors((prev) => ({ ...prev, reason: undefined }));
                }}
                placeholder="e.g. Updated instructions"
                className="min-h-10 text-base sm:text-sm"
              />
              {editFieldErrors.reason && (
                <p className="text-xs text-destructive">{editFieldErrors.reason}</p>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busyKey === "edit"}
                onClick={() => setEditOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={busyKey === "edit"}>
                {busyKey === "edit" ? "Saving…" : "Save changes"}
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
          className="space-y-3 rounded-lg border border-success/40 bg-success/10 p-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-1">
              <h2 className="text-sm font-semibold text-success">
                Link sent to <bdi>{issuedLink.maskedEmail}</bdi>
              </h2>
              <p className="text-xs text-success/90">
                You can also copy it now; it won&rsquo;t be shown again.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIssuedLink(null)}
              aria-label="Dismiss link panel"
              className="rounded-md p-1 text-success hover:bg-success/20"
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
              {copied ? <Check className="size-4 text-success" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              {copied ? "Copied" : "Copy link"}
            </Button>
          </div>
        </section>
      )}

      {/* Six clickable summary tiles */}
      <section aria-label="Batch summary" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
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

      {/* Vendors table with search, filters, and pagination */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-foreground">
            Vendors <span className="font-normal tabular-nums text-muted-foreground">({batch.vendors.length})</span>
          </h2>
          {batch.status !== "CLOSED" && (
            <Button type="button" variant="outline" className="min-h-10" onClick={() => setAddOpen(true)}>
              <Plus className="size-4" aria-hidden="true" />
              Add vendors
            </Button>
          )}
        </div>

        {/* Search & Filters Toolbar */}
        {batch.vendors.length > 0 && (
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative min-w-0 flex-1 sm:max-w-sm">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={vendorSearch}
                onChange={(e) => {
                  setVendorSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search vendor name, code, or email…"
                aria-label="Search vendors"
                className="min-h-10 ps-9 text-base sm:text-sm"
              />
            </div>

            <Select
              value={linkStateFilter}
              onValueChange={(val) => {
                setLinkStateFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by link state" className="min-h-10 w-full sm:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LINK_STATE_FILTERS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={entryFilter}
              onValueChange={(val) => {
                setEntryFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by entries" className="min-h-10 w-full sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ENTRY_FILTERS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="min-h-10 self-start sm:self-auto"
                onClick={clearFilters}
              >
                <X className="size-3.5" aria-hidden="true" />
                Clear filters
              </Button>
            )}
          </div>
        )}

        {batch.vendors.length === 0 ? (
          <div className="rounded-xl border border-border bg-muted/20 p-6 text-center text-sm text-muted-foreground">
            No vendors invited yet. Add vendors to send intake links for this batch.
          </div>
        ) : totalFiltered === 0 ? (
          <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-6 text-center text-sm text-muted-foreground">
            <p>No vendors match your current search or filters.</p>
            <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border/70 bg-card shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead className="border-b border-border/60 bg-muted/30 text-xs uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-start font-semibold">Vendor</th>
                    <th scope="col" className="px-4 py-3 text-start font-semibold">Contact</th>
                    <th scope="col" className="px-4 py-3 text-start font-semibold">Link state</th>
                    <th scope="col" className="px-4 py-3 text-start font-semibold">Entries</th>
                    <th scope="col" className="px-4 py-3 text-end font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedVendors.map((v) => {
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
                        <td className="max-w-xs p-3 align-top">
                          <p className="break-words font-medium text-foreground">
                            <bdi>{v.vendorName}</bdi>
                          </p>
                          <p className="text-xs text-muted-foreground">
                            <bdi>{v.vendorCode}</bdi>
                          </p>
                        </td>
                        <td className="max-w-xs break-words p-3 align-top text-muted-foreground">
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
                            <div className="inline-flex flex-wrap items-center justify-end gap-2 rounded-md border border-warning/40 bg-warning/10 px-2.5 py-1.5 text-xs">
                              <span className="text-warning">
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
                              {batch.status === "OPEN" && v.hasEmail && (
                                v.linkState === "NOT_SENT" || v.linkState === "REVOKED" ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    className="min-h-9 text-secondary"
                                    disabled={busyKey !== null}
                                    onClick={() => void sendLink(v)}
                                  >
                                    {busyKey === `send:${v.roundVendorId}` ? "Sending…" : "Send link"}
                                  </Button>
                                ) : (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="min-h-9"
                                    disabled={busyKey !== null}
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
                                      href={`/app/workforce/intake?tab=review&roundId=${encodeURIComponent(batch.roundId)}&vendorId=${encodeURIComponent(v.vendorId)}`}
                                    >
                                      View entries
                                    </Link>
                                  </DropdownMenuItem>
                                  {v.linkState !== "NOT_SENT" && v.linkState !== "REVOKED" && (
                                    <DropdownMenuItem
                                      disabled={busyKey !== null}
                                      onClick={() => void revokeLink(v)}
                                    >
                                      Revoke link
                                    </DropdownMenuItem>
                                  )}
                                  {canRemove && (
                                    <>
                                      <DropdownMenuSeparator />
                                      <DropdownMenuItem
                                        disabled={busyKey !== null}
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

            {/* Pagination Footer */}
            <div className="flex flex-col gap-3 border-t border-border/60 bg-muted/20 px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
              <p className="tabular-nums">
                Showing <span className="font-medium text-foreground">{startRow}–{endRow}</span> of{" "}
                <span className="font-medium text-foreground">{totalFiltered}</span>{" "}
                {totalFiltered === 1 ? "vendor" : "vendors"}
                {hasActiveFilters ? ` (filtered from ${batch.vendors.length})` : ""}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <Label htmlFor="vendor-page-size" className="text-xs font-normal text-muted-foreground">
                    Per page
                  </Label>
                  <Select
                    value={String(pageSize)}
                    onValueChange={(val) => {
                      setPageSize(Number(val));
                      setPage(1);
                    }}
                  >
                    <SelectTrigger id="vendor-page-size" className="h-8 w-16 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PAGE_SIZES.map((size) => (
                        <SelectItem key={size} value={String(size)}>
                          {size}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 px-2"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="size-4" aria-hidden="true" />
                    Prev
                  </Button>
                  <span className="px-2 tabular-nums text-foreground">
                    {safePage} / {totalPages}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 px-2"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Next page"
                  >
                    Next
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Add vendors side sheet */}
      <Sheet open={addOpen} onOpenChange={setAddOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>Add vendors to batch</SheetTitle>
            <SheetDescription>
              Pick active vendors with a contact email to invite to &ldquo;{batch.name}&rdquo;.
            </SheetDescription>
          </SheetHeader>
          <div className="mt-4 space-y-4 px-4 pb-6">
            <IntakeVendorPicker
              selectedIds={newVendorIds}
              onChange={setNewVendorIds}
              excludeIds={batch.vendors.map((v) => v.vendorId)}
            />
            <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                disabled={busyKey === "add-vendors"}
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                className="text-secondary"
                disabled={newVendorIds.length === 0 || busyKey === "add-vendors"}
                onClick={() => void addVendors()}
              >
                {busyKey === "add-vendors"
                  ? "Adding…"
                  : `Add ${newVendorIds.length > 0 ? `${newVendorIds.length} ` : ""}vendors`}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </main>
  );
}
