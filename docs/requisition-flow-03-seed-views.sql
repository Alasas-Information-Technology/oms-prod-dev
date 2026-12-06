/* =====================================================================
   Requisition flow v2, part 3: seeds, one rule, views
   Database : DIEZ-BUILD-DB (development)
   Needs    : requisition-flow-01-tables.sql and
              requisition-flow-02-masters-change.sql have been run.
   Replaces : the earlier "part 2" (requisition-flow-02-seed-views.sql).
              Do NOT run that file; it seeded tables that no longer exist.

   WHAT IT DOES
     1. Seeds the lookups. Every row is a proposal that Flexible Workforce
        or HR can edit. Rows marked [video] come from the FLEXIS demo video;
        rows marked [assumed] are mine and need confirming.
          masters.tbl_Contract_Routes          7 rows  (F L E X I S AI)
          masters.tbl_Request_Work_Type        4 rows
          masters.tbl_Request_Speed            4 rows
          masters.tbl_Request_Hours            4 rows
          masters.tbl_Request_Situation        6 rows
          masters.tbl_Request_Duration         4 rows
          masters.tbl_Request_Cost_Basis       3 rows
     2. One rule the database enforces:
          requisition.tbl_Route_Choices refuses UPDATE and DELETE.
     3. Four views (computed, never stored):
          requisition.vw_Request_Brief          one row per request, answers as names
          requisition.vw_Route_Advice_Latest    the newest advice of each request
          requisition.vw_Route_Overrides        where the manager did not follow the advice

   NOT SEEDED (these already exist or are decisions, see the spec section 14)
     * Role, level, location and area. They come from the masters you
       already have: masters.tbl_Designation, tbl_Grade_Category,
       tbl_Deployment_Model and tbl_Job_Family.
     * masters.tbl_Contract_Routes.owner_org_unit_id and default_owner_user_id
       (who owns a request after approval). Example when you know them:
         UPDATE masters.tbl_Contract_Routes
            SET default_owner_user_id = '<user id of the Flexible Workforce lead>'
          WHERE route_code IN ('L','E','X','I','S','AI');
     * Settings. The flow's settings (advice on or off, cache minutes, rate
       limits, model timeout) are in the settings registry in code, not in
       tbl_Requisition_Settings. A missing row means the default.

   HOW TO RUN
     Run the whole file in one go. There is no GO. Safe to run again:
     seeds insert only missing keys; the trigger and views use CREATE OR ALTER.
     After the first run, change rows with UPDATE, not by editing this file,
     because a second run never overwrites a row that exists.

   ERROR NUMBERS (part 3)
     55601 a table or column from part 1 or 2 is missing (names are listed)
     55602 file 02 has not been run (the old tables are still there)
     55611 a route choice cannot be changed or deleted (raised by the rule)
   ===================================================================== */

SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @msg NVARCHAR(2000);

DECLARE @need TABLE (obj NVARCHAR(128) NOT NULL);
INSERT INTO @need (obj) VALUES
    (N'masters.tbl_Contract_Routes'),
    (N'masters.tbl_Request_Work_Type'),
    (N'masters.tbl_Request_Speed'),
    (N'masters.tbl_Request_Hours'),
    (N'masters.tbl_Request_Situation'),
    (N'masters.tbl_Request_Duration'),
    (N'masters.tbl_Request_Cost_Basis'),
    (N'requisition.tbl_Route_Advice'),
    (N'requisition.tbl_Route_Advice_Scores'),
    (N'requisition.tbl_Route_Choices'),
    (N'masters.tbl_Designation'),
    (N'masters.tbl_Grade_Category'),
    (N'masters.tbl_Deployment_Model'),
    (N'masters.tbl_Job_Family');

DECLARE @missing NVARCHAR(1000) =
    (SELECT STRING_AGG(n.obj, N', ') FROM @need n WHERE OBJECT_ID(n.obj, N'U') IS NULL);

IF @missing IS NOT NULL
BEGIN
    SET @msg = N'Missing in database ' + DB_NAME() + N': ' + @missing
        + N'. Run requisition-flow-01-tables.sql and then requisition-flow-02-masters-change.sql first.';
    THROW 55601, @msg, 1;
END;

IF OBJECT_ID(N'masters.tbl_Request_Factor_Options', N'U') IS NOT NULL
   OR OBJECT_ID(N'masters.tbl_Request_Factors', N'U') IS NOT NULL
    THROW 55602, N'The old question tables are still there. Run requisition-flow-02-masters-change.sql first.', 1;

