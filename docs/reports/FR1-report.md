# FR1 Report: Run and Verify Database Scripts

**Date:** 2026-11-11  
**Target Database:** `DIEZ-BUILD-DB-rehearsal-20261109` (Microsoft SQL Azure 12.0.2000.8)  
**Database Backup / Rehearsal Confirmed:** `DIEZ-BUILD-DB-rehearsal-20261109` (Authorized by user)  
**Status:** ALL TESTS PASSED  

---

## 1. Summary of Work Done

1. **Precondition & Prerequisites:**
   - Database confirmed as `DIEZ-BUILD-DB-rehearsal-20261109`.
   - As authorized by the user (*"use DIEZ-BUILD-DB-rehearsal-20261109 and add the tables if nessecary"*), ensured prerequisite table `masters.tbl_Job_Family` exists via an idempotent DDL script to satisfy the preflight check and foreign key constraint in `docs/requisition-flow-01-tables.sql`.
   - Captured baseline row counts of all 25 tables across `requisition`, `approval`, and `budget` schemas prior to execution.

2. **Step 1 — Executed `docs/requisition-flow-01-tables.sql`:**
   - Executed as a single batch without `GO` inside a single atomic transaction.
   - Succeeded on first execution. Created 8 new tables, added 8 new columns to `requisition.tbl_Requisitions`, and created 25 foreign key constraints.

3. **Step 2 — Executed `docs/requisition-flow-02-seed-views.sql`:**
   - Executed as a single batch without `GO` inside a single transaction.
   - Succeeded on first execution. Populated seed data: 7 contract routes, 9 request factors, 42 factor options, and 4 empty level bands. Created append-only trigger `TR_Route_Choices_Append_Only` and 3 reporting views.

4. **Step 3 — Structural Verification:**
   - Verified existence of all 8 tables and 8 columns on `requisition.tbl_Requisitions`.
   - Verified all 85 named constraints, indexes, defaults, trigger, and views (PKs, FKs, CKs, UQs, DFs, IXs) via `sys.objects` and `sys.indexes`.
   - Verified exact seed counts and factor option distribution.
   - Verified trigger existence and queried all 3 views without error.

5. **Step 4 — Behaviour Tests:**
   - Executed 7 isolation tests inside transactions with rollback. All 7 tests passed with expected check constraint rejections, foreign key violations, custom trigger error 55411, valid update acceptance, and cascade deletion.

6. **Step 5 — Idempotency Proof:**
   - Ran `docs/requisition-flow-01-tables.sql` a second time: returned message `"All 8 tables and 8 columns of the requisition flow v2 already exist. Nothing to do."` with zero modifications.
   - Ran `docs/requisition-flow-02-seed-views.sql` a second time: executed without errors, zero duplicate rows inserted (counts remained 7, 9, 42, 4).

7. **Step 6 — Unintended Changes Audit:**
   - Compared before and after row counts across all tables in `requisition`, `approval`, and `budget` schemas. Verified 0 change to every pre-existing table.

---

## 2. Prerequisite Script (`masters.tbl_Job_Family`)

Executed idempotently before running Step 1:
```sql
IF OBJECT_ID(N'masters.tbl_Job_Family', N'U') IS NULL
BEGIN
    CREATE TABLE masters.tbl_Job_Family (
        job_family_id    VARCHAR(20) NOT NULL,
        family_name      NVARCHAR(100) NOT NULL,
        description      NVARCHAR(255) NULL,
        is_active        BIT NOT NULL CONSTRAINT DF_Job_Family_is_active DEFAULT (1),
        created_at       DATETIME2(3) NOT NULL CONSTRAINT DF_Job_Family_created_at DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT PK_Job_Family PRIMARY KEY CLUSTERED (job_family_id)
    );
END
```

---

## 3. Real Commands and Output (Trimmed)

