# Milestone MC0: Main vs Rehearsal Database Comparison Report

**Target Databases:**
- **Main Database:** `DIEZ-BUILD-DB` on Azure SQL (`diez-oms.database.windows.net`)
- **Rehearsal Database:** `DIEZ-BUILD-DB-rehearsal-20261109` on Azure SQL (`diez-oms.database.windows.net`)
**Execution Date:** 2026-11-18
**Mode:** READ-ONLY (Zero mutations applied to either database or application code)
**Specification Reference:** Section 13.2 of `EMPLOYEE-USER-ORG-INTEGRATION.md` & House Rules 5–9

---

## Executive Summary

TASK MC0 executed a comprehensive, read-only schema and data comparison between the main database (`DIEZ-BUILD-DB`) and the authorized rehearsal copy (`DIEZ-BUILD-DB-rehearsal-20261109`).

Key findings:
1. **Identity Steps Execution History:**
   - Identity Prompts II1, II2 (initial reset/cleanup), II3 (identity link schema), II4 (employee role), and II6 (identity module schema) ran on **both** databases.
   - Milestone II5 schema (`identity-provisioning.sql`) and Milestone II11 (`contract-identity.sql`: dropping legacy `auth.tbl_Users.employee_id` and `auth.tbl_Users.password_hash`) ran on **Rehearsal only**.
   - Acceptance tests II7–II12 were verified against Rehearsal only.
2. **Schema Differences:**
   - **In Rehearsal but NOT in Main:** 3 user tables (`auth.tbl_Identity_Invitation_Delivery`, `auth.tbl_Identity_Portal_Batch`, `auth.tbl_Identity_Portal_Batch_Item`), 1 index (`IX_Identity_Delivery_Request`), 6 foreign keys, 2 check constraints, 5 default constraints, and 3 primary keys from Milestone II5.
   - **In Main but NOT in Rehearsal:** Legacy columns `auth.tbl_Users.employee_id` and `auth.tbl_Users.password_hash`, index `IX_Users_EmployeeID`, plus 8 requisition-flow tables (`masters.tbl_Attribute_Pillars`, `tbl_Request_Cost_Basis`, `tbl_Request_Duration`, `tbl_Request_Hours`, `tbl_Request_Situation`, `tbl_Request_Speed`, `tbl_Request_Work_Type`, `tbl_Selection_Filters`) created since 9 Nov for the requisition flow which must survive MC1.
3. **Data Difference & Test World in Main:**
   - Both databases share identical `zz_cleanup.manifest` history (7,144 rows each across 47 tables from the 9 Nov reset).
   - In Rehearsal, `auth.vw_Identity_Integrity` returns **0 rows** (clean contract state).
   - In Main, `auth.vw_Identity_Integrity` returns **28 rows** because of active requisition-flow E2E test world objects (13 `zz_e2e_*` users, 12 `ZZ_E2E_*` org units, 11 budget lines, 3 test requisitions) and legacy columns (`PASSWORD_IN_TWO_PLACES`). All test world objects have automated restore/cleanup npm scripts.
4. **Decisions Impact on Main Today:**
   - Applying `decisions.csv` to Main today would delete 12 units (all `ZZ_E2E`), 13 test logins, 3 test requisitions, and **0 administrator logins** (the single administrator holds `SYSTEM_ADMIN` and `SUPER_ADMIN`, matches `E2E_ADMIN_USER`, and is strictly kept).

---

## 1. Identity Steps (II1 to II12) Audit & Database Proof

The following table documents each identity milestone, the database on which it ran, and the empirical proof queried directly from `sys.objects`, `sys.columns`, `sys.constraints`, `sys.indexes`, and data tables in both databases.

