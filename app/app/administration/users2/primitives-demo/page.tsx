"use client";

import * as React from "react";
import {
  Activity,
  Building2,
  KeyRound,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

import {
  RoleChip,
  RoleOption,
  SummaryCard,
  UserAvatar,
  UserPanelCard,
  UserPanelRow,
  UserStatusBadge,
} from "@/components/users2";

export default function Users2PrimitivesDemoPage() {
  const [roles, setRoles] = React.useState({
    HOD: true,
    FINANCE: false,
    PROCUREMENT: false,
    SYSTEM_ADMIN: false,
  });

  const demoUser = {
    isActive: true,
    isDeleted: false,
    failedLoginCount: 0,
    lockedUntil: null,
    status: "ACTIVE",
  };

  return (
    <div className="w-full space-y-6 p-6">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Administration",
            href: "/app/administration/settings",
          },
          {
            label: "Users 2",
            href: "/app/administration/users2",
          },
          {
            label: "UI Preview",
            isCurrent: true,
          },
        ]}
      />

      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Users 2 UI Preview
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          Visual reference for the redesigned Users 2 components.
        </p>
      </div>

      <Card className="border-border/70 shadow-2xs">
        <CardHeader>
          <CardTitle className="text-base">
            User identity
          </CardTitle>
        </CardHeader>

        <CardContent className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-3">
            <UserAvatar
              name="Ahmed Al Mansoori"
              username="ahmed.mansoori"
              email="ahmed.mansoori@diez.ae"
              size={56}
            />

            <div>
              <p className="text-sm font-semibold text-foreground">
                Ahmed Al Mansoori
              </p>

              <p className="text-xs text-muted-foreground">
                Senior Operations Specialist
              </p>
            </div>
          </div>

          <UserStatusBadge
            user={demoUser}
            showDot
            showIcon={false}
          />

          <RoleChip roleCode="HOD" />
        </CardContent>
      </Card>

      <Card className="border-border/70 shadow-2xs">
        <CardHeader>
          <CardTitle className="text-base">
            Status states
          </CardTitle>
        </CardHeader>

        <CardContent className="flex flex-wrap gap-3">
          <UserStatusBadge
            status="ACTIVE"
            showDot
          />

          <UserStatusBadge
            status="INVITED"
            showDot
          />

          <UserStatusBadge
            status="LOCKED"
            showDot
          />

          <UserStatusBadge
            status="INACTIVE"
            showDot
          />
        </CardContent>
      </Card>

      <Card className="border-border/70 shadow-2xs">
        <CardHeader>
          <CardTitle className="text-base">
            Role chips
          </CardTitle>
        </CardHeader>

        <CardContent className="flex flex-wrap gap-2">
          <RoleChip roleCode="HOD" />

          <RoleChip roleCode="SYSTEM_ADMIN" />

          <RoleChip roleCode="FINANCE" />

          <RoleChip roleCode="PROCUREMENT" />

          <RoleChip roleCode="HR" />

          <RoleChip roleCode="LINE_MANAGER" />

          <RoleChip roleCode="AUDITOR" />
        </CardContent>
      </Card>

      <Card className="border-border/70 shadow-2xs">
        <CardHeader>
          <CardTitle className="text-base">
            Role selection
          </CardTitle>
        </CardHeader>

        <CardContent className="grid gap-3 md:grid-cols-2">
          <RoleOption
            roleCode="HOD"
            checked={roles.HOD}
            onCheckedChange={(checked) =>
              setRoles((current) => ({
                ...current,
                HOD: checked,
              }))
            }
            onSetDatesClick={() =>
              toast.info(
                "Configure HOD dates",
              )
            }
          />

          <RoleOption
            roleCode="FINANCE"
            checked={roles.FINANCE}
            onCheckedChange={(checked) =>
              setRoles((current) => ({
                ...current,
                FINANCE: checked,
              }))
            }
            futureStartDate="01 Nov 2026"
            onSetDatesClick={() =>
              toast.info(
                "Configure Finance dates",
              )
            }
          />

          <RoleOption
            roleCode="PROCUREMENT"
            checked={roles.PROCUREMENT}
            onCheckedChange={(checked) =>
              setRoles((current) => ({
                ...current,
                PROCUREMENT: checked,
              }))
            }
          />

          <RoleOption
            roleCode="SYSTEM_ADMIN"
            checked={roles.SYSTEM_ADMIN}
            onCheckedChange={(checked) =>
              setRoles((current) => ({
                ...current,
                SYSTEM_ADMIN: checked,
              }))
            }
          />
        </CardContent>
      </Card>

      <Card className="border-border/70 shadow-2xs">
        <CardHeader>
          <CardTitle className="text-base">
            Summary cards
          </CardTitle>
        </CardHeader>

        <CardContent className="grid gap-3 md:grid-cols-2">
          <SummaryCard
            icon={ShieldCheck}
            label="Roles"
            value="2"
            description="Operational roles currently assigned"
            tone="blue"
            onClick={() =>
              toast.info("Open roles")
            }
          />

          <SummaryCard
            icon={Building2}
            label="Access scope"
            value="1"
            description="Finance Department"
            tone="teal"
            onClick={() =>
              toast.info("Open access")
            }
          />

          <SummaryCard
            icon={KeyRound}
            label="Permissions"
            value="34"
            description="Effective capabilities"
            tone="violet"
            badge={
              <Badge
                variant="outline"
                className="border-[#C9D7F7] bg-[#F5F8FF] text-[#18366F]"
              >
                Audit
              </Badge>
            }
          />

          <SummaryCard
            icon={Activity}
            label="Activity"
            value="Recent"
            description="Account lifecycle and security activity"
            tone="indigo"
          />
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <UserPanelCard
          title="Profile information"
          description="Example of the reusable section card."
        >
          <UserPanelRow>
            <div className="flex items-center gap-3">
              <div
                className="flex size-9 items-center justify-center rounded-lg"
                style={{
                  backgroundColor: "#EEF4FF",
                  color: "#18366F",
                }}
              >
                <UserRound className="size-4" />
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                  Full name
                </p>

                <p className="text-sm font-semibold text-foreground">
                  Ahmed Al Mansoori
                </p>
              </div>
            </div>
          </UserPanelRow>

          <UserPanelRow>
            <div className="flex items-center gap-3">
              <div
                className="flex size-9 items-center justify-center rounded-lg"
                style={{
                  backgroundColor: "#E8FAF6",
                  color: "#34C3AE",
                }}
              >
                <Building2 className="size-4" />
              </div>

              <div>
                <p className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                  Department
                </p>

                <p className="text-sm font-semibold text-foreground">
                  Finance
                </p>
              </div>
            </div>
          </UserPanelRow>
        </UserPanelCard>

        <UserPanelCard
          title="Access summary"
          description="Example access information."
          headerAction={
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                toast.info(
                  "Manage access",
                )
              }
            >
              Manage
            </Button>
          }
        >
          <UserPanelRow>
            <div className="flex items-center gap-3">
              <div
                className="flex size-9 items-center justify-center rounded-lg"
                style={{
                  backgroundColor: "#EEF4FF",
                  color: "#6685D5",
                }}
              >
                <Users className="size-4" />
              </div>

              <div>
                <p className="text-sm font-semibold text-foreground">
                  2 roles assigned
                </p>

                <p className="text-xs text-muted-foreground">
                  HOD and Finance
                </p>
              </div>
            </div>
          </UserPanelRow>

          <UserPanelRow>
            <div className="flex items-center gap-3">
              <div
                className="flex size-9 items-center justify-center rounded-lg"
                style={{
                  backgroundColor: "#F1F0FF",
                  color: "#7474C1",
                }}
              >
                <KeyRound className="size-4" />
              </div>

              <div>
                <p className="text-sm font-semibold text-foreground">
                  34 permissions
                </p>

                <p className="text-xs text-muted-foreground">
                  Effective access
                </p>
              </div>
            </div>
          </UserPanelRow>
        </UserPanelCard>
      </div>
    </div>
  );
}