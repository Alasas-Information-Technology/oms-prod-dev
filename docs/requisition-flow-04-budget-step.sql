/* =====================================================================
   Requisition flow: Budget step (run after files 01, 02 and 03)
   Database : DIEZ-BUILD-DB (development)
   Source   : REQUISITION-FLOW-V2-SPEC.md, revision 2 of 16 Nov 2026 (section 15)

   STATUS: written on 16 Nov 2026. NOT yet run on SQL Server by the author.

   WHY
     Step 7 of the wizard becomes "Budget". The requester picks grades with a
     number of people per grade, says where the money comes from (Budgeted,
     Unallocated or Unbudgeted) and picks one or more budget lines with an
     amount per line. On submit the amounts are reserved on those lines.

   WHAT IT DOES (one transaction, nothing is changed if anything fails)
     1. requisition.tbl_Requisition_Line_Grades
          + resources INT NULL (1 to 1000): people at this grade.
     2. requisition.tbl_Requisitions
          + funding_type VARCHAR(12) NULL: BUDGETED, UNALLOCATED, UNBUDGETED
          + additional_budget_reason NVARCHAR(1000) NULL (Unbudgeted only)
        The existing column funding_route is left alone.
     3. requisition.tbl_Requisition_Budget_Allocations
          + reserved_amount DECIMAL(18,2) NOT NULL DEFAULT 0 (0 or more)
          + reserved_period_id UNIQUEIDENTIFIER NULL -> masters.tbl_Budget_Period
          + reserved_at DATETIME2(3) NULL
          + released_at DATETIME2(3) NULL
     4. An index on budget.tbl_Budget_Transactions (requisition_id).
   Every new column is NULL or has a default, so existing rows and the older
   create flow are not affected. No table is dropped. No data is changed.

   HOW TO RUN
     Take a dated copy of the database first. Run the whole file in one go.
     There is no GO. Safe to run again: every step checks first.

   ERRORS
     55701  a table this file needs does not exist. Nothing was changed.
     55702  the final check failed. Nothing was changed.
   ===================================================================== */
SET NOCOUNT ON;
SET XACT_ABORT ON;

/* ---------- preflight ---------- */
DECLARE @missing NVARCHAR(400) = N'';
IF OBJECT_ID(N'requisition.tbl_Requisition_Line_Grades', N'U') IS NULL        SET @missing += N' requisition.tbl_Requisition_Line_Grades';
IF OBJECT_ID(N'requisition.tbl_Requisitions', N'U') IS NULL                   SET @missing += N' requisition.tbl_Requisitions';
IF OBJECT_ID(N'requisition.tbl_Requisition_Budget_Allocations', N'U') IS NULL SET @missing += N' requisition.tbl_Requisition_Budget_Allocations';
IF OBJECT_ID(N'budget.tbl_Budget_Transactions', N'U') IS NULL                 SET @missing += N' budget.tbl_Budget_Transactions';
IF OBJECT_ID(N'budget.tbl_Budget_Balance', N'U') IS NULL                      SET @missing += N' budget.tbl_Budget_Balance';
IF OBJECT_ID(N'masters.tbl_Budget_Period', N'U') IS NULL                      SET @missing += N' masters.tbl_Budget_Period';
IF @missing <> N''
BEGIN
    DECLARE @m1 NVARCHAR(600) = N'Missing table(s):' + @missing + N'. Nothing was changed.';
    THROW 55701, @m1, 1;
END;

BEGIN TRANSACTION;

/* ---------- 1. people per grade ---------- */
IF COL_LENGTH(N'requisition.tbl_Requisition_Line_Grades', N'resources') IS NULL
BEGIN
    ALTER TABLE requisition.tbl_Requisition_Line_Grades
        ADD resources INT NULL
            CONSTRAINT CK_Req_Line_Grades_Resources CHECK (resources IS NULL OR (resources >= 1 AND resources <= 1000));
    PRINT N'1. Added tbl_Requisition_Line_Grades.resources.';
END
ELSE PRINT N'1. tbl_Requisition_Line_Grades.resources already exists.';

/* ---------- 2. funding type on the request ---------- */
IF COL_LENGTH(N'requisition.tbl_Requisitions', N'funding_type') IS NULL
BEGIN
    ALTER TABLE requisition.tbl_Requisitions
        ADD funding_type VARCHAR(12) NULL
            CONSTRAINT CK_Requisitions_Funding_Type CHECK (funding_type IS NULL OR funding_type IN ('BUDGETED', 'UNALLOCATED', 'UNBUDGETED'));
    PRINT N'2a. Added tbl_Requisitions.funding_type.';
END
ELSE PRINT N'2a. tbl_Requisitions.funding_type already exists.';

IF COL_LENGTH(N'requisition.tbl_Requisitions', N'additional_budget_reason') IS NULL
BEGIN
    ALTER TABLE requisition.tbl_Requisitions
        ADD additional_budget_reason NVARCHAR(1000) NULL;
    PRINT N'2b. Added tbl_Requisitions.additional_budget_reason.';
END
ELSE PRINT N'2b. tbl_Requisitions.additional_budget_reason already exists.';

