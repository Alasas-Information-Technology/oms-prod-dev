
"use client";

import * as React from "react";
import {
  Activity,
  BriefcaseBusiness,
  Building2,
  CreditCard,
  FileText,
  FolderOpen,
  History,
  House,
  Mail,
  MapPin,
  Phone,
  UserRound,
  UsersRound,
} from "lucide-react";

import type {
  EmployeeProfile as EmployeeProfileData,
} from "@/lib/api/employees";

export type EmployeeProfileTab =
  | "overview"
  | "personal"
  | "career"
  | "family"
  | "documents"
  | "benefits"
  | "assignment"
  | "activity"
  | "history";

const NAV_ITEMS = [
  { key: "overview", label: "Overview", icon: House },
  { key: "personal", label: "Personal Information", icon: UserRound },
  { key: "career", label: "Career & Records", icon: BriefcaseBusiness },
  { key: "family", label: "Family & Sponsorship", icon: UsersRound },
  { key: "documents", label: "Documents", icon: FileText },
  { key: "benefits", label: "Benefits & Assets", icon: CreditCard },
  { key: "assignment", label: "Job & Assignment", icon: Building2 },
  { key: "activity", label: "Activity", icon: Activity },
  { key: "history", label: "History", icon: History },
] as const;

export const employeeValue = (value: unknown): string => {
  if (value && typeof value === "object") {
    if (
      "restricted" in value &&
      value.restricted === true
    ) {
      return "Restricted";
    }
    return "Not provided";
  }

  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "Not provided";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  return String(value);
};

