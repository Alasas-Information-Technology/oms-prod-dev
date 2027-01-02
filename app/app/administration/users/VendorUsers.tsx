"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  Search,
  Store,
  UserX,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/users2/UserAvatar";


import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import { UserStatusBadge } from "@/components/users/UserStatusBadge";
import {
  useDeactivateVendorAll,
  useDeactivateVendorUser,
  useVendorUsers,
} from "@/hooks/useAuthorization";
import { usePermission } from "@/hooks/usePermission";
import { VendorUserDto } from "@/lib/types/authorization.types";
import { format } from "date-fns";
import { toast } from "sonner";

export default function VendorUsersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { can } = usePermission();

  const [searchTerm, setSearchTerm] = React.useState("");
  const [vendorFilter, setVendorFilter] = React.useState(searchParams.get("vendorId") || "");
  const [vendorToDeactivate, setVendorToDeactivate] = React.useState<{ vendorId: string; vendorName: string } | null>(null);
  const [userToDeactivate, setUserToDeactivate] = React.useState<VendorUserDto | null>(null);

  // Queries & Mutations
  const { data: vendorUsers = [], isLoading, refetch, isFetching } = useVendorUsers();
  const deactivateUserMutation = useDeactivateVendorUser();
  const deactivateVendorAllMutation = useDeactivateVendorAll();

  const allVendorUsers = React.useMemo<VendorUserDto[]>(() => {
    const result = vendorUsers as unknown as { data?: VendorUserDto[]; items?: VendorUserDto[] };
    return Array.isArray(vendorUsers)
      ? vendorUsers
      : Array.isArray(result?.data)
        ? result.data!
        : Array.isArray(result?.items)
          ? result.items!
          : [];
  }, [vendorUsers]);

  const vendorOptions = React.useMemo(() => {
    const map = new Map<string, { vendorId: string; label: string; count: number }>();
    for (const u of allVendorUsers) {
      if (!u.vendorId) continue;
      const existing = map.get(u.vendorId);
      if (existing) {
        existing.count += 1;
      } else {
        const label = u.vendorName
          ? `${u.vendorName}${u.vendorCode ? ` (${u.vendorCode})` : ""}`
          : u.vendorCode || "Unnamed vendor";
        map.set(u.vendorId, { vendorId: u.vendorId, label, count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [allVendorUsers]);

  const activeVendorUsersCount = allVendorUsers.filter((u) => u.isActive).length;
  const inactiveVendorUsersCount = allVendorUsers.length - activeVendorUsersCount;

  const filteredUsers = React.useMemo<VendorUserDto[]>(() => {
    const q = searchTerm.trim().toLowerCase();
    return allVendorUsers.filter((u) => {
      if (vendorFilter && u.vendorId?.toLowerCase() !== vendorFilter.toLowerCase()) return false;
      if (!q) return true;
      const fullName =
        u.displayName ||
        u.profile?.displayName ||
        `${u.firstName || ""} ${u.lastName || ""}`.trim();
      return (
        u.username?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        fullName.toLowerCase().includes(q) ||
        u.vendorName?.toLowerCase().includes(q) ||
        u.vendorCode?.toLowerCase().includes(q)
      );
    });
  }, [allVendorUsers, searchTerm, vendorFilter]);

  if (!can("VENDORUSER.MANAGE")) {
    return (
      <div className="p-8 text-center space-y-4">
        <h2 className="text-xl font-bold text-foreground">Access Restricted</h2>
        <p className="text-sm text-muted-foreground">
          Vendor user administration is governed under Procurement authority [VENDORUSER.MANAGE].
        </p>
        <Button onClick={() => router.push("/app/administration/users")}>
          Back to Internal Users
        </Button>
      </div>
    );
  }


  const handleDeactivateSingle = (user: VendorUserDto) => {
    setUserToDeactivate(user);
  };

  const handleConfirmDeactivateSingle = async () => {
    if (!userToDeactivate) return;
    try {
      await deactivateUserMutation.mutateAsync(userToDeactivate.userId);
      toast.success(`Vendor user [${userToDeactivate.profile?.displayName}] deactivated.`);
      setUserToDeactivate(null);
    } catch (error) {
      const err = error as { message?: string; response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || err?.message || "Failed to deactivate");
    }
  };

  const handleDeactivateVendorAll = async () => {
    if (!vendorToDeactivate) return;
    try {
      await deactivateVendorAllMutation.mutateAsync(vendorToDeactivate.vendorId);
      toast.success(
        `All vendor users for [${vendorToDeactivate.vendorName}] deactivated successfully (Rule V10).`
      );
      setVendorToDeactivate(null);
    } catch (error) {
      const err = error as { message?: string; response?: { data?: { message?: string } } };
      toast.error(err?.response?.data?.message || err?.message || "Failed to deactivate vendor");
    }
  };

  return (
    <div className="mx-auto flex w-full min-w-0 flex-col gap-4 p-4 sm:p-6">
      <PageBarBreadcrumbs
        crumbs={[
          { label: "Administration", href: "/app/administration/users" },
          { label: "Users", href: "/app/administration/users" },
          { label: "Vendor Users", isCurrent: true },
        ]}
      />

      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">Vendor Users</h1>
          <p className="text-sm text-muted-foreground">
            External supplier accounts linked to individual vendors. Click any vendor to manage its portal users.
          </p>
        </div>
        <Button asChild variant="outline" className="min-h-9 shrink-0">
          <Link href="/app/vendors">
            <Store className="size-4" aria-hidden="true" />
            Open Vendors
          </Link>
        </Button>
      </header>

      {/* Live Vendor KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Vendor user totals">
        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
          <p className="text-xs font-medium text-muted-foreground">Total Vendor Users</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-foreground">{isLoading ? "—" : allVendorUsers.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
          <p className="text-xs font-medium text-muted-foreground">Active</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-emerald-700 dark:text-emerald-300">{isLoading ? "—" : activeVendorUsersCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
          <p className="text-xs font-medium text-muted-foreground">Vendors Represented</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-secondary dark:text-primary">{isLoading ? "—" : vendorOptions.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs">
          <p className="text-xs font-medium text-muted-foreground">Inactive</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-muted-foreground">{isLoading ? "—" : inactiveVendorUsersCount}</p>
        </div>
      </div>

      {/* Unified Workspace Card */}
      <div className="overflow-hidden rounded-xl border border-border/80 bg-card shadow-2xs">
        {/* Search + Filter + Quick Vendor Chips */}
        <div className="space-y-3 border-b border-border/80 p-3.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-[200px] flex-1 sm:max-w-sm">
              <Input
                placeholder="Search name, email, vendor…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                startIcon={<Search className="size-4 text-muted-foreground" />}
                className="h-9"
                aria-label="Search vendor users"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by vendor"
                value={vendorFilter}
                onChange={(e) => setVendorFilter(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground"
              >
                <option value="">All vendors ({vendorOptions.length})</option>
                {vendorOptions.map((v) => (
                  <option key={v.vendorId} value={v.vendorId}>
                    {v.label} ({v.count})
                  </option>
                ))}
              </select>
              <Button
                variant="outline"
                size="icon"
                onClick={() => refetch()}
                disabled={isFetching}
                className="size-9 shrink-0"
                aria-label="Refresh vendor users"
                tooltip="Refresh vendor users"
              >
                <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>

          {vendorOptions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by individual vendor">
              <button
                type="button"
                onClick={() => setVendorFilter("")}
                className={`h-7 rounded-full border px-2.5 text-xs font-medium transition-colors ${
                  !vendorFilter
                    ? "border-secondary bg-secondary text-white dark:border-primary dark:bg-primary dark:text-secondary"
                    : "border-border bg-background text-foreground hover:bg-muted/60"
                }`}
              >
                All vendors
              </button>
              {vendorOptions.slice(0, 8).map((v) => {
                const active = vendorFilter.toLowerCase() === v.vendorId.toLowerCase();
                return (
                  <button
                    key={v.vendorId}
                    type="button"
                    onClick={() => setVendorFilter(active ? "" : v.vendorId)}
                    className={`h-7 rounded-full border px-2.5 text-xs font-medium transition-colors ${
                      active
                        ? "border-secondary bg-secondary text-white dark:border-primary dark:bg-primary dark:text-secondary"
                        : "border-border bg-background text-foreground hover:bg-muted/60"
                    }`}
                  >
                    <bdi>{v.label}</bdi> <span className="opacity-70">{v.count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/80 bg-muted/40 hover:bg-muted/40 sticky top-0 z-10">
                <TableHead className="py-3.5 pl-6 font-semibold uppercase tracking-wider text-xs text-muted-foreground">Vendor User</TableHead>
                <TableHead className="py-3.5 px-4 font-semibold uppercase tracking-wider text-xs text-muted-foreground">Email</TableHead>
                <TableHead className="py-3.5 px-4 font-semibold uppercase tracking-wider text-xs text-muted-foreground">Vendor</TableHead>
                <TableHead className="py-3.5 px-4 font-semibold uppercase tracking-wider text-xs text-muted-foreground">Status</TableHead>
                <TableHead className="py-3.5 px-4 font-semibold uppercase tracking-wider text-xs text-muted-foreground">Joined</TableHead>
                <TableHead className="py-3.5 pr-6 font-semibold uppercase tracking-wider text-xs text-muted-foreground text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-14 text-center text-muted-foreground text-sm">
                    Loading vendor users...
                  </TableCell>
                </TableRow>
              ) : filteredUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-14 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="h-12 w-12 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground">
                        <Store className="h-6 w-6" />
                      </div>
                      <p className="font-semibold text-foreground text-sm">No vendor users found</p>
                      <p className="text-xs text-muted-foreground max-w-sm">
                        Open a vendor in <Link href="/app/vendors" className="underline text-secondary dark:text-primary">Vendors</Link> to invite a portal user.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user) => {
                  const fullName =
                    user.displayName ||
                    user.profile?.displayName ||
                    `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
                    user.username;
                  return (
                  <TableRow key={user.userId} className="hover:bg-muted/30 transition-colors border-b border-border/60">
                    <TableCell className="pl-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <UserAvatar name={fullName} username={user.username} email={user.email} size={36} />
                        <div className="min-w-0">
                          <div className="font-semibold text-foreground text-sm">
                            <bdi>{fullName}</bdi>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            <bdi>@{user.username}</bdi>
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3.5 text-xs text-muted-foreground">
                      <bdi>{user.email}</bdi>
                    </TableCell>

                    <TableCell className="px-4 py-3.5">
                      {user.vendorId ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/app/vendors/${encodeURIComponent(user.vendorId)}?tab=users`}
                            className="inline-flex items-center gap-1.5 font-medium text-sm text-secondary underline-offset-4 hover:underline dark:text-primary"
                          >
                            <bdi>{user.vendorName || user.vendorCode || "Open vendor"}</bdi>
                            <ExternalLink className="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
                          </Link>
                          {user.vendorCode && (
                            <Badge tone="neutral" className="font-mono text-[11px]">
                              {user.vendorCode}
                            </Badge>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setVendorToDeactivate({
                                vendorId: user.vendorId,
                                vendorName: user.vendorName || user.vendorCode || "Vendor",
                              })
                            }
                            className="h-6 px-1.5 text-xs text-rose-700 hover:text-rose-800 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950/40"
                            title="Deactivate all accounts for this vendor"
                          >
                            Deactivate all
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">No vendor linked</span>
                      )}
                    </TableCell>

                    <TableCell className="px-4 py-3.5">
                      <UserStatusBadge user={user} />
                    </TableCell>

                    <TableCell className="px-4 py-3.5 text-xs text-muted-foreground">
                      {user.createdAt ? format(new Date(user.createdAt), "dd MMM yyyy") : "—"}
                    </TableCell>

                    <TableCell className="pr-6 py-3.5 text-right">
                      {user.isActive && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeactivateSingle(user)}
                          className="text-rose-700 hover:text-rose-800 hover:bg-rose-50 size-8 p-0 dark:text-rose-300 dark:hover:bg-rose-950/40"
                          title="Deactivate User"
                          aria-label={`Deactivate ${fullName}`}
                        >
                          <UserX className="size-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-border/70 bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground shrink-0">
          <span>
            Showing <strong className="text-foreground font-semibold">{filteredUsers.length}</strong> vendor users
          </span>
        </div>
      </div>


      {/* Cascading Deactivation Confirmation (Rule V10) */}
      <AlertDialog
        open={Boolean(vendorToDeactivate)}
        onOpenChange={(o) => !o && setVendorToDeactivate(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="size-5 text-rose-600" />
              Cascade Deactivate All Vendor Users?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Per Governance Rule V10, this will immediately suspend and deactivate <strong>all user accounts</strong> associated with vendor <code>{vendorToDeactivate?.vendorId}</code>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeactivateVendorAll}
              className="bg-rose-600 hover:bg-rose-700 text-white"
            >
              Cascade Deactivate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Single Vendor User Deactivation Confirmation */}
      <AlertDialog
        open={Boolean(userToDeactivate)}
        onOpenChange={(o) => !o && setUserToDeactivate(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="size-5 text-rose-600" />
              Turn off access for this vendor user?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to deactivate <strong>{userToDeactivate?.profile?.displayName}</strong> ({userToDeactivate?.vendorName})? They will immediately lose access to the vendor portal.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDeactivateSingle}
              className="bg-rose-600 hover:bg-rose-700 text-white"
            >
              Turn Off Access
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
