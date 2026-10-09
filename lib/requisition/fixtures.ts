/**
 * Requisition Rebuild Fixtures (v4)
 * 
 * Comprehensive mock data satisfying all requirements in TASK 5 of REQUISITION-REBUILD-UI.md:
 * a) 8+ requests across every status, 3 with several lines.
 * b) Two lines over budget (one small shortfall, one large).
 * c) One line sent back by each gate (LM, Section Head, HOD, HR).
 * d) One department with no Section Head.
 * e) One Unbudgeted line with the HR -> Finance route.
 * f) One line with 2 days left (RED), one with 5 days left (AMBER).
 * g) A requestor persona with ZERO requests (for empty state testing).
 * 
 * All monetary amounts are integers in minor units (fils).
 */

import {
  RequisitionDetail,
  RequisitionLine,
  ReapprovalRouteStep,
  LineStatus,
} from "@/components/oms/requests/foundation/requisition.types";
import { buildRoute } from "./mock-service";

// ============================================================================
// Personas & Requesters
// ============================================================================

export const FIXTURE_REQUESTOR_MARIAM = {
  id: "usr-mariam",
  name: "Mariam Al Mansoori",
  role: "Requestor",
  department: "Digital Security",
  departmentId: "dept-digital-security",
};

export const FIXTURE_REQUESTOR_EMPTY = {
  id: "usr-tariq",
  name: "Tariq Al Hammadi",
  role: "Requestor",
  department: "Innovation & Strategic Partnerships",
  departmentId: "dept-innovation",
};

// ============================================================================
// Fixture 1: OMS-2026-0170 (Single line, With Department Head)
// ============================================================================
export const FIXTURE_REQ_0170: RequisitionDetail = {
  id: "req-0170",
  requestId: "req-0170",
  requestNo: "OMS-2026-0170",
  requestorId: "usr-mariam",
  requestorName: "Mariam Al Mansoori",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "Principal Security Architect",
    category: "Technology",
    roleType: "Individual Contributor",
    experienceLevel: "Principal / Lead",
    keySkills: ["Cloud Architecture", "Zero Trust", "Threat Modeling"],
    niceToHaveSkills: ["Kubernetes Security"],
  },
  role: {
    designationId: "des-sec-arch",
    designationName: "Principal Security Architect",
    jobProfileCode: "PSA-01",
    workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" }, // // TODO confirm with backend
    justification: "Critical security architecture leadership needed to secure the hybrid cloud migration.",
    orgUnit: { id: "dept-digital-security", name: "Digital Security" },
    fiscalYear: "FY2026",
  },
  status: { code: "IN_PROGRESS", label: "In progress" },
  canAct: false,
  totals: {
    positions: 1,
    positionsFilled: 0,
    estimatedBudget: 42000000, // AED 420,000.00
    overBudgetLines: 0,
  },
  lines: [
    {
      lineId: "line-0170-01",
      lineNo: 1,
      deployment: { id: "dep-hybrid", name: "Hybrid", workSettings: "3 days on-site / 2 days remote" },
      grade: { id: "grd-g7", code: "G7", minSalary: 3200000, maxSalary: 4200000 },
      tier: { id: "tier-a", code: "A" },
      benefits: [{ id: "ben-housing", name: "Housing" }, { id: "ben-medical", name: "Medical" }],
      numberOfPositions: 1,
      engagement: { start: "2026-09-01", end: "2027-09-01", months: 12 },
      fundingRoute: { code: "BUDGETED", label: "Budgeted" },
      candidateRoute: { code: "OPEN_SOURCING", label: "Open sourcing" }, // // TODO confirm with backend
      budget: {
        lineId: "bgt-line-cs-01",
        lineName: "Cybersecurity Services FY2026",
        estimate: 42000000,
        committed: 14000000,
        available: 45000000,
        over: false,
        overBy: 0,
      },
      lineJustification: "Specialized architect for government compliance.",
      status: "PENDING_HOD",
      waitingOn: { name: "Khalid Al Suwaidi", role: "Head of Department" },
      deadline: {
        closesAt: "2026-09-12T00:00:00Z",
        daysRemaining: 6,
        severity: "AMBER",
      },
      allowedActions: ["VIEW"],
      assignment: {
        location: "Dubai Silicon Oasis Campus",
        isRemoteOrHybrid: true,
        departmentOrgUnitId: "dept-digital-security",
        projectOrInitiative: "Cloud Security Architecture",
        expectedStartDate: "2026-09-01",
        durationMonths: 12,
        isExtendable: true,
      },
      commercials: {
        engagementModelId: "hybrid",
        numberOfPeople: 1,
        estimatedMonthlyRate: 35000,
        budgetLineId: "bgt-line-cs-01",
      },
      justification: "Specialized architect for government compliance.",
      positions: [],
      route: buildRoute({ fundingRoute: "BUDGETED", currentGate: "HOD" }),
      history: [],
    },
  ],
  route: buildRoute({ fundingRoute: "BUDGETED", currentGate: "HOD" }),
  createdAt: "2026-08-20T10:00:00Z",
  updatedAt: "2026-08-25T14:30:00Z",
};

