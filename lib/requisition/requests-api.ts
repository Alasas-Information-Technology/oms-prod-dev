import api from "@/lib/api/axios";
import { NextActionDto, SecondaryActionDto } from "@/lib/approval/types";

export interface RequisitionListItemDto {
  id: string;
  requestNo: string;
  title: string;
  department: {
    id: string;
    name: string;
  };
  requestor: {
    id: string;
    name: string;
  };
  lines: number;
  resources: {
    requested: number;
    filled: number;
  };
  amount: number; // in fils
  status: {
    tab: "APPROVED" | "IN_PROCESS" | "REJECTED" | "REQUIRE_ACTION";
    code: string;
    label: string;
  };
  waitingOn: {
    name: string;
    role: string;
  } | null;
  daysLeft: number | null;
  deadline: "OK" | "AMBER" | "RED" | null;
  submittedAt: string | null;
  updatedAt: string;
  isDraft: boolean;
  allowedActions: ("VIEW" | "EDIT_DRAFT")[];
  nextAction?: NextActionDto | null;
  secondaryActions?: SecondaryActionDto[] | null;
  routeCode?: string | null;
  routeName?: string | null;
  fundingClass?: string | null;
  fundingType?: string | null;
  adviceDecision?: string | null;
  /** Revision 6, V3: the decision in words, from the server. */
  adviceDecisionText?: string | null;
  fitPct?: number | null;
}

export interface RequisitionTabsCountDto {
  approved: number;
  inProcess: number;
  rejected: number;
  requireAction: number;
}

export interface RequisitionKpisDto {
  requisitions: {
    count: number;
    overBudget: number | null;
  };
  budgetConsumed: {
    amount: number; // in fils
    requested: number; // in fils
  };
  resources: {
    requested: number;
    filled: number;
  };
  averageSalary: {
    amount: number; // in fils
    per: "MONTH";
  };
}

export interface RequisitionScopeDto {
  organizationFixed: boolean;
  departmentFixed: boolean;
  sectionFixed: boolean;
}

export interface RequisitionListResponseDto {
  items: RequisitionListItemDto[];
  page: number;
  pageSize: number;
  total: number;
  tabs: RequisitionTabsCountDto;
  kpis: RequisitionKpisDto;
  scope: RequisitionScopeDto;
}

