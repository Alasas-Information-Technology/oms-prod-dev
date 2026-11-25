import type { ApprovalStep, Catalog } from "@/lib/approval-config/types";

export function orderSteps(steps: ApprovalStep[]): ApprovalStep[] {
  let previousStage = -1;
  let stageNo = 0;
  return [...steps].sort((a, b) => a.stageNo - b.stageNo).map((step) => {
    if (step.stageNo !== previousStage) {
      previousStage = step.stageNo;
      stageNo += 1;
    }
    return step.stageNo === stageNo ? step : { ...step, stageNo };
  });
}

export function newStep(steps: ApprovalStep[], stageNo: number, catalog: Catalog): ApprovalStep {
  const name = "New step";
  const base = name.toUpperCase().replace(/[^A-Z0-9]+/g, "_");
  let stepKey = base;
  for (let suffix = 2; steps.some((step) => step.stepKey === stepKey); suffix += 1) stepKey = `${base}_${suffix}`;
  return {
    name,
    stepKey,
    stageNo,
    kind: "APPROVAL",
    mode: "SINGLE",
    quorumCount: null,
    resolver: { type: "", params: {} },
    condition: null,
    allowedActions: catalog.actions.filter(({ code, requiredForApproval }) =>
      requiredForApproval || code === "REJECT" || code === "SEND_BACK").map(({ code }) => code),
    slaHours: null,
    onTimeout: "NONE",
    onUnresolved: "BLOCK",
    fallback: null,
  };
}
