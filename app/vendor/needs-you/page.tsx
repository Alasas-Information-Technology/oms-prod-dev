"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getVendorNeedsYou,
  targetToRoute,
  TONE_CHIP_CLASSES,
} from "@/lib/vendor-portal/api";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import type { VendorNeedsYouResponse } from "@/lib/vendor-portal/types";
import { cn } from "@/lib/utils";

export default function VendorNeedsYouPage() {
  const { lang, t } = useVendorPortal();
  const [data, setData] = React.useState<VendorNeedsYouResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(false);

  const load = React.useCallback(async (fromEffect = false) => {
    if (!fromEffect) {
      setLoading(true);
      setError(false);
    }
    try {
      const res = await getVendorNeedsYou(lang);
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

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Link
          href="/vendor"
          aria-label={t("nav.home")}
          className="size-11 rounded-full flex items-center justify-center text-[var(--secondary)] hover:bg-[var(--surface-2)]"
        >
          <ArrowLeft className="size-5 rtl:rotate-180" />
        </Link>
        <h1 className="text-[22px] font-bold text-[var(--text-primary)]">
          {t("home.needsYou")}
        </h1>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-[12px]" />
          <Skeleton className="h-24 w-full rounded-[12px]" />
        </div>
      ) : error || !data ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <p className="text-base text-[var(--text-primary)]">
            Could not load items. Please try again.
          </p>
          <Button
            type="button"
            onClick={() => void load()}
            className="min-h-[44px] bg-[var(--primary)] text-[var(--secondary)] font-semibold"
          >
            Retry
          </Button>
        </div>
      ) : data.items.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-base text-[var(--text-secondary)]">{t("home.empty")}</p>
          <Button
            asChild
            className="min-h-[48px] bg-[var(--primary)] text-[var(--secondary)] font-semibold"
          >
            <Link href="/vendor/tenders">{t("home.seeTenders")}</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {data.items.map((item) => (
            <article
              key={item.id}
              className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    <bdi>{item.title}</bdi>
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)]">
                    <bdi>{item.detail}</bdi>
                  </p>
                </div>
                <Badge
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 text-xs font-medium",
                    TONE_CHIP_CLASSES[item.tone],
                  )}
                >
                  {item.timeText}
                </Badge>
              </div>
              <Button
                asChild
                variant="outline"
                className="min-h-[44px] border-[var(--field-border)] text-[var(--secondary)] font-semibold"
              >
                <Link href={targetToRoute(item.action.target)}>
                  {item.action.label}
                </Link>
              </Button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
