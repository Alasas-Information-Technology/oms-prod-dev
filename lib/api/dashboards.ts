import type {
  RequestorLeaveItem,
  RequestorRequisition,
} from "@/lib/fixtures/requestor-dashboard.fixtures";
import type {
  SectionHeadLeaveItem,
  SectionHeadPendingWork,
  SectionHeadPerformanceDay,
  SectionHeadRequisition,
} from "@/lib/fixtures/section-head-dashboard.fixtures";
import type {
  DepartmentRequisition,
  DepartmentSection,
} from "@/lib/fixtures/department-head-dashboard.fixtures";
import type {
  HRDecisionRecord,
  HRRequisition,
  HRReturnedRequest,
} from "@/lib/fixtures/hr-dashboard.fixtures";

export type LiveDashboardView =
  | "requestor"
  | "section-head"
  | "department-head"
  | "hr";

interface DashboardMeta {
  isLive: true;
  updatedAt: string;
}

export interface RequestorDashboardData extends DashboardMeta {
  userName: string;
  section: {
    id: string;
    name: string;
    headName: string;
    internalCount: number;
    outsourcedCount: number;
  };
  requisitions: RequestorRequisition[];
  leaves: RequestorLeaveItem[];
}

export interface SectionHeadDashboardData extends DashboardMeta {
  profile: {
    userName: string;
    sectionName: string;
    departmentHead: string;
    requestor: string;
    internalCount: number;
    outsourcedCount: number;
  };
  work: {
    pending: number;
    approved: number;
    moreInquiry: number;
    attendanceCorrections: number;
    shortHours: number;
  };
  attendance: {
    present: number;
    late: number;
    onLeave: number;
    absent: number;
  };
  requisitions: SectionHeadRequisition[];
  pendingWork: SectionHeadPendingWork[];
  performance: {
    week: { dateRange: string; days: SectionHeadPerformanceDay[] };
    last: { dateRange: string; days: SectionHeadPerformanceDay[] };
  };
  leaves: SectionHeadLeaveItem[];
}

export interface DepartmentHeadDashboardData extends DashboardMeta {
  profile: {
    userName: string;
    departmentName: string;
    sectorName: string;
  };
  sections: DepartmentSection[];
  requisitions: DepartmentRequisition[];
}

export interface HRDashboardData extends DashboardMeta {
  profile: {
    userName: string;
    organization: string;
    department: string;
    role: string;
  };
  workforce: {
    internal: number;
    outsourced: number;
    eligibleEmployees: number;
    uaeNationals: number;
  };
  lifecycle: {
    upcomingJoiners: number;
    expiringContracts: number;
    expiredContracts: number;
    expiringDocuments: number;
    terminationsInProgress: number;
  };
  pendingRequisitions: HRRequisition[];
  returnedRequisitions: HRReturnedRequest[];
  decisions: HRDecisionRecord[];
  otherApprovalStages: { label: string; value: number }[];
  requisitionLifecycle: { label: string; value: number; color: string }[];
  leaveApprovals: {
    id: string;
    employeeName: string;
    employeeId: string;
    leaveType: string;
    dates: string;
    status: string;
  }[];
  myLeaves: {
    id: string;
    leaveType: string;
    dates: string;
    duration: string;
    status: string;
  }[];
}

export async function fetchDashboard<T>(
  view: LiveDashboardView,
  signal?: AbortSignal,
): Promise<T> {
  const res = await fetch(`/api/home/dashboards/${view}`, {
    method: "GET",
    cache: "no-store",
    credentials: "include",
    signal,
  });

  if (!res.ok) {
    let message = `Failed to load ${view} dashboard (${res.status})`;
    try {
      const body = await res.json();
      if (body?.message) message = String(body.message);
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}
