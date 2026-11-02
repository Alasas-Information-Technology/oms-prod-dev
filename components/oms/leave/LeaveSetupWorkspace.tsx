
"use client";

import * as React from "react";
import {
  AlertCircle,
  Check,
  ChevronRight,
  Copy,
  Eye,
  FileText,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  DataTable,
  type ColumnDef,
  type RowAction,
} from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  usePageBarDispatch,
} from "@/components/ui/layouts/page-bar-context";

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

// =====================================================
// TYPES
// =====================================================

type SetupTab =
  | "types"
  | "plans"
  | "eligibility"
  | "holidays";

const MASTER_TABS: Array<{
  value: SetupTab;
  label: string;
  table: string;
}> = [
  {
    value: "types",
    label: "Leave Types",
    table: "masters.tbl_Leave_Type",
  },
  {
    value: "plans",
    label: "Leave Config",
    table: "leave.tbl_Leave_Plan",
  },
  {
    value: "eligibility",
    label: "Plan Eligibility",
    table: "leave.tbl_Leave_Plan_Eligibility",
  },
  {
    value: "holidays",
    label: "Holiday Calendars",
    table: "leave.tbl_Holiday_Calendar",
  },
];

type PlanForm = {
  fiscalYearId: string;
  leaveTypeId: string;
  planType: string;
  entitlementUnit: "DAYS" | "HOURS";
  annualEntitlement: string;
  accrualFrequency: string;
  accrualRate: string;
  carryforwardLimit: string;
  carryforwardExpiryMonths: string;
  waitingPeriodDays: string;
  minRequestUnits: string;
  maxRequestUnits: string;
  advanceNoticeDays: string;
  allowHalfDay: boolean;
  excludeNonWorkingDays: boolean;
  excludePublicHolidays: boolean;
  requiresDocument: boolean;
};

type PlanRow = LeavePlan & {
  leaveTypeName: string;
};

// =====================================================
// DEFAULT FORM
// =====================================================

const emptyForm = (): PlanForm => ({
  fiscalYearId: "",
  leaveTypeId: "",
  planType: "GRADE",
  entitlementUnit: "DAYS",
  annualEntitlement: "",
  accrualFrequency: "MONTHLY",
  accrualRate: "",
  carryforwardLimit: "",
  carryforwardExpiryMonths: "",
  waitingPeriodDays: "0",
  minRequestUnits: "",
  maxRequestUnits: "",
  advanceNoticeDays: "0",
  allowHalfDay: true,
  excludeNonWorkingDays: true,
  excludePublicHolidays: true,
  requiresDocument: false,
});

// =====================================================
// HELPERS
// =====================================================

const asText = (
  value: number | null | undefined
) => value == null ? "" : String(value);

function formFromPlan(plan: LeavePlan): PlanForm {
  return {
    fiscalYearId: plan.fiscalYearId ?? "",
    leaveTypeId: plan.leaveTypeId,
    planType: plan.planType,
    entitlementUnit: plan.entitlementUnit,
    annualEntitlement: asText(plan.annualEntitlement),
    accrualFrequency: plan.accrualFrequency ?? "",
    accrualRate: asText(plan.accrualRate),
    carryforwardLimit: asText(plan.carryforwardLimit),
    carryforwardExpiryMonths: asText(
      plan.carryforwardExpiryMonths
    ),
    waitingPeriodDays: asText(plan.waitingPeriodDays),
    minRequestUnits: asText(plan.minRequestUnits),
    maxRequestUnits: asText(plan.maxRequestUnits),
    advanceNoticeDays: asText(plan.advanceNoticeDays),
    allowHalfDay: plan.allowHalfDay,
    excludeNonWorkingDays: plan.excludeNonWorkingDays,
    excludePublicHolidays: plan.excludePublicHolidays,
    requiresDocument: plan.requiresDocument,
  };
}

