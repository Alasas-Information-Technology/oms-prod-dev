"use client";

import * as React from "react";
import { notFound } from "next/navigation";
import { SegmentedChoice } from "@/components/oms/employees/form-kit";
import { ChipGroup } from "@/components/oms/employees/form-kit";
import { YesNoSwitch } from "@/components/oms/employees/form-kit";
import { SearchableCombobox } from "@/components/oms/employees/form-kit";
import { CountryBox } from "@/components/oms/employees/form-kit";
import { PhoneField } from "@/components/oms/employees/form-kit";
import { DateField } from "@/components/oms/employees/form-kit";
import { DateRangeField } from "@/components/oms/employees/form-kit";
import { MonthYearField } from "@/components/oms/employees/form-kit";
import { RatingDots } from "@/components/oms/employees/form-kit";
import { MoneyNumberField } from "@/components/oms/employees/form-kit";
import { AutoGrowTextarea } from "@/components/oms/employees/form-kit";
import { FileDropZone } from "@/components/oms/employees/form-kit";
import { OrgUnitPicker } from "@/components/oms/employees/form-kit";
import { EntityPicker } from "@/components/oms/employees/form-kit";
import { SliderField } from "@/components/oms/employees/form-kit";

const countryOptions = [
  { value: "AE", label: "United Arab Emirates", flag: "🇦🇪" },
  { value: "EG", label: "Egypt", flag: "🇪🇬" },
  { value: "SA", label: "Saudi Arabia", flag: "🇸🇦" },
  { value: "US", label: "United States", flag: "🇺🇸" },
  { value: "GB", label: "United Kingdom", flag: "🇬🇧" },
];

const orgUnits = [
  { id: "1", name: "DIEZ Authority", level: 0 },
  { id: "2", name: "Digital Services", parentId: "1", level: 1 },
  { id: "3", name: "HR Department", parentId: "1", level: 1 },
  { id: "4", name: "Recruitment", parentId: "2", level: 2 },
  { id: "5", name: "Training", parentId: "2", level: 2 },
];

const entities: Array<{ id: string; label: string; type: "designation" | "grade" | "vendor" | "manager"; context?: string }> = [
  { id: "1", label: "Senior Specialist", type: "designation", context: "Digital Services" },
  { id: "2", label: "Grade 7", type: "grade" },
  { id: "3", label: "Acme Consulting", type: "vendor" },
  { id: "4", label: "Layla Hassan", type: "manager" },
];

const rangePresets = [
  { label: "Today", start: new Date().toISOString().slice(0, 10), end: new Date().toISOString().slice(0, 10) },
  { label: "This Week", start: new Date(new Date().setDate(1)).toISOString().slice(0, 10), end: new Date().toISOString().slice(0, 10) },
  { label: "This Month", start: new Date(new Date().setDate(1)).toISOString().slice(0, 10), end: new Date(new Date().setMonth(new Date().getMonth() + 1, 0)).toISOString().slice(0, 10) },
];

