"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CvSquares } from "@/components/vendor-portal/CvSquares";
import {
  getVendorHome,
  targetToRoute,
  VENDOR_STATUS_TEXT,
} from "@/lib/vendor-portal/api";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import type { VendorHomeResponse } from "@/lib/vendor-portal/types";
import { cn } from "@/lib/utils";

export default function VendorHomePage() {
  const { lang, t } = useVendorPortal();
  const [data, setData] = React.useState<VendorHomeResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(false);

  const load = React.useCallback(async (fromEffect = false) => {
    if (!fromEffect) {
      setLoading(true);
      setError(false);
    }
    try {
      const res = await getVendorHome(lang);
      setData(res);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [lang]);

  React.useEffect(() => {
    void Promise.resolve().then(() => load(true));
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-28 w-full rounded-[12px]" />
        <Skeleton className="h-28 w-full rounded-[12px]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 text-start space-y-3">
        <p className="text-base font-medium text-[var(--text-primary)]">
          Could not load your home summary. Check your connection and try again.
        </p>
        <Button
          type="button"
          onClick={() => void load()}
          className="min-h-9 bg-[var(--primary)] text-[var(--secondary)] hover:bg-[var(--primary-dark)] font-semibold"
        >
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="min-w-0 space-y-1">
        <h1 className="text-[22px] font-bold tracking-tight text-[var(--text-primary)] font-[var(--font-display)]">
        <bdi>{data.greeting}</bdi>
      </h1>
        <p className="max-w-prose text-sm text-muted-foreground">{t("home.context")}</p>
      </div>

      <div className="space-y-6 xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(20rem,36%)] xl:items-start xl:gap-6 xl:space-y-0">
      {/* Needs you */}
      <section aria-labelledby="needs-you-heading" className="min-w-0 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="needs-you-heading"
            className="text-base font-semibold text-[var(--text-primary)]"
          >
            {t("home.needsYou")}
          </h2>
          {data.needsYou.total > 3 && (
            <Link
              href="/vendor/needs-you"
              className="min-h-[44px] inline-flex items-center gap-1 text-sm font-medium text-[var(--secondary)] underline underline-offset-4"
            >
              <span>{t("common.seeAll", { n: data.needsYou.total })}</span>
              <ChevronRight className="size-4 rtl:rotate-180" />
            </Link>
          )}
        </div>

        {data.needsYou.items.length === 0 ? (
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-base text-[var(--text-secondary)]">
              {t("home.empty")}
            </p>
            <Button
              asChild
              className="min-h-[48px] bg-[var(--primary)] text-[var(--secondary)] hover:bg-[var(--primary-dark)] font-semibold shrink-0"
            >
              <Link href="/vendor/tenders">{t("home.seeTenders")}</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {data.needsYou.items.map((item) => (
              <article
                key={item.id}
                className="vendor-panel rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-base font-semibold text-[var(--text-primary)]">
                      <bdi>{item.title}</bdi>
                    </h3>
                    <p className="text-sm text-[var(--text-secondary)]">
                      <bdi>{item.detail}</bdi>
                    </p>
                  </div>
                  <span
                    className={cn(
                      "text-xs font-medium",
                      VENDOR_STATUS_TEXT[item.tone],
                    )}
                  >
                    {item.timeText}
                  </span>
                </div>
                <div>
                  <Button
                    asChild
                    variant="outline"
                    className="min-h-9 border-[var(--field-border)] text-[var(--secondary)] font-semibold hover:bg-[var(--surface-2)]"
                  >
                    <Link href={targetToRoute(item.action.target)}>
                      {item.action.label}
                    </Link>
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Open tenders horizontal scroller */}
      {data.openTenders.length > 0 && (
        <section aria-labelledby="open-tenders-heading" className="min-w-0 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="open-tenders-heading"
              className="text-base font-semibold text-[var(--text-primary)]"
            >
              {t("home.openTenders")}
            </h2>
            <Link
              href="/vendor/tenders"
              className="min-h-[44px] inline-flex items-center gap-1 text-sm font-medium text-[var(--secondary)] underline underline-offset-4"
            >
              <span>{t("home.seeTenders")}</span>
              <ChevronRight className="size-4 rtl:rotate-180" />
            </Link>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2 snap-x lg:grid lg:grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] lg:overflow-visible lg:pb-0 xl:grid-cols-1">
            {data.openTenders.map((tender) => (
              <Link
                key={tender.invitationId}
                href={`/vendor/tenders/${tender.invitationId}`}
                className="min-w-[260px] max-w-[290px] shrink-0 snap-start vendor-panel rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col justify-between gap-3 hover:border-[var(--field-border)] transition-colors lg:min-w-0 lg:max-w-none lg:hover:bg-muted/40"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span dir="ltr" className="text-xs tabular-nums text-[var(--text-secondary)]">
                      <bdi>{tender.requestNo}</bdi>
                    </span>
                    <span
                      className={cn(
                        "text-xs font-medium",
                        VENDOR_STATUS_TEXT[tender.tone],
                      )}
                    >
                      {tender.timeText}
                    </span>
                  </div>
                  <p className="text-base font-semibold text-[var(--text-primary)] line-clamp-2">
                    <bdi>{tender.roleText || tender.designation}</bdi>
                  </p>
                </div>
                <CvSquares cvActive={tender.cvActive} cvLimit={tender.cvLimit} />
              </Link>
            ))}
          </div>
        </section>
      )}
      </div>
    </div>
  );
}
