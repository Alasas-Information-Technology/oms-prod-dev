
"use client";

import { FileText, ListFilter } from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from "@/components/ui/card";

import { Label } from "@/components/ui/label";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { MultiSelect } from "@/components/shared/MultiSelect";
import { DatePickerField } from "@/components/shared/DatePickerField";

import {
  WORK_REPORT_EMPLOYEES,
  WORK_REPORT_VENDORS,
  type WorkReportFilters,
} from "@/lib/work-reports-preview";

function fromIsoDate(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return undefined;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return undefined;
  }

  return date;
}

function toIsoDate(date?: Date): string {
  if (!date) return "";

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

type Props = {
  value: WorkReportFilters;
  onChange: (filters: WorkReportFilters) => void;
  layout: "centered" | "inline" | "dropdown";
  onGenerate?: () => void;
  error?: string;
};

export function WorkReportFiltersPanel({
  value,
  onChange,
  layout,
  onGenerate,
  error,
}: Props) {
  const inline = layout === "inline";

  const employees = WORK_REPORT_EMPLOYEES.filter(
    (person) =>
      value.vendor === "ALL" ||
      person.vendor === value.vendor,
  );

  const options = employees.map((person) => ({
    value: person.id,
    label: `${person.name} · ${person.id}`,
  }));

  const fields = (
    <>
      <div
        className={
          inline ? "w-[180px] shrink-0" : "min-w-0"
        }
      >
        <DatePickerField
          label="From Date"
          placeholder="Select start date"
          dateFormat="dd/MM/yyyy"
          value={fromIsoDate(value.fromDate)}
          maxDate={fromIsoDate(value.toDate)}
          onChange={(date) =>
            onChange({
              ...value,
              fromDate: toIsoDate(date),
            })
          }
        />
      </div>

      <div
        className={
          inline ? "w-[180px] shrink-0" : "min-w-0"
        }
      >
        <DatePickerField
          label="To Date"
          placeholder="Select end date"
          dateFormat="dd/MM/yyyy"
          value={fromIsoDate(value.toDate)}
          onChange={(date) =>
            onChange({
              ...value,
              toDate: toIsoDate(date),
            })
          }
        />
      </div>

      <div
        className={
          inline
            ? "w-[150px] shrink-0 space-y-1"
            : "min-w-0 space-y-1"
        }
      >
        <Label className="text-xs text-slate-600">
          Vendor
        </Label>

        <Select
          value={value.vendor}
          onValueChange={(vendor) =>
            onChange({
              ...value,
              vendor,
              employeeIds: [],
            })
          }
        >
          <SelectTrigger
            size="xl"
            className="w-full border-slate-200 bg-white"
          >
            <SelectValue placeholder="All Vendors" />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="ALL">
              All Vendors
            </SelectItem>

            {WORK_REPORT_VENDORS.map((vendor) => (
              <SelectItem
                key={vendor}
                value={vendor}
              >
                {vendor}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div
        className={
          inline ? "w-[230px] shrink-0" : "min-w-0"
        }
      >
        <MultiSelect
          label="Employees"
          options={options}
          value={value.employeeIds}
          onChange={(employeeIds) =>
            onChange({
              ...value,
              employeeIds,
            })
          }
          placeholder="All Employees"
          searchPlaceholder="Find an employee..."
          maxDisplay={1}
          className="[&>button]:!min-h-[48px] [&>button]:!text-sm"
        />
      </div>
    </>
  );

  if (inline) {
    return (
      <div className="flex flex-wrap items-end justify-end gap-2">
        {fields}
      </div>
    );
  }

  if (layout === "dropdown") {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <div className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <ListFilter className="size-4" />
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#252d55]">
              Report Filters
            </h3>

            <p className="text-xs text-slate-500">
              Change the filters to generate a new report.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {fields}
        </div>

        {error && (
          <p
            role="alert"
            className="text-xs text-rose-600"
          >
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <Card
      surface="bordered"
      padding="lg"
      className="w-full max-w-[680px] gap-6 border-slate-200 bg-white shadow-[0_18px_50px_rgba(30,41,75,.09)]"
    >
      <div className="space-y-2 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <ListFilter className="size-6" />
        </div>

        <CardTitle className="text-xl text-[#252d55]">
          Generate Work Report
        </CardTitle>

        <CardDescription>
          Select a date range, vendor and employees to
          create your first report.
        </CardDescription>
      </div>

      <CardContent className="grid gap-4 sm:grid-cols-2">
        {fields}
      </CardContent>

      {error && (
        <p
          role="alert"
          className="text-sm text-rose-600"
        >
          {error}
        </p>
      )}

      <Button
        type="button"
        size="lg"
        className="w-full bg-blue-600 text-white hover:bg-blue-700"
        onClick={onGenerate}
      >
        <FileText className="size-4" />
        Generate Report
      </Button>

      <p className="text-center text-xs text-slate-400">
        Frontend design preview · Sample records
      </p>
    </Card>
  );
}
