export const REQUESTOR_SECTION = {
  id: "facility",
  name: "Facility Management",
  headName: "Gheeth Appadan",
  internalCount: 24,
  outsourcedCount: 18,
};

export type RequestorSection =
  typeof REQUESTOR_SECTION;

export type ApprovalStage =
  | "Section Head"
  | "Dept. Head"
  | "HR"
  | "Finance";

export type RequestorRequestStatus =
  | "Draft"
  | "Pending"
  | "Approved"
  | "Rejected"
  | "Sent Back";

export interface RequestorRequisition {
  id: string;
  position: string;
  sectionId: string;
  status: RequestorRequestStatus;
  stage?: ApprovalStage;
}

type RequestSeed = [
  position: string,
  status: RequestorRequestStatus,
  stage?: ApprovalStage,
];

const REQUEST_SEEDS: RequestSeed[] = [
  [
    "Electrical Engineer",
    "Pending",
    "Section Head",
  ],
  [
    "FM Supervisor",
    "Pending",
    "Dept. Head",
  ],
  [
    "Helpdesk Operator",
    "Sent Back",
  ],
  [
    "Civil Engineer",
    "Approved",
  ],
  [
    "HVAC Technician",
    "Pending",
    "HR",
  ],
  [
    "Mechanical Engineer",
    "Pending",
    "Section Head",
  ],
  [
    "Facilities Coordinator",
    "Approved",
  ],
  [
    "FM Administrator",
    "Approved",
  ],
  [
    "Electrical Technician",
    "Approved",
  ],
  [
    "Maintenance Supervisor",
    "Approved",
  ],
  [
    "Maintenance Technician",
    "Approved",
  ],
  [
    "FM Engineer",
    "Draft",
  ],
  [
    "Technical Assistant",
    "Draft",
  ],
  [
    "Safety Officer",
    "Draft",
  ],
  [
    "General Technician",
    "Rejected",
  ],
  [
    "Facilities Assistant",
    "Sent Back",
  ],
];

export const REQUESTOR_REQUISITIONS:
  RequestorRequisition[] = REQUEST_SEEDS.map(
    ([position, status, stage], index) => ({
      id: `REQ-2026-${1926 - index}`,
      position,
      sectionId: REQUESTOR_SECTION.id,
      status,
      stage,
    }),
  );

export interface RequestorLeaveItem {
  id: string;
  leaveType: string;
  dates: string;
  status: "Approved" | "Pending" | "Rejected";
}

export const REQUESTOR_LEAVES:
  RequestorLeaveItem[] = [
    {
      id: "leave-1",
      leaveType: "Annual Leave",
      dates: "21 – 23 Dec 2026",
      status: "Approved",
    },
    {
      id: "leave-2",
      leaveType: "Personal Leave",
      dates: "28 Dec 2026",
      status: "Pending",
    },
  ];

export function getRequestorSummary(
  requests: RequestorRequisition[],
) {
  return {
    total: requests.length,

    draft: requests.filter(
      (request) => request.status === "Draft",
    ).length,

    pending: requests.filter(
      (request) => request.status === "Pending",
    ).length,

    approved: requests.filter(
      (request) => request.status === "Approved",
    ).length,

    rejected: requests.filter(
      (request) => request.status === "Rejected",
    ).length,

    returned: requests.filter(
      (request) => request.status === "Sent Back",
    ).length,
  };
}