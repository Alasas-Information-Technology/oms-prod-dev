"use client";

import * as React from "react";
import { getPlatformCatalog } from "@/lib/api/platform";

export default function PlatformCatalogPage() {
  const [data, setData] = React.useState<Awaited<ReturnType<typeof getPlatformCatalog>> | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    getPlatformCatalog()
      .then(setData)
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) {
    return (
      <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (!data) {
    return <div className="min-h-[320px] animate-pulse rounded-lg bg-muted/40" aria-busy="true" />;
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Catalogue</h1>
        <p className="text-sm text-muted-foreground">
          Read-only reference of role ranks, permissions, and menu entries.
        </p>
      </header>

      <section className="rounded-xl border bg-card p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold">Roles and ranks ({data.roles.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="py-2 pr-4">Rank</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 pr-4">Permissions</th>
                <th className="py-2">Holders</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.roles.map((r) => (
                <tr key={r.roleId} className="h-11">
                  <td className="py-2 pr-4 tabular-nums">{r.roleRank}</td>
                  <td className="py-2 pr-4 font-medium">{r.roleName}</td>
                  <td className="py-2 pr-4">{r.isActive ? "Active" : "Retired"}</td>
                  <td className="py-2 pr-4 tabular-nums">
                    {r.holdsAllPermissions ? "All" : r.permissionCount}
                  </td>
                  <td className="py-2 tabular-nums">{r.activeHolders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border bg-card p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-semibold">Permissions ({data.permissions.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="py-2 pr-4">Module</th>
                <th className="py-2 pr-4">Permission</th>
                <th className="py-2">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.permissions.map((p) => (
                <tr key={p.permissionId} className="h-11">
                  <td className="py-2 pr-4 text-muted-foreground">{p.moduleName}</td>
                  <td className="py-2 pr-4 font-mono text-xs">{p.code}</td>
                  <td className="py-2 text-muted-foreground">{p.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
