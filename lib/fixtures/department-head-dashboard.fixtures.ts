export type DepartmentRequisitionStatus =
  | "My Approval"
  | "Approved"
  | "In Progress"
  | "Rejected"
  | "Sent Back";

export interface DepartmentSection {
  id: string;
  name: string;
  headName: string;
  icon:
    | "building"
    | "shield"
    | "wrench"
    | "settings"
    | "cpu"
    | "briefcase";
  internalCount: number;
  outsourcedCount: number;
  reviewCompletion: number;
  contracts: {
    valid: number;
    expiringSoon: number;
    expired: number;
  };
}

export interface DepartmentRequisition {
  id: string;
  sectionId: string;
  position: string;
  status: DepartmentRequisitionStatus;
  waitingDays: number;
}

export const DEPARTMENT_HEAD_PROFILE = {
  userName: "Mohammad",
  departmentName: "Property Management",
  sectorName: "Engineering & Sustainability",
};

export const DEPARTMENT_HEAD_SECTIONS: DepartmentSection[] =
  [
    {
      id: "facility",
      name: "Facility Management",
      headName: "Gheeth Appadan",
      icon: "building",
      internalCount: 24,
      outsourcedCount: 18,
      reviewCompletion: 76,
      contracts: {
        valid: 14,
        expiringSoon: 3,
        expired: 1,
      },
    },
    {
      id: "security",
      name: "Security Management",
      headName: "Section Head",
      icon: "shield",
      internalCount: 12,
      outsourcedCount: 8,
      reviewCompletion: 92,
      contracts: {
        valid: 6,
        expiringSoon: 2,
        expired: 0,
      },
    },
    {
      id: "maintenance",
      name: "Maintenance Management",
      headName: "Section Head",
      icon: "wrench",
      internalCount: 16,
      outsourcedCount: 12,
      reviewCompletion: 85,
      contracts: {
        valid: 10,
        expiringSoon: 2,
        expired: 0,
      },
    },
    {
      id: "operations",
      name: "Operations Management",
      headName: "Section Head",
      icon: "settings",
      internalCount: 20,
      outsourcedCount: 14,
      reviewCompletion: 94,
      contracts: {
        valid: 13,
        expiringSoon: 1,
        expired: 0,
      },
    },
    {
      id: "technical",
      name: "Technical Services",
      headName: "Section Head",
      icon: "cpu",
      internalCount: 10,
      outsourcedCount: 6,
      reviewCompletion: 81,
      contracts: {
        valid: 4,
        expiringSoon: 1,
        expired: 1,
      },
    },
    {
      id: "administration",
      name: "Administration",
      headName: "Section Head",
      icon: "briefcase",
      internalCount: 15,
      outsourcedCount: 5,
      reviewCompletion: 100,
      contracts: {
        valid: 5,
        expiringSoon: 0,
        expired: 0,
      },
    },
  ];

const REQUISITION_SEEDS: {
  sectionId: string;
  positions: string[];
  statuses: DepartmentRequisitionStatus[];
}[] = [
  {
    sectionId: "facility",
    positions: [
      "Electrical Engineer",
      "FM Supervisor",
      "Civil Engineer",
      "HVAC Technician",
      "Helpdesk Operator",
      "Mechanical Engineer",
      "Facilities Coordinator",
      "FM Administrator",
    ],
    statuses: [
      "My Approval",
      "My Approval",
      "Approved",
      "In Progress",
      "My Approval",
      "My Approval",
      "In Progress",
      "In Progress",
      "Approved",
      "Approved",
      "Approved",
      "Approved",
      "Approved",
      "Approved",
      "Approved",
      "Rejected",
    ],
  },
  {
    sectionId: "security",
    positions: [
      "Security Supervisor",
      "Security Officer",
      "CCTV Operator",
      "Security Coordinator",
    ],
    statuses: [
      "My Approval",
      "My Approval",
      "My Approval",
      "Approved",
      "Approved",
      "Approved",
      "Approved",
      "In Progress",
      "In Progress",
      "In Progress",
      "Sent Back",
      "Sent Back",
    ],
  },
  {
    sectionId: "maintenance",
    positions: [
      "Maintenance Supervisor",
      "Maintenance Technician",
      "Mechanical Technician",
    ],
    statuses: [
      "My Approval",
      "My Approval",
      "Approved",
      "Approved",
      "Approved",
      "Approved",
      "In Progress",
      "Sent Back",
    ],
  },
  {
    sectionId: "operations",
    positions: [
      "Operations Supervisor",
      "Operations Coordinator",
      "Operations Assistant",
    ],
    statuses: [
      "My Approval",
      "Approved",
      "Approved",
      "Approved",
      "Approved",
      "Approved",
      "In Progress",
      "In Progress",
    ],
  },
  {
    sectionId: "technical",
    positions: [
      "Technical Engineer",
      "IT Support Technician",
      "Technical Assistant",
    ],
    statuses: [
      "My Approval",
      "My Approval",
      "Approved",
      "Approved",
      "In Progress",
      "Rejected",
    ],
  },
  {
    sectionId: "administration",
    positions: [
      "Administrator",
      "Office Assistant",
      "Document Controller",
    ],
    statuses: [
      "Approved",
      "Approved",
      "Approved",
      "In Progress",
    ],
  },
];