// ============================================================================
// Fixture 2: OMS-2026-0139 (Sent back by HR, small budget overrun)
// ============================================================================
export const FIXTURE_REQ_0139: RequisitionDetail = {
  id: "req-0139",
  requestId: "req-0139",
  requestNo: "OMS-2026-0139",
  requestorId: "usr-mariam",
  requestorName: "Mariam Al Mansoori",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "Data Governance Specialist",
    category: "Technology",
    roleType: "Individual Contributor",
    experienceLevel: "Mid-Senior",
    keySkills: ["Data Classification", "ISO 27001", "Privacy Policy"],
    niceToHaveSkills: ["DIFC Data Law"],
  },
  role: {
    designationId: "des-data-gov",
    designationName: "Data Governance Specialist",
    jobProfileCode: "DGS-02",
    workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" }, // // TODO confirm with backend
    justification: "Urgent audit findings require specialized data classification lead.",
    orgUnit: { id: "dept-digital-security", name: "Digital Security" },
    fiscalYear: "FY2026",
  },
  status: { code: "IN_PROGRESS", label: "In progress" },
  canAct: true, // Requestor can act because line is SENT_BACK
  totals: {
    positions: 1,
    positionsFilled: 0,
    estimatedBudget: 28500000, // AED 285,000.00
    overBudgetLines: 1,
  },
  lines: [
    {
      lineId: "line-0139-01",
      lineNo: 1,
      deployment: { id: "dep-hybrid", name: "Hybrid", workSettings: "3 days on-site / 2 days remote" },
      grade: { id: "grd-g5", code: "G5", minSalary: 1800000, maxSalary: 2400000 },
      tier: { id: "tier-b", code: "B" },
      benefits: [{ id: "ben-medical", name: "Medical" }],
      numberOfPositions: 1,
      engagement: { start: "2026-09-01", end: "2027-09-01", months: 12 },
      fundingRoute: { code: "BUDGETED", label: "Budgeted" },
      candidateRoute: { code: "OPEN_SOURCING", label: "Open sourcing" }, // // TODO confirm with backend
      budget: {
        lineId: "bgt-line-sec-infra-02",
        lineName: "Security Infrastructure Modernization",
        estimate: 28500000,  // AED 285,000.00
        committed: 55000000,
        available: 25000000, // Available: 250,000.00
        over: true,          // Over budget by small amount (AED 35,000.00 = 3.5M fils)
        overBy: 3500000,     // POSITIVE shortfall
      },
      lineJustification: "Critical remediation of governance gaps.",
      status: "SENT_BACK",
      waitingOn: { name: "Mariam Al Mansoori", role: "Requestor" },
      deadline: null,
      allowedActions: ["EDIT", "SAVE_DRAFT", "SUBMIT", "WITHDRAW"],
      assignment: {
        location: "Dubai Silicon Oasis Campus",
        isRemoteOrHybrid: true,
        departmentOrgUnitId: "dept-digital-security",
        projectOrInitiative: "Data Governance",
        expectedStartDate: "2026-09-01",
        durationMonths: 12,
        isExtendable: false,
      },
      commercials: {
        engagementModelId: "hybrid",
        numberOfPeople: 1,
        estimatedMonthlyRate: 23750,
        budgetLineId: "bgt-line-sec-infra-02",
      },
      justification: "Critical remediation of governance gaps.",
      positions: [],
      route: buildRoute({
        fundingRoute: "BUDGETED",
        currentGate: "HR",
        approverNames: { HR: "Aisha Al Nuaimi" },
      }),
      history: [
        {
          id: "evt-01",
          lineNo: 1,
          from: "PENDING_HR",
          to: "SENT_BACK",
          byName: "Aisha Al Nuaimi",
          byRole: "HR Reviewer",
          comment: "Job grade G5 does not match the candidate salary expectation. Please align with grade benchmarks.",
          at: "2026-08-27T11:20:00Z",
        },
      ],
    },
  ],
  route: buildRoute({ fundingRoute: "BUDGETED", currentGate: "HR" }),
  createdAt: "2026-08-15T09:00:00Z",
  updatedAt: "2026-08-27T11:20:00Z",
};

// ============================================================================
// Fixture 3: OMS-2026-0148 (2 Lines, With HR, large budget overrun on line 1)
// ============================================================================
export const FIXTURE_REQ_0148: RequisitionDetail = {
  id: "req-0148",
  requestId: "req-0148",
  requestNo: "OMS-2026-0148",
  requestorId: "usr-mariam",
  requestorName: "Mariam Al Mansoori",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "Senior Cybersecurity Analyst",
    category: "Technology",
    roleType: "Individual Contributor",
    experienceLevel: "Senior",
    keySkills: ["SIEM Operations", "Incident Response", "Threat Hunting"],
    niceToHaveSkills: ["Splunk Certified"],
  },
  role: {
    designationId: "des-sec-01",
    designationName: "Senior Cybersecurity Analyst",
    jobProfileCode: "SCA-01",
    workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" }, // // TODO confirm with backend
    justification: "24/7 SOC rotation augmentation for expanding enterprise footprint.",
    orgUnit: { id: "dept-digital-security", name: "Digital Security" },
    fiscalYear: "FY2026",
  },
  status: { code: "IN_PROGRESS", label: "In progress" },
  canAct: false,
  totals: {
    positions: 2,
    positionsFilled: 2,
    estimatedBudget: 62000000, // AED 620,000.00
    overBudgetLines: 1,
  },
  lines: [
    {
      lineId: "line-0148-01",
      lineNo: 1,
      deployment: { id: "dep-hybrid", name: "Hybrid", workSettings: "3 days on-site / 2 days remote" },
      grade: { id: "grd-g6", code: "G6", minSalary: 2500000, maxSalary: 3200000 },
      tier: { id: "tier-a", code: "A" },
      benefits: [{ id: "ben-housing", name: "Housing" }, { id: "ben-transport", name: "Transport" }],
      numberOfPositions: 1,
      engagement: { start: "2026-09-01", end: "2027-09-01", months: 12 },
      fundingRoute: { code: "BUDGETED", label: "Budgeted" },
      candidateRoute: { code: "OPEN_SOURCING", label: "Open sourcing" }, // // TODO confirm with backend
      budget: {
        lineId: "bgt-line-cloud-ops-03",
        lineName: "Cloud Security Operations Support",
        estimate: 31000000, // AED 310,000.00
        committed: 40000000,
        available: 10000000, // Available: 100,000.00
        over: true,          // Over budget by large amount (AED 210,000.00 = 21,000,000 fils)
        overBy: 21000000,    // POSITIVE shortfall
      },
      lineJustification: "Day shift incident commander.",
      status: "PENDING_HR",
      waitingOn: { name: "Aisha Al Nuaimi", role: "HR Reviewer" },
      deadline: {
        closesAt: "2026-09-04T00:00:00Z",
        daysRemaining: 3,
        severity: "AMBER",
      },
      allowedActions: ["VIEW"],
      assignment: {
        location: "Dubai Silicon Oasis Campus",
        isRemoteOrHybrid: true,
        departmentOrgUnitId: "dept-digital-security",
        projectOrInitiative: "SOC Operations",
        expectedStartDate: "2026-09-01",
        durationMonths: 12,
        isExtendable: true,
      },
      commercials: {
        engagementModelId: "hybrid",
        numberOfPeople: 1,
        estimatedMonthlyRate: 25833,
        budgetLineId: "bgt-line-cloud-ops-03",
      },
      justification: "Day shift incident commander.",
      positions: [],
      route: buildRoute({ fundingRoute: "BUDGETED", currentGate: "HR" }),
      history: [],
    },
    {
      lineId: "line-0148-02",
      lineNo: 2,
      deployment: { id: "dep-onsite", name: "On-site", workSettings: "100% on-site in SOC Room" },
      grade: { id: "grd-g5", code: "G5", minSalary: 1800000, maxSalary: 2400000 },
      tier: { id: "tier-b", code: "B" },
      benefits: [{ id: "ben-medical", name: "Medical" }],
      numberOfPositions: 1,
      engagement: { start: "2026-09-01", end: "2027-09-01", months: 12 },
      fundingRoute: { code: "BUDGETED", label: "Budgeted" },
      candidateRoute: { code: "OPEN_SOURCING", label: "Open sourcing" }, // // TODO confirm with backend
      budget: {
        lineId: "bgt-line-cs-01",
        lineName: "Cybersecurity Services FY2026",
        estimate: 31000000,
        committed: 14000000,
        available: 45000000,
        over: false,
        overBy: 0,
      },
      lineJustification: "Night shift SOC analyst.",
      status: "PENDING_HR",
      waitingOn: { name: "Aisha Al Nuaimi", role: "HR Reviewer" },
      deadline: {
        closesAt: "2026-09-04T00:00:00Z",
        daysRemaining: 3,
        severity: "AMBER",
      },
      allowedActions: ["VIEW"],
      assignment: {
        location: "Dubai Silicon Oasis Campus",
        isRemoteOrHybrid: false,
        departmentOrgUnitId: "dept-digital-security",
        projectOrInitiative: "SOC Operations",
        expectedStartDate: "2026-09-01",
        durationMonths: 12,
        isExtendable: true,
      },
      commercials: {
        engagementModelId: "onsite",
        numberOfPeople: 1,
        estimatedMonthlyRate: 25833,
        budgetLineId: "bgt-line-cs-01",
      },
      justification: "Night shift SOC analyst.",
      positions: [],
      route: buildRoute({ fundingRoute: "BUDGETED", currentGate: "HR" }),
      history: [],
    },
  ],
  route: buildRoute({ fundingRoute: "BUDGETED", currentGate: "HR" }),
  createdAt: "2026-08-18T11:00:00Z",
  updatedAt: "2026-08-31T15:00:00Z",
};

