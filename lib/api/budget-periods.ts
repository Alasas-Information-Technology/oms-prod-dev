import api from "./axios";

export type BudgetPeriodStatus = "DRAFT" | "OPEN" | "FROZEN" | "CLOSED" | string;

export interface IBudgetPeriod {
  periodId: string;
  periodCode: number | string;
  fiscalYearId: string;
  fiscalYearCode?: string;
  periodName: string;
  periodNum: number;
  startDate: string;
  endDate: string;
  status: BudgetPeriodStatus;
  oraclePeriodName?: string | null;
  isDelete?: boolean;
  createdDate?: string;
  createdBy?: string;
  modifiedDate?: string | null;
  modifiedBy?: string | null;
  attr1?: string | null;
  attr2?: string | null;
  attr3?: string | null;
  attr4?: string | null;
  attr5?: string | null;
}

export interface ICreateBudgetPeriodDto {
  periodCode: number | string;
  fiscalYearId: string;
  periodName: string;
  periodNum: number;
  startDate: string;
  endDate: string;
  status: BudgetPeriodStatus;
  oraclePeriodName?: string;
  createdBy?: string;
}

export interface IUpdateBudgetPeriodDto {
  periodId: string;
  periodCode?: number | string;
  fiscalYearId?: string;
  periodName?: string;
  periodNum?: number;
  startDate?: string;
  endDate?: string;
  status?: BudgetPeriodStatus;
  oraclePeriodName?: string;
  modifiedBy?: string;
}

export const budgetPeriodsApi = {
  /**
   * GET /api/v1/budget-periods
   * Retrieves all budget periods
   */
  getAll: async (): Promise<IBudgetPeriod[]> => {
    const response = await api.get("/v1/budget-periods");
    if (Array.isArray(response.data)) {
      return response.data;
    }
    if (response.data && Array.isArray(response.data.data)) {
      return response.data.data;
    }
    return [];
  },

  /**
   * GET /api/v1/budget-periods/:periodId
   * Retrieves a single budget period by ID
   */
  getById: async (periodId: string): Promise<IBudgetPeriod> => {
    const response = await api.get(`/v1/budget-periods/${periodId}`);
    return response.data?.data || response.data;
  },

  /**
   * POST /api/v1/budget-periods
   * Creates a new budget period
   */
  create: async (payload: ICreateBudgetPeriodDto): Promise<IBudgetPeriod> => {
    const response = await api.post("/v1/budget-periods", payload);
    return response.data?.data || response.data;
  },

  /**
   * PATCH /api/v1/budget-periods/:periodId
   * Updates an existing budget period (periodId in path, changed fields in body)
   */
  update: async (payload: IUpdateBudgetPeriodDto): Promise<IBudgetPeriod> => {
    const { periodId, ...body } = payload;
    const response = await api.patch(`/v1/budget-periods/${periodId}`, body);
    return response.data?.data || response.data;
  },

  /**
   * DELETE /api/v1/budget-periods/:periodId
   * Deletes a budget period by ID
   */
  delete: async (periodId: string): Promise<any> => {
    const response = await api.delete(`/v1/budget-periods/${periodId}`);
    return response.data?.data || response.data;
  },
};
