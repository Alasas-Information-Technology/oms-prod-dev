/**
 * Configuration and Settings for New Requisition UI (v2)
 * Specification: docs/NEW-REQUISITION-UI.md (NR1 Task 5)
 *
 * Core Settings:
 * - maxResources: 100
 * - maxMonths: 36
 * - draftRetentionDays: 60
 * - starterSentences: business justification starter sentences
 */

export interface NewRequisitionSettings {
  maxResources: number;
  maxMonths: number;
  draftRetentionDays: number;
  starterSentences: string[];

  // Backward compatibility aliases
  maxEngagementMonths: number;
  suggestionStarters: {
    title: string[];
    justification: string[];
  };
  candidateRoutes: Array<{
    id: "UNKNOWN" | "KNOWN";
    code: "UNKNOWN" | "KNOWN";
    title: string;
    description: string;
  }>;
}

export const REQUISITION_SETTINGS: NewRequisitionSettings = {
  maxResources: 100,
  maxMonths: 36,
  draftRetentionDays: 60,
  starterSentences: [
    "Specialist skills not available in-house",
    "Short-term project demand",
    "Regulatory or audit requirement",
    "Cover for a vacancy",
  ],

  // Legacy mappings for backward compatibility
  maxEngagementMonths: 36,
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
