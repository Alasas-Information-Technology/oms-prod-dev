/* =====================================================================
   Requisition flow v2 (route advice), part 1 of 2: tables
   Database : DIEZ-BUILD-DB (development)
   Source   : REQUISITION-FLOW-V2-SPEC.md (section 8, data model)

   WHAT IT DOES
     Creates 8 tables:
       masters      4   Contract_Routes, Request_Factors,
                        Request_Factor_Options, Request_Level_Bands
       requisition  4   Requisition_Factor_Values, Route_Advice,
                        Route_Advice_Scores, Route_Choices
     Adds 8 columns to requisition.tbl_Requisitions:
       preferred_route_code, chosen_route_code, recommended_route_code,
       advice_decision, wizard_step, brief_text, handler_user_id, approved_at
     Nothing else in the database is changed. The approval engine tables,
     the selection engine tables and the FLEXIS proof-of-concept tables
     in dbo are not touched. The dbo tables are not used by OMS.

   HOW TO RUN
     Run the whole file in one go. There is no GO, so it also works from
     a driver that does not understand GO. Everything is one transaction.
     Then run part 2 (requisition-flow-02-seed-views.sql).
     Take a copy of the database first, as with every change.

   IF YOU RUN IT TWICE
     Everything present  -> prints a message and stops, nothing changes.
     Some but not all    -> stops with error 55303 and lists what is there.
     Nothing present     -> installs.

   ERROR NUMBERS (part 1)
     55301 a table this script depends on is missing
     55302 not used
     55303 half-installed
     55304 count check failed after the install

   NAMES AND KEYS
     Lookup tables use a text code as the key (as approval.tbl_Subject_Types
     does). Transaction tables use UNIQUEIDENTIFIER with NEWSEQUENTIALID().
     Constraints are named PK_, FK_, CK_, UQ_, DF_, IX_ followed by the table
     name without tbl_. New tables use DATETIME2(3) and SYSUTCDATETIME().
     Money columns are DECIMAL(18,2), as everywhere else in the requisition
     module; the wire format stays integer minor units (fils).

   DECISIONS YOU CAN CHANGE
     1. One row per answer in Requisition_Factor_Values (not one wide row).
        A composite foreign key keeps every answer inside the option list,
        and a new question needs a row in Request_Factors, not a new column.
     2. Contract_Routes has a check that CAPEX goes with MANPOWER and OPEX
        goes with OUTSOURCE or TECHNOLOGY. It is the rule in the demo video.
        Drop CK_Contract_Routes_Funding_Spend if a future route breaks it.
     3. Route_Advice keeps the input and the model output as JSON so an
        advice can be audited later. The need text typed by the manager is
        in input_json. Treat it as personal data: no free text of a person
        should be typed there (the screen says so).
     4. Route_Choices is append-only (trigger in part 2). A change of mind
        is a new row, never an edit.
     5. The 8 new columns on tbl_Requisitions are NULL for rows created by
        the old create flow.
   ===================================================================== */

SET NOCOUNT ON;
SET XACT_ABORT ON;

/* ---------------------------------------------------------------------
   0. Preflight. Nothing is changed until all of this passes.
   --------------------------------------------------------------------- */
DECLARE @msg NVARCHAR(2000);

IF OBJECT_ID(N'requisition.tbl_Requisitions', N'U') IS NULL
   OR OBJECT_ID(N'requisition.tbl_Requisition_Lines', N'U') IS NULL
   OR OBJECT_ID(N'masters.tbl_Org_Unit', N'U') IS NULL
   OR OBJECT_ID(N'masters.tbl_Job_Family', N'U') IS NULL
   OR OBJECT_ID(N'vendor.tbl_Job_Grades', N'U') IS NULL
   OR OBJECT_ID(N'auth.tbl_Users', N'U') IS NULL
    THROW 55301, N'A table this script depends on is missing (requisition.tbl_Requisitions, tbl_Requisition_Lines, masters.tbl_Org_Unit, masters.tbl_Job_Family, vendor.tbl_Job_Grades or auth.tbl_Users). Check you are in DIEZ-BUILD-DB, and that masters-selection-lookups.sql has been run (it creates masters.tbl_Job_Family).', 1;