export function EmployeeProfileCard({
  profile,
  activeTab,
  onTabChange,
}: {
  profile: EmployeeProfileData;
  activeTab: EmployeeProfileTab;
  onTabChange: (tab: EmployeeProfileTab) => void;
}) {
  const e = profile.employee;
  const f = profile.extras.fields;

  const name =
    employeeValue(e.fullName) !== "Not provided"
      ? employeeValue(e.fullName)
      : [
          e.firstName,
          e.middleName,
          e.lastName,
        ]
          .filter(Boolean)
          .join(" ") || "Employee";

  const initials =
    [e.firstName, e.lastName]
      .map((part) =>
        String(part ?? "").trim().slice(0, 1)
      )
      .join("")
      .toUpperCase() || "EM";

  const status = String(
    e.status ?? "INACTIVE"
  ).toUpperCase();

  const isActive = status === "ACTIVE";
  const isLeave = status === "ON_LEAVE";

  const statusLabel = isLeave
    ? "On Leave"
    : isActive
      ? "Active"
      : "Inactive";

  const statusStyle = isLeave
    ? "border-amber-200/70 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:border-amber-700/50 dark:text-amber-400"
    : isActive
      ? "border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-700/50 dark:text-emerald-400"
      : "border-rose-200/70 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:border-rose-700/50 dark:text-rose-400";

  const statusDot = isLeave
    ? "bg-amber-500"
    : isActive
      ? "bg-emerald-500"
      : "bg-rose-500";

  const email = employeeValue(f.workEmail);
  const phone = employeeValue(f.mobile);
  const department = employeeValue(f.department);
  const location = employeeValue(f.location);

  const navRefs = React.useRef<
    Array<HTMLButtonElement | null>
  >([]);

  const isArchived = Boolean(
    profile.archivedOn ||
      (e as Record<string, unknown>).archivedOn
  );

  return (
    <aside className="min-w-0 overflow-hidden rounded-xl border border-border/60 bg-card shadow-md min-[1100px]:sticky min-[1100px]:top-6">
      {/* PROFILE HERO */}
      <div className="relative">
        {/* Gradient cover */}
        <div className="h-[108px] bg-gradient-to-br from-[#252d55] via-[#3a4580] to-[#5b6abf]" />

        {/* Subtle pattern overlay */}
        <div
          className="absolute inset-0 h-[108px] opacity-10"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 50%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1px, transparent 1px)",
            backgroundSize: "30px 30px",
          }}
        />

        {/* Avatar */}
        <div className="absolute inset-x-0 top-[60px] flex justify-center">
          <div className="relative flex size-[88px] items-center justify-center rounded-full border-[3px] border-card bg-gradient-to-br from-[#e9eaf0] to-[#d0d3e8] text-[30px] font-bold tracking-tight text-[#252d55] shadow-lg">
            {initials}
            {/* Status dot */}
            <span
              className={`absolute bottom-0.5 right-0.5 size-[18px] rounded-full border-[2.5px] border-card ${statusDot} shadow-sm`}
            />
          </div>
        </div>
      </div>

      {/* EMPLOYEE IDENTITY */}
      <div className="border-b border-border/50 px-5 pb-5 pt-[58px] text-center">
        <h1 className="break-words text-[21px] font-bold tracking-tight text-foreground leading-tight">
          {name}
        </h1>

        <p className="mt-0.5 text-xs font-medium text-muted-foreground/70 tracking-wide">
          {employeeValue(e.employeeId)}
        </p>

        <p
          className="mt-1 truncate text-sm font-medium text-muted-foreground"
          title={employeeValue(f.position)}
        >
          {employeeValue(f.position)}
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${statusStyle}`}
          >
            <span
              className={`size-1.5 rounded-full ${statusDot} opacity-80`}
            />
            {statusLabel}
          </span>

          {(profile.version !== undefined || (e as Record<string, unknown>).currentVersionNo !== undefined) && (
            <span className="inline-flex items-center rounded-full border border-blue-200/70 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 tracking-wide dark:bg-blue-950/40 dark:border-blue-700/50 dark:text-blue-400">
              v{String(profile.version ?? (e as Record<string, unknown>).currentVersionNo ?? 1)}
            </span>
          )}

          {(profile.archivedOn || (e as Record<string, unknown>).archivedOn) && (
            <span className="inline-flex items-center rounded-full border border-rose-200/70 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 dark:bg-rose-950/40 dark:border-rose-700/50 dark:text-rose-400">
              Archived
            </span>
          )}
        </div>
      </div>

      {/* PROFILE NAVIGATION */}
      <nav
        aria-label="Employee profile sections"
        className="flex overflow-x-auto border-b border-border/50 min-[1100px]:flex-col min-[1100px]:overflow-x-visible min-[1100px]:py-1.5"
      >
        {NAV_ITEMS.map((item, index) => {
          const Icon = item.icon;
          const selected = activeTab === item.key;

          return (
            <button
              key={item.key}
              ref={(node) => {
                navRefs.current[index] = node;
              }}
              type="button"
              aria-current={
                selected ? "page" : undefined
              }
              onClick={() =>
                onTabChange(item.key)
              }
              onKeyDown={(event) => {
                if (
                  ![
                    "ArrowDown",
                    "ArrowUp",
                    "Home",
                    "End",
                  ].includes(event.key)
                ) {
                  return;
                }

                event.preventDefault();

                const next =
                  event.key === "Home"
                    ? 0
                    : event.key === "End"
                      ? NAV_ITEMS.length - 1
                      : (
                          index +
                          (
                            event.key === "ArrowDown"
                              ? 1
                              : -1
                          ) +
                          NAV_ITEMS.length
                        ) % NAV_ITEMS.length;

                navRefs.current[next]?.focus();
              }}
              className={`relative flex h-10 shrink-0 items-center gap-2.5 whitespace-nowrap px-4 text-left text-[13px] font-medium transition-all hover:bg-muted/50 min-[1100px]:mx-2 min-[1100px]:rounded-md min-[1100px]:w-[calc(100%-1rem)] ${
                selected
                  ? "bg-primary/8 text-primary font-semibold min-[1100px]:bg-primary/10"
                  : "text-muted-foreground"
              }`}
            >
              {selected && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary min-[1100px]:bottom-auto min-[1100px]:left-0 min-[1100px]:right-auto min-[1100px]:top-0 min-[1100px]:h-full min-[1100px]:w-[3px] min-[1100px]:rounded-r-full" />
              )}

              <span
                className={`flex size-6 shrink-0 items-center justify-center rounded-md transition-colors ${
                  selected
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground/60"
                }`}
              >
                <Icon
                  className="size-3.5"
                  aria-hidden="true"
                />
              </span>

              {item.label}
            </button>
          );
        })}
      </nav>

      {/* EMPLOYEE QUICK DETAILS */}
      <div className="grid gap-3 px-5 py-5 text-sm sm:grid-cols-2 min-[1100px]:grid-cols-1">
        {[
          {
            icon: Mail,
            label: "Email",
            value: email,
          },
          {
            icon: Phone,
            label: "Phone",
            value: phone,
          },
          {
            icon: FolderOpen,
            label: "Department",
            value: department,
          },
          {
            icon: MapPin,
            label: "Location",
            value: location,
          },
        ].map(
          ({
            icon: Icon,
            label,
            value,
          }) => (
            <div
              key={label}
              className="flex min-w-0 items-start gap-3 rounded-lg bg-muted/30 px-3 py-2.5"
            >
              <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-background border border-border/50 shadow-xs">
                <Icon
                  className="size-3.5 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-muted-foreground/70 uppercase tracking-wide">
                  {label}
                </p>

                <p className="break-words text-sm font-semibold text-foreground leading-snug">
                  {value}
                </p>
              </div>
            </div>
          )
        )}
      </div>
    </aside>
  );
}
