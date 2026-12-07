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
  scoringState: KscrScoringState;
}

export interface KscrJobFamilyDetail extends KscrJobFamilyItem {
  jobDescription: string | null;
}

export type KscrScoringState = "NOT_SET" | "MISSING_PILLAR" | "TOTAL_NOT_100" | "OK";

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
}

export interface KscrPillarWeight {
  pillarCode: string;
  pillarName: string;
  weightPct: number | null;
  minPassingScore: number | null;
}

export interface KscrJobProfileDetail extends KscrJobProfileItem {
  minSalary: number | null;
  maxSalary: number | null;
}

export interface SaveJobFamilyOwnershipPayload {
  ownerUnitId: string | null;
  jobDescription: string | null;
}

export interface UpdateJobProfilePayload {
  profileCode?: string | null;
  profileName?: string | null;
}

export interface SaveJobFamilyWeightsPayload {
  weights: Array<{
    pillarCode: string;
    weightPct: number;
    minPassingScore: number | null;
  }>;
  overallPassMark: number | null;
  weightingProfile: string | null;
  reason: string;
}

export interface KscrJobFamilyWeights {
  jobFamilyId: string;
  checkState: KscrScoringState;
  weightingProfile: string | null;
  overallPassMark: number | null;
  pillars: KscrPillarWeight[];
  history: {
    changedAt: string;
    changedBy: { displayName: string };
    pillarCode: string | null;
    field: string;
    oldValue: string | null;
    newValue: string | null;
    reason: string;
  }[];
}