-- All 8 tables and all 8 columns, or none. A half-installed set is stopped, not patched.
DECLARE @expected TABLE (item_kind VARCHAR(6), schema_name SYSNAME, table_name SYSNAME, column_name SYSNAME NULL);
INSERT INTO @expected (item_kind, schema_name, table_name, column_name) VALUES
    ('TABLE',  'masters',     'tbl_Contract_Routes',            NULL),
    ('TABLE',  'masters',     'tbl_Request_Factors',            NULL),
    ('TABLE',  'masters',     'tbl_Request_Factor_Options',     NULL),
    ('TABLE',  'masters',     'tbl_Request_Level_Bands',        NULL),
    ('TABLE',  'requisition', 'tbl_Requisition_Factor_Values',  NULL),
    ('TABLE',  'requisition', 'tbl_Route_Advice',               NULL),
    ('TABLE',  'requisition', 'tbl_Route_Advice_Scores',        NULL),
    ('TABLE',  'requisition', 'tbl_Route_Choices',              NULL),
    ('COLUMN', 'requisition', 'tbl_Requisitions', 'preferred_route_code'),
    ('COLUMN', 'requisition', 'tbl_Requisitions', 'chosen_route_code'),
    ('COLUMN', 'requisition', 'tbl_Requisitions', 'recommended_route_code'),
    ('COLUMN', 'requisition', 'tbl_Requisitions', 'advice_decision'),
    ('COLUMN', 'requisition', 'tbl_Requisitions', 'wizard_step'),
    ('COLUMN', 'requisition', 'tbl_Requisitions', 'brief_text'),
    ('COLUMN', 'requisition', 'tbl_Requisitions', 'handler_user_id'),
    ('COLUMN', 'requisition', 'tbl_Requisitions', 'approved_at');

DECLARE @present INT =
    (SELECT COUNT(*) FROM @expected e
      WHERE (e.item_kind = 'TABLE'  AND OBJECT_ID(QUOTENAME(e.schema_name) + N'.' + QUOTENAME(e.table_name), N'U') IS NOT NULL)
         OR (e.item_kind = 'COLUMN' AND COL_LENGTH(QUOTENAME(e.schema_name) + N'.' + QUOTENAME(e.table_name), e.column_name) IS NOT NULL));

IF @present = 16
BEGIN
    PRINT N'All 8 tables and 8 columns of the requisition flow v2 already exist. Nothing to do.';
    RETURN;
END;

IF @present > 0
BEGIN
    SELECT @msg = N'Only ' + CAST(@present AS NVARCHAR(10)) + N' of 16 items exist (8 tables, 8 columns). Stopped without changing anything. Present: '
        + STRING_AGG(e.schema_name + N'.' + e.table_name + ISNULL(N'.' + e.column_name, N''), N', ')
    FROM @expected e
    WHERE (e.item_kind = 'TABLE'  AND OBJECT_ID(QUOTENAME(e.schema_name) + N'.' + QUOTENAME(e.table_name), N'U') IS NOT NULL)
       OR (e.item_kind = 'COLUMN' AND COL_LENGTH(QUOTENAME(e.schema_name) + N'.' + QUOTENAME(e.table_name), e.column_name) IS NOT NULL);
    THROW 55303, @msg, 1;
END;

/* ---------------------------------------------------------------------
   1. Create everything in one transaction. Any error rolls it all back.
   --------------------------------------------------------------------- */
BEGIN TRAN;

/*  1. masters.tbl_Contract_Routes
       The seven ways to get the work done: F Full Time, L Limited Term, E Expert,
       X Seasonal, I Interim, S Specific, AI AI Agent. Maintained by Flexible Workforce.
       owner_org_unit_id / default_owner_user_id say who owns a request once it is approved.
   ---------------------------------------------------------------------- */
