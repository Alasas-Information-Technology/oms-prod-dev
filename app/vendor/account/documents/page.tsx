"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AccountHeading, AccountLoadError, AccountLoading, accountAction, accountCard } from "@/components/vendor-portal/AccountUi";
import { TONE_CHIP_CLASSES } from "@/lib/vendor-portal/api";
import { vendorAccountError } from "@/lib/vendor-portal/account-api";
import { useVendorPortal } from "@/lib/vendor-portal/i18n";
import { useAccountDocuments } from "@/lib/vendor-portal/use-account-documents";

export default function CompanyDocumentsPage() {
  const { t } = useVendorPortal();
  const { query, loading } = useAccountDocuments();

  return (
    <div className="space-y-4">
      <AccountHeading>{t("account.documents")}</AccountHeading>
      {loading ? <AccountLoading /> : query.isError && !query.data ? (
        <AccountLoadError error={vendorAccountError(query.error)} retry={() => void query.refetch()} />
      ) : query.data && (
        <>
          <p role="status" className="text-[var(--text-secondary)]">{query.data.summaryText}</p>
          {query.isRefetchError && <AccountLoadError error={vendorAccountError(query.error)} retry={() => void query.refetch()} />}
          <ul className="space-y-3">
            {query.data.items.map((item) => (
              <li key={item.requirementId} className={`${accountCard} space-y-3`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <h2 className="wrap-anywhere text-lg font-semibold"><bdi>{item.name}</bdi></h2>
                    <p className="text-sm text-[var(--text-secondary)]">
                      {item.noLongerRequired ? t("docs.noLongerRequired") : t(item.mandatory ? "docs.required" : "docs.optional")}
                    </p>
                  </div>
                  <Badge variant="outline" className={TONE_CHIP_CLASSES[item.tone]}>{item.stateText}</Badge>
                </div>
                {item.expiryText && <p className="text-sm text-[var(--text-secondary)]">{item.expiryText}</p>}
                {item.state === "REJECTED" && item.latest?.rejectReason && <p className="wrap-anywhere"><bdi>{item.latest.rejectReason}</bdi></p>}
                {item.note && <p className="text-sm text-[var(--text-secondary)]">{item.note}</p>}
                {item.canUpload && (
                  <Button asChild variant="outline" className={accountAction}>
                    <Link href={`/vendor/account/documents/${encodeURIComponent(item.requirementId)}`}>
                      {t(item.latest ? "docs.uploadNew" : "docs.upload")}
                    </Link>
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
