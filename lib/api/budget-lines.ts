import api from "./axios";

export interface IBudgetLine {
  budgetLineId: string;
  fiscalYearId: string;
  fiscalYearCode?: string;
  orgUnitId: string;
  orgUnitCode?: string;
  orgUnitName?: string;
  budgetCategoryId: string;
  budgetCategoryCode?: string;
  budgetCategoryName?: string;
  lineCode: string;
  lineName: string;
  oracleAccountString: string;
  currencyCode: string;
  status: "ACTIVE" | "FROZEN" | "CLOSED" | "DRAFT" | string;
  ownerUserId: string;
  ownerUsername?: string;
  ownerDisplayName?: string;
  unitCode?: string;
  annualBudget: number;
  isDelete?: boolean;
  createdDate?: string;
  createdBy?: string;
  createdByDisplayName?: string;
  modifiedDate?: string | null;
  modifiedBy?: string | null;
}

export interface ICreateBudgetLinePayload {
  fiscalYearId: string;
  orgUnitId: string;
  budgetCategoryId: string;
  lineCode: string;
  lineName: string;
  oracleAccountString: string;
  currencyCode: string;
  status: string;
  ownerUserId: string;
  unitCode: string;
  annualBudget: number;
  createdBy: string;
}

export interface IUpdateBudgetLinePayload {
  fiscalYearId?: string;
  fiscalYearCode?: string;
  orgUnitId?: string;
  orgUnitCode?: string;
  orgUnitName?: string;
  budgetCategoryId?: string;
  budgetCategoryCode?: string;
  budgetCategoryName?: string;
  lineCode?: string;
  lineName?: string;
  oracleAccountString?: string;
  currencyCode?: string;
  status?: string;
  ownerUserId?: string;
  ownerUsername?: string;
  ownerDisplayName?: string;
  unitCode?: string;
  annualBudget?: number;
}

export const budgetLinesApi = {
  /**
   * GET /api/v1/budget-lines
   * Retrieves all budget lines
   */
  getAll: async (): Promise<IBudgetLine[]> => {
    const response = await api.get("/v1/budget-lines");
    if (Array.isArray(response.data)) {
      return response.data;
    }
    if (response.data && Array.isArray(response.data.data)) {
      return response.data.data;
    }
    return [];
  },

  /**
   * GET /api/v1/budget-lines/:id
   * Retrieves a single budget line by ID
   */
  getById: async (budgetLineId: string): Promise<IBudgetLine> => {
    const response = await api.get(`/v1/budget-lines/${budgetLineId}`);
    return response.data?.data || response.data;
  },

  /**
   * POST /api/v1/budget-lines
   * Creates one or multiple budget lines (array payload)
   */
  createBulk: async (payload: ICreateBudgetLinePayload[]): Promise<IBudgetLine[]> => {
    const response = await api.post("/v1/budget-lines", payload);
    const data = response.data?.data || response.data;
    return Array.isArray(data) ? data : [data];
  },

  /**
   * POST /api/v1/budget-lines
   * Creates a single budget line
   */
  create: async (payload: ICreateBudgetLinePayload): Promise<IBudgetLine> => {
    const response = await api.post("/v1/budget-lines", [payload]);
    const data = response.data?.data || response.data;
    return Array.isArray(data) ? data[0] : data;
  },

  /**
   * PATCH /api/v1/budget-lines/:budgetLineId
   * Updates an existing budget line
   */
  update: async (budgetLineId: string, payload: IUpdateBudgetLinePayload): Promise<IBudgetLine> => {
    const response = await api.patch(`/v1/budget-lines/${budgetLineId}`, payload);
    return response.data?.data || response.data;
  },

  /**
   * DELETE /api/v1/budget-lines/:budgetLineId
   * Deletes a budget line by ID
   */
  delete: async (budgetLineId: string): Promise<any> => {
    const response = await api.delete(`/v1/budget-lines/${budgetLineId}`);
    return response.data?.data || response.data;
  },
};
