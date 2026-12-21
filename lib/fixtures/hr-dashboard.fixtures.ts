export type HRRoute =
  | "headcount"
  | "staffing"
  | "standard";

export type HRRouteFilter = "all" | HRRoute;

export type HRFundingType =
  | "Budgeted"
  | "Unbudgeted"
  | "Unallocated";

export type HRDecision =
  | "Approved"
  | "Sent Back"
  | "Rejected";

export interface HRRequisition {
  id: string;
  position: string;
  department: string;
  route: HRRoute;
  resources: number;
  funding: HRFundingType;
  waitingHours: number;
  slaHours: number;
  grade: string;
  durationMonths: number;
  autoCloseRemainingDays: number;
  currentStage: "HR" | "People Team";
}

export interface HRReturnedRequest {
  id: string;
  position: string;
  department: string;
  route: HRRoute;
  reason: string;
  returnedDate: string;
}

export interface HRDecisionRecord {
  id: string;
  requisitionId: string;
  position: string;
  route: HRRoute;
  decision: HRDecision;
  decisionDate: string;
}

export const HR_PROFILE = {
  userName: "HR Team",
  organization: "DIEZ",
  department: "Human Resources",
  role: "HR",
};

export const HR_ROUTE_LABELS: Record<
  HRRoute,
  string
> = {
  headcount: "Headcount",
  staffing: "Staffing",
  standard: "Standard Requisition",
};

export const HR_WORKFORCE = {
  internal: 200,
  outsourced: 120,
  eligibleEmployees: 200,
  uaeNationals: 48,
};

export const HR_EMPLOYEE_LIFECYCLE = {
  upcomingJoiners: 6,
  expiringContracts: 15,
  expiredContracts: 3,
  expiringDocuments: 8,
  terminationsInProgress: 2,
};

const PENDING_SEEDS: Omit<
  HRRequisition,
  "id" | "currentStage"
>[] = [
  {
    position: "Electrical Engineer",
    department: "Property Management",
    route: "staffing",
    resources: 3,
    funding: "Budgeted",
    waitingHours: 100,
    slaHours: 48,
    grade: "Grade 3",
    durationMonths: 12,
    autoCloseRemainingDays: 2,
  },
  {
    position: "HR Coordinator",
    department: "Corporate Services",
    route: "headcount",
    resources: 1,
    funding: "Unbudgeted",
    waitingHours: 80,
    slaHours: 48,
    grade: "Grade 2",
    durationMonths: 12,
    autoCloseRemainingDays: 3,
  },
  {
    position: "Software Developer",
    department: "IT & Digital Services",
    route: "staffing",
    resources: 2,
    funding: "Budgeted",
    waitingHours: 65,
    slaHours: 48,
    grade: "Grade 4",
    durationMonths: 6,
    autoCloseRemainingDays: 18,
  },
  {
    position: "Security Officer",
    department: "Property Management",
    route: "staffing",
    resources: 4,
    funding: "Budgeted",
    waitingHours: 50,
    slaHours: 48,
    grade: "Grade 1",
    durationMonths: 12,
    autoCloseRemainingDays: 20,
  },
  {
    position: "Finance Analyst",
    department: "Corporate Services",
    route: "headcount",
    resources: 1,
    funding: "Budgeted",
    waitingHours: 40,
    slaHours: 48,
    grade: "Grade 3",
    durationMonths: 12,
    autoCloseRemainingDays: 22,
  },
  {
    position: "Mechanical Engineer",
    department: "Property Management",
    route: "staffing",
    resources: 1,
    funding: "Budgeted",
    waitingHours: 36,
    slaHours: 48,
    grade: "Grade 3",
    durationMonths: 12,
    autoCloseRemainingDays: 23,
  },
  {
    position: "Business Analyst",
    department: "IT & Digital Services",
    route: "headcount",
    resources: 2,
    funding: "Unbudgeted",
    waitingHours: 30,
    slaHours: 48,
    grade: "Grade 3",
    durationMonths: 12,
    autoCloseRemainingDays: 24,
  },
  {
    position: "Maintenance Technician",
    department: "Property Management",
    route: "staffing",
    resources: 2,
    funding: "Budgeted",
    waitingHours: 26,
    slaHours: 48,
    grade: "Grade 2",
    durationMonths: 6,
    autoCloseRemainingDays: 25,
  },
  {
    position: "Operations Coordinator",
    department: "Corporate Services",
    route: "headcount",
    resources: 2,
    funding: "Budgeted",
    waitingHours: 24,
    slaHours: 48,
    grade: "Grade 2",
    durationMonths: 12,
    autoCloseRemainingDays: 26,
  },
  {
    position: "IT Support Engineer",
    department: "IT & Digital Services",
    route: "staffing",
    resources: 2,
    funding: "Unbudgeted",
    waitingHours: 20,
    slaHours: 48,
    grade: "Grade 3",
    durationMonths: 12,
    autoCloseRemainingDays: 26,
  },
  {
    position: "Document Controller",
    department: "Corporate Services",
    route: "staffing",
    resources: 1,
    funding: "Budgeted",
    waitingHours: 18,
    slaHours: 48,
    grade: "Grade 1",
    durationMonths: 12,
    autoCloseRemainingDays: 27,
  },
  {
    position: "Administrative Officer",
    department: "Corporate Services",
    route: "headcount",
    resources: 3,
    funding: "Budgeted",
    waitingHours: 15,
    slaHours: 48,
    grade: "Grade 2",
    durationMonths: 12,
    autoCloseRemainingDays: 27,
  },
  {
    position: "Facilities Coordinator",
    department: "Property Management",
    route: "staffing",
    resources: 3,
    funding: "Budgeted",
    waitingHours: 12,
    slaHours: 48,
    grade: "Grade 2",
    durationMonths: 12,
    autoCloseRemainingDays: 28,
  },
  {
    position: "Network Engineer",
    department: "IT & Digital Services",
    route: "staffing",
    resources: 2,
    funding: "Budgeted",
    waitingHours: 9,
    slaHours: 48,
    grade: "Grade 3",
    durationMonths: 6,
    autoCloseRemainingDays: 28,
  },
  {
    position: "Customer Service Officer",
    department: "Corporate Services",
    route: "headcount",
    resources: 3,
    funding: "Unbudgeted",
    waitingHours: 6,
    slaHours: 48,
    grade: "Grade 2",
    durationMonths: 12,
    autoCloseRemainingDays: 29,
  },
  {
    position: "HVAC Technician",
    department: "Property Management",
    route: "staffing",
    resources: 2,
    funding: "Budgeted",
    waitingHours: 3,
    slaHours: 48,
    grade: "Grade 2",
    durationMonths: 12,
    autoCloseRemainingDays: 29,
  },
];

