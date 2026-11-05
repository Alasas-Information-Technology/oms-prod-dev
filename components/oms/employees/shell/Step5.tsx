
"use client";

import type { ReactNode } from "react";

import {
  EmployeeStepContent,
} from "./EmployeeStepContent";

import type {
  RequiredFieldMissing,
  SectionState,
  StepProgressResult,
} from "@/lib/employees/form/types";

import type {
  useEmployeeFormState,
} from "@/lib/employees/form/use-employee-form-state";

export interface Step5Props {
  state: ReturnType<typeof useEmployeeFormState>;
  sectionStates: Record<string, SectionState>;
  stepProgress: Record<number, StepProgressResult>;
  requiredMissing?: RequiredFieldMissing[];
}

/**
 * Step 5 — Benefits, Housing and Assets
 *
 * The active EmployeeFormShell renders Step 5 through
 * EmployeeStepContent, which owns the current field
 * definitions, form controls and form-state handlers.
 *
 * This compatibility component prevents the obsolete
 * standalone Step 5 implementation from diverging from
 * the live form.
 */
export function Step5({
  state,
  sectionStates,
  requiredMissing = [],
}: Step5Props): ReactNode {
  if (state.state.ui.activeStep !== 5) {
    return null;
  }

  return (
    <EmployeeStepContent
      state={state}
      sectionStates={sectionStates}
      requiredMissing={requiredMissing}
      mode="create"
    />
  );
}

export default Step5;