export default function FormKitDemoPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const [segmentedValue, setSegmentedValue] = React.useState("opt1");
  const [chipGroupValue, setChipGroupValue] = React.useState("red");
  const [multiChipValue, setMultiChipValue] = React.useState<string[]>(["red", "blue"]);
  const [yesNoValue, setYesNoValue] = React.useState<"yes" | "no">("yes");
  const [comboboxValue, setComboboxValue] = React.useState("AE");
  const [phoneValue, setPhoneValue] = React.useState("");
  const [dateValue, setDateValue] = React.useState("1990-05-15");
  const [dateRangeValue, setDateRangeValue] = React.useState<{ start: string | Date | null; end: string | Date | null }>({
    start: new Date().toISOString().slice(0, 10),
    end: new Date().toISOString().slice(0, 10),
  });
  const [monthYearValue, setMonthYearValue] = React.useState<{ month: number; year: number } | null>({ month: 1, year: 2026 });
  const [ratingValue, setRatingValue] = React.useState(4);
  const [moneyValue, setMoneyValue] = React.useState<number | string | null>(50000);
  const [textareaValue, setTextareaValue] = React.useState("This is a test note that should grow as you type.");
  const [fileValue, setFileValue] = React.useState<File | null>(null);
  const [orgUnitValue, setOrgUnitValue] = React.useState("1");
  const [entityValue, setEntityValue] = React.useState("1");
  const [heightValue, setHeightValue] = React.useState(175);
  const [weightValue, setWeightValue] = React.useState(72);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-[#1a1f3d] mb-6">FormKit Demo</h1>

      {/* Segmented Choice */}
      <SegmentedChoice
        label="Select an option"
        required
        options={[
          { value: "opt1", label: "Option 1" },
          { value: "opt2", label: "Option 2" },
          { value: "opt3", label: "Option 3" },
        ]}
        onChange={setSegmentedValue}
        value={segmentedValue}
      />

      {/* Chip Group (Single) */}
      <ChipGroup
        label="Select color"
        mode="single"
        required
        options={[
          { value: "red", label: "Red", description: "Primary color" },
          { value: "blue", label: "Blue", description: "Secondary color" },
          { value: "green", label: "Green", description: "Accent color" },
        ]}
        onChange={val => setChipGroupValue(Array.isArray(val) ? val[0] || "" : val)}
        value={chipGroupValue}
      />

      {/* Chip Group (Multi) */}
      <ChipGroup
        label="Select colors"
        mode="multi"
        required
        options={[
          { value: "red", label: "Red" },
          { value: "blue", label: "Blue" },
          { value: "green", label: "Green" },
        ]}
        onChange={val => setMultiChipValue(Array.isArray(val) ? val : [val])}
        value={multiChipValue}
      />

      {/* YesNoSwitch */}
      <YesNoSwitch
        label="Is active"
        required
        value={yesNoValue}
        onChange={setYesNoValue}
      />

      {/* SearchableCombobox */}
      <SearchableCombobox
        label="Select country"
        required
        options={countryOptions}
        onChange={val => setComboboxValue(val || "")}
        value={comboboxValue}
      />

      {/* CountryBox */}
      <CountryBox
        label="Country"
        required
        countries={countryOptions}
        onChange={val => setComboboxValue(val || "")}
        value={comboboxValue}
      />

      {/* PhoneField */}
      <PhoneField
        label="Phone number"
        required
        defaultDialCode="+971"
        onChange={setPhoneValue}
        value={phoneValue}
      />

      {/* DateField */}
      <DateField
        label="Date of birth"
        required
        value={dateValue}
        onChange={val => setDateValue(val ? (typeof val === "string" ? val : val.toISOString().slice(0, 10)) : "")}
        referenceDate={new Date()}
      />

      {/* DateRangeField */}
      <DateRangeField
        label="Date range"
        required
        presets={rangePresets}
        onChange={setDateRangeValue}
        value={dateRangeValue}
      />

      {/* MonthYearField */}
      <MonthYearField
        label="Join date"
        required
        value={monthYearValue}
        onChange={value => setMonthYearValue(value || { month: 1, year: new Date().getFullYear() })}
      />

      {/* RatingDots */}
      <RatingDots
        label="Rating"
        required
        value={ratingValue}
        onChange={setRatingValue}
      />

      {/* MoneyNumberField */}
      <MoneyNumberField
        label="Salary"
        required
        currency="AED"
        value={moneyValue}
        onChange={setMoneyValue}
      />

      {/* AutoGrowTextarea */}
      <AutoGrowTextarea
        label="Notes"
        required
        defaultValue="This is a test note that should grow as you type. The textarea should automatically adjust its height based on the content."
        onChange={setTextareaValue}
      />

      {/* FileDropZone */}
      <FileDropZone
        label="Upload document"
        required
        acceptedTypes={["application/pdf", "image/jpeg", "image/png"]}
        maxSizeMB={10}
        onChange={setFileValue}
      />

      {/* OrgUnitPicker */}
      <OrgUnitPicker
        label="Organizational unit"
        required
        units={orgUnits}
        onChange={value => setOrgUnitValue(value || "")}
        value={orgUnitValue}
      />

      {/* EntityPicker */}
      <EntityPicker
        label="Designation/Grade"
        required
        entities={entities}
        onChange={value => setEntityValue(value || "")}
        value={entityValue}
      />

      {/* SliderField for Height */}
      <SliderField
        label="Height (cm)"
        required
        value={heightValue}
        min={120}
        max={220}
        unit="cm"
        onChange={setHeightValue}
      />

      {/* SliderField for Weight */}
      <SliderField
        label="Weight (kg)"
        required
        value={weightValue}
        min={40}
        max={180}
        unit="kg"
        onChange={setWeightValue}
      />
    </div>
  );
}