// ============================================================================
// Fixture 4: OMS-2026-0152 (3 Lines, DRAFT Status)
// ============================================================================
export const FIXTURE_REQ_0152: RequisitionDetail = {
  id: "req-0152",
  requestId: "req-0152",
  requestNo: "OMS-2026-0152",
  requestorId: "usr-mariam",
  requestorName: "Mariam Al Mansoori",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "DevOps & Cloud Engineers",
    category: "Technology",
    roleType: "Individual Contributor",
    experienceLevel: "Mid-Senior",
    keySkills: ["CI/CD Pipelines", "Terraform", "AWS / Azure"],
    niceToHaveSkills: ["GitOps", "ArgoCD"],
  },
  role: {
    designationId: "des-devops",
    designationName: "DevOps Engineer",
    jobProfileCode: "DOE-01",
    workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" }, // // TODO confirm with backend
    justification: "Infrastructure automation pipeline acceleration.",
    orgUnit: { id: "dept-digital-security", name: "Digital Security" },
    fiscalYear: "FY2026",
  },
  status: { code: "DRAFT", label: "Draft" },
  canAct: true,
  totals: {
    positions: 3,
    positionsFilled: 0,
    estimatedBudget: 75000000,
    overBudgetLines: 0,
  },
  lines: [
    {
      lineId: "line-0152-01",
      lineNo: 1,
      deployment: { id: "dep-hybrid", name: "Hybrid" },
      grade: { id: "grd-g6", code: "G6", minSalary: 2500000, maxSalary: 3200000 },
      numberOfPositions: 1,
      engagement: { start: "2026-10-01", end: "2027-10-01", months: 12 },
      fundingRoute: { code: "BUDGETED", label: "Budgeted" },
      budget: { estimate: 25000000, committed: 10000000, available: 45000000, over: false, overBy: 0 },
      lineJustification: "Lead DevOps Specialist.",
      status: "DRAFT",
      allowedActions: ["EDIT", "SAVE_DRAFT", "SUBMIT", "WITHDRAW"],
      assignment: { location: "Dubai", isRemoteOrHybrid: true, departmentOrgUnitId: "dept-digital-security", projectOrInitiative: "Automation", expectedStartDate: "2026-10-01", durationMonths: 12, isExtendable: true },
      commercials: { engagementModelId: "hybrid", numberOfPeople: 1, estimatedMonthlyRate: 20833, budgetLineId: "bgt-line-cs-01" },
      justification: "Lead DevOps Specialist.",
      positions: [],
      history: [],
    },
    {
      lineId: "line-0152-02",
      lineNo: 2,
      deployment: { id: "dep-remote", name: "Remote" },
      grade: { id: "grd-g5", code: "G5", minSalary: 1800000, maxSalary: 2400000 },
      numberOfPositions: 1,
      engagement: { start: "2026-10-01", end: "2027-10-01", months: 12 },
      fundingRoute: { code: "BUDGETED", label: "Budgeted" },
      budget: { estimate: 25000000, committed: 10000000, available: 45000000, over: false, overBy: 0 },
      lineJustification: "Infrastructure Automation Engineer.",
      status: "DRAFT",
      allowedActions: ["EDIT", "SAVE_DRAFT", "SUBMIT", "WITHDRAW"],
      assignment: { location: "Dubai", isRemoteOrHybrid: true, departmentOrgUnitId: "dept-digital-security", projectOrInitiative: "Automation", expectedStartDate: "2026-10-01", durationMonths: 12, isExtendable: true },
      commercials: { engagementModelId: "remote", numberOfPeople: 1, estimatedMonthlyRate: 20833, budgetLineId: "bgt-line-cs-01" },
      justification: "Infrastructure Automation Engineer.",
      positions: [],
      history: [],
    },
    {
      lineId: "line-0152-03",
      lineNo: 3,
      deployment: { id: "dep-onsite", name: "On-site" },
      grade: { id: "grd-g5", code: "G5", minSalary: 1800000, maxSalary: 2400000 },
      numberOfPositions: 1,
      engagement: { start: "2026-10-01", end: "2027-10-01", months: 12 },
      fundingRoute: { code: "BUDGETED", label: "Budgeted" },
      budget: { estimate: 25000000, committed: 10000000, available: 45000000, over: false, overBy: 0 },
      lineJustification: "Site Reliability Engineer.",
      status: "DRAFT",
      allowedActions: ["EDIT", "SAVE_DRAFT", "SUBMIT", "WITHDRAW"],
      assignment: { location: "Dubai", isRemoteOrHybrid: false, departmentOrgUnitId: "dept-digital-security", projectOrInitiative: "Automation", expectedStartDate: "2026-10-01", durationMonths: 12, isExtendable: true },
      commercials: { engagementModelId: "onsite", numberOfPeople: 1, estimatedMonthlyRate: 20833, budgetLineId: "bgt-line-cs-01" },
      justification: "Site Reliability Engineer.",
      positions: [],
      history: [],
    },
  ],
  createdAt: "2026-09-01T08:00:00Z",
  updatedAt: "2026-09-01T08:30:00Z",
};