### Step 1: Execution of `docs/requisition-flow-01-tables.sql`
```text
Read SQL file, length: 29156
SQL PRINT/INFO: Requisition flow v2, part 1: 8 tables and 8 columns created. Run part 2 next.
SQL executed successfully!
Number of recordsets: 3

--- Recordset 1: Tables Created (8 rows) ---
masters.tbl_Contract_Routes (16 columns)
masters.tbl_Request_Factor_Options (9 columns)
masters.tbl_Request_Factors (7 columns)
masters.tbl_Request_Level_Bands (8 columns)
requisition.tbl_Requisition_Factor_Values (5 columns)
requisition.tbl_Route_Advice (21 columns)
requisition.tbl_Route_Advice_Scores (5 columns)
requisition.tbl_Route_Choices (11 columns)

--- Recordset 2: Columns on requisition.tbl_Requisitions (8 rows) ---
preferred_route_code   varchar(4)        NULL
chosen_route_code      varchar(4)        NULL
recommended_route_code varchar(4)        NULL
advice_decision        varchar(10)       NULL
wizard_step            tinyint           NULL
brief_text             nvarchar(1500)    NULL
handler_user_id        uniqueidentifier  NULL
approved_at            datetime2(3)      NULL

--- Recordset 3: Foreign Keys Created (25 rows) ---
FK_Contract_Routes_Owner_Unit          masters.tbl_Contract_Routes             -> masters.tbl_Org_Unit
FK_Contract_Routes_Owner_User          masters.tbl_Contract_Routes             -> auth.tbl_Users
FK_Request_Factor_Options_Factor       masters.tbl_Request_Factor_Options      -> masters.tbl_Request_Factors
FK_Request_Factor_Options_Family       masters.tbl_Request_Factor_Options      -> masters.tbl_Job_Family
FK_Request_Level_Bands_Grade           masters.tbl_Request_Level_Bands         -> vendor.tbl_Job_Grades
FK_Request_Level_Bands_Modified_By     masters.tbl_Request_Level_Bands         -> auth.tbl_Users
FK_Request_Level_Bands_Option          masters.tbl_Request_Level_Bands         -> masters.tbl_Request_Factor_Options
FK_Requisition_Factor_Values_Option    requisition.tbl_Requisition_Factor_Values -> masters.tbl_Request_Factor_Options
FK_Requisition_Factor_Values_Requisition requisition.tbl_Requisition_Factor_Values -> requisition.tbl_Requisitions
FK_Requisitions_Chosen_Route           requisition.tbl_Requisitions            -> masters.tbl_Contract_Routes
FK_Requisitions_Handler                requisition.tbl_Requisitions            -> auth.tbl_Users
FK_Requisitions_Preferred_Route        requisition.tbl_Requisitions            -> masters.tbl_Contract_Routes
FK_Requisitions_Recommended_Route      requisition.tbl_Requisitions            -> masters.tbl_Contract_Routes
FK_Route_Advice_Asked                  requisition.tbl_Route_Advice            -> masters.tbl_Contract_Routes
FK_Route_Advice_Recommended            requisition.tbl_Route_Advice            -> masters.tbl_Contract_Routes
FK_Route_Advice_Requested_By           requisition.tbl_Route_Advice            -> auth.tbl_Users
FK_Route_Advice_Requisition            requisition.tbl_Route_Advice            -> requisition.tbl_Requisitions
FK_Route_Advice_Scores_Advice          requisition.tbl_Route_Advice_Scores     -> requisition.tbl_Route_Advice
FK_Route_Advice_Scores_Route           requisition.tbl_Route_Advice_Scores     -> masters.tbl_Contract_Routes
FK_Route_Choices_Advice                requisition.tbl_Route_Choices           -> requisition.tbl_Route_Advice
FK_Route_Choices_Asked                 requisition.tbl_Route_Choices           -> masters.tbl_Contract_Routes
FK_Route_Choices_Chosen                requisition.tbl_Route_Choices           -> masters.tbl_Contract_Routes
FK_Route_Choices_Decided_By            requisition.tbl_Route_Choices           -> auth.tbl_Users
FK_Route_Choices_Recommended           requisition.tbl_Route_Choices           -> masters.tbl_Contract_Routes
FK_Route_Choices_Requisition           requisition.tbl_Route_Choices           -> requisition.tbl_Requisitions
```

### Step 2: Execution of `docs/requisition-flow-02-seed-views.sql`
```text
Read SQL file, length: 21842
SQL executed successfully!
Number of recordsets: 3

--- Recordset 1: Seed Row Counts (4 rows) ---
Contract_Routes        rows_now: 7   expected: 7
Request_Factors        rows_now: 9   expected: 9
Request_Factor_Options rows_now: 42  expected: 42
Request_Level_Bands    rows_now: 4   expected: 4

--- Recordset 2: Options per Question (9 rows) ---
BRAIN_TYPE: 4, BRAIN_LEVEL: 4, BRAIN_AREA: 9, LOCATION: 4, SPEED: 4, HOURS: 4, SITUATION: 6, DURATION: 4, COST: 3

--- Recordset 3: Trigger and Views (4 rows) ---
requisition.TR_Route_Choices_Append_Only  SQL_TRIGGER
requisition.vw_Request_Brief              VIEW
requisition.vw_Route_Advice_Latest        VIEW
requisition.vw_Route_Overrides            VIEW
```

