"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, History, RefreshCw, Search } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SettingsPagination, type SettingsPageMeta } from "@/components/oms/settings/SettingsPagination";
import { useDebounce } from "@/hooks/useDebounce";
import api from "@/lib/api/axios";

interface PolicyChange {
  id: string;
  changedAt: string;
  changedBy: string;
  description: string | null;
  category: string;
  ipAddress: string | null;
}

const categories = { AUTHENTICATION: "Authentication", SESSION: "Sessions", PROTECTION: "Protection", RETENTION: "Retention" };

export function AuditTrailGrid() {
  const [searchText, setSearchText] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const search = useDebounce(searchText.trim(), 250);
  const audit = useQuery({
    queryKey: ["security-policy-audit", page, category, search],
    queryFn: async ({ signal }) => {
      const { data } = await api.get<{ items: PolicyChange[]; pageInfo: SettingsPageMeta }>("/security/settings/audit", {
        params: { page, search, category: category || undefined }, signal,
      });
      return data;
    },
  });
  const entries = audit.data?.items ?? [];

  useEffect(() => {
    if (!audit.data || page <= audit.data.pageInfo.totalPages) return;
    const nextPage = audit.data.pageInfo.totalPages;
    const timer = window.setTimeout(() => setPage(nextPage), 0);
    return () => window.clearTimeout(timer);
  }, [audit.data, page]);

  function exportPage() {
    const rows = entries.map(entry => [entry.changedAt, entry.changedBy, entry.category, entry.description, entry.ipAddress]);
    const csv = [
      "Timestamp,Changed by,Category,Change,IP address",
      ...rows.map(row => row.map(value => {
        const text = value ?? "";
        const escaped = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text;
        return `"${escaped.replaceAll('"', '""')}"`;
      }).join(",")),
    ].join("\r\n");
    const href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = href;
    link.download = `security-policy-audit-page-${page}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  return (
    <Card className="min-w-0 rounded-xl shadow-none">
      <CardHeader className="border-b border-border">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base"><History aria-hidden="true" className="size-4" />Policy change history</CardTitle>
            <CardDescription>Recorded updates to security settings.</CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" disabled={!entries.length || audit.isFetching} onClick={exportPage}>
            <Download aria-hidden="true" />Export page
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 basis-full sm:basis-48 sm:grow">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Search policy changes" placeholder="Search administrator, setting, or IP" value={searchText}
              onChange={event => { setSearchText(event.target.value); setPage(1); }} className="h-8 min-h-0 bg-card pl-9 text-xs" />
          </div>
          <select aria-label="Policy category" value={category} onChange={event => { setCategory(event.target.value); setPage(1); }}
            className="h-8 rounded-md border border-border bg-card px-2.5 text-xs">
            <option value="">All categories</option>
            {Object.entries(categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <Button type="button" variant="ghost" size="sm" aria-label="Refresh policy changes" disabled={audit.isFetching} onClick={() => void audit.refetch()}>
            <RefreshCw aria-hidden="true" className={audit.isFetching ? "motion-safe:animate-spin" : undefined} />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {audit.isLoading && <div role="status"><span className="sr-only">Loading policy changes</span><Skeleton className="h-32 rounded-lg" /></div>}
        {audit.isError && <p role="alert" className="text-sm text-destructive">Could not load policy changes. Use Refresh to try again.</p>}
        {audit.data && (entries.length ? (
          <div className="overflow-hidden rounded-lg border border-border">
            <Table className="min-w-[38rem]" aria-label="Policy changes">
              <TableHeader><TableRow className="bg-muted/40">
                <TableHead>Timestamp</TableHead><TableHead>Changed by</TableHead><TableHead>Change</TableHead><TableHead>Origin IP</TableHead>
              </TableRow></TableHeader>
              <TableBody>{entries.map(entry => <TableRow key={entry.id}>
                <TableCell className="text-xs tabular-nums">{new Date(entry.changedAt).toLocaleString()}</TableCell>
                <TableCell className="max-w-56 whitespace-normal break-all text-xs">{entry.changedBy}</TableCell>
                <TableCell className="max-w-md whitespace-normal break-words text-sm">{entry.description ?? "Policy updated"}</TableCell>
                <TableCell className="text-xs">{entry.ipAddress ?? "—"}</TableCell>
              </TableRow>)}</TableBody>
            </Table>
          </div>
        ) : <p className="py-4 text-sm text-muted-foreground">No matching policy changes.</p>)}
        {audit.data && <SettingsPagination meta={audit.data.pageInfo} count={entries.length} loading={audit.isFetching || search !== searchText.trim()} onPageChange={setPage} />}
      </CardContent>
    </Card>
  );
}
