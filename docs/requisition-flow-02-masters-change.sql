/* =====================================================================
   Requisition flow v2: change to separate masters (run after part 1)
   Database : DIEZ-BUILD-DB (development)
   Needs    : requisition-flow-01-tables.sql has been run.
   Source   : REQUISITION-FLOW-V2-SPEC.md, revision of 12 Nov 2026 (section 8)

   WHY
     Part 1 created one generic pair of tables for the wizard questions
     (Request_Factors, Request_Factor_Options), a table of answers
     (Requisition_Factor_Values) and a table of cost bands per level
     (Request_Level_Bands). The decision of 12 Nov is that each question
     has its own master, and that role, level and location use the masters
     that already exist:
         Role / task      masters.tbl_Designation      (existing)
         Level            masters.tbl_Grade_Category   (existing)
         Location         masters.tbl_Deployment_Model (existing)
         Area (optional)  masters.tbl_Job_Family       (existing)
         Type of work     masters.tbl_Request_Work_Type   NEW
         Speed            masters.tbl_Request_Speed       NEW
         Working hours    masters.tbl_Request_Hours       NEW
         Situation        masters.tbl_Request_Situation   NEW
         How long         masters.tbl_Request_Duration    NEW
         Cost             masters.tbl_Request_Cost_Basis  NEW
     Cost estimates come from the grade combination the old flow already
     used (grade.tbl_Grade_Benifit: designation + category + deployment,
     with the salary range on masters.tbl_Grades), so the level-band table
     is not needed.

   WHAT IT DOES (one transaction, nothing is changed if anything fails)
     1. Drops the old view requisition.vw_Request_Brief if the old answers
        table is still there (part 3 creates the view again in its new form).
     2. Drops 4 tables of part 1, but ONLY if they are empty:
          requisition.tbl_Requisition_Factor_Values
          masters.tbl_Request_Level_Bands
          masters.tbl_Request_Factor_Options
          masters.tbl_Request_Factors
     3. Creates the 6 new masters (empty; part 3 seeds them).
     4. Adds 6 columns to requisition.tbl_Requisition_Lines, all NULL, each
        with a foreign key to its master:
          work_type_code, speed_code, hours_code, situation_code,
          duration_code, cost_basis_code
     5. Adds the missing foreign key and filtered index on
        requisition.tbl_Requisition_Lines.job_family_id (the column exists;
        in the catalog of 9 Nov it has no foreign key).

   HOW TO RUN
     Take a dated copy of the database first. Run the whole file in one go.
     There is no GO. Safe to run again: every step checks first, and a
     second run prints a message and changes nothing.

   IF YOU ALREADY RAN THE OLD PART 2 (requisition-flow-02-seed-views.sql,
   which no longer exists): the four tables above then hold its seed rows
   and this script stops with error 55502. If, and only if, they hold
   nothing but those seed rows, clear them in this order and run again:
        DELETE FROM requisition.tbl_Requisition_Factor_Values;
        DELETE FROM masters.tbl_Request_Level_Bands;
        DELETE FROM masters.tbl_Request_Factor_Options;
        DELETE FROM masters.tbl_Request_Factors;
   Do not delete rows of a request that a person has really filled in.

   ERROR NUMBERS
     55501 a table this script depends on is missing (names are listed)
     55502 a table to be dropped is not empty (names and row counts listed)
     55503 something else depends on a table to be dropped (names listed)
     55504 count check after the change failed
   ===================================================================== */

SET NOCOUNT ON;
SET XACT_ABORT ON;

/* ---------------------------------------------------------------------
   0. Preflight. Nothing is changed until all of this passes.
   --------------------------------------------------------------------- */
DECLARE @msg NVARCHAR(2000);

DECLARE @need TABLE (obj NVARCHAR(128) NOT NULL);
INSERT INTO @need (obj) VALUES
    (N'requisition.tbl_Requisitions'),
    (N'requisition.tbl_Requisition_Lines'),
    (N'requisition.tbl_Route_Advice'),
    (N'requisition.tbl_Route_Choices'),
    (N'masters.tbl_Contract_Routes'),
    (N'masters.tbl_Designation'),
    (N'masters.tbl_Grade_Category'),
    (N'masters.tbl_Deployment_Model'),
    (N'masters.tbl_Grades'),
    (N'masters.tbl_Job_Family'),
    (N'grade.tbl_Grade_Benifit');

