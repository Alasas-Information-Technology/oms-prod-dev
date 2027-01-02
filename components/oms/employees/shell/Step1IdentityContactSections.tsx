"use client";

import * as React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calendar as CalendarIcon,
  Camera,
  CheckCircle2,
  Languages as LanguagesIcon,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";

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
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { AvatarUploader } from "@/components/oms/employees/photo";
import type { HrmsRow } from "@/components/oms/employees/employee-hrms";
import type { EmployeeRecord } from "@/components/oms/employees/employee-store";
import type { RequiredFieldMissing } from "@/lib/employees/form/types";
import type { useEmployeeFormState } from "@/lib/employees/form/use-employee-form-state";
import { getFieldValue } from "@/lib/employees/form/progress-engine";
import { checkWorkEmail } from "@/lib/api/employees";
import { cn } from "@/lib/utils";
import { Icon } from "@iconify/react";
import Link from "next/link";

const COUNTRY_LIST = [
  "United Arab Emirates",
  "India",
  "Pakistan",
  "Philippines",
  "Egypt",
  "United Kingdom",
  "United States",
  "Saudi Arabia",
  "Jordan",
  "Other",
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const EMERGENCY_RELATIONS = ["Spouse", "Parent", "Child", "Sibling", "Other"];

const LANGUAGE_OPTIONS = [
  "Arabic",
  "English",
  "Hindi",
  "Urdu",
  "Malayalam",
  "Tamil",
  "Telugu",
  "French",
  "Other",
];

const inputClass =
  "h-10 rounded-xl bg-muted/40 text-sm focus-visible:bg-background";

const selectTriggerClass =
  "h-10 w-full rounded-xl bg-muted/40 text-sm focus-visible:bg-background";

function parseIsoDate(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime()) ? undefined : date;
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
          <span aria-hidden="true" className="ml-0.5 text-rose-600 dark:text-rose-400">
            *
          </span>
          <span className="sr-only"> required</span>
        </>
      )}
    </label>
  );
}

function Step1SectionHeader({
  title,
  description,
  requiredRemaining,
  hasRequiredFields,
  optionalBadge,
  rightAction,
}: {
  title: string;
  description: string;
  requiredRemaining?: number;
  hasRequiredFields?: boolean;
  optionalBadge?: boolean;
  rightAction?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
      <div>
        <h3 className="text-base font-bold text-foreground">{title}</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>

      {rightAction ? (
        rightAction
      ) : hasRequiredFields ? (
        requiredRemaining && requiredRemaining > 0 ? (
          <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
            {requiredRemaining} required
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
            <CheckCircle2 className="size-3.5" />
            Complete
          </span>
        )
      ) : optionalBadge ? (
        <span className="inline-flex items-center rounded-full border border-border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground">
          Optional
        </span>
      ) : null}
    </div>
  );
}

