"use client";

import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calendar as CalendarIcon,
  Plus,
  Star,
  Trash2,
} from "lucide-react";

import {
  EntityPicker,
  MoneyNumberField,
  OrgUnitPicker,
} from "@/components/oms/employees/form-kit";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { EmployeeRecord } from "@/components/oms/employees/employee-store";
import type { HrmsRow } from "@/components/oms/employees/employee-hrms";
import type {
  FormSectionDef,
  RequiredFieldMissing,
  SectionState,
} from "@/lib/employees/form/types";
import { cn } from "@/lib/utils";
import { orgUnitsApi } from "@/lib/api/organization";
import {
  entityOptions,
  type StepFormController,
} from "./StepShellPrimitives";

export type Step6SectionId =
  | "employment"
  | "placement"
  | "workSetup"
  | "contractProbation"
  | "approvalRights";

const EMPLOYMENT_TYPES = [
  "PERMANENT",
  "FIXED_TERM",
  "TEMPORARY",
  "PART_TIME",
  "INTERN",
];

const EMPLOYMENT_STATUSES = ["ACTIVE", "ON_LEAVE", "INACTIVE"];

const ORGANISATION_TYPES = [
  "Government",
  "Government-owned",
  "Private",
  "Other",
];

const END_OF_SERVICE_OPTIONS = [
  "None",
  "End of service benefit",
  "Gratuity",
];

const SHIFT_OPTIONS = [
  "General Shift",
  "Morning Shift",
  "Night Shift",
  "Rotating Shift",
];

const WORK_ARRANGEMENTS = ["ONSITE", "HYBRID", "REMOTE"];

const APPLICATION_TYPES = ["Leave", "Purchase", "Travel", "Other"];

const APPROVER_ROLES = ["Manager", "Department head", "HR"];

const PRIORITY_LABELS = [
  "Novice",
  "Beginner",
  "Competent",
  "Proficient",
  "Expert",
];

const STATUS_BADGE_MAP: Record<
  SectionState,
  { label: string; className: string }
