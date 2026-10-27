/**
 * FormKit Demo Story
 * 
 * This story demonstrates all form-kit components. It is not linked in navigation
 * and should be removed from production builds.
 * 
 * @story FormKit Demo
 * @tag @form-kit
 * @manualTest
 */

import type { Meta, StoryObj } from "@storybook/react";
import {
  SegmentedChoice,
  ChipGroup,
  YesNoSwitch,
  SearchableCombobox,
  CountryBox,
  PhoneField,
  DateField,
  DateRangeField,
  MonthYearField,
  RatingDots,
  MoneyNumberField,
  AutoGrowTextarea,
  FileDropZone,
  OrgUnitPicker,
  EntityPicker,
} from "./form-kit";

const meta: Meta<typeof SegmentedChoice> = {
  title: "FormKit/Demo",
  parameters: {
    // This story is not linked in navigation, removed from production builds
    skip: true,
    // Accessibility panel
    axe: { element: "#form-kit-demo" },
  },
  tags: ["autodocs", "form-kit"],
  args: {
    required: false,
  },
  argTypes: {
    required: { control: "boolean" },
    disabled: { control: "boolean" },
    readOnly: { control: "boolean" },
  },
};

export default meta;
type Story = StoryObj<typeof SegmentedChoice>;

// ============================================================================
// SegmentedChoice Demo
// ============================================================================

const segmentedChoiceArgs = {
  options: [
    { value: "option1", label: "Option 1" },
    { value: "option2", label: "Option 2" },
    { value: "option3", label: "Option 3" },
  ],
};

export const SegmentedChoiceDemo: Story = {
  name: "SegmentedChoice",
  render: (args) => (
    <SegmentedChoice
      label="Select an option"
      {...args}
      options={segmentedChoiceArgs.options}
      onChange={(val) => console.log("Selected:", val)}
    />
  ),
};

export const SegmentedChoiceRequired: Story = {
  name: "SegmentedChoice (Required)",
  render: (args) => (
    <SegmentedChoice
      label="Required option"
      required
      {...args}
      options={segmentedChoiceArgs.options}
      onChange={(val) => console.log("Selected:", val)}
    />
  ),
};

// ============================================================================
// ChipGroup Demo
// ============================================================================

const chipGroupOptions = [
  { value: "red", label: "Red", description: "Primary color" },
  { value: "blue", label: "Blue", description: "Secondary color" },
  { value: "green", label: "Green", description: "Accent color" },
];

export const ChipGroupDemo: Story = {
  name: "ChipGroup (Single)",
  render: (args) => (
    <ChipGroup
      label="Select color"
      mode="single"
      {...args}
      options={chipGroupOptions}
      onChange={(val) => console.log("Selected:", val)}
    />
  ),
};

export const ChipGroupMulti: Story = {
  name: "ChipGroup (Multi)",
  render: (args) => (
    <ChipGroup
      label="Select colors"
      mode="multi"
      {...args}
      options={chipGroupOptions}
      onChange={(vals) => console.log("Selected:", vals)}
    />
  ),
};

// ============================================================================
// YesNoSwitch Demo
// ============================================================================

export const YesNoSwitchDemo: Story = {
  name: "YesNoSwitch",
  render: (args) => (
    <YesNoSwitch
      label="Is active"
      {...args}
      value="yes"
      onChange={(val) => console.log("Selected:", val)}
    />
  ),
};

// ============================================================================
// SearchableCombobox / CountryBox Demo
// ============================================================================

const countryOptions = [
  { value: "AE", label: "United Arab Emirates", flag: "🇦🇪" },
  { value: "EG", label: "Egypt", flag: "🇪🇬" },
  { value: "SA", label: "Saudi Arabia", flag: "🇸🇦" },
  { value: "US", label: "United States", flag: "🇺🇸" },
  { value: "GB", label: "United Kingdom", flag: "🇬🇧" },
];

export const SearchableComboboxDemo: Story = {
  name: "SearchableCombobox",
  render: (args) => (
    <SearchableCombobox
      label="Select country"
      {...args}
      options={countryOptions}
      onChange={(val) => console.log("Selected:", val)}
    />
  ),
};

export const CountryBoxDemo: Story = {
  name: "CountryBox",
  render: (args) => (
    <CountryBox
      label="Country"
      {...args}
      countries={countryOptions}
      onChange={(val) => console.log("Selected:", val)}
    />
  ),
};

// ============================================================================
// PhoneField Demo
// ============================================================================