DECLARE @missing NVARCHAR(1000) =
    (SELECT STRING_AGG(n.obj, N', ') FROM @need n WHERE OBJECT_ID(n.obj, N'U') IS NULL);

IF @missing IS NOT NULL
BEGIN
    SET @msg = N'Missing in database ' + DB_NAME() + N': ' + @missing + N'. '
        + N'Run requisition-flow-01-tables.sql first if a requisition-flow table is listed. The database should be DIEZ-BUILD-DB.';
    THROW 55501, @msg, 1;
END;

-- The four part-1 tables this script removes, in the order they must be dropped.
DECLARE @old TABLE (seq INT NOT NULL, obj NVARCHAR(128) NOT NULL);
INSERT INTO @old (seq, obj) VALUES
    (1, N'requisition.tbl_Requisition_Factor_Values'),
    (2, N'masters.tbl_Request_Level_Bands'),
    (3, N'masters.tbl_Request_Factor_Options'),
    (4, N'masters.tbl_Request_Factors');

DECLARE @new_masters TABLE (obj NVARCHAR(128) NOT NULL);
INSERT INTO @new_masters (obj) VALUES
    (N'masters.tbl_Request_Work_Type'),
    (N'masters.tbl_Request_Speed'),
    (N'masters.tbl_Request_Hours'),
    (N'masters.tbl_Request_Situation'),
    (N'masters.tbl_Request_Duration'),
    (N'masters.tbl_Request_Cost_Basis');

DECLARE @new_cols TABLE (col NVARCHAR(128) NOT NULL);
INSERT INTO @new_cols (col) VALUES
    (N'work_type_code'), (N'speed_code'), (N'hours_code'),
    (N'situation_code'), (N'duration_code'), (N'cost_basis_code');

DECLARE @jf_fk BIT =
    CASE WHEN EXISTS (SELECT 1
                        FROM sys.foreign_key_columns fkc
                       WHERE fkc.parent_object_id = OBJECT_ID(N'requisition.tbl_Requisition_Lines')
                         AND fkc.parent_column_id = COLUMNPROPERTY(OBJECT_ID(N'requisition.tbl_Requisition_Lines'), N'job_family_id', 'ColumnId'))
         THEN 1 ELSE 0 END;
DECLARE @jf_ix BIT =
    CASE WHEN EXISTS (SELECT 1 FROM sys.indexes
                       WHERE object_id = OBJECT_ID(N'requisition.tbl_Requisition_Lines')
                         AND name = N'IX_Requisition_Lines_Job_Family')
         THEN 1 ELSE 0 END;
DECLARE @jf_col BIT = CASE WHEN COL_LENGTH(N'requisition.tbl_Requisition_Lines', N'job_family_id') IS NOT NULL THEN 1 ELSE 0 END;

-- Already applied: say so and stop.
DECLARE @new_pre INT = (SELECT COUNT(*) FROM @new_masters m WHERE OBJECT_ID(m.obj, N'U') IS NOT NULL);
DECLARE @col_pre INT = (SELECT COUNT(*) FROM @new_cols c WHERE COL_LENGTH(N'requisition.tbl_Requisition_Lines', c.col) IS NOT NULL);
DECLARE @old_pre INT = (SELECT COUNT(*) FROM @old o WHERE OBJECT_ID(o.obj, N'U') IS NOT NULL);

IF @new_pre = 6 AND @col_pre = 6 AND @old_pre = 0 AND (@jf_col = 0 OR (@jf_fk = 1 AND @jf_ix = 1))
BEGIN
    PRINT N'The masters change is already applied. Nothing to do.';
    RETURN;
END;

-- The tables to be dropped must be empty.
DECLARE @sql NVARCHAR(MAX), @cnt BIGINT, @obj NVARCHAR(128), @nonempty NVARCHAR(1000) = N'';
DECLARE c_old CURSOR LOCAL FAST_FORWARD FOR SELECT obj FROM @old ORDER BY seq;
OPEN c_old;
FETCH NEXT FROM c_old INTO @obj;
WHILE @@FETCH_STATUS = 0
BEGIN
    IF OBJECT_ID(@obj, N'U') IS NOT NULL
    BEGIN
        SET @sql = N'SELECT @n = COUNT_BIG(*) FROM ' + @obj;
        EXEC sys.sp_executesql @sql, N'@n BIGINT OUTPUT', @n = @cnt OUTPUT;
        IF @cnt > 0
            SET @nonempty = @nonempty + @obj + N' (' + CAST(@cnt AS NVARCHAR(20)) + N' rows) ';
    END;
    FETCH NEXT FROM c_old INTO @obj;
