"use client";

import * as React from "react";
import {
  BriefcaseBusiness,
  Building2,
  IdCard,
  Mail,
  Phone,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { OrgUnitPicker } from "@/components/organization/OrgUnitPicker";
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

import { useUpdateUser } from "@/hooks/useAuthorization";
import { UserDetailDto } from "@/lib/types/authorization.types";
import { OrgUnitSummaryDto } from "@/lib/types/organization.types";

interface EditUserDialogProps {
  open: boolean;
  onOpenChange: (
    open: boolean,
  ) => void;
  user: UserDetailDto;
}

export function EditUserDialog({
  open,
  onOpenChange,
  user,
}: EditUserDialogProps) {
  const [
    firstName,
    setFirstName,
  ] = React.useState(
    user.profile?.firstName ||
      "",
  );

  const [
    lastName,
    setLastName,
  ] = React.useState(
    user.profile?.lastName ||
      "",
  );

  const [
    jobTitle,
    setJobTitle,
  ] = React.useState(
    user.profile?.jobTitle ||
      "",
  );

  const [
    phoneNumber,
    setPhoneNumber,
  ] = React.useState(
    user.profile?.phoneNumber ||
      "",
  );

  const [
    department,
    setDepartment,
  ] =
    React.useState<OrgUnitSummaryDto | null>(
      user.profile
        ?.departmentId
        ? ({
            orgUnitId:
              user.profile
                .departmentId,

            name:
              user.profile
                .departmentName ||
              "Department",
          } as OrgUnitSummaryDto)
        : null,
    );

  React.useEffect(() => {
    if (
      !open ||
      !user
    ) {
      return;
    }

    setFirstName(
      user.profile?.firstName ||
        "",
    );

    setLastName(
      user.profile?.lastName ||
        "",
    );

    setJobTitle(
      user.profile?.jobTitle ||
        "",
    );

    setPhoneNumber(
      user.profile?.phoneNumber ||
        "",
    );

    setDepartment(
      user.profile
        ?.departmentId
        ? ({
            orgUnitId:
              user.profile
                .departmentId,

            name:
              user.profile
                .departmentName ||
              "Department",
          } as OrgUnitSummaryDto)
        : null,
    );
  }, [
    user,
    open,
  ]);

  const updateMutation =
    useUpdateUser();

  const displayName =
    user.profile
      ?.displayName ||
    `${user.profile?.firstName || ""} ${
      user.profile?.lastName || ""
    }`.trim() ||
    user.username;

  const handleSubmit = async (
    event: React.FormEvent,
  ) => {
    event.preventDefault();

    if (
      !firstName.trim() ||
      !lastName.trim()
    ) {
      toast.error(
        "First name and last name are required.",
      );

      return;
    }

    try {
      await updateMutation.mutateAsync({
        id:
          user.userId,

        dto: {
          profile: {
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

            departmentId:
              department?.orgUnitId ||
              undefined,
          },
        },
      });

      toast.success(
        "User profile updated successfully.",
      );

      onOpenChange(false);
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to update profile",
      );
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
    >
      <DialogContent className="overflow-hidden p-0 sm:max-w-[680px]">
        <div className="h-1 bg-primary" />

        <div className="px-6 pt-5">
          <DialogHeader>
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <UserRound className="size-5" />
              </div>

              <div className="min-w-0">
                <DialogTitle>
                  Edit user profile
                </DialogTitle>

                <DialogDescription className="mt-1 leading-relaxed">
                  Update personal and organizational information for{" "}
                  <strong>
                    {displayName}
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
          <div className="rounded-xl border border-[#D8E1F2] bg-[#F8FAFF]">
            <div className="grid sm:grid-cols-2">
              <div className="flex items-center gap-3 border-b border-border/50 px-4 py-3.5 sm:border-b-0 sm:border-r">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[#C9D7F7] bg-[#EEF4FF] text-[#6685D5]">
                  <IdCard className="size-3.5" />
                </div>

                <div className="min-w-0">
                  <p className="text-[10px] font-medium uppercase tracking-[0.07em] text-muted-foreground">
                    Username
                  </p>

                  <p className="mt-0.5 truncate text-sm font-semibold text-foreground">
                    @{user.username}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 px-4 py-3.5">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[#D8D4FA] bg-[#F4F2FF] text-[#7474C1]">
                  <Mail className="size-3.5" />
                </div>

                <div className="min-w-0">
                  <p className="text-[10px] font-medium uppercase tracking-[0.07em] text-muted-foreground">
                    Email
                  </p>

                  <p className="mt-0.5 truncate text-sm font-semibold text-foreground">
                    {user.email}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-foreground">
                Personal information
              </h3>

              <p className="mt-0.5 text-xs text-muted-foreground">
                Basic identity information displayed throughout OMS.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="users2-edit-first-name">
                  First name *
                </Label>

                <Input
                  id="users2-edit-first-name"
                  value={
                    firstName
                  }
                  onChange={(event) =>
                    setFirstName(
                      event.target.value,
                    )
                  }
                  autoComplete="given-name"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="users2-edit-last-name">
                  Last name *
                </Label>

                <Input
                  id="users2-edit-last-name"
                  value={
                    lastName
                  }
                  onChange={(event) =>
                    setLastName(
                      event.target.value,
                    )
                  }
                  autoComplete="family-name"
                  required
                />
              </div>
            </div>
          </div>

          <div>
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-foreground">
                Employment details
              </h3>

              <p className="mt-0.5 text-xs text-muted-foreground">
                Job and organizational information associated with this account.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="users2-edit-job-title">
                  Job title
                </Label>

                <Input
                  id="users2-edit-job-title"
                  value={
                    jobTitle
                  }
                  onChange={(event) =>
                    setJobTitle(
                      event.target.value,
                    )
                  }
                  placeholder="Senior Specialist"
                  startIcon={
                    <BriefcaseBusiness className="size-4" />
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="users2-edit-phone">
                  Phone number
                </Label>

                <Input
                  id="users2-edit-phone"
                  value={
                    phoneNumber
                  }
                  onChange={(event) =>
                    setPhoneNumber(
                      event.target.value,
                    )
                  }
                  placeholder="+971 50 ..."
                  startIcon={
                    <Phone className="size-4" />
                  }
                  autoComplete="tel"
                />
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <Label>
                Department
              </Label>

              <OrgUnitPicker
                value={
                  department?.orgUnitId ||
                  null
                }
                onChange={
                  setDepartment
                }
                filterByType={
                  3
                }
                placeholder="Search and choose department..."
              />

              <p className="text-[11px] leading-relaxed text-muted-foreground">
                This updates the user&apos;s home department. Role-based organizational visibility is managed separately under the Access tab.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/60 p-4 dark:border-blue-900/60 dark:bg-blue-950/20">
            <Building2 className="mt-0.5 size-4 shrink-0 text-blue-700 dark:text-blue-300" />

            <p className="text-xs leading-relaxed text-blue-900/80 dark:text-blue-300/80">
              Changing the home department does not automatically change the user&apos;s assigned roles or organizational access scope.
            </p>
          </div>

          <DialogFooter className="border-t border-border/60 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                onOpenChange(false)
              }
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={
                updateMutation.isPending
              }
            >
              {updateMutation.isPending
                ? "Saving..."
                : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}