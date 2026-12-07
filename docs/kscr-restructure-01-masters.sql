/* =====================================================================
   KSCR restructure, file 1: the whiteboard changes of 4 Dec 2026
   Database : DIEZ-BUILD-DB (development)
   Decision : KSCR-RESTRUCTURE-4-DEC.md
   Checked against the table catalog of 4 Dec 2026.

   STATUS: written on 4 Dec 2026. NOT yet run on SQL Server by the author.
   4 Dec, 15:50: fixed error 8116 (STRING_AGG with varchar codes and a
   Unicode separator). The failed run committed nothing.
   Run this BEFORE selection-engine-01 and -02 (version 3), which build on it.

   WHAT IT DOES (exactly the board)
     1. masters.tbl_Job_Family      + org_unit_id     (FK masters.tbl_Org_Unit:
                                                       the department or section;
                                                       one unit -> many families)
                                    + job_description (the standard JD)
     2. grade.tbl_Grade_Benifit     + profile_code    (unique when filled)
                                    + profile_name
        The grade benefit row is now the job profile.
     3. Attributes removed: masters.tbl_Attributes,
        masters.tbl_Attribute_Category_Map, masters.tbl_Attribute_Job_Family_Map,
        selection.tbl_Profile_Attributes, selection.tbl_Candidate_Evaluation_Scores
        are dropped IF they exist and are empty (none exists in the catalog of
        4 Dec). masters.tbl_Attribute_Pillars is kept as it is.
     4. NEW masters.tbl_Pillar_Weights  (salary_grade_id, pillar_code,
        weight_pct, min_passing_score): the weight of each pillar per job profile.
        Edited in place through masters.usp_Save_Pillar_Weights (one row per
        pillar, total 100, reason required); every change is kept in the
        append-only masters.tbl_Pillar_Weights_History.
     5. NEW grade.tbl_Grade_Family  (salary_grade_id, job_family_id): which job
        families a job profile serves.

     Data: org_unit_id is filled from masters.tbl_Org_Unit_Job_Family where a
     family is mapped to exactly one unit. Nothing else is changed.
     Not seeded: profile codes and names, weights, grade-to-family links.
     They are HR decisions.

   HOW TO RUN
     Take a dated copy of the database first. Run the whole file in one go.
     No GO, one transaction. Safe to run again.

   ERRORS
     55401 a table it needs is missing; 55402 an attribute table holds data;
     55403 final check failed; 55405 history rows are append-only;
     55406 weights changed outside the procedure;
     55411 to 55417 masters.usp_Save_Pillar_Weights checks.
   ===================================================================== */

SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @msg NVARCHAR(2000), @sql NVARCHAR(MAX), @s SYSNAME, @t SYSNAME, @n BIGINT, @full NVARCHAR(2000) = N'';

/* ---------------------------------------------------------------------
   0. Preflight
   --------------------------------------------------------------------- */
IF OBJECT_ID(N'masters.tbl_Job_Family', N'U') IS NULL
   OR OBJECT_ID(N'grade.tbl_Grade_Benifit', N'U') IS NULL
   OR OBJECT_ID(N'masters.tbl_Attribute_Pillars', N'U') IS NULL
   OR OBJECT_ID(N'masters.tbl_Org_Unit', N'U') IS NULL
   OR OBJECT_ID(N'auth.tbl_Users', N'U') IS NULL
    THROW 55401, N'masters.tbl_Job_Family, grade.tbl_Grade_Benifit, masters.tbl_Attribute_Pillars, masters.tbl_Org_Unit or auth.tbl_Users is missing. Check you are in DIEZ-BUILD-DB. Nothing was changed.', 1;

/* the attribute tables to remove: they must be empty */
DECLARE @attr TABLE (s SYSNAME, t SYSNAME);
INSERT INTO @attr VALUES
 ('selection','tbl_Candidate_Evaluation_Scores'), ('selection','tbl_Profile_Attributes'),
 ('masters','tbl_Attribute_Category_Map'), ('masters','tbl_Attribute_Job_Family_Map'), ('masters','tbl_Attributes');