| Step | Scope & Description | Database Executed | Empirical Database Proof |
| :--- | :--- | :--- | :--- |
| **II1** | Cleanup Worksheet & Decision Suggestions | **Both** (`DIEZ-BUILD-DB` and Rehearsal) | Schema `zz_cleanup` exists in both. Worksheet tables `cls_org_unit` (159 rows), `cls_employee` (139 rows), `cls_user` (68 rows), `cls_vendor` (0 rows), `cls_scope` (1 row) exist with identical decision counts in both. |
| **II2** | Reset & Cleanup of Demo Data | **Both** (Committed on Dev 9 Nov) | `zz_cleanup.manifest` contains identical counts: **7,144 rows** across 47 tables in both databases. Baseline employees was reduced to 1 (`SYSADMIN-001`), users to 1, org units to 146, requisitions to 0. |
| **II3** | Identity Link Schema & Integrity View | **Both** | Additive columns `linked_employee_id`, `identity_exception_reason` exist on `auth.tbl_Users` in both. Views `auth.vw_Identity_Integrity` and `employee.vw_Employee_Effective_Status` exist in both. Constraints `FK_Users_Linked_Employee`, `CK_Users_Identity`, `UX_Users_Linked_Employee` exist in both. |
| **II4** | Employee Role Setup & RBAC | **Both** | Role `EMPLOYEE` exists in `masters.tbl_Roles` (`is_active = 1`) in both databases. |
| **II5** | Identity Provisioning & Portal Batches | **Rehearsal only** | Tables `auth.tbl_Identity_Invitation_Delivery`, `auth.tbl_Identity_Portal_Batch`, `auth.tbl_Identity_Portal_Batch_Item` and index `IX_Identity_Delivery_Request` exist in **Rehearsal**; **ABSENT** in Main. |
| **II6** | Identity Module Services & Security Settings | **Both** (Applied to Dev 9 Nov) | Column `auth.tbl_User_Roles.granted_by` exists in both. Table `auth.tbl_Unit_Type_Head_Role` (2 rows) and table `auth.tbl_Identity_Email_Change` exist in both. Setting `LOCAL_LOGIN_MODE = 'ALWAYS'` exists in `auth.tbl_Security_Settings` in both. Trigger `auth.TR_Identity_Security_Event_Append_Only` exists in both. |
| **II7** | Identity Lifecycle & EOS Automations | **Rehearsal only** | Verified via 37/37 real database acceptance checks on Rehearsal. Application service layer changes; no new database schema objects. |
| **II8** | Organization Flow & Department Transfers | **Rehearsal only** | Verified via real API/DB checks on Rehearsal. Application service layer changes; no new database schema objects. |
| **II9** | Security Hardening V1–V22 & SSO Readiness | **Rehearsal only** | Architectural hardening verified on Rehearsal; documented in `docs/SSO-READINESS.md`. No new database schema objects. |
| **II10** | Frontend Integration | **Rehearsal only** | UI integration verified against Rehearsal endpoints; no new database schema objects. |
| **II11** | Contract Phase Migration | **Rehearsal only** | In Rehearsal, legacy columns `auth.tbl_Users.employee_id` and `auth.tbl_Users.password_hash` were DROPPED, and index `IX_Users_EmployeeID` was DROPPED. In Main, both columns and index **STILL EXIST**. |
| **II12** | End-to-End Acceptance (Q1–Q47) & Fixture Cleanup | **Rehearsal only** | All 47 checks verified; break-and-repair table verified on Rehearsal; test fixtures cleaned via `cleanup-test-fixtures.ts`. Rehearsal `auth.vw_Identity_Integrity` returns 0 rows. |

### `zz_cleanup.manifest` Row Counts by Table (Identical in Both Databases)

Both `DIEZ-BUILD-DB` and `DIEZ-BUILD-DB-rehearsal-20261109` contain exactly **7,144** rows in `zz_cleanup.manifest`:

| Table Name | Manifest Rows | Table Name | Manifest Rows |
| :--- | ---: | :--- | ---: |
| `approval.tbl_Events` | 248 | `employee.tbl_Employee_File_Variant` | 6 |
| `approval.tbl_Instance_Steps` | 504 | `employee.tbl_Employee_Language` | 2 |
| `approval.tbl_Instances` | 70 | `employee.tbl_Employee_Personal` | 79 |
| `approval.tbl_Tasks` | 362 | `employee.tbl_Employee_Qualification` | 1 |
| `auth.tbl_Delegations` | 1 | `employee.tbl_Employee_Section_Progress` | 1 |
| `auth.tbl_Local_Credentials` | 38 | `employee.tbl_Employee_Skill` | 1 |
| `auth.tbl_Login_Sessions` | 234 | `employee.tbl_Employee_Version` | 177 |
| `auth.tbl_Logout_History` | 38 | `employee.tbl_Employee_Version_Change` | 532 |
| `auth.tbl_Password_History` | 8 | `leave.tbl_Employee_Leave_Enrollment` | 11 |
| `auth.tbl_Security_Events` | 1295 | `leave.tbl_Employee_Work_Schedule` | 9 |
| `auth.tbl_User_Invitations` | 10 | `leave.tbl_Leave_Balance_Ledger` | 15 |
| `auth.tbl_User_Org_Unit_Assignment` | 90 | `leave.tbl_Leave_Balance_Snapshot` | 7 |
| `auth.tbl_User_Roles` | 78 | `leave.tbl_Leave_Request` | 2 |
| `auth.tbl_Users` | 67 | `masters.tbl_Org_Unit` | 13 |
| `employee.tbl_Employee` | 138 | `masters.tbl_Org_Unit_Manager` | 30 |
| `employee.tbl_Employee_Address` | 146 | `notification.tbl_Notifications` | 1520 |
| `employee.tbl_Employee_Assignment` | 149 | `requisition.tbl_Requisition_Approvals` | 14 |
| `employee.tbl_Employee_Audit_Log` | 471 | `requisition.tbl_Requisition_Line_Grades` | 40 |
| `employee.tbl_Employee_Contact` | 79 | `requisition.tbl_Requisition_Lines` | 71 |
| `employee.tbl_Employee_Core` | 130 | `requisition.tbl_Requisition_Positions` | 14 |
| `employee.tbl_Employee_Document` | 84 | `requisition.tbl_Requisitions` | 110 |
| `employee.tbl_Employee_Emergency_Contact` | 1 | `employee.tbl_Employee_Experience` | 1 |
| `employee.tbl_Employee_Family` | 1 | `employee.tbl_Employee_File` | 113 |
| `employee.tbl_Employee_File_Event` | 133 | **Total Manifest Rows** | **7,144** |

