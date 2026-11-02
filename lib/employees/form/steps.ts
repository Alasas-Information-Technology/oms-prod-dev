import type { FormStepDef, FormSectionDef } from "./types";
import type { TabId } from "@/components/oms/employees/employee-sections";

/**
 * 6-Step Layout & Section Model
 * Mapped from docs/EMPLOYEE-CREATE-REDESIGN.md Sections 1 and 4:
 *
 * Step 1: Identity & contact (personal, contact, languages, additional + identity from overview)
 * Step 2: Career & records (qualification, experience, skills, awards, disciplinary)
 * Step 3: Family & sponsorship (family, sponsorship, religiousLeave)
 * Step 4: Documents (documents)
 * Step 5: Benefits, housing & assets (benefits, tenancy, assets)
 * Step 6: Job & approval (assign, approval, + employment fields of overview)
 *
 * The 18 legacy section codes and their step ownership (from Section 4 table):
 *  1. overview  -> step 6 (employment fields)
 *  2. personal  -> step 1
 *  3. contact   -> step 1
 *  4. languages -> step 1
 *  5. additional -> step 1
 *  6. qualification -> step 2
 *  7. experience -> step 2
 *  8. skills -> step 2
 *  9. awards -> step 2
 *  10. disciplinary -> step 2
 *  11. family -> step 3
 *  12. sponsorship -> step 3
 *  13. religiousLeave -> step 3
 *  14. documents -> step 4
 *  15. benefits -> step 5
 *  16. tenancy -> step 5
 *  17. assign -> step 6 (placement, workSetup, contractProbation)
 *  18. approval -> step 6
 */