DECLARE c_chk CURSOR LOCAL FAST_FORWARD FOR
    SELECT s, t FROM @attr WHERE OBJECT_ID(QUOTENAME(s)+N'.'+QUOTENAME(t), N'U') IS NOT NULL;
OPEN c_chk; FETCH NEXT FROM c_chk INTO @s, @t;
WHILE @@FETCH_STATUS = 0
BEGIN
    SET @sql = N'SELECT @n = COUNT_BIG(*) FROM ' + QUOTENAME(@s) + N'.' + QUOTENAME(@t);
    EXEC sys.sp_executesql @sql, N'@n BIGINT OUTPUT', @n = @n OUTPUT;
    IF @n > 0 SET @full += N' ' + @s + N'.' + @t + N' (' + CAST(@n AS NVARCHAR(20)) + N')';
    FETCH NEXT FROM c_chk INTO @s, @t;
END;
CLOSE c_chk; DEALLOCATE c_chk;
IF @full <> N''
BEGIN
    SET @msg = N'These attribute tables hold data, so they were not dropped:' + @full + N'. Nothing was changed. Send this message to the author.';
    THROW 55402, @msg, 1;
END;

BEGIN TRAN;

/* ---------------------------------------------------------------------
   1. Remove the attribute tables (empty, checked above)
   --------------------------------------------------------------------- */
DECLARE c_fk CURSOR LOCAL FAST_FORWARD FOR
    SELECT N'ALTER TABLE ' + QUOTENAME(SCHEMA_NAME(pt.schema_id)) + N'.' + QUOTENAME(pt.name) + N' DROP CONSTRAINT ' + QUOTENAME(fk.name)
    FROM sys.foreign_keys fk
    JOIN sys.tables pt ON pt.object_id = fk.parent_object_id
    JOIN sys.tables rt ON rt.object_id = fk.referenced_object_id
    WHERE EXISTS (SELECT 1 FROM @attr a WHERE (a.s = SCHEMA_NAME(pt.schema_id) AND a.t = pt.name)
                                           OR (a.s = SCHEMA_NAME(rt.schema_id) AND a.t = rt.name));
OPEN c_fk; FETCH NEXT FROM c_fk INTO @sql;
WHILE @@FETCH_STATUS = 0 BEGIN EXEC (@sql); FETCH NEXT FROM c_fk INTO @sql; END;
CLOSE c_fk; DEALLOCATE c_fk;

DECLARE c_drop CURSOR LOCAL FAST_FORWARD FOR
    SELECT N'DROP TABLE ' + QUOTENAME(s) + N'.' + QUOTENAME(t) FROM @attr
    WHERE OBJECT_ID(QUOTENAME(s)+N'.'+QUOTENAME(t), N'U') IS NOT NULL;
OPEN c_drop; FETCH NEXT FROM c_drop INTO @sql;
WHILE @@FETCH_STATUS = 0 BEGIN EXEC (@sql); FETCH NEXT FROM c_drop INTO @sql; END;
CLOSE c_drop; DEALLOCATE c_drop;

/* ---------------------------------------------------------------------
   2. Job family: owning unit and job description
   --------------------------------------------------------------------- */
