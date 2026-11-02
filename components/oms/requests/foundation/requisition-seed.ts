/**
 * Resource Request Initial Seed Data
 * 
 * Provides canonical reference requests for development, evaluation, and tests:
 * 1. The client's screenshot case (Oracle HCM Functional Consultant, 2 people, Dubai, HR, AED 22,000/mo, 12m)
 * 2. Request with two lines in two departments (demonstrating two different Department Heads)
 * 3. Request with a line waiting for HR approval
 * 4. Request with a returned line
 * 5. Completed request (HR approved)
 * 6. Empty draft request
 */

import {
  ApprovalGate,
  Position,
  RequestLine,
  ResourceRequest,
} from "./requisition.types";
import { buildRoute } from "./route-builder";
import { createPositionsForApprovedLine, deriveRequestStatus } from "./line-status-rules";

// Helper to assemble seed route with decisions
function createSeedRoute(
  line: RequestLine,
  decisions: {
    lm?: { decision: "WAITING" | "APPROVED" | "SENT_BACK" | "DECLINED"; comment?: string; at?: string };
    dh?: { decision: "WAITING" | "APPROVED" | "SENT_BACK" | "DECLINED" | "NOT_YET"; comment?: string; at?: string };
    hr?: { decision: "WAITING" | "APPROVED" | "SENT_BACK" | "DECLINED" | "NOT_YET"; comment?: string; at?: string };
    fin?: { decision: "WAITING" | "APPROVED" | "NOT_YET" | "NOT_NEEDED"; at?: string };
  }
): ApprovalGate[] {
  const baseGates = buildRoute(line, {
    requestorId: "usr-ahmed",
    requestorName: "Ahmed K.",
    requestorManagerId: "usr-sarah",
    requestorManagerName: "Sarah Ahmed",
  });

  return baseGates.map((g) => {
    if (g.gate === "LINE_MANAGER" && decisions.lm) {
      return {
        ...g,
        decision: decisions.lm.decision,
        comment: decisions.lm.comment,
        decidedAt: decisions.lm.at || null,
      };
    }
    if (g.gate === "DEPARTMENT_HEAD" && decisions.dh) {
      return {
        ...g,
        decision: decisions.dh.decision,
        comment: decisions.dh.comment,
        decidedAt: decisions.dh.at || null,
      };
    }
    if (g.gate === "HR" && decisions.hr) {
      return {
        ...g,
        decision: decisions.hr.decision,
        comment: decisions.hr.comment,
        decidedAt: decisions.hr.at || null,
      };
    }
    if (g.gate === "FINANCE_INFO" && decisions.fin) {
      return {
        ...g,
        decision: decisions.fin.decision,
        decidedAt: decisions.fin.at || null,
      };
    }
    return g;
  });
}

// ============================================================================
// 1. Client Screenshot Case (Oracle HCM Functional Consultant, 2 people)
// ============================================================================
const clientCaseLine: RequestLine = {
  lineNo: "L1",
  assignment: {
    location: "DIEZ Headquarters (Dubai Airport Freezone)",
    isRemoteOrHybrid: true,
    departmentOrgUnitId: "dept-hr",
    projectOrInitiative: "HR Transformation Program",
    expectedStartDate: "2026-03-01",
    durationMonths: 12,
    isExtendable: true,
  },
  commercials: {
    engagementModelId: "tm", // Time & Materials
    numberOfPeople: 2,
    estimatedMonthlyRate: 22000, // AED 22,000 / month
    budgetLineId: "HR-TRF-001",
  },
  justification:
    "Oracle Cloud HCM transformation requires 2 functional experts to lead Core HR, Workforce Compensation restructuring, and self-service deployment.",
  status: "DRAFT",
  route: [],
  positions: [],
  history: [
    {
      id: "evt-001",
      lineNo: "L1",
      from: null,
      to: "DRAFT",
      byName: "Ahmed K.",
      byRole: "Requestor",
      comment: "Created draft requisition line.",
      at: "2026-02-15T08:30:00Z",
    },
  ],
};
clientCaseLine.route = buildRoute(clientCaseLine, {
  requestorId: "usr-ahmed",
  requestorName: "Ahmed K.",
  requestorManagerId: "usr-sarah",
  requestorManagerName: "Sarah Ahmed",
});