> = {
  complete: {
    label: "Complete",
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
  not_applicable: {
    label: "None recorded",
    className: "border-primary/30 bg-primary/10 text-foreground",
  },
  in_progress: {
    label: "In progress",
    className:
      "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300",
  },
  needs_attention: {
    label: "Required missing",
    className:
      "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300",
  },
  optional: {
    label: "Optional",
    className: "border-border bg-muted/40 text-muted-foreground",
  },
  locked: {
    label: "Restricted",
    className: "border-border bg-muted/40 text-muted-foreground",
  },
  not_started: {
    label: "Not started",
    className: "border-border bg-muted/40 text-muted-foreground",
  },
};

function parseIsoDate(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [y, m, d] = value.split("-").map(Number);
  const parsed = new Date(y, m - 1, d);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function FieldLabel({
  htmlFor,
  label,
  required,
}: {
  htmlFor?: string;
  label: string;
  required?: boolean;
}) {
  return (
    <label htmlFor={htmlFor} className="block text-xs font-medium text-foreground">
      {label}
      {required && (
        <>
          <span
            aria-hidden="true"
            className="ml-0.5 text-rose-600 dark:text-rose-400"
          >
            *
          </span>
          <span className="sr-only"> required</span>
        </>
      )}
    </label>
  );
}

function DateInputControl({
  id,
  testId,
  ariaLabel,
  value,
  onChange,
  disabled,
  errorText,
}: {
  id: string;
  testId?: string;
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  errorText?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const selectedDate = React.useMemo(() => parseIsoDate(value), [value]);

  return (
    <div className="space-y-1">
      <div className="relative flex items-center">
        <Input
          id={id}
          data-testid={testId}
          aria-label={ariaLabel}
          type="date"
          inputSize="md"
          disabled={disabled}
          value={value}
          aria-invalid={!!errorText}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 rounded-xl bg-background pr-10 text-sm [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
        />
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Open ${ariaLabel.toLowerCase()} calendar`}
              disabled={disabled}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <CalendarIcon className="size-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-auto p-0">
            <Calendar
              mode="single"
              selected={selectedDate}
              defaultMonth={selectedDate}
              onSelect={(date) => {
                if (date) {
                  onChange(formatIsoDate(date));
                  setOpen(false);
                }
              }}
            />
          </PopoverContent>
        </Popover>
      </div>
      {errorText && (
        <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
          {errorText}
        </p>
      )}
    </div>
  );
}

function SelectControl({
  id,
  ariaLabel,
  placeholder = "Select...",
  value,
  options,
  onChange,
  disabled,
}: {
  id?: string;
  ariaLabel: string;
  placeholder?: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <Select
      value={value || undefined}
      onValueChange={onChange}
      disabled={disabled}
    >
      <SelectTrigger
        id={id}
        aria-label={ariaLabel}
        size="md"
        className="h-10 w-full rounded-xl bg-background text-sm"
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function PillChoiceGroup({
  label,
  required,
  value,
  options,
  onChange,
  disabled,
  errorText,
  activeTone = "primary",
}: {
  label: string;
  required?: boolean;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  disabled?: boolean;
  errorText?: string;
  activeTone?: "primary" | "secondary";
}) {
  return (
    <div className="space-y-1.5">
      <FieldLabel label={label} required={required} />
      <div
        role="radiogroup"
        aria-label={label}
        className="flex flex-wrap items-center gap-2"
      >
        {options.map((option) => {
          const isSelected = value === option;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onChange(option)}
              className={cn(
                "h-9 rounded-lg border px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50",
                isSelected
                  ? activeTone === "secondary"
                    ? "border-secondary bg-secondary font-semibold text-white"
                    : "border-primary bg-primary/15 font-semibold text-foreground"
                  : "border-border bg-background text-foreground hover:bg-muted",
              )}
            >
              {option}
            </button>
          );
        })}
      </div>
      {errorText && (
        <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
          {errorText}
        </p>
      )}
    </div>
  );
}

function SwitchRowField({
  id,
  label,
  required,
  checked,
  onCheckedChange,
  disabled,
}: {
  id: string;
  label: string;
  required?: boolean;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <FieldLabel htmlFor={id} label={label} required={required} />
      <div className="flex h-10 items-center gap-2.5">
        <Switch
          id={id}
          aria-label={label}
          checked={checked}
          disabled={disabled}
          onCheckedChange={onCheckedChange}
        />
        <span className="text-xs font-medium text-foreground">
          {checked ? "Yes" : "No"}
        </span>
      </div>
    </div>
  );
}

function Step6Header({
  title,
  description,
  status,
}: {
  title: string;
  description: string;
  status: SectionState;
}) {
  const badge = STATUS_BADGE_MAP[status] || STATUS_BADGE_MAP.not_started;

  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
      <div>
        <h3 className="text-base font-bold text-foreground">{title}</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
      <span
        className={cn(
          "inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium",
          badge.className,
        )}
      >
        {badge.label}
      </span>
    </div>
  );
}

function Step6Footer({
  prevLabel,
  onPrev,
  nextLabel,
  onNext,
  nextDisabled,
  rightSlot,
}: {
  prevLabel?: string;
  onPrev?: () => void;
  nextLabel?: string;
  onNext?: () => void;
  nextDisabled?: boolean;
  rightSlot?: React.ReactNode;
}) {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
      <div>
        {prevLabel && onPrev && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onPrev}
            className="h-9 gap-1.5 rounded-xl border-border bg-muted/30 px-3.5 text-xs font-semibold text-foreground hover:bg-muted"
          >
            <ArrowLeft className="size-3.5" />
            <span>{prevLabel}</span>
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {rightSlot}
        {nextLabel && onNext && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={nextDisabled}
            onClick={onNext}
            className="h-9 gap-1.5 rounded-xl border-primary/30 bg-primary/10 px-4 text-xs font-semibold text-foreground hover:bg-primary/20 disabled:opacity-50"
          >
            <span>{nextLabel}</span>
            <ArrowRight className="size-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}

export interface Step6JobApprovalSectionProps {
  section: FormSectionDef;
  state: StepFormController;
  status: SectionState;
  missing: RequiredFieldMissing[];
  mode: "create" | "edit" | "view";
  onNavigateSection: (sectionId: string) => void;
}

type LiveOrgUnit = { id: string; name: string; parentId?: string; path: string };

function PlacementOrgUnitField({
  value,
  errorText,
  readOnly,
  onSelect,
}: {
  value: string;
  errorText?: string;
  readOnly: boolean;
  onSelect: (unit: LiveOrgUnit | undefined, rawValue: string | null) => void;
}) {
  const [units, setUnits] = React.useState<LiveOrgUnit[]>([]);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    orgUnitsApi
      .getUnits({ pageSize: 200, isActive: true }, controller.signal)
      .then((res) => {
        if (cancelled) return;
        const rows = Array.isArray(res?.data) ? res.data : [];
        const byId = new Map(rows.map((u) => [u.orgUnitId, u]));
        const mapped: LiveOrgUnit[] = rows.map((u) => {
          const names: string[] = [];
          let cur: (typeof rows)[number] | undefined = u;
          let depth = 0;
          while (cur && depth < 10) {
            names.unshift(cur.name);
            cur = cur.parentOrgUnitId ? byId.get(cur.parentOrgUnitId) : undefined;
            depth += 1;
          }
          return {
            id: u.orgUnitId,
            name: u.name,
            parentId: u.parentOrgUnitId ?? undefined,
            path: names.join(" > "),
          };
        });
        setUnits(mapped);
        setLoadError(null);
      })
      .catch((err) => {
        if (cancelled || controller.signal.aborted) return;
        console.error("Failed to load organisation units:", err);
        setLoadError("Could not load organisation units.");
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  return (
    <OrgUnitPicker
      label="Organisation unit"
      units={units}
      value={value}
      required
      errorText={errorText || loadError || undefined}
      readOnly={readOnly}
      onChange={(nextValue) => {
        const unit = units.find((item) => item.id === nextValue);
        onSelect(unit, nextValue);
      }}
    />
  );
}

export function Step6JobApprovalSection({
  section,
  state,
  status,
  missing,
  mode,
  onNavigateSection,
}: Step6JobApprovalSectionProps) {
  const fullState = state.state;
  const { employee, extras } = fullState.data;
  const sectionId = section.id as Step6SectionId;
  const readOnly = mode === "view";

  const get = (key: string) => extras.fields[key] || "";
  const set = (key: string, value: string) => state.setExtrasField(key, value);
  const emp = (key: keyof EmployeeRecord) =>
    employee[key] == null ? "" : String(employee[key]);
  const setEmp = (key: keyof EmployeeRecord, value: unknown) =>
    state.setEmployeeField(key, value);
  const error = (key: string) =>
    fullState.ui.attemptedCreate
      ? missing.find((item) => item.fieldKey === key)?.message
      : undefined;

  if (sectionId === "employment") {
    return (
      <section
        id="sec-employment"
        aria-labelledby="heading-employment"
        className="space-y-5"
      >
        <Step6Header
          title="Employment"
          description="Joining date, employee type, status and legal employer."
          status={status}
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <FieldLabel
              htmlFor="field-dateOfJoin"
              label="Joining date"
              required
            />
            <DateInputControl
              id="field-dateOfJoin"
              testId="field-dateOfJoin"
              ariaLabel="Joining date"
              value={emp("dateOfJoin")}
              disabled={readOnly}
              errorText={error("dateOfJoin")}
              onChange={(value) => setEmp("dateOfJoin", value)}
            />
          </div>

          <PillChoiceGroup
            label="Employment type"
            required
            value={emp("employmentType")}
            options={EMPLOYMENT_TYPES}
            disabled={readOnly}
            errorText={error("employmentType")}
            onChange={(value) => setEmp("employmentType", value)}
          />

          <PillChoiceGroup
            label="Status"
            required
            value={emp("status")}
            options={EMPLOYMENT_STATUSES}
            disabled={readOnly}
            errorText={error("status")}
            activeTone="secondary"
            onChange={(value) => setEmp("status", value)}
          />

          <div className="space-y-1.5">
            <FieldLabel
              htmlFor="field-companyName"
              label="Legal employer"
              required
            />
            <Input
              id="field-companyName"
              data-testid="field-companyName"
              inputSize="md"
              placeholder="e.g. DIEZ Operations LLC"
              disabled={readOnly}
              value={emp("companyName")}
              aria-invalid={!!error("companyName")}
              onChange={(event) => setEmp("companyName", event.target.value)}
              className="h-10 rounded-xl bg-background text-sm"
            />
            {error("companyName") && (
              <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                {error("companyName")}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <FieldLabel
              htmlFor="field-offerLetter"
              label="Offer letter reference"
              required
            />
            <Input
              id="field-offerLetter"
              data-testid="field-offerLetter"
              inputSize="md"
              placeholder="e.g. OFR-2026-0419"
              disabled={readOnly}
              value={get("offerLetter")}
              aria-invalid={!!error("offerLetter")}
              onChange={(event) => set("offerLetter", event.target.value)}
              className="h-10 rounded-xl bg-background text-sm"
            />
            {error("offerLetter") && (
              <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                {error("offerLetter")}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <FieldLabel
              htmlFor="field-organisationType"
              label="Organisation type"
            />
            <SelectControl
              id="field-organisationType"
              ariaLabel="Organisation type"
              value={get("organisationType")}
              options={ORGANISATION_TYPES}
              disabled={readOnly}
              onChange={(value) => set("organisationType", value)}
            />
          </div>

          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-endOfService" label="End of service" />
            <SelectControl
              id="field-endOfService"
              ariaLabel="End of service"
              value={get("endOfService")}
              options={END_OF_SERVICE_OPTIONS}
              disabled={readOnly}
              onChange={(value) => set("endOfService", value)}
            />
          </div>
        </div>

        <Step6Footer
          nextLabel="Save & Next: Placement"
          nextDisabled={missing.length > 0}
          onNext={() => onNavigateSection("placement")}
        />
      </section>
    );
  }

  if (sectionId === "placement") {
    return (
      <section
        id="sec-placement"
        aria-labelledby="heading-placement"
        className="space-y-5"
      >
        <Step6Header
          title="Placement"
          description="Organisation unit, designation, grade and reporting manager."
          status={status}
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <PlacementOrgUnitField
            value={get("orgUnitId") || get("orgUnit") || emp("businessUnit")}
            errorText={error("businessUnit")}
            readOnly={readOnly}
            onSelect={(unit, fallbackValue) => {
              const selected = unit?.name || fallbackValue || "";
              const unitId = unit?.id || fallbackValue || "";
              set("orgUnit", selected);
              set("orgUnitId", unitId);
              setEmp("businessUnit", selected);
              setEmp("department", selected);
              setEmp("section", unit?.path || selected);
              setEmp("costCenter", get("costCenter") || "");
            }}
          />

          <EntityPicker
            label="Designation"
            entities={entityOptions("designation")}
            value={get("designationId") || emp("position")}
            required
            errorText={error("position")}
            readOnly={readOnly}
            onChange={(value) => {
              set("designationId", value || "");
              setEmp("position", value || "");
            }}
          />

          <EntityPicker
            label="Grade"
            entities={entityOptions("grade")}
            value={get("gradeId") || emp("gradeNumber")}
            readOnly={readOnly}
            onChange={(value) => {
              const grade = entityOptions("grade").find(
                (option) => option.value === value || option.id === value,
              );
              set("gradeId", value || "");
              setEmp("gradeNumber", value || "");
              setEmp("gradeName", grade?.label || "");
            }}
          />

          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-gradeName" label="Grade name" />
            <Input
              id="field-gradeName"
              inputSize="md"
              placeholder="Auto-filled or custom grade label"
              disabled={readOnly}
              value={emp("gradeName")}
              onChange={(event) => setEmp("gradeName", event.target.value)}
              className="h-10 rounded-xl bg-background text-sm"
            />
          </div>

          <EntityPicker
            label="Reporting manager"
            entities={entityOptions("manager")}
            value={get("reportingManagerId") || emp("reportingManager")}
            required
            errorText={error("reportingManager")}
            readOnly={readOnly}
            onChange={(value) => {
              set("reportingManagerId", value || "");
              setEmp("reportingManager", value || "");
            }}
          />

          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-plantManager" label="Plant manager" />
            <Input
              id="field-plantManager"
              inputSize="md"
              placeholder="Optional"
              disabled={readOnly}
              value={emp("plantManager")}
              onChange={(event) => setEmp("plantManager", event.target.value)}
              className="h-10 rounded-xl bg-background text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <FieldLabel
              htmlFor="field-plantAdmin"
              label="Plant administrator"
            />
            <Input
              id="field-plantAdmin"
              inputSize="md"
              placeholder="Optional"
              disabled={readOnly}
              value={emp("plantAdmin")}
              onChange={(event) => setEmp("plantAdmin", event.target.value)}
              className="h-10 rounded-xl bg-background text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-branchHead" label="Branch head" />
            <Input
              id="field-branchHead"
              inputSize="md"
              placeholder="Optional"
              disabled={readOnly}
              value={emp("branchHead")}
              onChange={(event) => setEmp("branchHead", event.target.value)}
              className="h-10 rounded-xl bg-background text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-costCenter" label="Cost centre" />
            <Input
              id="field-costCenter"
              inputSize="md"
              placeholder="e.g. CC-1040-DXB"
              disabled={readOnly}
              value={emp("costCenter")}
              onChange={(event) => setEmp("costCenter", event.target.value)}
              className="h-10 rounded-xl bg-background text-sm"
            />
          </div>
        </div>

        <Step6Footer
          prevLabel="Employment"
          onPrev={() => onNavigateSection("employment")}
          nextLabel="Save & Next: Work setup"
          nextDisabled={missing.length > 0}
          onNext={() => onNavigateSection("workSetup")}
        />
      </section>
    );
  }

  if (sectionId === "workSetup") {
    return (
      <section
        id="sec-workSetup"
        aria-labelledby="heading-workSetup"
        className="space-y-5"
      >
        <Step6Header
          title="Work setup"
          description="Location, shift, arrangement, overtime and attendance rules."
          status={status}
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <FieldLabel
              htmlFor="field-location"
              label="Work location"
              required
            />
            <Input
              id="field-location"
              data-testid="field-location"
              inputSize="md"
              placeholder="e.g. Dubai Airport Freezone, Bldg 5"
              disabled={readOnly}
              value={emp("location")}
              aria-invalid={!!error("location")}
              onChange={(event) => setEmp("location", event.target.value)}
              className="h-10 rounded-xl bg-background text-sm"
            />
            {error("location") && (
              <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                {error("location")}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-siteCode" label="Site code" />
            <Input
              id="field-siteCode"
              inputSize="md"
              placeholder="e.g. DXB-HQ-05"
              disabled={readOnly}
              value={emp("siteCode")}
              onChange={(event) => setEmp("siteCode", event.target.value)}
              className="h-10 rounded-xl bg-background text-sm"
            />
          </div>

          <PillChoiceGroup
            label="Shift"
            required
            value={emp("shift")}
            options={SHIFT_OPTIONS}
            disabled={readOnly}
            errorText={error("shift")}
            onChange={(value) => setEmp("shift", value)}
          />

          <PillChoiceGroup
            label="Work arrangement"
            required
            value={emp("workArrangement")}
            options={WORK_ARRANGEMENTS}
            disabled={readOnly}
            errorText={error("workArrangement")}
            onChange={(value) => setEmp("workArrangement", value)}
          />

          <SwitchRowField
            id="field-otEligible"
            label="Overtime eligible"
            required
            checked={employee.otEligible}
            disabled={readOnly}
            onCheckedChange={(checked) => setEmp("otEligible", checked)}
          />

          <SwitchRowField
            id="field-attendanceRequired"
            label="Attendance tracking"
            required
            checked={employee.attendanceRequired ?? false}
            disabled={readOnly}
            onCheckedChange={(checked) =>
              setEmp("attendanceRequired", checked)
            }
          />

          <SwitchRowField
            id="field-outsourced"
            label="Outsourced"
            required
            checked={employee.outsourced}
            disabled={readOnly}
            onCheckedChange={(checked) => setEmp("outsourced", checked)}
          />

          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-machineCode" label="Machine code" />
            <Input
              id="field-machineCode"
              inputSize="md"
              placeholder="e.g. BIO-00412"
              disabled={readOnly}
              value={get("machineCode")}
              onChange={(event) => set("machineCode", event.target.value)}
              className="h-10 rounded-xl bg-background text-sm"
            />
          </div>

          {employee.otEligible && (
            <MoneyNumberField
              label="Overtime rate"
              readOnly={readOnly}
              value={get("overtimeRate")}
              onChange={(value) =>
                set("overtimeRate", value == null ? "" : String(value))
              }
              currency="AED/hour"
            />
          )}

          {employee.outsourced && (
            <EntityPicker
              label="Vendor"
              required
              entities={entityOptions("vendor")}
              value={emp("outsourceVendor")}
              errorText={error("outsourceVendor")}
              readOnly={readOnly}
              onChange={(value) => {
                set("vendorId", value || "");
                setEmp("outsourceVendor", value || "");
              }}
            />
          )}

          <SwitchRowField
            id="field-fullTimeAvailability"
            label="Full-time availability"
            checked={get("fullTimeAvailability") === "Yes"}
            disabled={readOnly}
            onCheckedChange={(checked) =>
              set("fullTimeAvailability", checked ? "Yes" : "No")
            }
          />

          <SwitchRowField
            id="field-portalAccess"
            label="Portal access requested"
            checked={get("portalAccess") === "Yes"}
            disabled={readOnly}
            onCheckedChange={(checked) =>
              set("portalAccess", checked ? "Yes" : "No")
            }
          />
        </div>

        <Step6Footer
          prevLabel="Placement"
          onPrev={() => onNavigateSection("placement")}
          nextLabel="Save & Next: Contract"
          nextDisabled={missing.length > 0}
          onNext={() => onNavigateSection("contractProbation")}
        />
      </section>
    );
  }

  if (sectionId === "contractProbation") {
    const probationApplies = get("probationApplicable") === "Yes";

    const addMonthsToJoinDate = (months: number) => {
      const base = emp("dateOfJoin") || formatIsoDate(new Date());
      const end = new Date(`${base}T00:00:00`);
      if (Number.isNaN(end.getTime())) return;
      end.setMonth(end.getMonth() + months);
      setEmp("contractEndDate", formatIsoDate(end));
    };

    return (
      <section
        id="sec-contractProbation"
        aria-labelledby="heading-contractProbation"
        className="space-y-5"
      >
        <Step6Header
          title="Contract and probation"
          description="Contract end date, probation months and confirmation timelines."
          status={status}
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <FieldLabel
              htmlFor="field-contractEndDate"
              label="Contract end date"
            />
            <DateInputControl
              id="field-contractEndDate"
              ariaLabel="Contract end date"
              value={emp("contractEndDate")}
              disabled={readOnly}
              errorText={error("contractEndDate")}
              onChange={(value) => setEmp("contractEndDate", value)}
            />
          </div>

          <div className="space-y-1.5">
            <FieldLabel
              htmlFor="field-probationMonths"
              label="Probation months"
            />
            <Input
              id="field-probationMonths"
              type="number"
              inputSize="md"
              placeholder="e.g. 6"
              disabled={readOnly}
              value={get("probationMonths")}
              onChange={(event) => {
                const value = event.target.value;
                set("probationMonths", value);
                if (emp("dateOfJoin") && Number(value) > 0) {
                  const end = new Date(`${emp("dateOfJoin")}T00:00:00`);
                  end.setMonth(end.getMonth() + Number(value));
                  set("probationEndDate", formatIsoDate(end));
                }
              }}
              className="h-10 rounded-xl bg-background text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <FieldLabel
              htmlFor="field-confirmationDate"
              label="Confirmation date"
            />
            <DateInputControl
              id="field-confirmationDate"
              ariaLabel="Confirmation date"
              value={get("confirmationDate")}
              disabled={readOnly}
              errorText={error("confirmationDate")}
              onChange={(value) => set("confirmationDate", value)}
            />
          </div>

          <SwitchRowField
            id="field-probationApplicable"
            label="Probation applies"
            checked={probationApplies}
            disabled={readOnly}
            onCheckedChange={(checked) => {
              set("probationApplicable", checked ? "Yes" : "No");
              if (checked && emp("dateOfJoin")) {
                const end = new Date(`${emp("dateOfJoin")}T00:00:00`);
                end.setMonth(
                  end.getMonth() + Number(get("probationMonths") || 3),
                );
                set("probationEndDate", formatIsoDate(end));
              }
            }}
          />

          {probationApplies && (
            <div className="space-y-1.5">
              <FieldLabel
                htmlFor="field-probationEndDate"
                label="Probation end date"
              />
              <DateInputControl
                id="field-probationEndDate"
                ariaLabel="Probation end date"
                value={get("probationEndDate")}
                disabled={readOnly}
                errorText={error("probationEndDate")}
                onChange={(value) => set("probationEndDate", value)}
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { months: 6, label: "+6 months" },
            { months: 12, label: "+1 year" },
            { months: 24, label: "+2 years" },
          ].map((preset) => (
            <Button
              key={preset.months}
              type="button"
              variant="outline"
              size="sm"
              disabled={readOnly}
              onClick={() => addMonthsToJoinDate(preset.months)}
              className="h-8 rounded-lg border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-muted"
            >
              {preset.label}
            </Button>
          ))}
        </div>

        {mode === "edit" && (
          <details className="rounded-xl border border-border p-4">
            <summary className="cursor-pointer text-sm font-semibold text-foreground">
              HR record
            </summary>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <FieldLabel
                  htmlFor="field-lastDateVerified"
                  label="Last date verified"
                />
                <DateInputControl
                  id="field-lastDateVerified"
                  ariaLabel="Last date verified"
                  value={get("lastDateVerified")}
                  onChange={(value) => set("lastDateVerified", value)}
                />
              </div>
              <div className="space-y-1.5">
                <FieldLabel
                  htmlFor="field-changeReason"
                  label="Change reason"
                />
                <Input
                  id="field-changeReason"
                  inputSize="md"
                  value={get("changeReason")}
                  onChange={(event) => set("changeReason", event.target.value)}
                  className="h-10 rounded-xl bg-background text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="field-adPath" label="AD path" />
                <Input
                  id="field-adPath"
                  inputSize="md"
                  value={get("adPath")}
                  onChange={(event) => set("adPath", event.target.value)}
                  className="h-10 rounded-xl bg-background text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <FieldLabel
                  htmlFor="field-organisationReference"
                  label="Organisation reference"
                />
                <Input
                  id="field-organisationReference"
                  inputSize="md"
                  value={get("organisationReference")}
                  onChange={(event) =>
                    set("organisationReference", event.target.value)
                  }
                  className="h-10 rounded-xl bg-background text-sm"
                />
              </div>
            </div>
          </details>
        )}

        <Step6Footer
          prevLabel="Work setup"
          onPrev={() => onNavigateSection("workSetup")}
          nextLabel="Save & Next: Approvals"
          onNext={() => onNavigateSection("approvalRights")}
        />
      </section>
    );
  }

  return (
    <Step6ApprovalRightsSection
      state={state}
      status={status}
      readOnly={readOnly}
      onNavigateSection={onNavigateSection}
    />
  );
}

function Step6ApprovalRightsSection({
  state,
  status,
  readOnly,
  onNavigateSection,
}: {
  state: StepFormController;
  status: SectionState;
  readOnly: boolean;
  onNavigateSection: (sectionId: string) => void;
}) {
  const fullState = state.state;
  const entries = (fullState.data.extras.lists.approvalRights ||
    []) as HrmsRow[];
  const markedNone = !!fullState.ui.noneFlags.approvalRights;
  const [draft, setDraft] = React.useState<{
    applicationType: string;
    approverRole: string;
    priority: number;
  } | null>(null);

  const saveEntry = () => {
    if (!draft?.applicationType || !draft.approverRole) return;
    state.setList("approvalRights", [
      ...entries,
      {
        id: `approvalRights-${entries.length + 1}-${draft.applicationType}`,
        applicationType: draft.applicationType,
        approverRole: draft.approverRole,
        priority: String(draft.priority),
      },
    ]);
    setDraft(null);
  };

  return (
    <section
      id="sec-approvalRights"
      aria-labelledby="heading-approvalRights"
      className="space-y-5"
    >
      <Step6Header
        title="Approval rights"
        description="Application types and workflow delegation rights."
        status={status}
      />

      <p className="text-xs text-muted-foreground">
        Reference only; these entries do not run live workflows.
      </p>

      {!readOnly && (
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            size="sm"
            onClick={() =>
              setDraft({ applicationType: "", approverRole: "", priority: 3 })
            }
            className="h-9 gap-1.5 rounded-xl bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary-dark"
          >
            <Plus className="size-3.5" />
            <span>Add approval right</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-pressed={markedNone}
            onClick={() => {
              setDraft(null);
              state.toggleNoneFlag("approvalRights");
            }}
            className={cn(
              "h-9 rounded-xl border-border px-4 text-xs font-semibold",
              markedNone
                ? "border-primary bg-primary/10 text-foreground"
                : "bg-card text-foreground hover:bg-muted",
            )}
          >
            {markedNone ? "Marked: None recorded" : "None recorded"}
          </Button>
        </div>
      )}

      {draft && !readOnly && (
        <div
          role="group"
          aria-label="New approval right"
          className="space-y-4 rounded-xl border border-border bg-muted/15 p-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <FieldLabel
                htmlFor="approval-applicationType"
                label="Application type"
              />
              <SelectControl
                id="approval-applicationType"
                ariaLabel="Application type"
                value={draft.applicationType}
                options={APPLICATION_TYPES}
                onChange={(value) =>
                  setDraft((d) => (d ? { ...d, applicationType: value } : d))
                }
              />
            </div>

            <div className="space-y-1.5">
              <FieldLabel
                htmlFor="approval-approverRole"
                label="Approver role"
              />
              <SelectControl
                id="approval-approverRole"
                ariaLabel="Approver role"
                value={draft.approverRole}
                options={APPROVER_ROLES}
                onChange={(value) =>
                  setDraft((d) => (d ? { ...d, approverRole: value } : d))
                }
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-foreground">
                Priority
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
                <Star className="size-3 fill-amber-500 text-amber-500" />
                {PRIORITY_LABELS[draft.priority - 1] || "Competent"} (
                {draft.priority}/5)
              </span>
            </div>
            <div className="flex items-center gap-1" role="radiogroup" aria-label="Priority">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={draft.priority === star}
                  aria-label={`Priority ${star} of 5`}
                  onClick={() =>
                    setDraft((d) => (d ? { ...d, priority: star } : d))
                  }
                  className="rounded p-0.5 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Star
                    className={cn(
                      "size-5",
                      star <= draft.priority
                        ? "fill-amber-500 text-amber-500"
                        : "text-muted-foreground/30",
                    )}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={!draft.applicationType || !draft.approverRole}
              onClick={saveEntry}
              className="h-9 rounded-xl bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary-dark disabled:opacity-50"
            >
              Save entry
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDraft(null)}
              className="h-9 rounded-xl border-border bg-card px-4 text-xs font-semibold"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {entries.length > 0 && (
        <ul className="space-y-2">
          {entries.map((row) => (
            <li
              key={row.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-xs"
            >
              <div className="min-w-0">
                <p className="truncate font-semibold text-foreground">
                  {row.applicationType} · {row.approverRole}
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  Priority: {PRIORITY_LABELS[Number(row.priority) - 1] || "Competent"} (
                  {row.priority || 3}/5)
                </p>
              </div>
              {!readOnly && (
                <button
                  type="button"
                  aria-label="Remove approval right"
                  onClick={() =>
                    state.setList(
                      "approvalRights",
                      entries.filter((item) => item.id !== row.id),
                    )
                  }
                  className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-1.5">
        <FieldLabel
          htmlFor="field-approvalRole"
          label="Default approval role"
        />
        <SelectControl
          id="field-approvalRole"
          ariaLabel="Default approval role"
          value={fullState.data.extras.fields.approvalRole || ""}
          options={APPROVER_ROLES}
          disabled={readOnly}
          onChange={(value) => state.setExtrasField("approvalRole", value)}
        />
      </div>

      <Step6Footer
        prevLabel="Contract and probation"
        onPrev={() => onNavigateSection("contractProbation")}
        rightSlot={
          !readOnly && (
            <Button
              type="button"
              size="sm"
              onClick={() => state.setTouched("approvalRights")}
              className="h-9 rounded-xl bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary-dark"
            >
              Save approval settings
            </Button>
          )
        }
      />
    </section>
  );
}
