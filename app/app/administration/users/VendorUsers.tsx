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
  RefreshCw,
  Search,
  Store,

  UserX
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";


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
  const { can } = usePermission();

  const [searchTerm, setSearchTerm] = React.useState("");
  const [vendorToDeactivate, setVendorToDeactivate] = React.useState<{ vendorId: string; vendorName: string } | null>(null);
  const [userToDeactivate, setUserToDeactivate] = React.useState<VendorUserDto | null>(null);

  // Queries & Mutations
  const { data: vendorUsers = [], isLoading, refetch, isFetching } = useVendorUsers();
  const deactivateUserMutation = useDeactivateVendorUser();
  const deactivateVendorAllMutation = useDeactivateVendorAll();

  const filteredUsers = React.useMemo<VendorUserDto[]>(() => {
    const result = vendorUsers as unknown as { data?: VendorUserDto[]; items?: VendorUserDto[] };
    const list: VendorUserDto[] = Array.isArray(vendorUsers)
      ? vendorUsers
      : Array.isArray(result?.data)
        ? result.data!
        : Array.isArray(result?.items)
          ? result.items!
          : [];
    return list.filter((u) => {
      const match =
        !searchTerm ||
        u.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.profile?.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.vendorId?.toLowerCase().includes(searchTerm.toLowerCase());
      return match;
    });
  }, [vendorUsers, searchTerm]);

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
    <div className="p-6 space-y-6 w-full">
      <PageBarBreadcrumbs
        crumbs={[
          { label: "Administration", href: "/app/administration/users" },
          { label: "Users", href: "/app/administration/users" },
          { label: "Vendor Users", isCurrent: true },
        ]}
      />
      {/* Unified Single-Row Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 w-full border-b border-border/80 pb-4">
        <h1 className="text-2xl font-semibold">Vendor users</h1>
        {/* Right: Search & Actions */}
        <div className="flex flex-wrap items-end gap-2 w-full lg:w-auto lg:ml-auto">
          <div className="w-full sm:w-[240px] xl:w-[280px]">
            <Input
              label="Search Vendor Users"
              placeholder="Search vendor user, email, vendor ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              startIcon={<Search className="size-4" />}
            />
          </div>

          <div className="flex items-center gap-2 pb-1">
            <Button
              variant="ghost"
              onClick={() => refetch()}
              disabled={isFetching}
              className="p-0 shrink-0 text-muted-foreground"
              aria-label="Refresh vendor users"
              tooltip="Refresh vendor users"
            >
              <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
            </Button>


          </div>
        </div>
      </div>

      {/* Vendor Users Table */}
      <div className="rounded-lg border border-border/80 bg-card overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border/80 bg-muted/40 hover:bg-muted/40 sticky top-0 z-10">
                <TableHead className="py-3.5 pl-6 font-semibold uppercase tracking-wider text-xs text-muted-foreground">Vendor User</TableHead>
                <TableHead className="py-3.5 px-4 font-semibold uppercase tracking-wider text-xs text-muted-foreground">Email</TableHead>
                <TableHead className="py-3.5 px-4 font-semibold uppercase tracking-wider text-xs text-muted-foreground">Vendor ID Reference</TableHead>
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
                        Click &quot;New Vendor User&quot; to register an external supplier representative.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers.map((user) => (
                  <TableRow key={user.userId} className="hover:bg-muted/30 transition-colors border-b border-border/60">
                    <TableCell className="pl-6 py-3.5">
                      <div>
                        <span className="font-semibold text-foreground text-sm">
                          {<bdi>{user.profile?.displayName}</bdi>}
                        </span>
                        {user.vendorId && can("VENDOR_MANAGE") && <Link className="inline-flex min-h-11 items-center underline" href={"/app/vendors/"+encodeURIComponent(user.vendorId)+"?tab=users"}>Add vendor user</Link>}
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3.5 text-xs text-muted-foreground">
                      <bdi>{user.email}</bdi>
                    </TableCell>

                    <TableCell className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <code className="text-xs px-2 py-0.5 bg-muted rounded text-foreground font-mono">
                          {user.vendorId}
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setVendorToDeactivate({
                              vendorId: user.vendorId,
                              vendorName: `Vendor (${user.vendorId.substring(0, 8)}...)`,
                            })
                          }
                          className="h-6 px-1.5 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                          title="Deactivate all accounts for this vendor"
                        >
                          Deactivate All
                        </Button>
                      </div>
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
                          className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 size-8 p-0"
                          title="Deactivate User"
                        >
                          <UserX className="size-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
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
