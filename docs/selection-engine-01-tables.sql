/* =====================================================================
   Selection (KSCR) engine, part 1 of 2: tables            VERSION 3, 4 Dec 2026
   Database : DIEZ-BUILD-DB (development)
   Source   : the whiteboard of 4 Dec 2026 and KSCR-RESTRUCTURE-4-DEC.md
   Checked against the table catalog of 4 Dec 2026.

   STATUS: written on 4 Dec 2026. NOT yet run on SQL Server by the author.
   It replaces version 2 (which replaced version 1 of 9 Nov).
   NEEDS kscr-restructure-01-masters.sql to have run first: that file makes
   the whiteboard changes (job family unit and JD, profile code and name,
   grade family, pillar weights, attributes removed). This file builds the
   rest of the engine on top of them.

   WHAT CHANGED FROM VERSION 2 (decided 4 Dec)
     - The job profile is the grade benefit row (salary_grade_id); its
       pillar weights are masters.tbl_Pillar_Weights (file kscr-restructure-01).
       Certifications and the experience rule also hang off salary_grade_id.
       HR edits them in place; every change is logged; a requisition line
       freezes a copy when its first CV is scored.
     - No attributes, no profile versions. The four rated pillars are scored
       as a PERCENTAGE per pillar (0 to 100), by the panel and by the AI,
       with evidence per pillar.
     - The job family job description gets a version number and an
       append-only history (masters.tbl_Job_Family_History).

   IF VERSION 2 WAS ALREADY RUN
     Its tables are dropped and recreated in the new shape, ONLY if every one
     of them is empty (the three seeded lookups excepted: they are reseeded
     by part 2). If any holds data the file stops with 55301 and lists them;
     nothing changes. Your three masters tables are never dropped.

   WHAT IT CREATES (33 tables) AND CHANGES
     masters    5 new   Experience_Relevance, Confidence_Level, Flag_Type,
                        Certifications, Job_Family_History
                change  tbl_Job_Family + jd_version_no, jd_modified_at,
                        jd_modified_by
     screening  7 new   as version 2 (unchanged)
     selection 21 new   Profile_Certifications, Line_Profile_Choice,
                        Profile_Experience, Profile_History,
                        Line_Profile_Snapshot, AI_Runs, Interviews,
                        Interview_Panel, Interview_Plan_Items, Interview_Turns,
                        Candidate_Credentials, Candidate_Experience,
                        Candidate_Skills, Candidate_Evaluations,
                        Candidate_Evaluation_Pillar_Scores,
                        Candidate_Score_Evidence, Candidate_Flags,
                        Candidate_Final_Scores, Shortlist,
                        Selection_Decisions, Selection_Audit
     masters.tbl_Org_Unit_Job_Family and masters.tbl_Job_Descriptions stay
     for now; the requisition changes that follow will retire them.

   HOW TO RUN
     Take a dated copy of the database first. Run the whole file in one go.
     No GO, one transaction. Then run part 2.

   IF YOU RUN IT TWICE
     All 33 tables and the new columns present -> prints a message, no change.

   ERRORS: 55001 your masters tables missing; 55002 OMS table missing or
     kscr-restructure-01 not run;
     55301 version 2 tables hold data; 55302 partly installed version 3;
     55004 final check failed.
   ===================================================================== */

SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @msg NVARCHAR(4000), @sql NVARCHAR(MAX);

/* ---------------------------------------------------------------------
   0. Preflight
   --------------------------------------------------------------------- */
IF OBJECT_ID(N'masters.tbl_Attribute_Pillars', N'U') IS NULL
   OR OBJECT_ID(N'masters.tbl_Selection_Filters', N'U') IS NULL
   OR OBJECT_ID(N'masters.tbl_Job_Family', N'U') IS NULL
    THROW 55001, N'masters.tbl_Attribute_Pillars, tbl_Selection_Filters or tbl_Job_Family is missing. Nothing was changed.', 1;

IF OBJECT_ID(N'requisition.tbl_Requisition_Lines', N'U') IS NULL
   OR OBJECT_ID(N'sourcing.tbl_Candidates', N'U') IS NULL
   OR OBJECT_ID(N'grade.tbl_Grade_Benifit', N'U') IS NULL
   OR OBJECT_ID(N'masters.tbl_Org_Unit', N'U') IS NULL
   OR OBJECT_ID(N'masters.tbl_Designation', N'U') IS NULL
   OR OBJECT_ID(N'auth.tbl_Users', N'U') IS NULL
    THROW 55002, N'An OMS table this script depends on is missing (requisition.tbl_Requisition_Lines, sourcing.tbl_Candidates, grade.tbl_Grade_Benifit, masters.tbl_Org_Unit, masters.tbl_Designation or auth.tbl_Users). Check you are in DIEZ-BUILD-DB. Nothing was changed.', 1;

IF OBJECT_ID(N'masters.tbl_Pillar_Weights', N'U') IS NULL
   OR OBJECT_ID(N'grade.tbl_Grade_Family', N'U') IS NULL
   OR COL_LENGTH(N'masters.tbl_Job_Family', N'job_description') IS NULL
   OR COL_LENGTH(N'grade.tbl_Grade_Benifit', N'profile_code') IS NULL
    THROW 55002, N'Run kscr-restructure-01-masters.sql first (the whiteboard changes). Nothing was changed.', 1;

/* the version 3 tables */
DECLARE @v3 TABLE (s SYSNAME, t SYSNAME);
INSERT INTO @v3 VALUES
 ('masters','tbl_Experience_Relevance'),('masters','tbl_Confidence_Level'),('masters','tbl_Flag_Type'),
 ('masters','tbl_Certifications'),('masters','tbl_Job_Family_History'),
 ('screening','tbl_Nationality'),('screening','tbl_Screening_Basis'),('screening','tbl_Eligibility_Rule_Sets'),
 ('screening','tbl_Eligibility_Rules'),('screening','tbl_Eligibility_Rule_Nationalities'),
 ('screening','tbl_Candidate_Screening'),('screening','tbl_Screening_Audit'),
 ('selection','tbl_Profile_Certifications'),('selection','tbl_Profile_Experience'),
 ('selection','tbl_Profile_History'),('selection','tbl_Line_Profile_Choice'),('selection','tbl_Line_Profile_Snapshot'),('selection','tbl_AI_Runs'),
 ('selection','tbl_Interviews'),('selection','tbl_Interview_Panel'),('selection','tbl_Interview_Plan_Items'),
 ('selection','tbl_Interview_Turns'),('selection','tbl_Candidate_Credentials'),('selection','tbl_Candidate_Experience'),
 ('selection','tbl_Candidate_Skills'),('selection','tbl_Candidate_Evaluations'),
 ('selection','tbl_Candidate_Evaluation_Pillar_Scores'),('selection','tbl_Candidate_Score_Evidence'),
 ('selection','tbl_Candidate_Flags'),('selection','tbl_Candidate_Final_Scores'),('selection','tbl_Shortlist'),
 ('selection','tbl_Selection_Decisions'),('selection','tbl_Selection_Audit');

/* the tables version 1 or 2 may have created (all of them are rebuilt) */
DECLARE @old TABLE (s SYSNAME, t SYSNAME, seeded BIT);
INSERT INTO @old VALUES
 ('masters','tbl_Experience_Relevance',1),('masters','tbl_Confidence_Level',1),('masters','tbl_Flag_Type',1),
 ('masters','tbl_Attributes',0),('masters','tbl_Attribute_Job_Family_Map',0),('masters','tbl_Certifications',0),
 ('screening','tbl_Nationality',0),('screening','tbl_Screening_Basis',0),('screening','tbl_Eligibility_Rule_Sets',0),
 ('screening','tbl_Eligibility_Rules',0),('screening','tbl_Eligibility_Rule_Nationalities',0),
 ('screening','tbl_Candidate_Screening',0),('screening','tbl_Screening_Audit',0),
 ('selection','tbl_Interviews',0),('selection','tbl_AI_Runs',0),('selection','tbl_Selection_Profiles',0),
 ('selection','tbl_Selection_Profile_Versions',0),('selection','tbl_Pillar_Weights',0),('selection','tbl_Profile_Attributes',0),
 ('selection','tbl_Profile_Certifications',0),('selection','tbl_Profile_Experience_Rules',0),
 ('selection','tbl_Candidate_Credentials',0),('selection','tbl_Candidate_Experience',0),('selection','tbl_Candidate_Skills',0),
 ('selection','tbl_Candidate_Evaluations',0),('selection','tbl_Candidate_Evaluation_Scores',0),
 ('selection','tbl_Candidate_Evaluation_Pillar_Scores',0),('selection','tbl_Interview_Plan_Items',0),
 ('selection','tbl_Interview_Turns',0),('selection','tbl_Candidate_Score_Evidence',0),('selection','tbl_Candidate_Flags',0),
 ('selection','tbl_Candidate_Final_Scores',0),('selection','tbl_Shortlist',0),('selection','tbl_Selection_Decisions',0),
 ('selection','tbl_Selection_Audit',0),('selection','tbl_Interview_Panel',0);

/* already on version 3? */
IF NOT EXISTS (SELECT 1 FROM @v3 v WHERE OBJECT_ID(QUOTENAME(v.s)+N'.'+QUOTENAME(v.t), N'U') IS NULL)
   AND COL_LENGTH(N'masters.tbl_Job_Family', N'jd_version_no') IS NOT NULL
   AND OBJECT_ID(N'selection.tbl_Pillar_Weights', N'U') IS NULL
BEGIN
    PRINT N'Version 3 is already installed. Nothing to do.';
    RETURN;
END;

/* a partly installed version 3 is stopped, not patched */
IF OBJECT_ID(N'selection.tbl_Profile_History', N'U') IS NOT NULL
   OR OBJECT_ID(N'selection.tbl_Line_Profile_Snapshot', N'U') IS NOT NULL OR OBJECT_ID(N'masters.tbl_Job_Family_History', N'U') IS NOT NULL
    THROW 55302, N'Version 3 is partly installed (selection.tbl_Profile_History, tbl_Line_Profile_Snapshot or masters.tbl_Job_Family_History exists, but not everything). Send the list of selection and screening tables to the author. Nothing was changed.', 1;

/* old tables present: they must be empty (seeded lookups excepted) */
DECLARE @full NVARCHAR(2000) = N'', @s SYSNAME, @t SYSNAME, @seeded BIT, @n BIGINT;
DECLARE c_old CURSOR LOCAL FAST_FORWARD FOR
    SELECT s, t, seeded FROM @old WHERE OBJECT_ID(QUOTENAME(s)+N'.'+QUOTENAME(t), N'U') IS NOT NULL;
