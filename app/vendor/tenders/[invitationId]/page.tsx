"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { CvSquares } from "@/components/vendor-portal/CvSquares";
import {
  acceptVendorInvitation,
  declineVendorInvitation,
  getVendorInvitationDetail,
  withdrawVendorCandidate,
} from "@/lib/sourcing/api";
import type { VendorInvitationDetail } from "@/lib/sourcing/types";
import { TONE_CHIP_CLASSES } from "@/lib/vendor-portal/api";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import { cn } from "@/lib/utils";

function extractApiMessage(err: unknown, fallback: string): string {
  const e = err as {
    response?: { data?: { message?: string; error?: { message?: string } } };
    message?: string;
  };
  return (
    e?.response?.data?.error?.message ??
    e?.response?.data?.message ??
    e?.message ??
    fallback
  );
}

function TenderDetailInner() {
  const params = useParams<{ invitationId: string }>();
  const searchParams = useSearchParams();
  const invitationId = params.invitationId;
  const sentRef = searchParams.get("sent");
  const { lang, t } = useVendorPortal();

  const [detail, setDetail] = React.useState<VendorInvitationDetail | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  // Decline sheet state
  const [declineOpen, setDeclineOpen] = React.useState(false);
  const [reasonCode, setReasonCode] = React.useState("");
  const [reasonText, setReasonText] = React.useState("");
  const [declineErr, setDeclineErr] = React.useState<string | null>(null);

  // Inline withdraw confirm state
  const [confirmWithdrawId, setConfirmWithdrawId] = React.useState<string | null>(null);

  const toastShownRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (sentRef && toastShownRef.current !== sentRef) {
      toastShownRef.current = sentRef;
      toast.success(t("cv.sent"));
    }
  }, [sentRef, t]);

  const load = React.useCallback(
    async (fromEffect = false) => {
      if (!fromEffect) {
        setLoading(true);
        setError(false);
      }
      try {
        const res = await getVendorInvitationDetail(invitationId);
        setDetail(res);
        setError(false);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    },
    [invitationId, lang],
  );

  React.useEffect(() => {
    void Promise.resolve().then(() => load(true));
  }, [load]);

  const handleAccept = async () => {
    setBusy(true);
    try {
      const updated = await acceptVendorInvitation(invitationId);
      setDetail(updated);
    } catch (err) {
      toast.error(extractApiMessage(err, "Could not accept invitation."));
    } finally {
      setBusy(false);
    }
  };

  const handleDeclineSubmit = async () => {
    if (!reasonCode) {
      setDeclineErr("Please select a reason.");
      return;
    }
    if (reasonCode === "OTHER" && !reasonText.trim()) {
      setDeclineErr("Please enter details for Other.");
      return;
    }
    setBusy(true);
    setDeclineErr(null);
    try {
      const updated = await declineVendorInvitation(invitationId, {
        reasonCode,
        reasonText: reasonText.trim() || undefined,
      });
      setDetail(updated);
      setDeclineOpen(false);
    } catch (err) {
      setDeclineErr(extractApiMessage(err, "Could not decline invitation."));
    } finally {
      setBusy(false);
    }
  };

  const handleWithdraw = async (candidateId: string) => {
    setBusy(true);
    try {
      const updated = await withdrawVendorCandidate(candidateId);
      setDetail(updated);
      setConfirmWithdrawId(null);
    } catch (err) {
      toast.error(extractApiMessage(err, "Could not withdraw CV."));
    } finally {
      setBusy(false);
    }
  };

  const formatDateTime = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(lang === "ar" ? "ar-AE" : "en-AE", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-32 w-full rounded-[12px]" />
        <Skeleton className="h-44 w-full rounded-[12px]" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <p className="text-base text-[var(--text-primary)]">
          Could not load tender details. Please try again.
        </p>
        <Button
          type="button"
          onClick={() => void load()}
          className="min-h-[44px] bg-[var(--primary)] text-[var(--secondary)] font-semibold"
        >
          Retry
        </Button>
      </div>
    );
  }

  const { invitation, brief, candidates, canAccept, canDecline, canUpload, canWithdraw } =
    detail;
  const briefIsLtrInRtl = lang === "ar" && brief.language === "en";

  return (
    <div className={cn("space-y-5", canUpload && "pb-20")}>
      {/* Header with back link */}
      <div className="flex items-start gap-2">
        <Link
          href="/vendor/tenders"
          aria-label={t("nav.tenders")}
          className="size-11 rounded-full flex items-center justify-center text-[var(--secondary)] hover:bg-[var(--surface-2)] shrink-0"
        >
          <ArrowLeft className="size-5 rtl:rotate-180" />
        </Link>
        <div className="min-w-0 space-y-1 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              dir="ltr"
              className="text-xs font-mono font-medium text-[var(--text-secondary)]"
            >
              <bdi>{invitation.requestNo}</bdi>
            </span>
            <Badge className="rounded-full px-2.5 py-0.5 text-xs font-medium bg-[#E9E9E8] text-[#595D6B] border-transparent">
              {invitation.statusText}
            </Badge>
          </div>
          <h1 className="text-[22px] font-bold tracking-tight text-[var(--text-primary)] font-[var(--font-display)]">
            <bdi>{invitation.designation}</bdi>
          </h1>
        </div>
      </div>

      {/* After-deadline / closed banner */}
      {!invitation.isOpen && (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] p-4 flex items-start gap-2.5 text-sm text-[var(--text-primary)]">
          <AlertCircle className="size-4 text-[var(--text-secondary)] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-medium">{invitation.statusText}</p>
            {invitation.declineReason && (
              <p className="text-[var(--text-secondary)]">{invitation.declineReason}</p>
            )}
          </div>
        </div>
      )}

      {/* Deadline card */}
      <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Badge
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-medium",
              TONE_CHIP_CLASSES[invitation.tone ?? "neutral"],
            )}
          >
            {invitation.timeText ?? invitation.deadlineText}
          </Badge>
          <span className="text-sm text-[var(--text-secondary)]">
            {formatDateTime(invitation.deadlineAt)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 text-sm text-[var(--text-secondary)] pt-2 border-t border-[var(--border)] flex-wrap">
          <span>Batch {invitation.batchNo}</span>
          <div className="flex items-center gap-2">
            <CvSquares cvActive={invitation.cvActive} cvLimit={invitation.cvLimit} />
            <span>
              {invitation.cvActive} of {invitation.cvLimit} CVs
            </span>
          </div>
        </div>

        {(canAccept || canDecline) && (
          <div className="flex items-center gap-2 pt-2 border-t border-[var(--border)]">
            {canAccept && (
              <Button
                type="button"
                disabled={busy}
                onClick={() => void handleAccept()}
                className="min-h-[44px] flex-1 bg-[var(--primary)] text-[var(--secondary)] hover:bg-[var(--primary-dark)] font-semibold"
              >
                {t("tender.accept")}
              </Button>
            )}
            {canDecline && (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  setDeclineErr(null);
                  setDeclineOpen(true);
                }}
                className="min-h-[44px] flex-1 border-[var(--field-border)] text-[var(--text-primary)] font-semibold"
              >
                {t("tender.decline")}
              </Button>
            )}
          </div>
        )}
      </section>

      {/* Your CVs */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          {t("tender.yourCvs")}
        </h2>

        {candidates.length === 0 ? (
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 text-sm text-[var(--text-secondary)]">
            No CVs sent yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {candidates.map((c) => {
              const isHighlighted = sentRef === c.candidateRef;
              const isActiveCandidate = c.status === "SUBMITTED";
              return (
                <article
                  key={c.candidateId}
                  className={cn(
                    "rounded-[12px] border bg-[var(--surface)] p-4 space-y-2.5 transition-colors",
                    isHighlighted
                      ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/30"
                      : "border-[var(--border)]",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          dir="ltr"
                          className="text-xs font-mono text-[var(--text-secondary)]"
                        >
                          <bdi>{c.candidateRef}</bdi>
                        </span>
                        <span className="text-xs text-[var(--text-secondary)]">
                          {formatDateTime(c.submittedAt)}
                        </span>
                      </div>
                      <p className="text-base font-semibold text-[var(--text-primary)]">
                        <bdi>{c.fullName}</bdi>
                      </p>
                      {c.replacedByRef && (
                        <p className="text-xs text-[var(--text-secondary)]">
                          Replaced by <span dir="ltr">{c.replacedByRef}</span>
                        </p>
                      )}
                    </div>
                    <Badge className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium bg-[#E9E9E8] text-[#595D6B] border-transparent">
                      {c.statusText}
                    </Badge>
                  </div>

                  {isActiveCandidate && (canWithdraw || canUpload) && (
                    <div className="pt-2 border-t border-[var(--border)] flex items-center gap-2 flex-wrap">
                      {confirmWithdrawId === c.candidateId ? (
                        <div className="flex items-center gap-2 w-full flex-wrap">
                          <span className="text-xs text-[var(--text-secondary)] me-auto">
                            Withdraw this CV?
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => setConfirmWithdrawId(null)}
                            className="min-h-[44px] border-[var(--field-border)]"
                          >
                            {t("common.cancel")}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={busy}
                            onClick={() => void handleWithdraw(c.candidateId)}
                            className="min-h-[44px] bg-[#8A2A22] text-white hover:bg-[#70221B]"
                          >
                            {t("common.confirm")}
                          </Button>
                        </div>
                      ) : (
                        <>
                          {canWithdraw && (
                            <Button
                              type="button"
                              variant="outline"
                              disabled={busy}
                              onClick={() => setConfirmWithdrawId(c.candidateId)}
                              className="min-h-[44px] border-[var(--field-border)] text-[var(--text-primary)]"
                            >
                              {t("tender.withdraw")}
                            </Button>
                          )}
                          {canUpload && (
                            <Button
                              asChild
                              variant="outline"
                              className="min-h-[44px] border-[var(--field-border)] text-[var(--secondary)] font-semibold"
                            >
                              <Link
                                href={`/vendor/tenders/${invitationId}/cv?replace=${c.candidateId}`}
                              >
                                {t("tender.replace")}
                              </Link>
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Brief (rule L6) */}
      <section className="space-y-2.5">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          {t("tender.brief")}
        </h2>
        {brief.notice && (
          <p className="rounded-[8px] bg-[#F6E7C3]/60 text-[#6B4400] px-3 py-2 text-xs font-medium">
            {brief.notice}
          </p>
        )}
        <div
          dir={briefIsLtrInRtl ? "ltr" : "auto"}
          className={cn(
            "rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 text-sm text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed",
            briefIsLtrInRtl && "text-start",
          )}
        >
          {brief.text}
        </div>
      </section>

      {/* Sticky bottom bar: Send a CV */}
      {canUpload && (
        <div className="fixed bottom-[calc(56px+env(safe-area-inset-bottom))] lg:bottom-0 inset-x-0 lg:start-56 z-20 bg-[var(--surface)] border-t border-[var(--border)] px-4 py-3">
          <div className="max-w-[720px] mx-auto">
            <Button
              asChild
              className="w-full min-h-[48px] bg-[var(--primary)] text-[var(--secondary)] hover:bg-[var(--primary-dark)] font-semibold text-base"
            >
              <Link href={`/vendor/tenders/${invitationId}/cv`}>
                {t("tender.sendCv")}
              </Link>
            </Button>
          </div>
        </div>
      )}

      {/* Decline Sheet */}
      <Sheet open={declineOpen} onOpenChange={setDeclineOpen}>
        <SheetContent side="bottom" className="max-w-[720px] mx-auto rounded-t-[16px]">
          <SheetHeader>
            <SheetTitle>{t("tender.decline")}</SheetTitle>
          </SheetHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              {detail.declineReasons.map((r) => (
                <label
                  key={r.code}
                  className={cn(
                    "min-h-[44px] px-3 py-2 rounded-[8px] border flex items-center gap-3 cursor-pointer text-sm",
                    reasonCode === r.code
                      ? "border-[var(--secondary)] bg-[var(--primary-tint)] font-medium"
                      : "border-[var(--field-border)] bg-[var(--surface)]",
                  )}
                >
                  <input
                    type="radio"
                    name="decline-reason"
                    value={r.code}
                    checked={reasonCode === r.code}
                    onChange={() => setReasonCode(r.code)}
                    className="size-4 accent-[var(--secondary)]"
                  />
                  <span>{r.label}</span>
                </label>
              ))}
            </div>

            {reasonCode === "OTHER" && (
              <div className="space-y-1.5">
                <Label htmlFor="decline-other-text">Details</Label>
                <Textarea
                  id="decline-other-text"
                  value={reasonText}
                  onChange={(e) => setReasonText(e.target.value)}
                  rows={3}
                  className="border-[var(--field-border)]"
                />
              </div>
            )}

            {declineErr && (
              <p role="alert" className="text-sm text-[#8A2A22]">
                {declineErr}
              </p>
            )}

            <div className="flex items-center gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setDeclineOpen(false)}
                className="min-h-[44px] flex-1 border-[var(--field-border)]"
              >
                {t("common.cancel")}
              </Button>
              <Button
                type="button"
                disabled={busy}
                onClick={() => void handleDeclineSubmit()}
                className="min-h-[44px] flex-1 bg-[var(--primary)] text-[var(--secondary)] hover:bg-[var(--primary-dark)] font-semibold"
              >
                {t("common.confirm")}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export default function VendorTenderDetailPage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-48 w-full rounded-[12px]" />}>
      <TenderDetailInner />
    </React.Suspense>
  );
}
