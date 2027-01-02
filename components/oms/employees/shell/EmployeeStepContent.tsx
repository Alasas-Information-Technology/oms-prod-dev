"use client";

import * as React from "react";

import { FORM_STEPS } from "@/lib/employees/form/steps";
import type {
  RequiredFieldMissing,
  SectionState,
} from "@/lib/employees/form/types";
import { Step1IdentityContactSection } from "./Step1IdentityContactSections";
import {
  Step2CareerRecordsSection,
  type Step2SectionId,
} from "./Step2CareerRecordsSections";
import {
  Step3FamilySponsorshipSection,
  type Step3SectionId,
} from "./Step3FamilySponsorshipSections";
import { Step4DocumentsSection } from "./Step4DocumentsSection";
import { Step5BenefitsHousingAssetsSection } from "./Step5BenefitsHousingAssetsSections";
import { Step6JobApprovalSection } from "./Step6JobApprovalSections";
import type { StepFormController } from "./StepShellPrimitives";

export interface EmployeeStepContentProps {
  state: StepFormController;
  sectionStates: Record<string, SectionState>;
  requiredMissing: RequiredFieldMissing[];
  mode?: "create" | "edit" | "view";
  nextStepTitle?: string;
  onContinueStep?: () => void;
}

/**
 * Dispatches the active employee onboarding step (1–6) to its dedicated component.
 */
export function EmployeeStepContent({
  state,
  sectionStates,
  requiredMissing,
  mode = "create",
  nextStepTitle,
  onContinueStep,
}: EmployeeStepContentProps) {
  const ui = state.state.ui;
  const step =
    FORM_STEPS.find((item) => item.id === ui.activeStep) || FORM_STEPS[0];
  const visibleSections = step.sections;
  const activeIndex = Math.max(
    0,
    visibleSections.findIndex((section) => section.id === ui.activeSection),
  );
  const activeSection = visibleSections[activeIndex] || visibleSections[0];

  if (!activeSection) {
    return null;
  }

  const sectionStatus = sectionStates[activeSection.id] || "not_started";
  const sectionMissing = requiredMissing.filter(
    (item) => item.sectionId === activeSection.id,
  );
  const stepHasMissing = requiredMissing.some((item) => item.stepId === step.id);
  const navigateSection = (nextId: string) => state.setActiveSection(nextId);

  switch (step.id) {
    case 1:
      return (
        <Step1IdentityContactSection
          key={activeSection.id}
          sectionId={
            activeSection.id as
              | "identity"
              | "personal"
              | "contact"
              | "languages"
              | "additional"
          }
          state={state}
          missing={sectionMissing}
          mode={mode}
          onNavigateSection={navigateSection}
          nextStepTitle={nextStepTitle}
          stepHasMissing={stepHasMissing}
          onContinueStep={onContinueStep}
        />
      );

    case 2:
      return (
        <Step2CareerRecordsSection
          key={activeSection.id}
          sectionId={activeSection.id as Step2SectionId}
          state={state}
          status={sectionStatus}
          missing={sectionMissing}
          mode={mode}
          onNavigateSection={navigateSection}
          nextStepTitle={nextStepTitle}
          stepHasMissing={stepHasMissing}
          onContinueStep={onContinueStep}
        />
      );

    case 3:
      return (
        <Step3FamilySponsorshipSection
          key={activeSection.id}
          sectionId={activeSection.id as Step3SectionId}
          state={state}
          status={sectionStatus}
          missing={sectionMissing}
          mode={mode}
          onNavigateSection={navigateSection}
          nextStepTitle={nextStepTitle}
          stepHasMissing={stepHasMissing}
          onContinueStep={onContinueStep}
        />
      );

    case 4:
      return (
        <Step4DocumentsSection
          section={activeSection}
          state={state}
          status={sectionStatus}
          mode={mode}
          nextStepTitle={nextStepTitle}
          stepHasMissing={stepHasMissing}
          onContinueStep={onContinueStep}
        />
      );

    case 5:
      return (
        <Step5BenefitsHousingAssetsSection
          key={activeSection.id}
          section={activeSection}
          state={state}
          status={sectionStatus}
          mode={mode}
          onNavigateSection={navigateSection}
          nextStepTitle={nextStepTitle}
          stepHasMissing={stepHasMissing}
          onContinueStep={onContinueStep}
        />
      );

    case 6:
      return (
        <Step6JobApprovalSection
          key={activeSection.id}
          section={activeSection}
          state={state}
          status={sectionStatus}
          missing={sectionMissing}
          mode={mode}
          onNavigateSection={navigateSection}
        />
      );

    default:
      return null;
  }
}
