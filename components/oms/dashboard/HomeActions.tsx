"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { requestsApi } from "@/lib/requisition/requests-api";
import { Button } from "@/components/ui/button";


export function HomeActions({ userId, canCreate, canRead }: { userId: string; canCreate: boolean; canRead: boolean }) {
  const recent = useQuery({
    queryKey: ["home-requests", userId],
    queryFn: ({ signal }) => requestsApi.list({ scope: "mine", pageSize: 3, sort: "updated", dir: "desc" }, signal),
    enabled: canRead,
  });
  return (
    <section className="mx-auto w-full  space-y-4 px-4 pt-5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Home</h1>
        {canCreate && <Button asChild className="min-h-12 text-secondary"><Link href="/app/requests/new">New request</Link></Button>}
      </div>
      {canRead && <div className="flex flex-wrap items-center gap-x-5">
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