function payloadFromForm(
  form: PlanForm
): LeavePlanInput {
  const numberValue = (
    value: string,
    label: string
  ): number | null => {
    if (!value.trim()) return null;

    const result = Number(value);

    if (!Number.isFinite(result) || result < 0) {
      throw new Error(
        `${label} must be a non-negative number.`
      );
    }

    return result;
  };

  const integerValue = (
    value: string,
    label: string
  ): number | null => {
    const result = numberValue(value, label);

    if (
      result !== null &&
      !Number.isInteger(result)
    ) {
      throw new Error(
        `${label} must be a whole number.`
      );
    }

    return result;
  };

  if (!form.leaveTypeId) {
    throw new Error("Please select a Leave Type.");
  }

  if (!form.planType.trim()) {
    throw new Error("Plan Type is required.");
  }

  if (form.planType.trim().length > 30) {
    throw new Error(
      "Plan Type must be 30 characters or fewer."
    );
  }

  if (form.accrualFrequency.trim().length > 20) {
    throw new Error(
      "Accrual Frequency must be 20 characters or fewer."
    );
  }

  if (
    form.fiscalYearId.trim() &&
    !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(
      form.fiscalYearId.trim()
    )
  ) {
    throw new Error(
      "Fiscal Year ID must be a valid UUID."
    );
  }

  const minRequestUnits = numberValue(
    form.minRequestUnits,
    "Minimum request units"
  );

  const maxRequestUnits = numberValue(
    form.maxRequestUnits,
    "Maximum request units"
  );

  if (
    minRequestUnits !== null &&
    maxRequestUnits !== null &&
    minRequestUnits > maxRequestUnits
  ) {
    throw new Error(
      "Minimum request units cannot exceed maximum request units."
    );
  }

  return {
    fiscalYearId: form.fiscalYearId.trim() || null,
    leaveTypeId: form.leaveTypeId,
    planType: form.planType.trim(),
    entitlementUnit: form.entitlementUnit,
    annualEntitlement: numberValue(
      form.annualEntitlement,
      "Annual entitlement"
    ),
    accrualFrequency:
      form.accrualFrequency.trim() || null,
    accrualRate: numberValue(
      form.accrualRate,
      "Accrual rate"
    ),
    carryforwardLimit: numberValue(
      form.carryforwardLimit,
      "Carryforward limit"
    ),
    carryforwardExpiryMonths: integerValue(
      form.carryforwardExpiryMonths,
      "Carryforward expiry"
    ),
    waitingPeriodDays:
      integerValue(
        form.waitingPeriodDays,
        "Waiting period"
      ) ?? 0,
    minRequestUnits,
    maxRequestUnits,
    advanceNoticeDays:
      integerValue(
        form.advanceNoticeDays,
        "Advance notice"
      ) ?? 0,
    allowHalfDay: form.allowHalfDay,
    excludeNonWorkingDays: form.excludeNonWorkingDays,
    excludePublicHolidays: form.excludePublicHolidays,
    requiresDocument: form.requiresDocument,
  };
}

const displayNumber = (
  value: number | null | undefined
) =>
  value == null
    ? "—"
    : Number(value).toLocaleString("en-AE", {
        maximumFractionDigits: 2,
      });

function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

// =====================================================
// LEAVE SETUP WORKSPACE
// =====================================================

