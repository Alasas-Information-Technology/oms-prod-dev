"use client";

import * as React from "react";
import Link from "next/link";

import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  acceptVendorDocument,
  getReviewDetail,
  rejectVendorDocument,
} from "@/lib/vendor-compliance/api";
import type { ReviewDetailResponse } from "@/lib/vendor-compliance/types";

function extractError(err: unknown, fallback: string): string {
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

export default function Review({documentId,onReviewed}:{documentId:string;onReviewed?:()=>void}) {
  const [detail, setDetail] = React.useState<ReviewDetailResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [expiryDate, setExpiryDate] = React.useState("");
  const [rejectReason, setRejectReason] = React.useState("");
  const [actionErr, setActionErr] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(
    async (fromEffect = false) => {
      if (!fromEffect) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await getReviewDetail(documentId);
        setDetail(res);
        setExpiryDate(res.document.expiryDate ?? "");
        setError(null);
      } catch (err) {
        setError(extractError(err, "Could not load document."));
      } finally {
        setLoading(false);
      }
    },
    [documentId],
  );

  React.useEffect(() => {
    void Promise.resolve().then(() => load(true));
  }, [load]);

  const handleAccept = async () => {
    setBusy(true);
    setActionErr(null);
    try {
      const updated = await acceptVendorDocument(
        documentId,
        expiryDate.trim() || undefined,
      );
      setDetail(updated);onReviewed?.();
      toast.success("Document accepted.");
    } catch (err) {
      setActionErr(extractError(err, "Could not accept document."));
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    if (rejectReason.trim().length < 3) {
      setActionErr("Rejection reason must be at least 3 characters.");
      return;
    }
    setBusy(true);
    setActionErr(null);
    try {
      const updated = await rejectVendorDocument(documentId, rejectReason.trim());
      setDetail(updated);onReviewed?.();
      toast.success("Document rejected.");
    } catch (err) {
      setActionErr(extractError(err, "Could not reject document."));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 max-w-6xl mx-auto space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-[480px] w-full" />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="p-6 max-w-6xl mx-auto space-y-3">
        <p className="text-sm text-destructive">{error ?? "Document not found."}</p>
        <Button asChild variant="outline">
          <Link href="/app/vendors?tab=documents">Back to list</Link>
        </Button>
      </div>
    );
  }

  const { document: doc, requirement, versions, events, canReview } = detail;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon">
            <Link href="/app/vendors?tab=documents" aria-label="Back to vendor documents">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <div>
            {!onReviewed&&<h1 className="text-xl font-bold"><bdi>{doc.vendorName}</bdi></h1>}
            <p className="text-sm text-muted-foreground">
              {requirement.name} · v{doc.version}
            </p>
          </div>
        </div>
        <Badge variant="secondary">{doc.stateText}</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Inline file viewer (PDF or image) */}
        <div className="lg:col-span-2 rounded-lg border bg-card overflow-hidden">
          <iframe
            src={`/api/vendor-compliance/review/${documentId}/file`}
            title={`${doc.vendorName} — ${requirement.name}`}
            className="w-full h-[560px] bg-white"
          />
        </div>

        {/* Facts, Review controls, Versions, Events */}
        <div className="space-y-4">
          <section className="rounded-lg border bg-card p-4 space-y-2 text-sm">
            <h2 className="font-semibold">Document details</h2>
            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Uploaded by</dt>
                <dd>{doc.uploadedByName}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Uploaded</dt>
                <dd>{doc.uploadedText}</dd>
              </div>
              {doc.documentNumber && (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Document no.</dt>
                  <dd className="font-mono">{doc.documentNumber}</dd>
                </div>
              )}
              {doc.issueDate && (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Issue date</dt>
                  <dd>{doc.issueDate}</dd>
                </div>
              )}
              {doc.expiryText && (
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Expiry</dt>
                  <dd>{doc.expiryText}</dd>
                </div>
              )}
              {doc.rejectReason && (
                <div className="pt-2 border-t text-destructive">
                  <dt className="font-medium">Reject reason</dt>
                  <dd>{doc.rejectReason}</dd>
                </div>
              )}
            </dl>
          </section>

          {canReview && (
            <section className="rounded-lg border bg-card p-4 space-y-4">
              <h2 className="font-semibold text-sm">Review decision</h2>
              {actionErr && (
                <p role="alert" className="text-xs text-destructive font-medium">
                  {actionErr}
                </p>
              )}

              {requirement.expiryRule !== "NONE" && (
                <div className="space-y-1.5">
                  <Label htmlFor={documentId+"-review-expiry"}>Expiry date (optional correction)</Label>
                  <Input
                    id={documentId+"-review-expiry"}
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                  />
                </div>
              )}

              <Button
                type="button"
                disabled={busy}
                onClick={() => void handleAccept()}
                className="w-full"
              >
                Accept
              </Button>

              <div className="pt-3 border-t space-y-2">
                <Label htmlFor={documentId+"-review-reject-reason"}>Rejection reason</Label>
                <Textarea
                  id={documentId+"-review-reject-reason"}
                  rows={2}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="At least 3 characters"
                />
                <Button
                  type="button"
                  variant="destructive"
                  disabled={busy}
                  onClick={() => void handleReject()}
                  className="w-full"
                >
                  Reject
                </Button>
              </div>
            </section>
          )}

          {versions.length > 0 && (
            <section className="rounded-lg border bg-card p-4 space-y-2 text-sm">
              <h2 className="font-semibold">Versions</h2>
              <ul className="space-y-1.5 text-xs">
                {versions.map((v) => (
                  <li key={v.documentId} className="flex items-center justify-between gap-2">
                    <Link
                      href={`/app/vendors/documents/${v.documentId}`}
                      className="underline underline-offset-2"
                    >
                      v{v.version} ({v.reviewState})
                    </Link>
                    <span className="text-muted-foreground">{v.uploadedText}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {events.length > 0 && (
            <section className="rounded-lg border bg-card p-4 space-y-2 text-sm">
              <h2 className="font-semibold">Events</h2>
              <ul className="space-y-1.5 text-xs">
                {events.map((ev, idx) => (
                  <li key={`${ev.at}-${idx}`} className="flex justify-between gap-2">
                    <span>{ev.text}</span>
                    <span className="text-muted-foreground shrink-0">{ev.atText}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