OPEN c_old; FETCH NEXT FROM c_old INTO @s, @t, @seeded;
WHILE @@FETCH_STATUS = 0
BEGIN
    IF @seeded = 0
    BEGIN
        SET @sql = N'SELECT @n = COUNT_BIG(*) FROM ' + QUOTENAME(@s) + N'.' + QUOTENAME(@t);
        EXEC sys.sp_executesql @sql, N'@n BIGINT OUTPUT', @n = @n OUTPUT;
        IF @n > 0 SET @full += N' ' + @s + N'.' + @t + N' (' + CAST(@n AS NVARCHAR(20)) + N')';
    END;
    FETCH NEXT FROM c_old INTO @s, @t, @seeded;
END;
CLOSE c_old; DEALLOCATE c_old;
IF @full <> N''
BEGIN
    SET @msg = N'55301 These version 1 or 2 selection-engine tables hold data, so they cannot be rebuilt:' + @full + N'. Nothing was changed. Send this message to the author.';
    THROW 55301, @msg, 1;
END;

BEGIN TRAN;

/* ---------------------------------------------------------------------
   1. Remove version 1 or 2 objects (all empty, checked above)
   --------------------------------------------------------------------- */
-- views and procedure of version 2 part 2
IF OBJECT_ID(N'selection.vw_Candidate_Ranking', N'V') IS NOT NULL EXEC (N'DROP VIEW selection.vw_Candidate_Ranking');
IF OBJECT_ID(N'selection.vw_Final_Pillar_Scores', N'V') IS NOT NULL EXEC (N'DROP VIEW selection.vw_Final_Pillar_Scores');
IF OBJECT_ID(N'selection.vw_Interview_Attribute_Summary', N'V') IS NOT NULL EXEC (N'DROP VIEW selection.vw_Interview_Attribute_Summary');
IF OBJECT_ID(N'selection.vw_AI_Rating_Without_Evidence', N'V') IS NOT NULL EXEC (N'DROP VIEW selection.vw_AI_Rating_Without_Evidence');
IF OBJECT_ID(N'selection.usp_Publish_Profile_Version', N'P') IS NOT NULL EXEC (N'DROP PROCEDURE selection.usp_Publish_Profile_Version');

-- every foreign key that touches an old table, then the tables (triggers go with them)
DECLARE c_fk CURSOR LOCAL FAST_FORWARD FOR
    SELECT N'ALTER TABLE ' + QUOTENAME(SCHEMA_NAME(pt.schema_id)) + N'.' + QUOTENAME(pt.name) + N' DROP CONSTRAINT ' + QUOTENAME(fk.name)
    FROM sys.foreign_keys fk
    JOIN sys.tables pt ON pt.object_id = fk.parent_object_id
    JOIN sys.tables rt ON rt.object_id = fk.referenced_object_id
    WHERE EXISTS (SELECT 1 FROM @old o WHERE (o.s = SCHEMA_NAME(pt.schema_id) AND o.t = pt.name)
                                          OR (o.s = SCHEMA_NAME(rt.schema_id) AND o.t = rt.name));
OPEN c_fk; FETCH NEXT FROM c_fk INTO @sql;
WHILE @@FETCH_STATUS = 0 BEGIN EXEC (@sql); FETCH NEXT FROM c_fk INTO @sql; END;
CLOSE c_fk; DEALLOCATE c_fk;

DECLARE c_drop CURSOR LOCAL FAST_FORWARD FOR
    SELECT N'DROP TABLE ' + QUOTENAME(s) + N'.' + QUOTENAME(t) FROM @old
    WHERE OBJECT_ID(QUOTENAME(s)+N'.'+QUOTENAME(t), N'U') IS NOT NULL;
OPEN c_drop; FETCH NEXT FROM c_drop INTO @sql;
WHILE @@FETCH_STATUS = 0 BEGIN EXEC (@sql); FETCH NEXT FROM c_drop INTO @sql; END;
CLOSE c_drop; DEALLOCATE c_drop;

-- the old requisition line column jd_file_id of version 1, if it was ever added and is empty
IF COL_LENGTH(N'requisition.tbl_Requisition_Lines', N'jd_file_id') IS NOT NULL
BEGIN
    SET @n = 0;
    EXEC sys.sp_executesql N'SELECT @n = COUNT_BIG(*) FROM requisition.tbl_Requisition_Lines WHERE jd_file_id IS NOT NULL', N'@n BIGINT OUTPUT', @n = @n OUTPUT;
    IF @n = 0
    BEGIN
        -- drop any constraint on the column first
        SET @sql = N'';
        SELECT @sql += N'ALTER TABLE requisition.tbl_Requisition_Lines DROP CONSTRAINT ' + QUOTENAME(fk.name) + N'; '
        FROM sys.foreign_key_columns fkc
        JOIN sys.foreign_keys fk ON fk.object_id = fkc.constraint_object_id
        WHERE fkc.parent_object_id = OBJECT_ID(N'requisition.tbl_Requisition_Lines')
          AND fkc.parent_column_id = COLUMNPROPERTY(OBJECT_ID(N'requisition.tbl_Requisition_Lines'), N'jd_file_id', 'ColumnId');
        IF @sql <> N'' EXEC (@sql);
        EXEC (N'ALTER TABLE requisition.tbl_Requisition_Lines DROP COLUMN jd_file_id');
    END;
END;

/* ---------------------------------------------------------------------
   2. Schemas and changes to existing tables
   --------------------------------------------------------------------- */
IF SCHEMA_ID(N'selection') IS NULL EXEC (N'CREATE SCHEMA selection');
IF SCHEMA_ID(N'screening') IS NULL EXEC (N'CREATE SCHEMA screening');