IF COL_LENGTH(N'masters.tbl_Job_Family', N'org_unit_id') IS NULL
BEGIN
    EXEC (N'ALTER TABLE masters.tbl_Job_Family ADD org_unit_id UNIQUEIDENTIFIER NULL
            CONSTRAINT FK_Job_Family_Org_Unit REFERENCES masters.tbl_Org_Unit (org_unit_id)');
    EXEC (N'CREATE NONCLUSTERED INDEX IX_Job_Family_Org_Unit ON masters.tbl_Job_Family (org_unit_id) WHERE org_unit_id IS NOT NULL');
END;
IF COL_LENGTH(N'masters.tbl_Job_Family', N'job_description') IS NULL
    EXEC (N'ALTER TABLE masters.tbl_Job_Family ADD job_description NVARCHAR(MAX) NULL');

-- fill the unit from the revision 4 map where it is unambiguous
IF OBJECT_ID(N'masters.tbl_Org_Unit_Job_Family', N'U') IS NOT NULL
    EXEC (N'UPDATE jf SET jf.org_unit_id = m.org_unit_id
            FROM masters.tbl_Job_Family jf
            JOIN (SELECT job_family_id FROM masters.tbl_Org_Unit_Job_Family
                  GROUP BY job_family_id HAVING COUNT(*) = 1) one ON one.job_family_id = jf.job_family_id
            JOIN masters.tbl_Org_Unit_Job_Family m ON m.job_family_id = jf.job_family_id
            WHERE jf.org_unit_id IS NULL');

/* ---------------------------------------------------------------------
   3. Grade benefit = job profile
   --------------------------------------------------------------------- */
IF COL_LENGTH(N'grade.tbl_Grade_Benifit', N'profile_code') IS NULL
BEGIN
    EXEC (N'ALTER TABLE grade.tbl_Grade_Benifit ADD
            profile_code  VARCHAR(30)   NULL,
            profile_name  NVARCHAR(150) NULL');
    EXEC (N'CREATE UNIQUE NONCLUSTERED INDEX UX_Grade_Benifit_Profile_Code ON grade.tbl_Grade_Benifit (profile_code) WHERE profile_code IS NOT NULL');
    EXEC (N'ALTER TABLE grade.tbl_Grade_Benifit ADD CONSTRAINT CK_Grade_Benifit_Profile_Code
            CHECK (profile_code IS NULL OR (LEN(profile_code) >= 2 AND profile_code NOT LIKE ''%[^A-Z0-9_-]%''))');
END;

/* ---------------------------------------------------------------------
   4. Grade family
   --------------------------------------------------------------------- */
IF OBJECT_ID(N'grade.tbl_Grade_Family', N'U') IS NULL
BEGIN
    EXEC (N'CREATE TABLE grade.tbl_Grade_Family (
        salary_grade_id  UNIQUEIDENTIFIER NOT NULL,
        job_family_id    VARCHAR(20)      NOT NULL,
        created_by       UNIQUEIDENTIFIER NULL,
        created_at       DATETIME2(3)     NOT NULL CONSTRAINT DF_Grade_Family_At DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT PK_Grade_Family PRIMARY KEY CLUSTERED (salary_grade_id, job_family_id),
        CONSTRAINT FK_Grade_Family_Grade FOREIGN KEY (salary_grade_id) REFERENCES grade.tbl_Grade_Benifit (salary_grade_id),
        CONSTRAINT FK_Grade_Family_Family FOREIGN KEY (job_family_id) REFERENCES masters.tbl_Job_Family (job_family_id),
        CONSTRAINT FK_Grade_Family_By FOREIGN KEY (created_by) REFERENCES auth.tbl_Users (user_id)
    )');
    EXEC (N'CREATE NONCLUSTERED INDEX IX_Grade_Family_Family ON grade.tbl_Grade_Family (job_family_id)');
END;

/* ---------------------------------------------------------------------
   5. Pillar weights per job profile, and their history
   --------------------------------------------------------------------- */
IF OBJECT_ID(N'masters.tbl_Pillar_Weights', N'U') IS NULL
    EXEC (N'CREATE TABLE masters.tbl_Pillar_Weights (
        salary_grade_id    UNIQUEIDENTIFIER NOT NULL,
        pillar_code        VARCHAR(4)       NOT NULL,
        weight_pct         DECIMAL(4,1)     NOT NULL,
        min_passing_score  TINYINT          NULL,
        modified_by        UNIQUEIDENTIFIER NULL,
        modified_at        DATETIME2(3)     NOT NULL CONSTRAINT DF_Pillar_Weights_At DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT PK_Pillar_Weights PRIMARY KEY CLUSTERED (salary_grade_id, pillar_code),
        CONSTRAINT FK_Pillar_Weights_Grade FOREIGN KEY (salary_grade_id) REFERENCES grade.tbl_Grade_Benifit (salary_grade_id),
        CONSTRAINT FK_Pillar_Weights_Pillar FOREIGN KEY (pillar_code) REFERENCES masters.tbl_Attribute_Pillars (pillar_code),
        CONSTRAINT FK_Pillar_Weights_By FOREIGN KEY (modified_by) REFERENCES auth.tbl_Users (user_id),
        CONSTRAINT CK_Pillar_Weights_Weight CHECK (weight_pct BETWEEN 0 AND 100),
        CONSTRAINT CK_Pillar_Weights_Min CHECK (min_passing_score IS NULL OR min_passing_score <= 100)
    )');

IF OBJECT_ID(N'masters.tbl_Pillar_Weights_History', N'U') IS NULL
BEGIN
    EXEC (N'CREATE TABLE masters.tbl_Pillar_Weights_History (
        history_id       BIGINT IDENTITY(1,1) NOT NULL,
        salary_grade_id  UNIQUEIDENTIFIER NOT NULL,
        batch_id         UNIQUEIDENTIFIER NOT NULL,
        pillar_code      VARCHAR(4)       NOT NULL,
        field_name       VARCHAR(20)      NOT NULL,
        old_value        NVARCHAR(20)     NULL,
        new_value        NVARCHAR(20)     NULL,
        reason           NVARCHAR(300)    NOT NULL,
        changed_by       UNIQUEIDENTIFIER NOT NULL,
        changed_at       DATETIME2(3)     NOT NULL CONSTRAINT DF_Pillar_Weights_History_At DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT PK_Pillar_Weights_History PRIMARY KEY CLUSTERED (history_id),
        CONSTRAINT FK_Pillar_Weights_History_Grade FOREIGN KEY (salary_grade_id) REFERENCES grade.tbl_Grade_Benifit (salary_grade_id),
        CONSTRAINT FK_Pillar_Weights_History_By FOREIGN KEY (changed_by) REFERENCES auth.tbl_Users (user_id),
        CONSTRAINT CK_Pillar_Weights_History_Field CHECK (field_name IN (''weight_pct'',''min_passing_score'')),
        CONSTRAINT CK_Pillar_Weights_History_Reason CHECK (LEN(LTRIM(RTRIM(reason))) >= 3)
    )');
    EXEC (N'CREATE NONCLUSTERED INDEX IX_Pillar_Weights_History_Grade ON masters.tbl_Pillar_Weights_History (salary_grade_id, changed_at DESC)');
END;

/* history is append-only */
EXEC sys.sp_executesql N'CREATE OR ALTER TRIGGER masters.TR_Pillar_Weights_History_Append_Only
ON masters.tbl_Pillar_Weights_History
INSTEAD OF UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    THROW 55405, N''Pillar weight history is append-only. It cannot be changed or deleted.'', 1;
END;';

/* weights change only through the procedure, so the history is complete */
EXEC sys.sp_executesql N'CREATE OR ALTER TRIGGER masters.TR_Pillar_Weights_Procedure_Only
ON masters.tbl_Pillar_Weights
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    IF ISNULL(CONVERT(INT, SESSION_CONTEXT(N''pillar_weights_save'')), 0) <> 1
    BEGIN
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW 55406, N''Change pillar weights with EXEC masters.usp_Save_Pillar_Weights, so the change is checked and logged.'', 1;
    END;
END;';

/* EXEC masters.usp_Save_Pillar_Weights
       @salary_grade_id = ..., @reason = N'...', @changed_by = ...,
       @weights_json = N'[{"pillar_code":"KNOW","weight_pct":25,"min_passing_score":50}, ...]';
   One entry per pillar in masters.tbl_Attribute_Pillars (0 if it does not
   count), weights total exactly 100 with at most one decimal, pass mark a whole
   number 0-100 or empty. Replaces the profile's weights; returns batch_id. */
EXEC sys.sp_executesql N'CREATE OR ALTER PROCEDURE masters.usp_Save_Pillar_Weights
    @salary_grade_id UNIQUEIDENTIFIER,
    @weights_json    NVARCHAR(MAX),
    @reason          NVARCHAR(300),
    @changed_by      UNIQUEIDENTIFIER
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @msg NVARCHAR(500), @batch UNIQUEIDENTIFIER = NEWID(), @total DECIMAL(6,1), @bad NVARCHAR(300);
    DECLARE @w TABLE (pillar_code VARCHAR(4) PRIMARY KEY, weight_pct DECIMAL(4,1) NOT NULL, min_passing_score TINYINT NULL);

    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM grade.tbl_Grade_Benifit WHERE salary_grade_id = @salary_grade_id AND is_deleted = 0)
            THROW 55411, N''Job profile (salary grade) not found.'', 1;
        IF @reason IS NULL OR LEN(LTRIM(RTRIM(@reason))) < 3
            THROW 55412, N''A reason of at least 3 characters is required.'', 1;
        IF @changed_by IS NULL
            THROW 55413, N''changed_by is required.'', 1;
        IF @weights_json IS NULL OR ISJSON(@weights_json) <> 1
            THROW 55414, N''weights_json is not valid JSON.'', 1;

        SELECT @bad = STRING_AGG(ISNULL(CAST(j.pillar_code AS NVARCHAR(10)), N''(blank)''), N'', '')
        FROM OPENJSON(@weights_json) WITH (pillar_code VARCHAR(4) ''$.pillar_code'') j
        WHERE j.pillar_code IS NULL OR NOT EXISTS (SELECT 1 FROM masters.tbl_Attribute_Pillars p WHERE p.pillar_code = j.pillar_code);
        IF @bad IS NOT NULL
        BEGIN
            SET @msg = N''Unknown pillar: '' + @bad; THROW 55415, @msg, 1;
        END;
        IF EXISTS (SELECT j.pillar_code FROM OPENJSON(@weights_json) WITH (pillar_code VARCHAR(4) ''$.pillar_code'') j
                   GROUP BY j.pillar_code HAVING COUNT(*) > 1)
            THROW 55415, N''A pillar appears more than once.'', 1;

        IF EXISTS (SELECT 1 FROM OPENJSON(@weights_json) WITH (weight_pct DECIMAL(9,3) ''$.weight_pct'', min_passing_score DECIMAL(9,3) ''$.min_passing_score'') j
                   WHERE j.weight_pct IS NULL OR j.weight_pct < 0 OR j.weight_pct > 100 OR j.weight_pct <> ROUND(j.weight_pct, 1)
                      OR (j.min_passing_score IS NOT NULL AND (j.min_passing_score < 0 OR j.min_passing_score > 100 OR j.min_passing_score <> ROUND(j.min_passing_score, 0))))
            THROW 55416, N''Each weight must be 0 to 100 with at most one decimal; each pass mark a whole number 0 to 100 or empty.'', 1;

        INSERT INTO @w (pillar_code, weight_pct, min_passing_score)
        SELECT j.pillar_code, j.weight_pct, j.min_passing_score
        FROM OPENJSON(@weights_json) WITH (pillar_code VARCHAR(4) ''$.pillar_code'', weight_pct DECIMAL(4,1) ''$.weight_pct'', min_passing_score TINYINT ''$.min_passing_score'') j;

        SELECT @bad = STRING_AGG(CAST(p.pillar_code AS NVARCHAR(10)), N'', '')
        FROM masters.tbl_Attribute_Pillars p WHERE NOT EXISTS (SELECT 1 FROM @w w WHERE w.pillar_code = p.pillar_code);
        IF @bad IS NOT NULL
        BEGIN
            SET @msg = N''Every pillar needs a weight (use 0 if it does not count). Missing: '' + @bad; THROW 55417, @msg, 1;
        END;
        SELECT @total = SUM(weight_pct) FROM @w;
        IF @total <> 100
        BEGIN
            SET @msg = N''Pillar weights add up to '' + CAST(@total AS NVARCHAR(10)) + N'', not 100.''; THROW 55417, @msg, 1;
        END;

        BEGIN TRAN;
        EXEC sys.sp_set_session_context @key = N''pillar_weights_save'', @value = 1;

        INSERT INTO masters.tbl_Pillar_Weights_History (salary_grade_id, batch_id, pillar_code, field_name, old_value, new_value, reason, changed_by)
        SELECT @salary_grade_id, @batch, w.pillar_code, f.field_name, f.old_value, f.new_value, LTRIM(RTRIM(@reason)), @changed_by
        FROM @w w
        LEFT JOIN masters.tbl_Pillar_Weights o WITH (UPDLOCK, HOLDLOCK) ON o.salary_grade_id = @salary_grade_id AND o.pillar_code = w.pillar_code
        CROSS APPLY (VALUES
            (''weight_pct'',        CAST(o.weight_pct AS NVARCHAR(20)),        CAST(w.weight_pct AS NVARCHAR(20))),
            (''min_passing_score'', CAST(o.min_passing_score AS NVARCHAR(20)), CAST(w.min_passing_score AS NVARCHAR(20)))
        ) f (field_name, old_value, new_value)
        WHERE EXISTS (SELECT f.old_value EXCEPT SELECT f.new_value);

        DELETE FROM masters.tbl_Pillar_Weights WHERE salary_grade_id = @salary_grade_id;
        INSERT INTO masters.tbl_Pillar_Weights (salary_grade_id, pillar_code, weight_pct, min_passing_score, modified_by)
        SELECT @salary_grade_id, pillar_code, weight_pct, min_passing_score, @changed_by FROM @w;

        EXEC sys.sp_set_session_context @key = N''pillar_weights_save'', @value = NULL;
        COMMIT TRAN;
        SELECT @batch AS batch_id;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRAN;
        EXEC sys.sp_set_session_context @key = N''pillar_weights_save'', @value = NULL;
        THROW;
    END CATCH;
END;';

/* ---------------------------------------------------------------------
   V. Verify before committing
   --------------------------------------------------------------------- */
IF COL_LENGTH(N'masters.tbl_Job_Family', N'org_unit_id') IS NULL
   OR COL_LENGTH(N'masters.tbl_Job_Family', N'job_description') IS NULL
   OR COL_LENGTH(N'grade.tbl_Grade_Benifit', N'profile_code') IS NULL
   OR COL_LENGTH(N'grade.tbl_Grade_Benifit', N'profile_name') IS NULL
   OR OBJECT_ID(N'grade.tbl_Grade_Family', N'U') IS NULL
   OR OBJECT_ID(N'masters.tbl_Pillar_Weights', N'U') IS NULL
   OR OBJECT_ID(N'masters.tbl_Pillar_Weights_History', N'U') IS NULL
   OR OBJECT_ID(N'masters.usp_Save_Pillar_Weights', N'P') IS NULL
   OR OBJECT_ID(N'masters.tbl_Attributes', N'U') IS NOT NULL
   OR OBJECT_ID(N'masters.tbl_Attribute_Job_Family_Map', N'U') IS NOT NULL
   OR OBJECT_ID(N'masters.tbl_Attribute_Category_Map', N'U') IS NOT NULL
   OR OBJECT_ID(N'selection.tbl_Profile_Attributes', N'U') IS NOT NULL
    THROW 55403, N'Final check failed. Rolled back; nothing was changed.', 1;

COMMIT TRAN;

/* ---------------------------------------------------------------------
   R. Report (dynamic: the new columns did not exist when this was compiled)
   --------------------------------------------------------------------- */
EXEC (N'SELECT COUNT(*) AS job_families,
               SUM(CASE WHEN org_unit_id IS NOT NULL THEN 1 ELSE 0 END) AS with_org_unit,
               SUM(CASE WHEN job_description IS NOT NULL THEN 1 ELSE 0 END) AS with_job_description
        FROM masters.tbl_Job_Family');
EXEC (N'SELECT COUNT(*) AS job_profiles,
               SUM(CASE WHEN profile_code IS NOT NULL THEN 1 ELSE 0 END) AS with_profile_code
        FROM grade.tbl_Grade_Benifit WHERE is_deleted = 0');
SELECT COUNT(*) AS pillars FROM masters.tbl_Attribute_Pillars;