function Step1FooterNav({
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
            <span>Next: {nextLabel}</span>
            <ArrowRight className="size-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}

function SegmentedOptionGrid({
  label,
  required,
  value,
  options,
  onChange,
  disabled,
  columnsClass,
}: {
  label: string;
  required?: boolean;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  disabled?: boolean;
  columnsClass: string;
}) {
  return (
    <div className="space-y-1.5">
      <FieldLabel label={label} required={required} />
      <div
        role="radiogroup"
        aria-label={label}
        className={cn("grid gap-2", columnsClass)}
      >
        {options.map((opt) => {
          const isSelected = value === opt;
          return (
            <button
              key={opt}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onChange(opt)}
              className={cn(
                "h-10 rounded-xl border px-3 text-xs font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60",
                isSelected
                  ? "border-primary bg-primary/12 font-semibold text-foreground ring-1 ring-primary/40"
                  : "border-border bg-muted/40 text-foreground hover:bg-muted",
              )}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DateInput({
  id,
  testId,
  ariaLabel,
  calendarAriaLabel,
  value,
  onChange,
  disabled,
}: {
  id: string;
  testId?: string;
  ariaLabel: string;
  calendarAriaLabel: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const selectedDate = React.useMemo(() => parseIsoDate(value), [value]);

  return (
    <Input
      id={id}
      data-testid={testId}
      aria-label={ariaLabel}
      type="date"
      inputSize="md"
      disabled={disabled}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={cn(
        inputClass,
        "pr-10 [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none",
      )}
      endIcon={
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={calendarAriaLabel}
              disabled={disabled}
              className="flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
            >
              <CalendarIcon className="size-4" />
            </button>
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
      }
    />
  );
}

function SelectControl({
  id,
  testId,
  ariaLabel,
  placeholder,
  value,
  options,
  onChange,
  disabled,
}: {
  id?: string;
  testId?: string;
  ariaLabel: string;
  placeholder: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <Select value={value || undefined} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger
        id={id}
        data-testid={testId}
        aria-label={ariaLabel}
        size="md"
        className={selectTriggerClass}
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

function SwitchControl({
  id,
  checked,
  onCheckedChange,
  disabled,
  ariaLabel,
}: {
  id: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel: string;
}) {
  return (
    <Switch
      id={id}
      aria-label={ariaLabel}
      disabled={disabled}
      checked={checked}
      onCheckedChange={onCheckedChange}
    />
  );
}

export type EmployeeFormController = ReturnType<typeof useEmployeeFormState>;

export interface Step1SectionProps {
  sectionId: "identity" | "personal" | "contact" | "languages" | "additional";
  state: EmployeeFormController;
  missing: RequiredFieldMissing[];
  mode: "create" | "edit" | "view";
  onNavigateSection: (sectionId: string) => void;
  nextStepTitle?: string;
  stepHasMissing?: boolean;
  onContinueStep?: () => void;
}

export function Step1IdentityContactSection({
  sectionId,
  state,
  missing,
  mode,
  onNavigateSection,
  nextStepTitle,
  stepHasMissing = false,
  onContinueStep,
}: Step1SectionProps) {
  const fullState = state.state;
  const { employee, extras } = fullState.data;
  const readOnly = mode === "view";

  const get = (key: string) => extras.fields[key] || "";
  const set = (key: string, value: string) => state.setExtrasField(key, value);
  const setMany = (fields: Record<string, string>) => {
    state.setMultipleExtrasFields(fields);
  };
  const emp = (key: keyof EmployeeRecord) =>
    employee[key] == null ? "" : String(employee[key]);
  const setEmp = (key: keyof EmployeeRecord, value: unknown) =>
    state.setEmployeeField(key, value);

  const namePart = (key: "firstName" | "middleName" | "lastName") =>
    extras.fields[key] !== undefined
      ? extras.fields[key]
      : String(getFieldValue(fullState.data, key) || "");

  const setNamePart = (
    key: "firstName" | "middleName" | "lastName",
    value: string,
  ) => {
    set(key, value);
    const nextParts = {
      firstName: key === "firstName" ? value : namePart("firstName"),
      middleName: key === "middleName" ? value : namePart("middleName"),
      lastName: key === "lastName" ? value : namePart("lastName"),
    };
    setEmp(
      "fullName",
      [nextParts.firstName, nextParts.middleName, nextParts.lastName]
        .filter(Boolean)
        .join(" "),
    );
  };

  const errorFor = (fieldKey: string) =>
    fullState?.ui?.attemptedCreate
      ? missing.find((item) => item.fieldKey === fieldKey)?.message
      : undefined;

  if (sectionId === "identity") {
    const firstName = namePart("firstName");
    const middleName = namePart("middleName");
    const lastName = namePart("lastName");
    const hasEnteredName = Boolean(
      firstName.trim() || middleName.trim() || lastName.trim(),
    );
    const previewName = hasEnteredName
      ? [get("title"), firstName, middleName, lastName].filter(Boolean).join(" ")
      : "";
    const remainingCount = ["employeeId", "firstName", "lastName"].filter(
      (key) => missing.some((item) => item.fieldKey === key),
    ).length;

    return (
      <section id="sec-identity" aria-labelledby="heading-identity" className="space-y-5">
        <Step1SectionHeader
          title="Identity"
          description="Required: Employee number, First name, Last name."
          hasRequiredFields
          requiredRemaining={remainingCount}
        />

        {/* Profile photo + Name preview banner */}
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-muted/20 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <div className="relative rounded-full border border-dashed border-border p-1">
              <AvatarUploader
                mode={mode === "edit" ? "edit" : "create"}
                canEdit={!readOnly}
                fullName={[firstName, lastName].filter(Boolean).join(" ") || "Employee"}
                size={58}
                currentPhotoUrl={get("photoPreviewUrl") || ""}
                onDraftPhotoChanged={(draft) => {
                  if (draft) {
                    set("photoFileId", draft.stagingId);
                    set("photoPreviewUrl", draft.previewUrl);
                    set("photoCrop", JSON.stringify(draft.crop));
                  } else {
                    set("photoFileId", "");
                    set("photoPreviewUrl", "");
                    set("photoCrop", "");
                  }
                }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-0.5 -bottom-0.5 flex size-6 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-xs"
              >
                <Camera className="size-3" />
              </span>
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Profile photo</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                JPG or PNG up to 2 MB. Optional during onboarding.
              </p>
            </div>
          </div>

          <div className="sm:text-right" aria-live="polite">
            <p className="text-xs text-muted-foreground">Name preview</p>
            <p className="mt-0.5 text-base font-bold text-foreground">
              {previewName || "Enter a name below"}
            </p>
          </div>
        </div>

        {/* Row 1: Title + Employee number */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SegmentedOptionGrid
            label="Title"
            value={get("title")}
            options={["Mr", "Mrs", "Ms", "Dr"]}
            onChange={(value) => {
              const nextTitle = get("title") === value ? "" : value;
              set("title", nextTitle);
            }}
            disabled={readOnly}
            columnsClass="grid-cols-4"
          />

          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-employeeId" label="Employee number" required />
            <div className="relative flex items-center">
              <Input
                id="field-employeeId"
                data-testid="field-employeeId"
                type="text"
                inputSize="md"
                value={emp("employeeId")}
                disabled={readOnly}
                placeholder="e.g. EMP-2026-0412"
                aria-invalid={!!errorFor("employeeId")}
                onChange={(event) => setEmp("employeeId", event.target.value)}
                className={cn(inputClass, "pr-20 font-mono")}
              />
              {!readOnly && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const year = new Date().getFullYear();
                    const suffix = String(Math.floor(1000 + Math.random() * 9000));
                    setEmp("employeeId", `EMP-${year}-${suffix}`);
                  }}
                  className="absolute right-1.5 h-7 rounded-lg bg-primary/15 px-2.5 text-[11px] font-semibold text-foreground hover:bg-primary/25"
                >
                  Auto-fill
                </Button>
              )}
            </div>
            {errorFor("employeeId") && (
              <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                {errorFor("employeeId")}
              </p>
            )}
          </div>
        </div>

        {/* Row 2: First / Middle / Last name */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-firstName" label="First name" required />
            <Input
              id="field-firstName"
              data-testid="field-firstName"
              type="text"
              inputSize="md"
              autoComplete="given-name"
              placeholder="First name"
              disabled={readOnly}
              value={firstName}
              aria-invalid={!!errorFor("firstName")}
              onChange={(event) => setNamePart("firstName", event.target.value)}
              className={inputClass}
            />
            {errorFor("firstName") && (
              <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                {errorFor("firstName")}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-middleName" label="Middle name" />
            <Input
              id="field-middleName"
              data-testid="field-middleName"
              type="text"
              inputSize="md"
              placeholder="Optional"
              disabled={readOnly}
              value={middleName}
              onChange={(event) => setNamePart("middleName", event.target.value)}
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-lastName" label="Last name" required />
            <Input
              id="field-lastName"
              data-testid="field-lastName"
              type="text"
              inputSize="md"
              autoComplete="family-name"
              placeholder="Last name"
              disabled={readOnly}
              value={lastName}
              aria-invalid={!!errorFor("lastName")}
              onChange={(event) => setNamePart("lastName", event.target.value)}
              className={inputClass}
            />
            {errorFor("lastName") && (
              <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                {errorFor("lastName")}
              </p>
            )}
          </div>
        </div>

        <Step1FooterNav
          nextLabel="Personal details"
          nextDisabled={remainingCount > 0}
          onNext={() => onNavigateSection("personal")}
        />
      </section>
    );
  }

  if (sectionId === "personal") {
    const heightVal = Number(get("height")) || 170;
    const weightVal = Number(get("weight")) || 70;
    const remainingCount = ["nationality", "dateOfBirth", "gender"].filter(
      (key) => missing.some((item) => item.fieldKey === key),
    ).length;

    return (
      <section id="sec-personal" aria-labelledby="heading-personal" className="space-y-5">
        <Step1SectionHeader
          title="Personal"
          description="Required: Nationality, Date of birth, Gender."
          hasRequiredFields
          requiredRemaining={remainingCount}
        />

        {/* Row 1: Nationality, Date of birth, Country of birth */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-nationality" label="Nationality" required />
            <SelectControl
              id="field-nationality"
              testId="field-nationality"
              ariaLabel="Nationality"
              placeholder="Select country"
              disabled={readOnly}
              value={get("nationality")}
              options={COUNTRY_LIST}
              onChange={(value) => set("nationality", value)}
            />
            {errorFor("nationality") && (
              <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                {errorFor("nationality")}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-dateOfBirth" label="Date of birth" required />
            <DateInput
              id="field-dateOfBirth"
              testId="field-dateOfBirth"
              ariaLabel="Date of birth"
              calendarAriaLabel="Open date of birth calendar"
              disabled={readOnly}
              value={emp("dateOfBirth")}
              onChange={(value) => setEmp("dateOfBirth", value)}
            />
            {errorFor("dateOfBirth") && (
              <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                {errorFor("dateOfBirth")}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-countryOfBirth" label="Country of birth" />
            <SelectControl
              id="field-countryOfBirth"
              ariaLabel="Country of birth"
              placeholder="Select country"
              disabled={readOnly}
              value={get("countryOfBirth")}
              options={COUNTRY_LIST}
              onChange={(value) => set("countryOfBirth", value)}
            />
          </div>
        </div>

        {/* Row 2: Gender + Marital status */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SegmentedOptionGrid
            label="Gender"
            required
            value={get("gender")}
            options={["Male", "Female", "Other"]}
            onChange={(value) => set("gender", value)}
            disabled={readOnly}
            columnsClass="grid-cols-3"
          />

          <SegmentedOptionGrid
            label="Marital status"
            value={get("maritalStatus")}
            options={["Single", "Married", "Divorced", "Widowed"]}
            onChange={(value) => set("maritalStatus", value)}
            disabled={readOnly}
            columnsClass="grid-cols-2 sm:grid-cols-4"
          />
        </div>

        {/* Row 3: Blood group */}
        <SegmentedOptionGrid
          label="Blood group"
          value={get("bloodGroup").replace("−", "-")}
          options={BLOOD_GROUPS}
          onChange={(value) => set("bloodGroup", value)}
          disabled={readOnly}
          columnsClass="grid-cols-4 sm:grid-cols-8"
        />

        {/* Row 4: Height & Weight cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">
                Height (cm)
              </span>
              <span className="rounded-full bg-secondary px-3 py-0.5 text-xs font-bold tabular-nums text-white">
                {heightVal} cm
              </span>
            </div>
            <Slider
              aria-label="Height (cm)"
              min={120}
              max={220}
              step={1}
              value={[heightVal]}
              disabled={readOnly}
              onValueChange={([value]) => set("height", String(value))}
            />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>120 cm</span>
              <span>220 cm</span>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">
                Weight (kg)
              </span>
              <span className="rounded-full bg-secondary px-3 py-0.5 text-xs font-bold tabular-nums text-white">
                {weightVal} kg
              </span>
            </div>
            <Slider
              aria-label="Weight (kg)"
              min={40}
              max={180}
              step={1}
              value={[weightVal]}
              disabled={readOnly}
              onValueChange={([value]) => set("weight", String(value))}
            />
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>40 kg</span>
              <span>180 kg</span>
            </div>
          </div>
        </div>

        <Step1FooterNav
          prevLabel="Identity"
          onPrev={() => onNavigateSection("identity")}
          nextLabel="Contact & Address"
          nextDisabled={remainingCount > 0}
          onNext={() => onNavigateSection("contact")}
        />
      </section>
    );
  }

  if (sectionId === "contact") {
    return (
      <Step1ContactSection
        state={state}
        readOnly={readOnly}
        mode={mode}
        workEmailError={errorFor("workEmail")}
        remainingCount={missing.filter((item) => item.fieldKey === "workEmail").length}
        onNavigateSection={onNavigateSection}
        set={set}
        setMany={setMany}
        setEmp={setEmp}
        get={get}
      />
    );
  }

  if (sectionId === "languages") {
    return (
      <Step1LanguagesSection
        state={state}
        readOnly={readOnly}
        onNavigateSection={onNavigateSection}
      />
    );
  }

  // More details ("additional")
  const markedNone = !!fullState?.ui?.noneFlags?.additional;

  return (
    <section id="sec-additional" aria-labelledby="heading-additional" className="space-y-5">
      <Step1SectionHeader
        title="More details"
        description="Additional background and optional administrative notes."
        optionalBadge
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <FieldLabel htmlFor="field-previousNationality" label="Previous nationality" />
          <SelectControl
            id="field-previousNationality"
            ariaLabel="Previous nationality"
            placeholder="Select country"
            disabled={readOnly}
            value={get("previousNationality")}
            options={COUNTRY_LIST}
            onChange={(value) => set("previousNationality", value)}
          />
        </div>

        <div className="space-y-1.5">
          <FieldLabel htmlFor="field-regionOfBirth" label="Region of birth" />
          <Input
            id="field-regionOfBirth"
            type="text"
            inputSize="md"
            placeholder="State or province"
            disabled={readOnly}
            value={get("regionOfBirth")}
            onChange={(event) => set("regionOfBirth", event.target.value)}
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <FieldLabel htmlFor="field-firstPointOfEntry" label="First point of entry" />
          <Input
            id="field-firstPointOfEntry"
            type="text"
            inputSize="md"
            placeholder="Port or airport of entry"
            disabled={readOnly}
            value={get("firstPointOfEntry")}
            onChange={(event) => set("firstPointOfEntry", event.target.value)}
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <FieldLabel htmlFor="field-dateOfDeath" label="Date of death" />
          <DateInput
            id="field-dateOfDeath"
            testId="field-dateOfDeath"
            ariaLabel="Date of death"
            calendarAriaLabel="Open date of death calendar"
            disabled={readOnly}
            value={get("dateOfDeath")}
            onChange={(value) => set("dateOfDeath", value)}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <FieldLabel htmlFor="field-notes" label="Notes" />
        <Textarea
          id="field-notes"
          rows={3}
          disabled={readOnly}
          placeholder="Any additional onboarding context..."
          value={get("notes")}
          onChange={(event) => set("notes", event.target.value)}
          className="min-h-24 rounded-xl bg-muted/40 text-sm focus-visible:bg-background"
        />
      </div>

      <Step1FooterNav
        prevLabel="Languages"
        onPrev={() => onNavigateSection("languages")}
        nextLabel={nextStepTitle || "Career & records"}
        nextDisabled={stepHasMissing}
        onNext={onContinueStep}
        rightSlot={
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-pressed={markedNone}
            disabled={readOnly}
            onClick={() => state.toggleNoneFlag("additional")}
            className={cn(
              "h-9 rounded-xl border-border px-4 text-xs font-semibold",
              markedNone
                ? "border-primary bg-primary/10 text-foreground"
                : "bg-muted/30 text-foreground hover:bg-muted",
            )}
          >
            {markedNone ? 'Marked: None recorded' : 'Mark "None recorded"'}
          </Button>
        }
      />
    </section>
  );
}

function Step1ContactSection({
  state,
  readOnly,
  mode,
  workEmailError,
  remainingCount,
  onNavigateSection,
  set,
  setMany,
  setEmp,
  get,
}: {
  state: EmployeeFormController;
  readOnly: boolean;
  mode: "create" | "edit" | "view";
  workEmailError?: string;
  remainingCount: number;
  onNavigateSection: (sectionId: string) => void;
  set: (key: string, value: string) => void;
  setMany: (fields: Record<string, string>) => void;
  setEmp: (key: keyof EmployeeRecord, value: unknown) => void;
  get: (key: string) => string;
}) {
  const fullState = state.state;
  const workEmail = get("work_email") || get("workEmail");
  const trimmedEmail = (workEmail || "").trim().toLowerCase();
  const isEmailFormatValid =
    !trimmedEmail || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);
  const sendInvite = get("sendInvitationImmediately") !== "No";
  const sameAsPresent =
    get("same_as_present") === "" ? true : get("same_as_present") === "Yes";

  const [asyncEmailIssue, setAsyncEmailIssue] = React.useState<{
    email: string;
    message: string;
  } | null>(null);
  const [checkingForEmail, setCheckingForEmail] = React.useState<string | null>(
    null,
  );

  React.useEffect(() => {
    if (!trimmedEmail || !isEmailFormatValid) {
      return;
    }

    let active = true;
    const timer = setTimeout(async () => {
      if (!active) return;
      setCheckingForEmail(trimmedEmail);
      try {
        const res = await checkWorkEmail(trimmedEmail);
        if (!active) return;
        if (!res.available) {
          setAsyncEmailIssue({
            email: trimmedEmail,
            message:
              res.reason ||
              "This work email is already used by someone else: choose a different work email.",
          });
        } else {
          setAsyncEmailIssue(null);
        }
      } catch {
        // Ignore network errors while typing
      } finally {
        if (active) setCheckingForEmail(null);
      }
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [trimmedEmail, isEmailFormatValid]);

  const emergencyContacts = (fullState.data.extras.lists.emergencyContacts ||
    []) as HrmsRow[];
  const markedEmergencyNone = !!fullState.ui.noneFlags.emergencyContacts;
  const [showEmergencyDraft, setShowEmergencyDraft] = React.useState(false);
  const [emergencyDraft, setEmergencyDraft] = React.useState({
    name: "",
    relation: "",
    mobile: "",
    email: "",
  });

  const formatError =
    trimmedEmail && !isEmailFormatValid ? "Enter a valid work email." : null;
  const liveEmailError =
    formatError ||
    (asyncEmailIssue?.email === trimmedEmail ? asyncEmailIssue.message : null);
  const checkingEmail =
    Boolean(trimmedEmail) &&
    isEmailFormatValid &&
    checkingForEmail === trimmedEmail;
  const displayEmailError = workEmailError || liveEmailError;

  const updatePresentPart = (
    snakePart: "flat" | "building" | "postal" | "country" | "city" | "mobile",
    payloadKey: string,
    value: string,
  ) => {
    const patch: Record<string, string> = {
      [`present_${snakePart}`]: value,
      [payloadKey]: value,
    };
    if (sameAsPresent) {
      patch[`permanent_${snakePart}`] = value;
      patch[payloadKey.replace("present", "permanent")] = value;
    }
    setMany(patch);
    if (snakePart === "mobile") {
      setEmp("phone", value);
    }
  };

  const saveEmergency = () => {
    if (!emergencyDraft.name.trim()) return;
    const row = {
      id: `emergencyContacts-${Date.now()}`,
      name: emergencyDraft.name.trim(),
      contactName: emergencyDraft.name.trim(),
      relation: emergencyDraft.relation || "Other",
      relationship: emergencyDraft.relation || "Other",
      mobile: emergencyDraft.mobile.trim(),
      mobileNumber: emergencyDraft.mobile.trim(),
      email: emergencyDraft.email.trim(),
      emailAddress: emergencyDraft.email.trim(),
    };
    state.setList("emergencyContacts", [...emergencyContacts, row]);
    setEmergencyDraft({ name: "", relation: "", mobile: "", email: "" });
    setShowEmergencyDraft(false);
  };

  return (
    <section id="sec-contact" aria-labelledby="heading-contact" className="space-y-5">
      <Step1SectionHeader
        title="Contact & Address"
        description="Required: Work email. Also includes portal access, address, and emergency contacts."
        hasRequiredFields
        requiredRemaining={remainingCount}
      />

      {/* Emails */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <FieldLabel htmlFor="field-workEmail" label="Work email" required />
          <div className="relative">
            <Input
              id="field-workEmail"
              data-testid="field-workEmail"
              type="email"
              inputSize="md"
              placeholder="name@company.com"
              disabled={readOnly}
              value={workEmail}
              aria-invalid={!!displayEmailError}
              onChange={(event) => {
                const value = event.target.value;
                setMany({ work_email: value, workEmail: value });
                setEmp("email", value);
              }}
              className={cn(
                inputClass,
                "border-primary/60 bg-background focus-visible:border-primary",
              )}
            />
            {checkingEmail && (
              <span className="absolute right-3 top-2.5 text-[11px] text-muted-foreground">
                Checking…
              </span>
            )}
          </div>
          {displayEmailError && (
            <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
              {displayEmailError}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <FieldLabel htmlFor="field-personalEmail" label="Personal email" />
          <Input
            id="field-personalEmail"
            type="email"
            inputSize="md"
            placeholder="personal@domain.com"
            disabled={readOnly}
            value={get("personal_email") || get("personalEmail")}
            onChange={(event) =>
              setMany({
                personal_email: event.target.value,
                personalEmail: event.target.value,
              })
            }
            className={inputClass}
          />
        </div>
      </div>

      {/* Compact Sign-in & Portal Access Card */}
      {mode === "create" && (
        <div
          data-testid="account-preview-card"
          className="flex flex-col justify-between gap-3 rounded-xl border border-indigo-200/80 bg-indigo-50/40 px-4 py-3 sm:flex-row sm:items-center dark:border-indigo-900/50 dark:bg-indigo-950/20"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-foreground">
                Sign-in & Portal Access
              </span>
              <span
                data-testid="preview-account-status"
                className="rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground"
              >
                {sendInvite ? "INVITED" : "NOT_ACTIVATED"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Sign-in:{" "}
              <strong
                data-testid="preview-signin-name"
                className="font-semibold text-foreground"
              >
                {workEmail ? workEmail.trim().toLowerCase() : "Synced to work email"}
              </strong>{" "}
              · Role:{" "}
              <strong
                data-testid="preview-role"
                className="font-semibold text-foreground"
              >
                EMPLOYEE
              </strong>
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <SwitchControl
              id="invitation-toggle"
              ariaLabel="Send 7-day activation link"
              checked={sendInvite}
              disabled={readOnly}
              onCheckedChange={(checked) =>
                set("sendInvitationImmediately", checked ? "Yes" : "No")
              }
            />
            <label
              htmlFor="invitation-toggle"
              className="cursor-pointer text-xs font-medium text-foreground"
            >
              Send 7-day activation link
            </label>
          </div>
        </div>
      )}

      {/* Present Address */}
      <div className="space-y-4 border-t border-border pt-4">
        <h4 className="text-sm font-semibold text-foreground">Present address</h4>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-presentFlat" label="Flat / Unit" required />
            <Input
              id="field-presentFlat"
              type="text"
              inputSize="md"
              placeholder="e.g. Apt 402"
              disabled={readOnly}
              value={get("present_flat") || get("presentFlatNumber")}
              onChange={(event) =>
                updatePresentPart("flat", "presentFlatNumber", event.target.value)
              }
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-presentBuilding" label="Building" required />
            <Input
              id="field-presentBuilding"
              type="text"
              inputSize="md"
              placeholder="Building name"
              disabled={readOnly}
              value={get("present_building") || get("presentBuildingName")}
              onChange={(event) =>
                updatePresentPart("building", "presentBuildingName", event.target.value)
              }
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-presentPostal" label="Postal code" required />
            <Input
              id="field-presentPostal"
              type="text"
              inputSize="md"
              placeholder="00000"
              disabled={readOnly}
              value={get("present_postal") || get("presentPostalCode")}
              onChange={(event) =>
                updatePresentPart("postal", "presentPostalCode", event.target.value)
              }
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-presentCountry" label="Country" required />
            <SelectControl
              id="field-presentCountry"
              ariaLabel="Present country"
              placeholder="Select country"
              disabled={readOnly}
              value={
                get("present_country") ||
                get("presentCountry") ||
                "United Arab Emirates"
              }
              options={COUNTRY_LIST}
              onChange={(value) => updatePresentPart("country", "presentCountry", value)}
            />
          </div>

          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-presentCity" label="City" required />
            <Input
              id="field-presentCity"
              type="text"
              inputSize="md"
              placeholder="Dubai"
              disabled={readOnly}
              value={get("present_city") || get("presentCity")}
              onChange={(event) =>
                updatePresentPart("city", "presentCity", event.target.value)
              }
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <FieldLabel htmlFor="field-presentMobile" label="Mobile" required />
            <Input
              id="field-presentMobile"
              type="tel"
              inputSize="md"
              placeholder="+971"
              disabled={readOnly}
              value={get("present_mobile") || "+971"}
              onChange={(event) => {
                const raw = event.target.value.replace(/[^0-9+]/g, "").slice(0, 20);
                updatePresentPart("mobile", "presentMobile", raw);
              }}
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* Permanent address toggle */}
      <div className="space-y-4 border-t border-border pt-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <label
              htmlFor="same-as-present-toggle"
              className="text-xs font-semibold text-foreground cursor-pointer"
            >
              Permanent address is the same as present
            </label>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Toggle off to enter a separate home-country or permanent address.
            </p>
          </div>
          <SwitchControl
            id="same-as-present-toggle"
            ariaLabel="Permanent address is the same as present"
            checked={sameAsPresent}
            disabled={readOnly}
            onCheckedChange={(checked) => {
              const val = checked ? "Yes" : "No";
              if (checked) {
                setMany({
                  same_as_present: val,
                  sameAsPresent: val,
                  permanent_flat: get("present_flat") || get("presentFlatNumber"),
                  permanentFlatNumber: get("present_flat") || get("presentFlatNumber"),
                  permanent_building: get("present_building") || get("presentBuildingName"),
                  permanentBuildingName:
                    get("present_building") || get("presentBuildingName"),
                  permanent_postal: get("present_postal") || get("presentPostalCode"),
                  permanentPostalCode: get("present_postal") || get("presentPostalCode"),
                  permanent_country: get("present_country") || get("presentCountry"),
                  permanentCountry: get("present_country") || get("presentCountry"),
                  permanent_city: get("present_city") || get("presentCity"),
                  permanentCity: get("present_city") || get("presentCity"),
                  permanent_mobile: get("present_mobile"),
                });
              } else {
                setMany({ same_as_present: val, sameAsPresent: val });
              }
            }}
          />
        </div>

        {!sameAsPresent && (
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-muted/20 p-4 sm:grid-cols-3">
            {[
              { snake: "flat", payload: "permanentFlatNumber", label: "Permanent flat" },
              { snake: "building", payload: "permanentBuildingName", label: "Permanent building" },
              { snake: "postal", payload: "permanentPostalCode", label: "Permanent postal code" },
              { snake: "country", payload: "permanentCountry", label: "Permanent country" },
              { snake: "city", payload: "permanentCity", label: "Permanent city" },
              { snake: "mobile", payload: "permanentMobile", label: "Permanent mobile" },
            ].map((item) => (
              <div key={item.snake} className="space-y-1.5">
                <FieldLabel label={item.label} />
                <Input
                  type="text"
                  inputSize="md"
                  disabled={readOnly}
                  value={get(`permanent_${item.snake}`) || get(item.payload)}
                  onChange={(event) =>
                    setMany({
                      [`permanent_${item.snake}`]: event.target.value,
                      [item.payload]: event.target.value,
                    })
                  }
                  className={inputClass}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Emergency contacts */}
      <div className="space-y-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-semibold text-foreground">Emergency contacts</h4>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {markedEmergencyNone
                ? "Marked as none recorded."
                : emergencyContacts.length > 0
                  ? `${emergencyContacts.length} emergency contact${emergencyContacts.length === 1 ? "" : "s"} added.`
                  : "No emergency contact recorded yet."}
            </p>
          </div>

          {!readOnly && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-pressed={markedEmergencyNone}
                onClick={() => state.toggleNoneFlag("emergencyContacts")}
                className="h-9 rounded-xl border-border bg-muted/30 px-3.5 text-xs font-semibold text-foreground hover:bg-muted"
              >
                {markedEmergencyNone ? "Undo none recorded" : "Mark none recorded"}
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setShowEmergencyDraft((prev) => !prev)}
                className="h-9 gap-1.5 rounded-xl bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary-dark"
              >
                <Plus className="size-3.5" />
                <span>Add emergency contact</span>
              </Button>
            </div>
          )}
        </div>

        {showEmergencyDraft && !readOnly && (
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-muted/20 p-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <FieldLabel label="Contact name" required />
              <Input
                type="text"
                inputSize="md"
                placeholder="Full name"
                value={emergencyDraft.name}
                onChange={(event) =>
                  setEmergencyDraft((d) => ({ ...d, name: event.target.value }))
                }
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <FieldLabel label="Relationship" />
              <SelectControl
                ariaLabel="Relationship"
                placeholder="Select relation"
                value={emergencyDraft.relation}
                options={EMERGENCY_RELATIONS}
                onChange={(value) =>
                  setEmergencyDraft((d) => ({ ...d, relation: value }))
                }
              />
            </div>
            <div className="space-y-1.5">
              <FieldLabel label="Mobile" />
              <Input
                type="tel"
                inputSize="md"
                placeholder="+971"
                value={emergencyDraft.mobile}
                onChange={(event) =>
                  setEmergencyDraft((d) => ({ ...d, mobile: event.target.value }))
                }
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <FieldLabel label="Email" />
              <Input
                type="email"
                inputSize="md"
                placeholder="contact@domain.com"
                value={emergencyDraft.email}
                onChange={(event) =>
                  setEmergencyDraft((d) => ({ ...d, email: event.target.value }))
                }
                className={inputClass}
              />
            </div>
            <div className="flex items-center gap-2 sm:col-span-2">
              <Button
                type="button"
                size="sm"
                onClick={saveEmergency}
                className="h-9 rounded-xl bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary-dark"
              >
                Save contact
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowEmergencyDraft(false)}
                className="h-9 rounded-xl border-border px-4 text-xs font-semibold"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {emergencyContacts.length > 0 && (
          <ul className="space-y-2">
            {emergencyContacts.map((row, index) => {
              const isPrimary = index === 0;

              return (
                <li
                  key={row.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-xs"
                >
                  <div className="min-w-0 flex gap-5 items-baseline">
                    <div className="flex gap-3 items-center">
                      <span
                        className={cn(
                          "h-10 w-10 flex items-center justify-center rounded-xl",
                          isPrimary
                            ? "bg-rose-600/10 border-red-600/75"
                            : "bg-muted border-border"
                        )}
                      >
                        <Icon
                          icon="ic:outline-contact-emergency"
                          className={cn(
                            "text-xl",
                            isPrimary ? "text-red-600/45" : "text-muted-foreground"
                          )}
                        />
                      </span>

                      <div className="flex flex-col gap-2">
                        <div className="flex gap-2 items-center">
                          <span
                            className={cn(
                              "text-xs font-medium",
                              isPrimary ? "text-red-600/75" : "text-muted-foreground"
                            )}
                          >
                            {isPrimary ? "PRIMARY" : `CONTACT ${index + 1}`}
                          </span>

                          <span className={cn(" text-xs text-secondary px-3 py-0.5 rounded-md border ",
                            isPrimary ? "bg-primary/20 border-primary" 
                            : "bg-background border-border"
                          )}>
                            {row.relation || row.relationship || "Contact"}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-2 items-center">
                          <span className="text-xs lg:text-sm">
                            {row.name || row.contactName}
                          </span>

                          <div className="mt-0.5 flex gap-2 text-muted-foreground text-sm lg:text-md border-l border-border px-3">
                            <div className="flex flex-wrap gap-2">
                              {(row.mobile || row.mobileNumber) && (
                                <div className="flex items-center gap-1.5">
                                  <Icon icon="biskit:call" className="text-base" />
                                  <a href={`tel:${row.mobile || row.mobileNumber}`}>
                                    {row.mobile || row.mobileNumber}
                                  </a>
                                </div>
                              )}

                              {(row.email || row.emailAddress) && (
                                <div className="flex items-center gap-1.5">
                                  <Icon icon="biskit:mail" className="text-base" />
                                  <a href={`mailto:${row.email || row.emailAddress}`}>
                                    {row.email || row.emailAddress}
                                  </a>
                                </div>
                              )}

                              {!row.mobile && !row.mobileNumber && !row.email && !row.emailAddress && (
                                <span>No phone or email</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {!readOnly && (
                    <button
                      type="button"
                      aria-label="Remove emergency contact"
                      onClick={() =>
                        state.setList(
                          "emergencyContacts",
                          emergencyContacts.filter((item) => item.id !== row.id),
                        )
                      }
                      className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Step1FooterNav
        prevLabel="Personal"
        onPrev={() => onNavigateSection("personal")}
        nextLabel="Languages"
        nextDisabled={remainingCount > 0}
        onNext={() => onNavigateSection("languages")}
      />
    </section>
  );
}

interface LanguageDraft {
  id?: string;
  language: string;
  read: string;
  write: string;
  speak: string;
}

function Step1LanguagesSection({
  state,
  readOnly,
  onNavigateSection,
}: {
  state: EmployeeFormController;
  readOnly: boolean;
  onNavigateSection: (sectionId: string) => void;
}) {
  const fullState = state.state;
  const entries = (fullState.data.extras.lists.languages || []) as HrmsRow[];
  const markedNotRecorded = !!fullState.ui.noneFlags.languages;
  const [draft, setDraft] = React.useState<LanguageDraft | null>(null);

  const saveLanguage = () => {
    if (!draft?.language) return;
    if (draft.id) {
      state.setList(
        "languages",
        entries.map((item) =>
          item.id === draft.id ? { ...item, ...draft, id: draft.id } : item,
        ),
      );
    } else {
      state.setList("languages", [
        ...entries,
        { ...draft, id: `languages-${Date.now()}` },
      ]);
    }
    setDraft(null);
  };

  return (
    <section id="sec-languages" aria-labelledby="heading-languages" className="space-y-5">
      <Step1SectionHeader
        title="Languages"
        description="Languages spoken, written, and read by the employee."
        rightAction={
          !readOnly && (
            <Button
              type="button"
              size="sm"
              onClick={() =>
                setDraft({ language: "", read: "Yes", write: "Yes", speak: "Yes" })
              }
              className="h-9 gap-1.5 rounded-xl bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary-dark"
            >
              <Plus className="size-3.5" />
              <span>Add language</span>
            </Button>
          )
        }
      />

      {draft && !readOnly && (
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-muted/20 p-4 sm:grid-cols-4">
          <div className="space-y-1.5">
            <FieldLabel label="Language" required />
            <SelectControl
              ariaLabel="Language"
              placeholder="Select language"
              value={draft.language}
              options={LANGUAGE_OPTIONS}
              onChange={(value) =>
                setDraft((d) => (d ? { ...d, language: value } : d))
              }
            />
          </div>

          {(["read", "write", "speak"] as const).map((skill) => (
            <div key={skill} className="space-y-1.5">
              <FieldLabel label={skill.charAt(0).toUpperCase() + skill.slice(1)} />
              <SelectControl
                ariaLabel={skill.charAt(0).toUpperCase() + skill.slice(1)}
                placeholder="Select"
                value={draft[skill]}
                options={["Yes", "No"]}
                onChange={(value) =>
                  setDraft((d) => (d ? { ...d, [skill]: value } : d))
                }
              />
            </div>
          ))}

          <div className="flex items-center gap-2 sm:col-span-4">
            <Button
              type="button"
              size="sm"
              onClick={saveLanguage}
              className="h-9 rounded-xl bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary-dark"
            >
              Save language
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDraft(null)}
              className="h-9 rounded-xl border-border px-4 text-xs font-semibold"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {entries.length === 0 && !draft ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-4 py-10 text-center">
          <div className="flex size-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground">
            <LanguagesIcon className="size-4" />
          </div>
          <h4 className="mt-3 text-sm font-semibold text-foreground">
            {markedNotRecorded ? 'Marked "Not recorded"' : "No languages recorded"}
          </h4>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            Add at least one language proficiency or mark this section as not recorded.
          </p>
          {!readOnly && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={markedNotRecorded}
              onClick={() => state.toggleNoneFlag("languages")}
              className={cn(
                "mt-4 h-9 rounded-xl border-border bg-card px-4 text-xs font-semibold text-foreground hover:bg-muted",
                markedNotRecorded && "border-primary bg-primary/10",
              )}
            >
              {markedNotRecorded ? 'Undo "Not recorded"' : 'Mark "Not recorded"'}
            </Button>
          )}
        </div>
      ) : entries.length > 0 ? (
        <ul className="space-y-2">
          {entries.map((row) => {
            const detailItems = [
              {
                key: "read",
                label: "Read",
                icon: "icon-park-twotone:read-book",
                value: row.read || "No",
              },
              {
                key: "write",
                label: "Write",
                icon: "icon-park-twotone:edit",
                value: row.write || "No",
              },
              {
                key: "speak",
                label: "Speak",
                icon: "icon-park-twotone:people-speak",
                value: row.speak || "No",
              },
            ];

            return (
              <li
                key={row.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-xs"
              >
                <div className="flex flex-col gap-1.5">
                  <p className="font-semibold text-foreground">{row.language}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    {detailItems.map((item) => (
                      <div
                        key={item.key}
                        className="flex items-center gap-2 rounded-sm border-[0.5px] border-accent bg-accent/10 px-2 py-1"
                      >
                        <div className="flex items-center gap-1 text-sm">
                          <Icon icon={item.icon} className="text-lg text-accent" />
                          {item.label}:
                        </div>
                        <span className="text-sm font-semibold text-secondary dark:text-foreground">
                          {item.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                {!readOnly && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Edit ${row.language}`}
                      onClick={() =>
                        setDraft({
                          id: row.id,
                          language: row.language || "",
                          read: row.read || "Yes",
                          write: row.write || "Yes",
                          speak: row.speak || "Yes",
                        })
                      }
                      className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <Pencil className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${row.language}`}
                      onClick={() =>
                        state.setList(
                          "languages",
                          entries.filter((item) => item.id !== row.id),
                        )
                      }
                      className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}

      <Step1FooterNav
        prevLabel="Contact & Address"
        onPrev={() => onNavigateSection("contact")}
        nextLabel="More details"
        onNext={() => onNavigateSection("additional")}
      />
    </section>
  );
}
