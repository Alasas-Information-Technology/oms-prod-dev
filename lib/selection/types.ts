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