export const HR_PENDING_REQUISITIONS:
  HRRequisition[] = PENDING_SEEDS.map(
    (request, index) => ({
      ...request,
      id: `REQ-2026-${1942 - index}`,
      currentStage:
        request.route === "standard"
          ? "HR"
          : "People Team",
    }),
  );

export const HR_RETURNED_REQUISITIONS:
  HRReturnedRequest[] = [
    {
      id: "REQ-2026-1926",
      position: "Project Engineer",
      department: "Property Management",
      route: "staffing",
      reason: "Clarify manpower justification",
      returnedDate: "14 Dec 2026",
    },
    {
      id: "REQ-2026-1925",
      position: "HR Assistant",
      department: "Corporate Services",
      route: "headcount",
      reason: "Review the proposed job profile",
      returnedDate: "13 Dec 2026",
    },
    {
      id: "REQ-2026-1924",
      position: "FM Supervisor",
      department: "Property Management",
      route: "staffing",
      reason: "Supporting documents required",
      returnedDate: "12 Dec 2026",
    },
    {
      id: "REQ-2026-1923",
      position: "Business Support Officer",
      department: "Corporate Services",
      route: "headcount",
      reason: "Confirm resource requirements",
      returnedDate: "11 Dec 2026",
    },
    {
      id: "REQ-2026-1922",
      position: "IT Technician",
      department: "IT & Digital Services",
      route: "staffing",
      reason: "Clarify engagement duration",
      returnedDate: "10 Dec 2026",
    },
  ];

const APPROVED_POSITIONS = [
  "IT Support Engineer",
  "Electrical Engineer",
  "FM Administrator",
  "Security Supervisor",
  "Finance Assistant",
  "Business Analyst",
];

export const HR_DECISIONS: HRDecisionRecord[] = [
  ...Array.from(
    { length: 24 },
    (_, index): HRDecisionRecord => ({
      id: `hr-approved-${index + 1}`,
      requisitionId: `REQ-2026-${1921 - index}`,
      position:
        APPROVED_POSITIONS[
          index % APPROVED_POSITIONS.length
        ],
      route:
        index % 3 === 0
          ? "headcount"
          : "staffing",
      decision: "Approved",
      decisionDate: `${
        15 - Math.floor(index / 2)
      } Dec 2026`,
    }),
  ),

  ...HR_RETURNED_REQUISITIONS.map(
    (request): HRDecisionRecord => ({
      id: `hr-returned-${request.id}`,
      requisitionId: request.id,
      position: request.position,
      route: request.route,
      decision: "Sent Back",
      decisionDate: request.returnedDate,
    }),
  ),

  ...[
    "Office Assistant",
    "Support Technician",
    "Operations Assistant",
  ].map(
    (position, index): HRDecisionRecord => ({
      id: `hr-rejected-${index + 1}`,
      requisitionId: `REQ-2026-${1897 - index}`,
      position,
      route:
        index === 0
          ? "headcount"
          : "staffing",
      decision: "Rejected",
      decisionDate: `${14 - index} Dec 2026`,
    }),
  ),
].sort(
  (a, b) =>
    Number.parseInt(b.decisionDate, 10) -
    Number.parseInt(a.decisionDate, 10),
);