export const SEED_REQUEST_CLIENT_CASE: ResourceRequest = {
  id: "req-seed-001",
  requestNo: "REQ-2026-0001",
  requestorId: "usr-ahmed",
  requestorName: "Ahmed K.",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "Oracle HCM Functional Consultant",
    category: "Human Resources",
    roleType: "Time & Materials",
    experienceLevel: "Senior (6 to 10 years)",
    keySkills: [
      "Oracle Cloud HCM",
      "Core HR",
      "HCM Data Loader (HDL)",
      "Fast Formulas",
    ],
    niceToHaveSkills: ["Payroll Integration", "OTBI Reporting"],
  },
  lines: [clientCaseLine],
  createdAt: "2026-02-15T08:30:00Z",
  updatedAt: "2026-02-15T08:30:00Z",
  status: deriveRequestStatus([clientCaseLine]),
};

// ============================================================================
// 2. Request with Two Lines in Two Different Departments
// ============================================================================
const twoDeptLine1: RequestLine = {
  lineNo: "L1",
  assignment: {
    location: "DIEZ Headquarters (Dubai Airport Freezone)",
    isRemoteOrHybrid: true,
    departmentOrgUnitId: "dept-digital-security",
    projectOrInitiative: "Cyber Defense SOC Expansion",
    expectedStartDate: "2026-04-01",
    durationMonths: 12,
    isExtendable: true,
  },
  commercials: {
    engagementModelId: "onsite",
    numberOfPeople: 1,
    estimatedMonthlyRate: 28000,
    budgetLineId: "line-cs-dig-001",
  },
  justification: "Senior Cloud Security Solutions Architect for SOC infrastructure hardening.",
  status: "PENDING_DEPT_APPROVAL",
  route: [],
  positions: [],
  history: [],
};
twoDeptLine1.route = createSeedRoute(twoDeptLine1, {
  lm: { decision: "APPROVED", comment: "Endorsed. Meets SOC scale requirements.", at: "2026-02-20T10:00:00Z" },
  dh: { decision: "WAITING" }, // Khalid Al Mansoori (Head of Digital Security)
  hr: { decision: "NOT_YET" },
  fin: { decision: "NOT_YET" },
});

const twoDeptLine2: RequestLine = {
  lineNo: "L2",
  assignment: {
    location: "Dubai Silicon Oasis Campus",
    isRemoteOrHybrid: false,
    departmentOrgUnitId: "dept-it-infra",
    projectOrInitiative: "Cloud Modernization Initiative",
    expectedStartDate: "2026-04-01",
    durationMonths: 12,
    isExtendable: false,
  },
  commercials: {
    engagementModelId: "onsite",
    numberOfPeople: 1,
    estimatedMonthlyRate: 26000,
    budgetLineId: "line-cs-infra-001",
  },
  justification: "Senior Cloud Infrastructure Architect for DSO hybrid cloud data center rollout.",
  status: "PENDING_DEPT_APPROVAL",
  route: [],
  positions: [],
  history: [],
};
twoDeptLine2.route = createSeedRoute(twoDeptLine2, {
  lm: { decision: "WAITING" }, // Sarah Ahmed
  dh: { decision: "NOT_YET" }, // Mona Al Suwaidi (Head of IT Infrastructure)
  hr: { decision: "NOT_YET" },
  fin: { decision: "NOT_YET" },
});

export const SEED_REQUEST_TWO_DEPTS: ResourceRequest = {
  id: "req-seed-002",
  requestNo: "REQ-2026-0002",
  requestorId: "usr-ahmed",
  requestorName: "Ahmed K.",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "Senior Cloud Solutions Architect",
    category: "Technology & Digital",
    roleType: "Staff Augmentation",
    experienceLevel: "Senior (6 to 10 years)",
    keySkills: ["Amazon Web Services (AWS)", "Microsoft Azure", "Terraform", "Kubernetes"],
    niceToHaveSkills: ["Zero Trust Architecture", "CISSP Certification"],
  },
  lines: [twoDeptLine1, twoDeptLine2],
  createdAt: "2026-02-18T09:00:00Z",
  updatedAt: "2026-02-20T10:00:00Z",
  status: deriveRequestStatus([twoDeptLine1, twoDeptLine2]),
};