END;
CLOSE c_old;
DEALLOCATE c_old;

IF LEN(@nonempty) > 0
BEGIN
    SET @msg = N'Not empty, so not dropped: ' + RTRIM(@nonempty)
        + N'. Nothing was changed. If these are only the seed rows of the old part 2, see the note in the header of this file.';
    THROW 55502, @msg, 1;
END;

-- Nothing else may depend on them (other tables with a foreign key, views, procedures).
DECLARE @deps NVARCHAR(1000) =
    (SELECT STRING_AGG(x.name, N', ')
       FROM (SELECT DISTINCT OBJECT_SCHEMA_NAME(fk.parent_object_id) + N'.' + OBJECT_NAME(fk.parent_object_id) AS name
               FROM sys.foreign_keys fk
              WHERE fk.referenced_object_id IN (SELECT OBJECT_ID(o.obj) FROM @old o WHERE OBJECT_ID(o.obj, N'U') IS NOT NULL)
                AND fk.parent_object_id NOT IN (SELECT OBJECT_ID(o.obj) FROM @old o WHERE OBJECT_ID(o.obj, N'U') IS NOT NULL)
             UNION
             SELECT DISTINCT OBJECT_SCHEMA_NAME(d.referencing_id) + N'.' + OBJECT_NAME(d.referencing_id)
               FROM sys.sql_expression_dependencies d
              WHERE d.referenced_id IN (SELECT OBJECT_ID(o.obj) FROM @old o WHERE OBJECT_ID(o.obj, N'U') IS NOT NULL)
                AND d.referencing_id NOT IN (SELECT OBJECT_ID(o.obj) FROM @old o WHERE OBJECT_ID(o.obj, N'U') IS NOT NULL)
                AND OBJECT_NAME(d.referencing_id) <> N'vw_Request_Brief') x);

IF @deps IS NOT NULL
BEGIN
    SET @msg = N'Something else depends on the tables to be dropped: ' + @deps + N'. Nothing was changed.';
    THROW 55503, @msg, 1;
END;

/* ---------------------------------------------------------------------
   1. Change everything in one transaction. Any error rolls it all back.
   --------------------------------------------------------------------- */
BEGIN TRAN;

-- 1a. Remove the old view (only while the old answers table exists, so a view
--     built later by part 3 is never dropped by a second run) and the four
--     obsolete tables (empty, checked above).
IF OBJECT_ID(N'requisition.tbl_Requisition_Factor_Values', N'U') IS NOT NULL
    DROP VIEW IF EXISTS requisition.vw_Request_Brief;
DROP TABLE IF EXISTS requisition.tbl_Requisition_Factor_Values;
DROP TABLE IF EXISTS masters.tbl_Request_Level_Bands;
DROP TABLE IF EXISTS masters.tbl_Request_Factor_Options;
DROP TABLE IF EXISTS masters.tbl_Request_Factors;

/*  1b. The six masters. Same shape: a text code as key, a name, an optional
        hint, the words the brief reader looks for (keywords, separated by |),
        a display order and an active flag. HR or Flexible Workforce edits the
        rows with UPDATE or INSERT; the application never writes to them.
   ---------------------------------------------------------------------- */

-- Type of work (the "brain" of the job)
IF OBJECT_ID(N'masters.tbl_Request_Work_Type', N'U') IS NULL
BEGIN
    CREATE TABLE masters.tbl_Request_Work_Type (
        work_type_code   VARCHAR(20)   NOT NULL,
        work_type_name   NVARCHAR(80)  NOT NULL,
        hint             NVARCHAR(200) NULL,
        keywords         NVARCHAR(400) NULL,
        display_order    TINYINT       NOT NULL
          CONSTRAINT DF_Request_Work_Type_display_order DEFAULT (0),
        is_active        BIT           NOT NULL
          CONSTRAINT DF_Request_Work_Type_is_active DEFAULT (1),
        created_at       DATETIME2(3)  NOT NULL
          CONSTRAINT DF_Request_Work_Type_created_at DEFAULT (SYSUTCDATETIME()),
        modified_at      DATETIME2(3)  NULL,
        CONSTRAINT PK_Request_Work_Type PRIMARY KEY CLUSTERED (work_type_code),
        CONSTRAINT UQ_Request_Work_Type_Name UNIQUE (work_type_name)
    );
END;