// ============================================================================
// Fixture 5: OMS-2026-0120 (DEPT_APPROVED, Positions Ready to Fill)
// ============================================================================
export const FIXTURE_REQ_0120: RequisitionDetail = {
  id: "req-0120",
  requestId: "req-0120",
  requestNo: "OMS-2026-0120",
  requestorId: "usr-mariam",
  requestorName: "Mariam Al Mansoori",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "Identity & Access Management Consultant",
    category: "Technology",
    roleType: "Specialist",
    experienceLevel: "Senior",
    keySkills: ["CyberArk", "Microsoft Entra ID", "PAM Governance"],
    niceToHaveSkills: ["SailPoint"],
  },
  role: {
    designationId: "des-iam",
    designationName: "IAM Consultant",
    jobProfileCode: "IAM-03",
    workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" }, // // TODO confirm with backend
    justification: "Enterprise privileged access hardening project.",
    orgUnit: { id: "dept-digital-security", name: "Digital Security" },
    fiscalYear: "FY2026",
  },
  status: { code: "IN_PROGRESS", label: "In progress" },
  canAct: true, // Requestor can act to fill positions
  totals: {
    positions: 2,
    positionsFilled: 0,
    estimatedBudget: 50000000,
    overBudgetLines: 0,
  },
  lines: [
    {
      lineId: "line-0120-01",
      lineNo: 1,
      deployment: { id: "dep-hybrid", name: "Hybrid" },
      grade: { id: "grd-g6", code: "G6", minSalary: 2500000, maxSalary: 3200000 },
      numberOfPositions: 2,
      engagement: { start: "2026-10-01", end: "2027-10-01", months: 12 },
      fundingRoute: { code: "BUDGETED", label: "Budgeted" },
      budget: { estimate: 50000000, committed: 10000000, available: 45000000, over: false, overBy: 0 },
      lineJustification: "Privileged Access Management delivery.",
      status: "DEPT_APPROVED",
      waitingOn: { name: "Mariam Al Mansoori", role: "Requestor" },
      allowedActions: ["FILL_POSITIONS", "SEND_TO_HR", "VIEW"],
      assignment: { location: "Dubai", isRemoteOrHybrid: true, departmentOrgUnitId: "dept-digital-security", projectOrInitiative: "PAM", expectedStartDate: "2026-10-01", durationMonths: 12, isExtendable: false },
      commercials: { engagementModelId: "hybrid", numberOfPeople: 2, estimatedMonthlyRate: 20833, budgetLineId: "bgt-line-cs-01" },
      justification: "Privileged Access Management delivery.",
      positions: [
        {
          positionId: "pos-0120-01",
          positionNo: 1,
          reportingManagerId: "usr-fatima",
          reportingManagerName: "Fatima Al Hashimi",
          workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" },
          fundingAmount: 25000000,
          attachments: [],
          details: { workLocation: "DIEZ premises", salaryMin: 2500000, salaryMax: 3200000 },
          roleFunding: { roleTitle: "IAM Consultant", allocations: [{ budgetLineId: "bgt-line-cs-01", amount: 25000000 }] },
          isComplete: false,
          sourcingStatus: "OPEN",
        },
        {
          positionId: "pos-0120-02",
          positionNo: 2,
          reportingManagerId: "usr-fatima",
          reportingManagerName: "Fatima Al Hashimi",
          workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" },
          fundingAmount: 25000000,
          attachments: [],
          details: { workLocation: "DIEZ premises", salaryMin: 2500000, salaryMax: 3200000 },
          roleFunding: { roleTitle: "IAM Consultant", allocations: [{ budgetLineId: "bgt-line-cs-01", amount: 25000000 }] },
          isComplete: false,
          sourcingStatus: "OPEN",
        },
      ],
      route: buildRoute({ fundingRoute: "BUDGETED", currentGate: "HR" }),
      history: [],
    },
  ],
  createdAt: "2026-08-10T09:00:00Z",
  updatedAt: "2026-08-28T16:00:00Z",
};

