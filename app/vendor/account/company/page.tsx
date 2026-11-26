"use client";

import { useQuery } from "@tanstack/react-query";
import { AccountHeading, AccountLoadError, AccountLoading, accountCard } from "@/components/vendor-portal/AccountUi";
import { getVendorHelp } from "@/lib/vendor-portal/api";
import { vendorAccountApi, vendorAccountError } from "@/lib/vendor-portal/account-api";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";

export default function CompanyProfilePage() {
  const { me, loading, lang, t } = useVendorPortal();
  const enabled = !loading && Boolean(me);
  const company = useQuery({
    queryKey: ["vendor-account", me?.vendor.vendorId, lang, "company"],
    queryFn: () => vendorAccountApi.company(lang), enabled, staleTime: 60_000, retry: false,
  });
  const help = useQuery({
    queryKey: ["vendor-account", me?.vendor.vendorId, lang, "help"],
    queryFn: () => getVendorHelp(lang), enabled, staleTime: 60_000, retry: false,
  });
  const facts = company.data?.company;
  const fields = facts ? [
    { label: t("company.tradeLicence"), value: facts.tradeLicenceNo, dir: "ltr" as const },
    { label: t("company.tradeLicenceExpiry"), value: facts.tradeLicenceExpiryText },
    { label: t("company.trn"), value: facts.trn, dir: "ltr" as const },
    { label: t("company.address"), value: facts.address },
    { label: t("account.phone"), value: facts.phone, href: facts.phone ? `tel:${facts.phone}` : undefined, dir: "ltr" as const },
    { label: t("account.email"), value: facts.email, href: facts.email ? `mailto:${facts.email}` : undefined, dir: "ltr" as const },
  ].filter(({ value }) => value && value.trim()) : [];

  return (
    <div className="space-y-4">
      <AccountHeading>{t("account.company")}</AccountHeading>
      {loading || (enabled && company.isPending) ? <AccountLoading /> : company.isError ? (
        <AccountLoadError error={vendorAccountError(company.error)} retry={() => void company.refetch()} />
      ) : facts && company.data && (
        <>
          <section className={`${accountCard} space-y-4`}>
            <h2 className="wrap-anywhere text-lg font-semibold"><bdi>{facts.name}</bdi></h2>
            {fields.length > 0 && (
              <dl className="grid min-w-0 gap-4 sm:grid-cols-2">
                {fields.map(({ label, value, href, dir }) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-sm text-[var(--text-secondary)]">{label}</dt>
                    <dd className="wrap-anywhere">{href ? (
                      <a href={href} className="inline-flex min-h-11 items-center text-secondary underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2"><bdi dir={dir}>{value}</bdi></a>
                    ) : <bdi dir={dir}>{value}</bdi>}</dd>
                  </div>
                ))}
              </dl>
            )}
            {facts.contacts.filter((person) => person.name || person.role || person.phone || person.email).map((person, index) => (
              <div key={index} className="space-y-1 wrap-anywhere border-t border-border pt-3">
                {person.name && <p className="font-semibold"><bdi>{person.name}</bdi></p>}
                {person.role && <p><bdi>{person.role}</bdi></p>}
                {person.phone && <p><bdi dir="ltr">{person.phone}</bdi></p>}
                {person.email && <p><bdi dir="ltr">{person.email}</bdi></p>}
              </div>
            ))}
          </section>
          <section className={`${accountCard} space-y-2`}>
            <p>{company.data.changeText}</p>
            {help.isError ? (
              <AccountLoadError error={vendorAccountError(help.error)} retry={() => void help.refetch()} />
            ) : (
              <div className="flex flex-wrap items-center gap-x-4 text-secondary">
                {help.data?.email && <a className="inline-flex min-h-11 min-w-0 items-center wrap-anywhere underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2" href={`mailto:${help.data.email}`}><bdi dir="ltr">{help.data.email}</bdi></a>}
                {help.data?.phone && <a className="inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2" href={`tel:${help.data.phone}`}><bdi dir="ltr">{help.data.phone}</bdi></a>}
                {help.data?.hoursText && <p className="basis-full text-[var(--text-secondary)]">{help.data.hoursText}</p>}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
