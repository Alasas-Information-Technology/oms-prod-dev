"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  MoreHorizontal,
  RefreshCw,
  Search,
  Store,
  UserPlus,
  Users,
  UserX,
} from "lucide-react";
import { toast } from "sonner";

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
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { UserAvatar } from "@/components/users2/UserAvatar";
import { UserStatusBadge } from "@/components/users2/UserStatusBadge";

import {
  useCreateVendorUser,
  useDeactivateVendorAll,
  useDeactivateVendorUser,
  useVendorUsers,
} from "@/hooks/useAuthorization";
import { usePermission } from "@/hooks/usePermission";
import { VendorUserDto } from "@/lib/types/authorization.types";

type VendorMetricTone =
  | "blue"
  | "green"
  | "red"
  | "purple";

interface VendorMetricStyle {
  border: string;
  iconBackground: string;
  iconBorder: string;
  iconColor: string;
  accent: string;
  glow: string;
}

const VENDOR_METRIC_STYLES: Record<
  VendorMetricTone,
  VendorMetricStyle
> = {
  blue: {
    border: "#B9C9F0",
    iconBackground: "#E8EFFF",
    iconBorder: "#9DB3EA",
    iconColor: "#6685D5",
    accent: "#6685D5",
    glow: "rgba(102,133,213,0.20)",
  },

  green: {
    border: "#B9E4D3",
    iconBackground: "#E2F8EF",
    iconBorder: "#92D5BA",
    iconColor: "#1BA977",
    accent: "#1BA977",
    glow: "rgba(27,169,119,0.18)",
  },

  red: {
    border: "#EAC4C4",
    iconBackground: "#FCE7E7",
    iconBorder: "#E2AAAA",
    iconColor: "#D77C7C",
    accent: "#D77C7C",
    glow: "rgba(215,124,124,0.18)",
  },

  purple: {
    border: "#D3CFF4",
    iconBackground: "#F0EEFF",
    iconBorder: "#BDB6EC",
    iconColor: "#7474C1",
    accent: "#7474C1",
    glow: "rgba(116,116,193,0.18)",
  },
};

interface VendorMetricCardProps {
  label: string;
  value: number;
  helper: string;
  icon: React.ComponentType<{
    className?: string;
  }>;
  tone: VendorMetricTone;
}

function VendorMetricCard({
  label,
  value,
  helper,
  icon: Icon,
  tone,
}: VendorMetricCardProps) {
  const styles =
    VENDOR_METRIC_STYLES[tone];

  return (
    <div
      className="relative min-h-[118px] overflow-hidden rounded-xl bg-white"
      style={{
        border: `1px solid ${styles.border}`,
        boxShadow:
          "0 2px 8px rgba(24,54,111,0.07)",
      }}
    >
      <div className="flex h-full items-start justify-between gap-4 p-4">
        <div className="min-w-0">
          <p
            className="text-[11px] font-bold uppercase tracking-[0.12em]"
            style={{
              color: "#75819A",
            }}
          >
            {label}
          </p>

          <p
            className="mt-2 text-2xl font-bold tracking-tight"
            style={{
              color: "#102A5C",
            }}
          >
            {value.toLocaleString()}
          </p>

          <p
            className="mt-1 text-xs"
            style={{
              color: "#75819A",
            }}
          >
            {helper}
          </p>
        </div>

        <div
          className="flex size-11 shrink-0 items-center justify-center rounded-xl border"
          style={{
            backgroundColor:
              styles.iconBackground,

            borderColor:
              styles.iconBorder,

            color:
              styles.iconColor,

            boxShadow: `0 5px 14px ${styles.glow}`,
          }}
        >
          <Icon className="size-5" />
        </div>
      </div>

      <div
        className="absolute inset-x-0 bottom-0 h-[3px]"
        style={{
          backgroundColor:
            styles.accent,
        }}
      />
    </div>
  );
}