export const FORM_STEPS: FormStepDef[] = [
  {
    id: 1,
    key: "identity-contact",
    title: "Identity & contact",
    description: "Who they are and how to reach them.",
    sections: [
      {
        id: "identity",
        stepId: 1,
        title: "Identity",
        description: "Employee number, title, names and profile photo.",
        legacySectionCode: "overview",
        requiredToCreate: ["employeeId", "firstName", "lastName"],
        hasNoneOption: false,
      },
      {
        id: "personal",
        stepId: 1,
        title: "Personal",
        description: "Demographics, nationality and birth details.",
        legacySectionCode: "personal",
        requiredToCreate: ["nationality", "gender", "dateOfBirth"],
        hasNoneOption: false,
      },
      {
        id: "contact",
        stepId: 1,
        title: "Contact",
        description: "Work and personal email, present address, emergency contacts.",
        legacySectionCode: "contact",
        requiredToCreate: ["workEmail"],
        hasNoneOption: false,
      },
      {
        id: "languages",
        stepId: 1,
        title: "Languages",
        description: "Languages spoken, written and read.",
        legacySectionCode: "languages",
        requiredToCreate: [],
        hasNoneOption: true,
        noneOptionLabel: "Not recorded",
      },
      {
        id: "additional",
        stepId: 1,
        title: "More details",
        description: "Additional personal and background information.",
        legacySectionCode: "additional",
        requiredToCreate: [],
        hasNoneOption: true,
        noneOptionLabel: "None recorded",
      },
    ],
  },
  {
    id: 2,
    key: "career-records",
    title: "Career & records",
    description: "Education, work experience, competencies and recognitions.",
    sections: [
      {
        id: "qualification",
        stepId: 2,
        title: "Qualification",
        description: "Degrees, diplomas and attested certifications.",
        legacySectionCode: "qualification",
        requiredToCreate: [],
        hasNoneOption: true,
        noneOptionLabel: "No formal qualifications",
        isOptionalByDefault: true,
      },
      {
        id: "experience",
        stepId: 2,
        title: "Experience",
        description: "Prior employment history and designatory records.",
        legacySectionCode: "experience",
        requiredToCreate: [],
        hasNoneOption: true,
        noneOptionLabel: "First job",
      },
      {
        id: "skills",
        stepId: 2,
        title: "Skills",
        description: "Core skill categories and proficiency ratings.",
        legacySectionCode: "skills",
        requiredToCreate: [],
        hasNoneOption: true,
        noneOptionLabel: "None recorded",
      },
      {
        id: "awards",
        stepId: 2,
        title: "Awards",
        description: "Honors, recognitions and merit certificates.",
        legacySectionCode: "awards",
        requiredToCreate: [],
        hasNoneOption: true,
        noneOptionLabel: "None recorded",
        isOptionalByDefault: true,
      },
      {
        id: "disciplinary",
        stepId: 2,
        title: "Disciplinary",
        description: "Restricted warning logs and formal counselling records.",
        legacySectionCode: "disciplinary",
        requiredToCreate: [],
        hasNoneOption: true,
        noneOptionLabel: "None recorded",
        isOptionalByDefault: true,
      },
    ],
  },
  {
    id: 3,
    key: "family-sponsorship",
    title: "Family & sponsorship",
    description: "Dependants, residency sponsorship and religious leave.",
    sections: [
      {
        id: "family",
        stepId: 3,
        title: "Family",
        description: "Family members, dependants and emergency relations.",
        legacySectionCode: "family",
        requiredToCreate: [],
        hasNoneOption: true,
        noneOptionLabel: "No dependants",
      },
      {
        id: "sponsorship",
        stepId: 3,
        title: "Sponsorship",
        description: "Company visa sponsorship and passport tracking for dependants.",
        legacySectionCode: "sponsorship",
        requiredToCreate: [],
        hasNoneOption: true,
        noneOptionLabel: "Not applicable",
      },
      {
        id: "religiousLeave",
        stepId: 3,
        title: "Religious leave",
        description: "Pilgrimage and statutory religious leave entitlements.",
        legacySectionCode: "religiousLeave",
        requiredToCreate: [],
        hasNoneOption: true,
        noneOptionLabel: "Not applicable",
      },
    ],
  },
  {
    id: 4,
    key: "documents",
    title: "Documents",
    description: "Identity documents, passport, visa and employee declarations.",
    sections: [
      {
        id: "documents",
        stepId: 4,
        title: "Documents",
        description: "Identity proofs, educational certificates and compliance files.",
        legacySectionCode: "documents",
        requiredToCreate: [],
        hasNoneOption: true,
        noneOptionLabel: "Add later",
      },
    ],
  },
  {
    id: 5,
    key: "benefits-housing-assets",
    title: "Benefits, housing & assets",
    description: "Allowances, lease agreements, and company-assigned equipment.",
    sections: [
      {
        id: "benefits",
        stepId: 5,
        title: "Benefits",
        description: "Allowances, air ticket entitlement and health insurance.",
        legacySectionCode: "benefits",
        requiredToCreate: [],
        hasNoneOption: true,
        noneOptionLabel: "None recorded",
      },
      {
        id: "tenancy",
        stepId: 5,
        title: "Tenancy",
        description: "Ejari lease contract and residential address tracking.",
        legacySectionCode: "tenancy",
        requiredToCreate: [],
        hasNoneOption: true,
        noneOptionLabel: "Company-provided or not applicable",
      },
      {
        id: "assets",
        stepId: 5,
        title: "Assets",
        description: "Company vehicle, accommodation, RFID and asset tags.",
        legacySectionCode: "assets",
        requiredToCreate: [],
        hasNoneOption: true,
        noneOptionLabel: "None issued",
        isOptionalByDefault: true,
      },
    ],
  },
  {
    id: 6,
    key: "job-approval",
    title: "Job & approval",
    description: "Employment terms, organizational placement, shift setup and approvals.",
    sections: [
      {
        id: "employment",
        stepId: 6,
        title: "Employment",
        description: "Joining date, employee type, status and legal employer.",
        legacySectionCode: "overview",
        requiredToCreate: [
          "dateOfJoin",
          "employmentType",
          "status",
          "companyName",
          "offerLetter",
        ],
        hasNoneOption: false,
      },
      {
        id: "placement",
        stepId: 6,
        title: "Placement",
        description: "Organisation unit, designation, grade and reporting manager.",
        legacySectionCode: "assign",
        requiredToCreate: ["businessUnit", "position", "reportingManager"],
        hasNoneOption: false,
      },
      {
        id: "workSetup",
        stepId: 6,
        title: "Work setup",
        description: "Location, shift, arrangement, overtime and attendance rules.",
        legacySectionCode: "assign",
        requiredToCreate: [
          "location",
          "shift",
          "workArrangement",
          "otEligible",
          "attendanceRequired",
          "outsourced",
        ],
        hasNoneOption: false,
      },
      {
        id: "contractProbation",
        stepId: 6,
        title: "Contract and probation",
        description: "Contract end date, probation months and confirmation timelines.",
        legacySectionCode: "assign",
        requiredToCreate: [],
        hasNoneOption: false,
      },
      {
        id: "approvalRights",
        stepId: 6,
        title: "Approval rights",
        description: "Application types and workflow delegation rights.",
        legacySectionCode: "approval",
        requiredToCreate: [],
        hasNoneOption: true,
        noneOptionLabel: "Default rights only",
      },
    ],
  },
];

export const ALL_SECTIONS: FormSectionDef[] = FORM_STEPS.flatMap((s) => s.sections);

export const SECTION_BY_ID = new Map<string, FormSectionDef>(
  ALL_SECTIONS.map((s) => [s.id, s])
);

export const STEP_BY_ID = new Map<number, FormStepDef>(
  FORM_STEPS.map((s) => [s.id, s])
);

/**
 * Maps legacy section codes (1-18) to their corresponding section IDs.
 * Used by the progress engine and UI to look up section defs by code.
 */
export const LEGACY_CODE_TO_SECTIONS: Record<string, string[]> = {
  overview: ["identity", "employment"],
  personal: ["personal"],
  contact: ["contact"],
  languages: ["languages"],
  additional: ["additional"],
  qualification: ["qualification"],
  experience: ["experience"],
  skills: ["skills"],
  awards: ["awards"],
  disciplinary: ["disciplinary"],
  family: ["family"],
  sponsorship: ["sponsorship"],
  religiousLeave: ["religiousLeave"],
  documents: ["documents"],
  benefits: ["benefits"],
  tenancy: ["tenancy"],
  assign: ["placement", "workSetup", "contractProbation"],
  approval: ["approvalRights"],
  assets: ["assets"],
};