CREATE TABLE masters.tbl_Contract_Routes (
    route_code               VARCHAR(4) NOT NULL,
    route_name               NVARCHAR(60) NOT NULL,
    tagline                  NVARCHAR(160) NULL,
    description              NVARCHAR(500) NULL,
    funding_class            VARCHAR(5) NOT NULL,
    spend_type               VARCHAR(12) NOT NULL,
    cost_model               NVARCHAR(100) NULL,
    start_text               NVARCHAR(60) NULL,
    commitment_text          NVARCHAR(60) NULL,
    owner_team_name          NVARCHAR(100) NULL,
    owner_org_unit_id        UNIQUEIDENTIFIER NULL,
    default_owner_user_id    UNIQUEIDENTIFIER NULL,
    display_order            TINYINT NOT NULL
      CONSTRAINT DF_Contract_Routes_display_order DEFAULT (0),
    is_active                BIT NOT NULL
      CONSTRAINT DF_Contract_Routes_is_active DEFAULT (1),
    created_at               DATETIME2(3) NOT NULL
      CONSTRAINT DF_Contract_Routes_created_at DEFAULT (SYSUTCDATETIME()),
    modified_at              DATETIME2(3) NULL,
    CONSTRAINT PK_Contract_Routes PRIMARY KEY CLUSTERED (route_code),
    CONSTRAINT CK_Contract_Routes_Funding CHECK (funding_class IN ('CAPEX','OPEX')),
    CONSTRAINT CK_Contract_Routes_Spend CHECK (spend_type IN ('MANPOWER','OUTSOURCE','TECHNOLOGY')),
    CONSTRAINT CK_Contract_Routes_Funding_Spend CHECK (
        (funding_class = 'CAPEX' AND spend_type = 'MANPOWER')
     OR (funding_class = 'OPEX'  AND spend_type IN ('OUTSOURCE','TECHNOLOGY'))),
    CONSTRAINT FK_Contract_Routes_Owner_Unit FOREIGN KEY (owner_org_unit_id) REFERENCES masters.tbl_Org_Unit (org_unit_id),
    CONSTRAINT FK_Contract_Routes_Owner_User FOREIGN KEY (default_owner_user_id) REFERENCES auth.tbl_Users (user_id)
);

/*  2. masters.tbl_Request_Factors
       The questions of the wizard. Nine questions in six groups:
       1 Brain (type, level, area), 2 Location, 3 Speed, 4 Working hours,
       5 Situation (situation, duration), 6 Cost.
   ---------------------------------------------------------------------- */
CREATE TABLE masters.tbl_Request_Factors (
    factor_code              VARCHAR(20) NOT NULL,
    factor_group             TINYINT NOT NULL,
    group_name               NVARCHAR(40) NOT NULL,
    question_text            NVARCHAR(150) NOT NULL,
    is_required              BIT NOT NULL
      CONSTRAINT DF_Request_Factors_is_required DEFAULT (1),
    display_order            TINYINT NOT NULL
      CONSTRAINT DF_Request_Factors_display_order DEFAULT (0),
    is_active                BIT NOT NULL
      CONSTRAINT DF_Request_Factors_is_active DEFAULT (1),
    CONSTRAINT PK_Request_Factors PRIMARY KEY CLUSTERED (factor_code),
    CONSTRAINT CK_Request_Factors_Group CHECK (factor_group BETWEEN 1 AND 6)
);

/*  3. masters.tbl_Request_Factor_Options
       The cards under each question. keywords (words separated by |) let the brief reader
       suggest an option from the text the manager typed. planning_months is used only for the
       DURATION question (cost estimate). job_family_id is used only for the BRAIN_AREA question
       and links an area to a job family for the selection engine.
   ---------------------------------------------------------------------- */
CREATE TABLE masters.tbl_Request_Factor_Options (
    factor_code              VARCHAR(20) NOT NULL,
    option_code              VARCHAR(30) NOT NULL,
    option_label             NVARCHAR(80) NOT NULL,
    hint                     NVARCHAR(200) NULL,
    keywords                 NVARCHAR(400) NULL,
    planning_months          DECIMAL(5,1) NULL,
    job_family_id            VARCHAR(20) NULL,
    display_order            TINYINT NOT NULL
      CONSTRAINT DF_Request_Factor_Options_display_order DEFAULT (0),
    is_active                BIT NOT NULL
      CONSTRAINT DF_Request_Factor_Options_is_active DEFAULT (1),
    CONSTRAINT PK_Request_Factor_Options PRIMARY KEY CLUSTERED (factor_code, option_code),
    CONSTRAINT FK_Request_Factor_Options_Factor FOREIGN KEY (factor_code) REFERENCES masters.tbl_Request_Factors (factor_code),
    CONSTRAINT FK_Request_Factor_Options_Family FOREIGN KEY (job_family_id) REFERENCES masters.tbl_Job_Family (job_family_id),
    CONSTRAINT CK_Request_Factor_Options_Months CHECK (planning_months IS NULL OR planning_months > 0)
);
CREATE NONCLUSTERED INDEX IX_Request_Factor_Options_Family
    ON masters.tbl_Request_Factor_Options (job_family_id) WHERE job_family_id IS NOT NULL;