IF COL_LENGTH(N'requisition.tbl_Requisition_Lines', N'work_type_code') IS NULL
   OR COL_LENGTH(N'requisition.tbl_Requisition_Lines', N'speed_code') IS NULL
   OR COL_LENGTH(N'requisition.tbl_Requisition_Lines', N'hours_code') IS NULL
   OR COL_LENGTH(N'requisition.tbl_Requisition_Lines', N'situation_code') IS NULL
   OR COL_LENGTH(N'requisition.tbl_Requisition_Lines', N'duration_code') IS NULL
   OR COL_LENGTH(N'requisition.tbl_Requisition_Lines', N'cost_basis_code') IS NULL
    THROW 55601, N'requisition.tbl_Requisition_Lines is missing one of the six new columns. Run requisition-flow-02-masters-change.sql first.', 1;

IF COL_LENGTH(N'requisition.tbl_Requisition_Lines', N'job_family_id') IS NULL
    THROW 55601, N'requisition.tbl_Requisition_Lines has no job_family_id column. Run requisition-flow-02-masters-change.sql again (the current version adds it).', 1;

IF COL_LENGTH(N'masters.tbl_Job_Family', N'job_family_id') IS NULL
   OR COL_LENGTH(N'masters.tbl_Job_Family', N'family_name') IS NULL
    THROW 55601, N'masters.tbl_Job_Family has no job_family_id or no family_name column. The view of this file reads both.', 1;

DECLARE @sql NVARCHAR(MAX);

BEGIN TRAN;

/* ---------------------------------------------------------------------
   1a. masters.tbl_Contract_Routes
       Names and letters are from the video. Funding class and spend type
       are from the video (F is CAPEX headcount, the rest OPEX; the AI Agent
       is OPEX technology). Start text, cost model and commitment are from
       the video for F and X only; the other five are [assumed].
   --------------------------------------------------------------------- */
INSERT INTO masters.tbl_Contract_Routes
    (route_code, route_name, tagline, description, funding_class, spend_type, cost_model, start_text, commitment_text, owner_team_name, display_order)
SELECT v.route_code, v.route_name, v.tagline, v.description, v.funding_class, v.spend_type, v.cost_model, v.start_text, v.commitment_text, v.owner_team_name, v.display_order
FROM (VALUES
  ('F',  N'Full Time',    N'A permanent seat on the headcount',
        N'A permanent employee on DIEZ headcount. Right for work that will still be there in two years.',
        'CAPEX', 'MANPOWER',   N'Headcount (CAPEX)',                         N'6 to 10 weeks', N'Permanent',                     N'People & Talent',   1),   -- start/commitment [video]; owner team [assumed]
  ('L',  N'Limited Term', N'A fixed-term contract for a defined period',
        N'A contract with an end date, through an approved provider. Right for work with a known length of several months to two years.',
        'OPEX', 'OUTSOURCE',   N'OPEX per head per month',                   N'4 to 6 weeks',  N'Fixed term, 6 to 24 months',    N'Flexible Workforce', 2),   -- [assumed]
  ('E',  N'Expert',       N'Specialist advice, when you need it',
        N'A specialist engaged for advice or a narrow piece of expertise, by the day or by the assignment.',
        'OPEX', 'OUTSOURCE',   N'OPEX per day or per assignment',            N'1 to 2 weeks',  N'Per assignment',                N'Flexible Workforce', 3),   -- [assumed]
  ('X',  N'Seasonal',     N'Extra hands for a peak, then gone',
        N'Temporary staff through an approved provider for a peak, an event or a campaign. Can start within a week, paid from the operating budget, with no permanent headcount.',
        'OPEX', 'OUTSOURCE',   N'OPEX per head per day',                     N'3 to 7 days',   N'Per peak',                      N'Flexible Workforce', 4),   -- start/cost/commitment [video]
  ('I',  N'Interim',      N'Cover for a gap or a leader in transition',
        N'Someone steps in to cover a vacant seat, a leave or a leader in transition until the seat is filled.',
        'OPEX', 'OUTSOURCE',   N'OPEX per head per month',                   N'2 to 3 weeks',  N'Until the seat is filled',      N'Flexible Workforce', 5),   -- [assumed]
  ('S',  N'Specific',     N'A defined piece of work, delivered',
        N'A provider delivers a defined piece of work. DIEZ pays for the result, not for the person.',
        'OPEX', 'OUTSOURCE',   N'OPEX per deliverable',                      N'2 to 4 weeks',  N'Per deliverable',               N'Flexible Workforce', 6),   -- [assumed]
  ('AI', N'AI Agent',     N'Software that does the work better than a hire',
        N'For repetitive digital work that software does better than a person. Paid as a software subscription or usage.',
        'OPEX', 'TECHNOLOGY',  N'Software OPEX (licence or usage)',          N'1 to 3 weeks',  N'Subscription',                  N'Flexible Workforce', 7)    -- [assumed]
) AS v (route_code, route_name, tagline, description, funding_class, spend_type, cost_model, start_text, commitment_text, owner_team_name, display_order)
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Contract_Routes r WHERE r.route_code = v.route_code);

