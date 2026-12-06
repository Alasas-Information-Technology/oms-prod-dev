/* =====================================================================
   Requisition flow v2 (route advice), part 2 of 2: seeds, rule, views
   Database : DIEZ-BUILD-DB (development)
   Needs    : requisition-flow-01-tables.sql has been run.

   WHAT IT DOES
     1. Seeds the lookups. Every row is a proposal that Flexible Workforce
        or HR can edit. Rows marked [video] come from the FLEXIS demo video;
        rows marked [assumed] are mine and need confirming.
          masters.tbl_Contract_Routes          7 rows  (F L E X I S AI)
          masters.tbl_Request_Factors          9 rows  (the wizard questions)
          masters.tbl_Request_Factor_Options  42 rows  (the cards)
          masters.tbl_Request_Level_Bands       4 rows  (empty on purpose, HR fills)
     2. One rule the database enforces:
          requisition.tbl_Route_Choices refuses UPDATE and DELETE.
     3. Three views (computed, never stored):
          requisition.vw_Request_Brief          one row per request, answers as columns
          requisition.vw_Route_Advice_Latest    the newest advice of each request
          requisition.vw_Route_Overrides        where the manager did not follow the advice

   HOW TO RUN
     Run the whole file in one go. There is no GO. Safe to run again:
     seeds insert only missing keys; the trigger and views use CREATE OR ALTER.
     After the first run, edit rows with UPDATE, not by editing this file,
     because a second run never overwrites a row that exists.

   NOT SEEDED (content is a decision, see the spec section 14)
     * masters.tbl_Contract_Routes.owner_org_unit_id and default_owner_user_id
       (who owns a request after approval). Example when you know them:
         UPDATE masters.tbl_Contract_Routes
            SET default_owner_user_id = '<user id of the Flexible Workforce lead>'
          WHERE route_code IN ('L','E','X','I','S','AI');
     * masters.tbl_Request_Level_Bands monthly_min / monthly_max (or a job grade).
     * masters.tbl_Request_Factor_Options.job_family_id for the nine areas.
     * Settings. The flow's settings (advice on or off, cache minutes, rate
       limits, model timeout) are added to the settings registry in code
       (settings.registry.ts), not to tbl_Requisition_Settings. A missing row
       is not an error; the registry default is used. See the spec, section 9.

   ERROR NUMBERS (part 2)
     55401 part 1 not run; 55411 a route choice cannot be changed or deleted.
   ===================================================================== */

SET NOCOUNT ON;
SET XACT_ABORT ON;

IF OBJECT_ID(N'masters.tbl_Contract_Routes', N'U') IS NULL
   OR OBJECT_ID(N'masters.tbl_Request_Factors', N'U') IS NULL
   OR OBJECT_ID(N'masters.tbl_Request_Factor_Options', N'U') IS NULL
   OR OBJECT_ID(N'masters.tbl_Request_Level_Bands', N'U') IS NULL
   OR OBJECT_ID(N'requisition.tbl_Route_Choices', N'U') IS NULL
   OR OBJECT_ID(N'requisition.tbl_Route_Advice', N'U') IS NULL
   OR OBJECT_ID(N'requisition.tbl_Requisition_Factor_Values', N'U') IS NULL
    THROW 55401, N'Run requisition-flow-01-tables.sql first: the requisition flow v2 tables are missing.', 1;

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
   1b. masters.tbl_Request_Factors: the nine questions in six groups [video]
   --------------------------------------------------------------------- */
INSERT INTO masters.tbl_Request_Factors (factor_code, factor_group, group_name, question_text, is_required, display_order)
SELECT v.factor_code, v.factor_group, v.group_name, v.question_text, v.is_required, v.display_order
FROM (VALUES
  ('BRAIN_TYPE',  1, N'Brain',         N'What type of work is it?',          1, 1),
  ('BRAIN_LEVEL', 1, N'Brain',         N'What level is the role?',           1, 2),
  ('BRAIN_AREA',  1, N'Brain',         N'Which area is it in?',              0, 3),
  ('LOCATION',    2, N'Location',      N'Where will the work happen?',       1, 4),
  ('SPEED',       3, N'Speed',         N'How soon do you need someone?',     1, 5),
  ('HOURS',       4, N'Working hours', N'What working pattern is needed?',   1, 6),
  ('SITUATION',   5, N'Situation',     N'What is the situation?',            1, 7),
  ('DURATION',    5, N'Situation',     N'How long is it needed?',            1, 8),
  ('COST',        6, N'Cost',          N'Which budget will it sit on?',      1, 9)
) AS v (factor_code, factor_group, group_name, question_text, is_required, display_order)
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Factors f WHERE f.factor_code = v.factor_code);

