/* =====================================================================
   Selection (KSCR) engine, part 2 of 2: seeds, rules, procedures, views
                                                         VERSION 3, 4 Dec 2026
   Database : DIEZ-BUILD-DB (development)
   Needs    : kscr-restructure-01-masters.sql, then selection-engine-01-tables.sql
              VERSION 3, have been run.

   STATUS: written on 4 Dec 2026. NOT yet run on SQL Server by the author.
   It replaces version 2. See KSCR-RESTRUCTURE-4-DEC.md.

   WHAT CHANGED FROM VERSION 2
     - No profile versions and no publish step. The job profile is the grade
       benefit row (salary_grade_id). HR edits it in place. Weights are saved
       with masters.usp_Save_Pillar_Weights (kscr-restructure-01); the other
       rules with the procedure below; every change is logged.
     - No attributes. Rated pillars are scored as a percentage (0 to 100).
     - A requisition line freezes a copy of its profile when its first CV is
       scored (selection.usp_Freeze_Line_Profile); later edits by HR do not
       change lines already being scored.
     - The job description lives on the job family, edited only through
       masters.usp_Save_Job_Family_JD, which keeps the history.

   WHAT IT DOES
     1. Seeds (insert only missing keys; rows you already have are not changed,
        except the wording of three flag and confidence rows seeded by
        version 2, which mentioned attributes):
          masters.tbl_Attribute_Pillars     6 pillars (only missing ones)
          masters.tbl_Selection_Filters     3 filters (only missing ones)
          masters.tbl_Experience_Relevance  4 rows (100 / 80 / 50 / 0 percent)
          masters.tbl_Confidence_Level      3 rows
          masters.tbl_Flag_Type             8 rows (new: BELOW_PILLAR_MINIMUM)
        Not seeded, because the content is a decision: certifications,
        nationalities, screening bases, profile codes and names, weights,
        grade-to-family links, job descriptions.
     2. Guards (triggers)
          append-only   Selection_Audit, Screening_Audit, Profile_History,
                        Job_Family_History
          procedure-only  Profile_Certifications, Profile_Experience
                        (change them with usp_Save_Profile_Rules)
          frozen        Line_Profile_Snapshot (no update, no delete)
          job family    job_description and org_unit_id change only through
                        masters.usp_Save_Job_Family_JD; other columns of your
                        table are not affected
     3. Procedures
          selection.usp_Save_Profile_Rules     certifications and experience
          masters.usp_Save_Job_Family_JD       job description and owning unit
          selection.usp_Freeze_Line_Profile    the frozen copy for a line
     4. Views
          selection.vw_Job_Profiles, vw_Profile_Weight_Check,
          vw_Candidate_Ranking, vw_Final_Pillar_Scores,
          vw_Interview_Pillar_Summary, vw_AI_Score_Without_Evidence

   HOW TO RUN
     Run the whole file in one go. There is no GO. Safe to run again.

   ERROR NUMBERS
     55201 part 1 version 3 not run; 55105 append-only row;
     55121 rules changed outside the procedure;
     55122 frozen snapshot changed; 55123 job description changed outside
     the procedure; 55131 to 55139 profile procedures; 55141 to 55145 job
     description procedure; 55151 to 55154 freeze procedure.

   LIMITS
     A db_owner login can still DROP a trigger or TRUNCATE an audit table.
     The owning unit must be a department or a section: the back end checks
     the unit type, because the type codes are configuration.
     R14 (the AI service account has no access to the screening schema) is a
     permission. When the account name is known:
       DENY SELECT, INSERT, UPDATE, DELETE, EXECUTE ON SCHEMA::screening TO [<ai_service_user>];
   ===================================================================== */

SET NOCOUNT ON;
SET XACT_ABORT ON;

IF OBJECT_ID(N'selection.tbl_Profile_History', N'U') IS NULL
   OR OBJECT_ID(N'selection.tbl_Line_Profile_Snapshot', N'U') IS NULL
   OR OBJECT_ID(N'grade.tbl_Grade_Family', N'U') IS NULL
   OR OBJECT_ID(N'masters.tbl_Job_Family_History', N'U') IS NULL
   OR OBJECT_ID(N'selection.tbl_Selection_Audit', N'U') IS NULL
   OR OBJECT_ID(N'screening.tbl_Screening_Audit', N'U') IS NULL
   OR OBJECT_ID(N'masters.tbl_Pillar_Weights', N'U') IS NULL
   OR COL_LENGTH(N'masters.tbl_Job_Family', N'jd_version_no') IS NULL
    THROW 55201, N'Run kscr-restructure-01-masters.sql and then selection-engine-01-tables.sql VERSION 3 first: tables or columns are missing.', 1;

DECLARE @sql NVARCHAR(MAX);

BEGIN TRAN;

/* ---------------------------------------------------------------------
   1. Seeds
   --------------------------------------------------------------------- */
INSERT INTO masters.tbl_Attribute_Pillars (pillar_code, pillar_name, display_order, scoring_mode)
SELECT v.pillar_code, v.pillar_name, v.display_order, v.scoring_mode
FROM (VALUES
  ('KNOW', N'Knowledge',        1, 'RATED'),
  ('SKIL', N'Skills',           2, 'RATED'),
  ('COMP', N'Competencies',     3, 'RATED'),
  ('RESP', N'Responsibility',   4, 'RATED'),
  ('CERT', N'Certifications',   5, 'RULE_BASED'),
  ('EXPR', N'Work Experience',  6, 'RULE_BASED')
) AS v (pillar_code, pillar_name, display_order, scoring_mode)
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Attribute_Pillars p WHERE p.pillar_code = v.pillar_code);

