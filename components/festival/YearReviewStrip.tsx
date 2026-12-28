"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import api from "@/lib/api/axios";
import { useFestival } from "./FestivalProvider";

interface YearReviewItem {
  key: string;
  count: number;
  sentence: string;
}

interface YearReviewPayload {
  year: number;
  items: YearReviewItem[];
  busiestMonth: string | null;
}

const dubaiDayFmt = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Dubai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function getNewYearReviewYear(): number | null {
  const day = dubaiDayFmt.format(new Date());
  const md = day.slice(5);
  if (md === "01-01" || md === "01-02" || md === "01-03") {
    return Number(day.slice(0, 4)) - 1;
  }
  return null;
}

/**
 * FT5: "Your <year> in OMS" strip shown on 1 to 3 Jan (On, Calm, and Off — no motion).
 * Never shown on vendor pages. Renders nothing if there are no non-zero items.
 */
export function YearReviewStrip({ inset = false }: { inset?: boolean }) {
  const pathname = usePathname();
  const { festival } = useFestival();
  const [data, setData] = React.useState<YearReviewPayload | null>(null);
  const [testJan1, setTestJan1] = React.useState(false);

  React.useEffect(() => {
    const onTrigger = () => setTestJan1(true);
    window.addEventListener("oms:test-jan1-new-year", onTrigger);
    return () => window.removeEventListener("oms:test-jan1-new-year", onTrigger);
  }, []);

  const isVendor = pathname?.startsWith("/vendor") || pathname?.startsWith("/intake");
  const naturalYear = getNewYearReviewYear();
  const reviewYear = naturalYear ?? (testJan1 ? new Date().getFullYear() : null);
  const active = !isVendor && reviewYear !== null && (!festival || festival.code === "NEW_YEAR");

  React.useEffect(() => {
    if (!active || reviewYear === null) return;
    let cancelled = false;
    api
      .get(`/v1/me/year-review?year=${reviewYear}`)
      .then((res) => {
        if (cancelled) return;
        const payload = (res.data?.data ?? res.data) as YearReviewPayload | null;
        if (payload && Array.isArray(payload.items) && payload.items.length > 0) {
          setData(payload);
        }
      })
      .catch(() => {
        /* non-blocking seasonal summary */
      });
    return () => {
      cancelled = true;
    };
  }, [active, reviewYear]);

  if (!active || !data || data.items.length === 0) return null;

  return (
    <section
      aria-label={`Your ${data.year} in OMS`}
      data-testid="year-review-strip"
      className={inset ? "mx-auto w-full px-4 sm:px-6 print:hidden" : "w-full print:hidden"}
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-border/70 bg-card px-4 py-3 text-sm shadow-xs">
        <span className="font-semibold text-foreground">
          Your {data.year} in OMS:
        </span>
        {data.items.slice(0, 4).map((item) => (
          <span key={item.key} className="text-muted-foreground">
            {item.sentence}
          </span>
        ))}
        {data.busiestMonth && (
          <span className="font-medium text-foreground">
            Your busiest month was {data.busiestMonth}
          </span>
        )}
      </div>
    </section>
  );
}
