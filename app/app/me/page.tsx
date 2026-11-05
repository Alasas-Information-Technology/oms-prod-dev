
"use client";

import Link from "next/link";

import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileText,
  Inbox,
  RefreshCw,
  ShieldCheck,
  UserRound,
  UsersRound,
  AlertCircle,
  type LucideIcon,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

import {
  useEssNavigation,
} from "@/components/oms/self-service/EssNavigationContext";

import {
  useSelfHomeContributors,
  type HomeResource,
} from "@/hooks/useSelfHomeContributors";

function ResourceValue<T>({
  resource,
  value,
  emptyLabel = "Not connected",
}: {
  resource: HomeResource<T>;
  value: (data: T) => string;
  emptyLabel?: string;
}) {
  if (resource.status === "loading") {
    return (
      <div className="h-9 w-20 animate-pulse rounded-md bg-slate-100" />
    );
  }

  if (resource.status === "ready") {
    return (
      <p className="text-3xl font-bold tracking-tight text-slate-900">
        {value(resource.data)}
      </p>
    );
  }

  const message =
    resource.status === "forbidden"
      ? "Not available"
      : resource.status === "error"
        ? "Unable to load"
        : emptyLabel;

  return (
    <p className="text-sm font-semibold text-slate-500">
      {message}
    </p>
  );
}

function StatCard({
  title,
  description,
  icon: Icon,
  children,
  href,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  children: React.ReactNode;
  href?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-600">
            {title}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {description}
          </p>
        </div>

        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
          <Icon className="size-5" />
        </div>
      </div>

      <div className="mt-5">{children}</div>

      {href && (
        <Link
          href={href}
          className="mt-4 inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900"
        >
          View details
          <ArrowRight className="size-3.5" />
        </Link>
      )}
    </div>
  );
}

function Section({
  title,
  subtitle,
  children,
  action,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            {title}
          </h2>

          {subtitle && (
            <p className="mt-1 text-xs text-slate-500">
              {subtitle}
            </p>
          )}
        </div>

        {action}
      </div>

      <div className="p-5">{children}</div>
    </section>
  );
}

const QUICK_ICONS: Record<
  string,
  LucideIcon
> = {
  ESS_PROFILE: UserRound,
  ESS_TEAM: UsersRound,
  ESS_SECURITY: ShieldCheck,
  ESS_APPROVALS: Inbox,
};