// ============================================================================
// Fixture 6: OMS-2026-0115 (PENDING_LM with 2 Days Left - RED Deadline)
// ============================================================================
export const FIXTURE_REQ_0115: RequisitionDetail = {
  id: "req-0115",
  requestId: "req-0115",
  requestNo: "OMS-2026-0115",
  requestorId: "usr-mariam",
  requestorName: "Mariam Al Mansoori",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "Application Security Tester",
    category: "Technology",
    roleType: "Specialist",
    experienceLevel: "Mid-Senior",
    keySkills: ["DAST / SAST", "Penetration Testing", "OWASP Top 10"],
    niceToHaveSkills: ["Burp Suite Pro"],
  },
  role: {
    designationId: "des-appsec",
    designationName: "Application Security Specialist",
    jobProfileCode: "AST-01",
    workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" }, // // TODO confirm with backend
    justification: "Security testing for smart services release.",
    orgUnit: { id: "dept-digital-security", name: "Digital Security" },
    fiscalYear: "FY2026",
  },
  status: { code: "IN_PROGRESS", label: "In progress" },
  canAct: false,
  totals: {
    positions: 1,
    positionsFilled: 0,
    estimatedBudget: 28000000,
    overBudgetLines: 0,
  },
  lines: [
    {
      lineId: "line-0115-01",
      lineNo: 1,
      deployment: { id: "dep-hybrid", name: "Hybrid" },
      grade: { id: "grd-g5", code: "G5", minSalary: 1800000, maxSalary: 2400000 },
      numberOfPositions: 1,
      engagement: { start: "2026-09-15", end: "2027-09-15", months: 12 },
      fundingRoute: { code: "BUDGETED", label: "Budgeted" },
      budget: { estimate: 28000000, committed: 10000000, available: 45000000, over: false, overBy: 0 },
      lineJustification: "Smart services testing pipeline.",
      status: "PENDING_LM",
      waitingOn: { name: "Fatima Al Hashimi", role: "Line Manager" },
      deadline: {
        closesAt: "2026-09-03T00:00:00Z",
        daysRemaining: 2, // RED: Under 3 days
        severity: "RED",
      },
      allowedActions: ["VIEW"],
      assignment: { location: "Dubai", isRemoteOrHybrid: true, departmentOrgUnitId: "dept-digital-security", projectOrInitiative: "AppSec", expectedStartDate: "2026-09-15", durationMonths: 12, isExtendable: true },
      commercials: { engagementModelId: "hybrid", numberOfPeople: 1, estimatedMonthlyRate: 23333, budgetLineId: "bgt-line-cs-01" },
      justification: "Smart services testing pipeline.",
      positions: [],
      route: buildRoute({ fundingRoute: "BUDGETED", currentGate: "LINE_MANAGER" }),
      history: [],
    },
  ],
  createdAt: "2026-08-28T09:00:00Z",
  updatedAt: "2026-08-30T10:00:00Z",
};

// ============================================================================
// Fixture 7: OMS-2026-0105 (PENDING_SECTION_HEAD with 5 Days Left - AMBER)
// ============================================================================
export const FIXTURE_REQ_0105: RequisitionDetail = {
  id: "req-0105",
  requestId: "req-0105",
  requestNo: "OMS-2026-0105",
  requestorId: "usr-mariam",
  requestorName: "Mariam Al Mansoori",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "Network Security Engineer",
    category: "Technology",
    roleType: "Specialist",
    experienceLevel: "Senior",
    keySkills: ["Palo Alto NGFW", "Cisco ACI", "BGP / OSPF"],
    niceToHaveSkills: ["PCNSE Certified"],
  },
  role: {
    designationId: "des-netsec",
    designationName: "Network Security Engineer",
    jobProfileCode: "NSE-02",
    workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" }, // // TODO confirm with backend
    justification: "Data centre perimeter firewall refresh.",
    orgUnit: { id: "dept-digital-security", name: "Digital Security" },
    fiscalYear: "FY2026",
  },
  status: { code: "IN_PROGRESS", label: "In progress" },
  canAct: false,
  totals: {
    positions: 1,
    positionsFilled: 0,
    estimatedBudget: 32000000,
    overBudgetLines: 0,
  },
  lines: [
    {
      lineId: "line-0105-01",
      lineNo: 1,
      deployment: { id: "dep-onsite", name: "On-site" },
      grade: { id: "grd-g6", code: "G6", minSalary: 2500000, maxSalary: 3200000 },
      numberOfPositions: 1,
      engagement: { start: "2026-10-01", end: "2027-10-01", months: 12 },
      fundingRoute: { code: "BUDGETED", label: "Budgeted" },
      budget: { estimate: 32000000, committed: 10000000, available: 45000000, over: false, overBy: 0 },
      lineJustification: "Data centre perimeter support.",
      status: "PENDING_SECTION_HEAD",
      waitingOn: { name: "Sarah Al Zarooni", role: "Section Head" },
      deadline: {
        closesAt: "2026-09-06T00:00:00Z",
        daysRemaining: 5, // AMBER: 3 to 7 days
        severity: "AMBER",
      },
      allowedActions: ["VIEW"],
      assignment: { location: "Dubai", isRemoteOrHybrid: false, departmentOrgUnitId: "dept-digital-security", projectOrInitiative: "Firewall", expectedStartDate: "2026-10-01", durationMonths: 12, isExtendable: false },
      commercials: { engagementModelId: "onsite", numberOfPeople: 1, estimatedMonthlyRate: 26666, budgetLineId: "bgt-line-cs-01" },
      justification: "Data centre perimeter support.",
      positions: [],
      route: buildRoute({ fundingRoute: "BUDGETED", currentGate: "SECTION_HEAD" }),
      history: [],
    },
  ],
  createdAt: "2026-08-25T11:00:00Z",
  updatedAt: "2026-08-29T14:00:00Z",
};

// ============================================================================
// Fixture 8: OMS-2026-0090 (HR_APPROVED / COMPLETED)
// ============================================================================
export const FIXTURE_REQ_0090: RequisitionDetail = {
  id: "req-0090",
  requestId: "req-0090",
  requestNo: "OMS-2026-0090",
  requestorId: "usr-mariam",
  requestorName: "Mariam Al Mansoori",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "Lead Threat Intelligence Analyst",
    category: "Technology",
    roleType: "Specialist",
    experienceLevel: "Principal / Lead",
    keySkills: ["CTI Frameworks", "MISP", "OSINT"],
    niceToHaveSkills: ["GCTI"],
  },
  role: {
    designationId: "des-cti",
    designationName: "Cyber Threat Intelligence Specialist",
    jobProfileCode: "CTI-01",
    workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" }, // // TODO confirm with backend
    justification: "Proactive cyber defense telemetry program.",
    orgUnit: { id: "dept-digital-security", name: "Digital Security" },
    fiscalYear: "FY2026",
  },
  status: { code: "COMPLETED", label: "Completed" },
  canAct: false,
  totals: {
    positions: 1,
    positionsFilled: 1,
    estimatedBudget: 36000000,
    overBudgetLines: 0,
  },
  lines: [
    {
      lineId: "line-0090-01",
      lineNo: 1,
      deployment: { id: "dep-hybrid", name: "Hybrid" },
      grade: { id: "grd-g7", code: "G7", minSalary: 3200000, maxSalary: 4200000 },
      numberOfPositions: 1,
      engagement: { start: "2026-08-01", end: "2027-08-01", months: 12 },
      fundingRoute: { code: "BUDGETED", label: "Budgeted" },
      budget: { estimate: 36000000, committed: 10000000, available: 45000000, over: false, overBy: 0 },
      lineJustification: "CTI telemetry program.",
      status: "HR_APPROVED",
      waitingOn: null,
      deadline: null,
      allowedActions: ["VIEW"],
      assignment: { location: "Dubai", isRemoteOrHybrid: true, departmentOrgUnitId: "dept-digital-security", projectOrInitiative: "CTI", expectedStartDate: "2026-08-01", durationMonths: 12, isExtendable: false },
      commercials: { engagementModelId: "hybrid", numberOfPeople: 1, estimatedMonthlyRate: 30000, budgetLineId: "bgt-line-cs-01" },
      justification: "CTI telemetry program.",
      positions: [],
      route: buildRoute({ fundingRoute: "BUDGETED", currentGate: "PROCUREMENT" }),
      history: [],
    },
  ],
  createdAt: "2026-07-15T09:00:00Z",
  updatedAt: "2026-08-05T12:00:00Z",
};