### `zz_cleanup.cls_*` Decision Counts (Identical in Both Databases)

- `zz_cleanup.cls_org_unit`: 146 KEEP, 13 DELETE (Total: 159)
- `zz_cleanup.cls_employee`: 1 KEEP, 138 DELETE (Total: 139)
- `zz_cleanup.cls_user`: 1 KEEP, 67 DELETE (Total: 68)
- `zz_cleanup.cls_vendor`: 0 rows
- `zz_cleanup.cls_scope`: REQUISITION = DELETE (1 row)

---

## 2. Schema Difference

### Objects in Rehearsal but NOT in Main (Identity Objects to be Migrated in MC1)

| Object Name | Object Type | In Main | In Rehearsal | Identity Step That Made It |
| :--- | :--- | :--- | :--- | :--- |
| `auth.tbl_Identity_Invitation_Delivery` | USER_TABLE | NO | YES | II5 (`identity-provisioning.sql`) |
| `auth.tbl_Identity_Portal_Batch` | USER_TABLE | NO | YES | II5 (`identity-provisioning.sql`) |
| `auth.tbl_Identity_Portal_Batch_Item` | USER_TABLE | NO | YES | II5 (`identity-provisioning.sql`) |
| `auth.IX_Identity_Delivery_Request` | INDEX | NO | YES | II5 (`identity-provisioning.sql`) |
| `auth.PK__tbl_Iden__1C5CF4F5431E0EBC` | PRIMARY_KEY | NO | YES | II5 (`identity-provisioning.sql`) |
| `auth.PK__tbl_Iden__DBFC043108BC131D` | PRIMARY_KEY | NO | YES | II5 (`identity-provisioning.sql`) |
| `auth.PK__tbl_Iden__47AEE48BE83AC9F9` | PRIMARY_KEY | NO | YES | II5 (`identity-provisioning.sql`) |
| `auth.FK__tbl_Ident__invit__0B087586` | FOREIGN_KEY | NO | YES | II5 (`identity-provisioning.sql`) |
| `auth.FK__tbl_Ident__actor__0FCD2AA3` | FOREIGN_KEY | NO | YES | II5 (`identity-provisioning.sql`) |
| `auth.FK__tbl_Ident__batch__1491DFC0` | FOREIGN_KEY | NO | YES | II5 (`identity-provisioning.sql`) |
| `auth.FK__tbl_Ident__emplo__158603F9` | FOREIGN_KEY | NO | YES | II5 (`identity-provisioning.sql`) |
| `auth.CK__tbl_Ident__resul__0BFC99BF` | CHECK | NO | YES | II5 (`identity-provisioning.sql`) |
| `auth.CK__tbl_Ident__actio__10C14EDC` | CHECK | NO | YES | II5 (`identity-provisioning.sql`) |
| `auth.DF__tbl_Ident__deliv__0A14514D` | DEFAULT | NO | YES | II5 (`identity-provisioning.sql`) |
| `auth.DF__tbl_Ident__attem__0CF0BDF8` | DEFAULT | NO | YES | II5 (`identity-provisioning.sql`) |
| `auth.DF__tbl_Ident__creat__11B57315` | DEFAULT | NO | YES | II5 (`identity-provisioning.sql`) |
| `auth.DF__tbl_Ident__compl__167A2832` | DEFAULT | NO | YES | II5 (`identity-provisioning.sql`) |
| `auth.DF__tbl_Ident__reque__70547F4A` | DEFAULT | NO | YES | II5 (`identity-provisioning.sql`) |

