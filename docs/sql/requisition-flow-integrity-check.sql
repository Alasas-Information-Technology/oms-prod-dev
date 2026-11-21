-- Requisition Flow Integrity Check Script
-- Spec sections 12, 15.5, 15.6, 15.8 and prompt FR11 requirement 4.
--
-- Read-only script returning 0 rows when database is consistent.
-- When problems exist, returns:
--   severity ('ERROR' or 'WARNING'), check_id, request_id, table_name, problem
--
SET NOCOUNT ON;

-- 1. Roll-up check: header status must match line rollup status (FR0 item 20 / invariant I6)
SELECT 
    'ERROR' AS severity,
    'I6_ROLLUP_MISMATCH' AS check_id,
    CAST(r.requisition_id AS NVARCHAR(50)) AS request_id,
    'tbl_Requisitions' AS table_name,
    CONCAT('Header status ', r.status, ' does not match single line status ', l.status) AS problem
FROM requisition.tbl_Requisitions r
JOIN requisition.tbl_Requisition_Lines l ON l.requisition_id = r.requisition_id
WHERE r.chosen_route_code IS NOT NULL
  AND (SELECT COUNT(*) FROM requisition.tbl_Requisition_Lines lc WHERE lc.requisition_id = r.requisition_id) = 1
  AND (
    (r.status = 'DRAFT' AND l.status <> 'DRAFT')
    OR (r.status = 'SUBMITTED' AND l.status NOT IN ('SUBMITTED', 'WITH_APPROVER', 'WITH_HR', 'WITH_FINANCE', 'POSITIONS_NEEDED', 'UNDER_APPROVAL'))
    OR (r.status = 'SENT_BACK' AND l.status <> 'SENT_BACK')
    OR (r.status = 'DECLINED' AND l.status NOT IN ('DECLINED', 'REJECTED'))
    OR (r.status = 'WITHDRAWN' AND l.status <> 'WITHDRAWN')
    OR (r.status = 'COMPLETED' AND l.status NOT IN ('HANDED_OVER', 'DECLINED', 'WITHDRAWN', 'AUTO_CLOSED', 'APPROVED', 'REJECTED'))
  )

UNION ALL

-- 2. Legacy approvals check: zero rows in legacy approvals for this flow (FR0 item 20 / invariant I2)
SELECT 
    'ERROR' AS severity,
    'I2_LEGACY_APPROVALS_NONZERO' AS check_id,
    CAST(r.requisition_id AS NVARCHAR(50)) AS request_id,
    'tbl_Requisition_Approvals' AS table_name,
    'Legacy approvals table contains rows for modern requisition flow' AS problem
FROM requisition.tbl_Requisition_Approvals ra
JOIN requisition.tbl_Requisitions r ON ra.requisition_id = r.requisition_id
WHERE r.chosen_route_code IS NOT NULL OR r.preferred_route_code IS NOT NULL

UNION ALL

-- 3. Events audit check: events table must not have null created_at or invalid actors (FR0 item 20 / invariant I5)
SELECT 
    'ERROR' AS severity,
    'I5_EVENTS_CORRUPT' AS check_id,
    CAST(e.event_id AS NVARCHAR(50)) AS request_id,
    'tbl_Events' AS table_name,
    'Event record has NULL created_at or NULL instance_id' AS problem
FROM approval.tbl_Events e
WHERE e.created_at IS NULL OR e.instance_id IS NULL

UNION ALL

-- 4a. Header COMPLETED with approved_at set but line not HANDED_OVER or instance not APPROVED
SELECT 
    'ERROR' AS severity,
    'COMPLETED_HANDOVER_INCONSISTENCY' AS check_id,
    CAST(r.requisition_id AS NVARCHAR(50)) AS request_id,
    'tbl_Requisitions' AS table_name,
    CONCAT('Header COMPLETED with approved_at set but line is ', l.status, ' and instance is ', COALESCE(i.status, 'MISSING')) AS problem
FROM requisition.tbl_Requisitions r
JOIN requisition.tbl_Requisition_Lines l ON l.requisition_id = r.requisition_id
LEFT JOIN approval.tbl_Instances i ON i.subject_type_code = 'REQUISITION_LINE' AND i.subject_id = l.line_id
WHERE r.status = 'COMPLETED' AND r.approved_at IS NOT NULL
  AND (l.status <> 'HANDED_OVER' OR i.status <> 'APPROVED')

UNION ALL