/* ---------------------------------------------------------------------
   1c. masters.tbl_Request_Factor_Options
       Labels are from the video, except HOURS (the video does not show the
       cards; the four here follow the FLEXIS proof-of-concept notes) [assumed].
       keywords are mine [assumed]: words the brief reader looks for.
       planning_months (DURATION only) is the upper end of each band; the
       "Over 12 months" value of 24 is [assumed].
   --------------------------------------------------------------------- */
INSERT INTO masters.tbl_Request_Factor_Options (factor_code, option_code, option_label, hint, keywords, planning_months, display_order)
SELECT v.factor_code, v.option_code, v.option_label, v.hint, v.keywords, v.planning_months, v.display_order
FROM (VALUES
  -- BRAIN_TYPE
  ('BRAIN_TYPE',  'DECISIONS_PEOPLE',  N'Decisions and people',   NULL, N'head of|lead|manage|director|decide|team leader|supervise',                      NULL, 1),
  ('BRAIN_TYPE',  'SPECIALIST_ADVICE', N'Specialist advice',      NULL, N'advice|advisor|adviser|legal|expert|consult|opinion|counsel',                    NULL, 2),
  ('BRAIN_TYPE',  'HANDS_ON',          N'Hands-on delivery',      NULL, N'follow up|follow-up|deliver|execute|operate|support|handle|crew|hands-on',       NULL, 3),
  ('BRAIN_TYPE',  'REPETITIVE_DIGITAL',N'Repetitive digital tasks',NULL,N'invoice|matching|data entry|reconcile|reconciliation|24/7|repetitive|automate|bot', NULL, 4),
  -- BRAIN_LEVEL
  ('BRAIN_LEVEL', 'ENTRY',             N'Entry level',            NULL, N'junior|entry level|entry-level|graduate|intern|assistant',                       NULL, 1),
  ('BRAIN_LEVEL', 'PROFESSIONAL',      N'Professional',           NULL, N'officer|specialist|executive|developer|analyst|professional|coordinator',        NULL, 2),
  ('BRAIN_LEVEL', 'SENIOR_EXPERT',     N'Senior expert',          NULL, N'senior|expert|principal|consultant',                                             NULL, 3),
  ('BRAIN_LEVEL', 'LEADER',            N'Leader',                 NULL, N'head of|director|vp|vice president|chief|manager',                               NULL, 4),
  -- BRAIN_AREA (optional question)
  ('BRAIN_AREA',  'BUSINESS_DEV',      N'Business development',   NULL, N'business develop|leads|sales|partnership|partnerships|trade show',               NULL, 1),
  ('BRAIN_AREA',  'TECHNOLOGY',        N'Technology',             NULL, N'software|developer|cloud|data|cyber|it support|engineer',                        NULL, 2),
  ('BRAIN_AREA',  'LEGAL',             N'Legal',                  NULL, N'legal|contract|compliance|counsel|lawyer',                                       NULL, 3),
  ('BRAIN_AREA',  'FINANCE',           N'Finance',                NULL, N'finance|invoice|accounts|audit|budget|payable|receivable|accountant',            NULL, 4),
  ('BRAIN_AREA',  'HR',                N'HR',                     NULL, N'recruit|recruitment|payroll|talent|human resources',                             NULL, 5),
  ('BRAIN_AREA',  'OPERATIONS',        N'Operations',             NULL, N'operations|logistics|warehouse|facility|facilities|procurement',                 NULL, 6),
  ('BRAIN_AREA',  'CUSTOMER_SERVICE',  N'Customer service',       NULL, N'customer|call centre|call center|helpdesk|service desk',                         NULL, 7),
  ('BRAIN_AREA',  'EVENTS',            N'Events',                 NULL, N'event|events|exhibition|conference|expo',                                        NULL, 8),
  ('BRAIN_AREA',  'MARKETING',         N'Marketing',              NULL, N'marketing|brand|content|social media|design',                                    NULL, 9),
  -- LOCATION
  ('LOCATION',    'ONSITE',            N'On-site at DIEZ',        N'DAFZA, DSO or Dubai CommerCity offices', N'on-site|onsite|in the office|dafza|dso|commercity', NULL, 1),
  ('LOCATION',    'HYBRID',            N'Hybrid',                 NULL, N'hybrid|two days in|three days in',                                               NULL, 2),
  ('LOCATION',    'REMOTE',            N'Remote, anywhere',       NULL, N'remote|work from home|anywhere|offshore',                                        NULL, 3),
  ('LOCATION',    'PROVIDER_SITE',     N'At the provider site',   NULL, N'provider site|vendor site|at the provider|off-site|offsite',                     NULL, 4),
  -- SPEED
  ('SPEED',       'WITHIN_DAYS',       N'Within days',            NULL, N'next week|this week|asap|urgent|urgently|immediately|within days|tomorrow',      NULL, 1),
  ('SPEED',       'WEEKS_2_4',         N'2 to 4 weeks',           NULL, N'two weeks|2 weeks|three weeks|3 weeks|four weeks|4 weeks|this month',            NULL, 2),
  ('SPEED',       'MONTHS_1_3',        N'1 to 3 months',          NULL, N'next month|couple of months|in two months|in 2 months',                          NULL, 3),
  ('SPEED',       'NO_FIXED_DATE',     N'No fixed date',          NULL, N'no rush|flexible start|whenever|no deadline',                                    NULL, 4),
  -- HOURS [assumed]
  ('HOURS',       'FULL_TIME',         N'Full-time',              N'Standard 40 hours a week', N'full-time|full time|40 hours|nine to five|9 to 5',        NULL, 1),
  ('HOURS',       'PART_TIME',         N'Part-time',              NULL, N'part-time|part time|half day|20 hours',                                          NULL, 2),
  ('HOURS',       'SHIFTS',            N'Shifts or 24/7',         NULL, N'shift|shifts|24/7|night|rota|roster|round the clock',                            NULL, 3),
  ('HOURS',       'FLEXIBLE',          N'Flexible or by the task',NULL, N'flexible hours|by the task|ad hoc|on demand|as needed',                          NULL, 4),
  -- SITUATION
  ('SITUATION',   'ONGOING',           N'Ongoing',                NULL, N'ongoing|permanent|long term|long-term|business as usual',                         NULL, 1),
  ('SITUATION',   'PROJECT',           N'Project',                NULL, N'project|launch|implementation|migration|rollout',                                NULL, 2),
  ('SITUATION',   'SURGE',             N'Surge or peak',          NULL, N'surge|peak|wave|trade show|season|seasonal|backlog|rush|busy|campaign',          NULL, 3),
  ('SITUATION',   'COVER',             N'Cover',                  NULL, N'maternity|cover|leave|sick|absence|vacation|resignation|notice period',          NULL, 4),
  ('SITUATION',   'ADVISORY',          N'Advisory',               NULL, N'advice|advisory|opinion|review|consult',                                         NULL, 5),
  ('SITUATION',   'WHOLE_FUNCTION',    N'Whole function',         NULL, N'whole function|entire function|new department|set up a team|outsource the',      NULL, 6),
  -- DURATION (planning_months = upper end of the band)
  ('DURATION',    'UNDER_1M',          N'Under 1 month',          NULL, N'few days|a week|two weeks|under a month|short',                                  1,    1),
  ('DURATION',    'M1_3',              N'1 to 3 months',          NULL, N'three months|3 months|90 days|one to three months|a quarter',                    3,    2),
  ('DURATION',    'M3_12',             N'3 to 12 months',         NULL, N'six months|6 months|nine months|9 months|twelve months|12 months|one year',      12,   3),
  ('DURATION',    'OVER_12M',          N'Over 12 months',         NULL, N'two years|2 years|18 months|permanent|long term|long-term',                      24,   4),
  -- COST
  ('COST',        'HEADCOUNT',         N'Headcount (CAPEX)',      N'A permanent seat on the headcount budget',            N'headcount|permanent seat|permanent role|capex', NULL, 1),
  ('COST',        'OPEX',              N'OPEX or outsourced spend',N'Paid from the operating budget, no permanent headcount', N'opex|outsourced|operating budget|contractor', NULL, 2),
  ('COST',        'LET_DECIDE',        N'Let FLEXIS decide',      NULL, NULL,                                                                              NULL, 3)
) AS v (factor_code, option_code, option_label, hint, keywords, planning_months, display_order)
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Factor_Options o WHERE o.factor_code = v.factor_code AND o.option_code = v.option_code);

