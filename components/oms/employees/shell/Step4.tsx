"use client";

import React from "react";
import { useEmployeeFormState } from "@/lib/employees/form/use-employee-form-state";
import { STEP_BY_ID } from "@/lib/employees/form/steps";
import { EmployeeDocumentsSection } from "@/components/oms/employees/documents";

export interface Step4Props {
  state: ReturnType<typeof useEmployeeFormState>;
  sectionStates: Record<string, string>;
  stepProgress: Record<number, any>;
}

/**
 * Create Wizard Step 4: Documents
 * Conforming to Spec Sections 5, 8.1 - 8.5 and Prompt DF9 TASK 4:
 * - Uses the unified EmployeeDocumentsSection component set
 * - Drafts keep staging IDs and show expired warning if > 7 days
 * - Both mandatory requirements (Emirates ID / National ID and Passport) required to proceed
 * - Old "None" option and "To classify" list are completely removed
 */
export function Step4({ state }: Step4Props) {
  const activeStepDef = STEP_BY_ID.get(state.state.ui.activeStep);
  if (!activeStepDef || activeStepDef.id !== 4) return null;

  const currentDocs = state.state.data.documents || [];

  return (
    <div className="w-full space-y-6" data-testid="create-wizard-step4">
      {/* Step Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Documents
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Both an identity card (Emirates ID or National ID) and a passport are mandatory to create an employee record.
        </p>
      </div>

      {/* Unified Employee Documents Section in Create Mode */}
      <EmployeeDocumentsSection
        mode="create"
        draftDocuments={currentDocs}
        onDraftDocumentsChange={(updatedDocs) => {
          state.setDocuments(updatedDocs);
        }}
        canManage={true}
        canViewSensitive={true}
      />
    </div>
  );
}