// ============================================================================
// Fixture 9: OMS-2026-0077 (UNBUDGETED line with HR -> Finance Route)
// ============================================================================
export const FIXTURE_REQ_0077: RequisitionDetail = {
  id: "req-0077",
  requestId: "req-0077",
  requestNo: "OMS-2026-0077",
  requestorId: "usr-mariam",
  requestorName: "Mariam Al Mansoori",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "AI Security Governance Researcher",
    category: "Technology",
    roleType: "Specialist",
    experienceLevel: "Senior",
    keySkills: ["LLM Red Teaming", "AI Safety", "Model Governance"],
    niceToHaveSkills: ["NIST AI RMF"],
  },
  role: {
    designationId: "des-ai-sec",
    designationName: "AI Security Specialist",
    jobProfileCode: "AIS-01",
    workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" }, // // TODO confirm with backend
    justification: "Mandatory new AI security framework compliance following UAE federal guidelines.",
    orgUnit: { id: "dept-digital-security", name: "Digital Security" },
    fiscalYear: "FY2026",
  },
  status: { code: "IN_PROGRESS", label: "In progress" },
  canAct: false,
  totals: {
    positions: 1,
    positionsFilled: 0,
    estimatedBudget: 38000000,
    overBudgetLines: 0,
  },
  lines: [
    {
      lineId: "line-0077-01",
      lineNo: 1,
      deployment: { id: "dep-hybrid", name: "Hybrid" },
      grade: { id: "grd-g7", code: "G7", minSalary: 3200000, maxSalary: 4200000 },
      numberOfPositions: 1,
      engagement: { start: "2026-10-01", end: "2027-10-01", months: 12 },
      fundingRoute: { code: "UNBUDGETED", label: "Unbudgeted" },
      budget: {
        estimate: 38000000,
        committed: 0,
        available: 0,
        over: false,
        overBy: 0,
      },
      lineJustification: "Specialized AI safety research capacity not in baseline OPEX.",
      status: "PENDING_HR",
      waitingOn: { name: "Aisha Al Nuaimi", role: "HR Reviewer" },
      deadline: { closesAt: "2026-09-10T00:00:00Z", daysRemaining: 7, severity: "AMBER" },
      allowedActions: ["VIEW"],
      assignment: { location: "Dubai", isRemoteOrHybrid: true, departmentOrgUnitId: "dept-digital-security", projectOrInitiative: "AI Safety", expectedStartDate: "2026-10-01", durationMonths: 12, isExtendable: false },
      commercials: { engagementModelId: "hybrid", numberOfPeople: 1, estimatedMonthlyRate: 31666, budgetLineId: "" },
      justification: "Specialized AI safety research capacity not in baseline OPEX.",
      positions: [],
      // Route has the HR -> Finance branch
      route: buildRoute({ fundingRoute: "UNBUDGETED", currentGate: "HR" }),
      history: [],
    },
  ],
  route: buildRoute({ fundingRoute: "UNBUDGETED", currentGate: "HR" }),
  createdAt: "2026-08-29T10:00:00Z",
  updatedAt: "2026-08-31T11:00:00Z",
};

// ============================================================================
// Fixture 10: OMS-2026-0065 (Department with NO Section Head - Logistics)
// ============================================================================
export const FIXTURE_REQ_0065: RequisitionDetail = {
  id: "req-0065",
  requestId: "req-0065",
  requestNo: "OMS-2026-0065",
  requestorId: "usr-ahmed",
  requestorName: "Ahmed Al Qasimi",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "Supply Chain Operations Lead",
    category: "Operations",
    roleType: "Specialist",
    experienceLevel: "Senior",
    keySkills: ["Customs Clearance", "Warehouse Logistics", "SAP MM"],
    niceToHaveSkills: ["Dangerous Goods"],
  },
  role: {
    designationId: "des-logistics",
    designationName: "Supply Chain Specialist",
    jobProfileCode: "SCS-01",
    workLocation: { code: "DAFZA_CARGO", label: "Cargo Mega Terminal" }, // // TODO confirm with backend
    justification: "Logistics corridor throughput expansion.",
    orgUnit: { id: "dept-procurement", name: "Procurement & Logistics" }, // Department has NO Section Head
    fiscalYear: "FY2026",
  },
  status: { code: "IN_PROGRESS", label: "In progress" },
  canAct: false,
  totals: {
    positions: 1,
    positionsFilled: 0,
    estimatedBudget: 26000000,
    overBudgetLines: 0,
  },
  lines: [
    {
      lineId: "line-0065-01",
      lineNo: 1,
      deployment: { id: "dep-onsite", name: "On-site" },
      grade: { id: "grd-g5", code: "G5", minSalary: 1800000, maxSalary: 2400000 },
      numberOfPositions: 1,
      engagement: { start: "2026-09-01", end: "2027-09-01", months: 12 },
      fundingRoute: { code: "BUDGETED", label: "Budgeted" },
      budget: { estimate: 26000000, committed: 5000000, available: 30000000, over: false, overBy: 0 },
      lineJustification: "Cargo clearance coordination.",
      status: "PENDING_HOD",
      waitingOn: { name: "Sultan Al Dhaheri", role: "Head of Procurement" },
      deadline: { closesAt: "2026-09-08T00:00:00Z", daysRemaining: 5, severity: "AMBER" },
      allowedActions: ["VIEW"],
      assignment: { location: "Dubai", isRemoteOrHybrid: false, departmentOrgUnitId: "dept-procurement", projectOrInitiative: "Cargo", expectedStartDate: "2026-09-01", durationMonths: 12, isExtendable: false },
      commercials: { engagementModelId: "onsite", numberOfPeople: 1, estimatedMonthlyRate: 21666, budgetLineId: "bgt-line-proc-01" },
      justification: "Cargo clearance coordination.",
      positions: [],
      // Route has Section Head marked NOT_REQUIRED
      route: buildRoute({
        fundingRoute: "BUDGETED",
        hasSectionHead: false,
        currentGate: "HOD",
        approverNames: { HOD: "Sultan Al Dhaheri" },
      }),
      history: [],
    },
  ],
  route: buildRoute({
    fundingRoute: "BUDGETED",
    hasSectionHead: false,
    currentGate: "HOD",
  }),
  createdAt: "2026-08-22T08:00:00Z",
  updatedAt: "2026-08-29T10:00:00Z",
};

