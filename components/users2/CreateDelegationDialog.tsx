"use client";

import * as React from "react";
import {
  addDays,
  differenceInDays,
  format,
} from "date-fns";
import {
  ArrowRight,
  CalendarDays,
  Info,
  Search,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
  useCreateDelegation,
  useUsers,
} from "@/hooks/useAuthorization";
import {
  UserSummaryDto,
  UserType,
} from "@/lib/types/authorization.types";

interface CreateDelegationDialogProps {
  open: boolean;
  onOpenChange: (
    open: boolean,
  ) => void;
  fromUserId: string;
  fromUserName?: string;
}

function getUserDisplayName(
  user: UserSummaryDto,
): string {
  return (
    user.profile?.displayName ||
    `${user.profile?.firstName || ""} ${
      user.profile?.lastName || ""
    }`.trim() ||
    user.username
  );
}

export function CreateDelegationDialog({
  open,
  onOpenChange,
  fromUserId,
  fromUserName,
}: CreateDelegationDialogProps) {
  const [
    toUserId,
    setToUserId,
  ] = React.useState("");

  const [
    searchTerm,
    setSearchTerm,
  ] = React.useState("");

  const [
    startDate,
    setStartDate,
  ] = React.useState(
    format(
      new Date(),
      "yyyy-MM-dd",
    ),
  );

  const [
    endDate,
    setEndDate,
  ] = React.useState(
    format(
      addDays(
        new Date(),
        14,
      ),
      "yyyy-MM-dd",
    ),
  );

  const [
    reason,
    setReason,
  ] = React.useState("");

  const {
    data: usersData,
    isLoading:
      isUsersLoading,
  } = useUsers({
    page: 1,
    pageSize: 100,
    isActive: true,
    userType:
      UserType.INTERNAL,
  });

  const userList:
    UserSummaryDto[] =
      React.useMemo(() => {
        if (
          Array.isArray(
            usersData,
          )
        ) {
          return usersData;
        }

        if (
          Array.isArray(
            usersData?.data,
          )
        ) {
          return usersData.data;
        }

        if (
          Array.isArray(
            (
              usersData as any
            )?.items,
          )
        ) {
          return (
            usersData as any
          ).items;
        }

        if (
          Array.isArray(
            (
              usersData as any
            )?.data?.items,
          )
        ) {
          return (
            usersData as any
          ).data.items;
        }

        return [];
      }, [usersData]);

  const eligibleDelegates =
    React.useMemo(
      () =>
        userList.filter(
          (user) =>
            user.userId !==
            fromUserId,
        ),
      [
        userList,
        fromUserId,
      ],
    );

  const filteredDelegates =
    React.useMemo(() => {
      const search =
        searchTerm
          .trim()
          .toLowerCase();

      if (!search) {
        return eligibleDelegates;
      }

      return eligibleDelegates.filter(
        (user) => {
          const name =
            getUserDisplayName(
              user,
            ).toLowerCase();

          return (
            name.includes(
              search,
            ) ||
            user.username
              .toLowerCase()
              .includes(
                search,
              ) ||
            user.email
              .toLowerCase()
              .includes(
                search,
              )
          );
        },
      );
    }, [
      eligibleDelegates,
      searchTerm,
    ]);

  const selectedUser =
    eligibleDelegates.find(
      (user) =>
        user.userId ===
        toUserId,
    );

  const createMutation =
    useCreateDelegation();

  const durationDays =
    React.useMemo(() => {
      if (
        !startDate ||
        !endDate
      ) {
        return 0;
      }

      const start =
        new Date(
          startDate,
        );

      const end =
        new Date(
          endDate,
        );

      if (
        Number.isNaN(
          start.getTime(),
        ) ||
        Number.isNaN(
          end.getTime(),
        )
      ) {
        return 0;
      }

      return differenceInDays(
        end,
        start,
      );
    }, [
      startDate,
      endDate,
    ]);

  const resetForm =
    () => {
      setToUserId("");
      setSearchTerm("");

      setStartDate(
        format(
          new Date(),
          "yyyy-MM-dd",
        ),
      );

      setEndDate(
        format(
          addDays(
            new Date(),
            14,
          ),
          "yyyy-MM-dd",
        ),
      );

      setReason("");
    };

  const handleOpenChange = (
    nextOpen: boolean,
  ) => {
    onOpenChange(nextOpen);

    if (!nextOpen) {
      resetForm();
    }
  };

  const handleSubmit = async (
    event: React.FormEvent,
  ) => {
    event.preventDefault();

    if (!toUserId) {
      toast.error(
        "Please select the employee who will stand in.",
      );

      return;
    }

    if (!reason.trim()) {
      toast.error(
        "A reason is required for standing-in arrangements.",
      );

      return;
    }

    const start =
      new Date(
        startDate,
      );

    const end =
      new Date(
        endDate,
      );

    if (
      end <= start
    ) {
      toast.error(
        "The end date must be after the start date.",
      );

      return;
    }

    if (
      differenceInDays(
        end,
        start,
      ) > 90
    ) {
      toast.error(
        "A standing-in arrangement cannot exceed 90 days.",
      );

      return;
    }

    try {
      await createMutation.mutateAsync({
        userId:
          fromUserId,

        dto: {
          toUserId,

          startDate:
            start.toISOString(),

          endDate:
            end.toISOString(),

          reason:
            reason.trim(),
        },
      });

      toast.success(
        "Standing-in arrangement created successfully.",
      );

      handleOpenChange(false);
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to create standing-in arrangement",
      );
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
    >
      <DialogContent className="overflow-hidden p-0 sm:max-w-[680px]">
        <div className="h-1 bg-amber-500" />

        <div className="px-6 pt-5">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
                <Users className="size-5" />
              </div>

              <div>
                <DialogTitle>
                  Create standing-in arrangement
                </DialogTitle>

                <DialogDescription className="mt-1 leading-relaxed">
                  Temporarily allow another internal employee to act on behalf of{" "}
                  <strong>
                    {fromUserName ||
                      "this user"}
                  </strong>
                  .
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5 px-6 pb-6 pt-5"
        >
          <div className="space-y-3">
            <div>
              <Label>
                Employee standing in *
              </Label>

              <p className="mt-0.5 text-[11px] text-muted-foreground">
                Only active internal employees are available.
              </p>
            </div>

            <Input
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(
                  event.target.value,
                )
              }
              placeholder="Search name, username or email..."
              startIcon={
                <Search className="size-4" />
              }
            />

            <div className="max-h-[210px] overflow-y-auto rounded-xl border border-border/70">
              {isUsersLoading ? (
                <div className="p-5 text-center text-xs text-muted-foreground">
                  Loading employees...
                </div>
              ) : filteredDelegates.length ===
                0 ? (
                <div className="p-5 text-center text-xs text-muted-foreground">
                  No matching active employees found.
                </div>
              ) : (
                filteredDelegates.map(
                  (user) => {
                    const selected =
                      user.userId ===
                      toUserId;

                    const name =
                      getUserDisplayName(
                        user,
                      );

                    return (
                      <button
                        key={
                          user.userId
                        }
                        type="button"
                        onClick={() =>
                          setToUserId(
                            user.userId,
                          )
                        }
                        className={`flex w-full items-center justify-between gap-4 border-b border-border/50 px-4 py-3 text-left transition-colors last:border-b-0 ${
                          selected
                            ? "bg-primary/[0.06]"
                            : "hover:bg-muted/30"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {name}
                          </p>

                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {user.email}
                          </p>
                        </div>

                        <div
                          className={`size-4 shrink-0 rounded-full border-2 ${
                            selected
                              ? "border-primary bg-primary shadow-[inset_0_0_0_3px_white]"
                              : "border-muted-foreground/30"
                          }`}
                        />
                      </button>
                    );
                  },
                )
              )}
            </div>
          </div>

          {selectedUser && (
            <div className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-900/60 dark:bg-amber-950/20">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-amber-700 dark:text-amber-300">
                  Authority flow
                </p>

                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                  <span>
                    {fromUserName ||
                      "Current user"}
                  </span>

                  <ArrowRight className="size-4 text-muted-foreground" />

                  <span>
                    {getUserDisplayName(
                      selectedUser,
                    )}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div>
            <div className="mb-3 flex items-center gap-2">
              <CalendarDays className="size-4 text-muted-foreground" />

              <div>
                <p className="text-sm font-semibold text-foreground">
                  Effective period
                </p>

                <p className="text-xs text-muted-foreground">
                  Maximum duration is 90 days.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="users2-delegation-start">
                  Start date *
                </Label>

                <Input
                  id="users2-delegation-start"
                  type="date"
                  value={
                    startDate
                  }
                  onChange={(event) =>
                    setStartDate(
                      event.target.value,
                    )
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="users2-delegation-end">
                  End date *
                </Label>

                <Input
                  id="users2-delegation-end"
                  type="date"
                  value={
                    endDate
                  }
                  min={
                    startDate
                  }
                  onChange={(event) =>
                    setEndDate(
                      event.target.value,
                    )
                  }
                  required
                />
              </div>
            </div>

            <p
              className={`mt-2 text-[11px] ${
                durationDays >
                90
                  ? "font-medium text-rose-600"
                  : "text-muted-foreground"
              }`}
            >
              Duration:{" "}
              {Math.max(
                durationDays,
                0,
              )}{" "}
              day
              {durationDays ===
              1
                ? ""
                : "s"}
              {durationDays >
                90 &&
                " — exceeds the 90-day maximum"}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="users2-delegation-reason">
              Reason *
            </Label>

            <Textarea
              id="users2-delegation-reason"
              rows={4}
              value={reason}
              onChange={(event) =>
                setReason(
                  event.target.value,
                )
              }
              placeholder="For example: annual leave coverage, temporary acting department head responsibility..."
              required
            />
          </div>

          <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50/60 p-3 text-xs text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/20 dark:text-blue-300">
            <Info className="mt-0.5 size-4 shrink-0" />

            <p className="leading-relaxed">
              Delegated authority is temporary. The original user keeps their own access, and all actions performed by the acting employee remain attributable in the audit trail.
            </p>
          </div>

          <DialogFooter className="border-t border-border/60 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                handleOpenChange(false)
              }
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={
                createMutation.isPending ||
                !toUserId ||
                !reason.trim() ||
                durationDays <= 0 ||
                durationDays > 90
              }
            >
              {createMutation.isPending
                ? "Creating..."
                : "Create arrangement"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}