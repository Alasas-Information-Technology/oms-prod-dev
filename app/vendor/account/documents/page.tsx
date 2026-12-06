"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getVendorCompanyDocuments,
  VENDOR_STATUS_TEXT,
} from "@/lib/vendor-portal/api";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import type { VendorCompanyDocumentsResponse } from "@/lib/vendor-portal/types";
import { cn } from "@/lib/utils";

function DocumentsListInner() {
  const { lang, t } = useVendorPortal();
  const searchParams = useSearchParams();
  const uploadedId = searchParams.get("uploaded");

  const [data, setData] = React.useState<VendorCompanyDocumentsResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(false);

  const toastShownRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (uploadedId && toastShownRef.current !== uploadedId) {
      toastShownRef.current = uploadedId;
      toast.success(t("common.save"));
    }
  }, [uploadedId, t]);

  const load = React.useCallback(
    async (fromEffect = false) => {
      if (!fromEffect) {
        setLoading(true);
        setError(false);
      }
      try {
        const res = await getVendorCompanyDocuments(lang);
        setData(res);
        setError(false);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    },
    [lang],
  );

  React.useEffect(() => {
    void Promise.resolve().then(() => load(true));
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Link
          href="/vendor"
          aria-label={t("nav.home")}
          className="size-10 rounded-md flex items-center justify-center text-[var(--secondary)] hover:bg-[var(--surface-2)]"
        >
          <ArrowLeft className="size-5 rtl:rotate-180" />
        </Link>
        <h1 className="text-[22px] font-bold tracking-tight text-[var(--text-primary)] font-[var(--font-display)]">
          {t("account.documents")}
        </h1>
      </div>
      <p className="max-w-prose text-sm text-muted-foreground">{t("docs.context")}</p>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-6 w-64" />
          <Skeleton className="h-32 w-full rounded-[12px]" />
          <Skeleton className="h-32 w-full rounded-[12px]" />
        </div>
      ) : error || !data ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <p className="text-base text-[var(--text-primary)]">
            Could not load company documents. Please try again.
          </p>
          <Button
            type="button"
            onClick={() => void load()}
            className="min-h-9 bg-[var(--primary)] text-[var(--secondary)] font-semibold"
          >
            Retry
          </Button>
        </div>
      ) : (
        <>
          <p className="text-sm font-medium text-[var(--text-secondary)]">
            {data.summaryText}
          </p>

          <div className="space-y-3 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(min(100%,25rem),1fr))] lg:items-start lg:gap-3 lg:space-y-0">
            {data.items.map((item) => {
              const isHighlighted = uploadedId === item.requirementId;
              return (
                <article
                  key={item.requirementId}
                  className={cn(
                    "rounded-[12px] border bg-[var(--surface)] p-4 space-y-3",
                    isHighlighted
                      ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/30"
                      : "vendor-panel border-[var(--border)]",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base font-semibold text-[var(--text-primary)]">
                          <bdi>{item.name}</bdi>
                        </h2>
                        <span className="text-xs font-medium text-[var(--text-secondary)]">
                          {item.mandatory ? t("docs.required") : t("docs.optional")}
                        </span>
                      </div>
                      {item.description && (
                        <p className="text-sm text-[var(--text-secondary)]">
                          <bdi>{item.description}</bdi>
                        </p>
                      )}
                    </div>

                    <span
                      className={cn(
                        "text-xs font-medium",
                        VENDOR_STATUS_TEXT[item.tone],
                      )}
                    >
                      {item.stateText}
                    </span>
                  </div>

                  {item.expiryText && (
                    <p className="text-xs text-[var(--text-secondary)]">
                      {item.expiryText}
                    </p>
                  )}

                  {item.latest?.rejectReason && (
                    <p className="rounded-[8px] bg-[#F3D9D4]/60 text-[#8A2A22] px-3 py-2 text-xs font-medium">
                      {item.latest.rejectReason}
                    </p>
                  )}

                  {item.note && (
                    <p className="rounded-[8px] bg-[#DCE7EF]/50 text-[#27506D] px-3 py-2 text-xs font-medium">
                      {item.note}
                    </p>
                  )}

                  <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2 flex-wrap">
                    {item.latest ? (
                      <a
                        href={`/api/vendor/account/documents/files/${item.latest.documentId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--secondary)] underline underline-offset-4"
                      >
                        <span dir="ltr">{item.latest.fileName}</span>
                        <ExternalLink className="size-3.5" />
                      </a>
                    ) : (
                      <span />
                    )}

                    {item.canUpload && (
                      <Button
                        asChild
                        variant={item.latest ? "outline" : "default"}
                        className={cn(
                          "min-h-[44px] font-semibold",
                          item.latest
                            ? "border-[var(--field-border)] text-[var(--secondary)]"
                            : "bg-[var(--primary)] text-[var(--secondary)] hover:bg-[var(--primary-dark)]",
                        )}
                      >
                        <Link href={`/vendor/account/documents/${item.requirementId}`}>
                          {item.latest ? t("docs.uploadNew") : t("docs.upload")}
                        </Link>
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export default function VendorCompanyDocumentsPage() {
  return (
    <React.Suspense fallback={<Skeleton className="h-48 w-full rounded-[12px]" />}>
      <DocumentsListInner />
    </React.Suspense>
  );
}