export const HR_OTHER_APPROVAL_STAGES = [
  {
    label: "Line / Section",
    value: 7,
  },
  {
    label: "Dept. / BU Head",
    value: 6,
  },
  {
    label: "Finance / Budget",
    value: 5,
  },
  {
    label: "Procurement / Tech.",
    value: 4,
  },
];

export const HR_REQUISITION_LIFECYCLE = [
  {
    label: "Approved",
    value: 32,
    color: "#438b72",
  },
  {
    label: "Other Stages",
    value: HR_OTHER_APPROVAL_STAGES.reduce(
      (total, stage) => total + stage.value,
      0,
    ),
    color: "#9ba9c1",
  },
  {
    label: "My Approval",
    value: HR_PENDING_REQUISITIONS.length,
    color: "#d6a34d",
  },
  {
    label: "Sent Back",
    value: 11,
    color: "#7882a5",
  },
  {
    label: "Closed",
    value: 5,
    color: "#c66c6c",
  },
];

export const HR_LEAVE_APPROVALS = [
  {
    id: "hr-la-1",
    employeeName: "Employee 001",
    employeeId: "EMP-001",
    leaveType: "Annual Leave",
    dates: "20–22 Dec 2026",
    status: "My Approval",
  },
  {
    id: "hr-la-2",
    employeeName: "Employee 002",
    employeeId: "EMP-002",
    leaveType: "Personal Leave",
    dates: "24 Dec 2026",
    status: "My Approval",
  },
];

export const HR_MY_LEAVES = [
  {
    id: "hr-leave-1",
    leaveType: "Annual Leave",
    dates: "21–23 Dec 2026",
    duration: "3 days",
    status: "Approved",
  },
  {
    id: "hr-leave-2",
    leaveType: "Personal Leave",
    dates: "28 Dec 2026",
    duration: "1 day",
    status: "Pending",
  },
];

export function getHRPendingSummary(
  requests: HRRequisition[],
) {
  const requestedResources = requests.reduce(
    (total, request) =>
      total + request.resources,
    0,
  );

  const pastSLA = requests.filter(
    (request) =>
      request.waitingHours > request.slaHours,
  ).length;

  return {
    total: requests.length,

    requestedResources,

    pastSLA,

    approachingAutoClosure: requests.filter(
      (request) =>
        request.autoCloseRemainingDays <= 3,
    ).length,

    budgeted: requests.filter(
      (request) =>
        request.funding === "Budgeted",
    ).length,

    unbudgeted: requests.filter(
      (request) =>
        request.funding === "Unbudgeted",
    ).length,

    unallocated: requests.filter(
      (request) =>
        request.funding === "Unallocated",
    ).length,

    waitingZeroToOne: requests.filter(
      (request) => request.waitingHours < 48,
    ).length,

    waitingTwoDays: requests.filter(
      (request) =>
        request.waitingHours >= 48 &&
        request.waitingHours < 72,
    ).length,

    waitingThreePlus: requests.filter(
      (request) => request.waitingHours >= 72,
    ).length,
  };
}

export function formatHRWaitingTime(
  hours: number,
) {
  if (hours < 24) {
    return hours === 1
      ? "1 hour"
      : `${hours} hours`;
  }

  const days = Math.floor(hours / 24);

  return days === 1
    ? "1 day"
    : `${days} days`;
}

export function getHRDecisionSummary(
  decisions: HRDecisionRecord[],
) {
  const approved = decisions.filter(
    (item) => item.decision === "Approved",
  ).length;

  const sentBack = decisions.filter(
    (item) => item.decision === "Sent Back",
  ).length;

  const rejected = decisions.filter(
    (item) => item.decision === "Rejected",
  ).length;

  return {
    total: decisions.length,

    approved,

    sentBack,

    rejected,

    approvalRate:
      decisions.length > 0
        ? Math.round(
            (approved / decisions.length) * 100,
          )
        : 0,
  };
}

export type HRPendingSummary = ReturnType<
  typeof getHRPendingSummary
>;