INSERT INTO masters.tbl_Selection_Filters (filteration_code, filter_name, display_order, filter_mode)
SELECT v.filteration_code, v.filter_name, v.display_order, v.filter_mode
FROM (VALUES
  ('GEN',     N'GENDER',      1, 'RULE_BASED'),
  ('AGE',     N'AGE',         2, 'RULE_BASED'),
  ('COUNTRY', N'NATIONALITY', 3, 'RULE_BASED')
) AS v (filteration_code, filter_name, display_order, filter_mode)
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Selection_Filters f WHERE f.filteration_code = v.filteration_code);

INSERT INTO masters.tbl_Experience_Relevance (relevance_code, relevance_name, factor_pct, display_order)
SELECT v.relevance_code, v.relevance_name, v.factor_pct, v.display_order
FROM (VALUES
  ('SAME_FAMILY_SAME_INDUSTRY',  N'Same job family, same industry',  100, 1),
  ('SAME_FAMILY_OTHER_INDUSTRY', N'Same job family, other industry',  80, 2),
  ('ADJACENT_FAMILY',            N'Adjacent job family',               50, 3),
  ('UNRELATED',                  N'Unrelated',                          0, 4)
) AS v (relevance_code, relevance_name, factor_pct, display_order)
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Experience_Relevance r WHERE r.relevance_code = v.relevance_code);

INSERT INTO masters.tbl_Confidence_Level (confidence_code, confidence_name, meaning, next_step_code, display_order)
SELECT v.confidence_code, v.confidence_name, v.meaning, v.next_step_code, v.display_order
FROM (VALUES
  ('HIGH',   N'High',   N'Evidence is strong and consistent. The candidate can go to final selection.',  'FINAL_SELECTION',        1),
  ('MEDIUM', N'Medium', N'Some pillars are thinly evidenced. A section head interviews the candidate.', 'SECTION_HEAD_INTERVIEW', 2),
  ('LOW',    N'Low',    N'Evidence is weak or conflicting. The department head reviews the candidate.',  'DEPT_HEAD_REVIEW',       3)
) AS v (confidence_code, confidence_name, meaning, next_step_code, display_order)
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Confidence_Level c WHERE c.confidence_code = v.confidence_code);

INSERT INTO masters.tbl_Flag_Type (flag_code, flag_name, severity_code, is_active)
SELECT v.flag_code, v.flag_name, v.severity_code, 1
FROM (VALUES
  ('GATE_MISSING',         N'Required (gate) certification is missing',                'WARN'),
  ('CREDENTIAL_EXPIRED',   N'A certification has expired',                             'WARN'),
  ('BELOW_MIN_EXPERIENCE', N'Weighted experience is below the minimum for the role',   'WARN'),
  ('BELOW_PILLAR_MINIMUM', N'A pillar score is below its pass mark',                   'WARN'),
  ('THIN_EVIDENCE',        N'Not enough evidence for one or more pillars',             'INFO'),
  ('LOW_ASR_CONFIDENCE',   N'Speech recognition confidence was low in the interview',  'INFO'),
  ('AI_HUMAN_DISAGREE',    N'A panel score differs from the AI score',                 'INFO'),
  ('UNTAGGED_EXPERIENCE',  N'Past roles are not yet tagged for relevance',             'INFO')
) AS v (flag_code, flag_name, severity_code)
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Flag_Type f WHERE f.flag_code = v.flag_code);

-- version 2 wording that mentioned attributes (only if still exactly as seeded)
UPDATE masters.tbl_Flag_Type SET flag_name = N'Not enough evidence for one or more pillars'
WHERE flag_code = 'THIN_EVIDENCE' AND flag_name = N'Not enough evidence for one or more attributes';
UPDATE masters.tbl_Flag_Type SET flag_name = N'A panel score differs from the AI score'
WHERE flag_code = 'AI_HUMAN_DISAGREE' AND flag_name = N'A human rating differs from the AI rating';
UPDATE masters.tbl_Confidence_Level SET meaning = N'Some pillars are thinly evidenced. A section head interviews the candidate.'
WHERE confidence_code = 'MEDIUM' AND meaning = N'Some attributes are thinly evidenced. A section head interviews the candidate.';

/* ---------------------------------------------------------------------
   2. Guards
   --------------------------------------------------------------------- */
-- 2a. append-only tables
DECLARE @ao TABLE (s SYSNAME, t SYSNAME);
INSERT INTO @ao VALUES ('selection','tbl_Selection_Audit'), ('screening','tbl_Screening_Audit'),
                       ('selection','tbl_Profile_History'), ('masters','tbl_Job_Family_History');
DECLARE @s SYSNAME, @t SYSNAME;
DECLARE ao_cur CURSOR LOCAL FAST_FORWARD FOR SELECT s, t FROM @ao;
OPEN ao_cur; FETCH NEXT FROM ao_cur INTO @s, @t;
WHILE @@FETCH_STATUS = 0
BEGIN
    SET @sql = N'CREATE OR ALTER TRIGGER ' + QUOTENAME(@s) + N'.' + QUOTENAME(N'TR_' + SUBSTRING(@t, 5, 200) + N'_Append_Only') + N'
ON ' + QUOTENAME(@s) + N'.' + QUOTENAME(@t) + N'
INSTEAD OF UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    THROW 55105, N''History and audit rows are append-only. They cannot be changed or deleted.'', 1;
END;';
    EXEC sys.sp_executesql @sql;
    FETCH NEXT FROM ao_cur INTO @s, @t;
