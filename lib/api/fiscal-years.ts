import api from "./axios";

export type FiscalYearStatus = "DRAFT" | "OPEN" | "FROZEN" | "CLOSED" | string;

export interface IFiscalYear {
  fiscalYearId: string;
  code: string;
  startDate: string;
  endDate: string;
  status: FiscalYearStatus;
  oracleBudgetName?: string | null;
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

export interface ICreateFiscalYearDto {
  code: string;
  startDate: string;
  endDate: string;
  status: FiscalYearStatus;
  oracleBudgetName?: string;
  createdBy?: string;
}

export interface IUpdateFiscalYearDto {
  fiscalYearId: string;
  code?: string;
  startDate?: string;
  endDate?: string;
  status?: FiscalYearStatus;
  oracleBudgetName?: string;
  modifiedBy?: string;
}

export const fiscalYearsApi = {
  /**
   * GET /api/v1/fiscal-years
   * Retrieves all fiscal years
   */
  getAll: async (): Promise<IFiscalYear[]> => {
    const response = await api.get("/v1/fiscal-years");
    if (Array.isArray(response.data)) {
      return response.data;
    }
    if (response.data && Array.isArray(response.data.data)) {
      return response.data.data;
    }
    return [];
  },

  /**
   * GET /api/v1/fiscal-years/:id
   * Retrieves a single fiscal year by ID
   */
  getById: async (fiscalYearId: string): Promise<IFiscalYear> => {
    const response = await api.get(`/v1/fiscal-years/${fiscalYearId}`);
    return response.data?.data || response.data;
  },

  /**
   * POST /api/v1/fiscal-years
   * Creates a new fiscal year
   */
  create: async (payload: ICreateFiscalYearDto): Promise<IFiscalYear> => {
    const response = await api.post("/v1/fiscal-years", payload);
    return response.data?.data || response.data;
  },

  /**
   * PATCH /api/v1/fiscal-years
   * Updates an existing fiscal year (fiscalYearId is mandatory)
   */
  update: async (payload: IUpdateFiscalYearDto): Promise<IFiscalYear> => {
    const response = await api.patch("/v1/fiscal-years", payload);
    return response.data?.data || response.data;
  },

  /**
   * DELETE /api/v1/fiscal-years/:fiscalYearId
   * Deletes a fiscal year by ID
   */
  delete: async (fiscalYearId: string): Promise<any> => {
    const response = await api.delete(`/v1/fiscal-years/${fiscalYearId}`);
    return response.data?.data || response.data;
  },
};