export interface RequisitionListParams {
  scope?: "all" | "mine";
  tab?: "APPROVED" | "IN_PROCESS" | "REJECTED" | "REQUIRE_ACTION" | "approved" | "inProcess" | "rejected" | "requireAction";
  organizationId?: string;
  departmentId?: string;
  sectionId?: string;
  route?: string;
  q?: string;
  lens?: "consumed" | "resources" | "salary";
  sort?: string;
  dir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export interface RequisitionSummaryResponseDto {
  vendors?: import("@/lib/request-flow/vendors").RequestVendorSummary;
  id: string;
  requestNo: string;
  title: string;
  status: {
    tab: "APPROVED" | "IN_PROCESS" | "REJECTED" | "REQUIRE_ACTION";
    code: string;
    label: string;
  };
  level: {
    current: number;
    of: number;
  } | null;
  department: {
    id: string;
    name: string;
  };
  requestor: {
    id: string;
    name: string;
  };
  dateCreated: string;
  submittedAt: string | null;
  justification: string | null;
  estimate: number;
  budget: {
    requested: number;
    unallocated: number;
    held: number;
    consumed: number;
    stages: {
      UNALLOCATED: number;
      INITIATION: number;
      IN_PROCESS: number;
      ALLOCATED: number;
      LOCKED: number;
      CONSUMED: number;
    };
    budgetLine?: {
      id: string;
      code: string;
      name: string;
    } | null;
  };
  resources: {
    requested: number;
    filled: number;
  };
  lines: Array<{
    id: string;
    lineNo: number;
    designation: {
      id: string;
      code: string;
      name: string;
    };
    category: {
      id: string;
      code: string;
    };
    deployment: {
      id: string;
      name: string;
    };
    grades: Array<{
      code: string;
      min: number;
      max: number;
    }>;
    maxSalary: number;
    resources: number;
    months: number;
    cost: number;
    status: {
      code: string;
      label: string;
    };
    budgetStatus: {
      code: string;
      label: string;
    };
    closed: boolean;
  }>;
  route: Array<{
    step: number;
    type: string;
    state: "DONE" | "PENDING" | "QUEUED" | "UPCOMING" | "SKIPPED";
    approver: {
      id: string;
      name: string;
    } | null;
    decidedAt: string | null;
  }>;
  routeLineId: string | null;
  primaryAction: {
    code: "OPEN" | "EDIT_DRAFT";
    label: string;
  };
  nextAction?: NextActionDto | null;
  secondaryActions?: SecondaryActionDto[] | null;
}

export interface OrgUnitOptionDto {
  id: string;
  name: string;
  type: "ORGANIZATION" | "DEPARTMENT" | "SECTION";
  parentId: string | null;
}

export interface CreateDraftPayload {
  justification?: string;
  dateCreated?: string;
  orgUnitId?: string;
}

export interface UpdateDraftLinePayload {
  id: string;
  lineNo: number;
  deploymentId?: string | null;
  resources?: number | null;
  categoryId?: string | null;
  designationId?: string | null;
  gradeIds?: string[];
  months?: number | null;
}

export interface UpdateDraftPayload {
  version: number;
  dateCreated?: string;
  justification?: string | null;
  lines?: UpdateDraftLinePayload[];
}

export interface SubmitDraftPayload {
  version: number;
  expectedTotal: number;
}

export interface DraftDocumentDto {
  id: string;
  code: string;
  status: string;
  version: number;
  updatedAt: string;
  expiresAt: string;
  dateCreated: string;
  justification: string | null;
  lines: Array<{
    id: string;
    lineNo: number;
    deploymentId: string | null;
    resources: number | null;
    categoryId: string | null;
    designationId: string | null;
    gradeIds: string[];
    months: number | null;
    cost: number | null;
    maxSalary: number | null;
    maxSalaryGradeId: string | null;
  }>;
  summary: {
    total: number;
    resources: number;
    lines: number;
    costedLines: number;
    excludedLines: number;
    highestLine: number;
  };
}

export interface SubmitResponseDto {
  requisitionId: string;
  code: string;
  status: string;
  total: number;
  lines: Array<{
    id: string;
    status: string;
    budgetStatus: string;
    cost: number;
  }>;
  route: Array<Record<string, unknown>>;
}

export interface DraftListItemDto {
  id: string;
  code: string;
  firstDesignation: string | null;
  lineCount: number;
  updatedAt: string;
  expiresAt: string | null;
}

export const requestsApi = {
  async list(params: RequisitionListParams, signal?: AbortSignal): Promise<RequisitionListResponseDto> {
    const searchParams = new URLSearchParams();

    if (params.scope) searchParams.set("scope", params.scope);
    if (params.tab) {
      // Map camelCase tab values to UPPER_SNAKE_CASE for backend
      const tabMap: Record<string, string> = {
        approved: "APPROVED",
        inProcess: "IN_PROCESS",
        rejected: "REJECTED",
        requireAction: "REQUIRE_ACTION",
        APPROVED: "APPROVED",
        IN_PROCESS: "IN_PROCESS",
        REJECTED: "REJECTED",
        REQUIRE_ACTION: "REQUIRE_ACTION",
      };
      searchParams.set("tab", tabMap[params.tab] || "IN_PROCESS");
    }
    if (params.organizationId && params.organizationId !== "all" && params.organizationId !== "your-scope") {
      searchParams.set("organizationId", params.organizationId);
    }
    if (params.departmentId && params.departmentId !== "all" && params.departmentId !== "your-scope") {
      searchParams.set("departmentId", params.departmentId);
    }
    if (params.sectionId && params.sectionId !== "all" && params.sectionId !== "your-scope") {
      searchParams.set("sectionId", params.sectionId);
    }
    if (params.route && params.route !== "all") {
      searchParams.set("route", params.route);
    }
    if (params.q?.trim()) {
      searchParams.set("q", params.q.trim());
    }
    if (params.lens) {
      searchParams.set("lens", params.lens);
    }
    if (params.sort) {
      searchParams.set("sort", params.sort);
    }
    if (params.dir) {
      searchParams.set("dir", params.dir);
    }
    if (params.page !== undefined) {
      searchParams.set("page", String(params.page));
    }
    if (params.pageSize !== undefined) {
      searchParams.set("pageSize", String(params.pageSize));
    }

    const qs = searchParams.toString();
    const url = `/requisition/requests${qs ? `?${qs}` : ""}`;
    const res = await api.get(url, { signal });
    return res.data;
  },

  async summary(id: string): Promise<RequisitionSummaryResponseDto> {
    const res = await api.get(`/requisition/requests/${encodeURIComponent(id)}/summary`);
    return res.data;
  },

  async orgUnits(type: string, parentId?: string): Promise<OrgUnitOptionDto[]> {
    const params = new URLSearchParams({ type });
    if (parentId && parentId !== "all" && parentId !== "your-scope") {
      params.set("parentId", parentId);
    }
    const res = await api.get(`/requisition/org-units?${params.toString()}`);
    return res.data;
  },

  async listDrafts(): Promise<DraftListItemDto[]> {
    const res = await api.get<DraftListItemDto[]>("/requisition/drafts");
    return res.data;
  },

  async createDraft(payload?: CreateDraftPayload): Promise<DraftDocumentDto> {
    const res = await api.post("/requisition/drafts", payload || {});
    return res.data;
  },

  async getDraft(id: string): Promise<DraftDocumentDto> {
    const res = await api.get(`/requisition/drafts/${encodeURIComponent(id)}`);
    return res.data;
  },

  async updateDraft(id: string, payload: UpdateDraftPayload): Promise<DraftDocumentDto> {
    const res = await api.put(`/requisition/drafts/${encodeURIComponent(id)}`, payload);
    return res.data;
  },

  async submitDraft(id: string, idempotencyKey: string, payload: SubmitDraftPayload): Promise<SubmitResponseDto> {
    const res = await api.post(
      `/requisition/drafts/${encodeURIComponent(id)}/submit`,
      payload,
      {
        headers: {
          "Idempotency-Key": idempotencyKey,
        },
      }
    );
    return res.data;
  },

  async preview(payload: unknown): Promise<{ lines: unknown[]; summary: unknown; route: unknown[] }> {
    const res = await api.post("/requisition/preview", payload);
    return res.data;
  },

  async validateDraft(id: string): Promise<{ ready: boolean; issues: unknown[] }> {
    const res = await api.post(`/requisition/drafts/${encodeURIComponent(id)}/validate`);
    return res.data;
  },

  async getOpenCount(signal?: AbortSignal): Promise<{ count: number }> {
    const res = await api.get("/requisition/requests/open-count", { signal });
    return res.data?.data ?? res.data;
  },
};