-- Speed: how soon someone is needed
IF OBJECT_ID(N'masters.tbl_Request_Speed', N'U') IS NULL
BEGIN
    CREATE TABLE masters.tbl_Request_Speed (
        speed_code       VARCHAR(20)   NOT NULL,
        speed_name       NVARCHAR(80)  NOT NULL,
        hint             NVARCHAR(200) NULL,
        keywords         NVARCHAR(400) NULL,
        display_order    TINYINT       NOT NULL
          CONSTRAINT DF_Request_Speed_display_order DEFAULT (0),
        is_active        BIT           NOT NULL
          CONSTRAINT DF_Request_Speed_is_active DEFAULT (1),
        created_at       DATETIME2(3)  NOT NULL
          CONSTRAINT DF_Request_Speed_created_at DEFAULT (SYSUTCDATETIME()),
        modified_at      DATETIME2(3)  NULL,
        CONSTRAINT PK_Request_Speed PRIMARY KEY CLUSTERED (speed_code),
        CONSTRAINT UQ_Request_Speed_Name UNIQUE (speed_name)
    );
END;

-- Working hours: the working pattern
IF OBJECT_ID(N'masters.tbl_Request_Hours', N'U') IS NULL
BEGIN
    CREATE TABLE masters.tbl_Request_Hours (
        hours_code       VARCHAR(20)   NOT NULL,
        hours_name       NVARCHAR(80)  NOT NULL,
        hint             NVARCHAR(200) NULL,
        keywords         NVARCHAR(400) NULL,
        display_order    TINYINT       NOT NULL
          CONSTRAINT DF_Request_Hours_display_order DEFAULT (0),
        is_active        BIT           NOT NULL
          CONSTRAINT DF_Request_Hours_is_active DEFAULT (1),
        created_at       DATETIME2(3)  NOT NULL
          CONSTRAINT DF_Request_Hours_created_at DEFAULT (SYSUTCDATETIME()),
        modified_at      DATETIME2(3)  NULL,
        CONSTRAINT PK_Request_Hours PRIMARY KEY CLUSTERED (hours_code),
        CONSTRAINT UQ_Request_Hours_Name UNIQUE (hours_name)
    );
END;

-- Situation: why the work is needed (ongoing, project, surge, cover ...)
IF OBJECT_ID(N'masters.tbl_Request_Situation', N'U') IS NULL
BEGIN
    CREATE TABLE masters.tbl_Request_Situation (
        situation_code   VARCHAR(20)   NOT NULL,
        situation_name   NVARCHAR(80)  NOT NULL,
        hint             NVARCHAR(200) NULL,
        keywords         NVARCHAR(400) NULL,
        display_order    TINYINT       NOT NULL
          CONSTRAINT DF_Request_Situation_display_order DEFAULT (0),
        is_active        BIT           NOT NULL
          CONSTRAINT DF_Request_Situation_is_active DEFAULT (1),
        created_at       DATETIME2(3)  NOT NULL
          CONSTRAINT DF_Request_Situation_created_at DEFAULT (SYSUTCDATETIME()),
        modified_at      DATETIME2(3)  NULL,
        CONSTRAINT PK_Request_Situation PRIMARY KEY CLUSTERED (situation_code),
        CONSTRAINT UQ_Request_Situation_Name UNIQUE (situation_name)
    );
END;

-- Duration: how long it is needed. planning_months is the number of months
-- the cost estimate uses (the upper end of the band).
IF OBJECT_ID(N'masters.tbl_Request_Duration', N'U') IS NULL
BEGIN
    CREATE TABLE masters.tbl_Request_Duration (
        duration_code    VARCHAR(20)   NOT NULL,
        duration_name    NVARCHAR(80)  NOT NULL,
        hint             NVARCHAR(200) NULL,
        keywords         NVARCHAR(400) NULL,
        planning_months  SMALLINT      NOT NULL,
        display_order    TINYINT       NOT NULL
          CONSTRAINT DF_Request_Duration_display_order DEFAULT (0),
        is_active        BIT           NOT NULL
          CONSTRAINT DF_Request_Duration_is_active DEFAULT (1),
        created_at       DATETIME2(3)  NOT NULL
          CONSTRAINT DF_Request_Duration_created_at DEFAULT (SYSUTCDATETIME()),
        modified_at      DATETIME2(3)  NULL,
        CONSTRAINT PK_Request_Duration PRIMARY KEY CLUSTERED (duration_code),
        CONSTRAINT UQ_Request_Duration_Name UNIQUE (duration_name),
        CONSTRAINT CK_Request_Duration_Months CHECK (planning_months BETWEEN 1 AND 120)
    );
