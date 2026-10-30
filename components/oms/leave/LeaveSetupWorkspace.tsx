
"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Plus,
  RefreshCw,
  Settings2,
  Trash2,
  Pencil,
} from "lucide-react";

import { PageBarBreadcrumbs } from
  "@/components/ui/layouts/page-bar-context";

import {
  createLeavePlan,
  deleteLeavePlan,
  getLeavePlans,
  getLeaveTypes,
  updateLeavePlan,
  type LeavePlan,
  type LeavePlanInput,
  type LeaveType,
} from "@/lib/api/leave-management";

type Tab =
  | "types"
  | "plans"
  | "eligibility"
  | "schedules"
  | "holidays";

const tabs: Array<{ id: Tab; label: string }> = [
  { id: "types", label: "Leave Types" },
  { id: "plans", label: "Leave Plans" },
  { id: "eligibility", label: "Eligibility & Enrollment" },
  { id: "schedules", label: "Work Schedules" },
  { id: "holidays", label: "Holiday Calendars" },
];

type PlanForm = {
  leaveTypeId: string;
  planType: string;
  entitlementUnit: "DAYS" | "HOURS";
  annualEntitlement: string;
  accrualFrequency: string;
  accrualRate: string;
  carryforwardLimit: string;
  waitingPeriodDays: string;
  advanceNoticeDays: string;
  allowHalfDay: boolean;
  excludeNonWorkingDays: boolean;
  excludePublicHolidays: boolean;
  requiresDocument: boolean;
};

const initialForm: PlanForm = {
  leaveTypeId: "",
  planType: "GRADE",
  entitlementUnit: "DAYS",
  annualEntitlement: "",
  accrualFrequency: "MONTHLY",
  accrualRate: "",
  carryforwardLimit: "",
  waitingPeriodDays: "0",
  advanceNoticeDays: "0",
  allowHalfDay: true,
  excludeNonWorkingDays: true,
  excludePublicHolidays: true,
  requiresDocument: false,
};

const inputClass =
  "h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#252d55]";

function toForm(plan: LeavePlan): PlanForm {
  return {
    leaveTypeId: plan.leaveTypeId,
    planType: plan.planType,
    entitlementUnit: plan.entitlementUnit,
    annualEntitlement: String(
      plan.annualEntitlement ?? ""
    ),
    accrualFrequency: plan.accrualFrequency ?? "",
    accrualRate: String(plan.accrualRate ?? ""),
    carryforwardLimit: String(
      plan.carryforwardLimit ?? ""
    ),
    waitingPeriodDays: String(plan.waitingPeriodDays),
    advanceNoticeDays: String(plan.advanceNoticeDays),
    allowHalfDay: plan.allowHalfDay,
    excludeNonWorkingDays: plan.excludeNonWorkingDays,
    excludePublicHolidays: plan.excludePublicHolidays,
    requiresDocument: plan.requiresDocument,
  };
}

function toPayload(form: PlanForm): LeavePlanInput {
  const decimal = (value: string) =>
    value.trim() === "" ? null : Number(value);

  const result: LeavePlanInput = {
    leaveTypeId: form.leaveTypeId,
    planType: form.planType.trim(),
    entitlementUnit: form.entitlementUnit,
    annualEntitlement: decimal(form.annualEntitlement),
    accrualFrequency: form.accrualFrequency.trim() || null,
    accrualRate: decimal(form.accrualRate),
    carryforwardLimit: decimal(form.carryforwardLimit),
    waitingPeriodDays: Number(form.waitingPeriodDays),
    advanceNoticeDays: Number(form.advanceNoticeDays),
    allowHalfDay: form.allowHalfDay,
    excludeNonWorkingDays: form.excludeNonWorkingDays,
    excludePublicHolidays: form.excludePublicHolidays,
    requiresDocument: form.requiresDocument,
  };

  for (const [key, value] of Object.entries(result)) {
    if (typeof value === "number" && !Number.isFinite(value)) {
      throw new Error(`${key} must be a valid number.`);
    }
  }

  if (!result.leaveTypeId || !result.planType) {
    throw new Error("Leave Type and Plan Type are required.");
  }

  if (
    result.annualEntitlement !== null &&
    result.annualEntitlement !== undefined &&
    result.annualEntitlement < 0
  ) {
    throw new Error("Annual entitlement cannot be negative.");
  }

  return result;
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-slate-600">
        {label}
      </span>
      {children}
    </label>
  );
}