-- 4b. Converse: Line HANDED_OVER but header not COMPLETED or approved_at not set
SELECT 
    'ERROR' AS severity,
    'HANDED_OVER_HEADER_INCONSISTENCY' AS check_id,
    CAST(r.requisition_id AS NVARCHAR(50)) AS request_id,
    'tbl_Requisition_Lines' AS table_name,
    CONCAT('Line is HANDED_OVER but header status is ', r.status, ' and approved_at is ', CASE WHEN r.approved_at IS NULL THEN 'NULL' ELSE 'SET' END) AS problem
FROM requisition.tbl_Requisition_Lines l
JOIN requisition.tbl_Requisitions r ON r.requisition_id = l.requisition_id
WHERE l.status = 'HANDED_OVER'
  AND (r.status <> 'COMPLETED' OR r.approved_at IS NULL)

UNION ALL

-- 5. Request in SUBMITTED with no line, or no tbl_Route_Choices row, or no instance, or no chosen_route_code
SELECT 
    'ERROR' AS severity,
    'SUBMITTED_MISSING_PREREQUISITES' AS check_id,
    CAST(r.requisition_id AS NVARCHAR(50)) AS request_id,
    'tbl_Requisitions' AS table_name,
    CONCAT(
        'SUBMITTED request missing: ',
        CASE WHEN l.line_id IS NULL THEN 'Line ' ELSE '' END,
        CASE WHEN rc.choice_count = 0 THEN 'RouteChoices ' ELSE '' END,
        CASE WHEN i.instance_id IS NULL THEN 'ApprovalInstance ' ELSE '' END,
        CASE WHEN r.chosen_route_code IS NULL THEN 'ChosenRouteCode' ELSE '' END
    ) AS problem
FROM requisition.tbl_Requisitions r
LEFT JOIN (
    SELECT requisition_id, MIN(line_id) AS line_id 
    FROM requisition.tbl_Requisition_Lines 
    GROUP BY requisition_id
) l ON l.requisition_id = r.requisition_id
OUTER APPLY (
    SELECT COUNT(*) AS choice_count 
    FROM requisition.tbl_Route_Choices c 
    WHERE c.requisition_id = r.requisition_id
) rc
LEFT JOIN approval.tbl_Instances i ON (i.subject_type_code = 'REQUISITION_LINE' AND i.subject_id = l.line_id)
WHERE r.status = 'SUBMITTED'
  AND (l.line_id IS NULL OR rc.choice_count = 0 OR i.instance_id IS NULL OR r.chosen_route_code IS NULL)

UNION ALL

-- 6. Request that left DRAFT whose line lacks designation, level, location, or any of the 6 request-master codes
SELECT 
    'ERROR' AS severity,
    'SUBMITTED_LINE_MISSING_MASTER_FIELDS' AS check_id,
    CAST(r.requisition_id AS NVARCHAR(50)) AS request_id,
    'tbl_Requisition_Lines' AS table_name,
    CONCAT(
        'Line missing required fields: ',
        CASE WHEN l.designation_id IS NULL THEN 'designation ' ELSE '' END,
        CASE WHEN l.category_id IS NULL THEN 'level/category ' ELSE '' END,
        CASE WHEN l.deployment_id IS NULL THEN 'location/deployment ' ELSE '' END,
        CASE WHEN l.work_type_code IS NULL THEN 'worker_type ' ELSE '' END,
        CASE WHEN l.situation_code IS NULL THEN 'business_type/situation ' ELSE '' END,
        CASE WHEN l.duration_code IS NULL THEN 'duration ' ELSE '' END,
        CASE WHEN l.speed_code IS NULL THEN 'schedule/speed ' ELSE '' END,
        CASE WHEN l.hours_code IS NULL THEN 'attendance/hours ' ELSE '' END,
        CASE WHEN l.cost_basis_code IS NULL THEN 'workplace/cost_basis ' ELSE '' END
    ) AS problem
FROM requisition.tbl_Requisitions r
JOIN requisition.tbl_Requisition_Lines l ON l.requisition_id = r.requisition_id
WHERE r.status <> 'DRAFT'
  AND (
    l.designation_id IS NULL OR l.category_id IS NULL OR l.deployment_id IS NULL OR
    l.work_type_code IS NULL OR l.situation_code IS NULL OR l.duration_code IS NULL OR
    l.speed_code IS NULL OR l.hours_code IS NULL OR l.cost_basis_code IS NULL
  )

UNION ALL

