"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useAuth } from "@/context/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getApprovalProcesses } from "@/lib/approval-config/api";
import { userHasPermission } from "@/lib/navigation/internal-nav";
import { NewApprovalProcess } from "./NewApprovalProcess";
import { RouteRail } from "./RouteRail";

const pageSizes = [5, 10, 25, 50];
const defaultPageSize = 10;
const control = "min-h-11 min-w-11 motion-reduce:transition-none";
const head = "h-11 px-5 text-xs font-semibold normal-case tracking-normal";

function ListSelect({ label, value, onChange, options }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger size="md" aria-label={label} className={`${control} w-full bg-card shadow-none sm:w-auto motion-reduce:[&_svg]:transition-none`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="motion-reduce:animate-none">
        {options.map((option) => <SelectItem key={option.value} value={option.value} className="min-h-11">{option.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

export function ApprovalProcessList() {
  const { user, isLoading } = useAuth();
  const permissions = user?.permissions ?? [];
  const canView = userHasPermission(permissions, "APPROVAL_DESIGN_VIEW");
  const canManage = userHasPermission(permissions, "APPROVAL_DESIGN_MANAGE");
  const { data, error, refetch } = useQuery({
    queryKey: ["approval-config", "processes"],
    queryFn: getApprovalProcesses,
    enabled: canView,
    retry: false,
  });
  const params = useSearchParams();
  const search = params.get("q") ?? "";
  const subjects = [...new Map(data?.map(({ subjectType, subjectLabel }) => [subjectType, subjectLabel])).entries()]
    .sort(([, a], [, b]) => a.localeCompare(b));
  const subject = subjects.some(([code]) => code === params.get("subject")) ? params.get("subject")! : "all";
  const versionOptions = [
    { value: "all", label: "All versions" },
    { value: "live", label: "Live" },
    { value: "draft", label: "Has a draft" },
    { value: "unpublished", label: "Unpublished" },
  ];
  const sortOptions = [
    { value: "name", label: "Name A–Z" },
    { value: "name-desc", label: "Name Z–A" },
    { value: "activity", label: "Most in approval" },
  ];
  const version = versionOptions.find(({ value }) => value === params.get("version"))?.value ?? "all";
  const sort = sortOptions.find(({ value }) => value === params.get("sort"))?.value ?? "name";
  const pageSize = pageSizes.find((size) => String(size) === params.get("size")) ?? defaultPageSize;
  const tokens = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const results = (data ?? []).filter((process) => {
    if (subject !== "all" && process.subjectType !== subject) return false;
    if (version === "live" && !process.live) return false;
    if (version === "draft" && !process.draft) return false;
    if (version === "unpublished" && process.live) return false;
    const haystack = [process.name, process.code, process.subjectLabel, process.usedFor.summary,
      process.usedFor.detail, ...process.routePills.map((pill) => pill.name)].join(" ").toLowerCase();
    return tokens.every((token) => haystack.includes(token));
  }).sort((a, b) => {
    const alphabetical = a.name.localeCompare(b.name);
    if (sort === "activity") return b.runningCount - a.runningCount || alphabetical;
    return sort === "name-desc" ? -alphabetical : alphabetical;
  });
  const pageCount = Math.max(1, Math.ceil(results.length / pageSize));
  const requestedPage = Number(params.get("page"));
  const page = Number.isInteger(requestedPage) ? Math.min(pageCount, Math.max(1, requestedPage)) : 1;
  const firstIndex = (page - 1) * pageSize;
  const processes = results.slice(firstIndex, firstIndex + pageSize);
  const hasFilters = Boolean(search || subject !== "all" || version !== "all");

  function updateList(changes: Record<string, string>, resetPage = true) {
    const url = new URL(window.location.href);
    if (resetPage) url.searchParams.delete("page");
    for (const [key, value] of Object.entries(changes)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(null, "", url);
  }

  function clearFilters() {
    updateList({ q: "", subject: "", version: "" });
  }
  const errorMessage = isAxiosError<{ message?: string }>(error) ? error.response?.data?.message : undefined;

  return (
    <div data-approval-settings className="w-full min-w-0 space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Approval configuration</h1>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Who approves each kind of request, in what order. Changes are made in a draft, tested, then published. Requests already in approval keep the route they started with.
          </p>
        </div>
        {canView && canManage && Boolean(data?.length) && <NewApprovalProcess />}
      </header>
      {isLoading || (canView && !data && !error)
        ? <Skeleton role="status" aria-label="Loading approval processes" className="h-44 motion-reduce:animate-none" />
        : !canView
          ? <p role="alert">You do not have access to approval configuration.</p>
          : error && !data
            ? <div role="alert" className="space-y-2"><p>{errorMessage || "Could not load approval processes."}</p><Button variant="outline" className="min-h-11 min-w-11" onClick={() => void refetch()}>Retry</Button></div>
            : data?.length === 0
              ? <div className="space-y-3 rounded-xl border border-border bg-card p-5">
                  <p>No approval processes yet. A process says who approves one kind of request.</p>
                  {canManage && <NewApprovalProcess />}
                </div>
              : (
                <section aria-label="Approval processes" className="min-w-0 space-y-3">
                  <div role="group" aria-label="Approval process filters" className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-2">
                    <div className="w-full min-w-0 sm:w-auto sm:basis-56 sm:grow">
                      <Input type="search" inputSize="md" aria-label="Search approval processes" placeholder="Search by process, code, or step…" value={search}
                        onChange={(event) => updateList({ q: event.target.value })}
                        className={`${control} w-full bg-card shadow-none`} />
                    </div>
                    <ListSelect label="Filter by subject" value={subject} onChange={(value) => updateList({ subject: value === "all" ? "" : value })}
                      options={[{ value: "all", label: "All subjects" }, ...subjects.map(([value, label]) => ({ value, label }))]} />
                    <ListSelect label="Filter by version" value={version} onChange={(value) => updateList({ version: value === "all" ? "" : value })}
                      options={versionOptions} />
                    <ListSelect label="Sort approval processes" value={sort} onChange={(value) => updateList({ sort: value === "name" ? "" : value })}
                      options={sortOptions} />
                    {hasFilters && processes.length > 0 && <Button variant="ghost" className={control} onClick={clearFilters}>Clear filters</Button>}
                  </div>
                  {processes.length === 0 ? (
                    <div className="rounded-xl border border-border bg-card px-6 py-12 text-center">
                      <h2 className="font-semibold text-heading">No matching approval processes</h2>
                      <p className="mt-1 text-sm text-muted-foreground">Try a different search or clear your filters.</p>
                      <Button variant="outline" className={`mt-4 ${control}`} onClick={clearFilters}>Clear filters</Button>
                    </div>
                  ) : (
                    <div className="overflow-hidden rounded-xl border border-border bg-card">
                      <Table className="min-w-3xl">
                        <TableHeader>
                          <TableRow>
                            <TableHead scope="col" className={`w-1/5 ${head}`}>Process</TableHead>
                            <TableHead scope="col" className={`w-1/3 ${head}`}>Route</TableHead>
                            <TableHead scope="col" className={`w-1/5 ${head}`}>Used for</TableHead>
                            <TableHead scope="col" className={head}>Version</TableHead>
                            <TableHead scope="col" className={`${head} text-right`}>In approval now</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {processes.map((process) => (
                            <TableRow key={process.processId} className="hover:bg-muted/30 focus-within:bg-muted/30 motion-reduce:transition-none">
                              <TableCell className="whitespace-normal px-5 py-3 align-middle">
                                <Button asChild variant="link" className="h-auto min-h-11 min-w-11 justify-start whitespace-normal p-0 text-left font-semibold text-foreground hover:text-primary motion-reduce:transition-none">
                                  <Link prefetch={false} href={`/app/settings/approvals/${encodeURIComponent(process.processId)}`}>{process.name}</Link>
                                </Button>
                                <p className="text-xs leading-relaxed text-muted-foreground">{process.subjectLabel}</p>
                              </TableCell>
                              <TableCell className="whitespace-normal px-5 py-4 align-middle"><RouteRail compact pills={process.routePills} /></TableCell>
                              <TableCell className="whitespace-normal px-5 py-4 align-middle">
                                <p className="font-medium">{process.usedFor.summary}</p>
                                <p className="text-xs text-muted-foreground">{process.usedFor.detail}</p>
                              </TableCell>
                              <TableCell className="space-y-1.5 px-5 py-4 align-middle">
                                <p className="tabular-nums">{process.live ? `Version ${process.live.versionNo} live` : "No live version"}</p>
                                {process.draft ? <Badge variant="outline" className="border-warning">Draft with {process.draft.changeCount} {process.draft.changeCount === 1 ? "change" : "changes"}</Badge> : <p className="text-xs text-muted-foreground">No draft</p>}
                              </TableCell>
                              <TableCell className="px-5 py-4 text-right align-middle font-semibold tabular-nums">{process.runningCount}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      <nav aria-label="Approval process pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-5">
                        <p role="status" className="text-xs text-muted-foreground tabular-nums">
                          Showing {firstIndex + 1}–{firstIndex + processes.length} of {results.length} {results.length === 1 ? "process" : "processes"}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <ListSelect label="Rows per page" value={String(pageSize)}
                            onChange={(value) => updateList({ size: value === String(defaultPageSize) ? "" : value })}
                            options={pageSizes.map((size) => ({ value: String(size), label: `${size} per page` }))} />
                          <Button variant="outline" className={control} onClick={() => updateList({ page: String(page - 1) }, false)} disabled={page === 1}>Previous</Button>
                          <ListSelect label="Go to page" value={String(page)} onChange={(value) => updateList({ page: value }, false)}
                            options={Array.from({ length: pageCount }, (_, index) => ({ value: String(index + 1), label: `Page ${index + 1} of ${pageCount}` }))} />
                          <Button variant="outline" className={control} onClick={() => updateList({ page: String(page + 1) }, false)} disabled={page === pageCount}>Next</Button>
                        </div>
                      </nav>
                    </div>
                  )}
                  {processes.length > 0 && <p className="text-xs text-muted-foreground">A dashed pill shows a conditional step.</p>}
                </section>
              )}
    </div>
  );
}
