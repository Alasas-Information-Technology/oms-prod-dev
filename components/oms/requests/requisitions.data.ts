/**
 * Requisition Mock Reference Data & Initial Seeds
 *
 * Provides:
 * - 12 realistic enterprise job titles
 * - Standard deployment models
 * - 8 realistic corporate budget lines with available AED amounts
 * - 4 comprehensive sample requisitions in different lifecycle statuses
 */

import {
  BudgetLineItem,
  Requisition,
} from "./requisitions.types";

export const JOB_TITLES: string[] = [
  "Senior Cloud Solutions Architect",
  "Principal Cyber Defense Engineer",
  "Full Stack Technical Lead",
  "DevOps & Infrastructure Lead",
  "Enterprise Data Platform Engineer",
  "Lead IT PMO Project Manager",
  "Senior SAP Financials Specialist",
  "AI & Machine Learning Engineer",
  "Business Systems Integration Analyst",
  "Mobile Applications Architect",
  "Information Security Compliance Officer",
  "Senior QA Automation Engineer",
];

export const DEPLOYMENT_MODELS: string[] = [
  "Onsite",
  "Offshore",
  "Hybrid",
  "Hourly",
  "UAE National",
];

export const BUDGET_LINES: BudgetLineItem[] = [
  {
    id: "bl-001",
    code: "IT-INFRA-2026-CAPEX",
    name: "IT Infrastructure · Core Cloud & Data Center",
    availableAmount: 2450000,
    costCentre: "CC-8810",
  },
  {
    id: "bl-002",
    code: "SEC-OPS-2026-OPEX",
    name: "Digital Security · Defense Operations & SOC",
    availableAmount: 1820000,
    costCentre: "CC-8820",
  },
  {
    id: "bl-003",
    code: "PMO-TRANS-2026-PROJECTS",
    name: "Strategic PMO · Smart Services Transformation",
    availableAmount: 3100000,
    costCentre: "CC-8830",
  },
  {
    id: "bl-004",
    code: "APP-DEV-2026-OPEX",
    name: "Digital Platforms · Vendor Resourcing & Contracting",
    availableAmount: 1250000,
    costCentre: "CC-8840",
  },
  {
    id: "bl-005",
    code: "DATA-AI-2026-CAPEX",
    name: "Data & Insights · Enterprise Analytics & AI Lab",
    availableAmount: 980000,
    costCentre: "CC-8850",
  },
  {
    id: "bl-006",
    code: "CORP-FIN-2026-CONTINGENCY",
    name: "Corporate Finance · Unallocated Strategic Reserves",
    availableAmount: 4500000,
    costCentre: "CC-8860",
  },
  {
    id: "bl-007",
    code: "CYBER-GOV-2026-COMPLIANCE",
    name: "Risk & Governance · Regulatory Compliance & Audit",
    availableAmount: 750000,
    costCentre: "CC-8870",
  },
  {
    id: "bl-008",
    code: "ERP-UPGRADE-2026-SYSTEMS",
    name: "Enterprise Architecture · Core Systems Modernization",
    availableAmount: 1600000,
    costCentre: "CC-8880",
  },
];

