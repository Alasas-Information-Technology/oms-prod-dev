"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import type { VendorAccountError } from "@/lib/vendor-portal/types";

export const accountCard = "rounded-xl border border-border bg-[var(--surface)] p-4 sm:p-5";
export const accountPrimary = "min-h-12 whitespace-normal bg-primary text-secondary hover:bg-primary/90 focus-visible:ring-secondary focus-visible:ring-offset-2";
export const accountAction = "min-h-11 whitespace-normal text-secondary focus-visible:ring-secondary focus-visible:ring-offset-2";
export const accountField = "min-h-11 border-[var(--field-border)] focus-visible:ring-secondary focus-visible:ring-offset-2";

export function AccountHeading({ children, back }: { children: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      {back && (
        <Button asChild variant="ghost" size="icon" className={`size-11 shrink-0 ${accountAction}`}>
          <Link href={back.href} aria-label={back.label}><ArrowLeft aria-hidden="true" className="rtl:rotate-180" /></Link>
        </Button>
      )}
      <h1 className="min-w-0 wrap-anywhere text-[22px] font-bold text-[var(--text-primary)]">{children}</h1>
    </div>
  );
}

export function AccountLoading() {
  const { t } = useVendorPortal();
  return <div role="status"><span className="sr-only">{t("common.loading")}</span><Skeleton className="h-32 w-full rounded-xl motion-reduce:animate-none" /></div>;
}

export function AccountLoadError({ error, retry }: { error?: VendorAccountError; retry: () => void }) {
  const { t } = useVendorPortal();
  return (
    <div className={`${accountCard} space-y-3`}>
      <p role="alert">{error?.message || t("common.requestFailed")}</p>
      <Button variant="outline" className={accountAction} onClick={retry}>{t("common.retry")}</Button>
    </div>
  );
}

export interface AccountFormError { field?: string; message: string }

export function AccountErrorSummary({ errors, idPrefix }: { errors: AccountFormError[]; idPrefix: string }) {
  const { t } = useVendorPortal();
  if (!errors.length) return null;
  return (
    <div id={`${idPrefix}-errors`} role="alert" tabIndex={-1}
      className="space-y-2 rounded-lg border border-destructive bg-[var(--surface)] p-3 text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2">
      {errors.some((error) => error.field) && <h2 className="font-semibold">{t("cv.errorsTitle")}</h2>}
      <ul className="space-y-1">
        {errors.map(({ field, message }, index) => (
          <li key={index}>{field ? (
            <a className="inline-flex min-h-11 items-center underline decoration-current underline-offset-4 focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2"
              href={`#${idPrefix}-${field}`} onClick={(event) => {
                event.preventDefault();
                document.getElementById(`${idPrefix}-${field}`)?.focus();
              }}>{message}</a>
          ) : message}</li>
        ))}
      </ul>
    </div>
  );
}

export function focusAccountErrors(idPrefix: string) {
  requestAnimationFrame(() => document.getElementById(`${idPrefix}-errors`)?.focus());
}
