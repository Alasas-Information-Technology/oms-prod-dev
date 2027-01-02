"use client";

import * as React from "react";
import { ChevronRight, Copy, Download, Eye, Filter, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  DataTable,
  type ColumnDef,
  type RowAction,
} from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
  createHolidayDay,
  createLeavePlan,
  createLeavePlanEligibility,
  createLeaveType,
  deleteHolidayDay,
  deleteLeavePlan,
  deleteLeavePlanEligibility,
  deleteLeaveType,
  getHolidayCalendars,
  getLeavePlanById,
  getLeavePlanEligibility,
  getLeavePlans,
  getLeaveTypeById,
  getLeaveTypes,
  updateLeavePlan,
  updateLeaveType,
  type HolidayDayRecord,
  type LeavePlan,
  type LeavePlanEligibility,
  type LeavePlanFilterOptions,
  type LeavePlanInput,
  type LeaveType,
  type LeaveTypeFilterOptions,
  type LeaveTypeInput,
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

type TypeForm = {
  leaveTypeCode: string;
  leaveTypeName: string;
  leaveTypeDescription: string;
  displayOrder: string;
  pastDay: boolean;
  currentDay: boolean;
  futureDay: boolean;
  sameDate: boolean;
  hoursEntry: boolean;
  requiresDocument: boolean;
  isActive: boolean;
};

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
// DEFAULT FORMS
// =====================================================

const emptyTypeForm = (): TypeForm => ({
  leaveTypeCode: "",
  leaveTypeName: "",
  leaveTypeDescription: "",
  displayOrder: "0",
  pastDay: true,
  currentDay: true,
  futureDay: true,
  sameDate: true,
  hoursEntry: false,
  requiresDocument: false,
  isActive: true,
});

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
) => (value == null ? "" : String(value));

function formFromType(type: LeaveType): TypeForm {
  return {
    leaveTypeCode: type.leaveTypeCode ?? "",
    leaveTypeName: type.leaveTypeName ?? "",
    leaveTypeDescription:
      type.leaveTypeDescription ??
      type.description ??
      "",
    displayOrder: asText(type.displayOrder ?? 0),
    pastDay: type.pastDay ?? true,
    currentDay: type.currentDay ?? true,
    futureDay: type.futureDay ?? true,
    sameDate: type.sameDate ?? true,
    hoursEntry: type.hoursEntry ?? false,
    requiresDocument: type.requiresDocument ?? false,
    isActive: type.isActive ?? true,
  };
}

