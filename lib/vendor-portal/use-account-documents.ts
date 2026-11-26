"use client";

import { useQuery } from "@tanstack/react-query";
import { vendorAccountApi } from "./account-api";
import { useVendorPortal } from "./i18n";

export function useAccountDocuments() {
  const { me, loading, lang } = useVendorPortal();
  const queryKey = ["vendor-account", me?.vendor.vendorId, lang, "documents", me?.user.userId] as const;
  const query = useQuery({
    queryKey,
    queryFn: () => vendorAccountApi.documents(lang),
    enabled: !loading && Boolean(me), staleTime: 60_000, retry: false,
  });
  return { query, queryKey, loading: loading || (Boolean(me) && query.isPending) };
}