export function LeaveSetupWorkspace() {
  const { setCustomCrumbs } = usePageBarDispatch();

  const [tab, setTab] =
    React.useState<SetupTab>("types");

  const [types, setTypes] =
    React.useState<LeaveType[]>([]);

  const [plans, setPlans] =
    React.useState<LeavePlan[]>([]);

  const [typesError, setTypesError] =
    React.useState("");

  const [plansError, setPlansError] =
    React.useState("");

  const [loading, setLoading] =
    React.useState(true);

  const [saving, setSaving] =
    React.useState(false);

  const [dialogOpen, setDialogOpen] =
    React.useState(false);

  const [editingId, setEditingId] =
    React.useState<string | null>(null);

  const [form, setForm] =
    React.useState<PlanForm>(emptyForm);

  const [formError, setFormError] =
    React.useState("");

  const [deleteTarget, setDeleteTarget] =
    React.useState<LeavePlan | null>(null);

  const [selectedType, setSelectedType] =
    React.useState<LeaveType | null>(null);

  const activeTab =
    MASTER_TABS.find(
      (item) => item.value === tab
    )!;

  // =====================================================
  // BREADCRUMBS
  // =====================================================

  React.useEffect(() => {
    setCustomCrumbs([
      {
        label: "Leave Management",
        href: "/app/leave",
      },
      {
        label: "Leave Setup",
        href: "/app/leave/setup",
      },
      {
        label: activeTab.label,
        isCurrent: true,
      },
    ]);

    return () => setCustomCrumbs(null);
  }, [activeTab.label, setCustomCrumbs]);

  // =====================================================
  // LOAD API DATA
  // =====================================================

  const reload = React.useCallback(async () => {
    setLoading(true);
    setTypesError("");
    setPlansError("");

    const [typeResult, planResult] =
      await Promise.allSettled([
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
          : "Leave Config could not be loaded."
      );
    }

    setLoading(false);
  }, []);

  React.useEffect(() => {
    void reload();
  }, [reload]);

  // =====================================================
  // LEAVE TYPE LOOKUP
  // =====================================================

  const names = React.useMemo(
    () =>
      new Map(
        types.map((type) => [
          type.leaveTypeId,
          type.leaveTypeName,
        ])
      ),
    [types]
  );

  const planRows = React.useMemo<PlanRow[]>(
    () =>
      plans.map((plan) => ({
        ...plan,
        leaveTypeName:
          names.get(plan.leaveTypeId) ??
          plan.leaveTypeId,
      })),
    [plans, names]
  );

  // =====================================================
  // LEAVE TYPES COLUMNS
  // =====================================================

  const typeColumns =
    React.useMemo<ColumnDef<LeaveType>[]>(() => [
      {
        key: "leaveTypeCode",
        header: "Leave Type Code",
        sortable: true,
        width: "190px",
        render: (_, row) => (
          <span className="font-mono text-[13px] font-semibold text-[#15244d]">
            {row.leaveTypeCode}
          </span>
        ),
      },
      {
        key: "leaveTypeName",
        header: "Leave Type",
        sortable: true,
        width: "320px",
        render: (_, row) => (
          <div className="flex min-w-0 items-center gap-3 py-1">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#e5ecff] text-[#35569b]">
              <FileText
                className="size-5"
                aria-hidden="true"
              />
            </span>

            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-[#122554]">
                {row.leaveTypeName}
              </p>

              <p className="mt-1 truncate text-xs text-[#617ba2]">
                {row.description || "Leave master"}
              </p>
            </div>
          </div>
        ),
      },
      {
        key: "description",
        header: "Description",
        render: (_, row) => (
          <span
            className="block max-w-[260px] truncate text-[13px] text-[#283756]"
            title={row.description || ""}
          >
            {row.description || "—"}
          </span>
        ),
      },
      {
        key: "isActive",
        header: "Status",
        sortable: true,
        width: "150px",
        render: (_, row) => {
          const active = row.isActive === true;
          const inactive = row.isActive === false;

          return (
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium ${
                active
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : inactive
                    ? "border-slate-200 bg-slate-50 text-slate-600"
                    : "border-slate-200 bg-white text-slate-500"
              }`}
            >
              <span
                className={`size-2 rounded-full ${
                  active
                    ? "bg-emerald-500"
                    : inactive
                      ? "bg-slate-400"
                      : "bg-slate-300"
                }`}
              />

              {active
                ? "Active"
                : inactive
                  ? "Inactive"
                  : "Not specified"}
            </span>
          );
        },
      },
      {
        key: "action",
        header: "Action",
        width: "180px",
        render: (_, row) => (
          <button
            type="button"
            onClick={() => setSelectedType(row)}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#dfe5ef] bg-white px-4 text-[13px] font-semibold text-[#263c74] shadow-sm transition-colors hover:bg-[#f5f8ff]"
          >
            <Eye
              className="size-4"
              aria-hidden="true"
            />

            View details

            <ChevronRight
              className="ml-1 size-4 text-[#7085aa]"
              aria-hidden="true"
            />
          </button>
        ),
      },
    ], []);

  // =====================================================
  // LEAVE TYPES ROW ACTIONS
  // =====================================================

  const typeActions =
    React.useMemo<RowAction<LeaveType>[]>(() => [
      {
        label: "View details",
        icon: <Eye className="size-4" />,
        onClick: (row) => setSelectedType(row),
      },
      {
        label: "Copy leave type code",
        icon: <Copy className="size-4" />,
        onClick: (row) => {
          if (!navigator.clipboard) {
            toast.error("Clipboard is unavailable.");
            return;
          }

          void navigator.clipboard
            .writeText(row.leaveTypeCode)
            .then(() =>
              toast.success(
                "Leave Type code copied."
              )
            )
            .catch(() =>
              toast.error(
                "Could not copy Leave Type code."
              )
            );
        },
      },
    ], []);

  // =====================================================
  // LEAVE CONFIG COLUMNS
  // =====================================================

  const planColumns =
    React.useMemo<ColumnDef<PlanRow>[]>(() => [
      {
        key: "leaveTypeName",
        header: "Leave Type",
        sortable: true,
        render: (_, row) => (
          <span className="font-semibold text-foreground">
            {row.leaveTypeName}
          </span>
        ),
      },
      {
        key: "planType",
        header: "Plan Type",
        sortable: true,
      },
      {
        key: "entitlementUnit",
        header: "Unit",
        sortable: true,
      },
      {
        key: "annualEntitlement",
        header: "Entitlement",
        sortable: true,
        render: (_, row) =>
          displayNumber(row.annualEntitlement),
      },
      {
        key: "accrualFrequency",
        header: "Accrual",
        sortable: true,
        render: (_, row) =>
          row.accrualFrequency || "—",
      },
      {
        key: "accrualRate",
        header: "Rate",
        render: (_, row) =>
          displayNumber(row.accrualRate),
      },
      {
        key: "carryforwardLimit",
        header: "Carryforward",
        render: (_, row) =>
          displayNumber(row.carryforwardLimit),
      },
      {
        key: "requiresDocument",
        header: "Document",
        render: (_, row) =>
          row.requiresDocument
            ? "Required"
            : "Optional",
      },
    ], []);

  // =====================================================
  // CREATE / EDIT LEAVE CONFIG
  // =====================================================

  const openCreate = React.useCallback(() => {
    setEditingId(null);
    setForm(emptyForm());
    setFormError("");
    setDialogOpen(true);
  }, []);

  const openEdit = React.useCallback(
    (row: PlanRow) => {
      setEditingId(row.leavePlanId);
      setForm(formFromPlan(row));
      setFormError("");
      setDialogOpen(true);
    },
    []
  );

  const planActions =
    React.useMemo<RowAction<PlanRow>[]>(() => [
      {
        label: "Edit Leave Config",
        icon: <Pencil className="size-4" />,
        onClick: openEdit,
      },
      {
        label: "Delete Leave Config",
        icon: <Trash2 className="size-4" />,
        onClick: setDeleteTarget,
        variant: "destructive",
        separator: true,
      },
    ], [openEdit]);

  function setValue<K extends keyof PlanForm>(
    key: K,
    value: PlanForm[K]
  ) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  // =====================================================
  // SAVE LEAVE CONFIG
  // =====================================================

  async function save(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    try {
      const payload = payloadFromForm(form);

      setSaving(true);
      setFormError("");

      if (editingId) {
        await updateLeavePlan(
          editingId,
          payload
        );
      } else {
        await createLeavePlan(payload);
      }

      setDialogOpen(false);

      toast.success(
        editingId
          ? "Leave Config updated."
          : "Leave Config created."
      );

      await reload();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Unable to save Leave Config."
      );
    } finally {
      setSaving(false);
    }
  }

  // =====================================================
  // DELETE LEAVE CONFIG
  // =====================================================

  async function confirmDelete() {
    if (!deleteTarget || saving) return;

    setSaving(true);
    setPlansError("");

    try {
      await deleteLeavePlan(
        deleteTarget.leavePlanId
      );

      setDeleteTarget(null);

      toast.success("Leave Config deleted.");

      await reload();
    } catch (error) {
      setPlansError(
        error instanceof Error
          ? error.message
          : "Unable to delete Leave Config."
      );
    } finally {
      setSaving(false);
    }
  }

  // =====================================================
  // NUMERIC FORM FIELDS
  // =====================================================

  const numberFields: Array<{
    key: keyof Pick<
      PlanForm,
      | "annualEntitlement"
      | "accrualRate"
      | "carryforwardLimit"
      | "carryforwardExpiryMonths"
      | "waitingPeriodDays"
      | "minRequestUnits"
      | "maxRequestUnits"
      | "advanceNoticeDays"
    >;
    label: string;
    integer?: boolean;
  }> = [
    {
      key: "annualEntitlement",
      label: "Annual Entitlement",
    },
    {
      key: "accrualRate",
      label: "Accrual Rate",
    },
    {
      key: "carryforwardLimit",
      label: "Carryforward Limit",
    },
    {
      key: "carryforwardExpiryMonths",
      label: "Carryforward Expiry (Months)",
      integer: true,
    },
    {
      key: "waitingPeriodDays",
      label: "Waiting Period (Days)",
      integer: true,
    },
    {
      key: "advanceNoticeDays",
      label: "Advance Notice (Days)",
      integer: true,
    },
    {
      key: "minRequestUnits",
      label: "Minimum Request Units",
    },
    {
      key: "maxRequestUnits",
      label: "Maximum Request Units",
    },
  ];

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="min-h-full w-full min-w-0 bg-card dark:bg-background">
      <Tabs
        value={tab}
        onValueChange={(value) =>
          setTab(value as SetupTab)
        }
        className="w-full min-w-0 gap-0"
      >
        {/* COMPACT HEADER - REQUISITION SETTINGS STYLE */}

        <div className="flex min-h-[56px] items-center justify-between gap-3 border-b border-[#e2e5ea] border-l-[5px] border-l-[#252d55] bg-white px-5 md:px-8">
          <h1 className="text-[19px] font-bold uppercase tracking-tight text-[#202944] sm:text-[20px]">
            LEAVE SETUP
          </h1>

          {loading ? (
            <span
              role="status"
              className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 sm:text-sm"
            >
              <Loader2
                className="size-4 animate-spin"
                aria-hidden="true"
              />
              Loading masters
            </span>
          ) : typesError || plansError ? (
            <span
              role="status"
              className="inline-flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 sm:text-sm"
            >
              <AlertCircle
                className="size-4"
                aria-hidden="true"
              />
              Masters unavailable
            </span>
          ) : (
            <span
              role="status"
              className="inline-flex items-center gap-2 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 sm:text-sm"
            >
              <Check
                className="size-4"
                aria-hidden="true"
              />
              Masters connected
            </span>
          )}
        </div>

        {/* SHARED TABS BELOW HEADER */}

        <div className="min-w-0 border-b border-[#e2e5ea] bg-white px-4 md:px-8">
          <TabsList
            aria-label="Leave Setup masters"
            className="h-auto min-w-0 max-w-full justify-start gap-4 overflow-x-auto border-0 bg-transparent p-0 shadow-none sm:gap-6"
          >
            {MASTER_TABS.map((item) => (
              <TabsTrigger
                key={item.value}
                value={item.value}
                className="min-h-12 shrink-0 rounded-none border-0 bg-transparent px-1.5 py-3.5 text-sm font-medium text-[#526071] shadow-none hover:text-[#25364b] data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-[#25364b] data-[state=active]:shadow-none data-[state=active]:after:bg-[#78afbf]"
              >
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {/* ============================================= */}
        {/* LEAVE TYPES TAB */}
        {/* ============================================= */}

        <TabsContent
          value="types"
          className="mt-0 p-4 md:p-6"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-foreground">
                Leave Types
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                View and search master Leave Types.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">
                Read-only master
              </span>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading || saving}
                onClick={() => void reload()}
              >
                <RefreshCw className="mr-2 size-4" />
                Refresh
              </Button>
            </div>
          </div>

          {typesError && (
            <p
              role="alert"
              className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {typesError}
            </p>
          )}

          <DataTable<LeaveType>
            columns={typeColumns}
            data={types}
            keyField="leaveTypeId"
            loading={loading}
            rowActions={typeActions}
            className="[&_thead]:!bg-[#e8eefb] [&_thead_th]:!text-[12px] [&_tbody_td]:!text-[13px] [&_tbody_tr]:!h-[72px]"
            enableSearch
            searchPlaceholder="Search leave types..."
            globalFilterFields={[
              "leaveTypeCode",
              "leaveTypeName",
              "description",
            ]}
            enableExport
            exportFilename="leave-types"
            pageSize={10}
            pageSizeOptions={[10, 20, 50]}
            emptyMessage="No Leave Types found."
          />
        </TabsContent>

        {/* ============================================= */}
        {/* LEAVE CONFIG TAB */}
        {/* ============================================= */}

        <TabsContent
          value="plans"
          className="mt-0 p-4 md:p-6"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-foreground">
                Leave Config
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Create and maintain leave entitlement
                and accrual policies.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading || saving}
                onClick={() => void reload()}
              >
                <RefreshCw className="mr-2 size-4" />
                Refresh
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={openCreate}
                disabled={
                  loading ||
                  saving ||
                  !!typesError ||
                  types.length === 0
                }
              >
                <Plus className="mr-2 size-4" />
                Add Leave Config
              </Button>
            </div>
          </div>

          {plansError && (
            <p
              role="alert"
              className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {plansError}
            </p>
          )}

          <DataTable<PlanRow>
            columns={planColumns}
            data={planRows}
            keyField="leavePlanId"
            loading={loading}
            rowActions={planActions}
            enableSearch
            searchPlaceholder="Search leave config..."
            globalFilterFields={[
              "leaveTypeName",
              "planType",
              "entitlementUnit",
              "accrualFrequency",
            ]}
            enableExport
            exportFilename="leave-config"
            pageSize={10}
            pageSizeOptions={[10, 20, 50]}
            emptyMessage="No leave configurations found."
          />
        </TabsContent>

        {/* ============================================= */}
        {/* OTHER SETUP TABS */}
        {/* ============================================= */}

        {MASTER_TABS.filter(
          (item) =>
            item.value !== "types" &&
            item.value !== "plans"
        ).map((item) => (
          <TabsContent
            key={item.value}
            value={item.value}
            className="mt-0 p-4 md:p-6"
          >
            <div className="mb-5">
              <h2 className="text-lg font-bold text-foreground">
                {item.label}
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Configuration for {item.table}.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center text-sm text-muted-foreground">
              The backend endpoints for this master
              have not yet been connected.
              No sample records or fake actions are displayed.
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {/* ============================================= */}
      {/* LEAVE TYPE DETAILS DIALOG */}
      {/* ============================================= */}

      <Dialog
        open={selectedType !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedType(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Leave Type Details
            </DialogTitle>

            <DialogDescription>
              Leave Type master data from the existing
              backend API. This screen is read-only.
            </DialogDescription>
          </DialogHeader>

          {selectedType && (
            <div className="space-y-4 py-2 text-sm">
              <div>
                <Label>Leave Type Code</Label>
                <p className="mt-1 font-mono font-semibold text-[#252d55]">
                  {selectedType.leaveTypeCode}
                </p>
              </div>

              <div>
                <Label>Leave Type</Label>
                <p className="mt-1 font-semibold text-[#252d55]">
                  {selectedType.leaveTypeName}
                </p>
              </div>

              <div>
                <Label>Description</Label>
                <p className="mt-1 whitespace-pre-wrap text-slate-600">
                  {selectedType.description || "—"}
                </p>
              </div>

              <div>
                <Label>Status</Label>
                <p className="mt-1 text-slate-700">
                  {selectedType.isActive === true
                    ? "Active"
                    : selectedType.isActive === false
                      ? "Inactive"
                      : "Not specified"}
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedType(null)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============================================= */}
      {/* CREATE / EDIT LEAVE CONFIG DIALOG */}
      {/* ============================================= */}

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!saving) setDialogOpen(open);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[720px]">
          <DialogHeader>
            <DialogTitle>
              {editingId
                ? "Edit Leave Config"
                : "Add Leave Config"}
            </DialogTitle>

            <DialogDescription>
              Complete the policy fields and save the record.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(event) => void save(event)}
            className="space-y-5"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Leave Type *">
                <select
                  required
                  value={form.leaveTypeId}
                  onChange={(event) =>
                    setValue(
                      "leaveTypeId",
                      event.target.value
                    )
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">
                    Select Leave Type
                  </option>

                  {types
                    .filter(
                      (type) =>
                        type.isActive !== false ||
                        type.leaveTypeId ===
                          form.leaveTypeId
                    )
                    .map((type) => (
                      <option
                        key={type.leaveTypeId}
                        value={type.leaveTypeId}
                      >
                        {type.leaveTypeName}
                      </option>
                    ))}
                </select>
              </FormField>

              <FormField label="Plan Type *">
                <Input
                  required
                  maxLength={30}
                  value={form.planType}
                  onChange={(event) =>
                    setValue(
                      "planType",
                      event.target.value
                    )
                  }
                />
              </FormField>

              <FormField label="Entitlement Unit">
                <select
                  value={form.entitlementUnit}
                  onChange={(event) =>
                    setValue(
                      "entitlementUnit",
                      event.target.value as
                        | "DAYS"
                        | "HOURS"
                    )
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="DAYS">
                    Days
                  </option>
                  <option value="HOURS">
                    Hours
                  </option>
                </select>
              </FormField>

              <FormField label="Accrual Frequency">
                <Input
                  maxLength={20}
                  value={form.accrualFrequency}
                  onChange={(event) =>
                    setValue(
                      "accrualFrequency",
                      event.target.value
                    )
                  }
                  placeholder="MONTHLY"
                />
              </FormField>

              {numberFields.map((item) => (
                <FormField
                  key={item.key}
                  label={item.label}
                >
                  <Input
                    type="number"
                    min={0}
                    step={item.integer ? 1 : "any"}
                    value={form[item.key]}
                    onChange={(event) =>
                      setValue(
                        item.key,
                        event.target.value
                      )
                    }
                  />
                </FormField>
              ))}

              <FormField label="Fiscal Year ID (optional UUID)">
                <Input
                  value={form.fiscalYearId}
                  onChange={(event) =>
                    setValue(
                      "fiscalYearId",
                      event.target.value
                    )
                  }
                  placeholder="Fiscal Year UUID"
                />
              </FormField>
            </div>

            <div className="grid gap-3 border-t border-border/60 pt-4 sm:grid-cols-2">
              {([
                [
                  "allowHalfDay",
                  "Allow Half-Day Leave",
                ],
                [
                  "excludeNonWorkingDays",
                  "Exclude Non-Working Days",
                ],
                [
                  "excludePublicHolidays",
                  "Exclude Public Holidays",
                ],
                [
                  "requiresDocument",
                  "Supporting Document Required",
                ],
              ] as const).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center gap-3 text-sm"
                >
                  <Checkbox
                    checked={form[key]}
                    onCheckedChange={(checked) =>
                      setValue(
                        key,
                        checked === true
                      )
                    }
                    disabled={saving}
                  />
                  {label}
                </label>
              ))}
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {formError}
              </p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Add Leave Config"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ============================================= */}
      {/* DELETE LEAVE CONFIG CONFIRMATION */}
      {/* ============================================= */}

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !saving) {
            setDeleteTarget(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete Leave Config?
            </AlertDialogTitle>

            <AlertDialogDescription>
              The backend will soft-delete this configuration.
              Confirm it is not assigned to employees
              before continuing.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              disabled={saving}
              onClick={(event) => {
                event.preventDefault();
                void confirmDelete();
              }}
            >
              {saving
                ? "Deleting..."
                : "Delete Config"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
