export interface RequisitionConfig {
  autoCloseDays: number;
  amberDays: number;
  redDays: number;
  clockStartsFrom: "LAST_ACTION" | "SUBMISSION";
  closeScope: "LINE" | "REQUEST";
  materialFields: string[];
}

export const REQUISITION_CONFIG: RequisitionConfig = {
  autoCloseDays: 30,
  amberDays: 7,
  redDays: 3,
  clockStartsFrom: "LAST_ACTION",
  closeScope: "LINE",
  materialFields: [
    "designation",
    "deployment",
    "grade",
    "tier",
    "numberOfPositions",
    "engagement",
    "budget",
    "fundingRoute",
    "budgetLineId",
  ],
};
