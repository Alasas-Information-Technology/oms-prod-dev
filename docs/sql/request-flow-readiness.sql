SET NOCOUNT ON;
SELECT DB_NAME() AS database_name;

SELECT 'a' AS criterion, 'masters.tbl_Contract_Routes' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.tables WHERE object_id = OBJECT_ID('masters.tbl_Contract_Routes', 'U')) THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'a' AS criterion, 'masters.tbl_Request_Work_Type' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.tables WHERE object_id = OBJECT_ID('masters.tbl_Request_Work_Type', 'U')) THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'a' AS criterion, 'masters.tbl_Request_Speed' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.tables WHERE object_id = OBJECT_ID('masters.tbl_Request_Speed', 'U')) THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'a' AS criterion, 'masters.tbl_Request_Hours' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.tables WHERE object_id = OBJECT_ID('masters.tbl_Request_Hours', 'U')) THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'a' AS criterion, 'masters.tbl_Request_Situation' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.tables WHERE object_id = OBJECT_ID('masters.tbl_Request_Situation', 'U')) THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'a' AS criterion, 'masters.tbl_Request_Duration' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.tables WHERE object_id = OBJECT_ID('masters.tbl_Request_Duration', 'U')) THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'a' AS criterion, 'masters.tbl_Request_Cost_Basis' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.tables WHERE object_id = OBJECT_ID('masters.tbl_Request_Cost_Basis', 'U')) THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'a' AS criterion, 'requisition.tbl_Route_Advice' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.tables WHERE object_id = OBJECT_ID('requisition.tbl_Route_Advice', 'U')) THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'a' AS criterion, 'requisition.tbl_Route_Advice_Scores' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.tables WHERE object_id = OBJECT_ID('requisition.tbl_Route_Advice_Scores', 'U')) THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'a' AS criterion, 'requisition.tbl_Route_Choices' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.tables WHERE object_id = OBJECT_ID('requisition.tbl_Route_Choices', 'U')) THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'b' AS criterion, 'masters.tbl_Request_Factors' AS item, CASE WHEN NOT EXISTS (SELECT 1 FROM sys.tables WHERE object_id = OBJECT_ID('masters.tbl_Request_Factors', 'U')) THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'b' AS criterion, 'masters.tbl_Request_Factor_Options' AS item, CASE WHEN NOT EXISTS (SELECT 1 FROM sys.tables WHERE object_id = OBJECT_ID('masters.tbl_Request_Factor_Options', 'U')) THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'b' AS criterion, 'masters.tbl_Request_Level_Bands' AS item, CASE WHEN NOT EXISTS (SELECT 1 FROM sys.tables WHERE object_id = OBJECT_ID('masters.tbl_Request_Level_Bands', 'U')) THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'b' AS criterion, 'requisition.tbl_Requisition_Factor_Values' AS item, CASE WHEN NOT EXISTS (SELECT 1 FROM sys.tables WHERE object_id = OBJECT_ID('requisition.tbl_Requisition_Factor_Values', 'U')) THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisitions.preferred_route_code' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisitions', 'U') AND name = 'preferred_route_code') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisitions.chosen_route_code' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisitions', 'U') AND name = 'chosen_route_code') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisitions.recommended_route_code' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisitions', 'U') AND name = 'recommended_route_code') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisitions.advice_decision' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisitions', 'U') AND name = 'advice_decision') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisitions.wizard_step' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisitions', 'U') AND name = 'wizard_step') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisitions.brief_text' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisitions', 'U') AND name = 'brief_text') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisitions.handler_user_id' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisitions', 'U') AND name = 'handler_user_id') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisitions.approved_at' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisitions', 'U') AND name = 'approved_at') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisition_Lines.work_type_code' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisition_Lines', 'U') AND name = 'work_type_code') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisition_Lines.speed_code' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisition_Lines', 'U') AND name = 'speed_code') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisition_Lines.hours_code' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisition_Lines', 'U') AND name = 'hours_code') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisition_Lines.situation_code' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisition_Lines', 'U') AND name = 'situation_code') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisition_Lines.duration_code' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisition_Lines', 'U') AND name = 'duration_code') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisition_Lines.cost_basis_code' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisition_Lines', 'U') AND name = 'cost_basis_code') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisition_Lines.job_family_id' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisition_Lines', 'U') AND name = 'job_family_id' AND TYPE_NAME(user_type_id) = 'varchar' AND max_length = 20) THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'FK_Requisition_Lines_Work_Type' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id = OBJECT_ID('requisition.tbl_Requisition_Lines', 'U') AND name = 'FK_Requisition_Lines_Work_Type') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'FK_Requisition_Lines_Speed' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id = OBJECT_ID('requisition.tbl_Requisition_Lines', 'U') AND name = 'FK_Requisition_Lines_Speed') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'FK_Requisition_Lines_Hours' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id = OBJECT_ID('requisition.tbl_Requisition_Lines', 'U') AND name = 'FK_Requisition_Lines_Hours') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'FK_Requisition_Lines_Situation' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id = OBJECT_ID('requisition.tbl_Requisition_Lines', 'U') AND name = 'FK_Requisition_Lines_Situation') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'FK_Requisition_Lines_Duration' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id = OBJECT_ID('requisition.tbl_Requisition_Lines', 'U') AND name = 'FK_Requisition_Lines_Duration') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'FK_Requisition_Lines_Cost_Basis' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id = OBJECT_ID('requisition.tbl_Requisition_Lines', 'U') AND name = 'FK_Requisition_Lines_Cost_Basis') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'FK_Requisition_Lines_Job_Family' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.foreign_keys WHERE parent_object_id = OBJECT_ID('requisition.tbl_Requisition_Lines', 'U') AND name = 'FK_Requisition_Lines_Job_Family') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'IX_Requisition_Lines_Job_Family' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID('requisition.tbl_Requisition_Lines', 'U') AND name = 'IX_Requisition_Lines_Job_Family') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisition_Line_Grades.resources' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisition_Line_Grades', 'U') AND name = 'resources') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisitions.funding_type' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisitions', 'U') AND name = 'funding_type') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisitions.additional_budget_reason' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisitions', 'U') AND name = 'additional_budget_reason') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisition_Budget_Allocations.reserved_amount' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisition_Budget_Allocations', 'U') AND name = 'reserved_amount') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisition_Budget_Allocations.reserved_period_id' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisition_Budget_Allocations', 'U') AND name = 'reserved_period_id') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisition_Budget_Allocations.reserved_at' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisition_Budget_Allocations', 'U') AND name = 'reserved_at') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisition_Budget_Allocations.released_at' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisition_Budget_Allocations', 'U') AND name = 'released_at') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'IX_Budget_Transactions_Requisition' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID('budget.tbl_Budget_Transactions', 'U') AND name = 'IX_Budget_Transactions_Requisition') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisitions.budget_shortfall_amount' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisitions', 'U') AND name = 'budget_shortfall_amount') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisition_Budget_Allocations.allocation_source' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisition_Budget_Allocations', 'U') AND name = 'allocation_source') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisition_Budget_Allocations.allocated_by_user_id' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisition_Budget_Allocations', 'U') AND name = 'allocated_by_user_id') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'c' AS criterion, 'tbl_Requisition_Budget_Allocations.allocated_at' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('requisition.tbl_Requisition_Budget_Allocations', 'U') AND name = 'allocated_at') THEN 'PASS' ELSE 'FAIL' END AS result;

