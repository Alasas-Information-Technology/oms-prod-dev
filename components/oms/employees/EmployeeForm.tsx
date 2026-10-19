
"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  BriefcaseBusiness,
  Check,
  Save,
  UserRound,
} from "lucide-react";

import { PageBarBreadcrumbs } from "@/components/ui/layouts/page-bar-context";

import {
  createEmployee,
  readEmployees,
  updateEmployee,
  type EmployeeRecord,
  type EmployeeStatus,
} from "./employee-store";

type Tab =
  | "profile"
  | "company"
  | "other"
  | "configuration";

const TABS: Array<{
  id: Tab;
  label: string;
}> = [
  {
    id: "profile",
    label: "Profile",
  },
  {
    id: "company",
    label: "Company Information",
  },
  {
    id: "other",
    label: "Other Information",
  },
  {
    id: "configuration",
    label: "User Configuration",
  },
];

const EMPTY: EmployeeRecord = {
  id: "",
  employeeId: "",
  fullName: "",
  position: "",
  department: "",
  shift: "",
  location: "",
  businessUnit: "",
  plantManager: "",
  plantAdmin: "",
  branchHead: "",
  dateOfJoin: "",
  dateOfBirth: "",
  phone: "",
  email: "",
  vehicleNumber: "",
  status: "ACTIVE",
  outsourced: false,
  otEligible: false,
};

function Row({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2 py-3 sm:grid-cols-[minmax(155px,.65fr)_minmax(0,1.35fr)] sm:items-center sm:gap-6">
      <div>
        <p className="text-sm font-semibold text-[#252d55]">
          {label}

          {required && (
            <span className="text-red-500">
              {" "}*
            </span>
          )}
        </p>

        {hint && (
          <p className="mt-0.5 text-xs text-slate-400">
            {hint}
          </p>
        )}
      </div>

      <div className="min-w-0">
        {children}
      </div>
    </div>
  );
}

const inputClass =
  "h-11 w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#252d55] outline-none transition-all focus:border-blue-400 focus:ring-2 focus:ring-blue-100";

