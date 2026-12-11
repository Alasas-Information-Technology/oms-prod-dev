import type {
  RequestorLeaveItem,
} from "@/lib/fixtures/requestor-dashboard.fixtures";

export const SECTION_HEAD_PROFILE = {
  userName: "Gheeth",
  sectionName: "Facility Management",
  departmentHead: "Mohammad Esmaeili",
  internalCount: 24,
  outsourcedCount: 18,
};

export const SECTION_HEAD_WORK = {
  pending: 7,
  approved: 9,
  moreInquiry: 2,
  attendanceCorrections: 3,
  shortHours: 2,
};

export const SECTION_HEAD_ATTENDANCE = {
  present: 14,
  late: 2,
  onLeave: 1,
  absent: 1,
};

export type SectionHeadRequisitionStatus =
  | "My Approval"
  | "In Progress"
  | "Approved"
  | "Rejected";

export interface SectionHeadRequisition {
  id: string;
  position: string;
  status: SectionHeadRequisitionStatus;
}

const REQUEST_SEEDS: [
  string,
  SectionHeadRequisitionStatus,
][] = [
  ["Electrical Engineer", "My Approval"],
  ["FM Supervisor", "My Approval"],
  ["Civil Engineer", "Approved"],
  ["HVAC Technician", "My Approval"],
  ["Helpdesk Operator", "My Approval"],
  ["Mechanical Engineer", "In Progress"],
  ["Facilities Coordinator", "In Progress"],
  ["FM Administrator", "In Progress"],
  ["Electrical Technician", "Approved"],
  ["Maintenance Supervisor", "Approved"],
  ["Maintenance Technician", "Approved"],
  ["FM Engineer", "Approved"],
  ["Technical Assistant", "Approved"],
  ["Safety Officer", "Approved"],
  ["Project Engineer", "Approved"],
  ["General Technician", "Rejected"],
];

export const SECTION_HEAD_REQUISITIONS:
  SectionHeadRequisition[] = REQUEST_SEEDS.map(
    ([position, status], index) => ({
      id: `REQ-2026-${1926 - index}`,
      position,
      status,
    }),
  );

export const SECTION_HEAD_LEAVES:
  RequestorLeaveItem[] = [
    {
      id: "sh-leave-1",
      leaveType: "Annual Leave",
      dates: "21 – 23 Dec 2026",
      status: "Approved",
    },
    {
      id: "sh-leave-2",
      leaveType: "Personal Leave",
      dates: "28 Dec 2026",
      status: "Pending",
    },
  ];

export function getSectionHeadSummary(
  requests: SectionHeadRequisition[],
) {
  return {
    total: requests.length,

    myApproval: requests.filter(
      (request) => request.status === "My Approval",
    ).length,

    inProgress: requests.filter(
      (request) => request.status === "In Progress",
    ).length,

    approved: requests.filter(
      (request) => request.status === "Approved",
    ).length,

    rejected: requests.filter(
      (request) => request.status === "Rejected",
    ).length,
  };
}