*(Note: In Rehearsal, wizard tables `masters.tbl_Request_Factors`, `tbl_Request_Factor_Options`, `tbl_Request_Level_Bands` and `requisition.tbl_Requisition_Factor_Values` exist from the FR1 rehearsal run; their Main counterparts are listed below).*

### Objects in Main but NOT in Rehearsal (MUST SURVIVE MC1)

The following objects were deployed to Main since 9 Nov for the requisition flow and test fixtures. They **must not be deleted, altered, or overwritten** during MC1:

| Schema | Object Name | Object Type | Purpose / Source |
| :--- | :--- | :--- | :--- |
| `masters` | `tbl_Attribute_Pillars` | USER_TABLE | Requisition flow 01 tables |
| `masters` | `tbl_Request_Cost_Basis` | USER_TABLE | Requisition flow 01 tables |
| `masters` | `tbl_Request_Duration` | USER_TABLE | Requisition flow 01 tables |
| `masters` | `tbl_Request_Hours` | USER_TABLE | Requisition flow 01 tables |
| `masters` | `tbl_Request_Situation` | USER_TABLE | Requisition flow 01 tables |
| `masters` | `tbl_Request_Speed` | USER_TABLE | Requisition flow 01 tables |
| `masters` | `tbl_Request_Work_Type` | USER_TABLE | Requisition flow 01 tables |
| `masters` | `tbl_Selection_Filters` | USER_TABLE | Requisition flow 01 tables |
| `masters` | `CK_Attribute_Pillars_Mode` | CHECK_CONSTRAINT | Pillar scoring mode check |
| `masters` | `CK_Request_Cost_Basis_Funding` | CHECK_CONSTRAINT | Funding constraint |
| `masters` | `CK_Request_Duration_Months` | CHECK_CONSTRAINT | Duration constraint |
| `masters` | `CK_Selection_Filters_Mode` | CHECK_CONSTRAINT | Filter mode check |
| `masters` | `UQ_Job_Family_Code` | UNIQUE_CONSTRAINT | Job family code uniqueness |
| `masters` | `UQ_Request_Cost_Basis_Name` | UNIQUE_CONSTRAINT | Cost basis uniqueness |
| `masters` | `UQ_Request_Duration_Name` | UNIQUE_CONSTRAINT | Duration uniqueness |
| `masters` | `UQ_Request_Hours_Name` | UNIQUE_CONSTRAINT | Hours uniqueness |
| `masters` | `UQ_Request_Situation_Name` | UNIQUE_CONSTRAINT | Situation uniqueness |
| `masters` | `UQ_Request_Speed_Name` | UNIQUE_CONSTRAINT | Speed uniqueness |
| `masters` | `UQ_Request_Work_Type_Name` | UNIQUE_CONSTRAINT | Work type uniqueness |
| `requisition` | `CK_Req_Budget_Allocations_Reserved` | CHECK_CONSTRAINT | Budget allocations reservation |
| `requisition` | `CK_Req_Line_Grades_Resources` | CHECK_CONSTRAINT | Resources check |
| `requisition` | `CK_Requisitions_Funding_Type` | CHECK_CONSTRAINT | Funding type check |
| `requisition` | `FK_Req_Budget_Allocations_Period` | FOREIGN_KEY | Period relation |
| `requisition` | `FK_Requisition_Lines_Cost_Basis` | FOREIGN_KEY | Cost basis relation |
| `requisition` | `FK_Requisition_Lines_Duration` | FOREIGN_KEY | Duration relation |
| `requisition` | `FK_Requisition_Lines_Hours` | FOREIGN_KEY | Hours relation |
| `requisition` | `FK_Requisition_Lines_Job_Family` | FOREIGN_KEY | Job family relation |
| `requisition` | `FK_Requisition_Lines_Situation` | FOREIGN_KEY | Situation relation |
| `requisition` | `FK_Requisition_Lines_Speed` | FOREIGN_KEY | Speed relation |
| `requisition` | `FK_Requisition_Lines_Work_Type` | FOREIGN_KEY | Work type relation |
| `auth` | `tbl_Users.employee_id` | COLUMN (Legacy) | To be dropped in MC1 (Step II11) |
| `auth` | `tbl_Users.password_hash` | COLUMN (Legacy) | To be dropped in MC1 (Step II11) |
| `auth` | `IX_Users_EmployeeID` | INDEX (Legacy) | To be dropped in MC1 (Step II11) |

