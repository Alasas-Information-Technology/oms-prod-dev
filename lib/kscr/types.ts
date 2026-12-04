export interface KscrOwnerUnit {
  orgUnitId: string;
  orgName: string;
  unitType: string;
  parentName: string | null;
}

export interface KscrJobFamilyItem {
  jobFamilyId: string;
  familyCode: string;
  familyName: string;
  isActive: boolean;
  ownerUnit: {
    orgUnitId: string;
    orgName: string;
    unitType: string;
  } | null;
  hasJobDescription: boolean;
  profileCount: number;
}

export interface KscrJobFamilyDetail extends KscrJobFamilyItem {
  jobDescription: string | null;
}

export type KscrWeightsState = "NOT_SET" | "INCOMPLETE" | "OK";

export interface KscrJobProfileFamilyRef {
  jobFamilyId: string;
  familyCode: string;
}

export interface KscrJobProfileItem {
  salaryGradeId: string;
  profileCode: string | null;
  profileName: string | null;
  gradeCode: string;
  designationName: string | null;
  categoryCode: string | null;
  deploymentName: string | null;
  families: KscrJobProfileFamilyRef[];
  weightsState: KscrWeightsState;
}

export interface KscrPillarWeight {
  pillarCode: string;
  pillarName: string;
  scoringMode: string;
  weightPct: number | null;
  minPassingScore: number | null;
}

export interface KscrJobProfileDetail extends KscrJobProfileItem {
  minSalary: number | null;
  maxSalary: number | null;
  weights: KscrPillarWeight[];
  weightTotal: number;
}

export interface KscrWeightChange {
  pillarCode: string;
  field: "weight_pct" | "min_passing_score";
  oldValue: string | null;
  newValue: string | null;
}

export interface KscrWeightHistoryBatch {
  batchId: string;
  changedAt: string;
  changedBy: string;
  reason: string;
  changes: KscrWeightChange[];
}

export interface SaveJobFamilyOwnershipPayload {
  ownerUnitId: string | null;
  jobDescription: string | null;
}

export interface UpdateJobProfilePayload {
  profileCode?: string | null;
  profileName?: string | null;
}

export interface SaveJobProfileWeightsPayload {
  weights: Array<{
    pillarCode: string;
    weightPct: number;
    minPassingScore: number | null;
  }>;
  reason: string;
}