SELECT 'f' AS criterion, 'open period holds today' AS item, CASE WHEN EXISTS (
    SELECT 1
    FROM masters.tbl_Budget_Period bp
    JOIN masters.tbl_Fiscal_Year fy ON bp.fiscal_year_id = fy.fiscal_year_id
    WHERE fy.status = 'OPEN' AND bp.status = 'OPEN' AND bp.is_delete = 0
      AND CAST(SWITCHOFFSET(SYSDATETIMEOFFSET(), '+04:00') AS DATE) BETWEEN bp.start_date AND bp.end_date
) THEN 'PASS' ELSE 'FAIL' END AS result;

BEGIN TRY
    EXEC sys.sp_executesql N'SELECT ''d'' AS criterion, ''masters.tbl_Contract_Routes'' AS item, CASE WHEN COUNT(*) = 7 AND SUM(CASE WHEN route_code IN (''F'',''L'',''E'',''X'',''I'',''S'',''AI'') THEN 1 ELSE 0 END) = 7 THEN ''PASS'' ELSE ''FAIL'' END AS result, COUNT(*) AS actual, 7 AS expected FROM masters.tbl_Contract_Routes WHERE route_code NOT LIKE ''ZZ[_]E2E%'';';
END TRY
BEGIN CATCH
    SELECT 'd' AS criterion, 'masters.tbl_Contract_Routes' AS item, 'FAIL' AS result, ERROR_MESSAGE() AS detail;
END CATCH;