/* ---------------------------------------------------------------------
   1b. The six request masters.
       Labels follow the video, except working hours (the video does not
       show those cards) [assumed]. keywords are mine [assumed]: words the
       brief reader looks for, separated by |. They are matched as whole
       words or phrases, so a phrase such as "in two weeks" is safer than
       "two weeks" where the same words could also mean a duration.
   --------------------------------------------------------------------- */

-- Type of work
INSERT INTO masters.tbl_Request_Work_Type (work_type_code, work_type_name, hint, keywords, display_order)
SELECT v.code, v.name, v.hint, v.keywords, v.display_order
FROM (VALUES
  ('DECISIONS_PEOPLE',   N'Decisions and people',     N'Leads a team or makes the calls',            N'head of|lead|manage|director|decide|team leader|supervise',                         1),
  ('SPECIALIST_ADVICE',  N'Specialist advice',        N'Expert opinion on a narrow subject',         N'advice|advisor|adviser|legal|expert|consult|opinion|counsel',                       2),
  ('HANDS_ON',           N'Hands-on delivery',        N'Does the work itself',                       N'follow up|follow-up|deliver|execute|operate|support|handle|crew|hands-on',          3),
  ('REPETITIVE_DIGITAL', N'Repetitive digital tasks', N'Rule-based work done on screen, in volume',  N'invoice|matching|data entry|reconcile|reconciliation|24/7|repetitive|automate|bot', 4)
) AS v (code, name, hint, keywords, display_order)
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Work_Type t WHERE t.work_type_code = v.code);

-- Speed
INSERT INTO masters.tbl_Request_Speed (speed_code, speed_name, hint, keywords, display_order)
SELECT v.code, v.name, v.hint, v.keywords, v.display_order
FROM (VALUES
  ('WITHIN_DAYS',   N'Within days',     NULL, N'next week|this week|asap|urgent|urgently|immediately|within days|tomorrow',                                        1),
  ('WEEKS_2_4',     N'2 to 4 weeks',    NULL, N'in two weeks|in 2 weeks|within two weeks|in three weeks|in 3 weeks|in four weeks|in 4 weeks|this month',          2),
  ('MONTHS_1_3',    N'1 to 3 months',   NULL, N'next month|in a couple of months|in two months|in 2 months',                                                       3),
  ('NO_FIXED_DATE', N'No fixed date',   NULL, N'no rush|flexible start|whenever|no deadline',                                                                      4)
) AS v (code, name, hint, keywords, display_order)
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Speed t WHERE t.speed_code = v.code);

-- Working hours [assumed]
INSERT INTO masters.tbl_Request_Hours (hours_code, hours_name, hint, keywords, display_order)
SELECT v.code, v.name, v.hint, v.keywords, v.display_order
FROM (VALUES
  ('FULL_TIME', N'Full-time',               N'Standard 40 hours a week', N'full-time|full time|40 hours|nine to five|9 to 5',                        1),
  ('PART_TIME', N'Part-time',               NULL,                        N'part-time|part time|half day|20 hours',                                   2),
  ('SHIFTS',    N'Shifts or 24/7',          NULL,                        N'shift|shifts|24/7|night|rota|roster|round the clock',                     3),
  ('FLEXIBLE',  N'Flexible or by the task', NULL,                        N'flexible hours|by the task|ad hoc|on demand|as needed',                   4)
) AS v (code, name, hint, keywords, display_order)
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Hours t WHERE t.hours_code = v.code);