-- 7. Line code or key points to a non-existent master table row (Foreign key integrity in SQL)
SELECT 
    'ERROR' AS severity,
    'LINE_MASTER_FK_VIOLATION' AS check_id,
    CAST(l.line_id AS NVARCHAR(50)) AS request_id,
    'tbl_Requisition_Lines' AS table_name,
    CONCAT(
        'Foreign key violation: ',
        CASE WHEN l.designation_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Designation d WHERE d.designation_id = l.designation_id) THEN 'invalid designation_id ' ELSE '' END,
        CASE WHEN l.category_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Grade_Category c WHERE c.category_id = l.category_id) THEN 'invalid category_id ' ELSE '' END,
        CASE WHEN l.deployment_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Deployment_Model dm WHERE dm.deployment_id = l.deployment_id) THEN 'invalid deployment_id ' ELSE '' END,
        CASE WHEN l.work_type_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Work_Type wt WHERE wt.work_type_code = l.work_type_code) THEN 'invalid work_type_code ' ELSE '' END,
        CASE WHEN l.speed_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Speed s WHERE s.speed_code = l.speed_code) THEN 'invalid speed_code ' ELSE '' END,
        CASE WHEN l.hours_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Hours h WHERE h.hours_code = l.hours_code) THEN 'invalid hours_code ' ELSE '' END,
        CASE WHEN l.situation_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Situation st WHERE st.situation_code = l.situation_code) THEN 'invalid situation_code ' ELSE '' END,
        CASE WHEN l.duration_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Duration dur WHERE dur.duration_code = l.duration_code) THEN 'invalid duration_code ' ELSE '' END,
        CASE WHEN l.cost_basis_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Cost_Basis cb WHERE cb.cost_basis_code = l.cost_basis_code) THEN 'invalid cost_basis_code ' ELSE '' END,
        CASE WHEN l.job_family_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Job_Family jf WHERE jf.job_family_id = l.job_family_id) THEN 'invalid job_family_id ' ELSE '' END
    ) AS problem
FROM requisition.tbl_Requisition_Lines l
WHERE (
    (l.designation_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Designation d WHERE d.designation_id = l.designation_id)) OR
    (l.category_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Grade_Category c WHERE c.category_id = l.category_id)) OR
    (l.deployment_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Deployment_Model dm WHERE dm.deployment_id = l.deployment_id)) OR
    (l.work_type_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Work_Type wt WHERE wt.work_type_code = l.work_type_code)) OR
    (l.speed_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Speed s WHERE s.speed_code = l.speed_code)) OR
    (l.hours_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Hours h WHERE h.hours_code = l.hours_code)) OR
    (l.situation_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Situation st WHERE st.situation_code = l.situation_code)) OR
    (l.duration_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Duration dur WHERE dur.duration_code = l.duration_code)) OR
    (l.cost_basis_code IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Request_Cost_Basis cb WHERE cb.cost_basis_code = l.cost_basis_code)) OR
    (l.job_family_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM masters.tbl_Job_Family jf WHERE jf.job_family_id = l.job_family_id))
)

UNION ALL

-- 8. advice_decision = 'OVERRIDDEN' with no recommended_route_code, or whose chosen equals recommended
SELECT 
    'ERROR' AS severity,
    'ADVICE_OVERRIDE_INCONSISTENCY' AS check_id,
    CAST(r.requisition_id AS NVARCHAR(50)) AS request_id,
    'tbl_Requisitions' AS table_name,
    CONCAT('advice_decision is OVERRIDDEN but recommended_route_code is ', COALESCE(r.recommended_route_code, 'NULL'), ' and chosen is ', COALESCE(r.chosen_route_code, 'NULL')) AS problem
FROM requisition.tbl_Requisitions r
WHERE r.advice_decision = 'OVERRIDDEN'
  AND (r.recommended_route_code IS NULL OR r.chosen_route_code = r.recommended_route_code)

UNION ALL

-- 9. Positions count != resources for approved non-AI, or any positions for route AI
SELECT 
    'ERROR' AS severity,
    'POSITIONS_COUNT_MISMATCH' AS check_id,
    CAST(r.requisition_id AS NVARCHAR(50)) AS request_id,
    'tbl_Requisition_Positions' AS table_name,
    CONCAT('Approved request has ', p.pos_count, ' positions but resources is ', l.resources, ' (route ', r.chosen_route_code, ')') AS problem