function payloadFromTypeForm(
  form: TypeForm
): LeaveTypeInput {
  const code = form.leaveTypeCode.trim().toUpperCase();
  const name = form.leaveTypeName.trim();
  const description = form.leaveTypeDescription.trim();

  if (code.length < 2 || code.length > 50) {
    throw new Error(
      "Leave Type Code is required and must be between 2 and 50 characters."
    );
  }

  if (name.length < 2 || name.length > 150) {
    throw new Error(
      "Leave Type Name is required and must be between 2 and 150 characters."
    );
  }

  if (description.length > 500) {
    throw new Error(
      "Description must not exceed 500 characters."
    );
  }

  let displayOrder = 0;
  if (form.displayOrder.trim() !== "") {
    const parsed = Number(form.displayOrder);
    if (
      !Number.isFinite(parsed) ||
      !Number.isInteger(parsed) ||
      parsed < 0
    ) {
      throw new Error(
        "Display Order must be a whole number greater than or equal to 0."
      );
    }
    displayOrder = parsed;
  }

  return {
    leaveTypeCode: code,
    leaveTypeName: name,
    leaveTypeDescription: description || null,
    displayOrder,
    pastDay: form.pastDay,
    currentDay: form.currentDay,
    futureDay: form.futureDay,
    sameDate: form.sameDate,
    hoursEntry: form.hoursEntry,
    requiresDocument: form.requiresDocument,
    isActive: form.isActive,
  };
}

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

  const [eligibilities, setEligibilities] =
    React.useState<LeavePlanEligibility[]>([]);

  const [holidayDays, setHolidayDays] =
    React.useState<HolidayDayRecord[]>([]);

  const [newHolidayDate, setNewHolidayDate] =
    React.useState("");
  const [newHolidayName, setNewHolidayName] =
    React.useState("");

  const [newEligPlanId, setNewEligPlanId] =
    React.useState("");
  const [newEligEmpType, setNewEligEmpType] =
    React.useState("PERMANENT");
  const [newEligMinService, setNewEligMinService] =
    React.useState("0");

  const [typesError, setTypesError] =
    React.useState("");

  const [plansError, setPlansError] =
    React.useState("");

  const [loading, setLoading] =
    React.useState(true);

  const [saving, setSaving] =
    React.useState(false);

  // Leave Types filters
  const [typeSearch, setTypeSearch] =
    React.useState("");
  const [planSearch, setPlanSearch] =
    React.useState("");
  const [statusFilter, setStatusFilter] =
    React.useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [hoursFilter, setHoursFilter] =
    React.useState<"ALL" | "HOURS" | "DAYS">("ALL");
  const [docFilter, setDocFilter] =
    React.useState<"ALL" | "REQUIRED" | "OPTIONAL">("ALL");
  const [includeInactive] =
    React.useState(false);

  // Leave Types CRUD state
  const [typeDialogOpen, setTypeDialogOpen] =
    React.useState(false);
  const [editingTypeId, setEditingTypeId] =
    React.useState<string | null>(null);
  const [typeForm, setTypeForm] =
    React.useState<TypeForm>(emptyTypeForm);
  const [typeFormError, setTypeFormError] =
    React.useState("");
  const [deleteTypeTarget, setDeleteTypeTarget] =
    React.useState<LeaveType | null>(null);
  const [selectedType, setSelectedType] =
    React.useState<LeaveType | null>(null);
  const [loadingTypeDetails, setLoadingTypeDetails] =
    React.useState(false);

  // Leave Plans filters
  const [planLeaveTypeFilter, setPlanLeaveTypeFilter] =
    React.useState<string>("ALL");
  const [planUnitFilter, setPlanUnitFilter] =
    React.useState<"ALL" | "DAYS" | "HOURS">("ALL");
  const [planTypeFilter, setPlanTypeFilter] =
    React.useState<string>("ALL");

  // Leave Plans CRUD state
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

  const [selectedPlan, setSelectedPlan] =
    React.useState<PlanRow | null>(null);

  const [loadingPlanDetails, setLoadingPlanDetails] =
    React.useState(false);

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
        href: "/app/me/leave",
      },
      {
        label: "Leave Setup",
        href: "/app/settings/leave",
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

  const buildTypeFilters =
    React.useCallback((): LeaveTypeFilterOptions => {
      const filters: LeaveTypeFilterOptions = {};
      if (statusFilter === "ACTIVE") {
        filters.isActive = true;
      } else if (statusFilter === "INACTIVE") {
        filters.isActive = false;
      }
      if (hoursFilter === "HOURS") {
        filters.hoursEntry = true;
      } else if (hoursFilter === "DAYS") {
        filters.hoursEntry = false;
      }
      if (docFilter === "REQUIRED") {
        filters.requiresDocument = true;
      } else if (docFilter === "OPTIONAL") {
        filters.requiresDocument = false;
      }
      if (includeInactive) {
        filters.includeInactive = true;
      }
      return filters;
    }, [
      statusFilter,
      hoursFilter,
      docFilter,
      includeInactive,
    ]);

  const buildPlanFilters =
    React.useCallback((): LeavePlanFilterOptions => {
      const filters: LeavePlanFilterOptions = {};
      if (planLeaveTypeFilter !== "ALL") {
        filters.leaveTypeId = planLeaveTypeFilter;
      }
      if (planUnitFilter === "DAYS" || planUnitFilter === "HOURS") {
        filters.entitlementUnit = planUnitFilter;
      }
      if (planTypeFilter !== "ALL") {
        filters.planType = planTypeFilter;
      }
      return filters;
    }, [
      planLeaveTypeFilter,
      planUnitFilter,
      planTypeFilter,
    ]);

  const reload = React.useCallback(async () => {
    setLoading(true);
    setTypesError("");
    setPlansError("");

    const [typeResult, planResult, eligResult, holResult] =
      await Promise.allSettled([
        getLeaveTypes(buildTypeFilters()),
        getLeavePlans(buildPlanFilters()),
        getLeavePlanEligibility(),
        getHolidayCalendars(),
      ]);

    if (eligResult.status === "fulfilled") {
      setEligibilities(Array.isArray(eligResult.value) ? eligResult.value : []);
    }
    if (holResult.status === "fulfilled") {
      setHolidayDays(Array.isArray(holResult.value?.days) ? holResult.value.days : []);
    }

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
  }, [buildTypeFilters, buildPlanFilters]);

  React.useEffect(() => {
    void Promise.resolve().then(reload);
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

  const filteredTypes = React.useMemo<LeaveType[]>(() => {
    const q = typeSearch.trim().toLowerCase();
    if (!q) return types;
    return types.filter((row) =>
      [
        row.leaveTypeCode,
        row.leaveTypeName,
        row.leaveTypeDescription,
        row.description,
      ].some((val) =>
        String(val ?? "")
          .toLowerCase()
          .includes(q)
      )
    );
  }, [types, typeSearch]);

  const filteredPlanRows = React.useMemo<PlanRow[]>(() => {
    const q = planSearch.trim().toLowerCase();
    if (!q) return planRows;
    return planRows.filter((row) =>
      [
        row.leaveTypeName,
        row.planType,
        row.entitlementUnit,
        row.accrualFrequency,
      ].some((val) =>
        String(val ?? "")
          .toLowerCase()
          .includes(q)
      )
    );
  }, [planRows, planSearch]);

  const exportCsv = React.useCallback(
    <T extends object>(
      rows: T[],
      cols: ColumnDef<T>[],
      filename: string
    ) => {
      if (rows.length === 0) return;
      const headers = cols
        .map((c) => c.header)
        .join(",");
      const csvContent = [
        headers,
        ...rows.map((row) =>
          cols
            .map((col) => {
              const val = row[col.key as keyof T];
              const str =
                typeof val === "string"
                  ? val
                  : String(val ?? "");
              return `"${str.replace(/"/g, '""')}"`;
            })
            .join(",")
        ),
      ].join("\n");

      const blob = new Blob([csvContent], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${filename}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    },
    []
  );

  // =====================================================
  // LEAVE TYPES VIEW / CREATE / EDIT / DELETE
  // =====================================================

  const openViewType = React.useCallback(
    async (row: LeaveType) => {
      setSelectedType(row);
      if (row.isDeleted) return;
      setLoadingTypeDetails(true);
      try {
        const fresh = await getLeaveTypeById(
          row.leaveTypeId
        );
        setSelectedType(fresh);
      } catch {
        // Keep row data if fetch by ID fails
      } finally {
        setLoadingTypeDetails(false);
      }
    },
    []
  );

  const openCreateType = React.useCallback(() => {
    setEditingTypeId(null);
    setTypeForm(emptyTypeForm());
    setTypeFormError("");
    setTypeDialogOpen(true);
  }, []);

  const openEditType = React.useCallback(
    (row: LeaveType) => {
      setEditingTypeId(row.leaveTypeId);
      setTypeForm(formFromType(row));
      setTypeFormError("");
      setTypeDialogOpen(true);
    },
    []
  );

  function setTypeValue<K extends keyof TypeForm>(
    key: K,
    value: TypeForm[K]
  ) {
    setTypeForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  async function saveType(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (saving) return;

    try {
      const payload = payloadFromTypeForm(typeForm);

      setSaving(true);
      setTypeFormError("");

      if (editingTypeId) {
        await updateLeaveType(
          editingTypeId,
          payload
        );
      } else {
        await createLeaveType(payload);
      }

      setTypeDialogOpen(false);

      toast.success(
        editingTypeId
          ? "Leave Type updated."
          : "Leave Type created."
      );

      await reload();
    } catch (error) {
      setTypeFormError(
        error instanceof Error
          ? error.message
          : "Unable to save Leave Type."
      );
    } finally {
      setSaving(false);
    }
  }

  async function confirmDeleteType() {
    if (!deleteTypeTarget || saving) return;

    setSaving(true);
    setTypesError("");

    try {
      const res = await deleteLeaveType(
        deleteTypeTarget.leaveTypeId
      );

      setDeleteTypeTarget(null);

      toast.success(
        res?.message || "Leave Type deleted."
      );

      await reload();
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Unable to delete Leave Type.";
      setTypesError(msg);
      toast.error(msg);
      setDeleteTypeTarget(null);
    } finally {
      setSaving(false);
    }
  }

  // =====================================================
  // LEAVE TYPES COLUMNS
  // =====================================================

  const skeletonTypes = React.useMemo<LeaveType[]>(
    () =>
      Array.from({ length: 5 }, (_, idx) => ({
        leaveTypeId: `__skeleton_type_${idx}`,
        leaveTypeCode: "",
        leaveTypeName: "",
        leaveTypeDescription: null,
        pastDay: false,
        currentDay: true,
        futureDay: true,
        sameDate: true,
        hoursEntry: false,
        displayOrder: idx + 1,
        requiresDocument: false,
        isActive: true,
      })),
    []
  );

  const skeletonPlans = React.useMemo<PlanRow[]>(
    () =>
      Array.from({ length: 5 }, (_, idx) => ({
        leavePlanId: `__skeleton_plan_${idx}`,
        fiscalYearId: null,
        leaveTypeId: "",
        leaveTypeName: "",
        planType: "",
        entitlementUnit: "DAYS",
        annualEntitlement: null,
        accrualFrequency: null,
        accrualRate: null,
        carryforwardLimit: null,
        carryforwardExpiryMonths: null,
        waitingPeriodDays: 0,
        minRequestUnits: null,
        maxRequestUnits: null,
        advanceNoticeDays: 0,
        allowHalfDay: false,
        excludeNonWorkingDays: false,
        excludePublicHolidays: false,
        requiresDocument: false,
      })),
    []
  );

  const typeColumns =
    React.useMemo<ColumnDef<LeaveType>[]>(() => [
      {
        key: "leaveTypeCode",
        header: "Leave Type Code",
        sortable: !loading,
        width: "160px",
        render: (_, row) =>
          loading ? (
            <Skeleton className="h-4 w-20 rounded-md" />
          ) : (
            <span className="text-foreground">
              {row.leaveTypeCode}
            </span>
          ),
      },
      {
        key: "leaveTypeName",
        header: "Leave Type",
        sortable: !loading,
        width: "280px",
        render: (_, row) => {
          if (loading) {
            return (
              <div className="min-w-0 space-y-2 py-1">
                <Skeleton className="h-4 w-32 rounded-md" />
                <Skeleton className="h-3 w-44 rounded-md" />
              </div>
            );
          }

          const desc =
            row.leaveTypeDescription ??
            row.description;
          return (
            <div className="min-w-0 py-1">
              <p className="truncate text-foreground">
                {row.leaveTypeName}
              </p>

              <p className="mt-0.5 truncate text-muted-foreground">
                {desc || "Leave master"}
              </p>
            </div>
          );
        },
      },
      {
        key: "bookingRules",
        header: "Booking Rules",
        width: "260px",
        render: (_, row) => {
          if (loading) {
            return (
              <div className="flex flex-wrap gap-1.5">
                <Skeleton className="h-5 w-14 rounded" />
                <Skeleton className="h-5 w-14 rounded" />
                <Skeleton className="h-5 w-16 rounded" />
              </div>
            );
          }

          const tags: string[] = [];
          if (row.pastDay) tags.push("Past");
          if (row.currentDay) tags.push("Current");
          if (row.futureDay) tags.push("Future");
          if (row.sameDate) tags.push("Same-Day");
          if (row.hoursEntry) tags.push("Hourly");

          return (
            <div className="flex flex-wrap gap-1">
              {tags.length > 0 ? (
                tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700"
                  >
                    {tag}
                  </span>
                ))
              ) : (
                <span className="text-muted-foreground">
                  Standard
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: "requiresDocument",
        header: "Document",
        sortable: !loading,
        width: "130px",
        render: (_, row) =>
          loading ? (
            <Skeleton className="h-6 w-20 rounded-full" />
          ) : (
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 ${
                row.requiresDocument
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-slate-200 bg-slate-50 text-slate-600"
              }`}
            >
              {row.requiresDocument
                ? "Required"
                : "Optional"}
            </span>
          ),
      },
      {
        key: "displayOrder",
        header: "Order",
        sortable: !loading,
        width: "90px",
        render: (_, row) =>
          loading ? (
            <Skeleton className="h-4 w-8 rounded-md" />
          ) : (
            <span className="text-foreground">
              {row.displayOrder ?? 0}
            </span>
          ),
      },
      {
        key: "isActive",
        header: "Status",
        sortable: !loading,
        width: "140px",
        render: (_, row) => {
          if (loading) {
            return (
              <Skeleton className="h-6 w-20 rounded-full" />
            );
          }

          const deleted = row.isDeleted === true;
          const active =
            !deleted && row.isActive === true;

          return (
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 ${
                deleted
                  ? "border-red-200 bg-red-50 text-red-700"
                  : active
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-slate-50 text-slate-600"
              }`}
            >
              <span
                className={`size-2 rounded-full ${
                  deleted
                    ? "bg-red-500"
                    : active
                      ? "bg-emerald-500"
                      : "bg-slate-400"
                }`}
              />

              {deleted
                ? "Deleted"
                : active
                  ? "Active"
                  : "Inactive"}
            </span>
          );
        },
      },
      {
        key: "action",
        header: "Action",
        width: "180px",
        render: (_, row) =>
          loading ? (
            <Skeleton className="h-9 w-32 rounded-lg" />
          ) : (
            <button
              type="button"
              onClick={() => void openViewType(row)}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
            >
              <Eye
                className="size-4"
                aria-hidden="true"
              />

              View details

              <ChevronRight
                className="ml-1 size-4 text-slate-400"
                aria-hidden="true"
              />
            </button>
          ),
      },
    ], [loading, openViewType]);

  // =====================================================
  // LEAVE TYPES ROW ACTIONS
  // =====================================================

  const typeActions =
    React.useMemo<RowAction<LeaveType>[]>(() => [
      {
        label: "View details",
        icon: <Eye className="size-4" />,
        onClick: (row) => void openViewType(row),
      },
      {
        label: "Edit Leave Type",
        icon: <Pencil className="size-4" />,
        onClick: openEditType,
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
      {
        label: "Delete Leave Type",
        icon: <Trash2 className="size-4" />,
        onClick: setDeleteTypeTarget,
        variant: "destructive",
        separator: true,
      },
    ], [openEditType, openViewType]);

  // =====================================================
  // VIEW / CREATE / EDIT LEAVE CONFIG
  // =====================================================

  const openViewPlan = React.useCallback(
    async (row: PlanRow) => {
      setSelectedPlan(row);
      setLoadingPlanDetails(true);
      try {
        const fresh = await getLeavePlanById(
          row.leavePlanId
        );
        setSelectedPlan({
          ...fresh,
          leaveTypeName:
            names.get(fresh.leaveTypeId) ??
            row.leaveTypeName ??
            fresh.leaveTypeId,
        });
      } catch {
        // Keep row data if fetch by ID fails
      } finally {
        setLoadingPlanDetails(false);
      }
    },
    [names]
  );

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

  // =====================================================
  // LEAVE CONFIG COLUMNS
  // =====================================================

  const planColumns =
    React.useMemo<ColumnDef<PlanRow>[]>(() => [
      {
        key: "leaveTypeName",
        header: "Leave Type",
        sortable: !loading,
        width: "200px",
        render: (_, row) =>
          loading ? (
            <Skeleton className="h-4 w-32 rounded-md" />
          ) : (
            <span className="text-foreground">
              {row.leaveTypeName}
            </span>
          ),
      },
      {
        key: "planType",
        header: "Plan Type",
        sortable: !loading,
        width: "140px",
        render: (_, row) =>
          loading ? (
            <Skeleton className="h-4 w-20 rounded-md" />
          ) : (
            <span className="text-foreground">
              {row.planType}
            </span>
          ),
      },
      {
        key: "entitlementUnit",
        header: "Unit",
        sortable: !loading,
        width: "100px",
        render: (_, row) =>
          loading ? (
            <Skeleton className="h-4 w-14 rounded-md" />
          ) : (
            <span className="text-foreground">
              {row.entitlementUnit}
            </span>
          ),
      },
      {
        key: "annualEntitlement",
        header: "Entitlement",
        sortable: !loading,
        width: "120px",
        render: (_, row) =>
          loading ? (
            <Skeleton className="h-4 w-12 rounded-md" />
          ) : (
            <span className="text-foreground">
              {displayNumber(row.annualEntitlement)}
            </span>
          ),
      },
      {
        key: "accrualFrequency",
        header: "Accrual",
        sortable: !loading,
        width: "120px",
        render: (_, row) =>
          loading ? (
            <Skeleton className="h-4 w-20 rounded-md" />
          ) : (
            <span className="text-foreground">
              {row.accrualFrequency || "—"}
            </span>
          ),
      },
      {
        key: "accrualRate",
        header: "Rate",
        width: "100px",
        render: (_, row) =>
          loading ? (
            <Skeleton className="h-4 w-12 rounded-md" />
          ) : (
            <span className="text-foreground">
              {displayNumber(row.accrualRate)}
            </span>
          ),
      },
      {
        key: "carryforwardLimit",
        header: "Carryforward",
        width: "120px",
        render: (_, row) =>
          loading ? (
            <Skeleton className="h-4 w-12 rounded-md" />
          ) : (
            <span className="text-foreground">
              {displayNumber(row.carryforwardLimit)}
            </span>
          ),
      },
      {
        key: "requiresDocument",
        header: "Document",
        width: "120px",
        render: (_, row) =>
          loading ? (
            <Skeleton className="h-6 w-20 rounded-full" />
          ) : (
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 ${
                row.requiresDocument
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-slate-200 bg-slate-50 text-slate-600"
              }`}
            >
              {row.requiresDocument
                ? "Required"
                : "Optional"}
            </span>
          ),
      },
      {
        key: "action",
        header: "Action",
        width: "180px",
        render: (_, row) =>
          loading ? (
            <Skeleton className="h-9 w-32 rounded-lg" />
          ) : (
            <button
              type="button"
              onClick={() => void openViewPlan(row)}
              className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
            >
              <Eye
                className="size-4"
                aria-hidden="true"
              />

              View details

              <ChevronRight
                className="ml-1 size-4 text-slate-400"
                aria-hidden="true"
              />
            </button>
          ),
      },
    ], [loading, openViewPlan]);

  const planActions =
    React.useMemo<RowAction<PlanRow>[]>(() => [
      {
        label: "View details",
        icon: <Eye className="size-4" />,
        onClick: (row) => void openViewPlan(row),
      },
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
    ], [openEdit, openViewPlan]);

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
      const res = await deleteLeavePlan(
        deleteTarget.leavePlanId
      );

      setDeleteTarget(null);

      toast.success(
        res?.message || "Leave Config deleted."
      );

      await reload();
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Unable to delete Leave Config.";
      setPlansError(msg);
      toast.error(msg);
      setDeleteTarget(null);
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
    <div className="flex min-h-full w-full min-w-0 flex-col bg-card dark:bg-background">
      <Tabs
        value={tab}
        onValueChange={(value) =>
          setTab(value as SetupTab)
        }
        className="flex min-h-0 w-full min-w-0 flex-1 flex-col gap-0"
      >
        {/* SHARED TABS */}

        <div className="min-w-0 border-b border-[#e2e5ea] bg-white px-4 md:px-8">
          <TabsList
            aria-label="Leave Setup masters"
            className="h-auto min-w-0 max-w-full justify-start gap-4 overflow-x-auto border-0 bg-transparent p-0 shadow-none sm:gap-6"
          >
            {MASTER_TABS.map((item) => (
              <TabsTrigger
                key={item.value}
                value={item.value}
                className="min-h-12 shrink-0 cursor-pointer rounded-none border-0 bg-transparent px-1.5 py-3.5 text-sm font-medium text-[#526071] shadow-none hover:text-[#25364b] data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-[#25364b] data-[state=active]:shadow-none data-[state=active]:after:bg-[#78afbf]"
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
          className="mt-0 flex min-h-0 flex-1 flex-col p-4 md:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-[0_4px_0_rgba(30,41,75,.03),0_12px_26px_rgba(30,41,75,.06)] dark:border-slate-800 dark:bg-card">
            <div className="relative w-full sm:max-w-sm">
              <Input
                placeholder="Search leave types..."
                value={typeSearch}
                onChange={(e) =>
                  setTypeSearch(e.target.value)
                }
                startIcon={
                  <Search className="h-4 w-4 text-slate-400" />
                }
                className="h-9 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-4 text-xs font-medium text-[#252d55] outline-none transition-colors focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 cursor-pointer gap-2 rounded-xl border-slate-200 px-3 text-xs font-semibold text-[#252d55]"
                  >
                    <Filter className="size-3.5" />
                    Filters
                    {(statusFilter !== "ALL" ||
                      hoursFilter !== "ALL" ||
                      docFilter !== "ALL") && (
                      <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#252d55] text-[10px] font-bold text-white">
                        {
                          [
                            statusFilter !== "ALL",
                            hoursFilter !== "ALL",
                            docFilter !== "ALL",
                          ].filter(Boolean).length
                        }
                      </span>
                    )}
                  </Button>
                </PopoverTrigger>

                <PopoverContent
                  align="end"
                  className="w-72 space-y-4 rounded-xl p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Filter Leave Types
                    </span>
                    {(statusFilter !== "ALL" ||
                      hoursFilter !== "ALL" ||
                      docFilter !== "ALL") && (
                      <button
                        type="button"
                        onClick={() => {
                          setStatusFilter("ALL");
                          setHoursFilter("ALL");
                          setDocFilter("ALL");
                        }}
                        className="cursor-pointer text-xs font-semibold text-blue-600 hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-600">
                      Status
                    </Label>
                    <select
                      aria-label="Filter by status"
                      value={statusFilter}
                      onChange={(e) =>
                        setStatusFilter(
                          e.target.value as
                            | "ALL"
                            | "ACTIVE"
                            | "INACTIVE"
                        )
                      }
                      className="flex h-9 w-full cursor-pointer rounded-md border border-input bg-background px-2.5 text-xs font-medium"
                    >
                      <option value="ALL">
                        All Statuses
                      </option>
                      <option value="ACTIVE">
                        Active
                      </option>
                      <option value="INACTIVE">
                        Inactive
                      </option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-600">
                      Time Tracking
                    </Label>
                    <select
                      aria-label="Filter by entry mode"
                      value={hoursFilter}
                      onChange={(e) =>
                        setHoursFilter(
                          e.target.value as
                            | "ALL"
                            | "HOURS"
                            | "DAYS"
                        )
                      }
                      className="flex h-9 w-full cursor-pointer rounded-md border border-input bg-background px-2.5 text-xs font-medium"
                    >
                      <option value="ALL">
                        All Tracking Modes
                      </option>
                      <option value="HOURS">
                        Hourly
                      </option>
                      <option value="DAYS">
                        Daily
                      </option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-600">
                      Supporting Document
                    </Label>
                    <select
                      aria-label="Filter by document requirement"
                      value={docFilter}
                      onChange={(e) =>
                        setDocFilter(
                          e.target.value as
                            | "ALL"
                            | "REQUIRED"
                            | "OPTIONAL"
                        )
                      }
                      className="flex h-9 w-full cursor-pointer rounded-md border border-input bg-background px-2.5 text-xs font-medium"
                    >
                      <option value="ALL">
                        All Document Rules
                      </option>
                      <option value="REQUIRED">
                        Required
                      </option>
                      <option value="OPTIONAL">
                        Optional
                      </option>
                    </select>
                  </div>
                </PopoverContent>
              </Popover>

              <button
                type="button"
                disabled={
                  loading ||
                  filteredTypes.length === 0
                }
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                onClick={() =>
                  exportCsv(
                    filteredTypes,
                    typeColumns,
                    "leave-types"
                  )
                }
              >
                <Download size={14} />
                Export CSV
              </button>

              <Button
                type="button"
                size="sm"
                className="cursor-pointer"
                disabled={loading || saving}
                onClick={openCreateType}
              >
                <Plus className="mr-2 size-4" />
                Add Leave Type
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
            data={loading ? skeletonTypes : filteredTypes}
            keyField="leaveTypeId"
            loading={false}
            rowActions={loading ? undefined : typeActions}
            className="flex-1 [&>div:last-child]:flex [&>div:last-child]:flex-1 [&>div:last-child]:flex-col [&_[data-slot=table-container]]:flex-1 [&_tbody_td]:!font-normal [&_tbody_tr]:!h-[64px]"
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
          className="mt-0 flex min-h-0 flex-1 flex-col p-4 md:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-[0_4px_0_rgba(30,41,75,.03),0_12px_26px_rgba(30,41,75,.06)] dark:border-slate-800 dark:bg-card">
            <div className="relative w-full sm:max-w-sm">
              <Input
                placeholder="Search leave config..."
                value={planSearch}
                onChange={(e) =>
                  setPlanSearch(e.target.value)
                }
                startIcon={
                  <Search className="h-4 w-4 text-slate-400" />
                }
                className="h-9 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-4 text-xs font-medium text-[#252d55] outline-none transition-colors focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 cursor-pointer gap-2 rounded-xl border-slate-200 px-3 text-xs font-semibold text-[#252d55]"
                  >
                    <Filter className="size-3.5" />
                    Filters
                    {(planLeaveTypeFilter !== "ALL" ||
                      planUnitFilter !== "ALL" ||
                      planTypeFilter !== "ALL") && (
                      <span className="inline-flex size-5 items-center justify-center rounded-full bg-[#252d55] text-[10px] font-bold text-white">
                        {
                          [
                            planLeaveTypeFilter !== "ALL",
                            planUnitFilter !== "ALL",
                            planTypeFilter !== "ALL",
                          ].filter(Boolean).length
                        }
                      </span>
                    )}
                  </Button>
                </PopoverTrigger>

                <PopoverContent
                  align="end"
                  className="w-72 space-y-4 rounded-xl p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Filter Leave Config
                    </span>
                    {(planLeaveTypeFilter !== "ALL" ||
                      planUnitFilter !== "ALL" ||
                      planTypeFilter !== "ALL") && (
                      <button
                        type="button"
                        onClick={() => {
                          setPlanLeaveTypeFilter("ALL");
                          setPlanUnitFilter("ALL");
                          setPlanTypeFilter("ALL");
                        }}
                        className="cursor-pointer text-xs font-semibold text-blue-600 hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-600">
                      Leave Type
                    </Label>
                    <select
                      aria-label="Filter by leave type"
                      value={planLeaveTypeFilter}
                      onChange={(e) =>
                        setPlanLeaveTypeFilter(
                          e.target.value
                        )
                      }
                      className="flex h-9 w-full cursor-pointer rounded-md border border-input bg-background px-2.5 text-xs font-medium"
                    >
                      <option value="ALL">
                        All Leave Types
                      </option>
                      {types.map((type) => (
                        <option
                          key={type.leaveTypeId}
                          value={type.leaveTypeId}
                        >
                          {type.leaveTypeName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-600">
                      Plan Type
                    </Label>
                    <select
                      aria-label="Filter by plan type"
                      value={planTypeFilter}
                      onChange={(e) =>
                        setPlanTypeFilter(e.target.value)
                      }
                      className="flex h-9 w-full cursor-pointer rounded-md border border-input bg-background px-2.5 text-xs font-medium"
                    >
                      <option value="ALL">
                        All Plan Types
                      </option>
                      <option value="ACCRUAL">
                        ACCRUAL
                      </option>
                      <option value="GRADE">
                        GRADE
                      </option>
                      <option value="DESIGNATION">
                        DESIGNATION
                      </option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-600">
                      Entitlement Unit
                    </Label>
                    <select
                      aria-label="Filter by entitlement unit"
                      value={planUnitFilter}
                      onChange={(e) =>
                        setPlanUnitFilter(
                          e.target.value as
                            | "ALL"
                            | "DAYS"
                            | "HOURS"
                        )
                      }
                      className="flex h-9 w-full cursor-pointer rounded-md border border-input bg-background px-2.5 text-xs font-medium"
                    >
                      <option value="ALL">
                        All Units
                      </option>
                      <option value="DAYS">
                        Days
                      </option>
                      <option value="HOURS">
                        Hours
                      </option>
                    </select>
                  </div>
                </PopoverContent>
              </Popover>

              <button
                type="button"
                disabled={
                  loading ||
                  filteredPlanRows.length === 0
                }
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                onClick={() =>
                  exportCsv(
                    filteredPlanRows,
                    planColumns,
                    "leave-config"
                  )
                }
              >
                <Download size={14} />
                Export CSV
              </button>

              <Button
                type="button"
                size="sm"
                className="cursor-pointer"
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
            data={loading ? skeletonPlans : filteredPlanRows}
            keyField="leavePlanId"
            loading={false}
            rowActions={loading ? undefined : planActions}
            className="flex-1 [&>div:last-child]:flex [&>div:last-child]:flex-1 [&>div:last-child]:flex-col [&_[data-slot=table-container]]:flex-1 [&_tbody_td]:!font-normal [&_tbody_tr]:!h-[64px]"
            pageSize={10}
            pageSizeOptions={[10, 20, 50]}
            emptyMessage="No leave configurations found."
          />
        </TabsContent>

        {/* ============================================= */}
        {/* PLAN ELIGIBILITY TAB */}
        {/* ============================================= */}

        <TabsContent
          value="eligibility"
          className="mt-0 flex min-h-0 flex-1 flex-col gap-4 p-4 md:p-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-card">
            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <Label className="text-xs">Leave Plan</Label>
                <select
                  value={newEligPlanId}
                  onChange={(e) => setNewEligPlanId(e.target.value)}
                  className="mt-1 flex h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs"
                >
                  <option value="">Select Leave Plan...</option>
                  {planRows.map((p) => (
                    <option key={p.leavePlanId} value={p.leavePlanId}>
                      {p.leaveTypeName} ({p.planType} · {p.entitlementUnit})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label className="text-xs">Employment Type</Label>
                <Input
                  value={newEligEmpType}
                  onChange={(e) => setNewEligEmpType(e.target.value)}
                  placeholder="PERMANENT / CONTRACT"
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div>
                <Label className="text-xs">Min Service Days</Label>
                <Input
                  type="number"
                  min={0}
                  value={newEligMinService}
                  onChange={(e) => setNewEligMinService(e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              className="cursor-pointer"
              disabled={saving || !newEligPlanId}
              onClick={async () => {
                try {
                  setSaving(true);
                  await createLeavePlanEligibility({
                    leavePlanId: newEligPlanId,
                    employmentType: newEligEmpType.trim() || "PERMANENT",
                    minServiceDays: Number(newEligMinService || 0),
                  });
                  toast.success("Plan eligibility rule added.");
                  await reload();
                } catch (err) {
                  toast.error(
                    err instanceof Error ? err.message : "Failed to add rule."
                  );
                } finally {
                  setSaving(false);
                }
              }}
            >
              <Plus className="mr-1.5 size-4" />
              Add Eligibility Rule
            </Button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-card">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 text-slate-600 dark:bg-slate-900">
                <tr>
                  <th className="px-4 py-3 font-semibold">Leave Type / Plan</th>
                  <th className="px-4 py-3 font-semibold">Employment Type</th>
                  <th className="px-4 py-3 font-semibold">Min Service Days</th>
                  <th className="px-4 py-3 font-semibold">Effective From</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {eligibilities.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-10 text-center text-muted-foreground"
                    >
                      No custom eligibility restrictions configured (all active employees are eligible by default).
                    </td>
                  </tr>
                ) : (
                  eligibilities.map((el) => (
                    <tr key={el.eligibilityId}>
                      <td className="px-4 py-3 font-medium">
                        {el.leaveTypeName || el.planCode || el.leavePlanId}
                      </td>
                      <td className="px-4 py-3">
                        {el.employmentType || "All Types"}
                      </td>
                      <td className="px-4 py-3">{el.minServiceDays} days</td>
                      <td className="px-4 py-3">{el.effectiveFrom || "—"}</td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 text-rose-600"
                          onClick={async () => {
                            await deleteLeavePlanEligibility(el.eligibilityId);
                            toast.success("Eligibility rule removed.");
                            await reload();
                          }}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>

        {/* ============================================= */}
        {/* HOLIDAY CALENDARS TAB */}
        {/* ============================================= */}

        <TabsContent
          value="holidays"
          className="mt-0 flex min-h-0 flex-1 flex-col gap-4 p-4 md:p-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-card">
            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label className="text-xs">Holiday Date</Label>
                <Input
                  type="date"
                  value={newHolidayDate}
                  onChange={(e) => setNewHolidayDate(e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div>
                <Label className="text-xs">Holiday Name</Label>
                <Input
                  value={newHolidayName}
                  onChange={(e) => setNewHolidayName(e.target.value)}
                  placeholder="e.g. UAE National Day"
                  className="mt-1 h-9 text-xs"
                />
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              className="cursor-pointer"
              disabled={saving || !newHolidayDate || !newHolidayName.trim()}
              onClick={async () => {
                try {
                  setSaving(true);
                  await createHolidayDay({
                    holidayDate: newHolidayDate,
                    holidayName: newHolidayName.trim(),
                  });
                  setNewHolidayDate("");
                  setNewHolidayName("");
                  toast.success("Public holiday added to calendar.");
                  await reload();
                } catch (err) {
                  toast.error(
                    err instanceof Error
                      ? err.message
                      : "Failed to add public holiday."
                  );
                } finally {
                  setSaving(false);
                }
              }}
            >
              <Plus className="mr-1.5 size-4" />
              Add Public Holiday
            </Button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-card">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 text-slate-600 dark:bg-slate-900">
                <tr>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Holiday Name</th>
                  <th className="px-4 py-3 font-semibold">Calendar</th>
                  <th className="px-4 py-3 font-semibold">Day Fraction</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {holidayDays.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-10 text-center text-muted-foreground"
                    >
                      No custom public holidays added yet. Add a public holiday above to exclude it from working day calculations.
                    </td>
                  </tr>
                ) : (
                  holidayDays.map((h) => (
                    <tr key={h.holidayDayId}>
                      <td className="px-4 py-3 font-semibold">
                        {h.holidayDate}
                      </td>
                      <td className="px-4 py-3">{h.holidayName}</td>
                      <td className="px-4 py-3">
                        {h.calendarName || "UAE Public Holidays"}
                      </td>
                      <td className="px-4 py-3">
                        {h.holidayFraction === 1 ? "Full Day" : "Half Day"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 text-rose-600"
                          onClick={async () => {
                            await deleteHolidayDay(h.holidayDayId);
                            toast.success("Public holiday removed.");
                            await reload();
                          }}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>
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
              Authoritative record from masters.tbl_Leave_Type.
            </DialogDescription>
          </DialogHeader>

          {selectedType && (
            <div className="space-y-4 py-2 text-sm">
              {loadingTypeDetails && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  Refreshing details...
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Leave Type Code</Label>
                  <p className="mt-1 text-foreground">
                    {selectedType.leaveTypeCode}
                  </p>
                </div>

                <div>
                  <Label>Display Order</Label>
                  <p className="mt-1 text-foreground">
                    {selectedType.displayOrder ?? 0}
                  </p>
                </div>
              </div>

              <div>
                <Label>Leave Type Name</Label>
                <p className="mt-1 text-foreground">
                  {selectedType.leaveTypeName}
                </p>
              </div>

              <div>
                <Label>Description</Label>
                <p className="mt-1 whitespace-pre-wrap text-slate-600">
                  {selectedType.leaveTypeDescription ||
                    selectedType.description ||
                    "—"}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs">
                <div>
                  <span className="text-muted-foreground">
                    Past Dates:
                  </span>{" "}
                  <span className="font-semibold text-slate-800">
                    {selectedType.pastDay
                      ? "Allowed"
                      : "Blocked"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    Current Day:
                  </span>{" "}
                  <span className="font-semibold text-slate-800">
                    {selectedType.currentDay
                      ? "Allowed"
                      : "Blocked"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    Future Dates:
                  </span>{" "}
                  <span className="font-semibold text-slate-800">
                    {selectedType.futureDay
                      ? "Allowed"
                      : "Blocked"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    Same Start/End Date:
                  </span>{" "}
                  <span className="font-semibold text-slate-800">
                    {selectedType.sameDate
                      ? "Allowed"
                      : "Blocked"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    Hourly Tracking:
                  </span>{" "}
                  <span className="font-semibold text-slate-800">
                    {selectedType.hoursEntry
                      ? "Enabled"
                      : "Disabled"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    Supporting Document:
                  </span>{" "}
                  <span className="font-semibold text-slate-800">
                    {selectedType.requiresDocument
                      ? "Required"
                      : "Optional"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Status</Label>
                  <p className="mt-1 text-slate-700">
                    {selectedType.isDeleted
                      ? "Deleted"
                      : selectedType.isActive
                        ? "Active"
                        : "Inactive"}
                  </p>
                </div>

                {selectedType.createdBy && (
                  <div>
                    <Label>Created By</Label>
                    <p className="mt-1 text-slate-700">
                      {selectedType.createdBy}
                      {selectedType.createdDate
                        ? ` (${selectedType.createdDate})`
                        : ""}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          <DialogFooter>
            {selectedType && !selectedType.isDeleted && (
              <Button
                type="button"
                variant="outline"
                className="cursor-pointer"
                onClick={() => {
                  const target = selectedType;
                  setSelectedType(null);
                  openEditType(target);
                }}
              >
                <Pencil className="mr-2 size-4" />
                Edit
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              className="cursor-pointer"
              onClick={() => setSelectedType(null)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============================================= */}
      {/* CREATE / EDIT LEAVE TYPE DIALOG */}
      {/* ============================================= */}

      <Dialog
        open={typeDialogOpen}
        onOpenChange={(open) => {
          if (!saving) setTypeDialogOpen(open);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle>
              {editingTypeId
                ? "Edit Leave Type"
                : "Add Leave Type"}
            </DialogTitle>

            <DialogDescription>
              Configure the Leave Type master details
              and booking rules.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(event) => void saveType(event)}
            className="space-y-5"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Leave Type Code *">
                <Input
                  required
                  minLength={2}
                  maxLength={50}
                  placeholder="e.g. ANNUAL"
                  value={typeForm.leaveTypeCode}
                  onChange={(event) =>
                    setTypeValue(
                      "leaveTypeCode",
                      event.target.value.toUpperCase()
                    )
                  }
                />
              </FormField>

              <FormField label="Leave Type Name *">
                <Input
                  required
                  minLength={2}
                  maxLength={150}
                  placeholder="e.g. Annual Leave"
                  value={typeForm.leaveTypeName}
                  onChange={(event) =>
                    setTypeValue(
                      "leaveTypeName",
                      event.target.value
                    )
                  }
                />
              </FormField>

              <FormField label="Display Order">
                <Input
                  type="number"
                  min={0}
                  step={1}
                  value={typeForm.displayOrder}
                  onChange={(event) =>
                    setTypeValue(
                      "displayOrder",
                      event.target.value
                    )
                  }
                />
              </FormField>
            </div>

            <FormField label="Description">
              <textarea
                rows={3}
                maxLength={500}
                placeholder="Detailed description or policy notes (optional, max 500 characters)"
                value={typeForm.leaveTypeDescription}
                onChange={(event) =>
                  setTypeValue(
                    "leaveTypeDescription",
                    event.target.value
                  )
                }
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </FormField>

            <div className="grid gap-3 border-t border-border/60 pt-4 sm:grid-cols-2">
              {(
                [
                  [
                    "pastDay",
                    "Allow Past Dates Application",
                  ],
                  [
                    "currentDay",
                    "Allow Current Day Application",
                  ],
                  [
                    "futureDay",
                    "Allow Future Dates Application",
                  ],
                  [
                    "sameDate",
                    "Allow Same Start/End Date",
                  ],
                  [
                    "hoursEntry",
                    "Enable Hourly Time-Tracking",
                  ],
                  [
                    "requiresDocument",
                    "Requires Supporting Document",
                  ],
                  ["isActive", "Active Status"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center gap-3 text-sm"
                >
                  <Checkbox
                    checked={typeForm[key]}
                    onCheckedChange={(checked) =>
                      setTypeValue(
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

            {typeFormError && (
              <p
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {typeFormError}
              </p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                className="cursor-pointer"
                disabled={saving}
                onClick={() => setTypeDialogOpen(false)}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                className="cursor-pointer"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingTypeId
                    ? "Save Changes"
                    : "Add Leave Type"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ============================================= */}
      {/* DELETE LEAVE TYPE CONFIRMATION */}
      {/* ============================================= */}

      <AlertDialog
        open={deleteTypeTarget !== null}
        onOpenChange={(open) => {
          if (!open && !saving) {
            setDeleteTypeTarget(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete Leave Type?
            </AlertDialogTitle>

            <AlertDialogDescription>
              This will soft-delete{" "}
              <span className="font-semibold">
                {deleteTypeTarget?.leaveTypeName} (
                {deleteTypeTarget?.leaveTypeCode})
              </span>
              . Deletion is blocked if any active Leave
              Config references this Leave Type.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel
              className="cursor-pointer"
              disabled={saving}
            >
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              className="cursor-pointer"
              disabled={saving}
              onClick={(event) => {
                event.preventDefault();
                void confirmDeleteType();
              }}
            >
              {saving
                ? "Deleting..."
                : "Delete Leave Type"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ============================================= */}
      {/* LEAVE CONFIG DETAILS DIALOG */}
      {/* ============================================= */}

      <Dialog
        open={selectedPlan !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedPlan(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Leave Config Details
            </DialogTitle>

            <DialogDescription>
              Authoritative record from leave.tbl_Leave_Plan.
            </DialogDescription>
          </DialogHeader>

          {selectedPlan && (
            <div className="space-y-4 py-2 text-sm">
              {loadingPlanDetails && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  Refreshing details...
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Leave Type</Label>
                  <p className="mt-1 text-foreground">
                    {selectedPlan.leaveTypeName}
                  </p>
                </div>

                <div>
                  <Label>Plan Type</Label>
                  <p className="mt-1 text-foreground">
                    {selectedPlan.planType}
                  </p>
                </div>

                <div>
                  <Label>Entitlement Unit</Label>
                  <p className="mt-1 text-foreground">
                    {selectedPlan.entitlementUnit}
                  </p>
                </div>

                <div>
                  <Label>Annual Entitlement</Label>
                  <p className="mt-1 text-foreground">
                    {displayNumber(
                      selectedPlan.annualEntitlement
                    )}
                  </p>
                </div>

                <div>
                  <Label>Accrual Frequency</Label>
                  <p className="mt-1 text-foreground">
                    {selectedPlan.accrualFrequency || "—"}
                  </p>
                </div>

                <div>
                  <Label>Accrual Rate</Label>
                  <p className="mt-1 text-foreground">
                    {displayNumber(
                      selectedPlan.accrualRate
                    )}
                  </p>
                </div>

                <div>
                  <Label>Carryforward Limit</Label>
                  <p className="mt-1 text-foreground">
                    {displayNumber(
                      selectedPlan.carryforwardLimit
                    )}
                  </p>
                </div>

                <div>
                  <Label>Carryforward Expiry (Months)</Label>
                  <p className="mt-1 text-foreground">
                    {displayNumber(
                      selectedPlan.carryforwardExpiryMonths
                    )}
                  </p>
                </div>

                <div>
                  <Label>Waiting Period (Days)</Label>
                  <p className="mt-1 text-foreground">
                    {displayNumber(
                      selectedPlan.waitingPeriodDays
                    )}
                  </p>
                </div>

                <div>
                  <Label>Advance Notice (Days)</Label>
                  <p className="mt-1 text-foreground">
                    {displayNumber(
                      selectedPlan.advanceNoticeDays
                    )}
                  </p>
                </div>

                <div>
                  <Label>Min Request Units</Label>
                  <p className="mt-1 text-foreground">
                    {displayNumber(
                      selectedPlan.minRequestUnits
                    )}
                  </p>
                </div>

                <div>
                  <Label>Max Request Units</Label>
                  <p className="mt-1 text-foreground">
                    {displayNumber(
                      selectedPlan.maxRequestUnits
                    )}
                  </p>
                </div>
              </div>

              {selectedPlan.fiscalYearId && (
                <div>
                  <Label>Fiscal Year ID</Label>
                  <p className="mt-1 text-foreground">
                    {selectedPlan.fiscalYearId}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs">
                <div>
                  <span className="text-muted-foreground">
                    Half-Day Leave:
                  </span>{" "}
                  <span className="font-semibold text-slate-800">
                    {selectedPlan.allowHalfDay
                      ? "Allowed"
                      : "Blocked"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    Non-Working Days:
                  </span>{" "}
                  <span className="font-semibold text-slate-800">
                    {selectedPlan.excludeNonWorkingDays
                      ? "Excluded"
                      : "Included"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    Public Holidays:
                  </span>{" "}
                  <span className="font-semibold text-slate-800">
                    {selectedPlan.excludePublicHolidays
                      ? "Excluded"
                      : "Included"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">
                    Supporting Document:
                  </span>{" "}
                  <span className="font-semibold text-slate-800">
                    {selectedPlan.requiresDocument
                      ? "Required"
                      : "Optional"}
                  </span>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            {selectedPlan && (
              <Button
                type="button"
                variant="outline"
                className="cursor-pointer"
                onClick={() => {
                  const target = selectedPlan;
                  setSelectedPlan(null);
                  openEdit(target);
                }}
              >
                <Pencil className="mr-2 size-4" />
                Edit
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              className="cursor-pointer"
              onClick={() => setSelectedPlan(null)}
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
                        (type.isActive !== false &&
                          !type.isDeleted) ||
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
                className="cursor-pointer"
                disabled={saving}
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                className="cursor-pointer"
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
            <AlertDialogCancel
              className="cursor-pointer"
              disabled={saving}
            >
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              className="cursor-pointer"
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
