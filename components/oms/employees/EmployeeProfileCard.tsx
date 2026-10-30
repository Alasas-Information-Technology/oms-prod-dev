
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
    ? "border-amber-200 bg-amber-50 text-amber-700"
    : isActive
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : "border-rose-200 bg-rose-50 text-rose-700";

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
    <aside className="min-w-0 overflow-hidden rounded-md border border-border/70 bg-card shadow-sm min-[1100px]:sticky min-[1100px]:top-6">
      {/* PROFILE HEADER */}

      <div className="relative">
        <div className="h-[120px] bg-surface-2" />

        <div className="absolute inset-x-0 top-[72px] flex justify-center">
          <div className="relative flex size-24 items-center justify-center rounded-full border-4 border-card bg-[#e9eaf0] text-3xl font-bold text-[#252d55] shadow-sm">
            {initials}

            <span
              className={`absolute bottom-1 right-1 size-4 rounded-full border-2 border-white ${statusDot}`}
            />
          </div>
        </div>
      </div>

      {/* EMPLOYEE IDENTITY */}

      <div className="border-b border-border/50 px-5 pb-5 pt-[60px] text-center">
        <h1 className="break-words text-[22px] font-semibold tracking-tight text-foreground">
          {name}
        </h1>

        <p className="mt-1 text-sm text-muted-foreground">
          {employeeValue(e.employeeId)}
        </p>

        <p
          className="mt-1 truncate text-sm text-muted-foreground"
          title={employeeValue(f.position)}
        >
          {employeeValue(f.position)}
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span
            className={`inline-flex items-center gap-2 rounded-md border px-3 py-1 text-sm font-medium ${statusStyle}`}
          >
            <span
              className={`size-2 rounded-full ${statusDot}`}
            />
            {statusLabel}
          </span>

          {(profile.version !== undefined ||
            (e as Record<string, unknown>).currentVersionNo !== undefined) && (
            <span className="inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
              v{String(profile.version ?? (e as Record<string, unknown>).currentVersionNo ?? 1)}
            </span>
          )}

          {isArchived && (
            <span className="inline-flex items-center rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
              Archived
            </span>
          )}
        </div>
      </div>

      {/* PROFILE NAVIGATION */}

      <nav
        aria-label="Employee profile sections"
        className="flex overflow-x-auto border-b border-border/50 min-[1100px]:flex-col min-[1100px]:overflow-x-visible"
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
              className={`relative flex h-11 shrink-0 items-center gap-3 whitespace-nowrap px-5 text-left text-sm transition-colors hover:bg-muted/50 min-[1100px]:w-full ${
                selected
                  ? "bg-primary/5 font-semibold text-primary"
                  : "font-medium text-muted-foreground"
              }`}
            >
              {selected && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary min-[1100px]:bottom-0 min-[1100px]:right-auto min-[1100px]:top-0 min-[1100px]:h-auto min-[1100px]:w-0.5" />
              )}

              <Icon
                className="size-4 shrink-0"
                aria-hidden="true"
              />

              {item.label}
            </button>
          );
        })}
      </nav>

      {/* EMPLOYEE QUICK DETAILS */}

      <div className="grid gap-4 px-6 py-6 text-sm sm:grid-cols-2 min-[1100px]:grid-cols-1">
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
              className="flex min-w-0 gap-3"
            >
              <Icon
                className="mt-1 size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />

              <div className="min-w-0">
                <p className="text-muted-foreground">
                  {label}
                </p>

                <p className="break-words font-medium text-foreground">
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