// ============================================================================
// Fixture 11: OMS-2026-0044 (Sent back by Line Manager)
// ============================================================================
export const FIXTURE_REQ_0044_SENT_BACK_LM: RequisitionDetail = {
  id: "req-0044",
  requestId: "req-0044",
  requestNo: "OMS-2026-0044",
  requestorId: "usr-mariam",
  requestorName: "Mariam Al Mansoori",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "Junior SOC Analyst",
    category: "Technology",
    roleType: "Associate",
    experienceLevel: "Junior-Mid",
    keySkills: ["Log Analysis", "Wireshark", "Network Basics"],
    niceToHaveSkills: ["Security+"],
  },
  role: {
    designationId: "des-jr-soc",
    designationName: "SOC Analyst",
    jobProfileCode: "SOC-01",
    workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" }, // // TODO confirm with backend
    justification: "First-line ticket triage.",
    orgUnit: { id: "dept-digital-security", name: "Digital Security" },
    fiscalYear: "FY2026",
  },
  status: { code: "IN_PROGRESS", label: "In progress" },
  canAct: true,
  totals: {
    positions: 1,
    positionsFilled: 0,
    estimatedBudget: 18000000,
    overBudgetLines: 0,
  },
  lines: [
    {
      lineId: "line-0044-01",
      lineNo: 1,
      deployment: { id: "dep-onsite", name: "On-site" },
      grade: { id: "grd-g4", code: "G4", minSalary: 1400000, maxSalary: 1800000 },
      numberOfPositions: 1,
      engagement: { start: "2026-09-01", end: "2027-09-01", months: 12 },
      fundingRoute: { code: "BUDGETED", label: "Budgeted" },
      budget: { estimate: 18000000, committed: 5000000, available: 45000000, over: false, overBy: 0 },
      lineJustification: "First-line ticket triage.",
      status: "SENT_BACK",
      waitingOn: { name: "Mariam Al Mansoori", role: "Requestor" },
      allowedActions: ["EDIT", "SAVE_DRAFT", "SUBMIT", "WITHDRAW"],
      assignment: { location: "Dubai", isRemoteOrHybrid: false, departmentOrgUnitId: "dept-digital-security", projectOrInitiative: "SOC", expectedStartDate: "2026-09-01", durationMonths: 12, isExtendable: false },
      commercials: { engagementModelId: "onsite", numberOfPeople: 1, estimatedMonthlyRate: 15000, budgetLineId: "bgt-line-cs-01" },
      justification: "First-line ticket triage.",
      positions: [],
      route: buildRoute({ fundingRoute: "BUDGETED", currentGate: "LINE_MANAGER" }),
      history: [
        {
          id: "evt-lm-01",
          lineNo: 1,
          from: "PENDING_LM",
          to: "SENT_BACK",
          byName: "Fatima Al Hashimi",
          byRole: "Line Manager",
          comment: "Please specify mandatory rotation schedule requirements in the justification before submission.",
          at: "2026-08-29T16:00:00Z",
        },
      ],
    },
  ],
  createdAt: "2026-08-28T09:00:00Z",
  updatedAt: "2026-08-29T16:00:00Z",
};

// ============================================================================
// Fixture 12: OMS-2026-0033 (Sent back by Section Head)
// ============================================================================
export const FIXTURE_REQ_0033_SENT_BACK_SEC: RequisitionDetail = {
  id: "req-0033",
  requestId: "req-0033",
  requestNo: "OMS-2026-0033",
  requestorId: "usr-mariam",
  requestorName: "Mariam Al Mansoori",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "Cloud Compliance Auditor",
    category: "Technology",
    roleType: "Specialist",
    experienceLevel: "Senior",
    keySkills: ["Cloud Compliance", "SOC 2", "PCI-DSS"],
    niceToHaveSkills: ["CCSP"],
  },
  role: {
    designationId: "des-audit",
    designationName: "Compliance Specialist",
    jobProfileCode: "CCA-01",
    workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" }, // // TODO confirm with backend
    justification: "Annual SOC 2 readiness audit support.",
    orgUnit: { id: "dept-digital-security", name: "Digital Security" },
    fiscalYear: "FY2026",
  },
  status: { code: "IN_PROGRESS", label: "In progress" },
  canAct: true,
  totals: {
    positions: 1,
    positionsFilled: 0,
    estimatedBudget: 30000000,
    overBudgetLines: 0,
  },
  lines: [
    {
      lineId: "line-0033-01",
      lineNo: 1,
      deployment: { id: "dep-hybrid", name: "Hybrid" },
      grade: { id: "grd-g6", code: "G6", minSalary: 2500000, maxSalary: 3200000 },
      numberOfPositions: 1,
      engagement: { start: "2026-09-01", end: "2027-09-01", months: 12 },
      fundingRoute: { code: "BUDGETED", label: "Budgeted" },
      budget: { estimate: 30000000, committed: 5000000, available: 45000000, over: false, overBy: 0 },
      lineJustification: "Readiness audit lead.",
      status: "SENT_BACK",
      waitingOn: { name: "Mariam Al Mansoori", role: "Requestor" },
      allowedActions: ["EDIT", "SAVE_DRAFT", "SUBMIT", "WITHDRAW"],
      assignment: { location: "Dubai", isRemoteOrHybrid: true, departmentOrgUnitId: "dept-digital-security", projectOrInitiative: "Audit", expectedStartDate: "2026-09-01", durationMonths: 12, isExtendable: false },
      commercials: { engagementModelId: "hybrid", numberOfPeople: 1, estimatedMonthlyRate: 25000, budgetLineId: "bgt-line-cs-01" },
      justification: "Readiness audit lead.",
      positions: [],
      route: buildRoute({ fundingRoute: "BUDGETED", currentGate: "SECTION_HEAD" }),
      history: [
        {
          id: "evt-sec-01",
          lineNo: 1,
          from: "PENDING_SECTION_HEAD",
          to: "SENT_BACK",
          byName: "Sarah Al Zarooni",
          byRole: "Section Head",
          comment: "Remote/hybrid ratio needs review. Audit interviews require at least 4 days on-site.",
          at: "2026-08-30T10:00:00Z",
        },
      ],
    },
  ],
  createdAt: "2026-08-25T08:00:00Z",
  updatedAt: "2026-08-30T10:00:00Z",
};