-- job family: version and who last edited the job description
-- (org_unit_id and job_description itself come from kscr-restructure-01)
IF COL_LENGTH(N'masters.tbl_Job_Family', N'jd_version_no') IS NULL
    EXEC (N'ALTER TABLE masters.tbl_Job_Family ADD
            jd_version_no    INT              NOT NULL CONSTRAINT DF_Job_Family_JdVersion DEFAULT (0),
            jd_modified_at   DATETIME2(3)     NULL,
            jd_modified_by   UNIQUEIDENTIFIER NULL CONSTRAINT FK_Job_Family_JdBy REFERENCES auth.tbl_Users (user_id)');

/* ---------------------------------------------------------------------
   3. masters
   --------------------------------------------------------------------- */
EXEC (N'CREATE TABLE masters.tbl_Experience_Relevance (
    relevance_code  VARCHAR(30)   NOT NULL,
    relevance_name  NVARCHAR(100) NOT NULL,
    factor_pct      TINYINT       NOT NULL,
    display_order   TINYINT       NOT NULL CONSTRAINT DF_Experience_Relevance_display_order DEFAULT (0),
    CONSTRAINT PK_Experience_Relevance PRIMARY KEY CLUSTERED (relevance_code),
    CONSTRAINT CK_Experience_Relevance_Factor CHECK (factor_pct BETWEEN 0 AND 100)
)');

EXEC (N'CREATE TABLE masters.tbl_Confidence_Level (
    confidence_code VARCHAR(6)    NOT NULL,
    confidence_name NVARCHAR(50)  NOT NULL,
    meaning         NVARCHAR(200) NULL,
    next_step_code  VARCHAR(24)   NOT NULL,
    display_order   TINYINT       NOT NULL CONSTRAINT DF_Confidence_Level_display_order DEFAULT (0),
    CONSTRAINT PK_Confidence_Level PRIMARY KEY CLUSTERED (confidence_code),
    CONSTRAINT CK_Confidence_Level_NextStep CHECK (next_step_code IN (''FINAL_SELECTION'',''SECTION_HEAD_INTERVIEW'',''DEPT_HEAD_REVIEW''))
)');

EXEC (N'CREATE TABLE masters.tbl_Flag_Type (
    flag_code       VARCHAR(30)   NOT NULL,
    flag_name       NVARCHAR(100) NOT NULL,
    severity_code   VARCHAR(6)    NOT NULL,
    is_active       BIT           NOT NULL CONSTRAINT DF_Flag_Type_is_active DEFAULT (1),
    CONSTRAINT PK_Flag_Type PRIMARY KEY CLUSTERED (flag_code),
    CONSTRAINT CK_Flag_Type_Severity CHECK (severity_code IN (''INFO'',''WARN''))
)');

EXEC (N'CREATE TABLE masters.tbl_Certifications (
    certification_id UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Certifications_certification_id DEFAULT (NEWSEQUENTIALID()),
    cert_code        VARCHAR(30)   NOT NULL,
    cert_name        NVARCHAR(150) NOT NULL,
    issuer           NVARCHAR(100) NULL,
    validity_months  SMALLINT      NULL,
    job_family_id    VARCHAR(20)   NULL,
    is_active        BIT           NOT NULL CONSTRAINT DF_Certifications_is_active DEFAULT (1),
    CONSTRAINT PK_Certifications PRIMARY KEY CLUSTERED (certification_id),
    CONSTRAINT UQ_Certifications_Code UNIQUE (cert_code),
    CONSTRAINT FK_Certifications_Family FOREIGN KEY (job_family_id) REFERENCES masters.tbl_Job_Family (job_family_id),
    CONSTRAINT CK_Certifications_Validity CHECK (validity_months IS NULL OR validity_months > 0)
)');

/* job family history: every change to the owning unit or the job description (append-only, part 2) */
EXEC (N'CREATE TABLE masters.tbl_Job_Family_History (
    history_id       BIGINT IDENTITY(1,1) NOT NULL,
    job_family_id    VARCHAR(20)      NOT NULL,
    jd_version_no    INT              NOT NULL,
    action           VARCHAR(12)      NOT NULL,
    org_unit_id      UNIQUEIDENTIFIER NULL,
    job_description  NVARCHAR(MAX)    NULL,
    reason           NVARCHAR(300)    NOT NULL,
    changed_by       UNIQUEIDENTIFIER NULL,
    changed_at       DATETIME2(3)     NOT NULL CONSTRAINT DF_Job_Family_History_At DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Job_Family_History PRIMARY KEY CLUSTERED (history_id),
    CONSTRAINT FK_Job_Family_History_Family FOREIGN KEY (job_family_id) REFERENCES masters.tbl_Job_Family (job_family_id),
    CONSTRAINT FK_Job_Family_History_By FOREIGN KEY (changed_by) REFERENCES auth.tbl_Users (user_id),
    CONSTRAINT CK_Job_Family_History_Action CHECK (action IN (''JD_EDITED'',''UNIT_CHANGED'',''CREATED'',''DEACTIVATED'',''REACTIVATED'')),
    CONSTRAINT CK_Job_Family_History_Reason CHECK (LEN(LTRIM(RTRIM(reason))) >= 3)
)');
EXEC (N'CREATE NONCLUSTERED INDEX IX_Job_Family_History_Family ON masters.tbl_Job_Family_History (job_family_id, changed_at DESC)');

/* ---------------------------------------------------------------------
   4. selection: the job profile's other rules (keyed by salary_grade_id);
      the weights are masters.tbl_Pillar_Weights
   --------------------------------------------------------------------- */
EXEC (N'CREATE TABLE selection.tbl_Profile_Certifications (
    salary_grade_id   UNIQUEIDENTIFIER NOT NULL,
    certification_id  UNIQUEIDENTIFIER NOT NULL,
    requirement_type  VARCHAR(10)      NOT NULL,
    points            TINYINT          NULL,
    modified_by       UNIQUEIDENTIFIER NULL,
    modified_at       DATETIME2(3)     NOT NULL CONSTRAINT DF_Profile_Certifications_At DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Profile_Certifications PRIMARY KEY CLUSTERED (salary_grade_id, certification_id),
    CONSTRAINT FK_Profile_Certifications_Grade FOREIGN KEY (salary_grade_id) REFERENCES grade.tbl_Grade_Benifit (salary_grade_id),
    CONSTRAINT FK_Profile_Certifications_Certification FOREIGN KEY (certification_id) REFERENCES masters.tbl_Certifications (certification_id),
    CONSTRAINT FK_Profile_Certifications_By FOREIGN KEY (modified_by) REFERENCES auth.tbl_Users (user_id),
    CONSTRAINT CK_Profile_Certifications_Type CHECK (requirement_type IN (''GATE'',''PREFERRED'')),
    CONSTRAINT CK_Profile_Certifications_Points CHECK ((requirement_type = ''PREFERRED'' AND points BETWEEN 1 AND 100) OR (requirement_type = ''GATE'' AND points IS NULL))
)');

/* one row per profile: the designation is already part of the profile */
EXEC (N'CREATE TABLE selection.tbl_Profile_Experience (
    salary_grade_id  UNIQUEIDENTIFIER NOT NULL,
    min_years        TINYINT          NOT NULL,
    target_years     TINYINT          NOT NULL,
    modified_by      UNIQUEIDENTIFIER NULL,
    modified_at      DATETIME2(3)     NOT NULL CONSTRAINT DF_Profile_Experience_At DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Profile_Experience PRIMARY KEY CLUSTERED (salary_grade_id),
    CONSTRAINT FK_Profile_Experience_Grade FOREIGN KEY (salary_grade_id) REFERENCES grade.tbl_Grade_Benifit (salary_grade_id),
    CONSTRAINT FK_Profile_Experience_By FOREIGN KEY (modified_by) REFERENCES auth.tbl_Users (user_id),
    CONSTRAINT CK_Profile_Experience_Years CHECK (target_years >= min_years AND target_years > 0)
)');

/* every change to a profile other than weights (those are in masters.tbl_Pillar_Weights_History):
   name or code, certifications, experience, families (append-only, part 2) */
EXEC (N'CREATE TABLE selection.tbl_Profile_History (
    history_id       BIGINT IDENTITY(1,1) NOT NULL,
    salary_grade_id  UNIQUEIDENTIFIER NOT NULL,
    batch_id         UNIQUEIDENTIFIER NOT NULL,
    item             VARCHAR(12)      NOT NULL,
    item_key         VARCHAR(40)      NULL,
    field_name       VARCHAR(40)      NOT NULL,
    old_value        NVARCHAR(300)    NULL,
    new_value        NVARCHAR(300)    NULL,
    reason           NVARCHAR(300)    NOT NULL,
    changed_by       UNIQUEIDENTIFIER NULL,
    changed_at       DATETIME2(3)     NOT NULL CONSTRAINT DF_Profile_History_At DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Profile_History PRIMARY KEY CLUSTERED (history_id),
    CONSTRAINT FK_Profile_History_Grade FOREIGN KEY (salary_grade_id) REFERENCES grade.tbl_Grade_Benifit (salary_grade_id),
    CONSTRAINT FK_Profile_History_By FOREIGN KEY (changed_by) REFERENCES auth.tbl_Users (user_id),
    CONSTRAINT CK_Profile_History_Item CHECK (item IN (''PROFILE'',''CERTIFICATION'',''EXPERIENCE'',''FAMILY'')),
    CONSTRAINT CK_Profile_History_Reason CHECK (LEN(LTRIM(RTRIM(reason))) >= 3)
)');
EXEC (N'CREATE NONCLUSTERED INDEX IX_Profile_History_Grade ON selection.tbl_Profile_History (salary_grade_id, changed_at DESC)');

/* the job profile HR chose for a line that has several grades, before scoring starts
   (a line with one grade, or one AUTO grade, needs no row: see the spec, A2) */
EXEC (N'CREATE TABLE selection.tbl_Line_Profile_Choice (
    requisition_line_id  UNIQUEIDENTIFIER NOT NULL,
    salary_grade_id      UNIQUEIDENTIFIER NOT NULL,
    reason               NVARCHAR(300)    NOT NULL,
    chosen_by            UNIQUEIDENTIFIER NOT NULL,
    chosen_at            DATETIME2(3)     NOT NULL CONSTRAINT DF_Line_Profile_Choice_At DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Line_Profile_Choice PRIMARY KEY CLUSTERED (requisition_line_id),
    CONSTRAINT FK_Line_Profile_Choice_Line FOREIGN KEY (requisition_line_id) REFERENCES requisition.tbl_Requisition_Lines (line_id),
    CONSTRAINT FK_Line_Profile_Choice_Grade FOREIGN KEY (salary_grade_id) REFERENCES grade.tbl_Grade_Benifit (salary_grade_id),
    CONSTRAINT FK_Line_Profile_Choice_By FOREIGN KEY (chosen_by) REFERENCES auth.tbl_Users (user_id),
    CONSTRAINT CK_Line_Profile_Choice_Reason CHECK (LEN(LTRIM(RTRIM(reason))) >= 3)
)');

/* the frozen copy of the profile a requisition line is scored with (taken when its first CV is scored) */
EXEC (N'CREATE TABLE selection.tbl_Line_Profile_Snapshot (
    requisition_line_id  UNIQUEIDENTIFIER NOT NULL,
    salary_grade_id      UNIQUEIDENTIFIER NOT NULL,
    job_family_id        VARCHAR(20)      NULL,
    profile_json         NVARCHAR(MAX)    NOT NULL,
    frozen_at            DATETIME2(3)     NOT NULL CONSTRAINT DF_Line_Profile_Snapshot_At DEFAULT (SYSUTCDATETIME()),
    frozen_by            UNIQUEIDENTIFIER NULL,
    CONSTRAINT PK_Line_Profile_Snapshot PRIMARY KEY CLUSTERED (requisition_line_id),
    CONSTRAINT FK_Line_Profile_Snapshot_Line FOREIGN KEY (requisition_line_id) REFERENCES requisition.tbl_Requisition_Lines (line_id),
    CONSTRAINT FK_Line_Profile_Snapshot_Grade FOREIGN KEY (salary_grade_id) REFERENCES grade.tbl_Grade_Benifit (salary_grade_id),
    CONSTRAINT FK_Line_Profile_Snapshot_Family FOREIGN KEY (job_family_id) REFERENCES masters.tbl_Job_Family (job_family_id),
    CONSTRAINT FK_Line_Profile_Snapshot_By FOREIGN KEY (frozen_by) REFERENCES auth.tbl_Users (user_id),
    CONSTRAINT CK_Line_Profile_Snapshot_Json CHECK (ISJSON(profile_json) = 1)
)');

/* ---------------------------------------------------------------------
   6. screening (unchanged from version 2)
   --------------------------------------------------------------------- */
EXEC (N'CREATE TABLE screening.tbl_Nationality (
    nationality_id UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Nationality_nationality_id DEFAULT (NEWSEQUENTIALID()),
    iso2           CHAR(2)       NOT NULL,
    iso3           CHAR(3)       NULL,
    name_en        NVARCHAR(100) NOT NULL,
    is_active      BIT           NOT NULL CONSTRAINT DF_Nationality_is_active DEFAULT (1),
    CONSTRAINT PK_Nationality PRIMARY KEY CLUSTERED (nationality_id),
    CONSTRAINT UQ_Nationality_Iso2 UNIQUE (iso2)
)');
EXEC (N'CREATE UNIQUE NONCLUSTERED INDEX IX_Nationality_Iso3 ON screening.tbl_Nationality (iso3) WHERE iso3 IS NOT NULL');

EXEC (N'CREATE TABLE screening.tbl_Screening_Basis (
    basis_code        VARCHAR(30)   NOT NULL,
    basis_name        NVARCHAR(100) NOT NULL,
    description       NVARCHAR(300) NULL,
    requires_evidence BIT           NOT NULL CONSTRAINT DF_Screening_Basis_requires_evidence DEFAULT (1),
    is_active         BIT           NOT NULL CONSTRAINT DF_Screening_Basis_is_active DEFAULT (1),
    CONSTRAINT PK_Screening_Basis PRIMARY KEY CLUSTERED (basis_code)
)');

EXEC (N'CREATE TABLE screening.tbl_Eligibility_Rule_Sets (
    rule_set_id         UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Eligibility_Rule_Sets_rule_set_id DEFAULT (NEWSEQUENTIALID()),
    scope_type          VARCHAR(11)      NOT NULL,
    job_family_id       VARCHAR(20)      NULL,
    requisition_line_id UNIQUEIDENTIFIER NULL,
    set_name            NVARCHAR(150)    NOT NULL,
    version_no          SMALLINT         NOT NULL CONSTRAINT DF_Eligibility_Rule_Sets_version_no DEFAULT (1),
    status              VARCHAR(16)      NOT NULL CONSTRAINT DF_Eligibility_Rule_Sets_status DEFAULT (''DRAFT''),
    created_by          UNIQUEIDENTIFIER NOT NULL,
    created_at          DATETIME2(3)     NOT NULL CONSTRAINT DF_Eligibility_Rule_Sets_created_at DEFAULT (SYSUTCDATETIME()),
    approved_by         UNIQUEIDENTIFIER NULL,
    approved_at         DATETIME2(3)     NULL,
    retired_at          DATETIME2(3)     NULL,
    CONSTRAINT PK_Eligibility_Rule_Sets PRIMARY KEY CLUSTERED (rule_set_id),
    CONSTRAINT FK_Eligibility_Rule_Sets_Family FOREIGN KEY (job_family_id) REFERENCES masters.tbl_Job_Family (job_family_id),
    CONSTRAINT FK_Eligibility_Rule_Sets_Line FOREIGN KEY (requisition_line_id) REFERENCES requisition.tbl_Requisition_Lines (line_id),
    CONSTRAINT CK_Eligibility_Rule_Sets_Scope CHECK ((scope_type = ''TEMPLATE'' AND job_family_id IS NOT NULL AND requisition_line_id IS NULL) OR (scope_type = ''REQUISITION'' AND requisition_line_id IS NOT NULL AND job_family_id IS NULL)),
    CONSTRAINT CK_Eligibility_Rule_Sets_Status CHECK (status IN (''DRAFT'',''PENDING_APPROVAL'',''ACTIVE'',''RETIRED'')),
    CONSTRAINT CK_Eligibility_Rule_Sets_FourEyes CHECK (approved_by IS NULL OR approved_by <> created_by),
    CONSTRAINT CK_Eligibility_Rule_Sets_ActiveApproved CHECK (status <> ''ACTIVE'' OR (approved_by IS NOT NULL AND approved_at IS NOT NULL))
)');
EXEC (N'CREATE UNIQUE NONCLUSTERED INDEX IX_Eligibility_Rule_Sets_TemplateVersion ON screening.tbl_Eligibility_Rule_Sets (job_family_id, version_no) WHERE scope_type = ''TEMPLATE''');
EXEC (N'CREATE UNIQUE NONCLUSTERED INDEX IX_Eligibility_Rule_Sets_LineVersion ON screening.tbl_Eligibility_Rule_Sets (requisition_line_id, version_no) WHERE scope_type = ''REQUISITION''');
EXEC (N'CREATE UNIQUE NONCLUSTERED INDEX IX_Eligibility_Rule_Sets_TemplateActive ON screening.tbl_Eligibility_Rule_Sets (job_family_id) WHERE scope_type = ''TEMPLATE'' AND status = ''ACTIVE''');
EXEC (N'CREATE UNIQUE NONCLUSTERED INDEX IX_Eligibility_Rule_Sets_LineActive ON screening.tbl_Eligibility_Rule_Sets (requisition_line_id) WHERE scope_type = ''REQUISITION'' AND status = ''ACTIVE''');

EXEC (N'CREATE TABLE screening.tbl_Eligibility_Rules (
    rule_id          UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Eligibility_Rules_rule_id DEFAULT (NEWSEQUENTIALID()),
    rule_set_id      UNIQUEIDENTIFIER NOT NULL,
    sort_order       SMALLINT         NOT NULL CONSTRAINT DF_Eligibility_Rules_sort_order DEFAULT (0),
    filteration_code VARCHAR(20)      NOT NULL,
    operator_code    VARCHAR(8)       NOT NULL,
    age_min          TINYINT          NULL,
    age_max          TINYINT          NULL,
    age_as_of        VARCHAR(14)      NULL,
    gender_code      CHAR(1)          NULL,
    action_code      VARCHAR(10)      NOT NULL,
    basis_code       VARCHAR(30)      NOT NULL,
    basis_note       NVARCHAR(500)    NOT NULL,
    evidence_file_id UNIQUEIDENTIFIER NULL,
    CONSTRAINT PK_Eligibility_Rules PRIMARY KEY CLUSTERED (rule_id),
    CONSTRAINT FK_Eligibility_Rules_Set FOREIGN KEY (rule_set_id) REFERENCES screening.tbl_Eligibility_Rule_Sets (rule_set_id) ON DELETE CASCADE,
    CONSTRAINT FK_Eligibility_Rules_Filter FOREIGN KEY (filteration_code) REFERENCES masters.tbl_Selection_Filters (filteration_code),
    CONSTRAINT FK_Eligibility_Rules_Basis FOREIGN KEY (basis_code) REFERENCES screening.tbl_Screening_Basis (basis_code),
    CONSTRAINT CK_Eligibility_Rules_Operator CHECK (operator_code IN (''IN'',''NOT_IN'',''BETWEEN'',''EQUALS'')),
    CONSTRAINT CK_Eligibility_Rules_Action CHECK (action_code IN (''EXCLUDE'',''PRIORITISE'')),
    CONSTRAINT CK_Eligibility_Rules_AgeAsOf CHECK (age_as_of IS NULL OR age_as_of IN (''SCREENING_DATE'',''START_DATE'')),
    CONSTRAINT CK_Eligibility_Rules_Gender CHECK (gender_code IS NULL OR gender_code IN (''M'',''F'')),
    CONSTRAINT CK_Eligibility_Rules_AgeFields CHECK ((filteration_code = ''AGE'' AND (age_min IS NOT NULL OR age_max IS NOT NULL) AND age_as_of IS NOT NULL) OR (filteration_code <> ''AGE'' AND age_min IS NULL AND age_max IS NULL AND age_as_of IS NULL)),
    CONSTRAINT CK_Eligibility_Rules_AgeRange CHECK (age_min IS NULL OR age_max IS NULL OR age_min <= age_max),
    CONSTRAINT CK_Eligibility_Rules_GenderField CHECK ((filteration_code = ''GEN'' AND gender_code IS NOT NULL) OR (filteration_code <> ''GEN'' AND gender_code IS NULL))
)');
EXEC (N'CREATE NONCLUSTERED INDEX IX_Eligibility_Rules_Set ON screening.tbl_Eligibility_Rules (rule_set_id, sort_order)');

EXEC (N'CREATE TABLE screening.tbl_Eligibility_Rule_Nationalities (
    rule_id        UNIQUEIDENTIFIER NOT NULL,
    nationality_id UNIQUEIDENTIFIER NOT NULL,
    CONSTRAINT PK_Eligibility_Rule_Nationalities PRIMARY KEY CLUSTERED (rule_id, nationality_id),
    CONSTRAINT FK_Eligibility_Rule_Nationalities_Rule FOREIGN KEY (rule_id) REFERENCES screening.tbl_Eligibility_Rules (rule_id) ON DELETE CASCADE,
    CONSTRAINT FK_Eligibility_Rule_Nationalities_Nationality FOREIGN KEY (nationality_id) REFERENCES screening.tbl_Nationality (nationality_id)
)');

/* ---------------------------------------------------------------------
   7. selection: AI runs and interviews
   --------------------------------------------------------------------- */
EXEC (N'CREATE TABLE selection.tbl_Interviews (
    interview_id          UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Interviews_interview_id DEFAULT (NEWSEQUENTIALID()),
    requisition_line_id   UNIQUEIDENTIFIER NOT NULL,
    candidate_id          UNIQUEIDENTIFIER NOT NULL,
    mode_code             VARCHAR(8)       NOT NULL,
    interviewer_user_id   UNIQUEIDENTIFIER NULL,
    round_no              TINYINT          NOT NULL CONSTRAINT DF_Interviews_round_no DEFAULT (1),
    status                VARCHAR(12)      NOT NULL CONSTRAINT DF_Interviews_status DEFAULT (''SCHEDULED''),
    scheduled_start       DATETIME2(3)     NULL,
    scheduled_end         DATETIME2(3)     NULL,
    meeting_mode          VARCHAR(9)       NULL,
    location_or_link      NVARCHAR(500)    NULL,
    vendor_message        NVARCHAR(1000)   NULL,
    vendor_confirm_state  VARCHAR(16)      NOT NULL CONSTRAINT DF_Interviews_vendor_confirm_state DEFAULT (''WAITING''),
    vendor_confirmed_at   DATETIME2(3)     NULL,
    vendor_change_text    NVARCHAR(500)    NULL,
    cancel_reason         NVARCHAR(300)    NULL,
    meeting_provider      VARCHAR(10)      NULL,
    meeting_ref           VARCHAR(200)     NULL,
    join_url              NVARCHAR(500)    NULL,
    disclosure_sent_at    DATETIME2(3)     NULL,
    consent_at            DATETIME2(3)     NULL,
    consent_text_version  VARCHAR(10)      NULL,
    time_limit_min        TINYINT          NULL,
    started_at            DATETIME2(3)     NULL,
    ended_at              DATETIME2(3)     NULL,
    end_reason_code       VARCHAR(14)      NULL,
    audio_quality         DECIMAL(3,2)     NULL,
    recording_file_id     UNIQUEIDENTIFIER NULL,
    retention_until       DATE             NULL,
    created_by            UNIQUEIDENTIFIER NULL,
    created_at            DATETIME2(3)     NOT NULL CONSTRAINT DF_Interviews_created_at DEFAULT (SYSUTCDATETIME()),
    updated_at            DATETIME2(3)     NULL,
    row_ver               ROWVERSION,
    CONSTRAINT PK_Interviews PRIMARY KEY CLUSTERED (interview_id),
    CONSTRAINT FK_Interviews_Line FOREIGN KEY (requisition_line_id) REFERENCES requisition.tbl_Requisition_Lines (line_id),
    CONSTRAINT FK_Interviews_Candidate FOREIGN KEY (candidate_id) REFERENCES sourcing.tbl_Candidates (candidate_id),
    CONSTRAINT FK_Interviews_Interviewer FOREIGN KEY (interviewer_user_id) REFERENCES auth.tbl_Users (user_id),
    CONSTRAINT FK_Interviews_CreatedBy FOREIGN KEY (created_by) REFERENCES auth.tbl_Users (user_id),
    CONSTRAINT CK_Interviews_Mode CHECK (mode_code IN (''AI_TEAMS'',''HUMAN'')),
    CONSTRAINT CK_Interviews_Status CHECK (status IN (''SCHEDULED'',''IN_PROGRESS'',''COMPLETED'',''NO_SHOW'',''CANCELLED'',''FAILED'')),
    CONSTRAINT CK_Interviews_MeetingMode CHECK (meeting_mode IS NULL OR meeting_mode IN (''IN_PERSON'',''ONLINE'',''PHONE'')),
    CONSTRAINT CK_Interviews_HumanMode CHECK (mode_code <> ''HUMAN'' OR meeting_mode IS NOT NULL),
    CONSTRAINT CK_Interviews_Location CHECK (meeting_mode IS NULL OR meeting_mode = ''PHONE'' OR location_or_link IS NOT NULL),
    CONSTRAINT CK_Interviews_VendorConfirm CHECK (vendor_confirm_state IN (''WAITING'',''CONFIRMED'',''ASKED_TO_CHANGE'')),
    CONSTRAINT CK_Interviews_Confirmed CHECK (vendor_confirm_state <> ''CONFIRMED'' OR vendor_confirmed_at IS NOT NULL),
    CONSTRAINT CK_Interviews_CancelReason CHECK (status <> ''CANCELLED'' OR cancel_reason IS NOT NULL),
    CONSTRAINT CK_Interviews_Provider CHECK (meeting_provider IS NULL OR meeting_provider IN (''TEAMS'')),
    CONSTRAINT CK_Interviews_EndReason CHECK (end_reason_code IS NULL OR end_reason_code IN (''COVERAGE'',''TIME_LIMIT'',''CANDIDATE_LEFT'',''TECHNICAL'')),
    CONSTRAINT CK_Interviews_Consent CHECK (mode_code <> ''AI_TEAMS'' OR status NOT IN (''IN_PROGRESS'',''COMPLETED'') OR consent_at IS NOT NULL),
    CONSTRAINT CK_Interviews_Interviewer CHECK ((mode_code = ''HUMAN'' AND interviewer_user_id IS NOT NULL) OR (mode_code = ''AI_TEAMS'' AND interviewer_user_id IS NULL)),
    CONSTRAINT CK_Interviews_Schedule CHECK (scheduled_end IS NULL OR scheduled_start IS NULL OR scheduled_end > scheduled_start),
    CONSTRAINT CK_Interviews_Audio CHECK (audio_quality IS NULL OR audio_quality BETWEEN 0 AND 1)
)');
EXEC (N'CREATE NONCLUSTERED INDEX IX_Interviews_LineCandidate ON selection.tbl_Interviews (requisition_line_id, candidate_id)');
EXEC (N'CREATE NONCLUSTERED INDEX IX_Interviews_Round ON selection.tbl_Interviews (candidate_id, requisition_line_id, round_no)');
EXEC (N'CREATE NONCLUSTERED INDEX IX_Interviews_Upcoming ON selection.tbl_Interviews (scheduled_start) WHERE status = ''SCHEDULED''');

EXEC (N'CREATE TABLE selection.tbl_AI_Runs (
    run_id              UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_AI_Runs_run_id DEFAULT (NEWSEQUENTIALID()),
    run_type            VARCHAR(16)      NOT NULL,
    requisition_line_id UNIQUEIDENTIFIER NULL,
    candidate_id        UNIQUEIDENTIFIER NULL,
    interview_id        UNIQUEIDENTIFIER NULL,
    input_file_id       UNIQUEIDENTIFIER NULL,
    model_code          VARCHAR(40)      NOT NULL,
    prompt_version      VARCHAR(20)      NOT NULL,
    status              VARCHAR(8)       NOT NULL CONSTRAINT DF_AI_Runs_status DEFAULT (''RUNNING''),
    requested_by        UNIQUEIDENTIFIER NULL,
    started_at          DATETIME2(3)     NOT NULL CONSTRAINT DF_AI_Runs_started_at DEFAULT (SYSUTCDATETIME()),
    finished_at         DATETIME2(3)     NULL,
    error_code          VARCHAR(30)      NULL,
    CONSTRAINT PK_AI_Runs PRIMARY KEY CLUSTERED (run_id),
    CONSTRAINT FK_AI_Runs_Line FOREIGN KEY (requisition_line_id) REFERENCES requisition.tbl_Requisition_Lines (line_id),
    CONSTRAINT FK_AI_Runs_Candidate FOREIGN KEY (candidate_id) REFERENCES sourcing.tbl_Candidates (candidate_id),
    CONSTRAINT FK_AI_Runs_Interview FOREIGN KEY (interview_id) REFERENCES selection.tbl_Interviews (interview_id),
    CONSTRAINT CK_AI_Runs_Type CHECK (run_type IN (''JD_READ'',''CV_EXTRACT'',''CV_MATCH'',''INTERVIEW_PLAN'',''INTERVIEW_SCORE'')),
    CONSTRAINT CK_AI_Runs_Status CHECK (status IN (''RUNNING'',''DONE'',''FAILED'')),
    CONSTRAINT CK_AI_Runs_Finished CHECK (status = ''RUNNING'' OR finished_at IS NOT NULL),
    CONSTRAINT CK_AI_Runs_Error CHECK (error_code IS NULL OR status = ''FAILED''),
    CONSTRAINT CK_AI_Runs_Subject CHECK ((run_type = ''JD_READ'' AND requisition_line_id IS NOT NULL) OR (run_type IN (''CV_EXTRACT'',''CV_MATCH'') AND candidate_id IS NOT NULL) OR (run_type IN (''INTERVIEW_PLAN'',''INTERVIEW_SCORE'') AND interview_id IS NOT NULL))
)');
EXEC (N'CREATE NONCLUSTERED INDEX IX_AI_Runs_Line ON selection.tbl_AI_Runs (requisition_line_id)');
EXEC (N'CREATE NONCLUSTERED INDEX IX_AI_Runs_Candidate ON selection.tbl_AI_Runs (candidate_id)');
EXEC (N'CREATE NONCLUSTERED INDEX IX_AI_Runs_Interview ON selection.tbl_AI_Runs (interview_id)');

/* ---------------------------------------------------------------------
   8. selection: what is read from the CV
   --------------------------------------------------------------------- */
EXEC (N'CREATE TABLE selection.tbl_Candidate_Credentials (
    credential_id       UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Candidate_Credentials_credential_id DEFAULT (NEWSEQUENTIALID()),
    candidate_id        UNIQUEIDENTIFIER NOT NULL,
    certification_id    UNIQUEIDENTIFIER NULL,
    raw_name            NVARCHAR(150)    NULL,
    issued_date         DATE             NULL,
    expiry_date         DATE             NULL,
    file_id             UNIQUEIDENTIFIER NULL,
    source_code         VARCHAR(8)       NOT NULL CONSTRAINT DF_Candidate_Credentials_source_code DEFAULT (''MANUAL''),
    ai_run_id           UNIQUEIDENTIFIER NULL,
    verification_status VARCHAR(12)      NOT NULL CONSTRAINT DF_Candidate_Credentials_verification_status DEFAULT (''UNVERIFIED''),
    verified_by         UNIQUEIDENTIFIER NULL,
    verified_at         DATETIME2(3)     NULL,
    CONSTRAINT PK_Candidate_Credentials PRIMARY KEY CLUSTERED (credential_id),
    CONSTRAINT FK_Candidate_Credentials_Candidate FOREIGN KEY (candidate_id) REFERENCES sourcing.tbl_Candidates (candidate_id),
    CONSTRAINT FK_Candidate_Credentials_Certification FOREIGN KEY (certification_id) REFERENCES masters.tbl_Certifications (certification_id),
    CONSTRAINT FK_Candidate_Credentials_AiRun FOREIGN KEY (ai_run_id) REFERENCES selection.tbl_AI_Runs (run_id),
    CONSTRAINT CK_Candidate_Credentials_Source CHECK (source_code IN (''AI_CV'',''MANUAL'')),
    CONSTRAINT CK_Candidate_Credentials_Status CHECK (verification_status IN (''UNVERIFIED'',''VERIFIED'',''REJECTED'')),
    CONSTRAINT CK_Candidate_Credentials_Name CHECK (certification_id IS NOT NULL OR raw_name IS NOT NULL),
    CONSTRAINT CK_Candidate_Credentials_AiSource CHECK (source_code <> ''AI_CV'' OR ai_run_id IS NOT NULL),
    CONSTRAINT CK_Candidate_Credentials_Verified CHECK (verification_status = ''UNVERIFIED'' OR (verified_by IS NOT NULL AND verified_at IS NOT NULL)),
    CONSTRAINT CK_Candidate_Credentials_VerifiedMatched CHECK (verification_status <> ''VERIFIED'' OR certification_id IS NOT NULL),
    CONSTRAINT CK_Candidate_Credentials_Dates CHECK (issued_date IS NULL OR expiry_date IS NULL OR expiry_date >= issued_date)
)');
EXEC (N'CREATE NONCLUSTERED INDEX IX_Candidate_Credentials_Candidate ON selection.tbl_Candidate_Credentials (candidate_id)');

EXEC (N'CREATE TABLE selection.tbl_Candidate_Experience (
    experience_id       UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Candidate_Experience_experience_id DEFAULT (NEWSEQUENTIALID()),
    candidate_id        UNIQUEIDENTIFIER NOT NULL,
    employer_name       NVARCHAR(150)    NOT NULL,
    job_title           NVARCHAR(150)    NOT NULL,
    start_date          DATE             NOT NULL,
    end_date            DATE             NULL,
    duration_years      AS (CAST(DATEDIFF(DAY, [start_date], ISNULL([end_date], CAST(SYSUTCDATETIME() AS DATE))) / 365.25 AS DECIMAL(4,1))),
    relevance_code      VARCHAR(30)      NULL,
    file_id             UNIQUEIDENTIFIER NULL,
    source_code         VARCHAR(8)       NOT NULL CONSTRAINT DF_Candidate_Experience_source_code DEFAULT (''MANUAL''),
    ai_run_id           UNIQUEIDENTIFIER NULL,
    verification_status VARCHAR(12)      NOT NULL CONSTRAINT DF_Candidate_Experience_verification_status DEFAULT (''UNVERIFIED''),
    verified_by         UNIQUEIDENTIFIER NULL,
    verified_at         DATETIME2(3)     NULL,
    CONSTRAINT PK_Candidate_Experience PRIMARY KEY CLUSTERED (experience_id),
    CONSTRAINT FK_Candidate_Experience_Candidate FOREIGN KEY (candidate_id) REFERENCES sourcing.tbl_Candidates (candidate_id),
    CONSTRAINT FK_Candidate_Experience_Relevance FOREIGN KEY (relevance_code) REFERENCES masters.tbl_Experience_Relevance (relevance_code),
    CONSTRAINT FK_Candidate_Experience_AiRun FOREIGN KEY (ai_run_id) REFERENCES selection.tbl_AI_Runs (run_id),
    CONSTRAINT CK_Candidate_Experience_Source CHECK (source_code IN (''AI_CV'',''MANUAL'')),
    CONSTRAINT CK_Candidate_Experience_Status CHECK (verification_status IN (''UNVERIFIED'',''VERIFIED'',''REJECTED'')),
    CONSTRAINT CK_Candidate_Experience_AiSource CHECK (source_code <> ''AI_CV'' OR ai_run_id IS NOT NULL),
    CONSTRAINT CK_Candidate_Experience_Verified CHECK (verification_status = ''UNVERIFIED'' OR (verified_by IS NOT NULL AND verified_at IS NOT NULL)),
    CONSTRAINT CK_Candidate_Experience_Dates CHECK (end_date IS NULL OR end_date >= start_date)
)');
EXEC (N'CREATE NONCLUSTERED INDEX IX_Candidate_Experience_Candidate ON selection.tbl_Candidate_Experience (candidate_id)');

EXEC (N'CREATE TABLE selection.tbl_Candidate_Skills (
    candidate_skill_id UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Candidate_Skills_candidate_skill_id DEFAULT (NEWSEQUENTIALID()),
    candidate_id       UNIQUEIDENTIFIER NOT NULL,
    skill_name         NVARCHAR(100)    NOT NULL,
    years_used         DECIMAL(3,1)     NULL,
    ai_run_id          UNIQUEIDENTIFIER NULL,
    CONSTRAINT PK_Candidate_Skills PRIMARY KEY CLUSTERED (candidate_skill_id),
    CONSTRAINT UQ_Candidate_Skills_Skill UNIQUE (candidate_id, skill_name),
    CONSTRAINT FK_Candidate_Skills_Candidate FOREIGN KEY (candidate_id) REFERENCES sourcing.tbl_Candidates (candidate_id),
    CONSTRAINT FK_Candidate_Skills_AiRun FOREIGN KEY (ai_run_id) REFERENCES selection.tbl_AI_Runs (run_id)
)');

/* ---------------------------------------------------------------------
   9. selection: scorecards, percentages per pillar, evidence, flags, scores
   --------------------------------------------------------------------- */
/* one scorecard: the AI CV match or one panel member's interview scorecard;
   scored against the line's frozen profile (tbl_Line_Profile_Snapshot) */
EXEC (N'CREATE TABLE selection.tbl_Candidate_Evaluations (
    evaluation_id       UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Candidate_Evaluations_evaluation_id DEFAULT (NEWSEQUENTIALID()),
    requisition_line_id UNIQUEIDENTIFIER NOT NULL,
    candidate_id        UNIQUEIDENTIFIER NOT NULL,
    salary_grade_id     UNIQUEIDENTIFIER NOT NULL,
    stage_code          VARCHAR(9)       NOT NULL,
    source_code         VARCHAR(5)       NOT NULL,
    evaluator_user_id   UNIQUEIDENTIFIER NULL,
    ai_run_id           UNIQUEIDENTIFIER NULL,
    interview_id        UNIQUEIDENTIFIER NULL,
    round_no            TINYINT          NOT NULL CONSTRAINT DF_Candidate_Evaluations_round_no DEFAULT (1),
    status              VARCHAR(10)      NOT NULL CONSTRAINT DF_Candidate_Evaluations_status DEFAULT (''DRAFT''),
    total_score         DECIMAL(5,2)     NULL,
    submitted_at        DATETIME2(3)     NULL,
    created_at          DATETIME2(3)     NOT NULL CONSTRAINT DF_Candidate_Evaluations_created_at DEFAULT (SYSUTCDATETIME()),
    row_ver             ROWVERSION       NOT NULL,
    CONSTRAINT PK_Candidate_Evaluations PRIMARY KEY CLUSTERED (evaluation_id),
    CONSTRAINT FK_Candidate_Evaluations_Line FOREIGN KEY (requisition_line_id) REFERENCES requisition.tbl_Requisition_Lines (line_id),
    CONSTRAINT FK_Candidate_Evaluations_Candidate FOREIGN KEY (candidate_id) REFERENCES sourcing.tbl_Candidates (candidate_id),
    CONSTRAINT FK_Candidate_Evaluations_Grade FOREIGN KEY (salary_grade_id) REFERENCES grade.tbl_Grade_Benifit (salary_grade_id),
    CONSTRAINT FK_Candidate_Evaluations_Evaluator FOREIGN KEY (evaluator_user_id) REFERENCES auth.tbl_Users (user_id),
    CONSTRAINT FK_Candidate_Evaluations_AiRun FOREIGN KEY (ai_run_id) REFERENCES selection.tbl_AI_Runs (run_id),
    CONSTRAINT FK_Candidate_Evaluations_Interview FOREIGN KEY (interview_id) REFERENCES selection.tbl_Interviews (interview_id),
    CONSTRAINT CK_Candidate_Evaluations_Stage CHECK (stage_code IN (''CV'',''INTERVIEW'')),
    CONSTRAINT CK_Candidate_Evaluations_Source CHECK (source_code IN (''HUMAN'',''AI'')),
    CONSTRAINT CK_Candidate_Evaluations_Status CHECK (status IN (''DRAFT'',''SUBMITTED'',''WITHDRAWN'')),
    CONSTRAINT CK_Candidate_Evaluations_Actor CHECK ((source_code = ''HUMAN'' AND evaluator_user_id IS NOT NULL AND ai_run_id IS NULL) OR (source_code = ''AI'' AND ai_run_id IS NOT NULL AND evaluator_user_id IS NULL)),
    CONSTRAINT CK_Candidate_Evaluations_InterviewStage CHECK (stage_code = ''INTERVIEW'' OR interview_id IS NULL),
    CONSTRAINT CK_Candidate_Evaluations_Submitted CHECK (status <> ''SUBMITTED'' OR submitted_at IS NOT NULL),
    CONSTRAINT CK_Candidate_Evaluations_Total CHECK (total_score IS NULL OR total_score BETWEEN 0 AND 100)
)');
EXEC (N'CREATE NONCLUSTERED INDEX IX_Candidate_Evaluations_CandidateLine ON selection.tbl_Candidate_Evaluations (candidate_id, requisition_line_id, stage_code)');
EXEC (N'CREATE UNIQUE NONCLUSTERED INDEX IX_Candidate_Evaluations_HumanSubmitted ON selection.tbl_Candidate_Evaluations (candidate_id, requisition_line_id, stage_code, round_no, evaluator_user_id) WHERE status = ''SUBMITTED'' AND source_code = ''HUMAN''');
EXEC (N'CREATE NONCLUSTERED INDEX IX_Candidate_Evaluations_AiRun ON selection.tbl_Candidate_Evaluations (ai_run_id) WHERE ai_run_id IS NOT NULL');

/* the score per pillar: a percentage typed by the panel member or proposed by the AI
   for KNOW, SKIL, COMP, RESP; computed for CERT and EXPR. If a person changes an
   AI-proposed value, the AI value stays in ai_score_pct and remarks are required. */
EXEC (N'CREATE TABLE selection.tbl_Candidate_Evaluation_Pillar_Scores (
    evaluation_id  UNIQUEIDENTIFIER NOT NULL,
    pillar_code    VARCHAR(4)       NOT NULL,
    score_pct      DECIMAL(5,2)     NULL,
    ai_score_pct   DECIMAL(5,2)     NULL,
    remarks        NVARCHAR(500)    NULL,
    CONSTRAINT PK_Candidate_Evaluation_Pillar_Scores PRIMARY KEY CLUSTERED (evaluation_id, pillar_code),
    CONSTRAINT FK_Candidate_Evaluation_Pillar_Scores_Evaluation FOREIGN KEY (evaluation_id) REFERENCES selection.tbl_Candidate_Evaluations (evaluation_id),
    CONSTRAINT FK_Candidate_Evaluation_Pillar_Scores_Pillar FOREIGN KEY (pillar_code) REFERENCES masters.tbl_Attribute_Pillars (pillar_code),
    CONSTRAINT CK_Candidate_Evaluation_Pillar_Scores_Score CHECK (score_pct IS NULL OR score_pct BETWEEN 0 AND 100),
    CONSTRAINT CK_Candidate_Evaluation_Pillar_Scores_Ai CHECK (ai_score_pct IS NULL OR ai_score_pct BETWEEN 0 AND 100),
    CONSTRAINT CK_Candidate_Evaluation_Pillar_Scores_Remarks CHECK (ai_score_pct IS NULL OR score_pct IS NULL OR score_pct = ai_score_pct OR remarks IS NOT NULL)
)');

EXEC (N'CREATE TABLE selection.tbl_Interview_Plan_Items (
    plan_item_id    UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Interview_Plan_Items_plan_item_id DEFAULT (NEWSEQUENTIALID()),
    interview_id    UNIQUEIDENTIFIER NOT NULL,
    seq_no          TINYINT          NOT NULL,
    pillar_code     VARCHAR(4)       NOT NULL,
    question_text   NVARCHAR(500)    NOT NULL,
    is_core         BIT              NOT NULL CONSTRAINT DF_Interview_Plan_Items_is_core DEFAULT (1),
    basis_code      VARCHAR(10)      NOT NULL CONSTRAINT DF_Interview_Plan_Items_basis_code DEFAULT (''STANDARD''),
    time_budget_sec SMALLINT         NULL,
    evidence_state  VARCHAR(8)       NOT NULL CONSTRAINT DF_Interview_Plan_Items_evidence_state DEFAULT (''PENDING''),
    ai_run_id       UNIQUEIDENTIFIER NULL,
    CONSTRAINT PK_Interview_Plan_Items PRIMARY KEY CLUSTERED (plan_item_id),
    CONSTRAINT UQ_Interview_Plan_Items_Seq UNIQUE (interview_id, seq_no),
    CONSTRAINT FK_Interview_Plan_Items_Interview FOREIGN KEY (interview_id) REFERENCES selection.tbl_Interviews (interview_id),
    CONSTRAINT FK_Interview_Plan_Items_Pillar FOREIGN KEY (pillar_code) REFERENCES masters.tbl_Attribute_Pillars (pillar_code),
    CONSTRAINT FK_Interview_Plan_Items_AiRun FOREIGN KEY (ai_run_id) REFERENCES selection.tbl_AI_Runs (run_id),
    CONSTRAINT CK_Interview_Plan_Items_Basis CHECK (basis_code IN (''WEIGHT'',''CV_GAP'',''STANDARD'')),
    CONSTRAINT CK_Interview_Plan_Items_Evidence CHECK (evidence_state IN (''PENDING'',''PARTIAL'',''ENOUGH'',''NONE'')),
    CONSTRAINT CK_Interview_Plan_Items_Time CHECK (time_budget_sec IS NULL OR time_budget_sec > 0)
)');

EXEC (N'CREATE TABLE selection.tbl_Interview_Turns (
    turn_id        UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Interview_Turns_turn_id DEFAULT (NEWSEQUENTIALID()),
    interview_id   UNIQUEIDENTIFIER NOT NULL,
    seq_no         SMALLINT         NOT NULL,
    plan_item_id   UNIQUEIDENTIFIER NULL,
    speaker        VARCHAR(9)       NOT NULL,
    turn_kind      VARCHAR(9)       NOT NULL,
    turn_text      NVARCHAR(MAX)    NOT NULL,
    start_sec      INT              NULL,
    end_sec        INT              NULL,
    asr_confidence DECIMAL(3,2)     NULL,
    has_situation  BIT              NULL,
    has_own_action BIT              NULL,
    has_result     BIT              NULL,
    CONSTRAINT PK_Interview_Turns PRIMARY KEY CLUSTERED (turn_id),
    CONSTRAINT UQ_Interview_Turns_Seq UNIQUE (interview_id, seq_no),
    CONSTRAINT FK_Interview_Turns_Interview FOREIGN KEY (interview_id) REFERENCES selection.tbl_Interviews (interview_id),
    CONSTRAINT FK_Interview_Turns_PlanItem FOREIGN KEY (plan_item_id) REFERENCES selection.tbl_Interview_Plan_Items (plan_item_id),
    CONSTRAINT CK_Interview_Turns_Speaker CHECK ((speaker = ''AI'' AND turn_kind IN (''QUESTION'',''FOLLOW_UP'')) OR (speaker = ''CANDIDATE'' AND turn_kind = ''ANSWER'')),
    CONSTRAINT CK_Interview_Turns_AnswerFlags CHECK (turn_kind = ''ANSWER'' OR (has_situation IS NULL AND has_own_action IS NULL AND has_result IS NULL)),
    CONSTRAINT CK_Interview_Turns_Time CHECK (end_sec IS NULL OR start_sec IS NULL OR end_sec >= start_sec),
    CONSTRAINT CK_Interview_Turns_Asr CHECK (asr_confidence IS NULL OR asr_confidence BETWEEN 0 AND 1)
)');

/* the quote behind a pillar score: CV lines or an interview turn, never both */
EXEC (N'CREATE TABLE selection.tbl_Candidate_Score_Evidence (
    evidence_id    UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Candidate_Score_Evidence_evidence_id DEFAULT (NEWSEQUENTIALID()),
    evaluation_id  UNIQUEIDENTIFIER NOT NULL,
    pillar_code    VARCHAR(4)       NOT NULL,
    source_type    VARCHAR(10)      NOT NULL,
    cv_file_id     UNIQUEIDENTIFIER NULL,
    cv_page        SMALLINT         NULL,
    cv_line_from   SMALLINT         NULL,
    cv_line_to     SMALLINT         NULL,
    turn_id        UNIQUEIDENTIFIER NULL,
    quote          NVARCHAR(500)    NOT NULL,
    CONSTRAINT PK_Candidate_Score_Evidence PRIMARY KEY CLUSTERED (evidence_id),
    CONSTRAINT FK_Candidate_Score_Evidence_Score FOREIGN KEY (evaluation_id, pillar_code) REFERENCES selection.tbl_Candidate_Evaluation_Pillar_Scores (evaluation_id, pillar_code),
    CONSTRAINT FK_Candidate_Score_Evidence_Turn FOREIGN KEY (turn_id) REFERENCES selection.tbl_Interview_Turns (turn_id),
    CONSTRAINT CK_Candidate_Score_Evidence_Source CHECK (source_type IN (''CV'',''TRANSCRIPT'')),
    CONSTRAINT CK_Candidate_Score_Evidence_Target CHECK ((source_type = ''CV'' AND cv_file_id IS NOT NULL AND cv_line_from IS NOT NULL AND cv_line_to IS NOT NULL AND turn_id IS NULL) OR (source_type = ''TRANSCRIPT'' AND turn_id IS NOT NULL AND cv_file_id IS NULL AND cv_page IS NULL AND cv_line_from IS NULL AND cv_line_to IS NULL)),
    CONSTRAINT CK_Candidate_Score_Evidence_Lines CHECK (cv_line_to IS NULL OR cv_line_from IS NULL OR cv_line_to >= cv_line_from)
)');
EXEC (N'CREATE NONCLUSTERED INDEX IX_Candidate_Score_Evidence_Score ON selection.tbl_Candidate_Score_Evidence (evaluation_id, pillar_code)');

EXEC (N'CREATE TABLE selection.tbl_Candidate_Flags (
    flag_id             UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Candidate_Flags_flag_id DEFAULT (NEWSEQUENTIALID()),
    requisition_line_id UNIQUEIDENTIFIER NOT NULL,
    candidate_id        UNIQUEIDENTIFIER NOT NULL,
    evaluation_id       UNIQUEIDENTIFIER NULL,
    flag_code           VARCHAR(30)      NOT NULL,
    pillar_code         VARCHAR(4)       NULL,
    detail              NVARCHAR(300)    NULL,
    raised_at           DATETIME2(3)     NOT NULL CONSTRAINT DF_Candidate_Flags_raised_at DEFAULT (SYSUTCDATETIME()),
    cleared_by          UNIQUEIDENTIFIER NULL,
    cleared_at          DATETIME2(3)     NULL,
    clear_reason        NVARCHAR(300)    NULL,
    CONSTRAINT PK_Candidate_Flags PRIMARY KEY CLUSTERED (flag_id),
    CONSTRAINT FK_Candidate_Flags_Line FOREIGN KEY (requisition_line_id) REFERENCES requisition.tbl_Requisition_Lines (line_id),
    CONSTRAINT FK_Candidate_Flags_Candidate FOREIGN KEY (candidate_id) REFERENCES sourcing.tbl_Candidates (candidate_id),
    CONSTRAINT FK_Candidate_Flags_Evaluation FOREIGN KEY (evaluation_id) REFERENCES selection.tbl_Candidate_Evaluations (evaluation_id),
    CONSTRAINT FK_Candidate_Flags_Type FOREIGN KEY (flag_code) REFERENCES masters.tbl_Flag_Type (flag_code),
    CONSTRAINT FK_Candidate_Flags_Pillar FOREIGN KEY (pillar_code) REFERENCES masters.tbl_Attribute_Pillars (pillar_code),
    CONSTRAINT FK_Candidate_Flags_ClearedBy FOREIGN KEY (cleared_by) REFERENCES auth.tbl_Users (user_id),
    CONSTRAINT CK_Candidate_Flags_Cleared CHECK ((cleared_by IS NULL AND cleared_at IS NULL AND clear_reason IS NULL) OR (cleared_by IS NOT NULL AND cleared_at IS NOT NULL AND clear_reason IS NOT NULL))
)');
EXEC (N'CREATE NONCLUSTERED INDEX IX_Candidate_Flags_CandidateLine ON selection.tbl_Candidate_Flags (candidate_id, requisition_line_id)');

EXEC (N'CREATE TABLE selection.tbl_Candidate_Final_Scores (
    final_score_id      UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Candidate_Final_Scores_final_score_id DEFAULT (NEWSEQUENTIALID()),
    requisition_line_id UNIQUEIDENTIFIER NOT NULL,
    candidate_id        UNIQUEIDENTIFIER NOT NULL,
    stage_code          VARCHAR(9)       NOT NULL,
    round_no            TINYINT          NOT NULL CONSTRAINT DF_Candidate_Final_Scores_round_no DEFAULT (1),
    final_score         DECIMAL(5,2)     NOT NULL,
    confidence_code     VARCHAR(6)       NULL,
    computed_at         DATETIME2(3)     NOT NULL CONSTRAINT DF_Candidate_Final_Scores_computed_at DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Candidate_Final_Scores PRIMARY KEY CLUSTERED (final_score_id),
    CONSTRAINT UQ_Candidate_Final_Scores_Batch UNIQUE (requisition_line_id, candidate_id, stage_code, round_no),
    CONSTRAINT FK_Candidate_Final_Scores_Line FOREIGN KEY (requisition_line_id) REFERENCES requisition.tbl_Requisition_Lines (line_id),
    CONSTRAINT FK_Candidate_Final_Scores_Candidate FOREIGN KEY (candidate_id) REFERENCES sourcing.tbl_Candidates (candidate_id),
    CONSTRAINT FK_Candidate_Final_Scores_Confidence FOREIGN KEY (confidence_code) REFERENCES masters.tbl_Confidence_Level (confidence_code),
    CONSTRAINT CK_Candidate_Final_Scores_Stage CHECK (stage_code IN (''CV'',''INTERVIEW'')),
    CONSTRAINT CK_Candidate_Final_Scores_Score CHECK (final_score BETWEEN 0 AND 100)
)');

/* ---------------------------------------------------------------------
   10. selection: shortlist, panel, decisions, audit
   --------------------------------------------------------------------- */
EXEC (N'CREATE TABLE selection.tbl_Shortlist (
    requisition_line_id UNIQUEIDENTIFIER NOT NULL,
    candidate_id        UNIQUEIDENTIFIER NOT NULL,
    proposed_rank       SMALLINT         NULL,
    match_score         DECIMAL(5,2)     NULL,
    confidence_code     VARCHAR(6)       NULL,
    decision_code       VARCHAR(12)      NOT NULL CONSTRAINT DF_Shortlist_decision_code DEFAULT (''PROPOSED''),
    decided_by          UNIQUEIDENTIFIER NULL,
    decided_at          DATETIME2(3)     NULL,
    CONSTRAINT PK_Shortlist PRIMARY KEY CLUSTERED (requisition_line_id, candidate_id),
    CONSTRAINT FK_Shortlist_Line FOREIGN KEY (requisition_line_id) REFERENCES requisition.tbl_Requisition_Lines (line_id),
    CONSTRAINT FK_Shortlist_Candidate FOREIGN KEY (candidate_id) REFERENCES sourcing.tbl_Candidates (candidate_id),
    CONSTRAINT FK_Shortlist_Confidence FOREIGN KEY (confidence_code) REFERENCES masters.tbl_Confidence_Level (confidence_code),
    CONSTRAINT FK_Shortlist_DecidedBy FOREIGN KEY (decided_by) REFERENCES auth.tbl_Users (user_id),
    CONSTRAINT CK_Shortlist_Decision CHECK (decision_code IN (''PROPOSED'',''SELECTED'',''NOT_SELECTED'')),
    CONSTRAINT CK_Shortlist_Decided CHECK (decision_code = ''PROPOSED'' OR (decided_by IS NOT NULL AND decided_at IS NOT NULL)),
    CONSTRAINT CK_Shortlist_Rank CHECK (proposed_rank IS NULL OR proposed_rank > 0),
    CONSTRAINT CK_Shortlist_Score CHECK (match_score IS NULL OR match_score BETWEEN 0 AND 100)
)');

EXEC (N'CREATE TABLE selection.tbl_Interview_Panel (
    interview_id     UNIQUEIDENTIFIER NOT NULL,
    user_id          UNIQUEIDENTIFIER NOT NULL,
    is_lead          BIT              NOT NULL CONSTRAINT DF_Interview_Panel_is_lead DEFAULT (0),
    scorecard_state  VARCHAR(11)      NOT NULL CONSTRAINT DF_Interview_Panel_scorecard_state DEFAULT (''NOT_STARTED''),
    evaluation_id    UNIQUEIDENTIFIER NULL,
    added_by         UNIQUEIDENTIFIER NULL,
    added_at         DATETIME2(3)     NOT NULL CONSTRAINT DF_Interview_Panel_added_at DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Interview_Panel PRIMARY KEY CLUSTERED (interview_id, user_id),
    CONSTRAINT FK_Interview_Panel_Interview FOREIGN KEY (interview_id) REFERENCES selection.tbl_Interviews (interview_id),
    CONSTRAINT FK_Interview_Panel_User FOREIGN KEY (user_id) REFERENCES auth.tbl_Users (user_id),
    CONSTRAINT FK_Interview_Panel_Evaluation FOREIGN KEY (evaluation_id) REFERENCES selection.tbl_Candidate_Evaluations (evaluation_id),
    CONSTRAINT FK_Interview_Panel_AddedBy FOREIGN KEY (added_by) REFERENCES auth.tbl_Users (user_id),
    CONSTRAINT CK_Interview_Panel_State CHECK (scorecard_state IN (''NOT_STARTED'',''DRAFT'',''SUBMITTED'',''WITHDRAWN'')),
    CONSTRAINT CK_Interview_Panel_Evaluation CHECK (scorecard_state = ''NOT_STARTED'' OR evaluation_id IS NOT NULL)
)');
EXEC (N'CREATE UNIQUE NONCLUSTERED INDEX IX_Interview_Panel_OneLead ON selection.tbl_Interview_Panel (interview_id) WHERE is_lead = 1');
EXEC (N'CREATE NONCLUSTERED INDEX IX_Interview_Panel_User ON selection.tbl_Interview_Panel (user_id, scorecard_state)');

EXEC (N'CREATE TABLE selection.tbl_Selection_Decisions (
    decision_id         UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Selection_Decisions_decision_id DEFAULT (NEWSEQUENTIALID()),
    requisition_line_id UNIQUEIDENTIFIER NOT NULL,
    candidate_id        UNIQUEIDENTIFIER NOT NULL,
    decision_code       VARCHAR(12)      NOT NULL,
    final_score         DECIMAL(5,2)     NULL,
    confidence_code     VARCHAR(6)       NULL,
    decided_by          UNIQUEIDENTIFIER NOT NULL,
    decided_at          DATETIME2(3)     NOT NULL CONSTRAINT DF_Selection_Decisions_decided_at DEFAULT (SYSUTCDATETIME()),
    reason              NVARCHAR(500)    NULL,
    CONSTRAINT PK_Selection_Decisions PRIMARY KEY CLUSTERED (decision_id),
    CONSTRAINT UQ_Selection_Decisions_LineCandidate UNIQUE (requisition_line_id, candidate_id),
    CONSTRAINT FK_Selection_Decisions_Line FOREIGN KEY (requisition_line_id) REFERENCES requisition.tbl_Requisition_Lines (line_id),
    CONSTRAINT FK_Selection_Decisions_Candidate FOREIGN KEY (candidate_id) REFERENCES sourcing.tbl_Candidates (candidate_id),
    CONSTRAINT FK_Selection_Decisions_Confidence FOREIGN KEY (confidence_code) REFERENCES masters.tbl_Confidence_Level (confidence_code),
    CONSTRAINT FK_Selection_Decisions_DecidedBy FOREIGN KEY (decided_by) REFERENCES auth.tbl_Users (user_id),
    CONSTRAINT CK_Selection_Decisions_Decision CHECK (decision_code IN (''SELECTED'',''NOT_SELECTED'')),
    CONSTRAINT CK_Selection_Decisions_Score CHECK (final_score IS NULL OR final_score BETWEEN 0 AND 100)
)');

EXEC (N'CREATE TABLE selection.tbl_Selection_Audit (
    audit_id       BIGINT IDENTITY(1,1) NOT NULL,
    entity_type    VARCHAR(30)      NOT NULL,
    entity_id      UNIQUEIDENTIFIER NOT NULL,
    action_code    VARCHAR(30)      NOT NULL,
    actor_type     VARCHAR(6)       NOT NULL,
    actor_user_id  UNIQUEIDENTIFIER NULL,
    ai_run_id      UNIQUEIDENTIFIER NULL,
    reason         NVARCHAR(500)    NULL,
    at_utc         DATETIME2(3)     NOT NULL CONSTRAINT DF_Selection_Audit_at_utc DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Selection_Audit PRIMARY KEY CLUSTERED (audit_id),
    CONSTRAINT FK_Selection_Audit_Actor FOREIGN KEY (actor_user_id) REFERENCES auth.tbl_Users (user_id),
    CONSTRAINT FK_Selection_Audit_AiRun FOREIGN KEY (ai_run_id) REFERENCES selection.tbl_AI_Runs (run_id),
    CONSTRAINT CK_Selection_Audit_ActorType CHECK (actor_type IN (''USER'',''AI'',''SYSTEM'')),
    CONSTRAINT CK_Selection_Audit_Actor CHECK ((actor_type = ''USER'' AND actor_user_id IS NOT NULL) OR (actor_type = ''AI'' AND ai_run_id IS NOT NULL) OR actor_type = ''SYSTEM'')
)');
EXEC (N'CREATE NONCLUSTERED INDEX IX_Selection_Audit_Entity ON selection.tbl_Selection_Audit (entity_type, entity_id)');

/* ---------------------------------------------------------------------
   11. screening: outcome per CV, audit (unchanged from version 2)
   --------------------------------------------------------------------- */
EXEC (N'CREATE TABLE screening.tbl_Candidate_Screening (
    screening_id          UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_Candidate_Screening_screening_id DEFAULT (NEWSEQUENTIALID()),
    candidate_id          UNIQUEIDENTIFIER NOT NULL,
    requisition_line_id   UNIQUEIDENTIFIER NOT NULL,
    rule_set_id           UNIQUEIDENTIFIER NOT NULL,
    nationality_enc       VARBINARY(64)    NULL,
    birth_date_enc        VARBINARY(64)    NULL,
    gender_enc            VARBINARY(16)    NULL,
    extraction_confidence DECIMAL(3,2)     NULL,
    outcome_code          VARCHAR(12)      NOT NULL,
    failed_rule_id        UNIQUEIDENTIFIER NULL,
    prioritised           BIT              NOT NULL CONSTRAINT DF_Candidate_Screening_prioritised DEFAULT (0),
    decided_by            UNIQUEIDENTIFIER NULL,
    decided_at            DATETIME2(3)     NULL,
    review_note           NVARCHAR(500)    NULL,
    CONSTRAINT PK_Candidate_Screening PRIMARY KEY CLUSTERED (screening_id),
    CONSTRAINT UQ_Candidate_Screening_CandidateLine UNIQUE (candidate_id, requisition_line_id),
    CONSTRAINT FK_Candidate_Screening_Candidate FOREIGN KEY (candidate_id) REFERENCES sourcing.tbl_Candidates (candidate_id),
    CONSTRAINT FK_Candidate_Screening_Line FOREIGN KEY (requisition_line_id) REFERENCES requisition.tbl_Requisition_Lines (line_id),
    CONSTRAINT FK_Candidate_Screening_RuleSet FOREIGN KEY (rule_set_id) REFERENCES screening.tbl_Eligibility_Rule_Sets (rule_set_id),
    CONSTRAINT FK_Candidate_Screening_FailedRule FOREIGN KEY (failed_rule_id) REFERENCES screening.tbl_Eligibility_Rules (rule_id),
    CONSTRAINT CK_Candidate_Screening_Outcome CHECK (outcome_code IN (''ELIGIBLE'',''NOT_ELIGIBLE'',''NEEDS_REVIEW'')),
    CONSTRAINT CK_Candidate_Screening_Failed CHECK (outcome_code = ''NOT_ELIGIBLE'' OR failed_rule_id IS NULL),
    CONSTRAINT CK_Candidate_Screening_Confidence CHECK (extraction_confidence IS NULL OR extraction_confidence BETWEEN 0 AND 1)
)');

EXEC (N'CREATE TABLE screening.tbl_Screening_Audit (
    audit_id       BIGINT IDENTITY(1,1) NOT NULL,
    entity_type    VARCHAR(30)      NOT NULL,
    entity_id      UNIQUEIDENTIFIER NOT NULL,
    action_code    VARCHAR(30)      NOT NULL,
    actor_user_id  UNIQUEIDENTIFIER NULL,
    reason         NVARCHAR(500)    NULL,
    at_utc         DATETIME2(3)     NOT NULL CONSTRAINT DF_Screening_Audit_at_utc DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Screening_Audit PRIMARY KEY CLUSTERED (audit_id)
)');
EXEC (N'CREATE NONCLUSTERED INDEX IX_Screening_Audit_Entity ON screening.tbl_Screening_Audit (entity_type, entity_id)');

/* ---------------------------------------------------------------------
   V. Verify before committing
   --------------------------------------------------------------------- */
DECLARE @missing NVARCHAR(2000) = N'';
SELECT @missing = ISNULL(STRING_AGG(v.s + N'.' + v.t, N', '), N'')
FROM @v3 v WHERE OBJECT_ID(QUOTENAME(v.s)+N'.'+QUOTENAME(v.t), N'U') IS NULL;
IF @missing <> N''
   OR COL_LENGTH(N'masters.tbl_Job_Family', N'jd_version_no') IS NULL
   OR OBJECT_ID(N'selection.tbl_Pillar_Weights', N'U') IS NOT NULL
   OR OBJECT_ID(N'selection.tbl_Selection_Profiles', N'U') IS NOT NULL
BEGIN
    SET @msg = N'Final check failed. Missing: ' + @missing + N'. Rolled back.';
    THROW 55004, @msg, 1;
END;

COMMIT TRAN;

/* ---------------------------------------------------------------------
   R. Report
   --------------------------------------------------------------------- */
SELECT v.s AS schema_name, COUNT(*) AS kscr_tables
FROM @v3 v WHERE OBJECT_ID(QUOTENAME(v.s)+N'.'+QUOTENAME(v.t), N'U') IS NOT NULL
GROUP BY v.s ORDER BY v.s;


SELECT COUNT(*) AS foreign_keys_not_trusted
FROM sys.foreign_keys WHERE is_not_trusted = 1 AND SCHEMA_NAME(schema_id) IN (N'selection', N'screening');