/* ---------------------------------------------------------------------
   1d. masters.tbl_Request_Level_Bands: one empty row per level.
       Until HR fills a band, the request says "cost not estimated".
   --------------------------------------------------------------------- */
INSERT INTO masters.tbl_Request_Level_Bands (factor_code, level_option_code, basis_note)
SELECT 'BRAIN_LEVEL', v.level_option_code, N'To be set by HR: monthly range, or a link to a job grade.'
FROM (VALUES ('ENTRY'), ('PROFESSIONAL'), ('SENIOR_EXPERT'), ('LEADER')) AS v (level_option_code)
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Level_Bands b WHERE b.level_option_code = v.level_option_code);

/* ---------------------------------------------------------------------
   2. Rule: a route choice is never changed or deleted
   --------------------------------------------------------------------- */
SET @sql = N'CREATE OR ALTER TRIGGER requisition.TR_Route_Choices_Append_Only
ON requisition.tbl_Route_Choices
INSTEAD OF UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    THROW 55411, N''Route choices are append-only. A change of mind is a new row.'', 1;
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
       r.job_title               AS role_name,
       r.business_justification  AS need_text,
       r.number_of_positions     AS resources,
       r.preferred_route_code,
       r.chosen_route_code,
       r.recommended_route_code,
       r.advice_decision,
       MAX(CASE WHEN f.factor_code = ''BRAIN_TYPE''  THEN f.option_code END) AS brain_type,
       MAX(CASE WHEN f.factor_code = ''BRAIN_LEVEL'' THEN f.option_code END) AS brain_level,
       MAX(CASE WHEN f.factor_code = ''BRAIN_AREA''  THEN f.option_code END) AS brain_area,
       MAX(CASE WHEN f.factor_code = ''LOCATION''    THEN f.option_code END) AS location,
       MAX(CASE WHEN f.factor_code = ''SPEED''       THEN f.option_code END) AS speed,
       MAX(CASE WHEN f.factor_code = ''HOURS''       THEN f.option_code END) AS hours,
       MAX(CASE WHEN f.factor_code = ''SITUATION''   THEN f.option_code END) AS situation,
       MAX(CASE WHEN f.factor_code = ''DURATION''    THEN f.option_code END) AS duration,
       MAX(CASE WHEN f.factor_code = ''COST''        THEN f.option_code END) AS cost