export default function EmployeeHomePage() {
  const { user } = useAuth();

  const {
    status: navigationStatus,
    items: navigationItems,
  } = useEssNavigation();

  const canShowApprovals =
    navigationItems.some(
      (item) => item.code === "ESS_APPROVALS",
    );

  const dashboard =
    useSelfHomeContributors(
      canShowApprovals,
    );

  const {
    profile,
    team,
    requests,
    approvals,
    tasks,
    refresh,
  } = dashboard;

  const userName =
    profile.status === "ready"
      ? profile.data.employee.fullName
      : user?.fullName ?? "";

  const firstName =
    userName.trim().split(/\s+/)[0] ||
    "there";

  const profileAvailable =
    navigationItems.some(
      (item) => item.code === "ESS_PROFILE",
    );

  const teamAvailable =
    navigationItems.some(
      (item) => item.code === "ESS_TEAM",
    );

  const quickLinks =
    navigationItems.filter(
      (item) =>
        item.code in QUICK_ICONS,
    );

  const manager =
    team.status === "ready"
      ? team.data.manager
      : null;

  const department =
    team.status === "ready"
      ? team.data.department.name
      : null;

  return (
    <div className="space-y-5">
      {/* WELCOME */}
      <section className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 via-white to-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Employee Self-Service
            </p>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              Welcome, {firstName}{" "}
              <span aria-hidden="true">
                👋
              </span>
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
              View your information, manage
              your personal details and keep
              track of your available services.
            </p>

            {profile.status === "ready" && (
              <p className="mt-3 text-xs font-medium text-slate-500">
                Employee Code:{" "}
                {
                  profile.data.employee
                    .employeeCode
                }
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={refresh}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <RefreshCw className="size-4" />
            Refresh
          </button>
        </div>
      </section>

      {/* LIVE OVERVIEW */}
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            At a glance
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Information from your available
            OMS services.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Profile To Do"
            description="Missing editable contact details"
            icon={ClipboardList}
            href={
              profileAvailable
                ? "/app/me/profile"
                : undefined
            }
          >
            <ResourceValue
              resource={profile}
              value={() =>
                tasks.length.toLocaleString(
                  "en-AE",
                )
              }
            />
          </StatCard>

          <StatCard
            title="Direct Reports"
            description="Employees reporting to you"
            icon={UsersRound}
            href={
              teamAvailable
                ? "/app/me/team"
                : undefined
            }
          >
            <ResourceValue
              resource={team}
              value={(data) =>
                data.directReports.total.toLocaleString(
                  "en-AE",
                )
              }
            />
          </StatCard>

          <StatCard
            title="My Requests"
            description="Pending requests"
            icon={ClipboardList}
          >
            <ResourceValue
              resource={requests}
              value={(number) =>
                number.toLocaleString(
                  "en-AE",
                )
              }
            />
          </StatCard>

          {canShowApprovals && (
            <StatCard
              title="My Approvals"
              description="Awaiting your action"
              icon={Inbox}
              href="/app/approvals"
            >
              <ResourceValue
                resource={approvals}
                value={(data) =>
                  data.pending.toLocaleString(
                    "en-AE",
                  )
                }
              />
            </StatCard>
          )}
        </div>
      </section>

      {/* TODO AND MANAGER */}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Section
          title="To Do"
          subtitle="Contact details you can complete"
          action={
            profileAvailable ? (
              <Link
                href="/app/me/profile"
                className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-blue-700"
              >
                My Profile
                <ArrowRight className="size-3.5" />
              </Link>
            ) : undefined
          }
        >
          {profile.status === "loading" ? (
            <div className="space-y-3">
              {[0, 1, 2].map((index) => (
                <div
                  key={index}
                  className="h-14 animate-pulse rounded-lg bg-slate-100"
                />
              ))}
            </div>
          ) : profile.status !== "ready" ? (
            <div className="flex items-start gap-3 text-sm text-slate-500">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              Profile tasks are not available
              right now.
            </div>
          ) : tasks.length === 0 ? (
            <div className="flex items-center gap-3 rounded-lg bg-emerald-50 p-4">
              <CheckCircle2 className="size-5 shrink-0 text-emerald-600" />

              <div>
                <p className="text-sm font-semibold text-emerald-800">
                  No contact tasks found
                </p>

                <p className="mt-1 text-xs text-emerald-700">
                  There are no missing editable
                  contact fields in this checklist.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {tasks.map((task) => (
                <Link
                  key={task.id}
                  href={task.href}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 transition hover:border-blue-200 hover:bg-blue-50/30"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800">
                      {task.title}
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      {task.description}
                    </p>
                  </div>

                  <ArrowRight className="size-4 shrink-0 text-blue-600" />
                </Link>
              ))}
            </div>
          )}
        </Section>

        <Section
          title="My Reporting Structure"
          subtitle="Your manager and department"
          action={
            teamAvailable ? (
              <Link
                href="/app/me/team"
                className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-blue-700"
              >
                My Team
                <ArrowRight className="size-3.5" />
              </Link>
            ) : undefined
          }
        >
          {team.status === "loading" ? (
            <div className="h-24 animate-pulse rounded-lg bg-slate-100" />
          ) : team.status !== "ready" ? (
            <p className="text-sm text-slate-500">
              Reporting information is currently
              unavailable.
            </p>
          ) : (
            <div className="space-y-4">
              {manager ? (
                <div className="flex items-center gap-3">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm font-bold text-blue-700">
                    {manager.initials}
                  </div>

                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {manager.name}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {manager.designation ||
                        "Reporting Manager"}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  No reporting manager assigned.
                </p>
              )}

              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold text-slate-500">
                  Department
                </p>

                <p className="mt-1 text-sm font-bold text-slate-800">
                  {department ||
                    "Not assigned"}
                </p>
              </div>
            </div>
          )}
        </Section>
      </div>

      {/* COMING SOON */}
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            More Services
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            These modules are being completed
            by the respective development teams.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Link
            href="/app/me/documents"
            className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-200"
          >
            <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <FileText className="size-5" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900">
                My Documents
              </p>

              <p className="mt-1 text-xs font-semibold text-amber-700">
                Working on it
              </p>
            </div>

            <ArrowRight className="size-4 text-slate-400" />
          </Link>

          <Link
            href="/app/me/leave"
            className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-200"
          >
            <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <CalendarDays className="size-5" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900">
                My Leave
              </p>

              <p className="mt-1 text-xs font-semibold text-amber-700">
                Working on it
              </p>
            </div>

            <ArrowRight className="size-4 text-slate-400" />
          </Link>
        </div>
      </section>

      {/* DYNAMIC QUICK ACCESS */}
      <Section
        title="Quick Access"
        subtitle="Services available to your account"
      >
        {navigationStatus === "loading" ? (
          <p className="text-sm text-slate-500">
            Loading your services...
          </p>
        ) : quickLinks.length === 0 ? (
          <p className="text-sm text-slate-500">
            No additional services are
            configured for your account.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {quickLinks.map((item) => {
              const Icon =
                QUICK_ICONS[item.code];

              return (
                <Link
                  key={item.code}
                  href={item.href}
                  className="flex min-h-20 items-center gap-3 rounded-lg border border-slate-200 p-3 transition hover:border-blue-200 hover:bg-blue-50/30"
                >
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                    <Icon className="size-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-800">
                      {item.label}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Open
                    </p>
                  </div>

                  <ArrowRight className="size-4 shrink-0 text-slate-400" />
                </Link>
              );
            })}
          </div>
        )}
      </Section>
    </div>
  );
}