-- Situation
INSERT INTO masters.tbl_Request_Situation (situation_code, situation_name, hint, keywords, display_order)
SELECT v.code, v.name, v.hint, v.keywords, v.display_order
FROM (VALUES
  ('ONGOING',        N'Ongoing',        NULL, N'ongoing|permanent|long term|long-term|business as usual',                              1),
  ('PROJECT',        N'Project',        NULL, N'project|launch|implementation|migration|rollout',                                      2),
  ('SURGE',          N'Surge or peak',  NULL, N'surge|peak|wave|trade show|season|seasonal|backlog|rush|busy|campaign',                3),
  ('COVER',          N'Cover',          NULL, N'maternity|cover|leave|sick|absence|vacation|resignation|notice period',                4),
  ('ADVISORY',       N'Advisory',       NULL, N'advice|advisory|opinion|review|consult',                                               5),
  ('WHOLE_FUNCTION', N'Whole function', NULL, N'whole function|entire function|new department|set up a team|outsource the',          6)
) AS v (code, name, hint, keywords, display_order)
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Situation t WHERE t.situation_code = v.code);

-- How long it is needed. planning_months is the upper end of each band; the 24 for "Over 12 months" is [assumed].
INSERT INTO masters.tbl_Request_Duration (duration_code, duration_name, hint, keywords, planning_months, display_order)
SELECT v.code, v.name, v.hint, v.keywords, v.planning_months, v.display_order
FROM (VALUES
  ('UNDER_1M', N'Under 1 month',   NULL, N'few days|for a week|for one week|for two weeks|for 2 weeks|under a month|short',                1,  1),
  ('M1_3',     N'1 to 3 months',   NULL, N'three months|3 months|90 days|one to three months|a quarter',                                   3,  2),
  ('M3_12',    N'3 to 12 months',  NULL, N'six months|6 months|nine months|9 months|twelve months|12 months|one year',                    12,  3),
  ('OVER_12M', N'Over 12 months',  NULL, N'two years|2 years|18 months|permanent|long term|long-term',                                    24,  4)
) AS v (code, name, hint, keywords, planning_months, display_order)
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Duration t WHERE t.duration_code = v.code);

-- Cost: the budget the manager has in mind (a hint to the advisor, not the final budget)
INSERT INTO masters.tbl_Request_Cost_Basis (cost_basis_code, cost_basis_name, hint, keywords, funding_hint, display_order)
SELECT v.code, v.name, v.hint, v.keywords, v.funding_hint, v.display_order
FROM (VALUES
  ('HEADCOUNT',  N'Headcount (CAPEX)',         N'A permanent seat on the headcount budget',             N'headcount|permanent seat|permanent role|capex',  'CAPEX', 1),
  ('OPEX',       N'OPEX or outsourced spend',  N'Paid from the operating budget, no permanent headcount', N'opex|outsourced|operating budget|contractor',   'OPEX',  2),
  ('LET_DECIDE', N'Let FLEXIS decide',         NULL,                                                    NULL,                                              NULL,    3)
) AS v (code, name, hint, keywords, funding_hint, display_order)
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Cost_Basis t WHERE t.cost_basis_code = v.code);

/* ---------------------------------------------------------------------
   2. Rule: a route choice is never changed or deleted
   --------------------------------------------------------------------- */
SET @sql = N'CREATE OR ALTER TRIGGER requisition.TR_Route_Choices_Append_Only
ON requisition.tbl_Route_Choices
INSTEAD OF UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    THROW 55611, N''Route choices are append-only. A change of mind is a new row.'', 1;
END;';
EXEC sys.sp_executesql @sql;

/* ---------------------------------------------------------------------
   3. Views
   --------------------------------------------------------------------- */
SET @sql = N'CREATE OR ALTER VIEW requisition.vw_Request_Brief
AS
SELECT r.requisition_id,
       r.requisition_no,
       r.status,
       r.org_unit_id,
       r.requestor_user_id,
       l.line_id,
       d.designation_name        AS role_name,
       r.business_justification  AS need_text,
       l.resources,
       r.preferred_route_code,
       r.chosen_route_code,
       r.recommended_route_code,
       r.advice_decision,
       wt.work_type_name         AS work_type,
       gc.cat_code               AS level_name,
       jf.family_name            AS area_name,
       dm.deployment_name        AS location_name,
       sp.speed_name             AS speed,
       hr.hours_name             AS working_hours,
       si.situation_name         AS situation,
       du.duration_name          AS duration,
       cb.cost_basis_name        AS cost_basis