END;
CLOSE ao_cur; DEALLOCATE ao_cur;

-- 2b. profile rule tables change only inside the procedures (which log every change)
DECLARE @pt TABLE (t SYSNAME);
INSERT INTO @pt VALUES ('tbl_Profile_Certifications'), ('tbl_Profile_Experience');
DECLARE pt_cur CURSOR LOCAL FAST_FORWARD FOR SELECT t FROM @pt;
OPEN pt_cur; FETCH NEXT FROM pt_cur INTO @t;
WHILE @@FETCH_STATUS = 0
BEGIN
    SET @sql = N'CREATE OR ALTER TRIGGER selection.' + QUOTENAME(N'TR_' + SUBSTRING(@t, 5, 200) + N'_Procedure_Only') + N'
ON selection.' + QUOTENAME(@t) + N'
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    IF ISNULL(CONVERT(INT, SESSION_CONTEXT(N''selection_profile_save'')), 0) <> 1
    BEGIN
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW 55121, N''Change job profile certifications and experience with selection.usp_Save_Profile_Rules, so the change is logged. Weights: masters.usp_Save_Pillar_Weights.'', 1;
    END;
END;';
    EXEC sys.sp_executesql @sql;
    FETCH NEXT FROM pt_cur INTO @t;
END;
CLOSE pt_cur; DEALLOCATE pt_cur;

-- 2c. the frozen copy cannot change
SET @sql = N'CREATE OR ALTER TRIGGER selection.TR_Line_Profile_Snapshot_Frozen
ON selection.tbl_Line_Profile_Snapshot
INSTEAD OF UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    THROW 55122, N''A frozen line profile cannot be changed or deleted. Scores already given were calculated with it.'', 1;
END;';
EXEC sys.sp_executesql @sql;

