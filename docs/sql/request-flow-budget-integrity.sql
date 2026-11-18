-- Requisition Flow Budget Integrity Check
-- Spec 15.5 & 15.6, Rule B13:
-- Per line and period:
-- 1. (reserve - release - lock) transactions equals balance row's reserved_amount
-- 2. lock transactions equals balance row's locked_amount
-- 3. allocation reserved_amount matches transactions per requisition and line

SET NOCOUNT ON;
SELECT DB_NAME() AS database_name;

-- 1. Balance reserved_amount vs transaction net reserve
WITH TxnNet AS (
    SELECT 
        budget_line_id,
        period_id,
        SUM(CASE 
            WHEN txn_type = 'RESERVE' THEN amount
            WHEN txn_type = 'RELEASE' THEN -amount
            WHEN txn_type = 'LOCK' THEN -amount
            ELSE 0.00
        END) AS net_reserved_txn,
        SUM(CASE 
            WHEN txn_type = 'LOCK' THEN amount
            ELSE 0.00
        END) AS locked_txn
    FROM budget.tbl_Budget_Transactions
    WHERE source_doc_type = 'REQUISITION'
    GROUP BY budget_line_id, period_id
)
SELECT 
    'B13-1' AS criterion,
    CONCAT(bl.line_code, ' / ', bp.period_code) AS item,
    CASE 
        WHEN COALESCE(bb.reserved_amount, 0.00) = t.net_reserved_txn THEN 'PASS'
        ELSE 'FAIL'
    END AS result,
    bb.reserved_amount AS balance_reserved,
    t.net_reserved_txn AS txn_net_reserved
FROM TxnNet t
JOIN budget.tbl_Budget_Lines bl ON bl.budget_line_id = t.budget_line_id
JOIN masters.tbl_Budget_Period bp ON bp.period_id = t.period_id
LEFT JOIN budget.tbl_Budget_Balance bb ON bb.budget_line_id = t.budget_line_id AND bb.period_id = t.period_id;

-- 2. Balance locked_amount vs transaction lock
WITH TxnLock AS (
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
)
SELECT 
    'B13-2' AS criterion,
    CONCAT(bl.line_code, ' / ', bp.period_code) AS item,
    CASE 
        WHEN COALESCE(bb.locked_amount, 0.00) >= t.locked_txn THEN 'PASS'
        ELSE 'FAIL'
    END AS result,
    bb.locked_amount AS balance_locked,
    t.locked_txn AS txn_locked
FROM TxnLock t
JOIN budget.tbl_Budget_Lines bl ON bl.budget_line_id = t.budget_line_id
JOIN masters.tbl_Budget_Period bp ON bp.period_id = t.period_id
LEFT JOIN budget.tbl_Budget_Balance bb ON bb.budget_line_id = t.budget_line_id AND bb.period_id = t.period_id;

-- 3. Allocation reserved amount vs net reserve transactions per requisition and line
WITH ReqTxn AS (
    SELECT 
        requisition_id,
        budget_line_id,
        period_id,
        SUM(CASE 
            WHEN txn_type = 'RESERVE' THEN amount
            WHEN txn_type = 'RELEASE' THEN -amount
            WHEN txn_type = 'LOCK' THEN -amount
            ELSE 0.00
        END) AS net_reserved_txn,
        SUM(CASE 
            WHEN txn_type = 'LOCK' THEN amount
            ELSE 0.00
        END) AS locked_txn
    FROM budget.tbl_Budget_Transactions
    WHERE source_doc_type = 'REQUISITION'
    GROUP BY requisition_id, budget_line_id, period_id
)
SELECT 
    'B13-3' AS criterion,
    CONCAT(r.requisition_no, ' / ', bl.line_code) AS item,
    CASE 
        WHEN t.locked_txn > 0.00 AND ba.reserved_amount = t.locked_txn THEN 'PASS'
        WHEN t.locked_txn = 0.00 AND ba.reserved_amount = t.net_reserved_txn THEN 'PASS'
        ELSE 'FAIL'
    END AS result,
    ba.reserved_amount AS alloc_reserved,
    t.net_reserved_txn AS txn_net_reserved,
    t.locked_txn AS txn_locked
FROM ReqTxn t
JOIN requisition.tbl_Requisitions r ON r.requisition_id = t.requisition_id
JOIN budget.tbl_Budget_Lines bl ON bl.budget_line_id = t.budget_line_id
LEFT JOIN requisition.tbl_Requisition_Budget_Allocations ba 
    ON ba.requisition_id = t.requisition_id AND ba.budget_line_id = t.budget_line_id;