export function LeaveSetupWorkspace() {
  const [tab, setTab] = React.useState<Tab>("types");
  const [types, setTypes] = React.useState<LeaveType[]>([]);
  const [plans, setPlans] = React.useState<LeavePlan[]>([]);
  const [typesError, setTypesError] = React.useState("");
  const [plansError, setPlansError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [editing, setEditing] = React.useState<string | null>(null);
  const [form, setForm] = React.useState<PlanForm>(initialForm);
  const [formOpen, setFormOpen] = React.useState(false);
  const [formError, setFormError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  const load = React.useCallback(async () => {
    setBusy(true);
    setTypesError("");
    setPlansError("");

    const [typeResult, planResult] = await Promise.allSettled([
      getLeaveTypes(),
      getLeavePlans(),
    ]);

    if (typeResult.status === "fulfilled") {
      setTypes(typeResult.value);
    } else {
      setTypes([]);
      setTypesError(
        typeResult.reason instanceof Error
          ? typeResult.reason.message
          : "Leave Types could not be loaded."
      );
    }

    if (planResult.status === "fulfilled") {
      setPlans(planResult.value);
    } else {
      setPlans([]);
      setPlansError(
        planResult.reason instanceof Error
          ? planResult.reason.message
          : "Leave Plans could not be loaded."
      );
    }

    setBusy(false);
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const update = <K extends keyof PlanForm>(
    key: K,
    value: PlanForm[K]
  ) => {
    setForm(current => ({ ...current, [key]: value }));
  };

  function openCreate() {
    setEditing(null);
    setForm(initialForm);
    setFormError("");
    setFormOpen(true);
  }

  function openEdit(plan: LeavePlan) {
    setEditing(plan.leavePlanId);
    setForm(toForm(plan));
    setFormError("");
    setFormOpen(true);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();

    try {
      const payload = toPayload(form);

      setSaving(true);
      setFormError("");

      if (editing) {
        await updateLeavePlan(editing, payload);
      } else {
        await createLeavePlan(payload);
      }

      setFormOpen(false);
      setNotice(
        editing
          ? "Leave Plan updated successfully."
          : "Leave Plan created successfully."
      );
      await load();
    } catch (cause) {
      setFormError(
        cause instanceof Error
          ? cause.message
          : "Could not save the Leave Plan."
      );
    } finally {
      setSaving(false);
    }
  }

  async function remove(plan: LeavePlan) {
    if (
      !window.confirm(
        "Soft-delete this Leave Plan? Check that it is not assigned to employees before continuing."
      )
    ) {
      return;
    }

    setSaving(true);
    setNotice("");
    setPlansError("");

    try {
      await deleteLeavePlan(plan.leavePlanId);
      setNotice("Leave Plan soft-deleted.");
      await load();
    } catch (cause) {
      setPlansError(
        cause instanceof Error
          ? cause.message
          : "Could not delete Leave Plan."
      );
    } finally {
      setSaving(false);
    }
  }

  const typeName = (id: string) =>
    types.find(t => t.leaveTypeId === id)?.leaveTypeName ??
    id;

  return (
    <div className="min-h-full bg-[#fafafa] pb-10">
      <PageBarBreadcrumbs
        crumbs={[
          { label: "Leave", href: "/app/leave" },
          { label: "Leave Setup", isCurrent: true },
        ]}
      />

      <div className="mx-auto max-w-[1500px] space-y-6 px-5 py-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/app/leave"
              className="mb-2 inline-flex items-center gap-2 text-sm text-slate-500"
            >
              <ArrowLeft className="size-4" />
              Back to Leave
            </Link>
            <h1 className="flex items-center gap-3 text-2xl font-bold text-[#252d55]">
              <Settings2 className="size-6" />
              Leave Setup
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Configure master data and leave policies for DIEZ OMS.
            </p>
          </div>

          <button
            type="button"
            disabled={busy || saving}
            onClick={() => void load()}
            className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm"
          >
            <RefreshCw className="size-4" />
            Refresh
          </button>
        </header>

        {notice && (
          <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
            {notice}
          </p>
        )}

        <div className="flex flex-wrap gap-2 border-b pb-4">
          {tabs.map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg px-4 py-2 text-sm font-medium ${
                tab === item.id
                  ? "bg-[#252d55] text-white"
                  : "border bg-white text-slate-600"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === "types" && (
          <section className="rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold">Leave Types</h2>
            <p className="mt-1 text-sm text-slate-500">
              Read-only master data from masters.tbl_Leave_Type.
              Type creation and editing require the corrected master API.
            </p>

            {typesError && (
              <p role="alert" className="mt-4 text-sm text-red-600">
                {typesError}
              </p>
            )}

            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-slate-50 text-slate-600">
                  <tr>
                    <th className="p-3">Code</th>
                    <th className="p-3">Leave Type</th>
                    <th className="p-3">Description</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {types.map(type => (
                    <tr key={type.leaveTypeId} className="border-b">
                      <td className="p-3 font-mono">{type.leaveTypeCode}</td>
                      <td className="p-3 font-medium">{type.leaveTypeName}</td>
                      <td className="p-3">{type.description ?? "—"}</td>
                      <td className="p-3">
                        {type.isActive === null
                          ? "—"
                          : type.isActive
                            ? "Active"
                            : "Inactive"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!busy && !typesError && types.length === 0 && (
                <p className="p-6 text-center text-sm text-slate-500">
                  No Leave Types found.
                </p>
              )}
            </div>
          </section>
        )}

        {tab === "plans" && (
          <section className="rounded-xl border bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Leave Plans</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Create and manage plans through the live NestJS API.
                </p>
              </div>

              <button
                type="button"
                onClick={openCreate}
                disabled={busy || saving || types.length === 0}
                className="flex items-center gap-2 rounded-lg bg-[#252d55] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                <Plus className="size-4" />
                Add Leave Plan
              </button>
            </div>

            {plansError && (
              <p role="alert" className="mt-4 text-sm text-red-600">
                {plansError}
              </p>
            )}

            <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {plans.map(plan => (
                <article key={plan.leavePlanId} className="rounded-xl border p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        {plan.planType}
                      </p>
                      <h3 className="mt-1 font-semibold text-[#252d55]">
                        {typeName(plan.leaveTypeId)}
                      </h3>
                    </div>
                    <CalendarDays className="size-5 text-slate-400" />
                  </div>

                  <dl className="mt-4 space-y-2 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Entitlement</dt>
                      <dd>{plan.annualEntitlement ?? "—"} {plan.entitlementUnit}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Accrual</dt>
                      <dd>{plan.accrualFrequency ?? "—"}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Accrual rate</dt>
                      <dd>{plan.accrualRate ?? "—"}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Carryforward</dt>
                      <dd>{plan.carryforwardLimit ?? "—"}</dd>
                    </div>
                  </dl>

                  <div className="mt-5 flex justify-end gap-2 border-t pt-4">
                    <button
                      type="button"
                      onClick={() => openEdit(plan)}
                      className="flex items-center gap-1 rounded-md border px-3 py-2 text-sm"
                    >
                      <Pencil className="size-4" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void remove(plan)}
                      className="flex items-center gap-1 rounded-md border border-red-200 px-3 py-2 text-sm text-red-600"
                    >
                      <Trash2 className="size-4" />
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {!busy && !plansError && plans.length === 0 && (
              <p className="py-10 text-center text-sm text-slate-500">
                No Leave Plans configured.
              </p>
            )}
          </section>
        )}

        {["eligibility", "schedules", "holidays"].includes(tab) && (
          <section className="rounded-xl border bg-white p-10 text-center">
            <Settings2 className="mx-auto size-9 text-slate-400" />
            <h2 className="mt-3 text-lg font-semibold">
              {tabs.find(t => t.id === tab)?.label}
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-500">
              The database tables already exist, but the uploaded backend does
              not expose this configuration as a verified API. This screen
              will be enabled after its NestJS service is implemented against
              the existing schema.
            </p>
          </section>
        )}
      </div>

      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="presentation"
        >
          <form
            onSubmit={event => void save(event)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-plan-title"
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
          >
            <header className="border-b px-6 py-5">
              <h2 id="leave-plan-title" className="text-lg font-semibold text-[#252d55]">
                {editing ? "Edit Leave Plan" : "Add Leave Plan"}
              </h2>
            </header>

            <div className="grid gap-4 overflow-y-auto p-6 sm:grid-cols-2">
              <Field label="Leave Type *">
                <select
                  required
                  className={inputClass}
                  value={form.leaveTypeId}
                  onChange={e => update("leaveTypeId", e.target.value)}
                >
                  <option value="">Select Leave Type</option>
                  {types.filter(t => t.isActive !== false).map(t => (
                    <option key={t.leaveTypeId} value={t.leaveTypeId}>
                      {t.leaveTypeName}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Plan Type *">
                <input
                  required
                  maxLength={30}
                  className={inputClass}
                  value={form.planType}
                  onChange={e => update("planType", e.target.value)}
                />
              </Field>

              <Field label="Entitlement Unit">
                <select
                  className={inputClass}
                  value={form.entitlementUnit}
                  onChange={e =>
                    update(
                      "entitlementUnit",
                      e.target.value as "DAYS" | "HOURS"
                    )
                  }
                >
                  <option value="DAYS">Days</option>
                  <option value="HOURS">Hours</option>
                </select>
              </Field>

              <Field label="Annual Entitlement">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className={inputClass}
                  value={form.annualEntitlement}
                  onChange={e => update("annualEntitlement", e.target.value)}
                />
              </Field>

              <Field label="Accrual Frequency">
                <input
                  maxLength={20}
                  className={inputClass}
                  value={form.accrualFrequency}
                  onChange={e => update("accrualFrequency", e.target.value)}
                />
              </Field>

              <Field label="Accrual Rate">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className={inputClass}
                  value={form.accrualRate}
                  onChange={e => update("accrualRate", e.target.value)}
                />
              </Field>

              <Field label="Carryforward Limit">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className={inputClass}
                  value={form.carryforwardLimit}
                  onChange={e => update("carryforwardLimit", e.target.value)}
                />
              </Field>

              <Field label="Waiting Period (Days)">
                <input
                  type="number"
                  min="0"
                  step="1"
                  className={inputClass}
                  value={form.waitingPeriodDays}
                  onChange={e => update("waitingPeriodDays", e.target.value)}
                />
              </Field>

              <Field label="Advance Notice (Days)">
                <input
                  type="number"
                  min="0"
                  step="1"
                  className={inputClass}
                  value={form.advanceNoticeDays}
                  onChange={e => update("advanceNoticeDays", e.target.value)}
                />
              </Field>

              <div className="space-y-3 sm:col-span-2">
                {([
                  ["allowHalfDay", "Allow half-day leave"],
                  ["excludeNonWorkingDays", "Exclude non-working days"],
                  ["excludePublicHolidays", "Exclude public holidays"],
                  ["requiresDocument", "Supporting document required"],
                ] as const).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      checked={form[key]}
                      onChange={e => update(key, e.target.checked)}
                    />
                    {label}
                  </label>
                ))}
              </div>

              {formError && (
                <p role="alert" className="text-sm text-red-600 sm:col-span-2">
                  {formError}
                </p>
              )}
            </div>

            <footer className="flex justify-end gap-3 border-t px-6 py-4">
              <button
                type="button"
                disabled={saving}
                onClick={() => setFormOpen(false)}
                className="rounded-md border px-4 py-2 text-sm"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-md bg-[#252d55] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </footer>
          </form>
        </div>
      )}
    </div>
  );
}