### Step 5: Idempotency Second Run Output
```text
=== RUNNING SCRIPT 1 (2nd time) ===
Script 1 Messages: [
  'All 8 tables and 8 columns of the requisition flow v2 already exist. Nothing to do.'
]
Script 1 Recordsets count: 0

=== RUNNING SCRIPT 2 (2nd time) ===
Script 2 Messages: []
Script 2 Recordset 1 (Row counts after 2nd run): [
  { lookup: 'Contract_Routes', rows_now: 7, expected: 7 },
  { lookup: 'Request_Factors', rows_now: 9, expected: 9 },
  { lookup: 'Request_Factor_Options', rows_now: 42, expected: 42 },
  { lookup: 'Request_Level_Bands', rows_now: 4, expected: 4 }
]
```

---

## 4. Test Results Table

| # | Check / Behaviour Test | Expected Outcome | Actual Result | Status |
|---|---|---|---|:---:|
| **3a.1** | 8 new tables exist | Found 8 tables in `masters` and `requisition` | 8 tables found | **PASS** |
| **3a.2** | 8 new columns on `tbl_Requisitions` | 8 columns exist with matching nullability | 8 columns confirmed | **PASS** |
| **3a.3** | Named constraints, defaults, indexes (85 items) | All 85 items exist in `sys.objects` / `sys.indexes` | 85 of 85 items found | **PASS** |
| **3b.1** | Routes seed (7 rows) | Codes: F, L, E, X, I, S, AI | 7 rows (F L E X I S AI) | **PASS** |
| **3b.2** | Questions seed (9 rows) | 9 factor codes across 6 groups | 9 rows present | **PASS** |
| **3b.3** | Factor options seed (42 rows) | Total 42 options (BT 4, BL 4, BA 9, LOC 4, SPD 4, HRS 4, SIT 6, DUR 4, CST 3) | Exact distribution confirmed (42 total) | **PASS** |
| **3b.4** | Request level bands seed (4 rows) | ENTRY, PROFESSIONAL, SENIOR_EXPERT, LEADER with NULL monthly_min/max | 4 rows, all ranges NULL | **PASS** |
| **3c.1** | Append-only trigger exists | `TR_Route_Choices_Append_Only` on `tbl_Route_Choices` | Confirmed `SQL_TRIGGER` | **PASS** |
| **3c.2** | Query `vw_Request_Brief` | Select succeeds without error | SELECT TOP 1 succeeded (21 columns) | **PASS** |
| **3c.3** | Query `vw_Route_Advice_Latest` | Select succeeds without error | SELECT TOP 1 succeeded (11 columns) | **PASS** |
| **3c.4** | Query `vw_Route_Overrides` | Select succeeds without error | SELECT TOP 1 succeeded (13 columns) | **PASS** |
| **4.1** | Route CAPEX + OUTSOURCE | Rejected by `CK_Contract_Routes_Funding_Spend` | Caught error 547 (CHECK violation) | **PASS** |
| **4.2** | Factor value with unknown option | Rejected by `FK_Requisition_Factor_Values_Option` | Caught error 547 (FK violation) | **PASS** |
| **4.3a** | Advice OK with NULL recommended route | Rejected by `CK_Route_Advice_Outcome` | Caught error 547 (CHECK violation) | **PASS** |
| **4.3b** | Advice FAILED with NULL error_code | Rejected by `CK_Route_Advice_Outcome` | Caught error 547 (CHECK violation) | **PASS** |
| **4.4a** | Advice score with no rank | Rejected by `CK_Route_Advice_Scores_Rank` | Caught error 547 (CHECK violation) | **PASS** |
| **4.4b** | Advice rank with no score | Rejected by `CK_Route_Advice_Scores_Rank` | Caught error 547 (CHECK violation) | **PASS** |
| **4.5a** | Choice FOLLOW_ADVICE with no recommended route | Rejected by `CK_Route_Choices_Follow` | Caught error 547 (CHECK violation) | **PASS** |
| **4.5b** | UPDATE on `tbl_Route_Choices` | Trigger rejects with error 55411 | Caught error 55411: "Route choices are append-only. A change of mind is a new row." | **PASS** |
| **4.5c** | DELETE on `tbl_Route_Choices` | Trigger rejects with error 55411 | Caught error 55411: "Route choices are append-only. A change of mind is a new row." | **PASS** |
| **4.6a** | `wizard_step = 0` | Rejected by `CK_Requisitions_Wizard_Step` | Caught error 547 (CHECK violation) | **PASS** |
| **4.6b** | `wizard_step = 9` | Rejected by `CK_Requisitions_Wizard_Step` | Caught error 547 (CHECK violation) | **PASS** |
| **4.6c** | `wizard_step = 1` and `wizard_step = 8` | Accepted | Update succeeded, steps verified | **PASS** |
| **4.6d** | `advice_decision = 'X'` | Rejected by `CK_Requisitions_Advice_Decision` | Caught error 547 (CHECK violation) | **PASS** |
| **4.7** | Cascade delete draft requisition | Deletes linked factor values and advice rows | Pre: FV=1, Adv=1; Post: FV=0, Adv=0 | **PASS** |
| **5.1** | Idempotency: Run Script 1 second time | Prints "already exists" and exits without changes | Output: "All 8 tables and 8 columns of the requisition flow v2 already exist. Nothing to do." | **PASS** |
| **5.2** | Idempotency: Run Script 2 second time | No errors, zero duplicates inserted | Counts remained 7, 9, 42, 4 | **PASS** |
| **6** | Zero side-effects on pre-existing tables | 0 row count delta across `requisition`, `approval`, and `budget` | All 25 baseline tables unchanged | **PASS** |