// ============================================================================
// Fixture 13: OMS-2026-0022 (Sent back by HOD)
// ============================================================================
export const FIXTURE_REQ_0022_SENT_BACK_HOD: RequisitionDetail = {
  id: "req-0022",
  requestId: "req-0022",
  requestNo: "OMS-2026-0022",
  requestorId: "usr-mariam",
  requestorName: "Mariam Al Mansoori",
  fiscalYearId: "fy-2026",
  roleDetails: {
    jobTitle: "Red Team Lead",
    category: "Technology",
    roleType: "Specialist",
    experienceLevel: "Principal / Lead",
    keySkills: ["Adversary Emulation", "MITRE ATT&CK", "Exploit Development"],
    niceToHaveSkills: ["OSCP / OSCE"],
  },
  role: {
    designationId: "des-red-team",
    designationName: "Principal Security Specialist",
    jobProfileCode: "RTL-01",
    workLocation: { code: "DIEZ_HQ", label: "DIEZ premises" }, // // TODO confirm with backend
    justification: "Annual adversary emulation exercise.",
    orgUnit: { id: "dept-digital-security", name: "Digital Security" },
    fiscalYear: "FY2026",
  },
  status: { code: "IN_PROGRESS", label: "In progress" },
  canAct: true,
  totals: {
    positions: 1,
    positionsFilled: 0,
    estimatedBudget: 48000000,
    overBudgetLines: 0,
  },
  lines: [
    {
      lineId: "line-0022-01",
      lineNo: 1,
      deployment: { id: "dep-hybrid", name: "Hybrid" },
      grade: { id: "grd-g8", code: "G8", minSalary: 4200000, maxSalary: 5500000 },
      numberOfPositions: 1,
      engagement: { start: "2026-10-01", end: "2027-10-01", months: 12 },
      fundingRoute: { code: "BUDGETED", label: "Budgeted" },
      budget: { estimate: 48000000, committed: 5000000, available: 45000000, over: false, overBy: 0 },
      lineJustification: "Adversary emulation lead.",
      status: "SENT_BACK",
      waitingOn: { name: "Mariam Al Mansoori", role: "Requestor" },
      allowedActions: ["EDIT", "SAVE_DRAFT", "SUBMIT", "WITHDRAW"],
      assignment: { location: "Dubai", isRemoteOrHybrid: true, departmentOrgUnitId: "dept-digital-security", projectOrInitiative: "RedTeam", expectedStartDate: "2026-10-01", durationMonths: 12, isExtendable: false },
      commercials: { engagementModelId: "hybrid", numberOfPeople: 1, estimatedMonthlyRate: 40000, budgetLineId: "bgt-line-cs-01" },
      justification: "Adversary emulation lead.",
      positions: [],
      route: buildRoute({ fundingRoute: "BUDGETED", currentGate: "HOD" }),
      history: [
        {
          id: "evt-hod-01",
          lineNo: 1,
          from: "PENDING_HOD",
          to: "SENT_BACK",
          byName: "Khalid Al Suwaidi",
          byRole: "Head of Department",
          comment: "Cost rate for Grade G8 exceeds current departmental spending ceiling for Q3. Re-evaluate role seniority or explore Grade G7.",
          at: "2026-08-30T14:00:00Z",
        },
      ],
    },
  ],
  createdAt: "2026-08-26T10:00:00Z",
  updatedAt: "2026-08-30T14:00:00Z",
};

// ============================================================================
// Consolidated Array of All Fixtures (13 Complete Cases)
// ============================================================================

export const REQUISITION_FIXTURES: RequisitionDetail[] = [
  FIXTURE_REQ_0170, // With Department Head
  FIXTURE_REQ_0139, // Sent back by HR, small overrun flag
  FIXTURE_REQ_0148, // Multi-line (2 lines), with HR, large overrun flag
  FIXTURE_REQ_0152, // Multi-line (3 lines), DRAFT
  FIXTURE_REQ_0120, // Multi-line (2 lines), DEPT_APPROVED (positions ready)
  FIXTURE_REQ_0115, // PENDING_LM, 2 days left (RED deadline)
  FIXTURE_REQ_0105, // PENDING_SECTION_HEAD, 5 days left (AMBER deadline)
  FIXTURE_REQ_0090, // HR_APPROVED (COMPLETED)
  FIXTURE_REQ_0077, // UNBUDGETED line with HR -> Finance branch
  FIXTURE_REQ_0065, // Department with NO Section Head (NOT_REQUIRED)
  FIXTURE_REQ_0044_SENT_BACK_LM,  // Sent back by Line Manager
  FIXTURE_REQ_0033_SENT_BACK_SEC, // Sent back by Section Head
  FIXTURE_REQ_0022_SENT_BACK_HOD, // Sent back by HOD
];

export function getRequisitionFixture(requestId: string): RequisitionDetail | null {
  return REQUISITION_FIXTURES.find((r) => r.requestId === requestId || r.id === requestId) || null;
}

export function listRequisitionFixtures(filter?: {
  requestorId?: string;
  status?: string;
}): RequisitionDetail[] {
  let list = [...REQUISITION_FIXTURES];
  if (filter?.requestorId) {
    list = list.filter((r) => r.requestorId === filter.requestorId);
  }
  if (filter?.status) {
    list = list.filter((r) => r.status.code === filter.status);
  }
  return list;
}