BEGIN TRY
    EXEC sys.sp_executesql N'SELECT ''d'' AS criterion, ''masters.tbl_Request_Work_Type'' AS item, CASE WHEN COUNT(*) = 4 THEN ''PASS'' ELSE ''FAIL'' END AS result, COUNT(*) AS actual, 4 AS expected FROM masters.tbl_Request_Work_Type WHERE work_type_code NOT LIKE ''ZZ[_]E2E%'';';
END TRY
BEGIN CATCH
    SELECT 'd' AS criterion, 'masters.tbl_Request_Work_Type' AS item, 'FAIL' AS result, ERROR_MESSAGE() AS detail;
END CATCH;

BEGIN TRY
    EXEC sys.sp_executesql N'SELECT ''d'' AS criterion, ''masters.tbl_Request_Speed'' AS item, CASE WHEN COUNT(*) = 4 THEN ''PASS'' ELSE ''FAIL'' END AS result, COUNT(*) AS actual, 4 AS expected FROM masters.tbl_Request_Speed WHERE speed_code NOT LIKE ''ZZ[_]E2E%'';';
END TRY
BEGIN CATCH
    SELECT 'd' AS criterion, 'masters.tbl_Request_Speed' AS item, 'FAIL' AS result, ERROR_MESSAGE() AS detail;
END CATCH;

BEGIN TRY
    EXEC sys.sp_executesql N'SELECT ''d'' AS criterion, ''masters.tbl_Request_Hours'' AS item, CASE WHEN COUNT(*) = 4 THEN ''PASS'' ELSE ''FAIL'' END AS result, COUNT(*) AS actual, 4 AS expected FROM masters.tbl_Request_Hours WHERE hours_code NOT LIKE ''ZZ[_]E2E%'';';
END TRY
BEGIN CATCH
    SELECT 'd' AS criterion, 'masters.tbl_Request_Hours' AS item, 'FAIL' AS result, ERROR_MESSAGE() AS detail;
END CATCH;

BEGIN TRY
    EXEC sys.sp_executesql N'SELECT ''d'' AS criterion, ''masters.tbl_Request_Situation'' AS item, CASE WHEN COUNT(*) = 6 THEN ''PASS'' ELSE ''FAIL'' END AS result, COUNT(*) AS actual, 6 AS expected FROM masters.tbl_Request_Situation WHERE situation_code NOT LIKE ''ZZ[_]E2E%'';';
END TRY
BEGIN CATCH
    SELECT 'd' AS criterion, 'masters.tbl_Request_Situation' AS item, 'FAIL' AS result, ERROR_MESSAGE() AS detail;
END CATCH;

BEGIN TRY
    EXEC sys.sp_executesql N'SELECT ''d'' AS criterion, ''masters.tbl_Request_Duration'' AS item, CASE WHEN COUNT(*) = 4 THEN ''PASS'' ELSE ''FAIL'' END AS result, COUNT(*) AS actual, 4 AS expected FROM masters.tbl_Request_Duration WHERE duration_code NOT LIKE ''ZZ[_]E2E%'';';
END TRY
BEGIN CATCH
    SELECT 'd' AS criterion, 'masters.tbl_Request_Duration' AS item, 'FAIL' AS result, ERROR_MESSAGE() AS detail;
END CATCH;

BEGIN TRY
    EXEC sys.sp_executesql N'SELECT ''d'' AS criterion, ''masters.tbl_Request_Cost_Basis'' AS item, CASE WHEN COUNT(*) = 3 THEN ''PASS'' ELSE ''FAIL'' END AS result, COUNT(*) AS actual, 3 AS expected FROM masters.tbl_Request_Cost_Basis WHERE cost_basis_code NOT LIKE ''ZZ[_]E2E%'';';
END TRY
BEGIN CATCH
    SELECT 'd' AS criterion, 'masters.tbl_Request_Cost_Basis' AS item, 'FAIL' AS result, ERROR_MESSAGE() AS detail;
END CATCH;

SELECT 'e' AS criterion, 'TR_Route_Choices_Append_Only' AS item, CASE WHEN EXISTS (SELECT 1 FROM sys.triggers WHERE parent_id = OBJECT_ID('requisition.tbl_Route_Choices', 'U') AND name = 'TR_Route_Choices_Append_Only' AND is_disabled = 0) THEN 'PASS' ELSE 'FAIL' END AS result;

