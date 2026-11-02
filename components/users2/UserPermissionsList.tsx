"use client";

import * as React from "react";
import {
  KeyRound,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

import {
  UserPanelCard,
  UserPanelRow,
} from "@/components/users2/UserPanelCard";

import { usePermission } from "@/hooks/usePermission";

import {
  EffectivePermissionItem,
  EffectivePermissionsResponse,
  RevokedPermissionItem,
} from "@/lib/types/authorization.types";

import {
  getPermissionArea,
  getPermissionPlainName,
  getRoleDisplayName,
} from "@/lib/constants/user-admin.constants";

interface UserPermissionsListProps {
  userId: string;

  effectiveData?:
  | EffectivePermissionsResponse
  | any;

  isLoading?: boolean;

  onOpenOverrideDialog?: () => void;
}

type PermissionSourceFilter =
  | "ALL"
  | "ROLE"
  | "OVERRIDE"
  | "DELEGATION";

function safeFormatDate(
  value?:
    | string
    | Date
    | null,
): string {
  if (!value) {
    return "";
  }

  try {
    const parsed =
      new Date(value);

    if (
      Number.isNaN(
        parsed.getTime(),
      )
    ) {
      return "";
    }

    return format(
      parsed,
      "d MMM yyyy",
    );
  } catch {
    return "";
  }
}

function sourceLabel(
  permission:
    EffectivePermissionItem,
): string {
  if (
    permission.source ===
    "ROLE"
  ) {
    return permission.via
      ? `Role: ${getRoleDisplayName(
        permission.via,
      )}`
      : "Assigned role";
  }

  if (
    permission.source ===
    "ROLE_INHERITED"
  ) {
    return permission.via
      ? `Inherited from ${getRoleDisplayName(
        permission.via,
      )}`
      : "Inherited role";
  }

  if (
    permission.source ===
    "OVERRIDE_GRANT"
  ) {
    return "Direct access";
  }

  if (
    permission.source ===
    "DELEGATION"
  ) {
    return permission.via
      ? `Standing in for ${permission.via}`
      : "Delegated access";
  }

  return "Role access";
}

function sourceBadgeClass(
  source:
    EffectivePermissionItem["source"],
): string {
  switch (
  source
  ) {
    case "OVERRIDE_GRANT":
      return "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900 dark:bg-violet-950/30 dark:text-violet-300";

    case "DELEGATION":
      return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300";

    case "ROLE_INHERITED":
      return "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-300";

    default:
      return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300";
  }
}

export function UserPermissionsList({
  effectiveData,
  isLoading = false,
  onOpenOverrideDialog,
}: UserPermissionsListProps) {
  const { can } =
    usePermission();

  const [
    searchTerm,
    setSearchTerm,
  ] = React.useState("");

  const [
    sourceFilter,
    setSourceFilter,
  ] =
    React.useState<PermissionSourceFilter>(
      "ALL",
    );

  const permissions =
    React.useMemo<
      EffectivePermissionItem[]
    >(() => {
      const raw =
        Array.isArray(
          effectiveData
            ?.permissions,
        )
          ? effectiveData.permissions
          : Array.isArray(
            effectiveData,
          )
            ? effectiveData
            : Array.isArray(
              effectiveData
                ?.data,
            )
              ? effectiveData.data
              : [];

      return raw
        .map(
          (
            item: any,
          ) => {
            if (!item) {
              return null;
            }

            if (
              typeof item ===
              "string"
            ) {
              return {
                code:
                  item,

                source:
                  "ROLE",
              } as EffectivePermissionItem;
            }

            return {
              code:
                item.code ||
                item.permissionCode ||
                item.name ||
                "",

              source:
                item.source ||
                "ROLE",

              via:
                item.via,

              reason:
                item.reason,

              until:
                item.until ||
                item.expiresAt,
            } as EffectivePermissionItem;
          },
        )
        .filter(
          (
            item:
              | EffectivePermissionItem
              | null,
          ): item is EffectivePermissionItem =>
            Boolean(
              item?.code,
            ),
        );
    }, [
      effectiveData,
    ]);

  const revoked =
    React.useMemo<
      RevokedPermissionItem[]
    >(() => {
      const raw =
        Array.isArray(
          effectiveData
            ?.revoked,
        )
          ? effectiveData.revoked
          : [];

      return raw
        .map(
          (
            item: any,
          ) => {
            if (!item) {
              return null;
            }

            if (
              typeof item ===
              "string"
            ) {
              return {
                code:
                  item,

                source:
                  "OVERRIDE_REVOKE",
              } as RevokedPermissionItem;
            }

            return {
              code:
                item.code ||
                item.permissionCode ||
                "",

              source:
                "OVERRIDE_REVOKE",

              reason:
                item.reason,
            } as RevokedPermissionItem;
          },
        )
        .filter(
          (
            item:
              | RevokedPermissionItem
              | null,
          ): item is RevokedPermissionItem =>
            Boolean(
              item?.code,
            ),
        );
    }, [
      effectiveData,
    ]);

  const matchesSource =
    React.useCallback(
      (
        permission:
          EffectivePermissionItem,
      ) => {
        if (
          sourceFilter ===
          "ALL"
        ) {
          return true;
        }

        if (
          sourceFilter ===
          "ROLE"
        ) {
          return (
            permission.source ===
            "ROLE" ||
            permission.source ===
            "ROLE_INHERITED"
          );
        }

        if (
          sourceFilter ===
          "OVERRIDE"
        ) {
          return (
            permission.source ===
            "OVERRIDE_GRANT"
          );
        }

        return (
          permission.source ===
          "DELEGATION"
        );
      },
      [
        sourceFilter,
      ],
    );

  const filteredPermissions =
    React.useMemo(
      () => {
        const term =
          searchTerm
            .trim()
            .toLowerCase();

        return permissions.filter(
          (
            permission,
          ) => {
            if (
              !matchesSource(
                permission,
              )
            ) {
              return false;
            }

            if (!term) {
              return true;
            }

            const plainName =
              getPermissionPlainName(
                permission.code,
              ).toLowerCase();

            const area =
              getPermissionArea(
                permission.code,
              ).toLowerCase();

            return (
              plainName.includes(
                term,
              ) ||
              permission.code
                .toLowerCase()
                .includes(
                  term,
                ) ||
              area.includes(
                term,
              )
            );
          },
        );
      },
      [
        permissions,
        searchTerm,
        matchesSource,
      ],
    );

  const groupedPermissions =
    React.useMemo(
      () => {
        const groups =
          new Map<
            string,
            EffectivePermissionItem[]
          >();

        filteredPermissions.forEach(
          (
            permission,
          ) => {
            const area =
              getPermissionArea(
                permission.code,
              );

            if (
              !groups.has(
                area,
              )
            ) {
              groups.set(
                area,
                [],
              );
            }

            groups
              .get(
                area,
              )!
              .push(
                permission,
              );
          },
        );

        const preferredOrder =
          [
            "Requests",
            "Budget",
            "Candidates",
            "Vendors",
            "Administration",
            "General",
          ];

        return Array.from(
          groups.entries(),
        )
          .map(
            ([
              area,
              items,
            ]) => ({
              area,
              items,
            }),
          )
          .sort(
            (
              first,
              second,
            ) => {
              const firstIndex =
                preferredOrder.indexOf(
                  first.area,
                );

              const secondIndex =
                preferredOrder.indexOf(
                  second.area,
                );

              if (
                firstIndex !==
                -1 &&
                secondIndex !==
                -1
              ) {
                return (
                  firstIndex -
                  secondIndex
                );
              }

              if (
                firstIndex !==
                -1
              ) {
                return -1;
              }

              if (
                secondIndex !==
                -1
              ) {
                return 1;
              }

              return first.area.localeCompare(
                second.area,
              );
            },
          );
      },
      [
        filteredPermissions,
      ],
    );

  const filteredRevoked =
    React.useMemo(
      () => {
        if (
          sourceFilter ===
          "ROLE" ||
          sourceFilter ===
          "DELEGATION"
        ) {
          return [];
        }

        const term =
          searchTerm
            .trim()
            .toLowerCase();

        return revoked.filter(
          (item) => {
            if (!term) {
              return true;
            }

            return (
              getPermissionPlainName(
                item.code,
              )
                .toLowerCase()
                .includes(
                  term,
                ) ||
              item.code
                .toLowerCase()
                .includes(
                  term,
                ) ||
              (
                item.reason ||
                ""
              )
                .toLowerCase()
                .includes(
                  term,
                )
            );
          },
        );
      },
      [
        revoked,
        searchTerm,
        sourceFilter,
      ],
    );

  const roleCount =
    permissions.filter(
      (item) =>
        item.source ===
        "ROLE" ||
        item.source ===
        "ROLE_INHERITED",
    ).length;

  const overrideCount =
    permissions.filter(
      (item) =>
        item.source ===
        "OVERRIDE_GRANT",
    ).length;

  const delegationCount =
    permissions.filter(
      (item) =>
        item.source ===
        "DELEGATION",
    ).length;

  const filterButtons: Array<{
    key:
    PermissionSourceFilter;

    label: string;

    count: number;
  }> = [
      {
        key: "ALL",
        label: "All",
        count:
          permissions.length,
      },

      {
        key: "ROLE",
        label: "Roles",
        count:
          roleCount,
      },

      {
        key: "OVERRIDE",
        label:
          "Special access",
        count:
          overrideCount,
      },

      {
        key: "DELEGATION",
        label:
          "Standing in",
        count:
          delegationCount,
      },
    ];

  if (
    isLoading
  ) {
    return (
      <div className="space-y-4">
        <div className="h-20 animate-pulse rounded-xl border border-border/70 bg-card" />

        <div className="h-64 animate-pulse rounded-xl border border-border/70 bg-card" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 rounded-xl border border-border/70 bg-card p-5 shadow-2xs xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-950/30 dark:text-violet-300">
            <KeyRound className="size-5" />
          </div>

          <div>
            <h2 className="text-base font-semibold text-foreground">
              Effective permissions
            </h2>

            <p className="mt-0.5 max-w-2xl text-sm text-muted-foreground">
              This is the user&apos;s live access after roles, direct exceptions and temporary delegation are combined.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              window.print()
            }
            className="gap-1.5"
          >
            <Printer className="size-3.5" />
            Print audit
          </Button>

          {can(
            "USER.OVERRIDE.MANAGE",
          ) &&
            onOpenOverrideDialog && (
              <Button
                type="button"
                size="sm"
                onClick={
                  onOpenOverrideDialog
                }
                className="gap-1.5"
              >
                <Plus className="size-3.5" />
                Special access
              </Button>
            )}
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card p-4 shadow-2xs lg:flex-row lg:items-center lg:justify-between">
        <Input
          value={
            searchTerm
          }
          onChange={(
            event,
          ) =>
            setSearchTerm(
              event.target
                .value,
            )
          }
          placeholder="Search permissions..."
          startIcon={
            <Search className="size-4" />
          }
          className="lg:max-w-[360px]"
        />

        <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-border/70 bg-muted/30 p-1">
          {filterButtons.map(
            (
              filter,
            ) => {
              const selected =
                sourceFilter ===
                filter.key;

              return (
                <button
                  key={
                    filter.key
                  }
                  type="button"
                  onClick={() =>
                    setSourceFilter(
                      filter.key,
                    )
                  }
                  className={`flex h-8 shrink-0 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors ${selected
                      ? "bg-card dark:bg-background text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                    }`}
                >
                  {
                    filter.label
                  }

                  <span className="text-[10px] opacity-70">
                    {
                      filter.count
                    }
                  </span>
                </button>
              );
            },
          )}
        </div>
      </div>

      {groupedPermissions.length ===
        0 &&
        filteredRevoked.length ===
        0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <ShieldCheck className="size-5" />
          </div>

          <p className="mt-3 text-sm font-semibold text-foreground">
            No matching permissions
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Try another search or permission source.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedPermissions.map(
            ({
              area,
              items,
            }) => (
              <UserPanelCard
                key={
                  area
                }
                title={
                  area
                }
                description={`${items.length} permission${items.length ===
                    1
                    ? ""
                    : "s"
                  }`}
              >
                {items.map(
                  (
                    permission,
                  ) => {
                    const expiry =
                      safeFormatDate(
                        permission.until,
                      );

                    return (
                      <UserPanelRow
                        key={`${permission.code}-${permission.source}-${permission.via || ""}`}
                        className="gap-4"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-foreground">
                            {getPermissionPlainName(
                              permission.code,
                            )}
                          </p>

                          <p className="mt-0.5 break-all font-mono text-[10px] text-muted-foreground">
                            {
                              permission.code
                            }
                          </p>

                          {permission.reason && (
                            <p className="mt-1 text-xs text-muted-foreground">
                              {
                                permission.reason
                              }
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                          <Badge
                            variant="outline"
                            className={
                              sourceBadgeClass(
                                permission.source,
                              )
                            }
                          >
                            {sourceLabel(
                              permission,
                            )}
                          </Badge>

                          {expiry && (
                            <span className="text-[10px] text-muted-foreground">
                              Until{" "}
                              {
                                expiry
                              }
                            </span>
                          )}
                        </div>
                      </UserPanelRow>
                    );
                  },
                )}
              </UserPanelCard>
            ),
          )}

          {filteredRevoked.length >
            0 && (
              <UserPanelCard
                title="Blocked permissions"
                description="Explicit restrictions currently applied to this user."
                className="border-rose-200 dark:border-rose-900/60"
              >
                {filteredRevoked.map(
                  (
                    item,
                  ) => (
                    <UserPanelRow
                      key={
                        item.code
                      }
                      className="gap-4 bg-rose-50/30 dark:bg-rose-950/10"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                          <XCircle className="size-4" />
                        </div>

                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground">
                            {getPermissionPlainName(
                              item.code,
                            )}
                          </p>

                          <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                            {
                              item.code
                            }
                          </p>

                          {item.reason && (
                            <p className="mt-1 text-xs text-rose-700 dark:text-rose-400">
                              {
                                item.reason
                              }
                            </p>
                          )}
                        </div>
                      </div>

                      <Badge
                        variant="outline"
                        className="shrink-0 border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
                      >
                        Blocked
                      </Badge>
                    </UserPanelRow>
                  ),
                )}
              </UserPanelCard>
            )}
        </div>
      )}
    </div>
  );
}