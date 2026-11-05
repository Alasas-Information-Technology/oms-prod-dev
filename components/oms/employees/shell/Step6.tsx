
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

export interface Step6Props {
  state: ReturnType<typeof useEmployeeFormState>;
  sectionStates: Record<string, SectionState>;
  stepProgress: Record<number, StepProgressResult>;
  requiredMissing?: RequiredFieldMissing[];
}

/**
 * Step 6 — Job and Approval
 *
 * The active EmployeeFormShell renders Step 6 through
 * EmployeeStepContent, including Employment, Placement,
 * Work Setup, Contract/Probation and Approval Rights.
 *
 * This component delegates to the same implementation
 * rather than maintaining a second outdated set of
 * form controls.
 */
export function Step6({
  state,
  sectionStates,
  requiredMissing = [],
}: Step6Props): ReactNode {
  if (state.state.ui.activeStep !== 6) {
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

export default Step6;