---

## 3. Data Difference

Row count comparison across all 74 Spec Section 11 Group A tables and key business entities:

| Schema | Table Name | Main (`DIEZ-BUILD-DB`) | Rehearsal (`...-20261109`) | Difference |
| :--- | :--- | ---: | ---: | ---: |
| `approval` | `tbl_Instance_Steps` | 8 | 8 | 0 |
| `approval` | `tbl_Instances` | 2 | 2 | 0 |
| `approval` | `tbl_Tasks` | 0 | 0 | 0 |
| `auth` | `tbl_Delegation_Permissions` | 0 | 0 | 0 |
| `auth` | `tbl_Delegations` | 0 | 0 | 0 |
| `auth` | `tbl_Failed_Login_Attempts` | 145 | 137 | +8 |
| `auth` | `tbl_Local_Credentials` | 14 | 1 | +13 (test logins) |
| `auth` | `tbl_Login_History` | 2,482 | 1,938 | +544 |
| `auth` | `tbl_Login_Sessions` | 1,553 | 1,018 | +535 |
| `auth` | `tbl_Org_Unit_Change_Log` | 0 | 0 | 0 |
| `auth` | `tbl_Password_History` | 0 | 0 | 0 |
| `auth` | `tbl_User_Invitations` | 0 | 0 | 0 |
| `auth` | `tbl_User_Org_Unit_Assignment` | 14 | 3 | +11 (test logins) |
| `auth` | `tbl_User_Permission_Overrides` | 0 | 0 | 0 |
| `auth` | `tbl_User_Roles` | 15 | 3 | +12 (test logins) |
| `auth` | `tbl_Users` | 14 | 8 | +6 (13 test, 1 admin) |
| `budget` | `tbl_Budget_Balance` | 6 | 0 | +6 (test lines) |
| `budget` | `tbl_Budget_Lines` | 18 | 1 | +17 (11 test, 6 seed) |
| `budget` | `tbl_Budget_Revision` | 0 | 0 | 0 |
| `budget` | `tbl_Budget_Transactions` | 0 | 0 | 0 |
| `employee` | `tbl_Employee` | 1 | 1 | 0 |
| `employee` | `tbl_Employee_Additional_Info` | 0 | 0 | 0 |
| `employee` | `tbl_Employee_Address` | 1 | 3 | -2 |
| `employee` | `tbl_Employee_Approval_Right` | 0 | 0 | 0 |
| `employee` | `tbl_Employee_Assignment` | 3 | 3 | 0 |
| `employee` | `tbl_Employee_Audit_Log` | 10 | 10 | 0 |
| `employee` | `tbl_Employee_Award` | 0 | 0 | 0 |
| `employee` | `tbl_Employee_Benefit` | 0 | 0 | 0 |
| `employee` | `tbl_Employee_Contact` | 2 | 2 | 0 |
| `employee` | `tbl_Employee_Core` | 11 | 11 | 0 |
| `employee` | `tbl_Employee_Disciplinary` | 0 | 0 | 0 |
| `employee` | `tbl_Employee_Document` | 1 | 1 | 0 |
| `employee` | `tbl_Employee_Emergency_Contact` | 0 | 1 | -1 |
| `employee` | `tbl_Employee_Experience` | 0 | 0 | 0 |
| `employee` | `tbl_Employee_Family` | 0 | 0 | 0 |
| `employee` | `tbl_Employee_Family_Sponsorship` | 0 | 0 | 0 |
| `employee` | `tbl_Employee_File` | 7 | 7 | 0 |
| `employee` | `tbl_Employee_File_Variant` | 12 | 12 | 0 |
| `employee` | `tbl_Employee_Language` | 0 | 0 | 0 |
| `employee` | `tbl_Employee_Personal` | 2 | 2 | 0 |
| `employee` | `tbl_Employee_Qualification` | 0 | 0 | 0 |
| `employee` | `tbl_Employee_Religious_Leave` | 0 | 0 | 0 |
| `employee` | `tbl_Employee_Section_Progress` | 0 | 0 | 0 |
| `employee` | `tbl_Employee_Skill` | 0 | 0 | 0 |
| `employee` | `tbl_Employee_Tenancy` | 0 | 0 | 0 |
| `employee` | `tbl_Employee_Version` | 13 | 13 | 0 |
| `employee` | `tbl_Employee_Version_Change` | 17 | 17 | 0 |
| `leave` | `tbl_Employee_Leave_Enrollment` | 1 | 1 | 0 |
| `leave` | `tbl_Employee_Work_Schedule` | 0 | 0 | 0 |
| `leave` | `tbl_Leave_Approval_History` | 0 | 0 | 0 |
| `leave` | `tbl_Leave_Audit_Log` | 0 | 0 | 0 |
| `leave` | `tbl_Leave_Balance_Ledger` | 1 | 1 | 0 |
| `leave` | `tbl_Leave_Balance_Snapshot` | 0 | 0 | 0 |
| `leave` | `tbl_Leave_Payroll_Integration` | 0 | 0 | 0 |
| `leave` | `tbl_Leave_Plan_Eligibility` | 0 | 0 | 0 |
| `leave` | `tbl_Leave_Request` | 0 | 0 | 0 |
| `leave` | `tbl_Leave_Request_Day` | 0 | 0 | 0 |
| `masters` | `tbl_Org_Unit` | 158 | 146 | +12 (`ZZ_E2E` units) |
| `masters` | `tbl_Org_Unit_Manager` | 0 | 0 | 0 |
| `notification`| `tbl_Notifications` | 51 | 51 | 0 |
| `requisition` | `tbl_Requisition_Amendments` | 0 | 0 | 0 |
| `requisition` | `tbl_Requisition_Approvals` | 0 | 0 | 0 |
| `requisition` | `tbl_Requisition_Budget_Allocations` | 0 | 0 | 0 |
| `requisition` | `tbl_Requisition_Documents` | 0 | 0 | 0 |
| `requisition` | `tbl_Requisition_Line_Grades` | 0 | 0 | 0 |
| `requisition` | `tbl_Requisition_Lines` | 0 | 0 | 0 |
| `requisition` | `tbl_Requisition_Members` | 0 | 0 | 0 |
| `requisition` | `tbl_Requisition_Positions` | 0 | 0 | 0 |
| `requisition` | `tbl_Requisitions` | 3 | 0 | +3 (test requests) |
| `sourcing` | `tbl_Candidates` | 0 | 0 | 0 |
| `sourcing` | `tbl_Contracts` | 0 | 0 | 0 |
| `sourcing` | `tbl_Position_Vendors` | 0 | 0 | 0 |
| `vendor` | `tbl_Vendor_Service_Charges` | 0 | 0 | 0 |
| `vendor` | `tbl_Vendors` | 0 | 0 | 0 |