/* ---------- 3. reservation columns on the allocation ---------- */
IF COL_LENGTH(N'requisition.tbl_Requisition_Budget_Allocations', N'reserved_amount') IS NULL
BEGIN
    ALTER TABLE requisition.tbl_Requisition_Budget_Allocations
        ADD reserved_amount DECIMAL(18, 2) NOT NULL
            CONSTRAINT DF_Req_Budget_Allocations_Reserved DEFAULT (0)
            CONSTRAINT CK_Req_Budget_Allocations_Reserved CHECK (reserved_amount >= 0);
    PRINT N'3a. Added tbl_Requisition_Budget_Allocations.reserved_amount.';
END
ELSE PRINT N'3a. reserved_amount already exists.';

IF COL_LENGTH(N'requisition.tbl_Requisition_Budget_Allocations', N'reserved_period_id') IS NULL
BEGIN
    ALTER TABLE requisition.tbl_Requisition_Budget_Allocations
        ADD reserved_period_id UNIQUEIDENTIFIER NULL
            CONSTRAINT FK_Req_Budget_Allocations_Period REFERENCES masters.tbl_Budget_Period (period_id);
    PRINT N'3b. Added reserved_period_id.';
END
ELSE PRINT N'3b. reserved_period_id already exists.';

IF COL_LENGTH(N'requisition.tbl_Requisition_Budget_Allocations', N'reserved_at') IS NULL
BEGIN
    ALTER TABLE requisition.tbl_Requisition_Budget_Allocations ADD reserved_at DATETIME2(3) NULL;
    PRINT N'3c. Added reserved_at.';
END
ELSE PRINT N'3c. reserved_at already exists.';

IF COL_LENGTH(N'requisition.tbl_Requisition_Budget_Allocations', N'released_at') IS NULL
BEGIN
    ALTER TABLE requisition.tbl_Requisition_Budget_Allocations ADD released_at DATETIME2(3) NULL;
    PRINT N'3d. Added released_at.';
END
ELSE PRINT N'3d. released_at already exists.';

/* ---------- 4. index for the reservation ledger ---------- */
IF NOT EXISTS (SELECT 1 FROM sys.indexes
                WHERE object_id = OBJECT_ID(N'budget.tbl_Budget_Transactions')
                  AND name = N'IX_Budget_Transactions_Requisition')
BEGIN
    EXEC sys.sp_executesql N'CREATE INDEX IX_Budget_Transactions_Requisition
        ON budget.tbl_Budget_Transactions (requisition_id, budget_line_id)
        WHERE requisition_id IS NOT NULL;';
    PRINT N'4. Created IX_Budget_Transactions_Requisition.';
END
ELSE PRINT N'4. IX_Budget_Transactions_Requisition already exists.';

/* ---------- final check ---------- */
DECLARE @ok INT =
      CASE WHEN COL_LENGTH(N'requisition.tbl_Requisition_Line_Grades', N'resources') IS NOT NULL THEN 1 ELSE 0 END
    + CASE WHEN COL_LENGTH(N'requisition.tbl_Requisitions', N'funding_type') IS NOT NULL THEN 1 ELSE 0 END
    + CASE WHEN COL_LENGTH(N'requisition.tbl_Requisitions', N'additional_budget_reason') IS NOT NULL THEN 1 ELSE 0 END
    + CASE WHEN COL_LENGTH(N'requisition.tbl_Requisition_Budget_Allocations', N'reserved_amount') IS NOT NULL THEN 1 ELSE 0 END
    + CASE WHEN COL_LENGTH(N'requisition.tbl_Requisition_Budget_Allocations', N'reserved_period_id') IS NOT NULL THEN 1 ELSE 0 END
    + CASE WHEN COL_LENGTH(N'requisition.tbl_Requisition_Budget_Allocations', N'reserved_at') IS NOT NULL THEN 1 ELSE 0 END
    + CASE WHEN COL_LENGTH(N'requisition.tbl_Requisition_Budget_Allocations', N'released_at') IS NOT NULL THEN 1 ELSE 0 END
    + CASE WHEN EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'budget.tbl_Budget_Transactions') AND name = N'IX_Budget_Transactions_Requisition') THEN 1 ELSE 0 END;

IF @ok <> 8
BEGIN
    ROLLBACK TRANSACTION;
    THROW 55702, N'Final check failed: not all 7 columns and the index are present. Nothing was changed.', 1;
END;

COMMIT TRANSACTION;
PRINT N'Done. 7 columns and 1 index are in place.';

SELECT 'tbl_Requisition_Line_Grades.resources' AS item, COL_LENGTH(N'requisition.tbl_Requisition_Line_Grades', N'resources') AS col_length
UNION ALL SELECT 'tbl_Requisitions.funding_type', COL_LENGTH(N'requisition.tbl_Requisitions', N'funding_type')
UNION ALL SELECT 'tbl_Requisitions.additional_budget_reason', COL_LENGTH(N'requisition.tbl_Requisitions', N'additional_budget_reason')
UNION ALL SELECT 'Allocations.reserved_amount', COL_LENGTH(N'requisition.tbl_Requisition_Budget_Allocations', N'reserved_amount')
UNION ALL SELECT 'Allocations.reserved_period_id', COL_LENGTH(N'requisition.tbl_Requisition_Budget_Allocations', N'reserved_period_id')
UNION ALL SELECT 'Allocations.reserved_at', COL_LENGTH(N'requisition.tbl_Requisition_Budget_Allocations', N'reserved_at')
UNION ALL SELECT 'Allocations.released_at', COL_LENGTH(N'requisition.tbl_Requisition_Budget_Allocations', N'released_at');