FROM requisition.tbl_Requisitions r
LEFT JOIN requisition.tbl_Requisition_Factor_Values f ON f.requisition_id = r.requisition_id
GROUP BY r.requisition_id, r.requisition_no, r.status, r.org_unit_id, r.requestor_user_id,
         r.job_title, r.business_justification, r.number_of_positions,
         r.preferred_route_code, r.chosen_route_code, r.recommended_route_code, r.advice_decision;';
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
UNION ALL SELECT 'Request_Factors',        COUNT(*), 9  FROM masters.tbl_Request_Factors
UNION ALL SELECT 'Request_Factor_Options', COUNT(*), 42 FROM masters.tbl_Request_Factor_Options
UNION ALL SELECT 'Request_Level_Bands',    COUNT(*), 4  FROM masters.tbl_Request_Level_Bands;

SELECT f.factor_code, COUNT(o.option_code) AS options
FROM masters.tbl_Request_Factors f
LEFT JOIN masters.tbl_Request_Factor_Options o ON o.factor_code = f.factor_code
GROUP BY f.factor_code, f.display_order
ORDER BY f.display_order;

SELECT SCHEMA_NAME(o.schema_id) AS schema_name, o.name AS object_name, o.type_desc
FROM sys.objects o
WHERE o.name IN (N'TR_Route_Choices_Append_Only', N'vw_Request_Brief', N'vw_Route_Advice_Latest', N'vw_Route_Overrides')
ORDER BY o.type_desc, o.name;
