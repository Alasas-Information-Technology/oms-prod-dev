import api from "./axios";

export interface IBudgetCategory {
  budgetCategoryId: string;
  code: string;
  name: string;
  expenseType: string;
  oracleAccountCode?: string | null;
  isActive: boolean;
  isDeleted?: boolean;
  createdDate?: string;
  createdBy?: string;
  modifiedDate?: string | null;
  modifiedBy?: string | null;
}

export interface ICreateBudgetCategoryDto {
  code: string;
  name: string;
  expenseType: string;
  oracleAccountCode?: string;
  isActive: boolean;
}

export interface IUpdateBudgetCategoryDto {
  budgetCategoryId: string;
  code?: string;
  name?: string;
  expenseType?: string;
  oracleAccountCode?: string;
  isActive?: boolean;
}

export const budgetCategoriesApi = {
  /**
   * GET /api/v1/budget-categories
   * Retrieves all budget categories
   */
  getAll: async (): Promise<IBudgetCategory[]> => {
    const response = await api.get("/v1/budget-categories");
    if (Array.isArray(response.data)) {
      return response.data;
    }
    if (response.data && Array.isArray(response.data.data)) {
      return response.data.data;
    }
    return [];
  },

  /**
   * POST /api/v1/budget-categories
   * Creates a new budget category
   */
  create: async (payload: ICreateBudgetCategoryDto): Promise<IBudgetCategory> => {
    const response = await api.post("/v1/budget-categories", payload);
    return response.data?.data || response.data;
  },

  /**
   * PATCH /api/v1/budget-categories
   * Updates an existing budget category (budgetCategoryId is required in payload)
   */
  update: async (payload: IUpdateBudgetCategoryDto): Promise<IBudgetCategory> => {
    const response = await api.patch("/v1/budget-categories", payload);
    return response.data?.data || response.data;
  },

  /**
   * DELETE /api/v1/budget-categories/:budgetCategoryId
   * Deletes a budget category by ID
   */
  delete: async (budgetCategoryId: string): Promise<any> => {
    const response = await api.delete(`/v1/budget-categories/${budgetCategoryId}`);
    return response.data?.data || response.data;
  },
};