FROM requisition.tbl_Requisitions r
JOIN requisition.tbl_Requisition_Lines l ON l.requisition_id = r.requisition_id
CROSS APPLY (
    SELECT COUNT(*) AS pos_count 
    FROM requisition.tbl_Requisition_Positions pos 
    WHERE pos.line_id = l.line_id
) p
WHERE r.status = 'COMPLETED'
  AND (
    (r.chosen_route_code <> 'AI' AND p.pos_count <> l.resources)
    OR (r.chosen_route_code = 'AI' AND p.pos_count > 0)
  )

UNION ALL

-- 10. tbl_Route_Advice OK row without exactly one score row for every route that was active at the time
SELECT 
    'ERROR' AS severity,
    'ROUTE_ADVICE_SCORES_INCOMPLETE' AS check_id,
    CAST(ra.advice_id AS NVARCHAR(50)) AS request_id,
    'tbl_Route_Advice' AS table_name,
    CONCAT('Advice status OK has ', COALESCE(s.score_count, 0), ' score rows, expected 7') AS problem
FROM requisition.tbl_Route_Advice ra
OUTER APPLY (
    SELECT COUNT(*) AS score_count
    FROM requisition.tbl_Route_Advice_Scores ras
    WHERE ras.advice_id = ra.advice_id
) s
WHERE ra.status = 'OK'
  AND s.score_count <> 7

UNION ALL

-- 11. Score row without a rank or with an impossible rank (outside 1..N)
SELECT 
    'ERROR' AS severity,
    'ROUTE_SCORE_RANK_INVALID' AS check_id,
    CAST(ras.advice_id AS NVARCHAR(50)) AS request_id,
    'tbl_Route_Advice_Scores' AS table_name,
    CONCAT('Score row for route ', ras.route_code, ' has invalid rank_no: ', COALESCE(CAST(ras.rank_no AS NVARCHAR(10)), 'NULL')) AS problem
FROM requisition.tbl_Route_Advice_Scores ras
WHERE ras.rank_no IS NULL OR ras.rank_no < 1 OR ras.rank_no > 7

UNION ALL

-- 12. tbl_Route_Choices count does not equal the number of submits and resubmits for that request
SELECT 
    'ERROR' AS severity,
    'ROUTE_CHOICES_COUNT_MISMATCH' AS check_id,
    CAST(r.requisition_id AS NVARCHAR(50)) AS request_id,
    'tbl_Route_Choices' AS table_name,
    CONCAT('tbl_Route_Choices count (', rc.choice_count, ') does not equal submit/resubmit count (', ev.submit_events, ')') AS problem
FROM requisition.tbl_Requisitions r
JOIN requisition.tbl_Requisition_Lines l ON l.requisition_id = r.requisition_id
CROSS APPLY (
    SELECT COUNT(*) AS choice_count
    FROM requisition.tbl_Route_Choices c
    WHERE c.requisition_id = r.requisition_id
) rc
CROSS APPLY (
    SELECT COUNT(*) AS submit_events
    FROM approval.tbl_Events e
    JOIN approval.tbl_Instances i ON e.instance_id = i.instance_id
    WHERE (i.subject_id = l.line_id OR i.subject_id = r.requisition_id)
      AND e.event_type IN ('SUBMITTED', 'RESUBMITTED')
) ev
WHERE rc.choice_count > 0 AND ev.submit_events > 0
  AND rc.choice_count <> ev.submit_events

UNION ALL

-- 13. Line that has more than one active instance
SELECT 
    'ERROR' AS severity,
    'MULTIPLE_ACTIVE_INSTANCES' AS check_id,
    CAST(l.line_id AS NVARCHAR(50)) AS request_id,
    'tbl_Instances' AS table_name,
    CONCAT('Requisition line has ', inst.active_count, ' active approval instances') AS problem
FROM requisition.tbl_Requisition_Lines l
CROSS APPLY (
    SELECT COUNT(*) AS active_count
    FROM approval.tbl_Instances i
    WHERE i.subject_type_code = 'REQUISITION_LINE'
      AND i.subject_id = l.line_id
      AND i.status = 'ACTIVE'
) inst
WHERE inst.active_count > 1

UNION ALL

-- 14. Header whose job_title does not equal its designation name at submit (WARNING, not an error, because of legacy data)
SELECT 
    'WARNING' AS severity,
    'HEADER_JOB_TITLE_MISMATCH' AS check_id,
    CAST(r.requisition_id AS NVARCHAR(50)) AS request_id,
    'tbl_Requisitions' AS table_name,
    CONCAT('Header job_title ("', r.job_title, '") differs from designation name ("', d.designation_name, '")') AS problem