export default function VendorUsersPage() {
  const router =
    useRouter();

  const { can } =
    usePermission();

  const [
    searchTerm,
    setSearchTerm,
  ] =
    React.useState("");

  const [
    isCreateOpen,
    setIsCreateOpen,
  ] =
    React.useState(false);

  const [
    vendorToDeactivate,
    setVendorToDeactivate,
  ] =
    React.useState<{
      vendorId: string;
      vendorName: string;
    } | null>(null);

  const [
    userToDeactivate,
    setUserToDeactivate,
  ] =
    React.useState<VendorUserDto | null>(
      null,
    );

  const [
    username,
    setUsername,
  ] =
    React.useState("");

  const [
    email,
    setEmail,
  ] =
    React.useState("");

  const [
    firstName,
    setFirstName,
  ] =
    React.useState("");

  const [
    lastName,
    setLastName,
  ] =
    React.useState("");

  const [
    vendorId,
    setVendorId,
  ] =
    React.useState("");

  const [
    jobTitle,
    setJobTitle,
  ] =
    React.useState("");

  const [
    phoneNumber,
    setPhoneNumber,
  ] =
    React.useState("");

  const {
    data: vendorUsers = [],
    isLoading,
    refetch,
    isFetching,
  } = useVendorUsers();

  const createMutation =
    useCreateVendorUser();

  const deactivateUserMutation =
    useDeactivateVendorUser();

  const deactivateVendorAllMutation =
    useDeactivateVendorAll();

  const allUsers =
    React.useMemo<VendorUserDto[]>(
      () => {
        if (
          Array.isArray(
            vendorUsers,
          )
        ) {
          return vendorUsers;
        }

        if (
          Array.isArray(
            (vendorUsers as any)?.data,
          )
        ) {
          return (
            vendorUsers as any
          ).data;
        }

        if (
          Array.isArray(
            (vendorUsers as any)?.items,
          )
        ) {
          return (
            vendorUsers as any
          ).items;
        }

        return [];
      },
      [vendorUsers],
    );

  const filteredUsers =
    React.useMemo(() => {
      const term =
        searchTerm
          .trim()
          .toLowerCase();

      if (!term) {
        return allUsers;
      }

      return allUsers.filter(
        (user) => {
          const displayName =
            user.profile?.displayName ||
            `${
              user.profile?.firstName ||
              ""
            } ${
              user.profile?.lastName ||
              ""
            }`.trim();

          return (
            user.username
              ?.toLowerCase()
              .includes(term) ||
            user.email
              ?.toLowerCase()
              .includes(term) ||
            displayName
              ?.toLowerCase()
              .includes(term) ||
            user.vendorId
              ?.toLowerCase()
              .includes(term) ||
            user.vendorName
              ?.toLowerCase()
              .includes(term)
          );
        },
      );
    }, [
      allUsers,
      searchTerm,
    ]);

  const activeCount =
    allUsers.filter(
      (user) =>
        user.isActive,
    ).length;

  const inactiveCount =
    allUsers.filter(
      (user) =>
        !user.isActive,
    ).length;

  const vendorCount =
    new Set(
      allUsers
        .map(
          (user) =>
            user.vendorId,
        )
        .filter(Boolean),
    ).size;

  const resetForm = () => {
    setUsername("");
    setEmail("");
    setFirstName("");
    setLastName("");
    setVendorId("");
    setJobTitle("");
    setPhoneNumber("");
  };

  const handleCreateVendorUser =
    async (
      event: React.FormEvent,
    ) => {
      event.preventDefault();

      if (
        !username.trim() ||
        !email.trim() ||
        !firstName.trim() ||
        !lastName.trim() ||
        !vendorId.trim()
      ) {
        toast.error(
          "Please complete all required fields.",
        );

        return;
      }

      try {
        await createMutation.mutateAsync(
          {
            username:
              username
                .trim()
                .toLowerCase(),

            email:
              email
                .trim()
                .toLowerCase(),

            vendorId:
              vendorId.trim(),

            firstName:
              firstName.trim(),

            lastName:
              lastName.trim(),

            jobTitle:
              jobTitle.trim() ||
              undefined,

            phoneNumber:
              phoneNumber.trim() ||
              undefined,
          },
        );

        toast.success(
          "Vendor user created. Onboarding invitation issued.",
        );

        resetForm();

        setIsCreateOpen(
          false,
        );

        refetch();
      } catch (err: any) {
        toast.error(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to create vendor user",
        );
      }
    };

  const handleConfirmDeactivateSingle =
    async () => {
      if (
        !userToDeactivate
      ) {
        return;
      }

      try {
        await deactivateUserMutation.mutateAsync(
          userToDeactivate.userId,
        );

        toast.success(
          `Access turned off for ${userToDeactivate.username}.`,
        );

        setUserToDeactivate(
          null,
        );

        refetch();
      } catch (err: any) {
        toast.error(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to deactivate vendor user",
        );
      }
    };

  const handleDeactivateVendorAll =
    async () => {
      if (
        !vendorToDeactivate
      ) {
        return;
      }

      try {
        await deactivateVendorAllMutation.mutateAsync(
          vendorToDeactivate.vendorId,
        );

        toast.success(
          `All accounts for ${vendorToDeactivate.vendorName} have been deactivated.`,
        );

        setVendorToDeactivate(
          null,
        );

        refetch();
      } catch (err: any) {
        toast.error(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to deactivate vendor accounts",
        );
      }
    };

  if (
    !can(
      "VENDORUSER.MANAGE",
    )
  ) {
    return (
      <div className="mx-auto max-w-md space-y-5 p-16 text-center">
        <div
          className="mx-auto flex size-16 items-center justify-center rounded-xl border"
          style={{
            backgroundColor:
              "#EEF4FF",

            borderColor:
              "#C7D5F3",

            color:
              "#18366F",
          }}
        >
          <Store className="size-7" />
        </div>

        <div>
          <h2 className="text-xl font-semibold text-foreground">
            Access restricted
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Vendor user administration requires the VENDORUSER.MANAGE permission.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={() =>
            router.push(
              "/app/administration/users2",
            )
          }
        >
          <ArrowLeft className="mr-2 size-4" />
          Back to users
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full space-y-5 p-6">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label:
              "Administration",

            href:
              "/app/administration/settings",
          },
          {
            label:
              "Users",

            href:
              "/app/administration/users2",
          },
          {
            label:
              "Vendor Users",

            isCurrent:
              true,
          },
        ]}
      />

      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="flex items-start gap-3">
          <div
            className="flex size-10 shrink-0 items-center justify-center rounded-xl border"
            style={{
              backgroundColor:
                "#EEF4FF",

              borderColor:
                "#C5D5F5",

              color:
                "#18366F",
            }}
          >
            <Store className="size-5" />
          </div>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Vendor Users
            </h1>

            <p className="mt-0.5 text-sm text-muted-foreground">
              Manage external supplier and vendor portal accounts.
            </p>
          </div>
        </div>

        <Button
          onClick={() =>
            setIsCreateOpen(
              true,
            )
          }
          className="gap-2"
        >
          <UserPlus className="size-4" />

          New vendor user
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <VendorMetricCard
          label="Vendor users"
          value={
            allUsers.length
          }
          helper="Total external accounts"
          icon={Users}
          tone="blue"
        />

        <VendorMetricCard
          label="Active"
          value={
            activeCount
          }
          helper="Can access vendor portal"
          icon={
            CheckCircle2
          }
          tone="green"
        />

        <VendorMetricCard
          label="Inactive"
          value={
            inactiveCount
          }
          helper="Access currently disabled"
          icon={UserX}
          tone="red"
        />

        <VendorMetricCard
          label="Vendors"
          value={
            vendorCount
          }
          helper="Linked vendor references"
          icon={
            Building2
          }
          tone="purple"
        />
      </div>

      <Card className="overflow-hidden border-border/70 shadow-2xs">
        <CardContent className="p-0">
          <div className="flex flex-col gap-3 border-b border-border/70 px-4 py-4 sm:px-5 xl:flex-row xl:items-center xl:justify-between">
            <div
              className="flex items-center self-start rounded-lg border p-1"
              style={{
                backgroundColor:
                  "#F7FAFF",

                borderColor:
                  "#D8E1F2",
              }}
            >
              <button
                type="button"
                onClick={() =>
                  router.push(
                    "/app/administration/users2",
                  )
                }
                className="flex h-8 items-center gap-2 rounded-md px-3 text-xs font-medium transition-colors"
                style={{
                  color:
                    "#6F7D99",
                }}
              >
                <Users className="size-3.5" />

                People
              </button>

              <button
                type="button"
                className="flex h-8 items-center gap-2 rounded-md bg-white px-3 text-xs font-semibold shadow-sm"
                style={{
                  color:
                    "#18366F",
                }}
              >
                <Store className="size-3.5" />

                Vendor users
              </button>
            </div>

            <div className="flex w-full flex-col gap-2 sm:flex-row xl:w-auto">
              <Input
                value={
                  searchTerm
                }
                onChange={(
                  event,
                ) =>
                  setSearchTerm(
                    event.target.value,
                  )
                }
                placeholder="Search user, email or vendor..."
                startIcon={
                  <Search className="size-4" />
                }
                className="h-9 w-full sm:w-[340px]"
              />

              <Button
                variant="outline"
                size="icon"
                onClick={() =>
                  refetch()
                }
                disabled={
                  isFetching
                }
                className="size-9 shrink-0"
                title="Refresh vendor users"
              >
                <RefreshCw
                  className={`size-4 ${
                    isFetching
                      ? "animate-spin"
                      : ""
                  }`}
                />
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="min-w-[240px] pl-5">
                    Vendor user
                  </TableHead>

                  <TableHead className="min-w-[220px]">
                    Email
                  </TableHead>

                  <TableHead className="min-w-[200px]">
                    Vendor
                  </TableHead>

                  <TableHead className="min-w-[150px]">
                    Status
                  </TableHead>

                  <TableHead className="min-w-[130px]">
                    Joined
                  </TableHead>

                  <TableHead className="w-[70px] pr-5 text-right">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {isLoading ? (
                  Array.from({
                    length: 6,
                  }).map(
                    (
                      _,
                      index,
                    ) => (
                      <TableRow
                        key={
                          index
                        }
                      >
                        {Array.from({
                          length: 6,
                        }).map(
                          (
                            __,
                            cellIndex,
                          ) => (
                            <TableCell
                              key={
                                cellIndex
                              }
                              className="py-4"
                            >
                              <div className="h-5 animate-pulse rounded bg-muted" />
                            </TableCell>
                          ),
                        )}
                      </TableRow>
                    ),
                  )
                ) : filteredUsers.length ===
                  0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="h-56 text-center"
                    >
                      <div className="mx-auto flex max-w-sm flex-col items-center">
                        <div
                          className="flex size-12 items-center justify-center rounded-xl border"
                          style={{
                            backgroundColor:
                              "#EEF4FF",

                            borderColor:
                              "#C7D5F3",

                            color:
                              "#18366F",
                          }}
                        >
                          <Store className="size-5" />
                        </div>

                        <p className="mt-3 text-sm font-semibold text-foreground">
                          No vendor users found
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                          {searchTerm
                            ? "Try a different search."
                            : "Create your first external vendor account."}
                        </p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map(
                    (user) => {
                      const displayName =
                        user.profile?.displayName ||
                        `${
                          user.profile?.firstName ||
                          ""
                        } ${
                          user.profile?.lastName ||
                          ""
                        }`.trim() ||
                        user.username;

                      const vendorName =
                        user.vendorName ||
                        `Vendor ${user.vendorId}`;

                      return (
                        <TableRow
                          key={
                            user.userId
                          }
                          className="border-border/60"
                        >
                          <TableCell className="py-3.5 pl-5">
                            <div className="flex items-center gap-3">
                              <UserAvatar
                                name={
                                  displayName
                                }
                                username={
                                  user.username
                                }
                                email={
                                  user.email
                                }
                                size={40}
                              />

                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-foreground">
                                  {displayName}
                                </p>

                                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                  @{user.username}
                                </p>
                              </div>
                            </div>
                          </TableCell>

                          <TableCell className="py-3.5">
                            <span className="text-sm text-muted-foreground">
                              {user.email}
                            </span>
                          </TableCell>

                          <TableCell className="py-3.5">
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-foreground">
                                {vendorName}
                              </p>

                              <code
                                className="mt-1 inline-flex max-w-[190px] truncate rounded-md border px-2 py-0.5 text-[10px]"
                                style={{
                                  backgroundColor:
                                    "#F7FAFF",

                                  borderColor:
                                    "#D8E1F2",

                                  color:
                                    "#61708D",
                                }}
                              >
                                {user.vendorId}
                              </code>
                            </div>
                          </TableCell>

                          <TableCell className="py-3.5">
                            <UserStatusBadge
                              user={user}
                              showDot
                              showIcon={false}
                            />
                          </TableCell>

                          <TableCell className="py-3.5 text-xs text-muted-foreground">
                            {user.createdAt
                              ? format(
                                  new Date(
                                    user.createdAt,
                                  ),
                                  "dd MMM yyyy",
                                )
                              : "—"}
                          </TableCell>

                          <TableCell className="py-3.5 pr-5 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                asChild
                              >
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-8"
                                >
                                  <MoreHorizontal className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>

                              <DropdownMenuContent
                                align="end"
                                className="w-56"
                              >
                                {user.isActive && (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      setUserToDeactivate(
                                        user,
                                      )
                                    }
                                    className="gap-2 text-rose-600 focus:text-rose-600"
                                  >
                                    <UserX className="size-4" />

                                    Turn off user access
                                  </DropdownMenuItem>
                                )}

                                <DropdownMenuSeparator />

                                <DropdownMenuItem
                                  onClick={() =>
                                    setVendorToDeactivate(
                                      {
                                        vendorId:
                                          user.vendorId,

                                        vendorName,
                                      },
                                    )
                                  }
                                  className="gap-2 text-rose-600 focus:text-rose-600"
                                >
                                  <AlertTriangle className="size-4" />

                                  Deactivate all vendor users
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      );
                    },
                  )
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-border/60 bg-muted/20 px-5 py-3 text-xs text-muted-foreground">
            <span>
              Showing{" "}
              <strong className="font-semibold text-foreground">
                {filteredUsers.length}
              </strong>{" "}
              vendor users
            </span>

            {searchTerm && (
              <button
                type="button"
                onClick={() =>
                  setSearchTerm("")
                }
                className="font-medium hover:underline"
                style={{
                  color:
                    "#18366F",
                }}
              >
                Clear search
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog
        open={
          isCreateOpen
        }
        onOpenChange={(
          open,
        ) => {
          setIsCreateOpen(
            open,
          );

          if (!open) {
            resetForm();
          }
        }}
      >
        <DialogContent className="sm:max-w-[620px]">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div
                className="flex size-10 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  backgroundColor:
                    "#EEF4FF",

                  borderColor:
                    "#C7D5F3",

                  color:
                    "#18366F",
                }}
              >
                <Store className="size-5" />
              </div>

              <div>
                <DialogTitle>
                  New vendor user
                </DialogTitle>

                <DialogDescription className="mt-1">
                  Create an external representative account and issue the onboarding invitation.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form
            onSubmit={
              handleCreateVendorUser
            }
            className="space-y-5"
          >
            <div
              className="rounded-lg border p-4"
              style={{
                backgroundColor:
                  "#F7FAFF",

                borderColor:
                  "#D8E1F2",
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="vendor-reference">
                  Vendor UUID / reference *
                </Label>

                <Input
                  id="vendor-reference"
                  value={
                    vendorId
                  }
                  onChange={(
                    event,
                  ) =>
                    setVendorId(
                      event.target.value,
                    )
                  }
                  placeholder="3053433E-F36B-1410-85ED-009A959FB301"
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="vendor-first-name">
                  First name *
                </Label>

                <Input
                  id="vendor-first-name"
                  value={
                    firstName
                  }
                  onChange={(
                    event,
                  ) =>
                    setFirstName(
                      event.target.value,
                    )
                  }
                  placeholder="Tariq"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="vendor-last-name">
                  Last name *
                </Label>

                <Input
                  id="vendor-last-name"
                  value={
                    lastName
                  }
                  onChange={(
                    event,
                  ) =>
                    setLastName(
                      event.target.value,
                    )
                  }
                  placeholder="Mansoor"
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="vendor-username">
                  Username *
                </Label>

                <Input
                  id="vendor-username"
                  value={
                    username
                  }
                  onChange={(
                    event,
                  ) =>
                    setUsername(
                      event.target.value,
                    )
                  }
                  placeholder="tariq.mansoor"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="vendor-email">
                  Email address *
                </Label>

                <Input
                  id="vendor-email"
                  type="email"
                  value={
                    email
                  }
                  onChange={(
                    event,
                  ) =>
                    setEmail(
                      event.target.value,
                    )
                  }
                  placeholder="tariq@vendor.com"
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="vendor-job-title">
                  Job title
                </Label>

                <Input
                  id="vendor-job-title"
                  value={
                    jobTitle
                  }
                  onChange={(
                    event,
                  ) =>
                    setJobTitle(
                      event.target.value,
                    )
                  }
                  placeholder="Account Manager"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="vendor-phone">
                  Phone number
                </Label>

                <Input
                  id="vendor-phone"
                  value={
                    phoneNumber
                  }
                  onChange={(
                    event,
                  ) =>
                    setPhoneNumber(
                      event.target.value,
                    )
                  }
                  placeholder="+971 50 ..."
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  setIsCreateOpen(
                    false,
                  )
                }
              >
                Cancel
              </Button>

              <Button
                type="submit"
                disabled={
                  createMutation.isPending
                }
                className="gap-2"
              >
                <UserPlus className="size-4" />

                {createMutation.isPending
                  ? "Creating..."
                  : "Create vendor user"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={
          Boolean(
            vendorToDeactivate,
          )
        }
        onOpenChange={(
          open,
        ) =>
          !open &&
          setVendorToDeactivate(
            null,
          )
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-rose-600" />

              Deactivate all vendor users?
            </AlertDialogTitle>

            <AlertDialogDescription>
              This will immediately turn off every user account associated with{" "}
              <strong>
                {vendorToDeactivate?.vendorName}
              </strong>
              .
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={
                handleDeactivateVendorAll
              }
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              Deactivate all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={
          Boolean(
            userToDeactivate,
          )
        }
        onOpenChange={(
          open,
        ) =>
          !open &&
          setUserToDeactivate(
            null,
          )
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-rose-600" />

              Turn off vendor access?
            </AlertDialogTitle>

            <AlertDialogDescription>
              <strong>
                {userToDeactivate?.username}
              </strong>{" "}
              will immediately lose access to the vendor portal.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={
                handleConfirmDeactivateSingle
              }
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              Turn off access
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}