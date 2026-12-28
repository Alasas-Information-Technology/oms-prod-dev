"use client";

import * as React from "react";
import { getPlatformCatalog } from "@/lib/api/platform";

export default function PlatformCatalogPage() {
  const [data, setData] = React.useState<Awaited<ReturnType<typeof getPlatformCatalog>> | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [reloadKey, setReloadKey] = React.useState(0);
  const [error, setError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState("");
  const [moduleFilter, setModuleFilter] = React.useState("ALL");

  const retry = React.useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  }, []);

  React.useEffect(() => {
    let active = true;
    getPlatformCatalog()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err: Error) => {
        if (active) setError(err.message || "Could not load catalogue.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const modules = React.useMemo(() => {
    if (!data) return [];
    return Array.from(new Set(data.permissions.map((p) => p.moduleName))).sort();
  }, [data]);

  const filteredPermissions = React.useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.permissions.filter((p) => {
      if (moduleFilter !== "ALL" && p.moduleName !== moduleFilter) return false;
      if (!q) return true;
      return (
        p.code.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.moduleName.toLowerCase().includes(q)
      );
    });
  }, [data, search, moduleFilter]);

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-sm text-destructive"
      >
        <span>{error}</span>
        <button
          type="button"
          onClick={retry}
          className="min-h-11 rounded-md border border-destructive/40 bg-background px-4 text-sm font-medium text-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Try again
        </button>
      </div>
    );
  }

  if (loading || !data) {
    return <div className="min-h-[320px] animate-pulse rounded-2xl bg-muted/40" aria-busy="true" />;
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Catalogue</h1>
        <p className="text-sm text-muted-foreground">
          Read-only reference of role ranks, permissions, and menu entries.
        </p>
      </header>

      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-3 text-sm font-semibold">Roles and ranks ({data.roles.length})</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="py-2 pr-4 font-medium">Rank</th>
                <th className="py-2 pr-4 font-medium">Role</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 pr-4 font-medium">Permissions</th>
                <th className="py-2 text-right font-medium">Holders</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {data.roles.map((r) => (
                <tr key={r.roleId} className="h-11">
                  <td className="py-2 pr-4 tabular-nums">{r.roleRank}</td>
                  <td className="py-2 pr-4 font-medium">{r.roleName}</td>
                  <td className="py-2 pr-4">{r.isActive ? "Active" : "Retired"}</td>
                  <td className="py-2 pr-4 tabular-nums">
                    {r.holdsAllPermissions ? "All" : r.permissionCount}
                  </td>
                  <td className="py-2 text-right tabular-nums">{r.activeHolders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">
            Permissions ({filteredPermissions.length} of {data.permissions.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            <input
              aria-label="Search permissions"
              placeholder="Search permissions…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-h-11 w-56 rounded-md border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <select
              aria-label="Filter by module"
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className="min-h-11 rounded-md border border-border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="ALL">All modules</option>
              {modules.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="py-2 pr-4 font-medium">Module</th>
                <th className="py-2 pr-4 font-medium">Permission</th>
                <th className="py-2 font-medium">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filteredPermissions.map((p) => (
                <tr key={p.permissionId} className="h-11">
                  <td className="py-2 pr-4 text-muted-foreground">{p.moduleName}</td>
                  <td className="py-2 pr-4 font-mono text-xs">{p.code}</td>
                  <td className="py-2 text-muted-foreground">{p.description}</td>
                </tr>
              ))}
              {filteredPermissions.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-6 text-center text-muted-foreground">
                    No matching permissions.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {data.menus.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-3 text-sm font-semibold">Menus ({data.menus.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Label</th>
                  <th className="py-2 pr-4 font-medium">Route</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {data.menus.map((m) => (
                  <tr key={m.code} className="h-11">
                    <td className="py-2 pr-4 font-medium">{m.label}</td>
                    <td className="py-2 pr-4 font-mono text-xs text-muted-foreground">
                      {m.routePath}
                    </td>
                    <td className="py-2">{m.isActive ? "Active" : "Inactive"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
