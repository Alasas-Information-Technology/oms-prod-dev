"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api/axios";
import { requestsApi } from "@/lib/requisition/requests-api";
import { Button } from "@/components/ui/button";

const labels = {
  approvals: "Approvals",
  attendance_corrections: "Attendance corrections",
  requests_sent_back: "Requests sent back",
  vendor_documents: "Vendor documents",
  work_reports_to_decide: "Work reports to review",
  work_report_today: "Today’s work report",
  work_report_questions: "Work report questions",
};
const priority = { high: 0, medium: 1, low: 2 };
type NeedsYou = {
  items: {
    key: keyof typeof labels;
    count: number;
    text: string;
    actionText: string;
    href: string;
    urgency: keyof typeof priority;
  }[];
  failed: (keyof typeof labels)[];
};

export function HomeActions({ userId, canCreate }: { userId: string; canCreate: boolean }) {
  const actions = useQuery({
    queryKey: ["needs-you", userId],
    queryFn: async ({ signal }) => (await api.get<NeedsYou>("/home/needs-you", { signal })).data,
    retry: false,
  });
  const recent = useQuery({
    queryKey: ["home-requests", userId],
    queryFn: ({ signal }) => requestsApi.list({ scope: "mine", pageSize: 3, sort: "updated", dir: "desc" }, signal),
    enabled: canCreate,
  });
  const items = actions.data?.items.filter(item => item.count > 0)
    .sort((a, b) => priority[a.urgency] - priority[b.urgency]) ?? [];
  const failed = actions.data?.failed ?? [];
  return (
    <section className="mx-auto w-full max-w-[1680px] space-y-4 px-4 pt-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Needs you</h1>
        {canCreate && <Button asChild className="min-h-12 text-secondary"><Link href="/app/requests/new">New request</Link></Button>}
      </div>
      <div aria-live="polite" className="flex flex-wrap gap-3">
        {actions.isPending && <p>Loading tasks…</p>}
        {actions.isError && <p>Couldn’t load tasks. <Button variant="outline" onClick={() => actions.refetch()}>Retry</Button></p>}
        {actions.isSuccess && !items.length && !failed.length && <p>Nothing needs you right now</p>}
        {items.map(item => (
          <Link key={item.key} href={item.href} className="flex min-w-0 basis-72 grow flex-col gap-2 rounded-xl border bg-card p-4 focus-visible:outline-2 focus-visible:outline-offset-2">
            <strong className="text-xl tabular-nums">{item.count}</strong>
            <span>{item.text}</span>
            <span className="mt-auto font-medium underline underline-offset-4">{item.actionText}</span>
          </Link>
        ))}
        {failed.map(key => (
          <div key={key} className="basis-72 grow rounded-xl border bg-card p-4">
            <strong>{labels[key] ?? "Task"}</strong>
            <p>Couldn&apos;t load</p>
            <Button variant="outline" onClick={() => actions.refetch()}>Retry</Button>
          </div>
        ))}
      </div>
      {canCreate && <div className="flex flex-wrap items-center gap-x-5">
        <h2 className="font-semibold">Recent requests</h2>
        {recent.isError && <p>Couldn’t load recent requests.</p>}
        {recent.isSuccess && !recent.data.items.length && <p>No requests yet.</p>}
        {recent.data?.items.slice(0, 3).map(item => (
          <Link key={item.id} className="inline-flex min-h-11 min-w-0 items-center break-words underline underline-offset-4" href={`/app/requests/${encodeURIComponent(item.id)}`}>{item.requestNo} · {item.title}</Link>
        ))}
      </div>}
    </section>
  );
}
