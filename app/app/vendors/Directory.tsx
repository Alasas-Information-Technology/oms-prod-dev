import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import Link from "next/link";
import { directory } from "@/lib/api/vendors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Directory({ manage }: { manage: boolean }) {
  const [params, set] = useState<Record<string, string>>({ page: "1" });
  const result = useQuery({
    queryKey: ["vendors", params],
    queryFn: () => directory(params),
    retry: false,
  });
  const page = Number(params.page);
  return (
    <section className="space-y-5 p-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Vendors</h1>
        {manage && (
          <Button asChild className="min-h-12 text-secondary">
            <Link href="/app/vendors/new">New vendor</Link>
          </Button>
        )}
      </header>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          set({
            ...(Object.fromEntries([...data].filter(([, v]) => v)) as Record<
              string,
              string
            >),
            page: "1",
          });
        }}
      >
        <label className="grow">
          Name, code or licence number
          <Input className="min-h-11" type="search" name="q" />
        </label>
        <label>
          Accreditation
          <select
            className="block min-h-11 rounded-md border px-2"
            name="accreditation"
          >
            <option value="">Any</option>
            <option value="APPROVED">Accredited</option>
            <option value="PENDING">Pending</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </label>
        <label>
          Activity
          <select
            className="block min-h-11 rounded-md border px-2"
            name="active"
          >
            <option value="">Any</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </label>
        {Object.entries({
          licenceExpiring: "Licence expires within 60 days",
          noAdmin: "No administrator",
        }).map(([key, text]) => (
          <label className="flex min-h-11 items-center gap-2" key={key}>
            <input name={key} type="checkbox" value="true" />
            {text}
          </label>
        ))}
        <Button className="min-h-12 text-secondary">Search</Button>
      </form>
      {result.isError ? (
        <p role="alert">Could not load vendors.</p>
      ) : !result.data ? (
        <p role="status">Loading vendors…</p>
      ) : (
        <>
          {!result.data.items.length && (
            <p role="status">No matching vendors.</p>
          )}
          {result.data.items.map((v) => (
            <article
              className="grid gap-3 border-b py-4 [overflow-wrap:anywhere] md:grid-cols-6"
              key={v.vendorId}
            >
              <Link
                className="min-h-11 font-semibold underline"
                href={"/app/vendors/" + encodeURIComponent(v.vendorId)}
              >
                <bdi>{v.name}</bdi>
                <br />
                <bdi dir="ltr">{v.code}</bdi>
              </Link>
              {Object.entries({
                Accreditation: v.accreditationText,
                "Licence expiry": v.licenceExpiryText,
                Documents: v.documentsText,
                "Portal users": v.usersText,
                Departments: v.departmentsText,
              }).map(([label, value]) => (
                <div key={label}>
                  <p className="text-sm text-muted-foreground">{label}</p>
                  {value}
                </div>
              ))}
              {v.warningText && (
                <p className="col-span-full">{v.warningText}</p>
              )}
            </article>
          ))}
          <div className="flex gap-3">
            {["Previous", "Next"].map((label, i) => (
              <Button
                key={label}
                variant="outline"
                className="min-h-11"
                disabled={i ? page >= result.data.totalPages : page === 1}
                onClick={() =>
                  set({ ...params, page: String(page + (i ? 1 : -1)) })
                }
              >
                {label}
              </Button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