export const PhoneFieldDemo: Story = {
  name: "PhoneField",
  render: (args) => (
    <PhoneField
      label="Phone number"
      {...args}
      defaultDialCode="+971"
      onChange={(val) => console.log("Selected:", val)}
    />
  ),
};

// ============================================================================
// DateField Demo
// ============================================================================

export const DateFieldDemo: Story = {
  name: "DateField",
  render: (args) => (
    <DateField
      label="Date of birth"
      {...args}
      placeholder="Select date"
      value="1990-05-15"
      onChange={(val) => console.log("Selected:", val)}
    />
  ),
};

// ============================================================================
// DateRangeField Demo
// ============================================================================

const rangePresets = [
  { label: "Today", start: new Date().toISOString(), end: new Date().toISOString() },
  { label: "This Week", start: new Date().setDate(1).toISOString(), end: new Date().toISOString() },
  { label: "This Month", start: new Date().setDate(1).toISOString(), end: new Date().setMonth(new Date().getMonth() + 1, 0).toISOString() },
];

export const DateRangeFieldDemo: Story = {
  name: "DateRangeField",
  render: (args) => (
    <DateRangeField
      label="Date range"
      {...args}
      presets={rangePresets}
      onChange={(val) => console.log("Selected:", val)}
    />
  ),
};

// ============================================================================
// MonthYearField Demo
// ============================================================================

export const MonthYearFieldDemo: Story = {
  name: "MonthYearField",
  render: (args) => (
    <MonthYearField
      label="Join date"
      {...args}
      value={{ month: 1, year: 2026 }}
      onChange={(val) => console.log("Selected:", val)}
    />
  ),
};

// ============================================================================
// RatingDots Demo
// ============================================================================

export const RatingDotsDemo: Story = {
  name: "RatingDots",
  render: (args) => (
    <RatingDots
      label="Rating"
      {...args}
      value={4}
      onChange={(val) => console.log("Selected:", val)}
    />
  ),
};

// ============================================================================
// MoneyNumberField Demo
// ============================================================================

export const MoneyNumberFieldDemo: Story = {
  name: "MoneyNumberField",
  render: (args) => (
    <MoneyNumberField
      label="Salary"
      {...args}
      value=="{month: 1, year: 2026}"
      onChange={(val) => console.log("Selected:", val)}
    />
  ),
};

// ============================================================================
// AutoGrowTextarea Demo
// ============================================================================

export const AutoGrowTextareaDemo: Story = {
  name: "AutoGrowTextarea",
  render: (args) => (
    <AutoGrowTextarea
      label="Notes"
      {...args}
      defaultValue="This is a test note that should grow as you type. The textarea should automatically adjust its height based on the content."
      onChange={(val) => console.log("Value:", val)}
    />
  ),
};

// ============================================================================
// FileDropZone Demo
// ============================================================================

export const FileDropZoneDemo: Story = {
  name: "FileDropZone",
  render: (args) => (
    <FileDropZone
      label="Upload document"
      {...args}
      acceptedTypes={["application/pdf", "image/jpeg", "image/png"]}
      maxSizeMB={10}
      onChange={(file) => file && console.log("Uploaded:", file.name, file.size, "bytes")}
    />
  ),
};

// ============================================================================
// OrgUnitPicker Demo
// ============================================================================

const orgUnits: any = [
  { id: "1", name: "DIEZ Authority", level: 0 },
  { id: "2", name: "Digital Services", parentId: "1", level: 1 },
  { id: "3", name: "HR Department", parentId: "1", level: 1 },
  { id: "4", name: "Recruitment", parentId: "2", level: 2 },
  { id: "5", name: "Training", parentId: "2", level: 2 },
];

export const OrgUnitPickerDemo: Story = {
  name: "OrgUnitPicker",
  render: (args) => (
    <OrgUnitPicker
      label="Organizational unit"
      {...args}
      units={orgUnits}
      onChange={(val) => console.log("Selected:", val)}
    />
  ),
};

// ============================================================================
// EntityPicker Demo
// ============================================================================

const entities: any = [
  { id: "1", label: "Senior Specialist", type: "designation", context: "Digital Services" },
  { id: "2", label: "Grade 7", type: "grade" },
  { id: "3", label: "Acme Consulting", type: "vendor" },
  { id: "4", label: "Layla Hassan", type: "manager" },
];

export const EntityPickerDemo: Story = {
  name: "EntityPicker",
  render: (args) => (
    <EntityPicker
      label="Designation/Grade"
      {...args}
      entities={entities}
      onChange={(val) => console.log("Selected:", val)}
    />
  ),
};