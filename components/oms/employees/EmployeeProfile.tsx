
"use client";

import * as React from "react";
import Link from "next/link";

import {
  ArrowLeft,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Clock3,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  UserRound,
  UsersRound,
} from "lucide-react";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

import {
  readEmployees,
  type EmployeeRecord,
} from "./employee-store";

function Detail({
  label,
  value,
}: {
  label: string;
  value?: React.ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <dt className="text-xs font-medium text-slate-500">
        {label}
      </dt>

      <dd className="break-words text-sm font-semibold text-[#252d55]">
        {value || (
          <span className="font-normal text-slate-400">
            Not provided
          </span>
        )}
      </dd>
    </div>
  );
}

function Panel({
  title,
  subtitle,
  icon,
  children,
}: {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_4px_0_rgba(30,41,75,.035),0_12px_24px_rgba(30,41,75,.06)]">
      <div className="flex items-center gap-3 border-b border-slate-100 bg-[#f3f6fd] px-5 py-4">
        <span className="flex size-9 items-center justify-center rounded-xl bg-white text-[#38518b] shadow-sm">
          {icon}
        </span>

        <div>
          <h2 className="text-sm font-semibold text-[#252d55]">
            {title}
          </h2>

          {subtitle && (
            <p className="text-xs text-slate-500">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="p-5">{children}</div>
    </section>
  );
}

function statusText(
  value: EmployeeRecord["status"]
) {
  return value === "ACTIVE"
    ? "Active"
    : value === "ON_LEAVE"
      ? "On Leave"
      : "Inactive";
}

export function EmployeeProfile({
  id,
}: {
  id: string;
}) {
  const [employee, setEmployee] =
    React.useState<EmployeeRecord | undefined>();

  const [loaded, setLoaded] =
    React.useState(false);

  React.useEffect(() => {
    setEmployee(
      readEmployees().find(
        (item) => item.id === id
      )
    );

    setLoaded(true);
  }, [id]);

  return (
    <div className="min-h-full w-full min-w-0 overflow-x-hidden bg-background pb-10">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Employees",
            href: "/app/employees",
          },
          {
            label: "Employee Profile",
            isCurrent: true,
          },
        ]}
      />

      <div className="w-full min-w-0 space-y-5 px-4 py-6 sm:px-6">
        <Link
          href="/app/employees"
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-900"
        >
          <ArrowLeft className="size-4" />
          Back to Employees
        </Link>

        {!loaded ? (
          <p className="rounded-xl bg-white p-8 text-sm text-slate-500">
            Loading employee...
          </p>
        ) : !employee ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8">
            <h1 className="text-lg font-semibold text-[#252d55]">
              Employee not found
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              This employee is not available in
              the browser demo.
            </p>
          </div>
        ) : (
          <>
            {/* PROFILE HEADER */}

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_5px_0_rgba(30,41,75,.035),0_15px_24px_rgba(30,41,75,.08)]">
              <div className="h-24 bg-gradient-to-r from-[#e5ecff] via-[#f6f3ff] to-[#fff0df]" />

              <div className="relative flex flex-wrap items-end gap-4 px-5 pb-5 sm:px-7">
                <div className="-mt-10 flex size-20 shrink-0 items-center justify-center rounded-2xl border-[5px] border-white bg-gradient-to-br from-[#e6edff] to-[#cbd8fa] text-[#34416f] shadow-md">
                  <UserRound className="size-9" />
                </div>

                <div className="min-w-0 flex-1 pb-1">
                  <p className="text-xs font-medium text-slate-500">
                    Employee #{employee.employeeId}
                  </p>

                  <h1 className="mt-1 break-words text-2xl font-semibold tracking-tight text-[#252d55]">
                    {employee.fullName}
                  </h1>

                  <p className="mt-1 text-sm text-slate-500">
                    {employee.position ||
                      "Position not provided"}

                    {employee.department
                      ? ` • ${employee.department}`
                      : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pb-1">
                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                      employee.status === "ACTIVE"
                        ? "bg-emerald-50 text-emerald-700"
                        : employee.status === "ON_LEAVE"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {statusText(employee.status)}
                  </span>

                  <Link
                    href={`/app/employees/${encodeURIComponent(
                      employee.id
                    )}/edit`}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#252d55] px-4 text-sm font-semibold text-white shadow-[0_3px_0_#171d39] transition-transform hover:-translate-y-0.5"
                  >
                    <Pencil className="size-4" />
                    Edit Details
                  </Link>
                </div>
              </div>
            </section>

            {/* EMPLOYEE DETAILS + SIDE PANEL */}

            <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1fr)_290px]">
              <div className="min-w-0 space-y-5">

                {/* BASIC INFORMATION */}

                <Panel
                  title="Basic Information"
                  subtitle="Primary profile and contact details"
                  icon={
                    <UserRound className="size-4" />
                  }
                >
                  <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    <Detail
                      label="Employee ID"
                      value={employee.employeeId}
                    />

                    <Detail
                      label="Employee Position"
                      value={employee.position}
                    />

                    <Detail
                      label="Date of Join"
                      value={employee.dateOfJoin}
                    />

                    <Detail
                      label="Date of Birth"
                      value={employee.dateOfBirth}
                    />

                    <Detail
                      label="Phone Number"
                      value={
                        employee.phone ? (
                          <a
                            className="hover:text-blue-600"
                            href={`tel:${employee.phone}`}
                          >
                            {employee.phone}
                          </a>
                        ) : undefined
                      }
                    />

                    <Detail
                      label="Email Address"
                      value={
                        employee.email ? (
                          <a
                            className="hover:text-blue-600"
                            href={`mailto:${employee.email}`}
                          >
                            {employee.email}
                          </a>
                        ) : undefined
                      }
                    />
                  </dl>
                </Panel>

                {/* BUSINESS UNIT */}

                <Panel
                  title="Business Unit & Location"
                  subtitle="Current organizational placement"
                  icon={
                    <Building2 className="size-4" />
                  }
                >
                  <div className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white text-[#34416f] shadow-sm">
                      <Building2 className="size-5" />
                    </div>

                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold text-[#252d55]">
                        {employee.businessUnit ||
                          "Business unit not assigned"}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {employee.location ||
                          "Location not assigned"}
                      </p>
                    </div>
                  </div>
                </Panel>

                {/* EMPLOYMENT INFORMATION */}

                <Panel
                  title="Employment Information"
                  subtitle="Reporting lines, work schedule and eligibility"
                  icon={
                    <BriefcaseBusiness className="size-4" />
                  }
                >
                  <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    <Detail
                      label="Department"
                      value={employee.department}
                    />

                    <Detail
                      label="Plant Admin"
                      value={employee.plantAdmin}
                    />

                    <Detail
                      label="Plant Manager"
                      value={employee.plantManager}
                    />

                    <Detail
                      label="Branch Head"
                      value={employee.branchHead}
                    />

                    <Detail
                      label="Shift"
                      value={employee.shift}
                    />

                    <Detail
                      label="Vehicle Number"
                      value={employee.vehicleNumber}
                    />

                    <Detail
                      label="Outsourced"
                      value={
                        employee.outsourced
                          ? "Yes"
                          : "No"
                      }
                    />

                    <Detail
                      label="OT Eligibility"
                      value={
                        employee.otEligible
                          ? "Enabled"
                          : "Disabled"
                      }
                    />

                    <Detail
                      label="Employment Status"
                      value={statusText(
                        employee.status
                      )}
                    />
                  </dl>
                </Panel>
              </div>

              {/* PROFILE SIDEBAR */}

              <aside className="min-w-0 space-y-5">
                <Panel
                  title="Quick Summary"
                  icon={
                    <ShieldCheck className="size-4" />
                  }
                >
                  <div className="space-y-4 text-sm">
                    <div className="flex items-center gap-2 text-slate-600">
                      <MapPin className="size-4 text-[#6980b6]" />
                      <span className="truncate">
                        {employee.location ||
                          "No location"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-slate-600">
                      <CalendarDays className="size-4 text-[#6980b6]" />
                      <span>
                        {employee.dateOfJoin ||
                          "No join date"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-slate-600">
                      <Clock3 className="size-4 shrink-0 text-[#6980b6]" />
                      <span className="break-words">
                        {employee.shift ||
                          "No shift"}
                      </span>
                    </div>

                    {employee.email && (
                      <div className="flex min-w-0 items-center gap-2 text-slate-600">
                        <Mail className="size-4 shrink-0 text-[#6980b6]" />
                        <span className="truncate">
                          {employee.email}
                        </span>
                      </div>
                    )}

                    {employee.phone && (
                      <div className="flex items-center gap-2 text-slate-600">
                        <Phone className="size-4 text-[#6980b6]" />
                        <span>{employee.phone}</span>
                      </div>
                    )}
                  </div>
                </Panel>

                {/* USER ACTIVITY */}

                <Panel
                  title="User Activity"
                  subtitle="Activity / attendance integration"
                  icon={
                    <UsersRound className="size-4" />
                  }
                >
                  <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-7 text-center">
                    <CalendarDays className="size-7 text-slate-300" />

                    <p className="text-sm font-semibold text-[#252d55]">
                      No activity data connected
                    </p>

                    <p className="text-xs leading-relaxed text-slate-500">
                      The attendance calendar will
                      appear when the employee
                      activity API is available.
                    </p>
                  </div>
                </Panel>
              </aside>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