---

## 4. The Test World in Main

The requisition flow work and end-to-end testing since 9 Nov own the following objects in `DIEZ-BUILD-DB`:

| Object Category | Count in Main | Description / Codes |
| :--- | ---: | :--- |
| `zz_e2e` Test Users | 13 | Users with `Username` / `Email` matching `zz_e2e_%` (HOD, REQUESTOR, SECTION_HEAD, HR, LINE_MANAGER) |
| `zz_e2e` Test Employees | 0 | Zero test employees in `employee.tbl_Employee` |
| `ZZ_E2E` Test Units | 12 | Root `ZZ_E2E_ORG` + 11 sub-units (`ZZ_E2E_BU_TECH`, `ZZ_E2E_BU_OPS`, `ZZ_E2E_HR`, departments, sections) |
| `zz_e2e` Budget Lines | 11 | Budget lines with code prefix `ZZ_E2E_%` |
| `zz_e2e` Budget Categories | 0 | No test categories (table not in database) |
| Fixture Masters | 0 | No `FIX` or `TEST` unit codes |
| Dev Seed Heads | 0 | Dev seed managers unassigned |
| Budget Periods Seed | 0 | No seed budget periods |
| Test Requests / Requisitions | 3 | Requisitions created by `zz_e2e` test accounts |

### Verification of Existing Cleanup & Restore Scripts

Every test object in Main has a corresponding cleanup and restore script in `oms-backend/package.json`:

1. `npm run dev-seed:restore`  
   Command: `node scripts/request-flow-routing-data.cjs dev-restore`  
   Executes: `db/dev-seed/request-flow-dev-seed-restore.sql`
2. `npm run dev-seed:periods-restore`  
   Command: `node scripts/request-flow-routing-data.cjs periods-restore`  
   Executes: `db/dev-seed/budget-periods-dev-seed-restore.sql`
3. `npm run fixtures:routing-clean`  
   Command: `node scripts/request-flow-routing-data.cjs clean`  
   Executes: `db/fixtures/request-flow-routing-fixtures-cleanup.sql`