-- 2d. job description and owning unit change only through the procedure
SET @sql = N'CREATE OR ALTER TRIGGER masters.TR_Job_Family_JD_Guard
ON masters.tbl_Job_Family
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF ISNULL(CONVERT(INT, SESSION_CONTEXT(N''job_family_jd_save'')), 0) = 1 RETURN;
    IF EXISTS (SELECT 1
               FROM inserted i
               JOIN deleted d ON d.job_family_id = i.job_family_id
               WHERE EXISTS (SELECT i.org_unit_id, i.job_description, i.jd_version_no
                             EXCEPT
                             SELECT d.org_unit_id, d.job_description, d.jd_version_no))
    BEGIN
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW 55123, N''Change a job family''''s job description or owning unit with masters.usp_Save_Job_Family_JD, so the history is kept. Other columns can be edited as before.'', 1;
    END;
END;';
EXEC sys.sp_executesql @sql;

/* ---------------------------------------------------------------------
   3. Procedures
   --------------------------------------------------------------------- */
/* 3b. certifications and experience rule, replaced as a whole
   @certs_json: [{"certification_id":"...","requirement_type":"GATE"},
                 {"certification_id":"...","requirement_type":"PREFERRED","points":40}]
   @min_years, @target_years: both NULL removes the experience rule */
SET @sql = N'CREATE OR ALTER PROCEDURE selection.usp_Save_Profile_Rules
    @salary_grade_id UNIQUEIDENTIFIER,
    @certs_json      NVARCHAR(MAX),
    @min_years       TINYINT,
    @target_years    TINYINT,
    @reason          NVARCHAR(300),
    @changed_by      UNIQUEIDENTIFIER
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @batch UNIQUEIDENTIFIER = NEWID();
    DECLARE @c TABLE (certification_id UNIQUEIDENTIFIER PRIMARY KEY, requirement_type VARCHAR(10) NOT NULL, points TINYINT NULL);

    BEGIN TRY
        IF NOT EXISTS (SELECT 1 FROM grade.tbl_Grade_Benifit WHERE salary_grade_id = @salary_grade_id AND is_deleted = 0)
            THROW 55131, N''Job profile (salary grade) not found.'', 1;
        IF @reason IS NULL OR LEN(LTRIM(RTRIM(@reason))) < 3
            THROW 55132, N''A reason of at least 3 characters is required.'', 1;
        IF @changed_by IS NULL
            THROW 55133, N''changed_by is required.'', 1;
        IF @certs_json IS NULL OR ISJSON(@certs_json) <> 1
            THROW 55134, N''certs_json is not valid JSON (send [] for none).'', 1;
        IF (@min_years IS NULL) <> (@target_years IS NULL) OR (@target_years IS NOT NULL AND (@target_years < @min_years OR @target_years = 0))
            THROW 55138, N''Experience: give both minimum and target years (target at least the minimum and above 0), or neither.'', 1;

        IF EXISTS (SELECT j.certification_id FROM OPENJSON(@certs_json) WITH (certification_id UNIQUEIDENTIFIER ''$.certification_id'') j
                   GROUP BY j.certification_id HAVING COUNT(*) > 1 OR j.certification_id IS NULL)
            THROW 55139, N''Each certification must be given once, with its id.'', 1;

        INSERT INTO @c (certification_id, requirement_type, points)
        SELECT j.certification_id, j.requirement_type, j.points
        FROM OPENJSON(@certs_json) WITH (certification_id UNIQUEIDENTIFIER ''$.certification_id'', requirement_type VARCHAR(10) ''$.requirement_type'', points TINYINT ''$.points'') j;

        IF EXISTS (SELECT 1 FROM @c c WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Certifications m WHERE m.certification_id = c.certification_id AND m.is_active = 1))
            THROW 55139, N''A certification is unknown or inactive.'', 1;
        IF EXISTS (SELECT 1 FROM @c WHERE NOT ((requirement_type = ''PREFERRED'' AND points BETWEEN 1 AND 100) OR (requirement_type = ''GATE'' AND points IS NULL)))
            THROW 55139, N''GATE certifications have no points; PREFERRED certifications need 1 to 100 points.'', 1;

        BEGIN TRAN;
        EXEC sys.sp_set_session_context @key = N''selection_profile_save'', @value = 1;

        -- certification history: added, removed or changed
        INSERT INTO selection.tbl_Profile_History (salary_grade_id, batch_id, item, item_key, field_name, old_value, new_value, reason, changed_by)
        SELECT @salary_grade_id, @batch, ''CERTIFICATION'', CAST(COALESCE(n.certification_id, o.certification_id) AS VARCHAR(40)), ''requirement'',
               CASE WHEN o.certification_id IS NULL THEN NULL ELSE o.requirement_type + ISNULL(N'' '' + CAST(o.points AS NVARCHAR(5)), N'''') END,
               CASE WHEN n.certification_id IS NULL THEN NULL ELSE n.requirement_type + ISNULL(N'' '' + CAST(n.points AS NVARCHAR(5)), N'''') END,
               LTRIM(RTRIM(@reason)), @changed_by
        FROM @c n
        FULL JOIN (SELECT * FROM selection.tbl_Profile_Certifications WITH (UPDLOCK, HOLDLOCK) WHERE salary_grade_id = @salary_grade_id) o
               ON o.certification_id = n.certification_id
        WHERE EXISTS (SELECT o.requirement_type, o.points EXCEPT SELECT n.requirement_type, n.points);

        DELETE FROM selection.tbl_Profile_Certifications WHERE salary_grade_id = @salary_grade_id;
        INSERT INTO selection.tbl_Profile_Certifications (salary_grade_id, certification_id, requirement_type, points, modified_by)
        SELECT @salary_grade_id, certification_id, requirement_type, points, @changed_by FROM @c;

        -- experience history
        INSERT INTO selection.tbl_Profile_History (salary_grade_id, batch_id, item, item_key, field_name, old_value, new_value, reason, changed_by)
        SELECT @salary_grade_id, @batch, ''EXPERIENCE'', NULL, f.field_name, f.old_value, f.new_value, LTRIM(RTRIM(@reason)), @changed_by
        FROM (SELECT 1 AS k) one
        LEFT JOIN selection.tbl_Profile_Experience o WITH (UPDLOCK, HOLDLOCK) ON o.salary_grade_id = @salary_grade_id
        CROSS APPLY (VALUES
            (''min_years'',    CAST(o.min_years AS NVARCHAR(5)),    CAST(@min_years AS NVARCHAR(5))),
            (''target_years'', CAST(o.target_years AS NVARCHAR(5)), CAST(@target_years AS NVARCHAR(5)))
        ) f (field_name, old_value, new_value)
        WHERE EXISTS (SELECT f.old_value EXCEPT SELECT f.new_value);

        DELETE FROM selection.tbl_Profile_Experience WHERE salary_grade_id = @salary_grade_id;
        IF @min_years IS NOT NULL
            INSERT INTO selection.tbl_Profile_Experience (salary_grade_id, min_years, target_years, modified_by)
            VALUES (@salary_grade_id, @min_years, @target_years, @changed_by);

        EXEC sys.sp_set_session_context @key = N''selection_profile_save'', @value = NULL;
        COMMIT TRAN;
        SELECT @batch AS batch_id;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRAN;
        EXEC sys.sp_set_session_context @key = N''selection_profile_save'', @value = NULL;
        THROW;
    END CATCH;
END;';
EXEC sys.sp_executesql @sql;

/* 3c. job description and owning unit of a job family
   @expected_version_no: the jd_version_no the editor loaded (stops lost updates) */
SET @sql = N'CREATE OR ALTER PROCEDURE masters.usp_Save_Job_Family_JD
    @job_family_id        VARCHAR(20),
    @job_description      NVARCHAR(MAX),
    @org_unit_id          UNIQUEIDENTIFIER,
    @expected_version_no  INT,
    @reason               NVARCHAR(300),
    @changed_by           UNIQUEIDENTIFIER
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @cur_ver INT, @cur_jd NVARCHAR(MAX), @cur_unit UNIQUEIDENTIFIER, @new_ver INT,
            @jd_changed BIT = 0, @unit_changed BIT = 0, @msg NVARCHAR(400);

    BEGIN TRY
        IF @reason IS NULL OR LEN(LTRIM(RTRIM(@reason))) < 3
            THROW 55141, N''A reason of at least 3 characters is required.'', 1;
        IF @changed_by IS NULL
            THROW 55141, N''changed_by is required.'', 1;
        IF @org_unit_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Org_Unit WHERE org_unit_id = @org_unit_id AND is_active = 1)
            THROW 55143, N''The owning unit is unknown or inactive.'', 1;
        IF @job_description IS NOT NULL AND LEN(LTRIM(RTRIM(@job_description))) = 0
            SET @job_description = NULL;

        BEGIN TRAN;
        SELECT @cur_ver = jd_version_no, @cur_jd = job_description, @cur_unit = org_unit_id
        FROM masters.tbl_Job_Family WITH (UPDLOCK, HOLDLOCK)
        WHERE job_family_id = @job_family_id;

        IF @@ROWCOUNT = 0
            THROW 55142, N''Job family not found.'', 1;
        IF @expected_version_no IS NULL OR @expected_version_no <> @cur_ver
        BEGIN
            SET @msg = N''Someone else changed this job description (now version '' + CAST(@cur_ver AS NVARCHAR(10)) + N''). Reload and try again.'';
            THROW 55144, @msg, 1;
        END;

        IF EXISTS (SELECT @cur_jd EXCEPT SELECT @job_description) SET @jd_changed = 1;
        IF EXISTS (SELECT @cur_unit EXCEPT SELECT @org_unit_id) SET @unit_changed = 1;
        IF @jd_changed = 0 AND @unit_changed = 0
        BEGIN
            COMMIT TRAN;
            SELECT @cur_ver AS jd_version_no, CAST(0 AS BIT) AS changed;
            RETURN;
        END;

        SET @new_ver = @cur_ver + 1;
        EXEC sys.sp_set_session_context @key = N''job_family_jd_save'', @value = 1;

        UPDATE masters.tbl_Job_Family
        SET job_description = @job_description, org_unit_id = @org_unit_id,
            jd_version_no = @new_ver, jd_modified_at = SYSUTCDATETIME(), jd_modified_by = @changed_by
        WHERE job_family_id = @job_family_id;

        IF @jd_changed = 1
            INSERT INTO masters.tbl_Job_Family_History (job_family_id, jd_version_no, action, org_unit_id, job_description, reason, changed_by)
            VALUES (@job_family_id, @new_ver, ''JD_EDITED'', @org_unit_id, @job_description, LTRIM(RTRIM(@reason)), @changed_by);
        IF @unit_changed = 1
            INSERT INTO masters.tbl_Job_Family_History (job_family_id, jd_version_no, action, org_unit_id, job_description, reason, changed_by)
            VALUES (@job_family_id, @new_ver, ''UNIT_CHANGED'', @org_unit_id, NULL, LTRIM(RTRIM(@reason)), @changed_by);

        EXEC sys.sp_set_session_context @key = N''job_family_jd_save'', @value = NULL;
        COMMIT TRAN;
        SELECT @new_ver AS jd_version_no, CAST(1 AS BIT) AS changed;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRAN;
        EXEC sys.sp_set_session_context @key = N''job_family_jd_save'', @value = NULL;
        THROW;
    END CATCH;
END;';
EXEC sys.sp_executesql @sql;

/* 3d. freeze the profile a requisition line is scored with
   Called by the back end before the first CV of the line is scored.
   Running it again for the same line and profile returns the existing copy. */
SET @sql = N'CREATE OR ALTER PROCEDURE selection.usp_Freeze_Line_Profile
    @requisition_line_id UNIQUEIDENTIFIER,
    @salary_grade_id     UNIQUEIDENTIFIER,
    @job_family_id       VARCHAR(20),
    @frozen_by           UNIQUEIDENTIFIER
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @existing UNIQUEIDENTIFIER, @rows INT, @total DECIMAL(6,1), @json NVARCHAR(MAX), @msg NVARCHAR(400);

    BEGIN TRY
        BEGIN TRAN;
        SELECT @existing = salary_grade_id
        FROM selection.tbl_Line_Profile_Snapshot WITH (UPDLOCK, HOLDLOCK)
        WHERE requisition_line_id = @requisition_line_id;

        IF @existing IS NOT NULL
        BEGIN
            IF @existing <> @salary_grade_id
                THROW 55151, N''This line is already frozen with another job profile. Scores already given used it.'', 1;
            COMMIT TRAN;
            SELECT requisition_line_id, salary_grade_id, job_family_id, profile_json, frozen_at, CAST(0 AS BIT) AS newly_frozen
            FROM selection.tbl_Line_Profile_Snapshot WHERE requisition_line_id = @requisition_line_id;
            RETURN;
        END;

        IF NOT EXISTS (SELECT 1 FROM requisition.tbl_Requisition_Lines WHERE line_id = @requisition_line_id)
            THROW 55152, N''Requisition line not found.'', 1;
        IF NOT EXISTS (SELECT 1 FROM grade.tbl_Grade_Benifit WHERE salary_grade_id = @salary_grade_id AND is_deleted = 0)
            THROW 55131, N''Job profile (salary grade) not found.'', 1;
        IF @job_family_id IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM grade.tbl_Grade_Family WHERE salary_grade_id = @salary_grade_id AND job_family_id = @job_family_id)
            THROW 55153, N''This job profile is not linked to that job family (grade.tbl_Grade_Family).'', 1;

        SELECT @rows = COUNT(*), @total = SUM(weight_pct) FROM masters.tbl_Pillar_Weights WHERE salary_grade_id = @salary_grade_id;
        IF @rows <> (SELECT COUNT(*) FROM masters.tbl_Attribute_Pillars) OR ISNULL(@total, 0) <> 100
            THROW 55154, N''The job profile has no complete set of pillar weights (one per pillar, total 100). HR must set them before CVs are scored.'', 1;

        SELECT @json = (
            SELECT gb.salary_grade_id, gb.profile_code, gb.profile_name, @job_family_id AS job_family_id,
                   jf.family_code, jf.family_name, jf.jd_version_no,
                   (SELECT w.pillar_code, p.pillar_name, p.scoring_mode, w.weight_pct, w.min_passing_score
                    FROM masters.tbl_Pillar_Weights w
                    JOIN masters.tbl_Attribute_Pillars p ON p.pillar_code = w.pillar_code
                    WHERE w.salary_grade_id = gb.salary_grade_id
                    ORDER BY p.display_order FOR JSON PATH) AS weights,
                   (SELECT pc.certification_id, c.cert_code, c.cert_name, pc.requirement_type, pc.points
                    FROM selection.tbl_Profile_Certifications pc
                    JOIN masters.tbl_Certifications c ON c.certification_id = pc.certification_id
                    WHERE pc.salary_grade_id = gb.salary_grade_id
                    ORDER BY pc.requirement_type, c.cert_code FOR JSON PATH) AS certifications,
                   (SELECT pe.min_years, pe.target_years
                    FROM selection.tbl_Profile_Experience pe
                    WHERE pe.salary_grade_id = gb.salary_grade_id FOR JSON PATH, WITHOUT_ARRAY_WRAPPER) AS experience,
                   (SELECT r.relevance_code, r.factor_pct FROM masters.tbl_Experience_Relevance r
                    ORDER BY r.display_order FOR JSON PATH) AS relevance
            FROM grade.tbl_Grade_Benifit gb
            LEFT JOIN masters.tbl_Job_Family jf ON jf.job_family_id = @job_family_id
            WHERE gb.salary_grade_id = @salary_grade_id
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER, INCLUDE_NULL_VALUES);

        INSERT INTO selection.tbl_Line_Profile_Snapshot (requisition_line_id, salary_grade_id, job_family_id, profile_json, frozen_by)
        VALUES (@requisition_line_id, @salary_grade_id, @job_family_id, @json, @frozen_by);

        INSERT INTO selection.tbl_Selection_Audit (entity_type, entity_id, action_code, actor_type, actor_user_id)
        VALUES (''REQUISITION_LINE'', @requisition_line_id, ''PROFILE_FROZEN'',
                CASE WHEN @frozen_by IS NULL THEN ''SYSTEM'' ELSE ''USER'' END, @frozen_by);

        COMMIT TRAN;
        SELECT requisition_line_id, salary_grade_id, job_family_id, profile_json, frozen_at, CAST(1 AS BIT) AS newly_frozen
        FROM selection.tbl_Line_Profile_Snapshot WHERE requisition_line_id = @requisition_line_id;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRAN;
        THROW;
    END CATCH;
END;';
EXEC sys.sp_executesql @sql;

/* ---------------------------------------------------------------------
   4. Views (computed, never stored)
   --------------------------------------------------------------------- */
SET @sql = N'CREATE OR ALTER VIEW selection.vw_Job_Profiles
AS
SELECT gb.salary_grade_id,
       gb.profile_code,
       gb.profile_name,
       gb.grade_id,           g.grade_code,        g.min_salary, g.max_salary,
       gb.designation_id,     d.designation_name,
       gb.category_id,        gc.cat_code,
       gb.deployment_id,      dm.deployment_name,
       ISNULL(fam.family_count, 0)                         AS family_count,
       fam.family_codes,
       ISNULL(wc.weight_rows, 0)                           AS weight_rows,
       wc.weight_total,
       CAST(CASE WHEN wc.weight_rows = (SELECT COUNT(*) FROM masters.tbl_Attribute_Pillars)
                  AND wc.weight_total = 100 THEN 1 ELSE 0 END AS BIT) AS weights_complete,
       ISNULL(cc.gate_count, 0)                            AS gate_cert_count,
       ISNULL(cc.preferred_count, 0)                       AS preferred_cert_count,
       pe.min_years, pe.target_years,
       gb.is_active
FROM grade.tbl_Grade_Benifit gb
LEFT JOIN masters.tbl_Grades g            ON g.grade_id = gb.grade_id
LEFT JOIN masters.tbl_Designation d       ON d.designation_id = gb.designation_id
LEFT JOIN masters.tbl_Grade_Category gc   ON gc.category_id = gb.category_id
LEFT JOIN masters.tbl_Deployment_Model dm ON dm.deployment_id = gb.deployment_id
OUTER APPLY (SELECT COUNT(*) AS family_count, STRING_AGG(CAST(jf.family_code AS NVARCHAR(30)), N'', '') AS family_codes
             FROM grade.tbl_Grade_Family gf JOIN masters.tbl_Job_Family jf ON jf.job_family_id = gf.job_family_id
             WHERE gf.salary_grade_id = gb.salary_grade_id) fam
OUTER APPLY (SELECT COUNT(*) AS weight_rows, SUM(w.weight_pct) AS weight_total
             FROM masters.tbl_Pillar_Weights w WHERE w.salary_grade_id = gb.salary_grade_id) wc
OUTER APPLY (SELECT SUM(CASE WHEN requirement_type = ''GATE'' THEN 1 ELSE 0 END) AS gate_count,
                    SUM(CASE WHEN requirement_type = ''PREFERRED'' THEN 1 ELSE 0 END) AS preferred_count
             FROM selection.tbl_Profile_Certifications pc WHERE pc.salary_grade_id = gb.salary_grade_id) cc
LEFT JOIN selection.tbl_Profile_Experience pe ON pe.salary_grade_id = gb.salary_grade_id
WHERE gb.is_deleted = 0;';
EXEC sys.sp_executesql @sql;

SET @sql = N'CREATE OR ALTER VIEW selection.vw_Profile_Weight_Check
AS
SELECT gb.salary_grade_id,
       gb.profile_code,
       COUNT(w.pillar_code)                       AS weight_rows,
       (SELECT COUNT(*) FROM masters.tbl_Attribute_Pillars) AS pillars,
       SUM(w.weight_pct)                          AS weight_total,
       CASE WHEN COUNT(w.pillar_code) = 0 THEN ''NOT_SET''
            WHEN COUNT(w.pillar_code) <> (SELECT COUNT(*) FROM masters.tbl_Attribute_Pillars) THEN ''MISSING_PILLAR''
            WHEN SUM(w.weight_pct) <> 100 THEN ''TOTAL_NOT_100''
            ELSE ''OK'' END                       AS check_state
FROM grade.tbl_Grade_Benifit gb
LEFT JOIN masters.tbl_Pillar_Weights w ON w.salary_grade_id = gb.salary_grade_id
WHERE gb.is_deleted = 0
GROUP BY gb.salary_grade_id, gb.profile_code;';
EXEC sys.sp_executesql @sql;

SET @sql = N'CREATE OR ALTER VIEW selection.vw_Candidate_Ranking
AS
SELECT fs.requisition_line_id,
       fs.stage_code,
       fs.round_no,
       fs.candidate_id,
       c.full_name                                   AS candidate_name,
       fs.final_score,
       RANK() OVER (PARTITION BY fs.requisition_line_id, fs.stage_code, fs.round_no
                    ORDER BY fs.final_score DESC)    AS rank_in_line,
       fs.confidence_code,
       cl.next_step_code,
       ISNULL(fl.open_flags, 0)                      AS open_flag_count,
       fs.computed_at
FROM selection.tbl_Candidate_Final_Scores fs
JOIN sourcing.tbl_Candidates c ON c.candidate_id = fs.candidate_id
LEFT JOIN masters.tbl_Confidence_Level cl ON cl.confidence_code = fs.confidence_code
OUTER APPLY (SELECT COUNT(*) AS open_flags
             FROM selection.tbl_Candidate_Flags f
             WHERE f.requisition_line_id = fs.requisition_line_id
               AND f.candidate_id = fs.candidate_id
               AND f.cleared_at IS NULL) fl;';
EXEC sys.sp_executesql @sql;

/* average per pillar of submitted scorecards, and the pass mark from the line''s frozen profile */
SET @sql = N'CREATE OR ALTER VIEW selection.vw_Final_Pillar_Scores
AS
SELECT e.requisition_line_id,
       e.candidate_id,
       e.stage_code,
       e.round_no,
       e.source_code,
       p.pillar_code,
       CAST(AVG(p.score_pct) AS DECIMAL(5,2)) AS avg_score_pct,
       COUNT(p.score_pct)                     AS scored_count,
       MAX(fw.weight_pct)                     AS frozen_weight_pct,
       MAX(fw.min_passing_score)              AS frozen_pass_mark
FROM selection.tbl_Candidate_Evaluations e
JOIN selection.tbl_Candidate_Evaluation_Pillar_Scores p ON p.evaluation_id = e.evaluation_id
LEFT JOIN selection.tbl_Line_Profile_Snapshot s ON s.requisition_line_id = e.requisition_line_id
OUTER APPLY (SELECT j.weight_pct, j.min_passing_score
             FROM OPENJSON(s.profile_json, ''$.weights'')
                  WITH (pillar_code VARCHAR(4) ''$.pillar_code'', weight_pct DECIMAL(4,1) ''$.weight_pct'', min_passing_score TINYINT ''$.min_passing_score'') j
             WHERE j.pillar_code = p.pillar_code) fw
WHERE e.status = ''SUBMITTED''
GROUP BY e.requisition_line_id, e.candidate_id, e.stage_code, e.round_no, e.source_code, p.pillar_code;';
EXEC sys.sp_executesql @sql;

SET @sql = N'CREATE OR ALTER VIEW selection.vw_Interview_Pillar_Summary
AS
WITH plan_rows AS (
    SELECT pli.interview_id, pli.pillar_code, pli.plan_item_id, pli.time_budget_sec, pli.evidence_state,
           SUM(CASE WHEN t.turn_kind = ''ANSWER''    THEN 1 ELSE 0 END) AS answers,
           SUM(CASE WHEN t.turn_kind = ''FOLLOW_UP'' THEN 1 ELSE 0 END) AS follow_ups,
           MAX(CASE WHEN t.has_situation  = 1 THEN 1 ELSE 0 END)      AS has_situation,
           MAX(CASE WHEN t.has_own_action = 1 THEN 1 ELSE 0 END)      AS has_own_action,
           MAX(CASE WHEN t.has_result     = 1 THEN 1 ELSE 0 END)      AS has_result
    FROM selection.tbl_Interview_Plan_Items pli
    LEFT JOIN selection.tbl_Interview_Turns t ON t.plan_item_id = pli.plan_item_id
    GROUP BY pli.interview_id, pli.pillar_code, pli.plan_item_id, pli.time_budget_sec, pli.evidence_state
),
rolled AS (
    SELECT interview_id, pillar_code,
           COUNT(*)                                                       AS planned_questions,
           SUM(ISNULL(time_budget_sec, 0))                                AS time_budget_sec,
           SUM(CASE WHEN evidence_state = ''ENOUGH''  THEN 1 ELSE 0 END)  AS questions_enough,
           SUM(CASE WHEN evidence_state = ''PARTIAL'' THEN 1 ELSE 0 END)  AS questions_partial,
           SUM(CASE WHEN evidence_state IN (''PENDING'',''NONE'') THEN 1 ELSE 0 END) AS questions_open,
           SUM(answers) AS answers, SUM(follow_ups) AS follow_ups,
           MAX(has_situation) AS has_situation, MAX(has_own_action) AS has_own_action, MAX(has_result) AS has_result
    FROM plan_rows
    GROUP BY interview_id, pillar_code
)
SELECT i.interview_id, i.requisition_line_id, i.candidate_id, i.round_no,
       r.pillar_code, pl.pillar_name,
       r.planned_questions, r.time_budget_sec, r.questions_enough, r.questions_partial, r.questions_open,
       r.answers, r.follow_ups, r.has_situation, r.has_own_action, r.has_result,
       ai.ai_score_pct, ai.evidence_rows,
       hu.panel_avg_score_pct, hu.panel_count
FROM rolled r
JOIN selection.tbl_Interviews i ON i.interview_id = r.interview_id
JOIN masters.tbl_Attribute_Pillars pl ON pl.pillar_code = r.pillar_code
OUTER APPLY (SELECT MAX(COALESCE(s.ai_score_pct, s.score_pct)) AS ai_score_pct,
                    (SELECT COUNT(*) FROM selection.tbl_Candidate_Score_Evidence ev
                     JOIN selection.tbl_Candidate_Evaluations e2 ON e2.evaluation_id = ev.evaluation_id
                     WHERE e2.interview_id = r.interview_id AND e2.source_code = ''AI'' AND e2.status = ''SUBMITTED''
                       AND ev.pillar_code = r.pillar_code) AS evidence_rows
             FROM selection.tbl_Candidate_Evaluations e
             JOIN selection.tbl_Candidate_Evaluation_Pillar_Scores s ON s.evaluation_id = e.evaluation_id
             WHERE e.interview_id = r.interview_id AND e.source_code = ''AI'' AND e.status = ''SUBMITTED''
               AND s.pillar_code = r.pillar_code) ai
OUTER APPLY (SELECT CAST(AVG(s.score_pct) AS DECIMAL(5,2)) AS panel_avg_score_pct, COUNT(s.score_pct) AS panel_count
             FROM selection.tbl_Candidate_Evaluations e
             JOIN selection.tbl_Candidate_Evaluation_Pillar_Scores s ON s.evaluation_id = e.evaluation_id
             WHERE e.interview_id = r.interview_id AND e.source_code = ''HUMAN'' AND e.status = ''SUBMITTED''
               AND s.pillar_code = r.pillar_code) hu;';
EXEC sys.sp_executesql @sql;

/* R8: an AI score for a rated pillar must carry at least one quote */
SET @sql = N'CREATE OR ALTER VIEW selection.vw_AI_Score_Without_Evidence
AS
SELECT e.evaluation_id, e.requisition_line_id, e.candidate_id, e.stage_code, e.round_no, e.ai_run_id,
       s.pillar_code, s.score_pct, s.ai_score_pct
FROM selection.tbl_Candidate_Evaluations e
JOIN selection.tbl_Candidate_Evaluation_Pillar_Scores s ON s.evaluation_id = e.evaluation_id
JOIN masters.tbl_Attribute_Pillars p ON p.pillar_code = s.pillar_code AND p.scoring_mode = ''RATED''
WHERE e.source_code = ''AI''
  AND COALESCE(s.ai_score_pct, s.score_pct) IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM selection.tbl_Candidate_Score_Evidence ev
                  WHERE ev.evaluation_id = s.evaluation_id AND ev.pillar_code = s.pillar_code);';
EXEC sys.sp_executesql @sql;

/* ---------------------------------------------------------------------
   V. Verify before committing
   --------------------------------------------------------------------- */
IF OBJECT_ID(N'selection.usp_Save_Profile_Rules', N'P') IS NULL
   OR OBJECT_ID(N'masters.usp_Save_Pillar_Weights', N'P') IS NULL
   OR OBJECT_ID(N'masters.usp_Save_Job_Family_JD', N'P') IS NULL
   OR OBJECT_ID(N'selection.usp_Freeze_Line_Profile', N'P') IS NULL
   OR OBJECT_ID(N'selection.vw_Job_Profiles', N'V') IS NULL
   OR OBJECT_ID(N'selection.vw_Interview_Pillar_Summary', N'V') IS NULL
   OR OBJECT_ID(N'selection.TR_Profile_Experience_Procedure_Only', N'TR') IS NULL
   OR OBJECT_ID(N'masters.TR_Job_Family_JD_Guard', N'TR') IS NULL
   OR (SELECT COUNT(*) FROM masters.tbl_Attribute_Pillars WHERE pillar_code IN ('KNOW','SKIL','COMP','RESP','CERT','EXPR')) <> 6
    THROW 55004, N'Final check failed: a procedure, view, trigger or pillar is missing. Rolled back.', 1;

COMMIT TRAN;

/* ---------------------------------------------------------------------
   R. Report
   --------------------------------------------------------------------- */
SELECT N'pillars' AS seed, COUNT(*) AS rows_now FROM masters.tbl_Attribute_Pillars
UNION ALL SELECT N'filters', COUNT(*) FROM masters.tbl_Selection_Filters
UNION ALL SELECT N'experience relevance', COUNT(*) FROM masters.tbl_Experience_Relevance
UNION ALL SELECT N'confidence levels', COUNT(*) FROM masters.tbl_Confidence_Level
UNION ALL SELECT N'flag types', COUNT(*) FROM masters.tbl_Flag_Type;

SELECT check_state, COUNT(*) AS job_profiles FROM selection.vw_Profile_Weight_Check GROUP BY check_state;