/*  4. masters.tbl_Request_Level_Bands
       Monthly cost band per seniority level, used for the indicative cost of a request.
       Fill monthly_min and monthly_max by hand, or set job_grade_id and the band comes from
       vendor.tbl_Job_Grades. The manual figures win when both are present. While a level has
       neither, the request shows "cost not estimated" and the budget owner is told so.
   ---------------------------------------------------------------------- */
CREATE TABLE masters.tbl_Request_Level_Bands (
    factor_code              VARCHAR(20) NOT NULL
      CONSTRAINT DF_Request_Level_Bands_factor_code DEFAULT ('BRAIN_LEVEL'),
    level_option_code        VARCHAR(30) NOT NULL,
    job_grade_id             UNIQUEIDENTIFIER NULL,
    monthly_min              DECIMAL(18,2) NULL,
    monthly_max              DECIMAL(18,2) NULL,
    basis_note               NVARCHAR(200) NULL,
    modified_at              DATETIME2(3) NULL,
    modified_by              UNIQUEIDENTIFIER NULL,
    CONSTRAINT PK_Request_Level_Bands PRIMARY KEY CLUSTERED (level_option_code),
    CONSTRAINT CK_Request_Level_Bands_Factor CHECK (factor_code = 'BRAIN_LEVEL'),
    CONSTRAINT FK_Request_Level_Bands_Option FOREIGN KEY (factor_code, level_option_code)
        REFERENCES masters.tbl_Request_Factor_Options (factor_code, option_code),
    CONSTRAINT FK_Request_Level_Bands_Grade FOREIGN KEY (job_grade_id) REFERENCES vendor.tbl_Job_Grades (job_grade_id),
    CONSTRAINT FK_Request_Level_Bands_Modified_By FOREIGN KEY (modified_by) REFERENCES auth.tbl_Users (user_id),
    CONSTRAINT CK_Request_Level_Bands_Range CHECK (
        (monthly_min IS NULL AND monthly_max IS NULL)
     OR (monthly_min IS NOT NULL AND monthly_max IS NOT NULL AND monthly_min >= 0 AND monthly_max >= monthly_min))
);

/*  5. Columns added to requisition.tbl_Requisitions (skipped if already there).
       The old create flow leaves them NULL.
         preferred_route_code    the route the manager had in mind (NULL = not sure)
         chosen_route_code       the route the request goes forward with
         recommended_route_code  the route the advice recommended (snapshot)
         advice_decision         FOLLOWED, OVERRIDDEN or NO_ADVICE
         wizard_step             1 to 8, where the manager stopped in the wizard
         brief_text              the brief the manager confirmed (snapshot at submit)
         handler_user_id         who owns the request after approval
         approved_at             when the last approval was given
   ---------------------------------------------------------------------- */
IF COL_LENGTH(N'requisition.tbl_Requisitions', N'preferred_route_code') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisitions ADD preferred_route_code VARCHAR(4) NULL');
IF COL_LENGTH(N'requisition.tbl_Requisitions', N'chosen_route_code') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisitions ADD chosen_route_code VARCHAR(4) NULL');
IF COL_LENGTH(N'requisition.tbl_Requisitions', N'recommended_route_code') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisitions ADD recommended_route_code VARCHAR(4) NULL');
IF COL_LENGTH(N'requisition.tbl_Requisitions', N'advice_decision') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisitions ADD advice_decision VARCHAR(10) NULL');
IF COL_LENGTH(N'requisition.tbl_Requisitions', N'wizard_step') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisitions ADD wizard_step TINYINT NULL');
IF COL_LENGTH(N'requisition.tbl_Requisitions', N'brief_text') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisitions ADD brief_text NVARCHAR(1500) NULL');
IF COL_LENGTH(N'requisition.tbl_Requisitions', N'handler_user_id') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisitions ADD handler_user_id UNIQUEIDENTIFIER NULL');
IF COL_LENGTH(N'requisition.tbl_Requisitions', N'approved_at') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisitions ADD approved_at DATETIME2(3) NULL');

