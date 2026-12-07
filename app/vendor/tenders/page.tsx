"use client";

import * as React from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { CvSquares } from "@/components/vendor-portal/CvSquares";
import { getVendorInvitations } from "@/lib/sourcing/api";
import type {
  VendorInvitationListItem,
  VendorInvitationsCounts,
} from "@/lib/sourcing/types";
import { VENDOR_STATUS_TEXT } from "@/lib/vendor-portal/api";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import { cn } from "@/lib/utils";

type TabKey = "OPEN" | "ANSWERED" | "CLOSED";

export default function VendorTendersPage() {
  const { lang, t } = useVendorPortal();
  const [tab, setTab] = React.useState<TabKey>("OPEN");
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedQ, setDebouncedQ] = React.useState("");
  const [items, setItems] = React.useState<VendorInvitationListItem[]>([]);
  const [counts, setCounts] = React.useState<VendorInvitationsCounts>({
    OPEN: 0,
    ANSWERED: 0,
    CLOSED: 0,
  });
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [error, setError] = React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(searchInput.trim());
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const load = React.useCallback(
    async (nextPage: number, append: boolean, fromEffect = false) => {
      if (!fromEffect) {
        if (append) setLoadingMore(true);
        else setLoading(true);
        setError(false);
      }
      try {
        const res = await getVendorInvitations({
          tab,
          q: debouncedQ || undefined,
          page: nextPage,
        });
        setItems((prev) => (append ? [...prev, ...res.items] : res.items));
        setCounts(res.counts);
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
    [tab, debouncedQ, lang],
  );

  React.useEffect(() => {
    void Promise.resolve().then(() => load(1, false, true));
  }, [load]);

  const segments: Array<{ key: TabKey; label: string; count: number }> = [
    { key: "OPEN", label: t("tenders.open"), count: counts.OPEN },
    { key: "ANSWERED", label: t("tenders.answered"), count: counts.ANSWERED },
    { key: "CLOSED", label: t("tenders.closed"), count: counts.CLOSED },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <h1 className="text-[22px] font-bold tracking-tight text-[var(--text-primary)] font-[var(--font-display)]">
          {t("nav.tenders")}
        </h1>
          <p className="max-w-prose text-sm text-muted-foreground">{t("tenders.context")}</p>
        </div>
        <Link
          href="/vendor/tenders/cvs"
          className="min-h-[44px] inline-flex items-center text-sm font-medium text-[var(--secondary)] underline underline-offset-4"
        >
          {t("tender.yourCvs")}
        </Link>
      </div>

      <div className="space-y-4 lg:flex lg:items-center lg:gap-4 lg:space-y-0 lg:rounded-xl lg:border lg:border-border lg:bg-card lg:p-2.5">
      {/* Search (400 ms debounce) */}
      <div className="relative min-w-0 lg:flex-1">
        <Search className="size-4 text-[var(--text-secondary)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <Input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder={t("tenders.search")}
          aria-label={t("tenders.search")}
          className="min-h-[44px] ps-10 bg-[var(--surface)] border-[var(--field-border)] lg:h-10 lg:min-h-10 lg:text-sm"
        />
      </div>

      {/* Segments: Open, Answered, Closed with counts */}
      <div
        role="tablist"
        aria-label={t("nav.tenders")}
        className="grid grid-cols-3 gap-1.5 rounded-[12px] bg-[var(--surface-2)] p-1 lg:flex lg:flex-wrap"
      >
        {segments.map((seg) => {
          const active = tab === seg.key;
          return (
            <button
              key={seg.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setLoading(true);
                setTab(seg.key);
              }}
              className={cn(
                "min-h-[44px] rounded-[8px] px-2 text-sm font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer lg:min-h-9 lg:px-3",
                active
                  ? "bg-[var(--surface)] text-[var(--secondary)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              <span>{seg.label}</span>
              <span className="text-xs tabular-nums opacity-80">({seg.count})</span>
            </button>
          );
        })}
      </div>

      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-32 w-full rounded-[12px]" />
          <Skeleton className="h-32 w-full rounded-[12px]" />
        </div>
      ) : error ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <p className="text-base text-[var(--text-primary)]">
            Could not load tenders. Please try again.
          </p>
          <Button
            type="button"
            onClick={() => void load(1, false)}
            className="min-h-9 bg-[var(--primary)] text-[var(--secondary)] font-semibold"
          >
            Retry
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-base text-[var(--text-secondary)]">
          No tenders in this list.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="space-y-3 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(min(100%,25rem),1fr))] lg:gap-3 lg:space-y-0">
          {items.map((item) => (
            <Link
              key={item.invitationId}
              href={`/vendor/tenders/${item.invitationId}`}
              className="vendor-panel block rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3 hover:border-[var(--field-border)] transition-colors lg:min-w-0 lg:p-5 lg:hover:bg-muted/40"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      dir="ltr"
                      className="text-xs tabular-nums font-medium text-[var(--text-secondary)]"
                    >
                      <bdi>{item.requestNo}</bdi>
                    </span>
                    <span
                      className={cn(
                        "text-xs font-medium",
                        VENDOR_STATUS_TEXT[item.tone ?? "neutral"],
                      )}
                    >
                      {item.timeText ?? item.deadlineText}
                    </span>
                  </div>
                  <h2 className="text-base font-semibold text-[var(--text-primary)] lg:text-lg">
                    <bdi>{item.roleText || item.designation}</bdi>
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {item.positions} {item.positions === 1 ? "position" : "positions"}
                  </p>
                </div>

                <span className="text-xs font-medium text-muted-foreground">
                  {item.statusText}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1 border-t border-[var(--border)]">
                <CvSquares cvActive={item.cvActive} cvLimit={item.cvLimit} />
              </div>
            </Link>
          ))}

          </div>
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