export function EmployeeForm({
  employeeId,
}: {
  employeeId?: string;
}) {
  const router = useRouter();

  const editing = Boolean(employeeId);

  const [loaded, setLoaded] =
    React.useState(!editing);

  const [missing, setMissing] =
    React.useState(false);

  const [tab, setTab] =
    React.useState<Tab>("profile");

  const [draft, setDraft] =
    React.useState<EmployeeRecord>(EMPTY);

  const [error, setError] =
    React.useState("");

  const [saving, setSaving] =
    React.useState(false);

  React.useEffect(() => {
    if (!employeeId) return;

    const record = readEmployees().find(
      (item) => item.id === employeeId
    );

    if (record) {
      setDraft(record);
    } else {
      setMissing(true);
    }

    setLoaded(true);
  }, [employeeId]);

  function set<K extends keyof EmployeeRecord>(
    field: K,
    value: EmployeeRecord[K]
  ) {
    setDraft((prev) => ({
      ...prev,
      [field]: value,
    }));

    if (error) setError("");
  }

  function field(
    key: keyof EmployeeRecord,
    placeholder = "",
    type = "text"
  ) {
    return (
      <input
        className={inputClass}
        type={type}
        value={String(draft[key] ?? "")}
        onChange={(event) =>
          set(key, event.target.value)
        }
        placeholder={placeholder}
      />
    );
  }

  function save(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");

    if (
      !draft.employeeId.trim() ||
      !draft.fullName.trim()
    ) {
      setTab("profile");
      setError(
        "Employee ID and Full Name are required."
      );
      return;
    }

    if (
      !draft.position.trim() ||
      !draft.department.trim()
    ) {
      setTab("company");
      setError(
        "Employee Position and Department are required."
      );
      return;
    }

    if (
      draft.dateOfJoin &&
      draft.dateOfBirth &&
      draft.dateOfBirth > draft.dateOfJoin
    ) {
      setTab("profile");
      setError(
        "Date of birth cannot be later than the date of joining."
      );
      return;
    }

    setSaving(true);

    try {
      const record: EmployeeRecord = {
        ...draft,
        id: editing
          ? draft.id
          : crypto.randomUUID(),
        employeeId: draft.employeeId.trim(),
        fullName: draft.fullName.trim(),
        position: draft.position.trim(),
        department: draft.department.trim(),
        email: draft.email.trim(),
      };

      if (editing) {
        updateEmployee(record);
      } else {
        createEmployee(record);
      }

      router.push(
        `/app/employees/${encodeURIComponent(
          record.id
        )}`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save employee."
      );

      setSaving(false);
    }
  }

  const backUrl = editing
    ? `/app/employees/${encodeURIComponent(
        employeeId!
      )}`
    : "/app/employees";

  return (
    <div className="min-h-full w-full min-w-0 overflow-x-hidden bg-background pb-10">
      <PageBarBreadcrumbs
        crumbs={[
          {
            label: "Employees",
            href: "/app/employees",
          },
          {
            label: editing
              ? "Edit Employee"
              : "New Employee",
            isCurrent: true,
          },
        ]}
      />

      <div className="w-full min-w-0 space-y-5 px-4 py-6 sm:px-6">
        <Link
          href={backUrl}
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-900"
        >
          <ArrowLeft className="size-4" />
          Go Back
        </Link>

        {!loaded ? (
          <p className="text-sm text-slate-500">
            Loading...
          </p>
        ) : missing ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8">
            <p className="font-semibold">
              Employee not found.
            </p>

            <Link
              href="/app/employees"
              className="mt-2 inline-block text-sm text-blue-600"
            >
              Return to Employees
            </Link>
          </div>
        ) : (
          <form
            onSubmit={save}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_5px_0_rgba(30,41,75,.035),0_14px_28px_rgba(30,41,75,.07)]"
          >

            {/* FORM BANNER */}

            <div className="h-20 bg-gradient-to-r from-[#dfe8ff] via-[#f4f2ff] to-[#fff0e3]" />

            <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
              <div className="-mt-12 flex size-16 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-[#e6edff] text-[#34416f] shadow-md">
                <UserRound className="size-7" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs text-slate-500">
                  {editing
                    ? `Employee #${draft.employeeId}`
                    : "New employee registration"}
                </p>

                <h1 className="mt-1 text-xl font-semibold text-[#252d55]">
                  {editing
                    ? `Edit ${
                        draft.fullName || "Employee"
                      }`
                    : "Create New Employee"}
                </h1>

                <p className="mt-1 text-xs text-slate-500">
                  {editing
                    ? "Update the employee profile"
                    : "Enter employee details for the register"}
                </p>
              </div>

              <span className="hidden rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 sm:block">
                <BriefcaseBusiness className="mr-1 inline size-3.5" />
                OMS Personnel
              </span>
            </div>

            {/* FORM TABS */}

            <div
              className="flex min-w-0 gap-1 overflow-x-auto border-b border-slate-100 px-4 sm:px-6"
              role="tablist"
              aria-label="Employee form sections"
            >
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  onClick={() =>
                    setTab(item.id)
                  }
                  className={`shrink-0 border-b-2 px-3 py-4 text-xs font-semibold transition-colors sm:px-4 sm:text-sm ${
                    tab === item.id
                      ? "border-[#4669de] text-[#345bcc]"
                      : "border-transparent text-slate-500 hover:text-[#252d55]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* FORM FIELDS */}

            <div className="mx-auto w-full max-w-[1040px] px-5 py-6 sm:px-8">

              {/* TAB 1 — PROFILE */}

              {tab === "profile" && (
                <section className="space-y-5">
                  <div>
                    <h2 className="text-base font-semibold text-[#252d55]">
                      Basic Information
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      Personal details and employee identification
                    </p>
                  </div>

                  <div className="divide-y divide-slate-100">
                    <Row
                      label="Employee ID"
                      hint="Unique company employee number"
                      required
                    >
                      {field(
                        "employeeId",
                        "e.g. 200113"
                      )}
                    </Row>

                    <Row
                      label="Full Name"
                      hint="Name as recorded by HR"
                      required
                    >
                      {field(
                        "fullName",
                        "Enter full name"
                      )}
                    </Row>

                    <Row label="Date of Birth">
                      {field(
                        "dateOfBirth",
                        "",
                        "date"
                      )}
                    </Row>
                  </div>

                  <div className="border-t border-slate-200 pt-5">
                    <h2 className="text-base font-semibold text-[#252d55]">
                      Contact Information
                    </h2>
                  </div>

                  <div className="divide-y divide-slate-100">
                    <Row label="Email Address">
                      {field(
                        "email",
                        "employee@company.com",
                        "email"
                      )}
                    </Row>

                    <Row label="Phone Number">
                      {field(
                        "phone",
                        "+971 ...",
                        "tel"
                      )}
                    </Row>
                  </div>
                </section>
              )}

              {/* TAB 2 — COMPANY INFORMATION */}

              {tab === "company" && (
                <section className="space-y-5">
                  <div>
                    <h2 className="text-base font-semibold text-[#252d55]">
                      Company Information
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      Organization and reporting structure
                    </p>
                  </div>

                  <div className="divide-y divide-slate-100">
                    <Row label="Business Unit">
                      {field(
                        "businessUnit",
                        "Business unit"
                      )}
                    </Row>

                    <Row
                      label="Department"
                      required
                    >
                      {field(
                        "department",
                        "Department"
                      )}
                    </Row>

                    <Row label="Location">
                      {field(
                        "location",
                        "Work location"
                      )}
                    </Row>

                    <Row
                      label="Employee Position"
                      required
                    >
                      {field(
                        "position",
                        "Position / designation"
                      )}
                    </Row>

                    <Row label="Plant Manager">
                      {field(
                        "plantManager",
                        "Plant Manager"
                      )}
                    </Row>

                    <Row label="Plant Admin">
                      {field(
                        "plantAdmin",
                        "Plant Admin"
                      )}
                    </Row>

                    <Row label="Branch Head">
                      {field(
                        "branchHead",
                        "Branch Head"
                      )}
                    </Row>
                  </div>
                </section>
              )}

              {/* TAB 3 — OTHER INFORMATION */}

              {tab === "other" && (
                <section className="space-y-5">
                  <div>
                    <h2 className="text-base font-semibold text-[#252d55]">
                      Other Information
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      Joining and work assignment details
                    </p>
                  </div>

                  <div className="divide-y divide-slate-100">
                    <Row label="Date of Join">
                      {field(
                        "dateOfJoin",
                        "",
                        "date"
                      )}
                    </Row>

                    <Row
                      label="Shift"
                      hint="Shift timing including break details"
                    >
                      {field(
                        "shift",
                        "e.g. 7 AM - 3 PM"
                      )}
                    </Row>

                    <Row label="Vehicle Number">
                      {field(
                        "vehicleNumber",
                        "Vehicle registration (optional)"
                      )}
                    </Row>
                  </div>
                </section>
              )}

              {/* TAB 4 — USER CONFIGURATION */}

              {tab === "configuration" && (
                <section className="space-y-5">
                  <div>
                    <h2 className="text-base font-semibold text-[#252d55]">
                      Employee Configuration
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      Employment status and eligibility settings
                    </p>
                  </div>

                  <div className="divide-y divide-slate-100">
                    <Row label="Employment Status">
                      <select
                        className={inputClass}
                        value={draft.status}
                        onChange={(e) =>
                          set(
                            "status",
                            e.target.value as EmployeeStatus
                          )
                        }
                      >
                        <option value="ACTIVE">
                          Active
                        </option>

                        <option value="ON_LEAVE">
                          On Leave
                        </option>

                        <option value="INACTIVE">
                          Inactive
                        </option>
                      </select>
                    </Row>

                    <Row
                      label="Outsourced Employee"
                      hint="Whether the employee belongs to an outsourced workforce"
                    >
                      <label className="inline-flex items-center gap-3 text-sm text-[#252d55]">
                        <input
                          type="checkbox"
                          className="size-4 accent-[#34416f]"
                          checked={draft.outsourced}
                          onChange={(e) =>
                            set(
                              "outsourced",
                              e.target.checked
                            )
                          }
                        />

                        {draft.outsourced
                          ? "Yes"
                          : "No"}
                      </label>
                    </Row>

                    <Row
                      label="OT Eligibility"
                      hint="Eligible for overtime calculation"
                    >
                      <label className="inline-flex items-center gap-3 text-sm text-[#252d55]">
                        <input
                          type="checkbox"
                          className="size-4 accent-[#34416f]"
                          checked={draft.otEligible}
                          onChange={(e) =>
                            set(
                              "otEligible",
                              e.target.checked
                            )
                          }
                        />

                        {draft.otEligible
                          ? "Enabled"
                          : "Disabled"}
                      </label>
                    </Row>
                  </div>
                </section>
              )}

              {/* ERROR MESSAGE */}

              {error && (
                <div
                  role="alert"
                  className="mt-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}
            </div>

            {/* FORM FOOTER */}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-8">
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <Check className="size-3.5 text-emerald-600" />
                Changes are saved to this browser only
              </p>

              <div className="flex items-center gap-2">
                <Link
                  href={backUrl}
                  className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-[#252d55]"
                >
                  Cancel
                </Link>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#252d55] px-5 text-xs font-semibold text-white shadow-[0_3px_0_#171d39] disabled:opacity-50"
                >
                  <Save className="size-4" />

                  {saving
                    ? "Saving..."
                    : editing
                      ? "Save Changes"
                      : "Create Employee"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