FROM requisition.tbl_Requisitions r
JOIN requisition.tbl_Requisition_Lines l ON l.requisition_id = r.requisition_id
JOIN masters.tbl_Designation d ON d.designation_id = l.designation_id
WHERE r.status <> 'DRAFT'
  AND r.job_title IS NOT NULL
  AND r.job_title <> d.designation_name

UNION ALL

-- 15. Budget check B13-1: Balance reserved_amount vs transaction net reserve (BG2)
SELECT 
    'ERROR' AS severity,
    'B13_1_BALANCE_RESERVED_MISMATCH' AS check_id,
    CAST(t.budget_line_id AS NVARCHAR(50)) AS request_id,
    'tbl_Budget_Balance' AS table_name,
    CONCAT('Line ', bl.line_code, ' period ', bp.period_code, ': balance reserved (', COALESCE(bb.reserved_amount, 0), ') <> txn net reserved (', t.net_reserved_txn, ')') AS problem
FROM (
    SELECT 
        budget_line_id,
        period_id,
        SUM(CASE 
            WHEN txn_type = 'RESERVE' THEN amount
            WHEN txn_type = 'RELEASE' THEN -amount
            WHEN txn_type = 'LOCK' THEN -amount
            ELSE 0.00
        END) AS net_reserved_txn
    FROM budget.tbl_Budget_Transactions
    WHERE source_doc_type = 'REQUISITION'
    GROUP BY budget_line_id, period_id
) t
JOIN budget.tbl_Budget_Lines bl ON bl.budget_line_id = t.budget_line_id
JOIN masters.tbl_Budget_Period bp ON bp.period_id = t.period_id
LEFT JOIN budget.tbl_Budget_Balance bb ON bb.budget_line_id = t.budget_line_id AND bb.period_id = t.period_id
WHERE COALESCE(bb.reserved_amount, 0.00) <> t.net_reserved_txn

UNION ALL

-- 16. Budget check B13-2: Balance locked_amount vs transaction lock (BG2)
SELECT 
    'ERROR' AS severity,
    'B13_2_BALANCE_LOCKED_MISMATCH' AS check_id,
    CAST(t.budget_line_id AS NVARCHAR(50)) AS request_id,
    'tbl_Budget_Balance' AS table_name,
    CONCAT('Line ', bl.line_code, ' period ', bp.period_code, ': balance locked (', COALESCE(bb.locked_amount, 0), ') < txn locked (', t.locked_txn, ')') AS problem
FROM (
    SELECT 
        budget_line_id,
        period_id,
        SUM(CASE 
            WHEN txn_type = 'LOCK' THEN amount
            ELSE 0.00
        END) AS locked_txn
    FROM budget.tbl_Budget_Transactions
    WHERE source_doc_type = 'REQUISITION'
    GROUP BY budget_line_id, period_id
) t
JOIN budget.tbl_Budget_Lines bl ON bl.budget_line_id = t.budget_line_id
JOIN masters.tbl_Budget_Period bp ON bp.period_id = t.period_id
LEFT JOIN budget.tbl_Budget_Balance bb ON bb.budget_line_id = t.budget_line_id AND bb.period_id = t.period_id
WHERE COALESCE(bb.locked_amount, 0.00) < t.locked_txn

UNION ALL

-- 17. Negative balances check (BG2)
SELECT 
    'ERROR' AS severity,
    'NEGATIVE_BUDGET_BALANCE' AS check_id,
    CAST(bb.budget_line_id AS NVARCHAR(50)) AS request_id,
    'tbl_Budget_Balance' AS table_name,
    CONCAT('Negative balance detected: reserved=', bb.reserved_amount, ', locked=', bb.locked_amount, ', consumed=', bb.consumed_amount) AS problem
FROM budget.tbl_Budget_Balance bb
WHERE bb.reserved_amount < 0.00 OR bb.locked_amount < 0.00 OR bb.consumed_amount < 0.00

UNION ALL

-- 18a. Submitted Budgeted or Unallocated request whose allocations do not add up to requested amount, or has no allocation
SELECT 
    'ERROR' AS severity,
    'ALLOCATION_SUM_MISMATCH' AS check_id,
    CAST(r.requisition_id AS NVARCHAR(50)) AS request_id,
    'tbl_Requisition_Budget_Allocations' AS table_name,
    CONCAT('Funding ', r.funding_type, ' requested ', r.estimated_budget, ' but allocations sum to ', COALESCE(a.alloc_sum, 0)) AS problem
