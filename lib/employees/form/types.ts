import type {
  EmployeeRecord,
  EmployeeStatus,
  EmploymentType,
  WorkArrangement,
} from "@/components/oms/employees/employee-store";
import type {
  HrmsExtras,
  HrmsRow,
  SessionDocument,
} from "@/components/oms/employees/employee-hrms";
import type { TabId } from "@/components/oms/employees/employee-sections";

export type {
  EmployeeRecord,
  EmployeeStatus,
  EmploymentType,
  WorkArrangement,
  HrmsExtras,
  HrmsRow,
  SessionDocument,
  TabId,
};

/**
 * Visual & cognitive status of a section card.
 * Per docs/EMPLOYEE-CREATE-REDESIGN.md Section 3:
 * - not_started: empty circle (nothing entered)
 * - in_progress: half circle (some fields filled)
 * - complete: check (rule in section 4 satisfied)
 * - not_applicable: dash (the person ticked "None")
 * - needs_attention: alert triangle (missing required field on create attempt or unsaved entry)
 * - optional: dotted circle + "Optional" (never blocks)
 * - locked: padlock (restricted by permission)
 */
export type SectionState =
  | "not_started"
  | "in_progress"
  | "complete"
  | "not_applicable"
  | "needs_attention"
  | "optional"
  | "locked";

/**
 * Status of a step in the vertical rail.
 */
export type StepState =
  | "not_started"
  | "in_progress"
  | "complete"
  | "needs_attention";

export type FormMode = "create" | "edit" | "view";

export interface FormSectionDef {
  id: string; // unique card id (e.g. "identity", "personal", "placement")
  stepId: number; // 1 to 6
  title: string;
  description: string;
  legacySectionCode: TabId | "assets"; // which of the 18 section codes it corresponds to
  requiredToCreate: string[]; // keys required to allow creation
  hasNoneOption: boolean; // whether "None" / not applicable toggle exists
  noneOptionLabel?: string; // e.g. "No formal qualifications", "No dependants"
  isOptionalByDefault?: boolean; // e.g. awards, disciplinary starts in optional state
}

export interface FormStepDef {
  id: number; // 1 to 6
  key: string;
  title: string;
  description: string;
  sections: FormSectionDef[];
}

export interface FormUiState {
  activeStep: number;
  activeSection: string;
  attemptedCreate: boolean;
  entryEditors: Record<string, Record<string, string> | null>; // dirty unsaved inline rows keyed by sectionId
  noneFlags: Record<string, boolean>; // sectionId -> is marked as "None" / not applicable
  touched: Record<string, boolean>; // field or section touched
  lockedSections?: Record<string, boolean>; // e.g. disciplinary locked for non-admins
}

export interface EmployeeFormData {
  employee: EmployeeRecord;
  extras: HrmsExtras;
  documents?: SessionDocument[];
}

export interface RequiredFieldMissing {
  sectionId: string;
  stepId: number;
  fieldKey: string;
  label: string;
  message: string;
}

export interface StepProgressResult {
  stepId: number;
  status: StepState;
  percent: number; // 0 to 100
  completedSections: number;
  totalSections: number;
  missingRequiredCount: number;
  hasBlocker: boolean;
}