END;

-- Cost basis: the budget the manager has in mind. funding_hint is only a
-- hint to the advisor (CAPEX, OPEX or none); the chosen route decides the budget.
IF OBJECT_ID(N'masters.tbl_Request_Cost_Basis', N'U') IS NULL
BEGIN
    CREATE TABLE masters.tbl_Request_Cost_Basis (
        cost_basis_code  VARCHAR(20)   NOT NULL,
        cost_basis_name  NVARCHAR(80)  NOT NULL,
        hint             NVARCHAR(200) NULL,
        keywords         NVARCHAR(400) NULL,
        funding_hint     VARCHAR(5)    NULL,
        display_order    TINYINT       NOT NULL
          CONSTRAINT DF_Request_Cost_Basis_display_order DEFAULT (0),
        is_active        BIT           NOT NULL
          CONSTRAINT DF_Request_Cost_Basis_is_active DEFAULT (1),
        created_at       DATETIME2(3)  NOT NULL
          CONSTRAINT DF_Request_Cost_Basis_created_at DEFAULT (SYSUTCDATETIME()),
        modified_at      DATETIME2(3)  NULL,
        CONSTRAINT PK_Request_Cost_Basis PRIMARY KEY CLUSTERED (cost_basis_code),
        CONSTRAINT UQ_Request_Cost_Basis_Name UNIQUE (cost_basis_name),
        CONSTRAINT CK_Request_Cost_Basis_Funding CHECK (funding_hint IS NULL OR funding_hint IN ('CAPEX', 'OPEX'))
    );
END;

/*  1c. Six columns on the requisition line (one request has one line in this
        release). The role, level, location and area use the columns the line
        already has: designation_id, category_id, deployment_id, job_family_id.
   ---------------------------------------------------------------------- */
IF COL_LENGTH(N'requisition.tbl_Requisition_Lines', N'work_type_code') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisition_Lines ADD work_type_code VARCHAR(20) NULL');
IF COL_LENGTH(N'requisition.tbl_Requisition_Lines', N'speed_code') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisition_Lines ADD speed_code VARCHAR(20) NULL');
IF COL_LENGTH(N'requisition.tbl_Requisition_Lines', N'hours_code') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisition_Lines ADD hours_code VARCHAR(20) NULL');
IF COL_LENGTH(N'requisition.tbl_Requisition_Lines', N'situation_code') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisition_Lines ADD situation_code VARCHAR(20) NULL');
IF COL_LENGTH(N'requisition.tbl_Requisition_Lines', N'duration_code') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisition_Lines ADD duration_code VARCHAR(20) NULL');
IF COL_LENGTH(N'requisition.tbl_Requisition_Lines', N'cost_basis_code') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisition_Lines ADD cost_basis_code VARCHAR(20) NULL');

IF OBJECT_ID(N'requisition.FK_Requisition_Lines_Work_Type', N'F') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisition_Lines ADD CONSTRAINT FK_Requisition_Lines_Work_Type
            FOREIGN KEY (work_type_code) REFERENCES masters.tbl_Request_Work_Type (work_type_code)');
IF OBJECT_ID(N'requisition.FK_Requisition_Lines_Speed', N'F') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisition_Lines ADD CONSTRAINT FK_Requisition_Lines_Speed
            FOREIGN KEY (speed_code) REFERENCES masters.tbl_Request_Speed (speed_code)');
IF OBJECT_ID(N'requisition.FK_Requisition_Lines_Hours', N'F') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisition_Lines ADD CONSTRAINT FK_Requisition_Lines_Hours
            FOREIGN KEY (hours_code) REFERENCES masters.tbl_Request_Hours (hours_code)');
IF OBJECT_ID(N'requisition.FK_Requisition_Lines_Situation', N'F') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisition_Lines ADD CONSTRAINT FK_Requisition_Lines_Situation
            FOREIGN KEY (situation_code) REFERENCES masters.tbl_Request_Situation (situation_code)');
IF OBJECT_ID(N'requisition.FK_Requisition_Lines_Duration', N'F') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisition_Lines ADD CONSTRAINT FK_Requisition_Lines_Duration
            FOREIGN KEY (duration_code) REFERENCES masters.tbl_Request_Duration (duration_code)');
