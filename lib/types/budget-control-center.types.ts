/**
 * Budget Control Center Data Types & DTO Definitions
 * Maps to database schemas:
 * - [budget].[tbl_Budget_Lines]
 * - [budget].[tbl_Budget_Revision]
 * - [budget].[tbl_Budget_Balance]
 */

// =============================================================================
// 1. Budget Lines ([budget].[tbl_Budget_Lines])
// =============================================================================
export interface IBudgetLineItemDto {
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

  // Backward compatibility legacy snake_case aliases (optional)
  budget_line_id?: string | number;
  fiscal_year_id?: string | number;
  fiscal_year_name?: string;
  org_unit_id?: string | number;
  org_unit_name?: string;
  budget_category_id?: string | number;
  budget_category_name?: string;
  line_code?: string;
  line_name?: string;
  oracle_account_string?: string;
  currency_code?: string;
  owner_user_id?: string;
  owner_user_name?: string;
}

export interface ICreateBudgetLineItemDto {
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

// =============================================================================
// 2. Budget Revision ([budget].[tbl_Budget_Revision])
// =============================================================================
export interface IBudgetRevisionItemDto {
  revision_id: string | number;
  fiscal_year_id: string | number;
  fiscal_year_name?: string;
  revision_type: "TOP_UP" | "TRANSFER" | "AMENDMENT" | "REALLOCATION" | string;
  reference_no: string;
  reason: string;
  approval_status: "APPROVED" | "PENDING" | "REJECTED" | string;
  approved_by: string;
  approved_by_name?: string;
  approved_at: string;
  created_date?: string;
}

export interface ICreateBudgetRevisionItemDto {
  fiscal_year_id: string;
  revision_type: string;
  reference_no: string;
  reason: string;
  approval_status: string;
  approved_by: string;
  approved_at: string;
}

// =============================================================================
// 3. Budget Balance ([budget].[tbl_Budget_Balance])
// =============================================================================
export interface IBudgetBalanceItemDto {
  budget_line_id: string | number;
  budget_line_code?: string;
  budget_line_name?: string;
  period_id: string | number;
  period_name?: string;
  budget_amount: number;
  reserved_amount: number;
  locked_amount: number;
  consumed_amount: number;
  available_amount: number;
}