FROM requisition.tbl_Requisitions r
OUTER APPLY (
    SELECT COUNT(*) AS alloc_count, SUM(ba.allocated_amount) AS alloc_sum
    FROM requisition.tbl_Requisition_Budget_Allocations ba
    WHERE ba.requisition_id = r.requisition_id
) a
WHERE r.status NOT IN ('DRAFT', 'AUTO_CLOSED', 'CANCELLED')
  AND r.submitted_at IS NOT NULL
  AND r.funding_type IN ('BUDGETED', 'UNALLOCATED')
  AND (COALESCE(a.alloc_count, 0) = 0 OR COALESCE(a.alloc_sum, 0.00) <> r.estimated_budget)

UNION ALL

-- 18b. Unbudgeted request with an allocation or without a reason
SELECT 
    'ERROR' AS severity,
    'UNBUDGETED_ALLOCATION_OR_REASON_ERROR' AS check_id,
    CAST(r.requisition_id AS NVARCHAR(50)) AS request_id,
    'tbl_Requisitions' AS table_name,
    CONCAT(
        'Unbudgeted request anomaly: ',
        CASE WHEN a.alloc_count > 0 THEN CONCAT('has ', a.alloc_count, ' allocations ') ELSE '' END,
        CASE WHEN r.additional_budget_reason IS NULL OR LTRIM(RTRIM(r.additional_budget_reason)) = '' THEN 'missing additional_budget_reason' ELSE '' END
    ) AS problem
FROM requisition.tbl_Requisitions r
OUTER APPLY (
    SELECT COUNT(*) AS alloc_count
    FROM requisition.tbl_Requisition_Budget_Allocations ba
    WHERE ba.requisition_id = r.requisition_id
) a
WHERE r.status NOT IN ('DRAFT', 'AUTO_CLOSED', 'CANCELLED')
  AND r.submitted_at IS NOT NULL
  AND r.funding_type = 'UNBUDGETED'
  AND (a.alloc_count > 0 OR r.additional_budget_reason IS NULL OR LTRIM(RTRIM(r.additional_budget_reason)) = '')

UNION ALL

-- 19. Approved request whose line state is not INITIATION while having locked allocations
SELECT 
    'ERROR' AS severity,
    'APPROVED_LINE_NOT_INITIATION' AS check_id,
    CAST(r.requisition_id AS NVARCHAR(50)) AS request_id,
    'tbl_Requisition_Lines' AS table_name,
    CONCAT('Approved request has locked allocations but line budget_status is ', l.budget_status, ' (expected INITIATION)') AS problem
FROM requisition.tbl_Requisitions r
JOIN requisition.tbl_Requisition_Lines l ON l.requisition_id = r.requisition_id
WHERE r.status = 'COMPLETED'
  AND l.budget_status <> 'INITIATION'
  AND EXISTS (
    SELECT 1 FROM budget.tbl_Budget_Transactions bt 
    WHERE bt.requisition_id = r.requisition_id AND bt.txn_type = 'LOCK'
  )

UNION ALL

-- 20. Draft past wizard_step 4 with a missing required answer (WARNING)
SELECT 
    'WARNING' AS severity,
    'DRAFT_PAST_STEP_MISSING_ANSWER' AS check_id,
    CAST(r.requisition_id AS NVARCHAR(50)) AS request_id,
    'tbl_Requisitions' AS table_name,
    CONCAT(
        'Draft past step 4 missing required answers: ',
        CASE WHEN l.work_type_code IS NULL THEN 'work_type ' ELSE '' END,
        CASE WHEN l.speed_code IS NULL THEN 'speed ' ELSE '' END,
        CASE WHEN l.hours_code IS NULL THEN 'hours ' ELSE '' END,
        CASE WHEN l.situation_code IS NULL THEN 'situation ' ELSE '' END,
        CASE WHEN l.duration_code IS NULL THEN 'duration ' ELSE '' END,
        CASE WHEN l.cost_basis_code IS NULL THEN 'cost_basis ' ELSE '' END
    ) AS problem
FROM requisition.tbl_Requisitions r
JOIN requisition.tbl_Requisition_Lines l ON l.requisition_id = r.requisition_id
WHERE r.status = 'DRAFT'
  AND r.wizard_step > 4
  AND (
    l.work_type_code IS NULL OR l.speed_code IS NULL OR l.hours_code IS NULL OR
    l.situation_code IS NULL OR l.duration_code IS NULL OR l.cost_basis_code IS NULL
  );
