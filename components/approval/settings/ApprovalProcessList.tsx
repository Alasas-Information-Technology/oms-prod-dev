"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useAuth } from "@/context/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getApprovalProcesses } from "@/lib/approval-config/api";
import { userHasPermission } from "@/lib/navigation/internal-nav";
import { RouteRail } from "./RouteRail";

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
  const processes = data && [...data].sort((a, b) => a.name.localeCompare(b.name));
  const errorMessage = isAxiosError<{ message?: string }>(error) ? error.response?.data?.message : undefined;

  return (
    <main className="mx-auto w-full min-w-0 max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink asChild><Link href="/app/settings" prefetch={false} className="inline-flex min-h-11 min-w-11 items-center">Settings</Link></BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>Approvals</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-heading">Approval configuration</h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Who approves each kind of request, in what order. Changes are made in a draft, tested, then published. Requests already in approval keep the route they started with.
          </p>
        </div>
        {canView && canManage && processes && processes.length > 0 && <Button disabled className="min-h-11 min-w-11">New approval process</Button>}
      </header>
      {isLoading || (canView && !processes && !error)
        ? <Skeleton role="status" aria-label="Loading approval processes" className="h-44 motion-reduce:animate-none" />
        : !canView
          ? <p role="alert">You do not have access to approval configuration.</p>
          : error && !processes
            ? <div role="alert" className="space-y-2"><p>{errorMessage || "Could not load approval processes."}</p><Button variant="outline" className="min-h-11 min-w-11" onClick={() => void refetch()}>Retry</Button></div>
            : processes?.length === 0
              ? <div className="space-y-3 rounded-xl border border-border bg-card p-5">
                  <p>No approval processes yet. A process says who approves one kind of request.</p>
                  {canManage && <Button disabled className="min-h-11 min-w-11">New approval process</Button>}
                </div>
              : (
                <section aria-label="Approval processes" className="min-w-0 space-y-3">
                  <div className="overflow-hidden rounded-xl border border-border">
                    <Table className="min-w-3xl">
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-1/5 px-4">Process</TableHead>
                          <TableHead className="w-1/3 px-4">Route</TableHead>
                          <TableHead className="w-1/5 px-4">Used for</TableHead>
                          <TableHead className="px-4">Version</TableHead>
                          <TableHead className="px-4 text-right">In approval now</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {processes?.map((process) => (
                          <TableRow key={process.processId}>
                            <TableCell className="whitespace-normal px-4 py-3 align-top">
                              <Button asChild variant="link" className="h-auto min-h-11 min-w-11 justify-start whitespace-normal p-0 text-left font-semibold motion-reduce:transition-none">
                                <Link prefetch={false} href={`/app/settings/approvals/${encodeURIComponent(process.processId)}`}>{process.name}</Link>
                              </Button>
                              <p className="text-xs text-muted-foreground">{process.subjectLabel}</p>
                            </TableCell>
                            <TableCell className="whitespace-normal px-4 py-4 align-top"><RouteRail compact pills={process.routePills} /></TableCell>
                            <TableCell className="whitespace-normal px-4 py-4 align-top">
                              <p className="font-medium">{process.usedFor.summary}</p>
                              <p className="text-xs text-muted-foreground">{process.usedFor.detail}</p>
                            </TableCell>
                            <TableCell className="space-y-1.5 px-4 py-4 align-top">
                              <p className="tabular-nums">{process.live ? `Version ${process.live.versionNo} live` : "No live version"}</p>
                              {process.draft ? <Badge variant="outline" className="border-warning">Draft with {process.draft.changeCount} {process.draft.changeCount === 1 ? "change" : "changes"}</Badge> : <p className="text-xs text-muted-foreground">No draft</p>}
                            </TableCell>
                            <TableCell className="px-4 py-4 text-right align-top tabular-nums">{process.runningCount}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  <p className="text-sm text-muted-foreground">A dashed pill shows a conditional step.</p>
                </section>
              )}
    </main>
  );
}