IF OBJECT_ID(N'requisition.FK_Requisitions_Preferred_Route', N'F') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisitions ADD CONSTRAINT FK_Requisitions_Preferred_Route
            FOREIGN KEY (preferred_route_code) REFERENCES masters.tbl_Contract_Routes (route_code)');
IF OBJECT_ID(N'requisition.FK_Requisitions_Chosen_Route', N'F') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisitions ADD CONSTRAINT FK_Requisitions_Chosen_Route
            FOREIGN KEY (chosen_route_code) REFERENCES masters.tbl_Contract_Routes (route_code)');
IF OBJECT_ID(N'requisition.FK_Requisitions_Recommended_Route', N'F') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisitions ADD CONSTRAINT FK_Requisitions_Recommended_Route
            FOREIGN KEY (recommended_route_code) REFERENCES masters.tbl_Contract_Routes (route_code)');
IF OBJECT_ID(N'requisition.FK_Requisitions_Handler', N'F') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisitions ADD CONSTRAINT FK_Requisitions_Handler
            FOREIGN KEY (handler_user_id) REFERENCES auth.tbl_Users (user_id)');
IF OBJECT_ID(N'requisition.CK_Requisitions_Advice_Decision', N'C') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisitions ADD CONSTRAINT CK_Requisitions_Advice_Decision
            CHECK (advice_decision IS NULL OR advice_decision IN (''FOLLOWED'',''OVERRIDDEN'',''NO_ADVICE''))');
