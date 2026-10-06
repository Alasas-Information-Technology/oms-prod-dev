"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Store,
  ArrowLeft,
  UserPlus,
  UserX,
  Search,
  RefreshCw,
  AlertTriangle,
  Users
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";


import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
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
import { Label } from "@/components/ui/label";
import {
  useVendorUsers,
  useCreateVendorUser,
  useDeactivateVendorUser,
  useDeactivateVendorAll,
} from "@/hooks/useAuthorization";
import { usePermission } from "@/hooks/usePermission";
import { UserStatusBadge } from "@/components/users/UserStatusBadge";
import { VendorUserDto } from "@/lib/types/authorization.types";
import { toast } from "sonner";
import { format } from "date-fns";

export default function VendorUsersPage() {
  const router = useRouter();
  const { can } = usePermission();

  const [searchTerm, setSearchTerm] = React.useState("");
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [vendorToDeactivate, setVendorToDeactivate] = React.useState<{ vendorId: string; vendorName: string } | null>(null);
  const [userToDeactivate, setUserToDeactivate] = React.useState<VendorUserDto | null>(null);

  // Form State
  const [username, setUsername] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [vendorId, setVendorId] = React.useState("");
  const [jobTitle, setJobTitle] = React.useState("");
  const [phoneNumber, setPhoneNumber] = React.useState("");

  // Queries & Mutations
  const { data: vendorUsers = [], isLoading, refetch, isFetching } = useVendorUsers();
  const createMutation = useCreateVendorUser();
  const deactivateUserMutation = useDeactivateVendorUser();
  const deactivateVendorAllMutation = useDeactivateVendorAll();

  const filteredUsers = React.useMemo<VendorUserDto[]>(() => {
    const list: VendorUserDto[] = Array.isArray(vendorUsers)
      ? vendorUsers
      : Array.isArray((vendorUsers as any)?.data)
        ? (vendorUsers as any).data
        : Array.isArray((vendorUsers as any)?.items)
          ? (vendorUsers as any).items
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

  const handleCreateVendorUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !email.trim() || !firstName.trim() || !lastName.trim() || !vendorId.trim()) {
      toast.error("Please fill in all required fields.");
      return;
    }

    try {
      await createMutation.mutateAsync({
        username: username.trim().toLowerCase(),
        email: email.trim().toLowerCase(),
        vendorId: vendorId.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        jobTitle: jobTitle.trim() || undefined,
        phoneNumber: phoneNumber.trim() || undefined,
      });

      toast.success("Vendor user created successfully. Onboarding invitation issued.");
      setIsCreateOpen(false);
      setUsername("");
      setEmail("");
      setFirstName("");
      setLastName("");
      setVendorId("");
      setJobTitle("");
      setPhoneNumber("");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to create vendor user");
    }
  };

  const handleDeactivateSingle = (user: VendorUserDto) => {
    setUserToDeactivate(user);
  };

  const handleConfirmDeactivateSingle = async () => {
    if (!userToDeactivate) return;
    try {
      await deactivateUserMutation.mutateAsync(userToDeactivate.userId);
      toast.success(`Vendor user [${userToDeactivate.username}] deactivated.`);
      setUserToDeactivate(null);
    } catch (err: any) {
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
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to deactivate vendor");
    }
  };

  return (
    <div className="p-6 space-y-6 w-full">
      <PageBarBreadcrumbs
        crumbs={[
          { label: "Administration", href: "/app/administration/settings" },
          { label: "Users", href: "/app/administration/users" },
          { label: "Vendor Users", isCurrent: true },
        ]}
      />
      {/* Unified Single-Row Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 w-full border-b border-border/80 pb-4">
        {/* Left: Navigation Tabs */}
        <div className="flex items-center gap-1 bg-muted p-1 rounded-md border shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => router.push("/app/administration/users")}
            className="px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap text-muted-foreground hover:text-foreground"
          >
            <Users className="size-4" />
            <span>People</span>
          </button>
          
          <button
            type="button"
            className="px-4 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 whitespace-nowrap bg-background text-foreground shadow-xs"
          >
            <Store className="size-4" />
            <span>Vendor users</span>
          </button>
        </div>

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

            <div className="h-5 w-px bg-border/60 mx-1 hidden sm:block" />

            <Button
              onClick={() => setIsCreateOpen(true)}
              className="gap-1.5 shadow-xs shrink-0"
            >
              <UserPlus className="size-4" />
              <span className="hidden sm:inline">New Vendor User</span>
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
                          {user.profile?.displayName || user.username}
                        </span>
                        <div className="text-xs text-muted-foreground">
                          @{user.username}
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3.5 text-xs text-muted-foreground">
                      {user.email}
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

      {/* Create Vendor User Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Store className="size-5 text-primary" />
              Register Vendor User
            </DialogTitle>
            <DialogDescription>
              Create an external vendor representative account. Passwordless invitation token is dispatched.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateVendorUser} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="v-vendor-id">Vendor UUID / Reference *</Label>
              <Input
                id="v-vendor-id"
                placeholder="e.g. 3053433E-F36B-1410-85ED-009A959FB301"
                value={vendorId}
                onChange={(e) => setVendorId(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="v-first-name">First Name *</Label>
                <Input
                  id="v-first-name"
                  placeholder="e.g. Tariq"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="v-last-name">Last Name *</Label>
                <Input
                  id="v-last-name"
                  placeholder="e.g. Mansoor"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="v-username">Username *</Label>
                <Input
                  id="v-username"
                  placeholder="e.g. tariq.mansoor"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="v-email">Email Address *</Label>
                <Input
                  id="v-email"
                  type="email"
                  placeholder="e.g. tariq@acme-vendor.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="v-job-title">Job Title</Label>
                <Input
                  id="v-job-title"
                  placeholder="e.g. Account Manager"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="v-phone">Phone Number</Label>
                <Input
                  id="v-phone"
                  placeholder="+971 50 ..."
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Creating..." : "Create Vendor User"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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
              Are you sure you want to deactivate <strong>{userToDeactivate?.username}</strong> ({userToDeactivate?.vendorName})? They will immediately lose access to the vendor portal.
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