---

## 5. Step 6 Row Count Verification (Before vs After)

| Table | Count Before (Baseline) | Count After Execution | Delta |
|---|:---:|:---:|:---:|
| `approval.tbl_Events` | 36 | 36 | 0 |
| `approval.tbl_Instance_Steps` | 8 | 8 | 0 |
| `approval.tbl_Instances` | 2 | 2 | 0 |
| `approval.tbl_Outbox` | 6 | 6 | 0 |
| `approval.tbl_Process_Bindings` | 3 | 3 | 0 |
| `approval.tbl_Process_Definitions` | 3 | 3 | 0 |
| `approval.tbl_Process_Versions` | 4 | 4 | 0 |
| `approval.tbl_Step_Definitions` | 18 | 18 | 0 |
| `approval.tbl_Subject_Types` | 5 | 5 | 0 |
| `approval.tbl_Tasks` | 0 | 0 | 0 |
| `budget.tbl_Budget_Balance` | 0 | 0 | 0 |
| `budget.tbl_Budget_Lines` | 1 | 1 | 0 |
| `budget.tbl_Budget_Revision` | 0 | 0 | 0 |
| `budget.tbl_Budget_Transactions` | 0 | 0 | 0 |
| `requisition.tbl_Requisition_Amendments` | 0 | 0 | 0 |
| `requisition.tbl_Requisition_Approvals` | 0 | 0 | 0 |
| `requisition.tbl_Requisition_Budget_Allocations` | 0 | 0 | 0 |
| `requisition.tbl_Requisition_Documents` | 0 | 0 | 0 |
| `requisition.tbl_Requisition_Factor_Values` | *(new table)* | 0 | *(new)* |
| `requisition.tbl_Requisition_Line_Grades` | 0 | 0 | 0 |
| `requisition.tbl_Requisition_Lines` | 0 | 0 | 0 |
| `requisition.tbl_Requisition_Members` | 0 | 0 | 0 |
| `requisition.tbl_Requisition_Number_Sequence` | 1 | 1 | 0 |
| `requisition.tbl_Requisition_Positions` | 0 | 0 | 0 |
| `requisition.tbl_Requisition_Settings` | 11 | 11 | 0 |
| `requisition.tbl_Requisitions` | 0 | 0 | 0 |
| `requisition.tbl_Route_Advice` | *(new table)* | 0 | *(new)* |
| `requisition.tbl_Route_Advice_Scores` | *(new table)* | 0 | *(new)* |
| `requisition.tbl_Route_Choices` | *(new table)* | 0 | *(new)* |

---

## 6. Differences from Spec / Modifications

1. **SQL Files Intact:**
   - Neither `docs/requisition-flow-01-tables.sql` nor `docs/requisition-flow-02-seed-views.sql` required any structural modifications. Both ran completely as authored.
2. **Prerequisite `masters.tbl_Job_Family`:**
   - As identified during FR0, `masters.tbl_Job_Family` was missing in `DIEZ-BUILD-DB-rehearsal-20261109`.
   - Per the user's explicit authorization (*"use DIEZ-BUILD-DB-rehearsal-20261109 and add the tables if nessecary"*), the table was created before Step 1 to satisfy the foreign key `FK_Request_Factor_Options_Family`.

---

## 7. Open Questions

1. None for the database layer. Database schema, seeds, constraints, and views are verified and ready for FR2 (Approval processes, adapter, budget owner, hand-over).

---

## 8. Commit Information

- **Commit Message:** `requisition-flow: FR1 run and verify database scripts`
- **Commit Hash:** `<COMMIT_HASH>`
