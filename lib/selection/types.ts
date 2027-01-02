export interface CandidateIdentity {
  candidateId: string;
  candidateRef: string;
  fullName: string;
}

export interface CvEvidenceQuote {
  evidenceId?: string;
  criterionName?: string | null;
  quote?: string | null;
  highlightWords?: string[];
  sectionText?: string | null;
  sameLineAsText?: string | null;
  skillsOnlyText?: string | null;
}

export interface CvPillar {
  pillarCode: string;
  name?: string;
  pillarName?: string;
  scorePct: number | null;
  aiScorePct?: number | null;
  basisText?: string | null;
  source?: string;
  evidence?: CvEvidenceQuote[];
}

export interface CvExplanation {
  verdict?: string | null;
  strengths?: string[];
  gaps?: string[];
}

export interface RankedCandidate extends CandidateIdentity, CvExplanation {
  cvScore: number | null;
  cvScoreText?: string | null;
  bandText?: string | null;
  confidenceText?: string | null;
  priority?: boolean;
  missingMustHavesText?: string[] | string | null;
  secondLook?: boolean;
  needsReviewText?: string | null;
  moreSeniorText?: string | null;
  possibleCopy?: boolean;
  flags?: { flagId?: string; code: string; text: string }[];
  readingText?: string | null;
  pillars?: CvPillar[];
  whatIf?: string[];
  aheadOfNextText?: string | null;
}

export interface RankedCandidates {
  items: RankedCandidate[];
  underReviewText?: string | null;
  aiReadingText?: string | null;
  gapsText?: string | null;
  aiUnavailableText?: string | null;
}

export interface SimilarCandidate extends CandidateIdentity {
  caseId?: string;
  caseRef: string;
  stageText: string;
  similarityText: string;
  possibleCopy: boolean;
}

export interface RatedLevel {
  level: number;
  label: string;
  scorePct: number;
}

export interface PillarChange {
  historyId?: string;
  changedByName?: string | null;
  changedBy?: string;
  oldScorePct: number | null;
  newScorePct: number | null;
  reason: string;
  changedAt: string;
}

export interface EvidencePillar extends CvPillar {
  aiLevelText?: string | null;
  ruleNote?: string | null;
  levels?: RatedLevel[];
  history?: PillarChange[];
  canChange?: boolean;
  suggestedRelevanceText?: string | null;
}

export interface CandidateEvidenceRead {
  candidateId?: string;
  candidateRef?: string;
  fullName?: string;
  evaluationId?: string | null;
  card?: CvExplanation | null;
  cvScores?: EvidencePillar[];
  credentials?: { credentialId: string; rawName: string; certification?: { name: string }; issuedDate?: string | null; expiryDate?: string | null }[];
  experience?: {
    experienceId: string; employer?: string | null; title?: string | null; startDate?: string | null; endDate?: string | null;
    years?: number | null; relevanceCode?: string | null; relevanceText?: string | null; suggestedRelevanceText?: string | null; verificationStatus?: string;
  }[];
  skills?: { name: string; years?: number | null }[];
  flags?: { flagId?: string; text: string }[];
  canEdit?: boolean;
}

export interface MeaningSearchResult extends CandidateIdentity {
  requestId?: string;
  requisitionId?: string;
  lineNo?: number;
  caseId?: string;
  requestNo: string;
  designation: string;
  stageText: string;
  line: string;
  sectionText: string;
  similarityText: string;
}

export type FairnessOutcome = "SHORTLISTED" | "INTERVIEWED" | "SELECTED";
export interface FairnessFilters {
  lineId?: string;
  jobFamilyId?: string;
  from: string;
  to: string;
  outcome: FairnessOutcome;
}

export interface FairnessGroup {
  groupKey: string;
  groupName: string;
  applicants: number;
  passed: number;
  passRate: number;
  ratioToReference: number | null;
  shortfall: number;
  fisherPValue: number | null;
  belowFourFifths: boolean;
  smallSample: boolean;
}

export interface FairnessDimension {
  groups: FairnessGroup[];
  note?: string | null;
}

export interface FairnessReport {
  nationality?: FairnessDimension;
  gender?: FairnessDimension;
  ageBand?: FairnessDimension;
  excludedByScreening: { total: number };
}
