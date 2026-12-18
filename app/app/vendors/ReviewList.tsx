"use client";

import * as React from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getReviewList } from "@/lib/vendor-compliance/api";
import type { ReviewListItem, ReviewTab } from "@/lib/vendor-compliance/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function VendorDocumentsReviewPage() {
  const [tab, setTab] = React.useState<ReviewTab>("WAITING");
  const [items, setItems] = React.useState<ReviewListItem[]>([]);
  const [counts, setCounts] = React.useState({ WAITING: 0, REJECTED: 0, EXPIRING: 0 });
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(
    async (nextPage: number, append: boolean, fromEffect = false) => {
      if (!fromEffect) {
        if (!append) setLoading(true);
        setError(null);
      }
      try {
        const res = await getReviewList(tab, nextPage);
        setItems((prev) => (append ? [...prev, ...res.items] : res.items));
        setCounts(res.counts);
        setTotal(res.total);
        setPage(nextPage);
        setError(null);
      } catch {
        setError("Could not load vendor documents to check.");
      } finally {
        setLoading(false);
      }
    },
    [tab],
  );

  React.useEffect(() => {
    void Promise.resolve().then(() => load(1, false, true));
  }, [load]);

  const tabs: Array<{ key: ReviewTab; label: string; count: number }> = [
    { key: "WAITING", label: "Waiting for check", count: counts.WAITING },
    { key: "REJECTED", label: "Rejected", count: counts.REJECTED },
    { key: "EXPIRING", label: "Expiring in 30 days", count: counts.EXPIRING },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Vendor documents to check</h1>
        <p className="text-sm text-muted-foreground">
          Review uploaded supplier compliance documents.
        </p>
      </div>

      <Tabs value={tab} activationMode="manual" onValueChange={value => {
        setLoading(true);
        setTab(value as ReviewTab);
      }} className="min-w-0">
        <TabsList aria-label="Document status">
          {tabs.map(t => (
            <TabsTrigger key={t.key} value={t.key} className="min-h-11 shrink-0">
              {t.label} ({t.count})
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={tab} className="min-w-0 space-y-5">
          {loading ? (
            <Skeleton className="h-56 w-full" />
          ) : error ? (
            <div className="rounded-lg border p-5 space-y-3">
              <p className="text-sm text-destructive">{error}</p>
              <Button type="button" onClick={() => void load(1, false)}>
                Retry
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground">
              No documents in this tab.
            </div>
          ) : (
            <div className="rounded-lg border bg-card overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-muted-foreground text-xs">
                  <tr>
                    <th className="text-left p-3 font-medium">Vendor</th>
                    <th className="text-left p-3 font-medium">Document</th>
                    <th className="text-left p-3 font-medium">Version</th>
                    <th className="text-left p-3 font-medium">Uploaded</th>
                    <th className="text-left p-3 font-medium">Expiry</th>
                    <th className="text-left p-3 font-medium">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {items.map((row) => (
                    <tr key={row.documentId} className="hover:bg-muted/20">
                      <td className="p-3 font-medium">
                        <Link
                          href={`/app/vendors/documents/${row.documentId}`}
                          className="underline underline-offset-4 hover:text-primary"
                        >
                          {row.vendorName}
                        </Link>
                      </td>
                      <td className="p-3">{row.requirementName}</td>
                      <td className="p-3 font-mono text-xs">v{row.version}</td>
                      <td className="p-3 text-muted-foreground">{row.uploadedText}</td>
                      <td className="p-3 text-muted-foreground">{row.expiryText ?? "—"}</td>
                      <td className="p-3">
                        <Badge variant="secondary">{row.stateText}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {items.length < total && (
            <div className="flex justify-center">
              <Button type="button" variant="outline" onClick={() => void load(page + 1, true)}>
                Show more
              </Button>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