// ============================================================================
// 3. Request with a Line Waiting for HR Approval
// ============================================================================
const waitingForHrLine: RequestLine = {
  lineNo: "L1",
  assignment: {
    location: "DIEZ Headquarters (Dubai Airport Freezone)",
    isRemoteOrHybrid: true,
    departmentOrgUnitId: "dept-digital-security",
    projectOrInitiative: "Cyber Defense SOC Expansion",
    expectedStartDate: "2026-03-15",
    durationMonths: 12,
    isExtendable: true,
  },
  commercials: {
    engagementModelId: "onsite",
    numberOfPeople: 1,
    estimatedMonthlyRate: 35000,
    budgetLineId: "line-cs-dig-001",
  },
  justification: "Principal Threat Hunting Lead for specialized proactive detection operations.",
  status: "PENDING_HR_APPROVAL",
  route: [],
  positions: [],
  history: [],
};
waitingForHrLine.route = createSeedRoute(waitingForHrLine, {
  lm: { decision: "APPROVED", comment: "Essential role for defense perimeter.", at: "2026-02-22T09:15:00Z" },
  dh: { decision: "APPROVED", comment: "Department budget available and verified.", at: "2026-02-23T14:30:00Z" },
  hr: { decision: "WAITING" }, // Aisha Al Nuaimi (HR Reviewer)
  fin: { decision: "NOT_YET" },
});
waitingForHrLine.positions = createPositionsForApprovedLine(
  waitingForHrLine,
  "Principal Cyber Defense Engineer"
);
// Mark position complete to allow HR review
waitingForHrLine.positions.forEach((p) => {
  p.isComplete = true;
});

export const SEED_REQUEST_WAITING_HR: ResourceRequest = {
  id: "req-seed-003",
  requestNo: "REQ-2026-0003",
  requestorId: "usr-ahmed",
  requestorName: "Ahmed K.",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "Principal Cyber Defense Engineer",
    category: "Cybersecurity & Risk",
    roleType: "Time & Materials",
    experienceLevel: "Lead / Principal (10+ years)",
    keySkills: ["Threat Hunting", "Incident Response", "SIEM (Splunk / Sentinel)", "Vulnerability Assessment"],
    niceToHaveSkills: ["Reverse Engineering", "MITRE ATT&CK Mapping"],
  },
  lines: [waitingForHrLine],
  createdAt: "2026-02-21T11:00:00Z",
  updatedAt: "2026-02-23T14:30:00Z",
  status: deriveRequestStatus([waitingForHrLine]),
};

// ============================================================================
// 4. Request with a Returned Line
// ============================================================================
const returnedLine: RequestLine = {
  lineNo: "L1",
  assignment: {
    location: "DIEZ Headquarters (Dubai Airport Freezone)",
    isRemoteOrHybrid: true,
    departmentOrgUnitId: "dept-hr",
    projectOrInitiative: "Smart Free Zone Customer Experience Portal",
    expectedStartDate: "2026-03-01",
    durationMonths: 6,
    isExtendable: false,
  },
  commercials: {
    engagementModelId: "onsite",
    numberOfPeople: 1,
    estimatedMonthlyRate: 30000,
    budgetLineId: "line-cs-hr-001",
  },
  justification: "Full stack engineering lead for customer onboarding microservices.",
  status: "RETURNED_BY_DEPT",
  route: [],
  positions: [],
  history: [],
};
returnedLine.route = createSeedRoute(returnedLine, {
  lm: { decision: "APPROVED", at: "2026-02-12T10:00:00Z" },
  dh: {
    decision: "SENT_BACK",
    comment: "Please adjust duration from 6 to 12 months to match the standard vendor rate card tier.",
    at: "2026-02-14T16:00:00Z",
  },
  hr: { decision: "NOT_YET" },
  fin: { decision: "NOT_YET" },
});

