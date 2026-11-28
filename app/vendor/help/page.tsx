"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getVendorHelp } from "@/lib/vendor-portal/api";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import type { VendorHelpResponse } from "@/lib/vendor-portal/types";

function CopyFieldButton({ value }: { value: string }) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      } else {
        throw new Error("no clipboard");
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const el = document.querySelector(`[data-copy-value="${CSS.escape(value)}"]`);
      if (el) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={() => void handleCopy()}
      aria-label={`Copy ${value}`}
      className="size-11 shrink-0 border-[var(--field-border)] text-[var(--secondary)]"
    >
      {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
    </Button>
  );
}

export default function VendorHelpPage() {
  const { lang, t } = useVendorPortal();
  const [data, setData] = React.useState<VendorHelpResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(false);

  const load = React.useCallback(async (fromEffect = false) => {
    if (!fromEffect) {
      setLoading(true);
      setError(false);
    }
    try {
      const res = await getVendorHelp(lang);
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
    <div className="space-y-4 lg:max-w-4xl">
      <div className="flex items-center gap-2">
        <Link
          href="/vendor"
          aria-label={t("nav.home")}
          className="size-10 rounded-md flex items-center justify-center text-[var(--secondary)] hover:bg-[var(--surface-2)]"
        >
          <ArrowLeft className="size-5 rtl:rotate-180" />
        </Link>
        <h1 className="text-[22px] font-bold text-[var(--text-primary)]">
          {t("account.help")}
        </h1>
      </div>

      {loading ? (
        <Skeleton className="h-40 w-full rounded-[12px]" />
      ) : error || !data ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <p className="text-base text-[var(--text-primary)]">
            Could not load help contact details. Please try again.
          </p>
          <Button
            type="button"
            onClick={() => void load()}
            className="min-h-9 bg-[var(--primary)] text-[var(--secondary)] font-semibold"
          >
            Retry
          </Button>
        </div>
      ) : !data.email && !data.phone && !data.hoursText ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
          <p className="text-base text-[var(--text-secondary)]">
            {t("home.empty")}
          </p>
        </div>
      ) : (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          {data.email && (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-xs text-[var(--text-secondary)] block">Email</span>
                <span
                  dir="ltr"
                  data-copy-value={data.email}
                  className="text-base font-medium text-[var(--text-primary)] select-all break-all"
                >
                  <bdi>{data.email}</bdi>
                </span>
              </div>
              <CopyFieldButton value={data.email} />
            </div>
          )}
          {data.phone && (
            <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--border)]">
              <div className="min-w-0">
                <span className="text-xs text-[var(--text-secondary)] block">Phone</span>
                <span
                  dir="ltr"
                  data-copy-value={data.phone}
                  className="text-base font-medium text-[var(--text-primary)] select-all"
                >
                  <bdi>{data.phone}</bdi>
                </span>
              </div>
              <CopyFieldButton value={data.phone} />
            </div>
          )}
          {data.hoursText && (
            <div className="pt-3 border-t border-[var(--border)]">
              <span className="text-base text-[var(--text-secondary)]">
                <bdi>{data.hoursText}</bdi>
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
