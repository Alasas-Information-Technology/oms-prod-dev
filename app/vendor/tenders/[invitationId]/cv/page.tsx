"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  addVendorDrafts,
  deleteVendorDraft,
  getVendorDrafts,
  getVendorInvitationDetail,
  patchVendorDraft,
  sendVendorDrafts,
} from "@/lib/sourcing/api";
import type {
  CvDraftError,
  CvDraftFields,
  CvDraftItem,
  CvDraftsListResponse,
  PatchCvDraftPayload,
  RefusedCvDraftFile,
  SendCvDraftItemPayload,
  VendorInvitationDetail,
} from "@/lib/sourcing/types";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import { cn } from "@/lib/utils";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const POLL_INTERVAL_MS = 2000;
const POLL_MAX_MS = 120_000;
const AUTOSAVE_DEBOUNCE_MS = 800;

interface ContactState {
  email: string;
  mobile: string;
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function isDraftReady(
  draft: CvDraftItem,
  fields: CvDraftFields,
  contact: ContactState,
): boolean {
  if (draft.parseStatus === "READING") return false;
  if (draft.lastError) return false;
  if (!fields.fullName || fields.fullName.trim().length < 2) return false;
  if (!fields.nationalityCode || fields.nationalityCode.trim().length !== 3) return false;
  if (!contact.email || contact.email.trim().length === 0) return false;
  if (!contact.mobile || contact.mobile.trim().length === 0) return false;
  const hasUnconfirmed = Object.values(draft.suggestions ?? {}).some(
    (s) => s?.needsCheck && !s?.confirmed,
  );
  if (hasUnconfirmed) return false;
  return true;
}

function SendCvsInner() {
  const params = useParams<{ invitationId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const invitationId = params.invitationId;
  const replaceId = searchParams.get("replace");
  const { lang, t } = useVendorPortal();

  const [detail, setDetail] = React.useState<VendorInvitationDetail | null>(null);
  const [draftsData, setDraftsData] = React.useState<CvDraftsListResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [uploading, setUploading] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [dragOver, setDragOver] = React.useState(false);

  const [refused, setRefused] = React.useState<RefusedCvDraftFile[]>([]);
  const [liveMessage, setLiveMessage] = React.useState("");
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);
  const [leaveOpen, setLeaveOpen] = React.useState(false);
  const [pendingFocusId, setPendingFocusId] = React.useState<string | null>(null);

  // Local edits for the 6 non-contact fields + page-only email/mobile state
  const [fieldsByDraft, setFieldsByDraft] = React.useState<Record<string, CvDraftFields>>({});
  const [contactsByDraft, setContactsByDraft] = React.useState<Record<string, ContactState>>({});
  const [errorsByDraft, setErrorsByDraft] = React.useState<Record<string, CvDraftError | null>>({});
  const [expandedByDraft, setExpandedByDraft] = React.useState<Record<string, boolean>>({});

  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const autosaveTimers = React.useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const cardRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});
  const alertRefs = React.useRef<Record<string, HTMLDivElement | null>>({});
  const pollStartRef = React.useRef<number | null>(null);

  const syncFromDrafts = React.useCallback((list: CvDraftsListResponse) => {
    setDraftsData(list);
    setFieldsByDraft((prev) => {
      const next = { ...prev };
      for (const d of list.items) {
        if (!next[d.draftId] || d.parseStatus === "READY") {
          next[d.draftId] = prev[d.draftId]
            ? {
                fullName: prev[d.draftId].fullName ?? d.fields.fullName,
                nationalityCode: prev[d.draftId].nationalityCode ?? d.fields.nationalityCode,
                residenceCode: prev[d.draftId].residenceCode ?? d.fields.residenceCode,
                yearsExperience: prev[d.draftId].yearsExperience ?? d.fields.yearsExperience,
                noticePeriodDays: prev[d.draftId].noticePeriodDays ?? d.fields.noticePeriodDays,
                earliestStartDate: prev[d.draftId].earliestStartDate ?? d.fields.earliestStartDate,
              }
            : { ...d.fields };
        }
      }
      return next;
    });

    setContactsByDraft((prev) => {
      const next = { ...prev };
      for (const d of list.items) {
        const cur = prev[d.draftId] ?? { email: "", mobile: "" };
        next[d.draftId] = {
          email: cur.email || d.contactSuggestions.email?.value || "",
          mobile: cur.mobile || d.contactSuggestions.mobile?.value || "",
        };
      }
      return next;
    });

    setExpandedByDraft((prev) => {
      const next = { ...prev };
      for (const d of list.items) {
        if (next[d.draftId] === undefined && d.parseStatus !== "READING") {
          const contact = {
            email: d.contactSuggestions.email?.value || "",
            mobile: d.contactSuggestions.mobile?.value || "",
          };
          next[d.draftId] = !isDraftReady(d, d.fields, contact);
        }
      }
      return next;
    });
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [invRes, draftsRes] = await Promise.all([
          getVendorInvitationDetail(invitationId),
          getVendorDrafts(invitationId),
        ]);
        if (cancelled) return;
        setDetail(invRes);
        syncFromDrafts(draftsRes);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [invitationId, lang, syncFromDrafts]);

  // Poll every 2s while any draft is READING (stop after 2 minutes)
  const anyReading = React.useMemo(
    () => (draftsData?.items ?? []).some((d) => d.parseStatus === "READING"),
    [draftsData],
  );

  React.useEffect(() => {
    if (!anyReading) {
      pollStartRef.current = null;
      return;
    }
    if (pollStartRef.current === null) {
      pollStartRef.current = Date.now();
    }
    const timer = setInterval(async () => {
      if (pollStartRef.current && Date.now() - pollStartRef.current > POLL_MAX_MS) {
        clearInterval(timer);
        return;
      }
      try {
        const latest = await getVendorDrafts(invitationId);
        syncFromDrafts(latest);
      } catch {
        // Ignore transient poll error
      }
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [anyReading, invitationId, syncFromDrafts]);

  React.useEffect(() => {
    const timers = autosaveTimers.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  React.useEffect(() => {
    if (!pendingFocusId) return;
    const el = alertRefs.current[pendingFocusId] ?? cardRefs.current[pendingFocusId];
    if (el) {
      el.focus();
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
      setPendingFocusId(null);
    }
  }, [pendingFocusId, expandedByDraft, errorsByDraft]);

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const chosen = replaceId ? [fileList[0]] : Array.from(fileList);
    const formData = new FormData();
    for (const f of chosen) {
      formData.append("files", f);
    }
    if (replaceId) {
      formData.append("replacesCandidateId", replaceId);
    }

    setUploading(true);
    setRefused([]);
    try {
      const res = await addVendorDrafts(invitationId, formData);
      setRefused(res.refused ?? []);
      setLiveMessage(res.summary);
      const latest = await getVendorDrafts(invitationId);
      syncFromDrafts(latest);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        t("common.requestFailed");
      setLiveMessage(msg);
      setRefused([{ fileName: chosen[0]?.name ?? "CV", code: "ERROR", message: msg }]);
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const scheduleAutosave = (draftId: string, patch: PatchCvDraftPayload) => {
    if (autosaveTimers.current[draftId]) {
      clearTimeout(autosaveTimers.current[draftId]);
    }
    autosaveTimers.current[draftId] = setTimeout(async () => {
      try {
        await patchVendorDraft(draftId, patch);
      } catch {
        // Validation errors are surfaced on Send
      }
    }, AUTOSAVE_DEBOUNCE_MS);
  };

  const updateField = <K extends keyof CvDraftFields>(
    draftId: string,
    key: K,
    value: CvDraftFields[K],
  ) => {
    setFieldsByDraft((prev) => {
      const current = prev[draftId] ?? {
        fullName: null,
        nationalityCode: null,
        residenceCode: null,
        yearsExperience: null,
        noticePeriodDays: null,
        earliestStartDate: null,
      };
      const updated = { ...current, [key]: value };
      scheduleAutosave(draftId, { [key]: value });
      return { ...prev, [draftId]: updated };
    });
    setErrorsByDraft((prev) => ({ ...prev, [draftId]: null }));
  };

  const updateContact = (draftId: string, key: keyof ContactState, value: string) => {
    setContactsByDraft((prev) => ({
      ...prev,
      [draftId]: {
        ...(prev[draftId] ?? { email: "", mobile: "" }),
        [key]: value,
      },
    }));
    setErrorsByDraft((prev) => ({ ...prev, [draftId]: null }));
  };

  const handleConfirmField = async (draftId: string, field: string) => {
    try {
      const updated = await patchVendorDraft(draftId, { confirmedFields: [field] });
      setDraftsData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((d) => (d.draftId === draftId ? updated : d)),
            }
          : prev,
      );
      setLiveMessage(t("cvs.confirm"));
    } catch {
      // Ignore
    }
  };

  const handleRemoveDraft = async (draftId: string) => {
    try {
      await deleteVendorDraft(draftId);
      const latest = await getVendorDrafts(invitationId);
      syncFromDrafts(latest);
    } catch {
      // Ignore
    }
  };

  const drafts = React.useMemo(
    () =>
      (draftsData?.items ?? []).map((d) => {
        const fields = fieldsByDraft[d.draftId] ?? d.fields;
        const contact = contactsByDraft[d.draftId] ?? {
          email: d.contactSuggestions.email?.value ?? "",
          mobile: d.contactSuggestions.mobile?.value ?? "",
        };
        const err = errorsByDraft[d.draftId] ?? d.lastError ?? null;
        const withErr: CvDraftItem = { ...d, lastError: err };
        const ready = isDraftReady(withErr, fields, contact);
        return { draft: withErr, fields, contact, ready };
      }),
    [draftsData, fieldsByDraft, contactsByDraft, errorsByDraft],
  );

  const readyDrafts = drafts.filter((x) => x.ready);
  const notReadyCount = drafts.filter((x) => !x.ready && x.draft.parseStatus !== "READING").length;
  const cvRemaining = draftsData?.counts.remaining ?? detail?.limits.cvRemaining ?? 0;
  const sendLimit = replaceId ? 1 : cvRemaining > 0 ? Math.min(readyDrafts.length, cvRemaining) : readyDrafts.length;
  const toSend = readyDrafts.slice(0, sendLimit);
  const exceedsCount = !replaceId && cvRemaining > 0 ? Math.max(0, readyDrafts.length - cvRemaining) : 0;

  const handleSendAll = async () => {
    if (toSend.length === 0 || sending) return;

    // Client-side format validation for email/mobile before sending
    const clientErrors: Record<string, CvDraftError> = {};
    for (const { draft, contact } of toSend) {
      const errs: CvDraftError["errors"] = [];
      if (!EMAIL_RE.test(contact.email.trim())) {
        errs.push({
          field: "email",
          code: "INVALID_EMAIL",
          message: t("cv.email"),
        });
      }
      if (contact.mobile.trim().length < 6) {
        errs.push({
          field: "mobile",
          code: "INVALID_MOBILE",
          message: t("cv.mobile"),
        });
      }
      if (errs.length > 0) {
        clientErrors[draft.draftId] = {
          code: "CANDIDATE_INVALID",
          message: t("common.requestFailed"),
          errors: errs,
        };
      }
    }

    if (Object.keys(clientErrors).length > 0) {
      setErrorsByDraft((prev) => ({ ...prev, ...clientErrors }));
      const nextExpanded = { ...expandedByDraft };
      const firstId = Object.keys(clientErrors)[0];
      for (const id of Object.keys(clientErrors)) {
        nextExpanded[id] = true;
      }
      setExpandedByDraft(nextExpanded);
      setPendingFocusId(firstId);
      return;
    }

    setSending(true);
    try {
      const payload: SendCvDraftItemPayload[] = toSend.map(({ draft, fields, contact }) => ({
        draftId: draft.draftId,
        fullName: (fields.fullName ?? "").trim(),
        nationalityCode: (fields.nationalityCode ?? "").trim().toUpperCase(),
        email: contact.email.trim(),
        mobile: contact.mobile.trim(),
        residenceCode: fields.residenceCode || null,
        yearsExperience: fields.yearsExperience ?? null,
        noticePeriodDays: fields.noticePeriodDays ?? null,
        earliestStartDate: fields.earliestStartDate || null,
      }));

      const res = await sendVendorDrafts(invitationId, payload);
      setToastMessage(res.summaryText);
      setLiveMessage(res.summaryText);

      if (res.failed.length === 0 && payload.length === drafts.length) {
        const sentIds = res.sent.map((s) => s.candidateId).join(",");
        router.push(`/vendor/tenders/${invitationId}?sent=${encodeURIComponent(sentIds)}`);
        return;
      }

      const nextErrors: Record<string, CvDraftError | null> = { ...errorsByDraft };
      const nextExpanded: Record<string, boolean> = { ...expandedByDraft };
      for (const f of res.failed) {
        nextErrors[f.draftId] = {
          code: f.code,
          message: f.message,
          errors: f.errors ?? [],
        };
        nextExpanded[f.draftId] = true;
      }
      setErrorsByDraft(nextErrors);
      setExpandedByDraft(nextExpanded);

      const latest = await getVendorDrafts(invitationId);
      syncFromDrafts(latest);

      if (res.failed.length === 0 && latest.items.length === 0) {
        const sentIds = res.sent.map((s) => s.candidateId).join(",");
        router.push(`/vendor/tenders/${invitationId}?sent=${encodeURIComponent(sentIds)}`);
        return;
      }

      if (res.failed.length > 0) {
        setPendingFocusId(res.failed[0].draftId);
      }
    } catch (err: any) {
      setToastMessage(
        err?.response?.data?.message || err?.message || t("common.requestFailed"),
      );
    } finally {
      setSending(false);
    }
  };

  const handleCancel = () => {
    if (drafts.length > 0) {
      setLeaveOpen(true);
    } else {
      router.push(`/vendor/tenders/${invitationId}`);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  const nationalities = detail?.nationalities ?? [];

  const sendLabel =
    toSend.length === 0
      ? t("cvs.sendZero")
      : toSend.length === 1
        ? t("cvs.sendOne")
        : t("cvs.send", { count: toSend.length });

  return (
    <div className="space-y-5 pb-28 lg:max-w-5xl">
      {/* Header */}
      <div className="space-y-1">
        <Link
          href={`/vendor/tenders/${invitationId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          <span>{detail?.invitation.requestNo}</span>
        </Link>
        <h1 className="text-xl font-semibold text-foreground">
          {replaceId
            ? t("cvs.replaceHeading")
            : `${detail?.invitation.requestNo ?? ""} · ${detail?.invitation.designation ?? ""}`}
        </h1>
        {detail?.invitation.deadlineText && (
          <p className="text-sm text-muted-foreground">{detail.invitation.deadlineText}</p>
        )}
        {draftsData?.remainingText && !replaceId && (
          <p className="text-sm font-medium text-foreground">{draftsData.remainingText}</p>
        )}
      </div>

      {/* Live region & Toast */}
      <div className="sr-only" aria-live="polite" data-testid="cvs-live-region">
        {liveMessage}
      </div>

      {toastMessage && (
        <div
          role="status"
          className="rounded-lg border border-teal-600/30 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-950"
        >
          {toastMessage}
        </div>
      )}

      {/* Multi-file input + dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void handleFilesSelected(e.dataTransfer.files);
        }}
        className={cn(
          "rounded-xl border-2 border-dashed p-5 text-center transition-colors focus-within:ring-2 focus-within:ring-teal-600 focus-within:ring-offset-2",
          dragOver
            ? "border-teal-600 bg-teal-50/60"
            : "border-[color:var(--field-border,#D1D5DB)] bg-card",
        )}
      >
        <Label
          htmlFor="cvs-file-input"
          className="flex cursor-pointer flex-col items-center gap-2 text-sm font-medium text-foreground"
        >
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin text-teal-700" />
          ) : (
            <Upload className="h-6 w-6 text-teal-700" />
          )}
          <span>
            {replaceId
              ? t("cvs.replaceOneFile")
              : drafts.length > 0
                ? t("cvs.addMore")
                : t("cvs.add")}
          </span>
        </Label>
        <input
          ref={fileInputRef}
          id="cvs-file-input"
          type="file"
          multiple={!replaceId}
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="sr-only"
          onChange={(e) => void handleFilesSelected(e.target.files)}
        />
      </div>

      {/* Refused files alert */}
      {refused.length > 0 && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
        >
          <p className="font-semibold">{t("cvs.refusedHeading")}</p>
          <ul className="mt-1 list-disc space-y-1 ps-5">
            {refused.map((r, idx) => (
              <li key={`${r.fileName}-${idx}`}>
                <bdi>{r.fileName}</bdi>: {r.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Counts summary */}
      {draftsData && drafts.length > 0 && (
        <p className="text-sm font-medium text-muted-foreground" aria-live="polite">
          {draftsData.summaryText}
        </p>
      )}

      {/* Draft Cards */}
      <div className="space-y-3">
        {drafts.map(({ draft, fields, contact, ready }) => {
          const isReading = draft.parseStatus === "READING";
          const hasErr = Boolean(draft.lastError);
          const isExpanded = Boolean(expandedByDraft[draft.draftId]);
          const stateLabel = isReading
            ? t("cvs.reading")
            : hasErr
              ? `${t("cvs.notSent")}: ${draft.lastError!.message}`
              : draft.parseStatus === "NO_TEXT" || draft.parseStatus === "FAILED"
                ? t("cvs.couldNotRead")
                : ready
                  ? t("cvs.ready")
                  : t("cvs.needsYou");

          const cardTitle = fields.fullName?.trim() || draft.fileName;
          const fieldErrorMsg = (fieldName: string) =>
            draft.lastError?.errors?.find((e) => e.field === fieldName)?.message;

          return (
            <div
              key={draft.draftId}
              className="overflow-hidden rounded-xl border border-[color:var(--field-border,#D1D5DB)] bg-card"
            >
              <button
                ref={(el) => {
                  cardRefs.current[draft.draftId] = el;
                }}
                type="button"
                aria-expanded={isExpanded}
                onClick={() =>
                  setExpandedByDraft((prev) => ({
                    ...prev,
                    [draft.draftId]: !isExpanded,
                  }))
                }
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start hover:bg-muted/40"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium text-foreground">
                      <bdi>{cardTitle}</bdi>
                    </span>
                    <span
                      className={cn(
                        "text-xs font-medium",
                        isReading
                          ? "text-muted-foreground"
                          : hasErr
                            ? "text-red-800 dark:text-red-300"
                            : ready
                              ? "text-emerald-800 dark:text-emerald-300"
                              : "text-amber-900 dark:text-amber-300",
                      )}
                    >
                      {stateLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    <bdi>{draft.fileName}</bdi> · {formatFileSize(draft.fileSizeBytes)}
                  </p>
                </div>
                {isReading ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
                ) : isExpanded ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                )}
              </button>

              {isExpanded && (
                <div className="space-y-4 border-t border-[color:var(--field-border,#E5E7EB)] px-4 py-4">
                  {/* File link + Remove */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={`/api/vendor/sourcing/drafts/${draft.draftId}/file`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 underline"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <bdi>{draft.fileName}</bdi>
                    </a>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleRemoveDraft(draft.draftId)}
                      className="h-8 text-xs text-destructive hover:text-destructive"
                    >
                      <Trash2 className="me-1 h-3.5 w-3.5" />
                      {t("cvs.remove")}
                    </Button>
                  </div>

                  {/* Duplicate flags */}
                  {draft.flags.length > 0 && (
                    <div className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      {draft.flags.map((flag) => (
                        <p key={flag.code}>{flag.message}</p>
                      ))}
                    </div>
                  )}

                  {/* Card error summary */}
                  {draft.lastError && (
                    <div
                      ref={(el) => {
                        alertRefs.current[draft.draftId] = el;
                      }}
                      role="alert"
                      tabIndex={-1}
                      className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive focus:outline-none focus:ring-2 focus:ring-destructive"
                    >
                      <div className="flex items-center gap-1.5 font-semibold">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{draft.lastError.message}</span>
                      </div>
                      {draft.lastError.errors.length > 0 && (
                        <ul className="mt-1 list-disc space-y-0.5 ps-5 text-xs">
                          {draft.lastError.errors.map((e, i) => (
                            <li key={`${e.field}-${i}`}>
                              <a
                                href={`#draft-${draft.draftId}-${e.field}`}
                                onClick={(ev) => {
                                  ev.preventDefault();
                                  document
                                    .getElementById(`draft-${draft.draftId}-${e.field}`)
                                    ?.focus();
                                }}
                                className="underline"
                              >
                                {e.message}
                              </a>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {/* Form fields */}
                  <div className="grid gap-3">
                    {/* Full name */}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Label htmlFor={`draft-${draft.draftId}-fullName`}>
                          {t("cv.fullName")} *
                        </Label>
                        <div className="flex items-center gap-1.5">
                          {draft.suggestions.fullName && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700">
                              {t("cvs.fromCv")}
                            </span>
                          )}
                          {draft.suggestions.fullName?.needsCheck &&
                            !draft.suggestions.fullName?.confirmed && (
                              <>
                                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] text-amber-900">
                                  {t("cvs.checkThis")}
                                </span>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-6 px-2 text-[11px]"
                                  onClick={() =>
                                    void handleConfirmField(draft.draftId, "fullName")
                                  }
                                >
                                  <Check className="me-1 h-3 w-3" />
                                  {t("cvs.confirm")}
                                </Button>
                              </>
                            )}
                        </div>
                      </div>
                      <Input
                        id={`draft-${draft.draftId}-fullName`}
                        value={fields.fullName ?? ""}
                        aria-invalid={Boolean(fieldErrorMsg("fullName"))}
                        onChange={(e) =>
                          updateField(draft.draftId, "fullName", e.target.value)
                        }
                      />
                    </div>

                    {/* Nationality */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor={`draft-${draft.draftId}-nationalityCode`}>
                          {t("cv.nationality")} *
                        </Label>
                        {draft.suggestions.nationalityCode && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700">
                            {t("cvs.fromCv")}
                          </span>
                        )}
                      </div>
                      <select
                        id={`draft-${draft.draftId}-nationalityCode`}
                        value={fields.nationalityCode ?? ""}
                        aria-invalid={Boolean(fieldErrorMsg("nationalityCode"))}
                        onChange={(e) =>
                          updateField(
                            draft.draftId,
                            "nationalityCode",
                            e.target.value || null,
                          )
                        }
                        className="h-10 w-full rounded-md border border-[color:var(--field-border,#D1D5DB)] bg-background px-3 text-sm"
                      >
                        <option value="">—</option>
                        {nationalities.map((n) => (
                          <option key={n.code} value={n.code}>
                            {n.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Email (page state only) */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor={`draft-${draft.draftId}-email`}>
                          {t("cv.email")} *
                        </Label>
                        {draft.contactSuggestions.email && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700">
                            {t("cvs.fromCv")}
                          </span>
                        )}
                      </div>
                      <Input
                        id={`draft-${draft.draftId}-email`}
                        type="email"
                        dir="ltr"
                        value={contact.email}
                        aria-invalid={Boolean(fieldErrorMsg("email"))}
                        onChange={(e) =>
                          updateContact(draft.draftId, "email", e.target.value)
                        }
                      />
                    </div>

                    {/* Mobile (page state only) */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor={`draft-${draft.draftId}-mobile`}>
                          {t("cv.mobile")} *
                        </Label>
                        {draft.contactSuggestions.mobile && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700">
                            {t("cvs.fromCv")}
                          </span>
                        )}
                      </div>
                      <Input
                        id={`draft-${draft.draftId}-mobile`}
                        type="tel"
                        dir="ltr"
                        value={contact.mobile}
                        aria-invalid={Boolean(fieldErrorMsg("mobile"))}
                        onChange={(e) =>
                          updateContact(draft.draftId, "mobile", e.target.value)
                        }
                      />
                    </div>

                    {/* Residence */}
                    <div className="space-y-1">
                      <Label htmlFor={`draft-${draft.draftId}-residenceCode`}>
                        {t("cv.residence")}
                      </Label>
                      <select
                        id={`draft-${draft.draftId}-residenceCode`}
                        value={fields.residenceCode ?? ""}
                        onChange={(e) =>
                          updateField(
                            draft.draftId,
                            "residenceCode",
                            e.target.value || null,
                          )
                        }
                        className="h-10 w-full rounded-md border border-[color:var(--field-border,#D1D5DB)] bg-background px-3 text-sm"
                      >
                        <option value="">—</option>
                        {nationalities.map((n) => (
                          <option key={n.code} value={n.code}>
                            {n.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Years of experience & Notice period */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor={`draft-${draft.draftId}-yearsExperience`}>
                          {t("cv.yearsExperience")}
                        </Label>
                        <Input
                          id={`draft-${draft.draftId}-yearsExperience`}
                          type="number"
                          min={0}
                          max={60}
                          value={fields.yearsExperience ?? ""}
                          onChange={(e) =>
                            updateField(
                              draft.draftId,
                              "yearsExperience",
                              e.target.value === "" ? null : Number(e.target.value),
                            )
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`draft-${draft.draftId}-noticePeriodDays`}>
                          {t("cv.noticePeriod")}
                        </Label>
                        <Input
                          id={`draft-${draft.draftId}-noticePeriodDays`}
                          type="number"
                          min={0}
                          max={365}
                          value={fields.noticePeriodDays ?? ""}
                          onChange={(e) =>
                            updateField(
                              draft.draftId,
                              "noticePeriodDays",
                              e.target.value === "" ? null : Number(e.target.value),
                            )
                          }
                        />
                      </div>
                    </div>

                    {/* Earliest start date */}
                    <div className="space-y-1">
                      <Label htmlFor={`draft-${draft.draftId}-earliestStartDate`}>
                        {t("cv.earliestStart")}
                      </Label>
                      <Input
                        id={`draft-${draft.draftId}-earliestStartDate`}
                        type="date"
                        dir="ltr"
                        value={fields.earliestStartDate ?? ""}
                        onChange={(e) =>
                          updateField(
                            draft.draftId,
                            "earliestStartDate",
                            e.target.value || null,
                          )
                        }
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Helper lines above sticky bar */}
      {notReadyCount > 0 && (
        <p className="text-xs text-muted-foreground">
          {notReadyCount === 1
            ? t("cvs.stillNeedsOne")
            : t("cvs.stillNeedsMany", { count: notReadyCount })}
        </p>
      )}
      {exceedsCount > 0 && (
        <p className="text-xs text-amber-800">
          {t("cvs.exceedsRemaining", {
            remaining: cvRemaining,
            extra: exceedsCount,
          })}
        </p>
      )}

      {/* Sticky bottom bar */}
      <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-20 border-t border-[color:var(--field-border,#E5E7EB)] bg-background/95 px-4 py-3 backdrop-blur lg:bottom-0 lg:start-(--vendor-rail-width)">
        <div className="mx-auto flex max-w-[720px] items-center justify-between gap-3 lg:max-w-5xl">
          <Button type="button" variant="outline" onClick={handleCancel}>
            {t("common.cancel")}
          </Button>
          <Button
            type="button"
            disabled={toSend.length === 0 || sending}
            onClick={() => void handleSendAll()}
            className="bg-[#139FA7] font-semibold text-[#0B1D33] hover:bg-[#108990]"
          >
            {sending ? t("common.loading") : sendLabel}
          </Button>
        </div>
      </div>

      {/* Leave dialog */}
      {leaveOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-sm space-y-4 rounded-xl bg-background p-5 shadow-lg">
            <h2 id="leave-dialog-title" className="text-base font-semibold">
              {t("cvs.leaveTitle")}
            </h2>
            <p className="text-sm text-muted-foreground">{t("cvs.leaveBody")}</p>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setLeaveOpen(false)}
              >
                {t("cvs.stay")}
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => router.push(`/vendor/tenders/${invitationId}`)}
              >
                {t("cvs.leave")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SendCvPage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-28 w-full" />
        </div>
      }
    >
      <SendCvsInner />
    </React.Suspense>
  );
}
