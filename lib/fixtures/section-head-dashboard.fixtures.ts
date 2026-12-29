import type {
  RequestorLeaveItem,
} from "@/lib/fixtures/requestor-dashboard.fixtures";

export const SECTION_HEAD_PROFILE = {
  userName: "Gheeth",
  sectionName: "Facility Management",
  departmentHead: "Mohammad Esmaeili",
  requestor: "Atul Chausariya",
  internalCount: 24,
  outsourcedCount: 18,
};

export const SECTION_HEAD_CONTRACTS = [
  {
    label: "Valid",
    value: 14,
    color: "#8ed1cf",
    description: "Valid for more than 30 days",
  },
  {
    label: "Expiring soon",
    value: 3,
    color: "#d6a34d",
    description: "Expiring within 30 days",
  },
  {
    label: "Expired",
    value: 1,
    color: "#c66c6c",
    description: "Already expired",
  },
];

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

/* REQUISITIONS */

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
  ["HVAC Technician", "In Progress"],
  ["Helpdesk Operator", "My Approval"],
  ["Mechanical Engineer", "My Approval"],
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

/* DAILY WORK */

export interface SectionHeadPendingWork {
  id: string;
  employeeName: string;
  initials: string;
  workDate: string;
  workedMinutes: number;
  requiredMinutes: number;
}

export const SECTION_HEAD_PENDING_WORK:
  SectionHeadPendingWork[] = [
    {
      id: "work-1",
      employeeName: "Ahmad Ramzi",
      initials: "AR",
      workDate: "12 Dec 2026",
      workedMinutes: 480,
      requiredMinutes: 480,
    },
    {
      id: "work-2",
      employeeName: "Yaser Esmaeili",
      initials: "YE",
      workDate: "12 Dec 2026",
      workedMinutes: 480,
      requiredMinutes: 480,
    },
    {
      id: "work-3",
      employeeName: "Sivakumar",
      initials: "SK",
      workDate: "12 Dec 2026",
      workedMinutes: 390,
      requiredMinutes: 480,
    },
    {
      id: "work-4",
      employeeName: "Jerraine Cadiente",
      initials: "JC",
      workDate: "12 Dec 2026",
      workedMinutes: 390,
      requiredMinutes: 480,
    },
    {
      id: "work-5",
      employeeName: "Sachin",
      initials: "SA",
      workDate: "12 Dec 2026",
      workedMinutes: 480,
      requiredMinutes: 480,
    },
    {
      id: "work-6",
      employeeName: "Michael",
      initials: "MI",
      workDate: "11 Dec 2026",
      workedMinutes: 480,
      requiredMinutes: 480,
    },
    {
      id: "work-7",
      employeeName: "Bilal",
      initials: "BI",
      workDate: "11 Dec 2026",
      workedMinutes: 480,
      requiredMinutes: 480,
    },
  ];

/* ATTENDANCE CORRECTIONS — DEMO DATA */

export interface SectionHeadAttendanceCorrection {
  id: string;
  employeeName: string;
  initials: string;
  workDate: string;
  correctionType:
    | "Clock In Correction"
    | "Clock Out Correction";
  recordedTime: string;
  requestedTime: string;
  reason: string;
}

export const SECTION_HEAD_ATTENDANCE_CORRECTIONS:
  SectionHeadAttendanceCorrection[] = [
    {
      id: "sh-correction-1",
      employeeName: "Ahmad Ramzi",
      initials: "AR",
      workDate: "12 Dec 2026",
      correctionType: "Clock In Correction",
      recordedTime: "09:25 AM",
      requestedTime: "09:00 AM",
      reason:
        "Unable to clock in on time due to a connectivity issue.",
    },
    {
      id: "sh-correction-2",
      employeeName: "Sivakumar",
      initials: "SK",
      workDate: "12 Dec 2026",
      correctionType: "Clock Out Correction",
      recordedTime: "Not recorded",
      requestedTime: "06:00 PM",
      reason:
        "Forgot to clock out after completing the assigned work.",
    },
    {
      id: "sh-correction-3",
      employeeName: "Jerraine Cadiente",
      initials: "JC",
      workDate: "12 Dec 2026",
      correctionType: "Clock Out Correction",
      recordedTime: "04:30 PM",
      requestedTime: "06:00 PM",
      reason:
        "Completed the remaining work at another facility.",
    },
  ];

/* MORE INQUIRY — DEMO DATA */

export interface SectionHeadMoreInquiry {
  id: string;
  employeeName: string;
  initials: string;
  workDate: string;
  requestedDate: string;
  reason: string;
}

export const SECTION_HEAD_MORE_INQUIRY:
  SectionHeadMoreInquiry[] = [
    {
      id: "sh-inquiry-1",
      employeeName: "Sachin",
      initials: "SA",
      workDate: "11 Dec 2026",
      requestedDate: "12 Dec 2026",
      reason:
        "Please provide additional details about the maintenance activities completed during the day.",
    },
    {
      id: "sh-inquiry-2",
      employeeName: "Michael",
      initials: "MI",
      workDate: "10 Dec 2026",
      requestedDate: "11 Dec 2026",
      reason:
        "Please clarify the completed tasks and update the work submission with the required information.",
    },
  ];

/* EXISTING PERFORMANCE FIXTURES */

export type PerformancePeriod =
  | "week"
  | "last";

export interface SectionHeadPerformanceDay {
  day: string;
  date: string;
  submitted: number;
  approved: number;
}

export const SECTION_HEAD_PERFORMANCE: Record<
  PerformancePeriod,
  {
    dateRange: string;
    days: SectionHeadPerformanceDay[];
  }
> = {
  week: {
    dateRange: "8 – 12 Dec 2026",
    days: [
      {
        day: "Tue",
        date: "8 Dec",
        submitted: 16,
        approved: 14,
      },
      {
        day: "Wed",
        date: "9 Dec",
        submitted: 16,
        approved: 15,
      },
      {
        day: "Thu",
        date: "10 Dec",
        submitted: 16,
        approved: 12,
      },
      {
        day: "Fri",
        date: "11 Dec",
        submitted: 16,
        approved: 11,
      },
      {
        day: "Sat",
        date: "12 Dec",
        submitted: 16,
        approved: 9,
      },
    ],
  },

  last: {
    dateRange: "1 – 5 Dec 2026",
    days: [
      {
        day: "Tue",
        date: "1 Dec",
        submitted: 17,
        approved: 15,
      },
      {
        day: "Wed",
        date: "2 Dec",
        submitted: 17,
        approved: 15,
      },
      {
        day: "Thu",
        date: "3 Dec",
        submitted: 16,
        approved: 14,
      },
      {
        day: "Fri",
        date: "4 Dec",
        submitted: 17,
        approved: 14,
      },
      {
        day: "Sat",
        date: "5 Dec",
        submitted: 17,
        approved: 14,
      },
    ],
  },
};

/* LEAVE REQUESTS */

export interface SectionHeadLeaveItem
  extends RequestorLeaveItem {
  fromDate: string;
  toDate: string;
}

export const SECTION_HEAD_LEAVES:
  SectionHeadLeaveItem[] = [
    {
      id: "sh-leave-1",
      leaveType: "Annual Leave",
      dates: "21 – 23 Dec 2026",
      fromDate: "21 Dec 2026",
      toDate: "23 Dec 2026",
      status: "Approved",
    },
    {
      id: "sh-leave-2",
      leaveType: "Personal Leave",
      dates: "28 Dec 2026",
      fromDate: "28 Dec 2026",
      toDate: "28 Dec 2026",
      status: "Pending",
    },
  ];