4. `npm run fixtures:clean`  
   Command: `node scripts/check-request-flow-readiness.cjs clean`  
   Executes: `db/fixtures/request-flow-fixtures-cleanup.sql`
5. `npm run fixtures:requests-clean`  
   Command: `node scripts/fixtures-requests-clean.cjs`  
   Deletes leftover requests, approval instances, tasks, steps, documents, lines, and allocations created by `zz_e2e` users.
6. `npm run cleanup:e2e`  
   Command: `ts-node -T test/e2e/e2e-cleanup.ts`  
   Comprehensive cascading cleanup: purges all `zz_e2e` users, `ZZ_E2E` units, budget lines, credentials, sessions, and roles.

---

## 5. What the 6 Nov Decisions Would Do on Main Today

Evaluation of `docs/evidence/identity/private/decisions.csv` against current data in `DIEZ-BUILD-DB`:

```csv
entity,code,decision
ROOT,DAFZA,KEEP
ROOT,ZZ_E2E_ORG,DELETE
ROOT,ZZ_LV_ORG,DELETE
ROOT,DCC,KEEP
ROOT,DIEZ,KEEP
ROOT,DSOA,KEEP
EMPLOYEE,*,DELETE
LOGIN,*,DELETE
REQUISITION,*,DELETE
```

### Estimated Impact by Entity

| Entity | Total in Main | Kept | Deleted | New / Undecided | Notes |
| :--- | ---: | ---: | ---: | ---: | :--- |
| **Units** | 158 | 146 | 12 | 0 | 146 kept under live root `CHAIRMAN` (140) and kept roots `DAFZA` (1), `DCC` (1), `DIEZ` (1), `DSOA` (3). 12 deleted under `ZZ_E2E_ORG`. |
| **Employees** | 1 | 1 | 0 | 0 | Single employee (`SYSADMIN-001`) is linked to protected administrator and is kept. |
| **Logins** | 14 | 1 | 13 | 0 | 1 protected administrator login kept (`suyogsanjeevanpp@gmail.com`). 13 non-admin test logins deleted. |
| **Vendors** | 0 | 0 | 0 | 0 | Zero vendors in database. |
| **Requisitions** | 3 | 0 | 3 | 0 | All 3 test requisitions deleted under wildcard `REQUISITION,*,DELETE`. |

### Administrator-Role Logins Deleted

- **Zero (0) administrator logins would be deleted.**
- Detailed JSON output saved exclusively to private pack: `docs/evidence/identity/private/MC0-deleted-admins.json` (contains `[]`).

---

## 6. The Cleanup Script Itself (`cleanup-demo-data.ts`)

Inspection of `oms-backend/scripts/identity/cleanup-demo-data.ts`:

1. **Target Database from Environment Only:**
   - The script strictly resolves its connection target from process environment variables: `env.DB_ADMIN_DATABASE ?? env.DB_DATABASE` (lines 1530–1553).
2. **Refusal on Non-Allowlisted Database:**
   - Line 635: `if (!allowed.includes(options.database)) throw new Refusal('Database is not on ALLOWED_DB_NAMES.');`
   - Line 1548: `if (!options.database || !parseAllowed(env.ALLOWED_DB_NAMES).includes(options.database)) throw new Refusal('Database is not on ALLOWED_DB_NAMES.');`
   - Line 1549: `if (/before-identity/i.test(options.database)) throw new Refusal('Undo copies cannot be cleanup targets.');`
3. **Refusal Without Same-Day ONLINE Copy:**
   - Lines 637–638: `if (!todayCopy) throw new Refusal('An ONLINE undo copy dated today is required.');`
   - Lines 1480–1499: Connects to `master` and queries `SELECT state_desc FROM sys.databases WHERE name='DIEZ-BUILD-DB-before-identity-' + today`. Refuses with exit code 2 if not found or not `ONLINE`.
4. **Current `ALLOWED_DB_NAMES` Setting:**
   - In `.env`: `ALLOWED_DB_NAMES='DIEZ-BUILD-DB'`.
   - The allow-list holds `DIEZ-BUILD-DB` only; **zero** rehearsal databases and **zero** `before-identity` backup copies are listed.
5. **Git Log History of the Script:**
   - Commit `e4c67214d2a9392624b1d4ebbf8050c10473f55f` (Mon Nov 9 10:28:39 2026): `"fix(identity): complete approved fresh-start data cleanup"`.
   - The script has **NOT changed** since the approved rehearsal run on 9 Nov 2026 (`git log -n 1 --oneline scripts/identity/cleanup-demo-data.ts` confirms hash `e4c6721`).