export const SEED_REQUEST_RETURNED: ResourceRequest = {
  id: "req-seed-004",
  requestNo: "REQ-2026-0004",
  requestorId: "usr-ahmed",
  requestorName: "Ahmed K.",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "Full Stack Technical Lead",
    category: "Technology & Digital",
    roleType: "Staff Augmentation",
    experienceLevel: "Senior (6 to 10 years)",
    keySkills: ["TypeScript", "React / Next.js", "Node.js", "RESTful API Design"],
    niceToHaveSkills: ["Docker", "GraphQL"],
  },
  lines: [returnedLine],
  createdAt: "2026-02-10T14:00:00Z",
  updatedAt: "2026-02-14T16:00:00Z",
  status: deriveRequestStatus([returnedLine]),
};

// ============================================================================
// 5. Completed Request (All lines terminal, HR approved)
// ============================================================================
const completedLine: RequestLine = {
  lineNo: "L1",
  assignment: {
    location: "DIEZ Headquarters (Dubai Airport Freezone)",
    isRemoteOrHybrid: true,
    departmentOrgUnitId: "dept-data-mgmt",
    projectOrInitiative: "Enterprise Data Governance & AI Platform",
    expectedStartDate: "2026-02-01",
    durationMonths: 12,
    isExtendable: true,
  },
  commercials: {
    engagementModelId: "onsite",
    numberOfPeople: 1,
    estimatedMonthlyRate: 25000,
    budgetLineId: "line-cs-data-001",
  },
  justification: "Data platform engineer to establish unified analytical pipelines.",
  status: "HR_APPROVED",
  route: [],
  positions: [],
  history: [],
};
completedLine.route = createSeedRoute(completedLine, {
  lm: { decision: "APPROVED", at: "2026-01-20T10:00:00Z" },
  dh: { decision: "APPROVED", at: "2026-01-22T14:00:00Z" },
  hr: { decision: "APPROVED", comment: "Endorsed for procurement release under Falcon Tech rate card.", at: "2026-01-25T11:00:00Z" },
  fin: { decision: "NOT_NEEDED", at: "2026-01-25T11:05:00Z" },
});
completedLine.positions = createPositionsForApprovedLine(
  completedLine,
  "Enterprise Data Platform Engineer"
);
completedLine.positions.forEach((p) => {
  p.isComplete = true;
});

export const SEED_REQUEST_COMPLETED: ResourceRequest = {
  id: "req-seed-005",
  requestNo: "REQ-2026-0005",
  requestorId: "usr-ahmed",
  requestorName: "Ahmed K.",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "Enterprise Data Platform Engineer",
    category: "Technology & Digital",
    roleType: "Time & Materials",
    experienceLevel: "Senior (6 to 10 years)",
    keySkills: ["Data Warehousing", "Apache Spark", "Python Data Stack (Pandas/NumPy)", "Data Pipelines & ETL"],
    niceToHaveSkills: ["Snowflake", "Power BI"],
  },
  lines: [completedLine],
  createdAt: "2026-01-18T10:00:00Z",
  updatedAt: "2026-01-25T11:00:00Z",
  status: deriveRequestStatus([completedLine]),
};

// ============================================================================
// 6. Empty Draft Request
// ============================================================================
export const SEED_REQUEST_EMPTY_DRAFT: ResourceRequest = {
  id: "req-seed-006",
  requestNo: "REQ-2026-0006",
  requestorId: "usr-ahmed",
  requestorName: "Ahmed K.",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "Lead IT PMO Project Manager",
    category: "Corporate Strategy & PMO",
    roleType: "Full-Time Fixed Contract",
    experienceLevel: "Lead / Principal (10+ years)",
    keySkills: ["Agile / Scrum", "Stakeholder Management", "Vendor Contract Management"],
    niceToHaveSkills: ["PMP / Prince2", "Change Management"],
  },
  lines: [],
  createdAt: "2026-03-01T08:00:00Z",
  updatedAt: "2026-03-01T08:00:00Z",
  status: deriveRequestStatus([]),
};

export const INITIAL_RESOURCE_REQUESTS: ResourceRequest[] = [
  SEED_REQUEST_CLIENT_CASE,
  SEED_REQUEST_TWO_DEPTS,
  SEED_REQUEST_WAITING_HR,
  SEED_REQUEST_RETURNED,
  SEED_REQUEST_COMPLETED,
  SEED_REQUEST_EMPTY_DRAFT,
];
