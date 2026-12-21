import api from "./axios";
import {
  IBudgetSummaryDto,
  BudgetSummaryQueryDto,
  IBudgetLinesResponseDto,
  IBudgetLinesQueryDto,
  IFundMovementsResponseDto,
  IBudgetPeriodDto,
  IBudgetRequestsResponseDto,
  IBudgetRequestsQueryDto,
  IBudgetSafeguardsResponseDto,
} from "../types/budget.types";

export const budgetApi = {
  /**
   * Retrieves budget summary figures and fund state breakdown (GET /api/v1/budget/summary).
   */
  getSummary: async (query?: BudgetSummaryQueryDto & { search?: string }): Promise<IBudgetSummaryDto> => {
    const response = await api.get<IBudgetSummaryDto>("/v1/budget/summary", {
      params: query,
    });
    return response.data;
  },

  /**
   * Retrieves paginated budget lines table (GET /api/v1/budget/lines).
   */
  getLines: async (query?: IBudgetLinesQueryDto): Promise<IBudgetLinesResponseDto> => {
    const response = await api.get<IBudgetLinesResponseDto>("/v1/budget/lines", {
      params: query,
    });
    return response.data;
  },

  /**
   * Retrieves fund movements for a specific line or department recent (GET /api/v1/budget/lines/:id/movements).
   */
  getLineMovements: async (
    lineId?: string | null,
    departmentId?: string
  ): Promise<IFundMovementsResponseDto> => {
    const endpoint = lineId
      ? `/v1/budget/lines/${lineId}/movements`
      : `/v1/budget/lines/department-recent/movements`;
    const response = await api.get<IFundMovementsResponseDto>(endpoint, {
      params: { departmentId },
    });
    return response.data;
  },

  /**
   * Retrieves period status, 3-level approval history, and governance rules (GET /api/v1/budget/periods/:id).
   */
  getPeriod: async (periodId = "active"): Promise<IBudgetPeriodDto> => {
    const response = await api.get<IBudgetPeriodDto>(`/v1/budget/periods/${periodId}`);
    return response.data;
  },

  /**
   * Retrieves unbudgeted, top-up, amendment, and exception requests (GET /api/v1/budget/requests).
   */
  getRequests: async (
    query?: IBudgetRequestsQueryDto
  ): Promise<IBudgetRequestsResponseDto> => {
    const response = await api.get<IBudgetRequestsResponseDto>("/v1/budget/requests", {
      params: query,
    });
    return response.data;
  },

  /**
   * Retrieves active financial control safeguards status (GET /api/v1/budget/safeguards).
   */
  getSafeguards: async (): Promise<IBudgetSafeguardsResponseDto> => {
    const response = await api.get<IBudgetSafeguardsResponseDto>("/v1/budget/safeguards");
    return response.data;
  },
};
