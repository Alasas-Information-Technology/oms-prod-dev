"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getVendorSubmissions } from "@/lib/sourcing/api";
import type { VendorSubmissionItem } from "@/lib/sourcing/types";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import { cn } from "@/lib/utils";

type StatusFilter = "" | "SUBMITTED" | "WITHDRAWN" | "REPLACED";

export default function VendorMyCvsPage() {
  const { lang, t } = useVendorPortal();
  const [status, setStatus] = React.useState<StatusFilter>("");
  const [items, setItems] = React.useState<VendorSubmissionItem[]>([]);
  const [counts, setCounts] = React.useState({
    submitted: 0,
    withdrawn: 0,
    replaced: 0,
  });
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [error, setError] = React.useState(false);

  const load = React.useCallback(
    async (nextPage: number, append: boolean, fromEffect = false) => {
      if (!fromEffect) {
        if (append) setLoadingMore(true);
        else setLoading(true);
        setError(false);
      }
      try {
        const res = await getVendorSubmissions({
          status: status || undefined,
          page: nextPage,
        });
        setItems((prev) => (append ? [...prev, ...res.items] : res.items));
        if (res.statusCounts) setCounts(res.statusCounts);
        setTotal(res.total);
        setPage(nextPage);
        setError(false);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [status, lang],
  );

  React.useEffect(() => {
    void Promise.resolve().then(() => load(1, false, true));
  }, [load]);

  const allCount = counts.submitted + counts.withdrawn + counts.replaced;
  const pills: Array<{ key: StatusFilter; label: string; count?: number }> = [
    { key: "", label: "All", count: allCount },
    { key: "SUBMITTED", label: "Submitted", count: counts.submitted },
    { key: "WITHDRAWN", label: "Withdrawn", count: counts.withdrawn },
    { key: "REPLACED", label: "Replaced", count: counts.replaced },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Link
          href="/vendor/tenders"
          aria-label={t("nav.tenders")}
          className="size-11 rounded-full flex items-center justify-center text-[var(--secondary)] hover:bg-[var(--surface-2)]"
        >
          <ArrowLeft className="size-5 rtl:rotate-180" />
        </Link>
        <h1 className="text-[22px] font-bold tracking-tight text-[var(--text-primary)] font-[var(--font-display)]">
          {t("tender.yourCvs")}
        </h1>
      </div>

      {/* Status filter pills from statusCounts */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {pills.map((pill) => {
          const active = status === pill.key;
          return (
            <button
              key={pill.key || "ALL"}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setLoading(true);
                setStatus(pill.key);
              }}
              className={cn(
                "min-h-[44px] px-3.5 rounded-full text-sm font-medium border shrink-0 transition-colors cursor-pointer",
                active
                  ? "bg-[var(--primary)] text-[var(--secondary)] border-transparent font-semibold"
                  : "bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--field-border)] hover:bg-[var(--surface-2)]",
              )}
            >
              {pill.label}
              {pill.count != null ? ` (${pill.count})` : ""}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-2.5">
          <Skeleton className="h-24 w-full rounded-[12px]" />
          <Skeleton className="h-24 w-full rounded-[12px]" />
        </div>
      ) : error ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <p className="text-base text-[var(--text-primary)]">
            Could not load CVs. Please try again.
          </p>
          <Button
            type="button"
            onClick={() => void load(1, false)}
            className="min-h-[44px] bg-[var(--primary)] text-[var(--secondary)] font-semibold"
          >
            Retry
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-base text-[var(--text-secondary)]">
          No CVs found.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <Link
              key={item.candidateId}
              href={
                item.invitationId
                  ? `/vendor/tenders/${item.invitationId}`
                  : "/vendor/tenders"
              }
              className="block rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 hover:border-[var(--field-border)] transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span dir="ltr" className="text-xs font-mono text-[var(--text-secondary)]">
                      <bdi>{item.candidateRef}</bdi>
                    </span>
                    <span dir="ltr" className="text-xs font-mono text-[var(--text-secondary)]">
                      <bdi>{item.requestNo}</bdi>
                    </span>
                  </div>
                  <p className="text-base font-semibold text-[var(--text-primary)]">
                    <bdi>{item.fullName}</bdi>
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    <bdi>{item.designation}</bdi>
                  </p>
                </div>
                <Badge className="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium bg-[#E9E9E8] text-[#595D6B] border-transparent">
                  {item.statusText}
                </Badge>
              </div>
            </Link>
          ))}

          {items.length < total && (
            <div className="pt-1 flex justify-center">
              <Button
                type="button"
                variant="outline"
                disabled={loadingMore}
                onClick={() => void load(page + 1, true)}
                className="min-h-[44px] px-6 border-[var(--field-border)] text-[var(--secondary)] font-semibold"
              >
                {t("tenders.showMore")}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
