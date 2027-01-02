"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getVendorCompany, getVendorHelp } from "@/lib/vendor-portal/api";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import type {
  VendorCompanyResponse,
  VendorHelpResponse,
} from "@/lib/vendor-portal/types";

export default function VendorCompanyPage() {
  const { lang, t } = useVendorPortal();
  const [companyData, setCompanyData] = React.useState<VendorCompanyResponse | null>(null);
  const [helpData, setHelpData] = React.useState<VendorHelpResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(false);

  const load = React.useCallback(
    async (fromEffect = false) => {
      if (!fromEffect) {
        setLoading(true);
        setError(false);
      }
      try {
        const [comp, help] = await Promise.all([
          getVendorCompany(lang),
          getVendorHelp(lang).catch(() => null),
        ]);
        setCompanyData(comp);
        setHelpData(help);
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

  const company = companyData?.company;
  const facts = company
    ? [
        { label: "Company name", value: company.name, dir: undefined },
        { label: "Trade licence", value: company.tradeLicenceNo, dir: "ltr" as const },
        {
          label: "Trade licence expiry",
          value: company.tradeLicenceExpiryText ?? company.tradeLicenceExpiry,
          dir: undefined,
        },
        { label: "TRN", value: company.trn, dir: "ltr" as const },
        { label: "Address", value: company.address, dir: undefined },
        { label: "Phone", value: company.phone, dir: "ltr" as const },
        { label: "Email", value: company.email, dir: "ltr" as const },
      ].filter((f) => Boolean(f.value && f.value.trim().length > 0))
    : [];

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
          {t("account.company")}
        </h1>
      </div>
      {company?.accreditationText && <p role="status">{company.accreditationText}</p>}
      <p className="max-w-prose text-sm text-muted-foreground">{t("company.context")}</p>

      {loading ? (
        <Skeleton className="h-48 w-full rounded-[12px]" />
      ) : error || !companyData || !company ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <p className="text-base text-[var(--text-primary)]">
            Could not load company profile. Please try again.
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
        <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(16rem,36%)] lg:items-start lg:gap-4 lg:space-y-0">
          <dl className="vendor-panel rounded-[12px] border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]">
            {facts.map((fact) => (
              <div
                key={fact.label}
                className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1"
              >
                <dt className="text-xs font-medium text-[var(--text-secondary)]">
                  {fact.label}
                </dt>
                <dd
                  dir={fact.dir}
                  className="text-sm font-medium text-[var(--text-primary)] select-all"
                >
                  <bdi>{fact.value}</bdi>
                </dd>
              </div>
            ))}
          </dl>

          <div className="space-y-4">
          {company.contacts.length > 0 && (
            <section className="vendor-panel rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Contacts</h2>
              <div className="space-y-2">
                {company.contacts.map((c, idx) => (
                  <div key={`${c.name}-${idx}`} className="text-sm space-y-0.5">
                    <p className="font-medium text-[var(--text-primary)]">
                      {c.name}
                      {c.role ? ` · ${c.role}` : ""}
                    </p>
                    {c.phone && (
                      <p dir="ltr" className="text-xs text-[var(--text-secondary)]">
                        {c.phone}
                      </p>
                    )}
                    {c.email && (
                      <p dir="ltr" className="text-xs text-[var(--text-secondary)]">
                        {c.email}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] p-4 space-y-2 text-sm">
            <p className="text-[var(--text-primary)]">{companyData.changeText}</p>
            {helpData && (helpData.phone || helpData.email || helpData.hoursText) && (
              <div className="text-xs text-[var(--text-secondary)] space-y-0.5">
                {helpData.phone && (
                  <p dir="ltr" className="select-all">
                    {helpData.phone}
                  </p>
                )}
                {helpData.email && (
                  <p dir="ltr" className="select-all">
                    {helpData.email}
                  </p>
                )}
                {helpData.hoursText && <p>{helpData.hoursText}</p>}
              </div>
            )}
            <Link
              href="/vendor/help"
              className="inline-flex min-h-[44px] items-center text-sm font-semibold text-[var(--secondary)] underline underline-offset-4"
            >
              {t("account.help")}
            </Link>
          </div>
          </div>
        </div>
      )}
    </div>
  );
}