IF OBJECT_ID(N'requisition.FK_Requisition_Lines_Cost_Basis', N'F') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisition_Lines ADD CONSTRAINT FK_Requisition_Lines_Cost_Basis
            FOREIGN KEY (cost_basis_code) REFERENCES masters.tbl_Request_Cost_Basis (cost_basis_code)');

/*  1d. job_family_id exists on the line but has no foreign key. Add it (and
        the filtered index) if no foreign key covers the column yet. Lines are
        empty after the clean start; a stray value would stop this script.
   ---------------------------------------------------------------------- */
IF @jf_col = 1 AND @jf_fk = 0
    EXEC (N'ALTER TABLE requisition.tbl_Requisition_Lines ADD CONSTRAINT FK_Requisition_Lines_Job_Family
            FOREIGN KEY (job_family_id) REFERENCES masters.tbl_Job_Family (job_family_id)');
IF @jf_col = 1 AND @jf_ix = 0
    EXEC (N'CREATE NONCLUSTERED INDEX IX_Requisition_Lines_Job_Family
            ON requisition.tbl_Requisition_Lines (job_family_id) WHERE job_family_id IS NOT NULL');

/* ---------------------------------------------------------------------
   2. Check the result before committing.
   --------------------------------------------------------------------- */
DECLARE @new_now INT = (SELECT COUNT(*) FROM @new_masters m WHERE OBJECT_ID(m.obj, N'U') IS NOT NULL);
DECLARE @col_now INT = (SELECT COUNT(*) FROM @new_cols c WHERE COL_LENGTH(N'requisition.tbl_Requisition_Lines', c.col) IS NOT NULL);
DECLARE @old_now INT = (SELECT COUNT(*) FROM @old o WHERE OBJECT_ID(o.obj, N'U') IS NOT NULL);
DECLARE @fk_now  INT = (SELECT COUNT(*) FROM sys.foreign_keys
                         WHERE parent_object_id = OBJECT_ID(N'requisition.tbl_Requisition_Lines')
                           AND name IN (N'FK_Requisition_Lines_Work_Type', N'FK_Requisition_Lines_Speed', N'FK_Requisition_Lines_Hours',
                                        N'FK_Requisition_Lines_Situation', N'FK_Requisition_Lines_Duration', N'FK_Requisition_Lines_Cost_Basis'));

IF @new_now <> 6 OR @col_now <> 6 OR @old_now <> 0 OR @fk_now <> 6
BEGIN
    SET @msg = N'Count check failed: masters ' + CAST(@new_now AS NVARCHAR(10)) + N' of 6, columns ' + CAST(@col_now AS NVARCHAR(10))
        + N' of 6, foreign keys ' + CAST(@fk_now AS NVARCHAR(10)) + N' of 6, old tables left ' + CAST(@old_now AS NVARCHAR(10)) + N' of 0. Rolled back.';
    THROW 55504, @msg, 1;
END;

COMMIT TRAN;

PRINT N'Masters change applied: 4 tables dropped, 6 masters created, 6 columns added to requisition lines. Run requisition-flow-03-seed-views.sql next.';

/* ---------------------------------------------------------------------
   3. Result sets
   --------------------------------------------------------------------- */
SELECT SCHEMA_NAME(t.schema_id) + N'.' + t.name AS new_master,
       (SELECT COUNT(*) FROM sys.columns c WHERE c.object_id = t.object_id) AS columns_count
FROM sys.tables t
WHERE t.name IN (N'tbl_Request_Work_Type', N'tbl_Request_Speed', N'tbl_Request_Hours',
                 N'tbl_Request_Situation', N'tbl_Request_Duration', N'tbl_Request_Cost_Basis')
ORDER BY t.name;

SELECT c.name AS new_line_column, TYPE_NAME(c.user_type_id) AS data_type, c.max_length, c.is_nullable
FROM sys.columns c
WHERE c.object_id = OBJECT_ID(N'requisition.tbl_Requisition_Lines')
  AND c.name IN (N'work_type_code', N'speed_code', N'hours_code', N'situation_code', N'duration_code', N'cost_basis_code')
ORDER BY c.name;

SELECT fk.name AS foreign_key_on_lines, OBJECT_SCHEMA_NAME(fk.referenced_object_id) + N'.' + OBJECT_NAME(fk.referenced_object_id) AS points_to
FROM sys.foreign_keys fk
WHERE fk.parent_object_id = OBJECT_ID(N'requisition.tbl_Requisition_Lines')
ORDER BY fk.name;
