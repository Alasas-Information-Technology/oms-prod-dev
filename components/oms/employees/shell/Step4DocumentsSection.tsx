"use client";

import * as React from "react";

import { EmployeeDocumentsSection } from "@/components/oms/employees/documents";
import type { FormSectionDef, SectionState } from "@/lib/employees/form/types";
import {
  StepNavFooter,
  StepSectionCard,
  type StepFormController,
} from "./StepShellPrimitives";

export interface Step4DocumentsSectionProps {
  section: FormSectionDef;
  state: StepFormController;
  status: SectionState;
  mode: "create" | "edit" | "view";
  nextStepTitle?: string;
  stepHasMissing?: boolean;
  onContinueStep?: () => void;
}

export function Step4DocumentsSection({
  section,
  state,
  status,
  mode,
  nextStepTitle,
  stepHasMissing = false,
  onContinueStep,
}: Step4DocumentsSectionProps) {
  const fullState = state.state;

  return (
    <StepSectionCard
      section={section}
      status={status}
      locked={!!fullState.ui.lockedSections?.[section.id]}
    >
      <div className="space-y-4">
        <EmployeeDocumentsSection
          mode={mode}
          draftDocuments={fullState.data.documents || []}
          onDraftDocumentsChange={(docs) => {
            state.setDocuments(docs);
          }}
          canManage={true}
          canViewSensitive={true}
        />
      </div>

      {nextStepTitle && onContinueStep && (
        <StepNavFooter
          nextLabel={nextStepTitle}
          nextDisabled={stepHasMissing}
          onNext={onContinueStep}
        />
      )}
    </StepSectionCard>
  );
}
