/**
 * Configuration and Settings for New Requisition UI
 * Specification: docs/NEW-REQUISITION-UI.md (NR1 Task 5)
 */

export interface CandidateRouteDefinition {
  id: "UNKNOWN" | "KNOWN";
  code: "UNKNOWN" | "KNOWN";
  title: string;
  description: string;
}

export interface SuggestionStarters {
  title: string[];
  justification: string[];
}

export interface NewRequisitionSettings {
  maxEngagementMonths: number;
  draftRetentionDays: number;
  suggestionStarters: SuggestionStarters;
  candidateRoutes: CandidateRouteDefinition[];
}

export const REQUISITION_SETTINGS: NewRequisitionSettings = {
  maxEngagementMonths: 36,
  draftRetentionDays: 60,
  suggestionStarters: {
    title: [
      "Security team expansion",
      "Data platform support",
      "Project surge",
    ],
    justification: [
      "Specialist skills not available in-house",
      "Short-term project demand",
      "Regulatory or audit requirement",
      "Cover for a vacancy",
    ],
  },
  candidateRoutes: [
    {
      id: "UNKNOWN",
      code: "UNKNOWN",
      title: "Unknown candidates",
      description: "Vendors will source candidates for this role",
    },
    {
      id: "KNOWN",
      code: "KNOWN",
      title: "Known candidate",
      description: "You already have a candidate in mind",
    },
  ],
};