BEGIN TRY
    IF EXISTS (SELECT 1 FROM sys.views WHERE object_id = OBJECT_ID('requisition.vw_Request_Brief', 'V'))
    BEGIN
        EXEC sys.sp_executesql N'SELECT TOP (0) * FROM requisition.vw_Request_Brief;';
        SELECT 'e' AS criterion, 'requisition.vw_Request_Brief' AS item, 'PASS' AS result;
    END
    ELSE
        SELECT 'e' AS criterion, 'requisition.vw_Request_Brief' AS item, 'FAIL' AS result, 'View missing' AS detail;
END TRY
BEGIN CATCH
    SELECT 'e' AS criterion, 'requisition.vw_Request_Brief' AS item, 'FAIL' AS result, ERROR_MESSAGE() AS detail;
END CATCH;

BEGIN TRY
    IF EXISTS (SELECT 1 FROM sys.views WHERE object_id = OBJECT_ID('requisition.vw_Route_Advice_Latest', 'V'))
    BEGIN
        EXEC sys.sp_executesql N'SELECT TOP (0) * FROM requisition.vw_Route_Advice_Latest;';
        SELECT 'e' AS criterion, 'requisition.vw_Route_Advice_Latest' AS item, 'PASS' AS result;
    END
    ELSE
        SELECT 'e' AS criterion, 'requisition.vw_Route_Advice_Latest' AS item, 'FAIL' AS result, 'View missing' AS detail;
END TRY
BEGIN CATCH
    SELECT 'e' AS criterion, 'requisition.vw_Route_Advice_Latest' AS item, 'FAIL' AS result, ERROR_MESSAGE() AS detail;
END CATCH;

BEGIN TRY
    IF EXISTS (SELECT 1 FROM sys.views WHERE object_id = OBJECT_ID('requisition.vw_Route_Overrides', 'V'))
    BEGIN
        EXEC sys.sp_executesql N'SELECT TOP (0) * FROM requisition.vw_Route_Overrides;';
        SELECT 'e' AS criterion, 'requisition.vw_Route_Overrides' AS item, 'PASS' AS result;
    END
    ELSE
        SELECT 'e' AS criterion, 'requisition.vw_Route_Overrides' AS item, 'FAIL' AS result, 'View missing' AS detail;
END TRY
BEGIN CATCH
    SELECT 'e' AS criterion, 'requisition.vw_Route_Overrides' AS item, 'FAIL' AS result, ERROR_MESSAGE() AS detail;
END CATCH;

SELECT 'd' AS criterion, 'request master fixture rows' AS item, 'INFO' AS result,
       CONCAT('count=', (SELECT COUNT(*) FROM masters.tbl_Request_Work_Type WHERE work_type_code LIKE 'ZZ[_]E2E%')
         + (SELECT COUNT(*) FROM masters.tbl_Request_Speed WHERE speed_code LIKE 'ZZ[_]E2E%')
         + (SELECT COUNT(*) FROM masters.tbl_Request_Hours WHERE hours_code LIKE 'ZZ[_]E2E%')
         + (SELECT COUNT(*) FROM masters.tbl_Request_Situation WHERE situation_code LIKE 'ZZ[_]E2E%')
         + (SELECT COUNT(*) FROM masters.tbl_Request_Duration WHERE duration_code LIKE 'ZZ[_]E2E%')
         + (SELECT COUNT(*) FROM masters.tbl_Request_Cost_Basis WHERE cost_basis_code LIKE 'ZZ[_]E2E%')
         + (SELECT COUNT(*) FROM masters.tbl_Contract_Routes WHERE route_code LIKE 'ZZ[_]E2E%')) AS detail;

SELECT 'd' AS criterion, 'active designations (minimum 1)' AS item,
       CASE WHEN COUNT(*) >= 1 THEN 'PASS' ELSE 'FAIL' END AS result,
       CONCAT('count=', COUNT(*)) AS detail
FROM masters.tbl_Designation WHERE LOWER(is_active) = 'true' AND is_deleted = 0;

SELECT 'd' AS criterion, 'active grade categories (minimum 1)' AS item,
       CASE WHEN COUNT(*) >= 1 THEN 'PASS' ELSE 'FAIL' END AS result,
       CONCAT('count=', COUNT(*)) AS detail
FROM masters.tbl_Grade_Category WHERE LOWER(is_active) = 'true' AND is_deleted = 0;

SELECT 'd' AS criterion, 'active deployment models (minimum 1)' AS item,
       CASE WHEN COUNT(*) >= 1 THEN 'PASS' ELSE 'FAIL' END AS result,
       CONCAT('count=', COUNT(*)) AS detail
FROM masters.tbl_Deployment_Model WHERE LOWER(is_active) = 'true' AND is_deleted = 0;