export const DEPARTMENT_HEAD_REQUISITIONS:
  DepartmentRequisition[] = REQUISITION_SEEDS.flatMap(
    (section, sectionIndex) =>
      section.statuses.map((status, index) => ({
        id: `REQ-2026-${
          1926 -
          index * REQUISITION_SEEDS.length -
          sectionIndex
        }`,
        sectionId: section.sectionId,
        position:
          section.positions[
            index % section.positions.length
          ],
        status,
        waitingDays:
          status === "My Approval"
            ? (index + sectionIndex) % 5
            : 0,
      })),
  ).sort((a, b) => b.id.localeCompare(a.id));

export const DEPARTMENT_HEAD_LEAVES = [
  {
    id: "dh-leave-1",
    leaveType: "Annual Leave",
    fromDate: "21 Dec 2026",
    toDate: "23 Dec 2026",
    status: "Approved",
  },
  {
    id: "dh-leave-2",
    leaveType: "Personal Leave",
    fromDate: "28 Dec 2026",
    toDate: "28 Dec 2026",
    status: "Pending",
  },
];

export function getDepartmentSummary(
  sections: DepartmentSection[],
  requests: DepartmentRequisition[],
) {
  const sectionIds = new Set(
    sections.map((section) => section.id),
  );

  const scopedRequests = requests.filter(
    (request) => sectionIds.has(request.sectionId),
  );

  const countStatus = (
    status: DepartmentRequisitionStatus,
  ) =>
    scopedRequests.filter(
      (request) => request.status === status,
    ).length;

  const pendingRequests = scopedRequests.filter(
    (request) => request.status === "My Approval",
  );

  const internalCount = sections.reduce(
    (total, section) =>
      total + section.internalCount,
    0,
  );

  const outsourcedCount = sections.reduce(
    (total, section) =>
      total + section.outsourcedCount,
    0,
  );

  const validContracts = sections.reduce(
    (total, section) =>
      total + section.contracts.valid,
    0,
  );

  const expiringContracts = sections.reduce(
    (total, section) =>
      total + section.contracts.expiringSoon,
    0,
  );

  const expiredContracts = sections.reduce(
    (total, section) =>
      total + section.contracts.expired,
    0,
  );

  return {
    totalSections: sections.length,
    internalCount,
    outsourcedCount,
    totalWorkforce:
      internalCount + outsourcedCount,

    totalRequisitions: scopedRequests.length,
    pending: pendingRequests.length,
    approved: countStatus("Approved"),
    inProgress: countStatus("In Progress"),
    rejected: countStatus("Rejected"),
    returned: countStatus("Sent Back"),

    pendingSections: new Set(
      pendingRequests.map(
        (request) => request.sectionId,
      ),
    ).size,

    overdue: pendingRequests.filter(
      (request) => request.waitingDays > 2,
    ).length,

    validContracts,
    expiringContracts,
    expiredContracts,

    totalContracts:
      validContracts +
      expiringContracts +
      expiredContracts,
  };
}

export type DepartmentSummary = ReturnType<
  typeof getDepartmentSummary
>;