FROM requisition.tbl_Requisitions r
LEFT JOIN requisition.tbl_Requisition_Lines l  ON l.requisition_id = r.requisition_id AND l.line_no = 1
LEFT JOIN masters.tbl_Designation           d  ON d.designation_id  = l.designation_id
LEFT JOIN masters.tbl_Grade_Category        gc ON gc.category_id    = l.category_id
LEFT JOIN masters.tbl_Deployment_Model      dm ON dm.deployment_id  = l.deployment_id
LEFT JOIN masters.tbl_Job_Family            jf ON jf.job_family_id  = l.job_family_id
LEFT JOIN masters.tbl_Request_Work_Type     wt ON wt.work_type_code = l.work_type_code
LEFT JOIN masters.tbl_Request_Speed         sp ON sp.speed_code     = l.speed_code
LEFT JOIN masters.tbl_Request_Hours         hr ON hr.hours_code     = l.hours_code
LEFT JOIN masters.tbl_Request_Situation     si ON si.situation_code = l.situation_code
LEFT JOIN masters.tbl_Request_Duration      du ON du.duration_code  = l.duration_code
LEFT JOIN masters.tbl_Request_Cost_Basis    cb ON cb.cost_basis_code = l.cost_basis_code;';
EXEC sys.sp_executesql @sql;

SET @sql = N'CREATE OR ALTER VIEW requisition.vw_Route_Advice_Latest
AS
SELECT a.advice_id, a.requisition_id, a.run_no, a.status,
       a.asked_route_code, a.recommended_route_code, a.recommended_score,
       a.headline, a.model_name, a.prompt_version, a.created_at
FROM requisition.tbl_Route_Advice a
WHERE a.run_no = (SELECT MAX(x.run_no) FROM requisition.tbl_Route_Advice x WHERE x.requisition_id = a.requisition_id);';
EXEC sys.sp_executesql @sql;

SET @sql = N'CREATE OR ALTER VIEW requisition.vw_Route_Overrides
AS
SELECT c.choice_id, c.requisition_id, r.requisition_no, c.decision,
       c.asked_route_code, c.recommended_route_code, c.chosen_route_code,
       sr.fit_score AS recommended_fit, sc.fit_score AS chosen_fit,
       c.override_reason, c.round_no, c.decided_by, c.decided_at
FROM requisition.tbl_Route_Choices c
JOIN requisition.tbl_Requisitions r ON r.requisition_id = c.requisition_id
LEFT JOIN requisition.tbl_Route_Advice_Scores sr ON sr.advice_id = c.advice_id AND sr.route_code = c.recommended_route_code
LEFT JOIN requisition.tbl_Route_Advice_Scores sc ON sc.advice_id = c.advice_id AND sc.route_code = c.chosen_route_code
WHERE c.decision IN (''KEEP_ASKED'', ''CHOOSE_OTHER'');';
EXEC sys.sp_executesql @sql;

COMMIT TRAN;

/* ---------------------------------------------------------------------
   4. Check what was created
   --------------------------------------------------------------------- */
SELECT 'Contract_Routes' AS lookup, COUNT(*) AS rows_now, 7 AS expected FROM masters.tbl_Contract_Routes
UNION ALL SELECT 'Request_Work_Type',  COUNT(*), 4 FROM masters.tbl_Request_Work_Type
UNION ALL SELECT 'Request_Speed',      COUNT(*), 4 FROM masters.tbl_Request_Speed
UNION ALL SELECT 'Request_Hours',      COUNT(*), 4 FROM masters.tbl_Request_Hours
UNION ALL SELECT 'Request_Situation',  COUNT(*), 6 FROM masters.tbl_Request_Situation
UNION ALL SELECT 'Request_Duration',   COUNT(*), 4 FROM masters.tbl_Request_Duration
UNION ALL SELECT 'Request_Cost_Basis', COUNT(*), 3 FROM masters.tbl_Request_Cost_Basis;

SELECT SCHEMA_NAME(o.schema_id) AS schema_name, o.name AS object_name, o.type_desc
FROM sys.objects o
WHERE o.name IN (N'TR_Route_Choices_Append_Only', N'vw_Request_Brief', N'vw_Route_Advice_Latest', N'vw_Route_Overrides')
ORDER BY o.type_desc, o.name;

-- Information only: what the three existing masters offer to the wizard.
-- The wizard shows rows that are active and not deleted (see the spec, section 8).
SELECT 'Designation (role)'      AS master, COUNT(*) AS rows_total FROM masters.tbl_Designation
UNION ALL SELECT 'Grade_Category (level)', COUNT(*) FROM masters.tbl_Grade_Category
UNION ALL SELECT 'Deployment_Model (location)', COUNT(*) FROM masters.tbl_Deployment_Model
UNION ALL SELECT 'Job_Family (area)', COUNT(*) FROM masters.tbl_Job_Family;