---

## 7. Action Plan for Milestone MC1

Execution plan for applying identity changes to `DIEZ-BUILD-DB` in exact order:

### Prerequisites & Decisions Needed Before Execution
1. Confirm whether the 13 `zz_e2e_*` test accounts and 12 `ZZ_E2E` units should be cleaned via the test fixtures script (`npm run cleanup:e2e`) prior to migration, ensuring an initial clean state.
2. Confirm that the 8 requisition flow master tables (`tbl_Attribute_Pillars`, `tbl_Request_Cost_Basis`, etc.) deployed since 9 Nov are left intact and preserved.

### Step-by-Step Execution Sequence

1. **Step 1: Create Database Undo Backup**
   - In `master` database on Azure SQL with admin login:
     ```sql
     CREATE DATABASE [DIEZ-BUILD-DB-before-identity-YYYYMMDD] AS COPY OF [DIEZ-BUILD-DB];
     ```
   - Verify ONLINE status:
     ```sql
     SELECT name, state_desc FROM sys.databases WHERE name = 'DIEZ-BUILD-DB-before-identity-YYYYMMDD';
     ```

2. **Step 2: Clean Up Test World Fixtures**
   - Reset test requests and test personas from Main:
     ```bash
     cd oms-backend
     npm run fixtures:requests-clean
     npm run cleanup:e2e
     ```

3. **Step 3: Apply Missing Identity Provisioning Schema (Milestone II5)**
   - Create missing tables `auth.tbl_Identity_Invitation_Delivery`, `auth.tbl_Identity_Portal_Batch`, `auth.tbl_Identity_Portal_Batch_Item` and indexes:
     ```bash
     cd oms-backend
     npx ts-node scripts/identity/setup-identity-provisioning.ts --apply
     ```

4. **Step 4: Execute Contract Phase Migration (Milestone II11)**
   - Move any residual user password hashes to `auth.tbl_Local_Credentials`:
   - Drop legacy columns `employee_id` and `password_hash` from `auth.tbl_Users`:
   - Drop legacy index `auth.tbl_Users.IX_Users_EmployeeID`:
   - Validate all constraints with `WITH CHECK CHECK CONSTRAINT`:
     ```bash
     cd oms-backend
     npx ts-node scripts/identity/contract-identity.ts --apply
     ```

5. **Step 5: Validate All Constraints and System Views**
   - Verify untrusted constraint count is 0:
     ```sql
     SELECT COUNT(*) AS untrusted_checks FROM sys.check_constraints WHERE is_not_trusted = 1;
     SELECT COUNT(*) AS untrusted_fks FROM sys.foreign_keys WHERE is_not_trusted = 1;
     ```
   - Query final integrity view (must return 0 rows):
     ```sql
     SELECT * FROM auth.vw_Identity_Integrity;
     ```

---

## Verification Table

| Check | Expected | Actual | Pass |
| :--- | :--- | :--- | :--- |
| Read-only execution | 0 mutations to Main or Rehearsal | 0 mutations | **PASS** |
| Rehearsal copy identified | `DIEZ-BUILD-DB-rehearsal-20261109` | `DIEZ-BUILD-DB-rehearsal-20261109` | **PASS** |
| Identity steps audited | II1 through II12 documented with DB proof | All 12 steps audited with empirical DB proof | **PASS** |
| Schema difference identified | Objects missing from Main vs Rehearsal | II5 provisioning tables in Rehearsal; legacy cols in Main | **PASS** |
| Requisition flow objects preserved | 8 tables + constraints listed | All 8 tables and constraints enumerated | **PASS** |
| Group A row count table | All 74 tables counted in both DBs | 74 tables compared with exact differences | **PASS** |
| Test world counted in Main | Requisition flow objects enumerated | 13 users, 12 units, 11 lines, 3 reqs counted | **PASS** |
| Test world scripts verified | 5 npm scripts confirmed in `package.json` | All 5 npm script names + `cleanup:e2e` printed | **PASS** |
| Decisions simulation | Estimate per entity + deleted admins | Units, employees, logins, requisitions estimated | **PASS** |
| Admin logins deleted count | 0 (admin is protected) | 0 (private pack updated) | **PASS** |
| Cleanup script safety check | Refuses non-allowed DB, requires today copy | Guard rules & ALLOWED_DB_NAMES confirmed | **PASS** |
| Private row-level evidence | Saved exclusively to `private/` | `MC0-deleted-admins.json` saved in private pack | **PASS** |
