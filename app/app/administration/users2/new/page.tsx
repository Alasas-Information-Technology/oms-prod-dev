"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  IdCard,
  Mail,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

import { OrgUnitPicker } from "@/components/organization/OrgUnitPicker";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useCreateUser,
  useMasterRoles,
} from "@/hooks/useAuthorization";
import { usePermission } from "@/hooks/usePermission";
import { UserType } from "@/lib/types/authorization.types";
import { OrgUnitSummaryDto } from "@/lib/types/organization.types";

interface SectionHeadingProps {
  number: string;
  title: string;
  description: string;
  icon: React.ComponentType<{
    className?: string;
  }>;
}

function SectionHeading({
  number,
  title,
  description,
  icon: Icon,
}: SectionHeadingProps) {
  return (
    <div className="flex items-start gap-3 border-b border-border/60 px-5 py-4">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="size-4" />
      </div>

      <div className="min-w-0 flex-1">
        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Step {number}
        </span>

        <h2 className="mt-0.5 text-sm font-semibold text-foreground">
          {title}
        </h2>

        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  );
}

export default function NewUserPage() {
  const router =
    useRouter();

  const { can } =
    usePermission();

  const [
    username,
    setUsername,
  ] = React.useState("");

  const [
    email,
    setEmail,
  ] = React.useState("");

  const [
    firstName,
    setFirstName,
  ] = React.useState("");

  const [
    lastName,
    setLastName,
  ] = React.useState("");

  const [
    employeeId,
    setEmployeeId,
  ] = React.useState("");

  const [
    jobTitle,
    setJobTitle,
  ] = React.useState("");

  const [
    phoneNumber,
    setPhoneNumber,
  ] = React.useState("");

  const [
    department,
    setDepartment,
  ] =
    React.useState<OrgUnitSummaryDto | null>(
      null,
    );

  const [
    initialRole,
    setInitialRole,
  ] = React.useState("");

  const {
    data: masterRoles,
  } = useMasterRoles();

  const createMutation =
    useCreateUser();

  const availableRoles =
    React.useMemo(
      () =>
        (
          masterRoles ||
          []
        ).filter(
          (role) =>
            !String(
              role.roleCode ||
                "",
            )
              .toUpperCase()
              .startsWith(
                "VENDOR",
              ),
        ),
      [masterRoles],
    );

  if (
    !can(
      "USER.CREATE",
    )
  ) {
    return (
      <div className="mx-auto max-w-md space-y-5 p-16 text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-xl border border-border/70 bg-muted/50 text-muted-foreground">
          <ShieldCheck className="size-7" />
        </div>

        <div>
          <h2 className="text-xl font-semibold text-foreground">
            Access restricted
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            You do not have permission to create user accounts.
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
          Back to users
        </Button>
      </div>
    );
  }

  const handleSubmit =
    async (
      event: React.FormEvent,
    ) => {
      event.preventDefault();

      if (
        !username.trim() ||
        !email.trim() ||
        !firstName.trim() ||
        !lastName.trim() ||
        !employeeId.trim()
      ) {
        toast.error(
          "Please complete all required fields.",
        );

        return;
      }

      try {
        const created =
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

              userType:
                UserType.INTERNAL,

              employeeId:
                employeeId.trim(),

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

              initialRoleIds:
                initialRole
                  ? [
                      initialRole,
                    ]
                  : undefined,
            },
          );

        toast.success(
          `User ${created.username} created. The onboarding invitation has been dispatched.`,
        );

        router.push(
          `/app/administration/users2/${created.userId}?tab=overview`,
        );
      } catch (err: any) {
        toast.error(
          err?.response
            ?.data
            ?.message ||
            err?.message ||
            "Failed to create user",
        );
      }
    };

  const fullName =
    `${firstName.trim()} ${lastName.trim()}`.trim() ||
    "New user";

  return (
    <div className="w-full space-y-5 p-6">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label:
              "Administration",
            href: "/app/administration/settings",
          },
          {
            label:
              "Users",
            href: "/app/administration/users2",
          },
          {
            label:
              "Invite User",
            isCurrent:
              true,
          },
        ]}
      />

      <button
        type="button"
        onClick={() =>
          router.push(
            "/app/administration/users2",
          )
        }
        className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        Back to users
      </button>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <UserPlus className="size-5" />
          </div>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Invite internal user
            </h1>

            <p className="mt-0.5 text-sm text-muted-foreground">
              Create the employee account and send a secure onboarding invitation.
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={
          handleSubmit
        }
      >
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-5">
            <Card className="overflow-hidden border-border/70 shadow-2xs">
              <SectionHeading
                number="1"
                title="Identity"
                description="Enter the employee's account and contact information."
                icon={
                  IdCard
                }
              />

              <CardContent className="space-y-5 p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="users2-first-name">
                      First name *
                    </Label>

                    <Input
                      id="users2-first-name"
                      value={
                        firstName
                      }
                      onChange={(
                        event,
                      ) =>
                        setFirstName(
                          event.target
                            .value,
                        )
                      }
                      placeholder="Ali"
                      autoComplete="given-name"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="users2-last-name">
                      Last name *
                    </Label>

                    <Input
                      id="users2-last-name"
                      value={
                        lastName
                      }
                      onChange={(
                        event,
                      ) =>
                        setLastName(
                          event.target
                            .value,
                        )
                      }
                      placeholder="Rashid"
                      autoComplete="family-name"
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="users2-username">
                      Username *
                    </Label>

                    <Input
                      id="users2-username"
                      value={
                        username
                      }
                      onChange={(
                        event,
                      ) =>
                        setUsername(
                          event.target
                            .value,
                        )
                      }
                      placeholder="ali.rashid"
                      autoComplete="username"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="users2-email">
                      Corporate email *
                    </Label>

                    <Input
                      id="users2-email"
                      type="email"
                      value={
                        email
                      }
                      onChange={(
                        event,
                      ) =>
                        setEmail(
                          event.target
                            .value,
                        )
                      }
                      placeholder="ali.rashid@diez.ae"
                      autoComplete="email"
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="users2-employee-id">
                      Employee ID *
                    </Label>

                    <Input
                      id="users2-employee-id"
                      value={
                        employeeId
                      }
                      onChange={(
                        event,
                      ) =>
                        setEmployeeId(
                          event.target
                            .value,
                        )
                      }
                      placeholder="EMP-1042"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="users2-job-title">
                      Job title
                    </Label>

                    <Input
                      id="users2-job-title"
                      value={
                        jobTitle
                      }
                      onChange={(
                        event,
                      ) =>
                        setJobTitle(
                          event.target
                            .value,
                        )
                      }
                      placeholder="Senior Specialist"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="users2-phone">
                      Phone number
                    </Label>

                    <Input
                      id="users2-phone"
                      value={
                        phoneNumber
                      }
                      onChange={(
                        event,
                      ) =>
                        setPhoneNumber(
                          event.target
                            .value,
                        )
                      }
                      placeholder="+971 50 ..."
                      autoComplete="tel"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-hidden border-border/70 shadow-2xs">
              <SectionHeading
                number="2"
                title="Organization"
                description="Choose the employee's primary organizational placement."
                icon={
                  Building2
                }
              />

              <CardContent className="p-5">
                <div className="space-y-2">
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
                    placeholder="Search and select department..."
                  />

                  <p className="text-xs text-muted-foreground">
                    The user's broader authorization scope can be configured after creation.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-hidden border-border/70 shadow-2xs">
              <SectionHeading
                number="3"
                title="Initial role"
                description="Optionally assign one starting role. More roles can be added later."
                icon={
                  ShieldCheck
                }
              />

              <CardContent className="p-5">
                <div className="space-y-2">
                  <Label htmlFor="users2-initial-role">
                    Initial role
                  </Label>

                  <Select
                    value={
                      initialRole
                    }
                    onValueChange={
                      setInitialRole
                    }
                  >
                    <SelectTrigger id="users2-initial-role">
                      <SelectValue placeholder="No initial role" />
                    </SelectTrigger>

                    <SelectContent>
                      {availableRoles.map(
                        (
                          role,
                        ) => (
                          <SelectItem
                            key={
                              role.roleId
                            }
                            value={
                              role.roleId
                            }
                          >
                            {
                              role.roleName
                            }{" "}
                            (
                            {
                              role.roleCode
                            }
                            )
                          </SelectItem>
                        ),
                      )}
                    </SelectContent>
                  </Select>

                  {availableRoles.length ===
                    0 && (
                    <p className="text-xs text-muted-foreground">
                      No active master roles are currently available. You can create the account first and assign a role later.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-5 xl:sticky xl:top-5 xl:self-start">
            <Card className="overflow-hidden border-border/70 shadow-2xs">
              <div className="border-b border-border/60 px-5 py-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  Account preview
                </p>

                <h2 className="mt-1 text-lg font-semibold text-foreground">
                  {
                    fullName
                  }
                </h2>

                <p className="mt-0.5 truncate text-sm text-muted-foreground">
                  {email ||
                    "Corporate email not entered"}
                </p>
              </div>

              <div className="divide-y divide-border/50">
                <div className="flex items-center gap-3 px-5 py-4">
                  <IdCard className="size-4 text-muted-foreground" />

                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">
                      Employee ID
                    </p>

                    <p className="truncate text-sm font-medium text-foreground">
                      {employeeId ||
                        "—"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 px-5 py-4">
                  <BriefcaseBusiness className="size-4 text-muted-foreground" />

                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">
                      Job title
                    </p>

                    <p className="truncate text-sm font-medium text-foreground">
                      {jobTitle ||
                        "—"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 px-5 py-4">
                  <Building2 className="size-4 text-muted-foreground" />

                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">
                      Department
                    </p>

                    <p className="truncate text-sm font-medium text-foreground">
                      {department?.name ||
                        "Not selected"}
                    </p>
                  </div>
                </div>
              </div>
            </Card>

            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/20">
              <div className="flex items-start gap-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
                  <Mail className="size-4" />
                </div>

                <div>
                  <p className="text-sm font-semibold text-blue-900 dark:text-blue-200">
                    Secure onboarding
                  </p>

                  <p className="mt-1 text-xs leading-relaxed text-blue-800/80 dark:text-blue-300/80">
                    Administrators do not assign the user's password. The employee receives a single-use invitation and creates their own password.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Button
                type="submit"
                disabled={
                  createMutation.isPending
                }
                className="h-10 w-full gap-2"
              >
                {createMutation.isPending ? (
                  "Creating user..."
                ) : (
                  <>
                    <UserPlus className="size-4" />
                    Create user & send invite
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                className="h-10 w-full"
                onClick={() =>
                  router.push(
                    "/app/administration/users2",
                  )
                }
                disabled={
                  createMutation.isPending
                }
              >
                Cancel
              </Button>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-muted/30 px-3 py-2.5 text-xs text-muted-foreground">
              <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
              User type will be created as Internal Staff.
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}