IF OBJECT_ID(N'requisition.CK_Requisitions_Wizard_Step', N'C') IS NULL
    EXEC (N'ALTER TABLE requisition.tbl_Requisitions ADD CONSTRAINT CK_Requisitions_Wizard_Step
            CHECK (wizard_step IS NULL OR wizard_step BETWEEN 1 AND 8)');

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Requisitions_Handler' AND object_id = OBJECT_ID(N'requisition.tbl_Requisitions'))
    EXEC (N'CREATE NONCLUSTERED INDEX IX_Requisitions_Handler
            ON requisition.tbl_Requisitions (handler_user_id) WHERE handler_user_id IS NOT NULL');
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Requisitions_Chosen_Route' AND object_id = OBJECT_ID(N'requisition.tbl_Requisitions'))
    EXEC (N'CREATE NONCLUSTERED INDEX IX_Requisitions_Chosen_Route
            ON requisition.tbl_Requisitions (chosen_route_code) WHERE chosen_route_code IS NOT NULL');

/*  6. requisition.tbl_Requisition_Factor_Values
       One row per answered question. source says whether the manager picked it (USER) or the
       brief reader suggested it and the manager left it as it was (EXTRACTED).
       Deleted with the draft.
   ---------------------------------------------------------------------- */
CREATE TABLE requisition.tbl_Requisition_Factor_Values (
    requisition_id           UNIQUEIDENTIFIER NOT NULL,
    factor_code              VARCHAR(20) NOT NULL,
    option_code              VARCHAR(30) NOT NULL,
    source                   VARCHAR(10) NOT NULL
      CONSTRAINT DF_Requisition_Factor_Values_source DEFAULT ('USER'),
    set_at                   DATETIME2(3) NOT NULL
      CONSTRAINT DF_Requisition_Factor_Values_set_at DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Requisition_Factor_Values PRIMARY KEY CLUSTERED (requisition_id, factor_code),
    CONSTRAINT FK_Requisition_Factor_Values_Requisition FOREIGN KEY (requisition_id)
        REFERENCES requisition.tbl_Requisitions (requisition_id) ON DELETE CASCADE,
    CONSTRAINT FK_Requisition_Factor_Values_Option FOREIGN KEY (factor_code, option_code)
        REFERENCES masters.tbl_Request_Factor_Options (factor_code, option_code),
    CONSTRAINT CK_Requisition_Factor_Values_Source CHECK (source IN ('USER','EXTRACTED'))
);
CREATE NONCLUSTERED INDEX IX_Requisition_Factor_Values_Option
    ON requisition.tbl_Requisition_Factor_Values (factor_code, option_code);

/*  7. requisition.tbl_Route_Advice
       One row per time the advice was asked for, including failures (a failure counts toward
       the rate limit). run_no counts 1, 2, 3 within the request. input_hash is a SHA-256 of the
       normalised input, so the same input asked again within the cache window is answered from
       the stored row. Deleted with the draft, but never once a choice refers to it.
   ---------------------------------------------------------------------- */
CREATE TABLE requisition.tbl_Route_Advice (
    advice_id                UNIQUEIDENTIFIER NOT NULL
      CONSTRAINT DF_Route_Advice_advice_id DEFAULT (NEWSEQUENTIALID()),
    requisition_id           UNIQUEIDENTIFIER NOT NULL,
    run_no                   INT NOT NULL,
    input_hash               CHAR(64) NOT NULL,
    status                   VARCHAR(6) NOT NULL,
    model_name               VARCHAR(60) NULL,
    prompt_version           VARCHAR(20) NOT NULL,
    asked_route_code         VARCHAR(4) NULL,
    recommended_route_code   VARCHAR(4) NULL,
    recommended_score        DECIMAL(5,2) NULL,
    headline                 NVARCHAR(200) NULL,
    reasons_json             NVARCHAR(MAX) NULL,
    input_json               NVARCHAR(MAX) NOT NULL,
    output_json              NVARCHAR(MAX) NULL,
    normalisation_json       NVARCHAR(MAX) NULL,
    tokens_in                INT NULL,
    tokens_out               INT NULL,
    latency_ms               INT NULL,
    error_code               VARCHAR(40) NULL,
    requested_by             UNIQUEIDENTIFIER NOT NULL,
    created_at               DATETIME2(3) NOT NULL
      CONSTRAINT DF_Route_Advice_created_at DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Route_Advice PRIMARY KEY CLUSTERED (advice_id),
    CONSTRAINT UQ_Route_Advice_Run UNIQUE (requisition_id, run_no),
    CONSTRAINT FK_Route_Advice_Requisition FOREIGN KEY (requisition_id)
        REFERENCES requisition.tbl_Requisitions (requisition_id) ON DELETE CASCADE,
    CONSTRAINT FK_Route_Advice_Asked FOREIGN KEY (asked_route_code) REFERENCES masters.tbl_Contract_Routes (route_code),
    CONSTRAINT FK_Route_Advice_Recommended FOREIGN KEY (recommended_route_code) REFERENCES masters.tbl_Contract_Routes (route_code),
    CONSTRAINT FK_Route_Advice_Requested_By FOREIGN KEY (requested_by) REFERENCES auth.tbl_Users (user_id),
    CONSTRAINT CK_Route_Advice_Status CHECK (status IN ('OK','FAILED')),
    CONSTRAINT CK_Route_Advice_Score CHECK (recommended_score IS NULL OR recommended_score BETWEEN 0 AND 100),
    CONSTRAINT CK_Route_Advice_Outcome CHECK (
        (status = 'OK'     AND recommended_route_code IS NOT NULL AND recommended_score IS NOT NULL)
     OR (status = 'FAILED' AND recommended_route_code IS NULL     AND error_code IS NOT NULL)),
    CONSTRAINT CK_Route_Advice_Reasons_Json CHECK (reasons_json IS NULL OR ISJSON(reasons_json) = 1),
    CONSTRAINT CK_Route_Advice_Input_Json CHECK (ISJSON(input_json) = 1),
    CONSTRAINT CK_Route_Advice_Output_Json CHECK (output_json IS NULL OR ISJSON(output_json) = 1),
    CONSTRAINT CK_Route_Advice_Normalisation_Json CHECK (normalisation_json IS NULL OR ISJSON(normalisation_json) = 1)
);
CREATE NONCLUSTERED INDEX IX_Route_Advice_User_Time ON requisition.tbl_Route_Advice (requested_by, created_at);
CREATE NONCLUSTERED INDEX IX_Route_Advice_Cache ON requisition.tbl_Route_Advice (requisition_id, input_hash, created_at);

/*  8. requisition.tbl_Route_Advice_Scores
       The fit score of every route for one advice. A route the model left out has a NULL score
       and no rank; it is never given a made-up number.
   ---------------------------------------------------------------------- */
CREATE TABLE requisition.tbl_Route_Advice_Scores (
    advice_id                UNIQUEIDENTIFIER NOT NULL,
    route_code               VARCHAR(4) NOT NULL,
    fit_score                DECIMAL(5,2) NULL,
    rank_no                  TINYINT NULL,
    reason                   NVARCHAR(300) NULL,
    CONSTRAINT PK_Route_Advice_Scores PRIMARY KEY CLUSTERED (advice_id, route_code),
    CONSTRAINT FK_Route_Advice_Scores_Advice FOREIGN KEY (advice_id)
        REFERENCES requisition.tbl_Route_Advice (advice_id) ON DELETE CASCADE,
    CONSTRAINT FK_Route_Advice_Scores_Route FOREIGN KEY (route_code) REFERENCES masters.tbl_Contract_Routes (route_code),
    CONSTRAINT CK_Route_Advice_Scores_Score CHECK (fit_score IS NULL OR fit_score BETWEEN 0 AND 100),
    CONSTRAINT CK_Route_Advice_Scores_Rank CHECK (
        (fit_score IS NULL AND rank_no IS NULL) OR (fit_score IS NOT NULL AND rank_no IS NOT NULL))
);

/*  9. requisition.tbl_Route_Choices
       What the manager decided when the advice was shown. Append-only (trigger in part 2).
         FOLLOW_ADVICE  went with the recommended route
         KEEP_ASKED     kept the route they had asked for, against the advice
         CHOOSE_OTHER   picked another route from the ranked list
         NO_ADVICE      the advice was unavailable (or switched off) and they chose a route themselves
       round_no is the approval round the choice belongs to (1, or 2 after a send back).
   ---------------------------------------------------------------------- */
CREATE TABLE requisition.tbl_Route_Choices (
    choice_id                UNIQUEIDENTIFIER NOT NULL
      CONSTRAINT DF_Route_Choices_choice_id DEFAULT (NEWSEQUENTIALID()),
    requisition_id           UNIQUEIDENTIFIER NOT NULL,
    advice_id                UNIQUEIDENTIFIER NULL,
    decision                 VARCHAR(14) NOT NULL,
    asked_route_code         VARCHAR(4) NULL,
    recommended_route_code   VARCHAR(4) NULL,
    chosen_route_code        VARCHAR(4) NOT NULL,
    override_reason          NVARCHAR(500) NULL,
    round_no                 SMALLINT NOT NULL
      CONSTRAINT DF_Route_Choices_round_no DEFAULT (1),
    decided_by               UNIQUEIDENTIFIER NOT NULL,
    decided_at               DATETIME2(3) NOT NULL
      CONSTRAINT DF_Route_Choices_decided_at DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Route_Choices PRIMARY KEY CLUSTERED (choice_id),
    CONSTRAINT FK_Route_Choices_Requisition FOREIGN KEY (requisition_id) REFERENCES requisition.tbl_Requisitions (requisition_id),
    CONSTRAINT FK_Route_Choices_Advice FOREIGN KEY (advice_id) REFERENCES requisition.tbl_Route_Advice (advice_id),
    CONSTRAINT FK_Route_Choices_Asked FOREIGN KEY (asked_route_code) REFERENCES masters.tbl_Contract_Routes (route_code),
    CONSTRAINT FK_Route_Choices_Recommended FOREIGN KEY (recommended_route_code) REFERENCES masters.tbl_Contract_Routes (route_code),
    CONSTRAINT FK_Route_Choices_Chosen FOREIGN KEY (chosen_route_code) REFERENCES masters.tbl_Contract_Routes (route_code),
    CONSTRAINT FK_Route_Choices_Decided_By FOREIGN KEY (decided_by) REFERENCES auth.tbl_Users (user_id),
    CONSTRAINT CK_Route_Choices_Decision CHECK (decision IN ('FOLLOW_ADVICE','KEEP_ASKED','CHOOSE_OTHER','NO_ADVICE')),
    CONSTRAINT CK_Route_Choices_Advice_Needed CHECK (decision = 'NO_ADVICE' OR advice_id IS NOT NULL),
    CONSTRAINT CK_Route_Choices_Follow CHECK (decision <> 'FOLLOW_ADVICE'
        OR (recommended_route_code IS NOT NULL AND chosen_route_code = recommended_route_code)),
    CONSTRAINT CK_Route_Choices_Keep CHECK (decision <> 'KEEP_ASKED'
        OR (asked_route_code IS NOT NULL AND chosen_route_code = asked_route_code)),
    CONSTRAINT CK_Route_Choices_Round CHECK (round_no >= 1)
);
CREATE NONCLUSTERED INDEX IX_Route_Choices_Requisition ON requisition.tbl_Route_Choices (requisition_id, decided_at);

/* ---------------------------------------------------------------------
   2. Check that everything is there, then commit.
   --------------------------------------------------------------------- */
DECLARE @after INT =
    (SELECT COUNT(*) FROM @expected e
      WHERE (e.item_kind = 'TABLE'  AND OBJECT_ID(QUOTENAME(e.schema_name) + N'.' + QUOTENAME(e.table_name), N'U') IS NOT NULL)
         OR (e.item_kind = 'COLUMN' AND COL_LENGTH(QUOTENAME(e.schema_name) + N'.' + QUOTENAME(e.table_name), e.column_name) IS NOT NULL));

IF @after <> 16
BEGIN
    SET @msg = N'Count check failed: ' + CAST(@after AS NVARCHAR(10)) + N' of 16 items exist after the install. Rolled back.';
    THROW 55304, @msg, 1;
END;

COMMIT TRAN;

PRINT N'Requisition flow v2, part 1: 8 tables and 8 columns created. Run part 2 next.';

-- Result 1: the new tables
SELECT s.name AS schema_name, t.name AS table_name,
       (SELECT COUNT(*) FROM sys.columns c WHERE c.object_id = t.object_id) AS column_count
FROM sys.tables t
JOIN sys.schemas s ON s.schema_id = t.schema_id
WHERE t.name IN (N'tbl_Contract_Routes', N'tbl_Request_Factors', N'tbl_Request_Factor_Options', N'tbl_Request_Level_Bands',
                 N'tbl_Requisition_Factor_Values', N'tbl_Route_Advice', N'tbl_Route_Advice_Scores', N'tbl_Route_Choices')
ORDER BY s.name, t.name;

-- Result 2: the new columns on tbl_Requisitions
SELECT c.name AS column_name, ty.name AS data_type, c.max_length, c.is_nullable
FROM sys.columns c
JOIN sys.types ty ON ty.user_type_id = c.user_type_id
WHERE c.object_id = OBJECT_ID(N'requisition.tbl_Requisitions')
  AND c.name IN (N'preferred_route_code', N'chosen_route_code', N'recommended_route_code', N'advice_decision',
                 N'wizard_step', N'brief_text', N'handler_user_id', N'approved_at')
ORDER BY c.column_id;

-- Result 3: foreign keys on the new objects
SELECT fk.name AS foreign_key, OBJECT_SCHEMA_NAME(fk.parent_object_id) + N'.' + OBJECT_NAME(fk.parent_object_id) AS child_table,
       OBJECT_SCHEMA_NAME(fk.referenced_object_id) + N'.' + OBJECT_NAME(fk.referenced_object_id) AS parent_table
FROM sys.foreign_keys fk
WHERE fk.name LIKE N'FK[_]Contract[_]Routes%' OR fk.name LIKE N'FK[_]Request[_]%' OR fk.name LIKE N'FK[_]Requisition[_]Factor[_]Values%'
   OR fk.name LIKE N'FK[_]Route[_]%' OR fk.name LIKE N'FK[_]Requisitions[_]%[_]Route' OR fk.name = N'FK_Requisitions_Handler'
ORDER BY child_table, fk.name;