export const SAMPLE_REQUISITIONS: Requisition[] = [
  // 1. DRAFT Requisition
  {
    id: "req-draft-001",
    requisitionNo: "REQ-2026-0186",
    requestorName: "Mariam Al Mansoori",
    orgUnitName: "Digital Security",
    numberOfEmployees: 1,
    jobTitle: "Principal Cyber Defense Engineer",
    deploymentModel: "Onsite",
    estimatedBudget: 420000,
    status: "DRAFT",
    createdAt: "2026-03-28T09:15:00.000Z",
    updatedAt: "2026-03-28T10:45:00.000Z",
    approvals: [
      {
        stage: "DEPARTMENT",
        approverName: "Khalid Al Mansoori",
        decision: "PENDING",
        comment: undefined,
        decidedAt: null,
      },
      {
        stage: "HR",
        approverName: "Aisha Al Nuaimi",
        decision: "PENDING",
        comment: undefined,
        decidedAt: null,
      },
    ],
    positions: [
      {
        positionNo: 1,
        isComplete: false,
        details: {
          workLocation: "DIEZ Headquarters · Dubai Silicon Oasis",
          engagementStart: "2026-05-01",
          engagementEnd: "2027-04-30",
          salaryMin: 32000,
          salaryMax: 35000,
          jobDescription:
            "Lead threat hunting operations, incident response simulations, and zero-trust perimeter enforcement across enterprise infrastructure.",
        },
        roleFunding: {
          roleTitle: "Principal Cyber Defense Engineer",
          reportingTo: "Khalid Al Mansoori (Head of Digital Security)",
          fundingSource: "Digital Security · Defense Operations & SOC",
          allocatedAmount: 420000,
          costCentre: "CC-8820",
        },
        attachments: [
          {
            id: "att-101",
            documentType: "Passport Copy",
            fileName: "Passport_Mariam_Candidate.pdf",
            fileSize: "2.4 MB",
            uploadedAt: "2026-03-28T09:30:00.000Z",
            verificationStatus: "Verified",
          },
          {
            id: "att-102",
            documentType: "Emirates ID",
            fileName: "Emirates_ID_Front_Back.pdf",
            fileSize: "1.8 MB",
            uploadedAt: "2026-03-28T09:32:00.000Z",
            verificationStatus: "Verified",
          },
        ],
      },
    ],
    statusEvents: [
      {
        id: "evt-001",
        timestamp: "2026-03-28T09:15:00.000Z",
        fromStatus: null,
        toStatus: "DRAFT",
        actor: "Mariam Al Mansoori",
        role: "Requestor",
        comment: "Initial draft requisition initialized",
      },
    ],
  },

  // 2. PENDING_DEPT_APPROVAL Requisition
  {
    id: "req-pending-dept-002",
    requisitionNo: "REQ-2026-0185",
    requestorName: "Ahmed Al Zaabi",
    orgUnitName: "IT Infrastructure",
    numberOfEmployees: 2,
    jobTitle: "Senior Cloud Solutions Architect",
    deploymentModel: "Hybrid",
    estimatedBudget: 860000,
    status: "PENDING_DEPT_APPROVAL",
    createdAt: "2026-03-25T08:00:00.000Z",
    updatedAt: "2026-03-26T14:20:00.000Z",
    approvals: [
      {
        stage: "DEPARTMENT",
        approverName: "Mona Al Marri",
        decision: "PENDING",
        comment: "Under technical scope and departmental headcount review",
        decidedAt: null,
      },
      {
        stage: "HR",
        approverName: "Aisha Al Nuaimi",
        decision: "PENDING",
        comment: undefined,
        decidedAt: null,
      },
    ],
    positions: [
      {
        positionNo: 1,
        isComplete: true,
        details: {
          workLocation: "Hybrid · DIEZ Tech Hub & Remote",
          engagementStart: "2026-05-15",
          engagementEnd: "2027-05-14",
          salaryMin: 34000,
          salaryMax: 38000,
          jobDescription:
            "Architect sovereign hybrid cloud foundations and multi-tenant Kubernetes platforms compliant with UAE national cybersecurity standards.",
        },
        roleFunding: {
          roleTitle: "Senior Cloud Solutions Architect (Primary)",
          reportingTo: "Mona Al Marri (Head of IT Infrastructure)",
          fundingSource: "IT Infrastructure · Core Cloud & Data Center",
          allocatedAmount: 430000,
          costCentre: "CC-8810",
        },
        attachments: [
          {
            id: "att-201",
            documentType: "Passport Copy",
            fileName: "Passport_Candidate_A.pdf",
            fileSize: "2.1 MB",
            uploadedAt: "2026-03-25T11:00:00.000Z",
            verificationStatus: "Verified",
          },
          {
            id: "att-202",
            documentType: "Emirates ID",
            fileName: "EID_Candidate_A.pdf",
            fileSize: "1.6 MB",
            uploadedAt: "2026-03-25T11:05:00.000Z",
            verificationStatus: "Verified",
          },
          {
            id: "att-203",
            documentType: "Certificates",
            fileName: "AWS_Solutions_Architect_Professional.pdf",
            fileSize: "3.2 MB",
            uploadedAt: "2026-03-25T11:10:00.000Z",
            verificationStatus: "Verified",
          },
        ],
      },
      {
        positionNo: 2,
        isComplete: true,
        details: {
          workLocation: "Hybrid · DIEZ Tech Hub & Remote",
          engagementStart: "2026-05-15",
          engagementEnd: "2027-05-14",
          salaryMin: 34000,
          salaryMax: 38000,
          jobDescription:
            "Design automation pipelines, infrastructure-as-code, and cloud governance frameworks.",
        },
        roleFunding: {
          roleTitle: "Senior Cloud Solutions Architect (Secondary)",
          reportingTo: "Mona Al Marri (Head of IT Infrastructure)",
          fundingSource: "IT Infrastructure · Core Cloud & Data Center",
          allocatedAmount: 430000,
          costCentre: "CC-8810",
        },
        attachments: [
          {
            id: "att-204",
            documentType: "Passport Copy",
            fileName: "Passport_Candidate_B.pdf",
            fileSize: "2.3 MB",
            uploadedAt: "2026-03-25T11:15:00.000Z",
            verificationStatus: "Verified",
          },
          {
            id: "att-205",
            documentType: "Emirates ID",
            fileName: "EID_Candidate_B.pdf",
            fileSize: "1.9 MB",
            uploadedAt: "2026-03-25T11:20:00.000Z",
            verificationStatus: "Verified",
          },
        ],
      },
    ],
    statusEvents: [
      {
        id: "evt-002",
        timestamp: "2026-03-25T08:00:00.000Z",
        fromStatus: null,
        toStatus: "DRAFT",
        actor: "Ahmed Al Zaabi",
        role: "Requestor",
      },
      {
        id: "evt-003",
        timestamp: "2026-03-26T14:20:00.000Z",
        fromStatus: "DRAFT",
        toStatus: "PENDING_DEPT_APPROVAL",
        actor: "Ahmed Al Zaabi",
        role: "Requestor",
        comment: "Submitted for Department Head approval",
      },
    ],
  },

  // 3. RETURNED_BY_DEPT Requisition (Illustrates the Department return loop)
  {
    id: "req-returned-dept-003",
    requisitionNo: "REQ-2026-0184",
    requestorName: "Rashid Al Falasi",
    orgUnitName: "Strategic PMO",
    numberOfEmployees: 1,
    jobTitle: "Lead IT PMO Project Manager",
    deploymentModel: "Onsite",
    estimatedBudget: 540000,
    status: "RETURNED_BY_DEPT",
    createdAt: "2026-03-20T10:00:00.000Z",
    updatedAt: "2026-03-24T16:30:00.000Z",
    approvals: [
      {
        stage: "DEPARTMENT",
        approverName: "Youssef Bin Ghalita",
        decision: "RETURNED",
        comment:
          "Please adjust the salary band and attach updated PMP certification verification before resubmitting.",
        decidedAt: "2026-03-24T16:30:00.000Z",
      },
      {
        stage: "HR",
        approverName: "Aisha Al Nuaimi",
        decision: "PENDING",
        comment: undefined,
        decidedAt: null,
      },
    ],
    positions: [
      {
        positionNo: 1,
        isComplete: true,
        details: {
          workLocation: "DIEZ Headquarters · Floor 5",
          engagementStart: "2026-06-01",
          engagementEnd: "2027-05-31",
          salaryMin: 40000,
          salaryMax: 45000,
          jobDescription:
            "Lead end-to-end delivery of the freezone digital transformation roadmaps, orchestrating cross-functional teams and executive governance reporting.",
        },
        roleFunding: {
          roleTitle: "Lead IT PMO Project Manager",
          reportingTo: "Youssef Bin Ghalita (Head of PMO)",
          fundingSource: "Strategic PMO · Smart Services Transformation",
          allocatedAmount: 540000,
          costCentre: "CC-8830",
        },
        attachments: [
          {
            id: "att-301",
            documentType: "Passport Copy",
            fileName: "Passport_Rashid_Lead.pdf",
            fileSize: "2.0 MB",
            uploadedAt: "2026-03-20T10:15:00.000Z",
            verificationStatus: "Verified",
          },
          {
            id: "att-302",
            documentType: "Emirates ID",
            fileName: "EmiratesID_Rashid_Lead.pdf",
            fileSize: "1.7 MB",
            uploadedAt: "2026-03-20T10:18:00.000Z",
            verificationStatus: "Verified",
          },
        ],
      },
    ],
    statusEvents: [
      {
        id: "evt-004",
        timestamp: "2026-03-20T10:00:00.000Z",
        fromStatus: null,
        toStatus: "DRAFT",
        actor: "Rashid Al Falasi",
        role: "Requestor",
      },
      {
        id: "evt-005",
        timestamp: "2026-03-21T09:00:00.000Z",
        fromStatus: "DRAFT",
        toStatus: "PENDING_DEPT_APPROVAL",
        actor: "Rashid Al Falasi",
        role: "Requestor",
      },
      {
        id: "evt-006",
        timestamp: "2026-03-24T16:30:00.000Z",
        fromStatus: "PENDING_DEPT_APPROVAL",
        toStatus: "RETURNED_BY_DEPT",
        actor: "Youssef Bin Ghalita",
        role: "HOD",
        comment:
          "Please adjust the salary band and attach updated PMP certification verification before resubmitting.",
      },
    ],
  },

  // 4. HR_APPROVED Requisition (Completed 2-stage approval workflow)
  {
    id: "req-hr-approved-004",
    requisitionNo: "REQ-2026-0180",
    requestorName: "Mariam Al Mansoori",
    orgUnitName: "Digital Security",
    numberOfEmployees: 1,
    jobTitle: "Information Security Compliance Officer",
    deploymentModel: "UAE National",
    estimatedBudget: 380000,
    status: "HR_APPROVED",
    createdAt: "2026-03-10T08:30:00.000Z",
    updatedAt: "2026-03-18T15:10:00.000Z",
    approvals: [
      {
        stage: "DEPARTMENT",
        approverName: "Khalid Al Mansoori",
        decision: "APPROVED",
        comment: "Budget verified against CC-8870 and head count quota allocated.",
        decidedAt: "2026-03-14T11:45:00.000Z",
      },
      {
        stage: "HR",
        approverName: "Aisha Al Nuaimi",
        decision: "APPROVED",
        comment: "All compliance documents verified. UAE National priority hiring endorsed.",
        decidedAt: "2026-03-18T15:10:00.000Z",
      },
    ],
    positions: [
      {
        positionNo: 1,
        isComplete: true,
        details: {
          workLocation: "DIEZ Headquarters · Dubai Silicon Oasis",
          engagementStart: "2026-04-15",
          engagementEnd: "2027-04-14",
          salaryMin: 28000,
          salaryMax: 32000,
          jobDescription:
            "Ensure adherence to UAE Information Assurance Standards (NESA), ISO 27001 ISMS audits, and vendor security compliance assessments.",
        },
        roleFunding: {
          roleTitle: "Information Security Compliance Officer",
          reportingTo: "Khalid Al Mansoori (Head of Digital Security)",
          fundingSource: "Risk & Governance · Regulatory Compliance & Audit",
          allocatedAmount: 380000,
          costCentre: "CC-8870",
        },
        attachments: [
          {
            id: "att-401",
            documentType: "Passport Copy",
            fileName: "Passport_UAE_National.pdf",
            fileSize: "2.5 MB",
            uploadedAt: "2026-03-10T09:00:00.000Z",
            verificationStatus: "Verified",
          },
          {
            id: "att-402",
            documentType: "Emirates ID",
            fileName: "EmiratesID_UAE_National.pdf",
            fileSize: "1.9 MB",
            uploadedAt: "2026-03-10T09:05:00.000Z",
            verificationStatus: "Verified",
          },
          {
            id: "att-403",
            documentType: "Certificates",
            fileName: "CISA_Compliance_Certification.pdf",
            fileSize: "1.4 MB",
            uploadedAt: "2026-03-10T09:10:00.000Z",
            verificationStatus: "Verified",
          },
        ],
      },
    ],
    statusEvents: [
      {
        id: "evt-007",
        timestamp: "2026-03-10T08:30:00.000Z",
        fromStatus: null,
        toStatus: "DRAFT",
        actor: "Mariam Al Mansoori",
        role: "Requestor",
      },
      {
        id: "evt-008",
        timestamp: "2026-03-11T10:00:00.000Z",
        fromStatus: "DRAFT",
        toStatus: "PENDING_DEPT_APPROVAL",
        actor: "Mariam Al Mansoori",
        role: "Requestor",
        comment: "Submitted for Department Head approval",
      },
      {
        id: "evt-009",
        timestamp: "2026-03-14T11:45:00.000Z",
        fromStatus: "PENDING_DEPT_APPROVAL",
        toStatus: "DEPT_APPROVED",
        actor: "Khalid Al Mansoori",
        role: "HOD",
        comment: "Department approval granted",
      },
      {
        id: "evt-010",
        timestamp: "2026-03-15T09:00:00.000Z",
        fromStatus: "DEPT_APPROVED",
        toStatus: "PENDING_HR_APPROVAL",
        actor: "Mariam Al Mansoori",
        role: "Requestor",
        comment: "Submitted for HR Head approval",
      },
      {
        id: "evt-011",
        timestamp: "2026-03-18T15:10:00.000Z",
        fromStatus: "PENDING_HR_APPROVAL",
        toStatus: "HR_APPROVED",
        actor: "Aisha Al Nuaimi",
        role: "HR",
        comment: "Final HR endorsement completed",
      },
    ],
  },
];
