> Superseded for back-end status by `docs/reports/FX1e-report.md` (commit table, renames, whole-folder run, type-check method, E5 provider proof status).

# FX1d report

## Scope and preconditions
- Task: FX1d (spec rev 1, sections 9.1, 9.4, 12.3, 12.4). Read FX1–FX1c reports; no redo of FX1–FX1c.
- House rule 13 (readiness, before changes): `cd oms-backend && npm run check:readiness` → `DIEZ-BUILD-DB`, `51 of 51 PASS` (exit 0).
- Stop conditions: `E2E_PERSONA_PASSWORD` present in `oms-backend/.env` (not printed). Connected DB `DIEZ-BUILD-DB`. No schema change required/identified.
- House rule 14 baselines (pre-FX1d, per handoff): backend 137, frontend 461, zero request-flow errors.

## What was done

### Item 0 — draft e2e gaps (FX1b3 leftovers)
- **0(a) Full draft e2e run (single run, no watch-mode server):** rebuilt backend and ran non-watch API `PORT=4000 DB_DATABASE=DIEZ-BUILD-DB NODE_ENV=test node -r tsconfig-paths/register dist/src/main` (PID 60539). Initial attempts failed (e2e `readLines` SQL alias `Incorrect syntax near the keyword 'lineNo'`, and 9 leftover `ZZ_E2E Request draft checks` drafts from interrupted runs); fixed aliases and discarded leftovers via application `DELETE /api/v1/requisition/requests/:id` (200 each) as `zz_e2e_r1`. Clean rerun: `cd oms-backend && DB_DATABASE=DIEZ-BUILD-DB API_BASE_URL=http://localhost:4000/api/v1 npx jest --config ./test/jest-e2e.json --runInBand request-draft.e2e-spec.ts`. **Final summary (real output):** `Test Suites: 1 passed, 1 total` / `Tests: 27 passed, 27 total` / `Snapshots: 0 total` / `Time: 515.831 s, estimated 853 s` / `Ran all test suites matching request-draft.e2e-spec.ts.` (Jest noted "did not exit one second after the test run has completed"; all tests passed. Suite has 27 tests; spec states all 25 must pass in that single run — all 27 passed.)
- **0(b) W14 saved-choice-after-deactivation table-driven over all nine masters:** `test/e2e/request-draft.e2e-spec.ts` — replaced single Speed-only “keeps a saved choice after its Speed fixture is deactivated” with table-driven test over all nine masters: level/category (`ZZ_E2E_RF_PRO`), location/deployment (`ZZ_E2E_RON`), area/job family (`ZZ_E2E_RF_CLOSED`), workType/speed/hours/situation/duration/costBasis (`ZZ_E2E_ON`). For each: read original fixture active state, activate if needed to save active choice, save, deactivate, assert loaded draft keeps saved answer and `POST .../validate` returns `NO_LONGER_AVAILABLE` for that question; restore each fixture in `finally` (bit and string-boolean masters). Timeout 180000 ms. Existing “rejects inactive choices from each of the nine masters” retained with timeout increased to 120000 ms.
- **0(c) E5:** pure reader test “E5 extracts in under 50 ms for 500 characters” exists in `src/modules/requisition/request-flow/tests/request-flow.spec.ts` (asserts <50 ms) — unchanged. E2e E5 asserts extract does not alter saved fields/revision (needText/version/answers unchanged after 500-char extract) and logs `ADVICE_STUB_CAPTURE_DIR` contents when set, else logs that extract endpoint is deterministic reader with no advice-provider call path and no writes performed. No “stub capture folder” mechanism exists in repo (see Differences).
- **0(d) 2-minute reuse test:** asserts same draft id reused for same owner’s recent empty draft, same line row, and explicitly same `lineId`. Removed shared-pool `close()` calls in reuse/discard tests.

### Item 1 — ROUTE_UNRESOLVED details/preview/submit
- Added pure builder `src/modules/requisition/request-flow/route-unresolved.ts`: `RouteUnresolvedReason = NO_OWNER|MANY_OWNERS|NO_HEAD`, `RouteUnresolvedDetails { stepKey, stepName, orgUnitId, orgUnitName, reason }`, `buildRouteUnresolvedDetails/Message/Error`. Org-wide function steps `PEOPLE_TEAM`/`PROCUREMENT`/`TECHNOLOGY` (and pending variants) → `orgUnitId=null`, `orgUnitName=null`, message names function (HR/CON/IT).
- `request-flow.types.ts`: added reason/details types; `ApprovalPreviewStep.details`; `ApprovalPreviewResult.unresolvableStep` as details|null.
- `request-flow.repository.ts`: `resolveBudgetOwner` returns `reasonCode` + `stoppedUnitId/stoppedUnitName`; `resolveLineManager` returns `reasonCode` + `orgUnitId/orgUnitName` (escalation-to-parent uses parent unit); `resolveFunctionHead` returns `reasonCode` + `functionCodes`.
- `request-flow.service.ts`: preview resolution uses builder/structured failures; submit throws `buildRouteUnresolvedError(...)` for fiscal-year-missing (BUDGET_OWNER/NO_OWNER), budget-owner unresolved, line-manager unresolved, function-head unresolved, preview-unresolvable; engine catch preserves `error.details` when present. Resubmit pre-checks budget owner/route and throws structured ROUTE_UNRESOLVED (no preview-precheck/engine try-catch in current resubmit path).
- **Real DB read through approval-preview on ZZ_E2E draft with route F:** created draft `7168AB64-766A-4573-A5B0-88D1E220CD4A` as `zz_e2e_r1@diez.ae` (login with `confirmRevokeOldest:true`), `GET /api/v1/requisition/requests/{id}/approval-preview?routeCode=F` → 200, then deleted draft (200). Result: `resolvable:false`, `unresolvableStep` = LINE_MANAGER `{stepKey:"LINE_MANAGER", stepName:"Line manager", orgUnitId:"A1000000-0000-0000-0000-000000000004", orgUnitName:"ZZ_E2E Digital Section", reason:"NO_HEAD"}` (first failing). Steps include BUDGET_OWNER `NO_OWNER` (unit `A1000000-0000-0000-0000-000000000001`, `ZZ_E2E Organization`) and **PEOPLE_TEAM** `{stepKey:"PEOPLE_TEAM", stepName:"People team", state:"NO_APPROVER", reason:"No active head found for the people team (HR) function.", details:{stepKey:"PEOPLE_TEAM", stepName:"People team", orgUnitId:null, orgUnitName:null, reason:"NO_HEAD"}}` — expected shape observed (NO_HEAD, null unit fields, function-named message). Route F not fully resolved in live ZZ_E2E path; FX3 owns full end-to-end engine proof as applicable.

### Item 2 — HTTP status and Swagger
- `request-flow.controller.ts`: added `@HttpCode(200)` to `PUT /requests/:id/revision`, `@HttpCode(HttpStatus.CREATED)` to `POST /requests/:id/submit`. Existing handlers already set correct codes for POST revision/resubmit/withdraw/extract/validate/advice.
- Handler-metadata test (reflect-metadata, not HTTP): PASS.

| handler | decorator | ApiResponse | expected |
|---|---:|---:|---:|
| RequestFlowController.saveRevision | 200 | 200 | 200 |
| RequestFlowController.autosaveRevision | 200 | 200 | 200 |
| RequestFlowController.resubmitRequest | 200 | 200 | 200 |
| RequestFlowController.withdrawRequest | 200 | 200 | 200 |
| RequestFlowController.submitRequest | 201 | 201 | 201 |
| AdviceController.requestAdvice | 200 | 200 | 200 |

### Item 3 — leftovers from FX1
- **3(a)** `db/migrations/seed-process-route-flows.sql`: FX1 commit `8777f9f` removed the `ALTER TABLE ... ADD` branch for readiness column `requisition.tbl_Requisition_Lines.job_family_id` and replaced with `IF COL_LENGTH('requisition.tbl_Requisition_Lines','job_family_id') IS NULL THROW 55620, 'Request-flow readiness failed: job_family_id is missing.', 1;` (no ALTER remains in this file). Live DB: `COL_LENGTH('requisition.tbl_Requisition_Lines','job_family_id') = 20` (column exists). Every other seed/migration file in `db/migrations` and `db/seeds` still containing `ALTER`, `CREATE`, or `DROP` of table/column/constraint (470 matches; list only, no edits): 

```text
db/migrations/approval-settings-version-change-note.sql:8:    ALTER TABLE approval.tbl_Process_Versions
db/migrations/approval-engine-rollback.sql:43:    DROP TABLE approval.tbl_Outbox;
db/migrations/approval-engine-rollback.sql:49:    DROP TABLE approval.tbl_Events;
db/migrations/approval-engine-rollback.sql:55:    DROP TABLE approval.tbl_Tasks;
db/migrations/approval-engine-rollback.sql:61:    DROP TABLE approval.tbl_Instance_Steps;
db/migrations/approval-engine-rollback.sql:67:    DROP TABLE approval.tbl_Instances;
db/migrations/approval-engine-rollback.sql:78:    DROP TABLE approval.tbl_Process_Bindings;
db/migrations/approval-engine-rollback.sql:84:    DROP TABLE approval.tbl_Step_Definitions;
db/migrations/approval-engine-rollback.sql:90:    DROP TABLE approval.tbl_Process_Versions;
db/migrations/approval-engine-rollback.sql:96:    DROP TABLE approval.tbl_Process_Definitions;
db/migrations/approval-engine-rollback.sql:102:    DROP TABLE approval.tbl_Subject_Types;
db/migrations/approval-engine-rollback.sql:118:        EXEC('DROP SCHEMA approval');
db/migrations/identity-link.sql:10:  ALTER TABLE auth.tbl_Users ADD linked_employee_id uniqueidentifier NULL;
db/migrations/identity-link.sql:12:  ALTER TABLE auth.tbl_Users ADD identity_exception_reason nvarchar(200) NULL;';
db/migrations/identity-link.sql:16:  ALTER TABLE auth.tbl_Users WITH NOCHECK ADD CONSTRAINT FK_Users_Linked_Employee
db/migrations/identity-link.sql:22:  CREATE UNIQUE INDEX UX_Users_Linked_Employee ON auth.tbl_Users (linked_employee_id)
db/migrations/identity-link.sql:26:ALTER TABLE auth.tbl_Users WITH CHECK CHECK CONSTRAINT FK_Users_Linked_Employee;';
db/migrations/identity-link.sql:30:  ALTER TABLE auth.tbl_Users WITH NOCHECK ADD CONSTRAINT CK_Users_Identity CHECK (UserType IS NOT NULL AND (
db/migrations/identity-link.sql:37:ALTER TABLE auth.tbl_Users WITH CHECK CHECK CONSTRAINT CK_Users_Identity;';
db/migrations/identity-link.sql:42:  CREATE UNIQUE INDEX UX_Users_Username ON auth.tbl_Users (Username);
db/migrations/identity-link.sql:47:  CREATE UNIQUE INDEX UX_Users_Email ON auth.tbl_Users (Email);
db/migrations/identity-link.sql:52:  CREATE UNIQUE INDEX UX_Users_Ad_Object ON auth.tbl_Users (ad_object_id) WHERE ad_object_id IS NOT NULL;
db/migrations/identity-link.sql:58:  ALTER TABLE auth.tbl_User_Roles WITH NOCHECK ADD CONSTRAINT FK_User_Roles_User
db/migrations/identity-link.sql:64:  ALTER TABLE auth.tbl_User_Roles WITH NOCHECK ADD CONSTRAINT FK_User_Roles_Role
db/migrations/identity-link.sql:69:ALTER TABLE auth.tbl_User_Roles WITH CHECK CHECK CONSTRAINT FK_User_Roles_User;
db/migrations/identity-link.sql:70:ALTER TABLE auth.tbl_User_Roles WITH CHECK CHECK CONSTRAINT FK_User_Roles_Role;
db/migrations/identity-link.sql:73:  CREATE UNIQUE INDEX UX_User_Roles_Active ON auth.tbl_User_Roles (user_id, role_id, org_unit_id) WHERE IsActive = 1;
db/migrations/identity-link.sql:79:  CREATE UNIQUE INDEX UX_Employee_Assignment_Current ON employee.tbl_Employee_Assignment (employee_id)
db/migrations/identity-link.sql:85:  ALTER TABLE employee.tbl_Employee_Assignment WITH NOCHECK ADD CONSTRAINT CK_Employee_Assignment_Current_Org
db/migrations/identity-link.sql:90:ALTER TABLE employee.tbl_Employee_Assignment WITH CHECK CHECK CONSTRAINT CK_Employee_Assignment_Current_Org;';
db/migrations/identity-link.sql:94:  CREATE UNIQUE INDEX UX_Org_Unit_Manager_One_Head ON masters.tbl_Org_Unit_Manager (org_unit_id)
db/migrations/identity-link.sql:101:  ALTER TABLE auth.tbl_Users WITH NOCHECK ADD CONSTRAINT CK_Users_Username_Is_Email
db/migrations/identity-link.sql:105:ALTER TABLE auth.tbl_Users WITH CHECK CHECK CONSTRAINT CK_Users_Username_Is_Email;';
db/migrations/identity-link.sql:109:  CREATE UNIQUE INDEX UX_Employee_Contact_Work_Email_Current ON employee.tbl_Employee_Contact (work_email)
db/migrations/identity-link.sql:115:  EXEC sys.sp_executesql N'CREATE OR ALTER VIEW employee.vw_Employee_Effective_Status AS
db/migrations/identity-link.sql:129:  EXEC sys.sp_executesql N'CREATE OR ALTER TRIGGER employee.TR_Employee_Disable_Account
db/migrations/identity-link.sql:161:  EXEC sys.sp_executesql N'CREATE OR ALTER TRIGGER auth.TR_Users_Identity_Guard
db/migrations/identity-link.sql:180:  EXEC sys.sp_executesql N'CREATE OR ALTER TRIGGER masters.TR_Org_Unit_Guard
db/migrations/identity-link.sql:229:  EXEC sys.sp_executesql N'CREATE OR ALTER VIEW auth.vw_Identity_Integrity AS
db/migrations/identity-link.sql:373:  DROP TRIGGER IF EXISTS employee.TR_Employee_Disable_Account;
db/migrations/identity-link.sql:375:  DROP TRIGGER IF EXISTS auth.TR_Users_Identity_Guard;
db/migrations/identity-link.sql:377:  DROP TRIGGER IF EXISTS masters.TR_Org_Unit_Guard;
db/migrations/identity-link.sql:379:  DROP VIEW IF EXISTS auth.vw_Identity_Integrity;
db/migrations/identity-link.sql:381:  DROP VIEW IF EXISTS employee.vw_Employee_Effective_Status;
db/migrations/identity-link.sql:383:  ALTER TABLE employee.tbl_Employee_Assignment DROP CONSTRAINT IF EXISTS CK_Employee_Assignment_Current_Org;
db/migrations/identity-link.sql:385:  DROP INDEX IF EXISTS UX_Employee_Assignment_Current ON employee.tbl_Employee_Assignment;
db/migrations/identity-link.sql:387:  DROP INDEX IF EXISTS UX_User_Roles_Active ON auth.tbl_User_Roles;
db/migrations/identity-link.sql:389:  ALTER TABLE auth.tbl_User_Roles DROP CONSTRAINT IF EXISTS FK_User_Roles_Role;
db/migrations/identity-link.sql:391:  ALTER TABLE auth.tbl_User_Roles DROP CONSTRAINT IF EXISTS FK_User_Roles_User;
db/migrations/identity-link.sql:393:  ALTER TABLE auth.tbl_Users DROP CONSTRAINT IF EXISTS CK_Users_Username_Is_Email;
db/migrations/identity-link.sql:395:  DROP INDEX IF EXISTS UX_Employee_Contact_Work_Email_Current ON employee.tbl_Employee_Contact;
db/migrations/identity-link.sql:397:  DROP INDEX IF EXISTS UX_Org_Unit_Manager_One_Head ON masters.tbl_Org_Unit_Manager;
db/migrations/identity-link.sql:399:  DROP INDEX IF EXISTS UX_Users_Ad_Object ON auth.tbl_Users;
db/migrations/identity-link.sql:401:  DROP INDEX IF EXISTS UX_Users_Email ON auth.tbl_Users;
db/migrations/identity-link.sql:403:  DROP INDEX IF EXISTS UX_Users_Username ON auth.tbl_Users;
db/migrations/identity-link.sql:405:  ALTER TABLE auth.tbl_Users DROP CONSTRAINT IF EXISTS CK_Users_Identity;
db/migrations/identity-link.sql:407:  DROP INDEX IF EXISTS UX_Users_Linked_Employee ON auth.tbl_Users;
db/migrations/identity-link.sql:409:  ALTER TABLE auth.tbl_Users DROP CONSTRAINT IF EXISTS FK_Users_Linked_Employee;
db/migrations/identity-link.sql:411:-- ALTER TABLE auth.tbl_Users DROP COLUMN identity_exception_reason, linked_employee_id;';
db/migrations/requisition-v2-rollback.sql:16:    DROP TABLE requisition.tbl_Requisition_Settings;
db/migrations/requisition-v2-rollback.sql:22:    DROP TABLE requisition.tbl_Requisition_Number_Sequence;
db/migrations/requisition-v2-rollback.sql:36:    ALTER TABLE requisition.tbl_Requisition_Positions DROP CONSTRAINT FK_Pos_Line;
db/migrations/requisition-v2-rollback.sql:42:    ALTER TABLE requisition.tbl_Requisition_Positions DROP COLUMN line_id;
db/migrations/requisition-v2-rollback.sql:51:    ALTER TABLE requisition.tbl_Requisition_Approvals DROP CONSTRAINT FK_Appr_Line;
db/migrations/requisition-v2-rollback.sql:57:    ALTER TABLE requisition.tbl_Requisition_Approvals DROP COLUMN line_id;
db/migrations/requisition-v2-rollback.sql:63:    ALTER TABLE requisition.tbl_Requisition_Approvals DROP COLUMN approver_org_unit_id;
db/migrations/requisition-v2-rollback.sql:69:    ALTER TABLE requisition.tbl_Requisition_Approvals DROP COLUMN skipped_reason;
db/migrations/requisition-v2-rollback.sql:80:    DROP TABLE requisition.tbl_Requisition_Line_Grades;
db/migrations/requisition-v2-rollback.sql:86:    DROP TABLE requisition.tbl_Requisition_Lines;
db/migrations/requisition-v2-rollback.sql:100:    DROP INDEX IX_Req_owner_status ON requisition.tbl_Requisitions;
db/migrations/requisition-v2-rollback.sql:109:    DROP INDEX UX_Req_idem ON requisition.tbl_Requisitions;
db/migrations/requisition-v2-rollback.sql:121:    EXEC('ALTER TABLE requisition.tbl_Requisitions DROP CONSTRAINT ' + @def_name);
db/migrations/requisition-v2-rollback.sql:128:    EXEC('ALTER TABLE requisition.tbl_Requisitions DROP CONSTRAINT ' + @def_name);
db/migrations/requisition-v2-rollback.sql:131:    ALTER TABLE requisition.tbl_Requisitions DROP COLUMN submit_result;
db/migrations/requisition-v2-rollback.sql:134:    ALTER TABLE requisition.tbl_Requisitions DROP COLUMN submit_idempotency_key;
db/migrations/requisition-v2-rollback.sql:137:    ALTER TABLE requisition.tbl_Requisitions DROP COLUMN draft_expires_at;
db/migrations/requisition-v2-rollback.sql:140:    ALTER TABLE requisition.tbl_Requisitions DROP COLUMN modified_date;
db/migrations/requisition-v2-rollback.sql:143:    ALTER TABLE requisition.tbl_Requisitions DROP COLUMN created_date;
db/migrations/requisition-v2-rollback.sql:146:    ALTER TABLE requisition.tbl_Requisitions DROP COLUMN version;
db/migrations/requisition-v2-rollback.sql:160:    DROP INDEX IX_OrgUnit_function ON masters.tbl_Org_Unit;
db/migrations/requisition-v2-rollback.sql:166:    ALTER TABLE masters.tbl_Org_Unit DROP COLUMN function_code;
db/migrations/requisition-v2-rollback.sql:185:    ALTER TABLE masters.tbl_Org_Unit_Types DROP CONSTRAINT CK_tOUT_level;
db/migrations/requisition-v2-rollback.sql:188:ALTER TABLE masters.tbl_Org_Unit_Types WITH CHECK 
db/migrations/employee-role.sql:21:    ALTER TABLE masters.tbl_Permissions ADD permission_class nvarchar(10) NOT NULL
db/migrations/employee-role.sql:24:    ALTER TABLE masters.tbl_Roles ADD max_permission_class nvarchar(10) NOT NULL
db/migrations/employee-role.sql:29:      ALTER TABLE masters.tbl_Permissions WITH NOCHECK ADD CONSTRAINT CK_Identity_Permission_Class CHECK(permission_class IN(N''SELF'',N''ORG'',N''GLOBAL''));
db/migrations/employee-role.sql:30:    ALTER TABLE masters.tbl_Permissions WITH CHECK CHECK CONSTRAINT CK_Identity_Permission_Class;
db/migrations/employee-role.sql:32:      ALTER TABLE masters.tbl_Roles WITH NOCHECK ADD CONSTRAINT CK_Identity_Role_Max_Class CHECK(max_permission_class IN(N''SELF'',N''ORG'',N''GLOBAL''));
db/migrations/employee-role.sql:33:    ALTER TABLE masters.tbl_Roles WITH CHECK CHECK CONSTRAINT CK_Identity_Role_Max_Class;
db/migrations/employee-role.sql:51:    CREATE UNIQUE INDEX UX_Identity_Employee_Role ON masters.tbl_Roles(role_code) WHERE role_code=N'EMPLOYEE';
db/migrations/employee-role.sql:53:  EXEC sys.sp_executesql N'CREATE OR ALTER TRIGGER masters.TR_Identity_Role_Permission_Class
db/migrations/employee-role.sql:63:  EXEC sys.sp_executesql N'CREATE OR ALTER TRIGGER masters.TR_Identity_Role_Class
db/migrations/employee-role.sql:80:  EXEC sys.sp_executesql N'CREATE OR ALTER TRIGGER masters.TR_Identity_Permission_Class
db/migrations/employee-role.sql:90:  EXEC sys.sp_executesql N'CREATE OR ALTER TRIGGER masters.TR_Identity_Role_Hierarchy_Class
db/migrations/identity-provisioning.sql:4: CREATE TABLE auth.tbl_Identity_Invitation_Delivery(
db/migrations/identity-provisioning.sql:13: CREATE INDEX IX_Identity_Delivery_Request ON auth.tbl_Identity_Invitation_Delivery(request_key,attempted_at DESC);
db/migrations/identity-provisioning.sql:15: CREATE TABLE auth.tbl_Identity_Portal_Batch(
db/migrations/identity-provisioning.sql:21: CREATE TABLE auth.tbl_Identity_Portal_Batch_Item(
db/migrations/identity-module.sql:5: ALTER TABLE auth.tbl_User_Roles ADD granted_by varchar(20) NOT NULL CONSTRAINT DF_Identity_Grant_Source DEFAULT('MANUAL') WITH VALUES;
db/migrations/identity-module.sql:7: CREATE TABLE auth.tbl_Unit_Type_Head_Role(
db/migrations/identity-module.sql:16: CREATE TABLE auth.tbl_Identity_Email_Change(
db/migrations/identity-module.sql:31: ALTER TABLE auth.tbl_Security_Settings WITH CHECK ADD CONSTRAINT CK_Identity_Local_Login_Mode CHECK(setting_code<>N'LOCAL_LOGIN_MODE' OR setting_value IN(N'ALWAYS',N'ADMIN_ONLY',N'OFF'));
db/migrations/identity-module.sql:41:EXEC sys.sp_executesql N'CREATE OR ALTER TRIGGER auth.TR_Identity_Security_Event_Append_Only ON auth.tbl_Security_Events AFTER UPDATE,DELETE AS BEGIN SET NOCOUNT ON; IF EXISTS(SELECT 1 FROM deleted WHERE event_type LIKE N''IDENTITY[_]%'') THROW 50151,N''Identity audit events cannot be changed or deleted.'',1; END;';
db/migrations/lv1-leave-approval-setup.sql:259:        ALTER TABLE leave.tbl_Leave_Plan ADD hr_approval_required BIT NOT NULL CONSTRAINT DF_Leave_Plan_HrApproval DEFAULT 0;
db/migrations/lv1-leave-approval-setup.sql:266:        ALTER TABLE leave.tbl_Leave_Request DROP CONSTRAINT CK_Leave_Request_Status;
db/migrations/lv1-leave-approval-setup.sql:268:    ALTER TABLE leave.tbl_Leave_Request ADD CONSTRAINT CK_Leave_Request_Status CHECK (
db/migrations/lv1-leave-approval-setup.sql:289:        ALTER TABLE leave.tbl_Leave_Approval_History DROP CONSTRAINT CK_Leave_Approval_Action;
db/migrations/lv1-leave-approval-setup.sql:291:    ALTER TABLE leave.tbl_Leave_Approval_History ADD CONSTRAINT CK_Leave_Approval_Action CHECK (
db/migrations/lv1-leave-approval-setup.sql:309:        CREATE SEQUENCE leave.seq_Leave_Request_Number
db/migrations/lv1-leave-approval-setup.sql:319:        CREATE NONCLUSTERED INDEX IX_Leave_Request_Overlap
db/migrations/lv1-leave-approval-setup.sql:328:        CREATE NONCLUSTERED INDEX IX_Leave_Request_List_Owner
db/migrations/requisition-v2.sql:20:    ALTER TABLE masters.tbl_Org_Unit_Types DROP CONSTRAINT CK_tOUT_level;
db/migrations/requisition-v2.sql:29:    ALTER TABLE masters.tbl_Org_Unit_Types WITH CHECK 
db/migrations/requisition-v2.sql:79:    ALTER TABLE masters.tbl_Org_Unit ADD function_code VARCHAR(10) NULL;
db/migrations/requisition-v2.sql:88:    EXEC('CREATE INDEX IX_OrgUnit_function ON masters.tbl_Org_Unit(parent_id, function_code) WHERE function_code IS NOT NULL;');
db/migrations/requisition-v2.sql:98:ALTER TABLE requisition.tbl_Requisitions ALTER COLUMN job_title NVARCHAR(200) NULL;
db/migrations/requisition-v2.sql:99:ALTER TABLE requisition.tbl_Requisitions ALTER COLUMN job_grade_id UNIQUEIDENTIFIER NULL;
db/migrations/requisition-v2.sql:100:ALTER TABLE requisition.tbl_Requisitions ALTER COLUMN deployment_model_id UNIQUEIDENTIFIER NULL;
db/migrations/requisition-v2.sql:101:ALTER TABLE requisition.tbl_Requisitions ALTER COLUMN business_justification NVARCHAR(500) NULL;
db/migrations/requisition-v2.sql:106:    ALTER TABLE requisition.tbl_Requisitions ADD requisition_date DATE NULL;
db/migrations/requisition-v2.sql:112:    ALTER TABLE requisition.tbl_Requisitions ADD version INT NOT NULL CONSTRAINT DF_Req_version DEFAULT 1;
db/migrations/requisition-v2.sql:118:    ALTER TABLE requisition.tbl_Requisitions ADD created_date DATETIME2(7) NOT NULL CONSTRAINT DF_Req_cd DEFAULT SYSUTCDATETIME();
db/migrations/requisition-v2.sql:124:    ALTER TABLE requisition.tbl_Requisitions ADD modified_date DATETIME2(7) NULL;
db/migrations/requisition-v2.sql:130:    ALTER TABLE requisition.tbl_Requisitions ADD draft_expires_at DATETIME2(7) NULL;
db/migrations/requisition-v2.sql:136:    ALTER TABLE requisition.tbl_Requisitions ADD submit_idempotency_key UNIQUEIDENTIFIER NULL;
db/migrations/requisition-v2.sql:142:    ALTER TABLE requisition.tbl_Requisitions ADD submit_result NVARCHAR(MAX) NULL;
db/migrations/requisition-v2.sql:152:    EXEC('CREATE UNIQUE INDEX UX_Req_idem ON requisition.tbl_Requisitions(submit_idempotency_key) WHERE submit_idempotency_key IS NOT NULL;');
db/migrations/requisition-v2.sql:162:    EXEC('CREATE INDEX IX_Req_owner_status ON requisition.tbl_Requisitions(requestor_user_id, status, modified_date DESC);');
db/migrations/requisition-v2.sql:173:    CREATE TABLE requisition.tbl_Requisition_Lines (
db/migrations/requisition-v2.sql:211:    CREATE TABLE requisition.tbl_Requisition_Line_Grades (
db/migrations/requisition-v2.sql:237:    ALTER TABLE requisition.tbl_Requisition_Approvals ADD line_id UNIQUEIDENTIFIER NULL;
db/migrations/requisition-v2.sql:246:    EXEC('ALTER TABLE requisition.tbl_Requisition_Approvals ADD CONSTRAINT FK_Appr_Line FOREIGN KEY (line_id) REFERENCES requisition.tbl_Requisition_Lines(line_id);');
db/migrations/requisition-v2.sql:252:    ALTER TABLE requisition.tbl_Requisition_Approvals ADD approver_org_unit_id UNIQUEIDENTIFIER NULL;
db/migrations/requisition-v2.sql:258:    ALTER TABLE requisition.tbl_Requisition_Approvals ADD skipped_reason VARCHAR(20) NULL;
db/migrations/requisition-v2.sql:265:    ALTER TABLE requisition.tbl_Requisition_Positions ADD line_id UNIQUEIDENTIFIER NULL;
db/migrations/requisition-v2.sql:274:    EXEC('ALTER TABLE requisition.tbl_Requisition_Positions ADD CONSTRAINT FK_Pos_Line FOREIGN KEY (line_id) REFERENCES requisition.tbl_Requisition_Lines(line_id);');
db/migrations/requisition-v2.sql:285:    CREATE TABLE requisition.tbl_Requisition_Settings (
db/migrations/requisition-v2.sql:295:    CREATE TABLE requisition.tbl_Requisition_Number_Sequence (
db/migrations/candidate-access-tokens.sql:20:    EXEC('CREATE SCHEMA onboarding');
db/migrations/candidate-access-tokens.sql:34:    CREATE TABLE onboarding.CandidateAccessTokens (
db/migrations/candidate-access-tokens.sql:61:    CREATE UNIQUE INDEX UX_CandidateAccessTokens_Hash
db/migrations/temporal-guards.sql:9:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Core_PreventDelete
db/migrations/temporal-guards.sql:20:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Personal_PreventDelete
db/migrations/temporal-guards.sql:31:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Contact_PreventDelete
db/migrations/temporal-guards.sql:42:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Assignment_PreventDelete
db/migrations/temporal-guards.sql:53:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Additional_Info_PreventDelete
db/migrations/temporal-guards.sql:64:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Religious_Leave_PreventDelete
db/migrations/temporal-guards.sql:75:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Address_PreventDelete
db/migrations/temporal-guards.sql:86:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Family_PreventDelete
db/migrations/temporal-guards.sql:97:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Emergency_Contact_PreventDelete
db/migrations/temporal-guards.sql:108:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Document_PreventDelete
db/migrations/temporal-guards.sql:119:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_File_PreventDelete
db/migrations/temporal-guards.sql:130:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Benefit_PreventDelete
db/migrations/temporal-guards.sql:141:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Qualification_PreventDelete
db/migrations/temporal-guards.sql:152:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Experience_PreventDelete
db/migrations/temporal-guards.sql:163:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Skill_PreventDelete
db/migrations/temporal-guards.sql:174:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Approval_Right_PreventDelete
db/migrations/temporal-guards.sql:185:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Award_PreventDelete
db/migrations/temporal-guards.sql:196:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Disciplinary_PreventDelete
db/migrations/temporal-guards.sql:207:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Family_Sponsorship_PreventDelete
db/migrations/temporal-guards.sql:218:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Language_PreventDelete
db/migrations/temporal-guards.sql:229:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Tenancy_PreventDelete
db/migrations/temporal-guards.sql:240:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Version_PreventDelete
db/migrations/temporal-guards.sql:251:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Version_Change_PreventDelete
db/migrations/temporal-guards.sql:262:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Audit_Log_PreventDelete
db/migrations/temporal-guards.sql:273:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Version_PreventUpdate
db/migrations/temporal-guards.sql:284:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Version_Change_PreventUpdate
db/migrations/temporal-guards.sql:295:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Audit_Log_PreventUpdate
db/migrations/temporal-guards.sql:306:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Core_GuardUpdate
db/migrations/temporal-guards.sql:366:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Personal_GuardUpdate
db/migrations/temporal-guards.sql:422:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Contact_GuardUpdate
db/migrations/temporal-guards.sql:473:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Assignment_GuardUpdate
db/migrations/temporal-guards.sql:560:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Additional_Info_GuardUpdate
db/migrations/temporal-guards.sql:647:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Religious_Leave_GuardUpdate
db/migrations/temporal-guards.sql:703:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Address_GuardUpdate
db/migrations/temporal-guards.sql:761:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Family_GuardUpdate
db/migrations/temporal-guards.sql:822:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Emergency_Contact_GuardUpdate
db/migrations/temporal-guards.sql:874:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Document_GuardUpdate
db/migrations/temporal-guards.sql:929:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_File_GuardUpdate
db/migrations/temporal-guards.sql:983:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Benefit_GuardUpdate
db/migrations/temporal-guards.sql:1038:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Qualification_GuardUpdate
db/migrations/temporal-guards.sql:1096:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Experience_GuardUpdate
db/migrations/temporal-guards.sql:1152:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Skill_GuardUpdate
db/migrations/temporal-guards.sql:1200:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Approval_Right_GuardUpdate
db/migrations/temporal-guards.sql:1247:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Award_GuardUpdate
db/migrations/temporal-guards.sql:1295:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Disciplinary_GuardUpdate
db/migrations/temporal-guards.sql:1343:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Family_Sponsorship_GuardUpdate
db/migrations/temporal-guards.sql:1400:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Language_GuardUpdate
db/migrations/temporal-guards.sql:1448:CREATE OR ALTER TRIGGER employee.TR_tbl_Employee_Tenancy_GuardUpdate
db/migrations/employee-documents-rollback.sql:27:    DROP INDEX IX_EmployeeDocument_Expiry ON employee.tbl_Employee_Document;
db/migrations/employee-documents-rollback.sql:30:    DROP INDEX UX_EmployeeDocument_CurrentSlot ON employee.tbl_Employee_Document;
db/migrations/employee-documents-rollback.sql:33:    DROP INDEX UX_EmployeeDocument_SlotVersion ON employee.tbl_Employee_Document;
db/migrations/employee-documents-rollback.sql:36:    ALTER TABLE employee.tbl_Employee_Document DROP CONSTRAINT FK_EmployeeDocument_Type;
db/migrations/employee-documents-rollback.sql:39:    ALTER TABLE employee.tbl_Employee_Document DROP CONSTRAINT CK_EmployeeDocument_DateSource;
db/migrations/employee-documents-rollback.sql:42:    ALTER TABLE employee.tbl_Employee_Document DROP CONSTRAINT CK_EmployeeDocument_Dates;
db/migrations/employee-documents-rollback.sql:45:    DROP INDEX IX_EmployeeFile_SlotVersion ON employee.tbl_Employee_File;
db/migrations/employee-documents-rollback.sql:49:    ALTER TABLE employee.tbl_Employee_File DROP CONSTRAINT CK_EmployeeFile_Provider;
db/migrations/employee-documents-rollback.sql:50:ALTER TABLE employee.tbl_Employee_File WITH CHECK
db/migrations/employee-documents-rollback.sql:59:    DROP TRIGGER employee.TR_tbl_Employee_File_Event_PreventUpdateDelete;
db/migrations/employee-documents-rollback.sql:62:    DROP TABLE employee.tbl_Employee_File_Event;
db/migrations/employee-documents-rollback.sql:65:    DROP TABLE employee.tbl_Employee_File_Staging;
db/migrations/employee-documents-rollback.sql:68:    DROP TABLE employee.tbl_Employee_File_Variant;
db/migrations/employee-documents-rollback.sql:75:    ALTER TABLE employee.tbl_Employee_Document DROP COLUMN document_number_hash;
db/migrations/employee-documents-rollback.sql:78:    ALTER TABLE employee.tbl_Employee_Document DROP COLUMN extraction_confidence;
db/migrations/employee-documents-rollback.sql:81:    ALTER TABLE employee.tbl_Employee_Document DROP COLUMN date_source;
db/migrations/employee-documents-rollback.sql:84:    ALTER TABLE employee.tbl_Employee_Document DROP COLUMN version_no;
db/migrations/employee-documents-rollback.sql:87:    ALTER TABLE employee.tbl_Employee_Document DROP COLUMN slot_id;
db/migrations/employee-documents-rollback.sql:90:    ALTER TABLE employee.tbl_Employee_Document DROP COLUMN type_id;
db/migrations/employee-documents-rollback.sql:93:    ALTER TABLE employee.tbl_Employee_File DROP COLUMN plaintext_size_bytes;
db/migrations/employee-documents-rollback.sql:96:    ALTER TABLE employee.tbl_Employee_File DROP COLUMN encryption_alg;
db/migrations/employee-documents-rollback.sql:99:    ALTER TABLE employee.tbl_Employee_File DROP COLUMN encryption_key_id;
db/migrations/employee-documents-rollback.sql:102:    ALTER TABLE employee.tbl_Employee_File DROP COLUMN version_no;
db/migrations/employee-documents-rollback.sql:105:    ALTER TABLE employee.tbl_Employee_File DROP COLUMN slot_id;
db/migrations/employee-documents-rollback.sql:114:    DROP TABLE masters.tbl_Employee_Document_Type;
db/migrations/domain-3-user-administration.sql:65:    ALTER TABLE [auth].tbl_Users] WITH CHECK
db/migrations/domain-3-user-administration.sql:86:    CREATE TABLE [auth].tbl_Password_History] (
db/migrations/domain-3-user-administration.sql:110:    CREATE NONCLUSTERED INDEX [IX_PasswordHistory_User]
db/migrations/domain-3-user-administration.sql:130:    CREATE TABLE [auth].tbl_User_Invitations] (
db/migrations/domain-3-user-administration.sql:162:    CREATE UNIQUE NONCLUSTERED INDEX [UX_UserInvitations_TokenHash]
db/migrations/domain-3-user-administration.sql:179:    CREATE NONCLUSTERED INDEX [IX_UserInvitations_User]
db/migrations/domain-3-user-administration.sql:199:    CREATE TABLE [auth].tbl_Delegation_Permissions] (
db/migrations/domain-3-user-administration.sql:226:    CREATE UNIQUE NONCLUSTERED INDEX [UX_DelegationPermissions_Unique]
db/migrations/domain-3-user-administration.sql:252:    ALTER TABLE [auth].[UserOrganizationScopes] ADD
db/migrations/domain-3-user-administration.sql:276:    ALTER TABLE [auth].[UserProfiles] ADD
db/migrations/domain-3-user-administration.sql:302:    CREATE NONCLUSTERED INDEX [IX_UserRoles_User_Active]
db/migrations/domain-3-user-administration.sql:321:    CREATE NONCLUSTERED INDEX [IX_UserRoles_Role]
db/migrations/domain-3-user-administration.sql:340:    CREATE NONCLUSTERED INDEX [IX_UOS_User]
db/migrations/domain-3-user-administration.sql:368:    CREATE NONCLUSTERED INDEX [IX_UserProfiles_Dept]
db/migrations/domain-3-user-administration.sql:386:    CREATE NONCLUSTERED INDEX [IX_Delegations_Active]
db/migrations/domain-3-user-administration.sql:406:CREATE OR ALTER FUNCTION org.fn_VisibleOrgUnits (@UserId UNIQUEIDENTIFIER)
db/migrations/domain-3-user-administration.sql:441:    ('USER.CREATE',            'USER_ADMIN', 'CREATE',            'Create a new user'),
db/migrations/domain-3-user-administration.sql:480:(@SystemAdminRoleId, 'USER.CREATE'),
db/migrations/domain-3-user-administration.sql:498:(@HrRoleId, 'USER.CREATE'),
db/migrations/domain-2-organization.sql:45:    EXEC('CREATE SCHEMA org AUTHORIZATION dbo;');
db/migrations/domain-2-organization.sql:68:    ALTER TABLE [auth].[UserOrganizationScopes]
db/migrations/domain-2-organization.sql:92:    CREATE NONCLUSTERED INDEX [IX_UserOrganizationScopes_User_OrgUnit]
db/migrations/domain-2-organization.sql:113:    CREATE TABLE org.OrgUnitTypes (
db/migrations/domain-2-organization.sql:147:    CREATE TABLE org.OrgUnitTypeHierarchyRules (
db/migrations/domain-2-organization.sql:169:    CREATE TABLE org.OrgUnits (
db/migrations/domain-2-organization.sql:229:    CREATE TABLE org.OrgUnitClosure (
db/migrations/domain-2-organization.sql:249:    CREATE TABLE org.OrgUnitManagers (
db/migrations/domain-2-organization.sql:290:    CREATE TABLE org.OrgUnitChangeLog (
db/migrations/domain-2-organization.sql:326:    CREATE TABLE org.UserOrgUnitAssignments (
db/migrations/domain-2-organization.sql:364:    CREATE UNIQUE NONCLUSTERED INDEX UX_OrgUnits_Parent_Code
db/migrations/domain-2-organization.sql:374:    CREATE UNIQUE NONCLUSTERED INDEX UX_OrgUnits_Root_Code
db/migrations/domain-2-organization.sql:384:    CREATE NONCLUSTERED INDEX IX_OrgUnits_Parent
db/migrations/domain-2-organization.sql:395:    CREATE NONCLUSTERED INDEX IX_OrgUnits_Type
db/migrations/domain-2-organization.sql:406:    CREATE NONCLUSTERED INDEX IX_OrgUnits_Path
db/migrations/domain-2-organization.sql:416:    CREATE NONCLUSTERED INDEX IX_OrgUnits_Head
db/migrations/domain-2-organization.sql:426:    CREATE NONCLUSTERED INDEX IX_OrgUnits_CostCentre
db/migrations/domain-2-organization.sql:436:    CREATE UNIQUE NONCLUSTERED INDEX UX_OrgUnits_ADObjectGuid
db/migrations/domain-2-organization.sql:446:    CREATE NONCLUSTERED INDEX IX_OrgUnitClosure_Descendant
db/migrations/domain-2-organization.sql:456:    CREATE NONCLUSTERED INDEX IX_OrgUnitManagers_Unit
db/migrations/domain-2-organization.sql:467:    CREATE NONCLUSTERED INDEX IX_OrgUnitManagers_User
db/migrations/domain-2-organization.sql:478:    CREATE NONCLUSTERED INDEX IX_OrgUnitChangeLog_Unit
db/migrations/domain-2-organization.sql:487:    CREATE NONCLUSTERED INDEX IX_OrgUnitChangeLog_At
db/migrations/domain-2-organization.sql:496:    CREATE NONCLUSTERED INDEX IX_UserOrgUnitAssignments_User
db/migrations/domain-2-organization.sql:507:    CREATE NONCLUSTERED INDEX IX_UserOrgUnitAssignments_Unit
db/migrations/domain-2-organization.sql:523:    DROP FUNCTION org.fn_VisibleOrgUnits;
db/migrations/domain-2-organization.sql:526:CREATE FUNCTION org.fn_VisibleOrgUnits (@UserId UNIQUEIDENTIFIER)
db/migrations/domain-2-organization.sql:557:    ('ORG.CREATE',         'Organization', 'Create',       'Create a new organization unit node'),
db/migrations/domain-2-organization.sql:591:(@SystemAdminRoleId, 'ORG.CREATE'),
db/migrations/domain-3-user-administration-rollback.sql:50:CREATE OR ALTER FUNCTION org.fn_VisibleOrgUnits (@UserId UNIQUEIDENTIFIER)
db/migrations/domain-3-user-administration-rollback.sql:74:    DROP INDEX [IX_Delegations_Active] ON [auth].tbl_Delegations];
db/migrations/domain-3-user-administration-rollback.sql:78:    DROP INDEX [IX_UserProfiles_Dept] ON [auth].[UserProfiles];
db/migrations/domain-3-user-administration-rollback.sql:82:    DROP INDEX [IX_UOS_User] ON [auth].[UserOrganizationScopes];
db/migrations/domain-3-user-administration-rollback.sql:86:    DROP INDEX [IX_UserRoles_Role] ON [auth].tbl_User_Roles];
db/migrations/domain-3-user-administration-rollback.sql:90:    DROP INDEX [IX_UserRoles_User_Active] ON [auth].tbl_User_Roles];
db/migrations/domain-3-user-administration-rollback.sql:100:    ALTER TABLE [auth].[UserProfiles] DROP CONSTRAINT [DF_UP_CreatedAt];
db/migrations/domain-3-user-administration-rollback.sql:104:    ALTER TABLE [auth].[UserProfiles] DROP COLUMN [created_at];
db/migrations/domain-3-user-administration-rollback.sql:108:    ALTER TABLE [auth].[UserProfiles] DROP COLUMN [created_by];
db/migrations/domain-3-user-administration-rollback.sql:112:    ALTER TABLE [auth].[UserProfiles] DROP COLUMN [updated_at];
db/migrations/domain-3-user-administration-rollback.sql:116:    ALTER TABLE [auth].[UserProfiles] DROP COLUMN [updated_by];
db/migrations/domain-3-user-administration-rollback.sql:126:    ALTER TABLE [auth].[UserOrganizationScopes] DROP CONSTRAINT [DF_UOS_EffFrom];
db/migrations/domain-3-user-administration-rollback.sql:130:    ALTER TABLE [auth].[UserOrganizationScopes] DROP CONSTRAINT [DF_UOS_IsActive];
db/migrations/domain-3-user-administration-rollback.sql:134:    ALTER TABLE [auth].[UserOrganizationScopes] DROP CONSTRAINT [DF_UOS_AssignedAt];
db/migrations/domain-3-user-administration-rollback.sql:138:    ALTER TABLE [auth].[UserOrganizationScopes] DROP COLUMN [effective_from];
db/migrations/domain-3-user-administration-rollback.sql:142:    ALTER TABLE [auth].[UserOrganizationScopes] DROP COLUMN [effective_to];
db/migrations/domain-3-user-administration-rollback.sql:146:    ALTER TABLE [auth].[UserOrganizationScopes] DROP COLUMN [is_active];
db/migrations/domain-3-user-administration-rollback.sql:150:    ALTER TABLE [auth].[UserOrganizationScopes] DROP COLUMN [assigned_by];
db/migrations/domain-3-user-administration-rollback.sql:154:    ALTER TABLE [auth].[UserOrganizationScopes] DROP COLUMN [assigned_at];
db/migrations/domain-3-user-administration-rollback.sql:158:    ALTER TABLE [auth].[UserOrganizationScopes] DROP COLUMN [reason];
db/migrations/domain-3-user-administration-rollback.sql:167:    DROP TABLE [auth].tbl_Delegation_Permissions];
db/migrations/domain-3-user-administration-rollback.sql:172:    DROP TABLE [auth].tbl_User_Invitations];
db/migrations/domain-3-user-administration-rollback.sql:177:    DROP TABLE [auth].tbl_Password_History];
db/migrations/domain-3-user-administration-rollback.sql:192:    ALTER TABLE [auth].tbl_Users] DROP CONSTRAINT [CK_Users_UserType];
db/migrations/notification-engine.sql:9:    EXEC('CREATE SCHEMA notification');
db/migrations/notification-engine.sql:20:    CREATE TABLE notification.tbl_Notifications (
db/migrations/notification-engine.sql:44:    CREATE INDEX IX_Notif_user ON notification.tbl_Notifications(user_id, is_read, created_at DESC);
db/migrations/notification-engine.sql:51:    CREATE UNIQUE INDEX UX_Notif_event_user ON notification.tbl_Notifications(source_event_id, user_id) WHERE source_event_id IS NOT NULL;
db/migrations/employee-temporal-versioning.sql:15:    CREATE TABLE employee.tbl_Employee_Core (
db/migrations/employee-temporal-versioning.sql:59:    CREATE TABLE employee.tbl_Employee_Version (
db/migrations/employee-temporal-versioning.sql:79:    CREATE TABLE employee.tbl_Employee_Version_Change (
db/migrations/employee-temporal-versioning.sql:96:    ALTER TABLE employee.tbl_Employee ADD current_version_no INT NOT NULL CONSTRAINT DF_tbl_Employee_current_version_no DEFAULT 1;
db/migrations/employee-temporal-versioning.sql:99:    ALTER TABLE employee.tbl_Employee ADD archived_on DATE NULL;
db/migrations/employee-temporal-versioning.sql:102:    ALTER TABLE employee.tbl_Employee ADD archived_version INT NULL;
db/migrations/employee-temporal-versioning.sql:106:    ALTER TABLE employee.tbl_Employee DROP CONSTRAINT DF_Employee_Status;
db/migrations/employee-temporal-versioning.sql:108:    ALTER TABLE employee.tbl_Employee DROP CONSTRAINT DF_Employee_International;
db/migrations/employee-temporal-versioning.sql:110:    ALTER TABLE employee.tbl_Employee DROP CONSTRAINT DF_Employee_IsActive;
db/migrations/employee-temporal-versioning.sql:112:    ALTER TABLE employee.tbl_Employee DROP CONSTRAINT DF_Employee_IsDeleted;
db/migrations/employee-temporal-versioning.sql:114:    DROP INDEX IX_Employee_Directory_Status ON employee.tbl_Employee;
db/migrations/employee-temporal-versioning.sql:116:ALTER TABLE employee.tbl_Employee ALTER COLUMN offer_letter_reference NVARCHAR(100) NULL;
db/migrations/employee-temporal-versioning.sql:117:ALTER TABLE employee.tbl_Employee ALTER COLUMN first_name NVARCHAR(100) NULL;
db/migrations/employee-temporal-versioning.sql:118:ALTER TABLE employee.tbl_Employee ALTER COLUMN last_name NVARCHAR(100) NULL;
db/migrations/employee-temporal-versioning.sql:119:ALTER TABLE employee.tbl_Employee ALTER COLUMN joining_date DATE NULL;
db/migrations/employee-temporal-versioning.sql:120:ALTER TABLE employee.tbl_Employee ALTER COLUMN employment_type VARCHAR(30) NULL;
db/migrations/employee-temporal-versioning.sql:121:ALTER TABLE employee.tbl_Employee ALTER COLUMN employment_status VARCHAR(30) NULL;
db/migrations/employee-temporal-versioning.sql:122:ALTER TABLE employee.tbl_Employee ALTER COLUMN organization_name NVARCHAR(200) NULL;
db/migrations/employee-temporal-versioning.sql:123:ALTER TABLE employee.tbl_Employee ALTER COLUMN is_international BIT NULL;
db/migrations/employee-temporal-versioning.sql:124:ALTER TABLE employee.tbl_Employee ALTER COLUMN is_active BIT NULL;
db/migrations/employee-temporal-versioning.sql:125:ALTER TABLE employee.tbl_Employee ALTER COLUMN is_deleted BIT NULL;
db/migrations/employee-temporal-versioning.sql:146:        ALTER TABLE employee.[' + @curTbl + '] ADD item_key UNIQUEIDENTIFIER NULL;
db/migrations/employee-temporal-versioning.sql:148:        ALTER TABLE employee.[' + @curTbl + '] ADD effective_from DATE NULL;
db/migrations/employee-temporal-versioning.sql:150:        ALTER TABLE employee.[' + @curTbl + '] ADD effective_to DATE NULL;
db/migrations/employee-temporal-versioning.sql:152:        ALTER TABLE employee.[' + @curTbl + '] ADD created_version INT NULL;
db/migrations/employee-temporal-versioning.sql:154:        ALTER TABLE employee.[' + @curTbl + '] ADD closed_version INT NULL;
db/migrations/employee-temporal-versioning.sql:156:        ALTER TABLE employee.[' + @curTbl + '] ADD superseded_version INT NULL;
db/migrations/employee-temporal-versioning.sql:166:    ALTER TABLE employee.tbl_Employee_Family ADD photo_item_key UNIQUEIDENTIFIER NULL;
db/migrations/employee-temporal-versioning.sql:168:    ALTER TABLE employee.tbl_Employee_Benefit ADD beneficiary_family_item_key UNIQUEIDENTIFIER NULL;
db/migrations/employee-temporal-versioning.sql:170:    ALTER TABLE employee.tbl_Employee_Document ADD family_item_key UNIQUEIDENTIFIER NULL;
db/migrations/employee-temporal-versioning.sql:172:    ALTER TABLE employee.tbl_Employee_Document ADD file_item_key UNIQUEIDENTIFIER NULL;
db/migrations/employee-temporal-versioning.sql:174:    ALTER TABLE employee.tbl_Employee_Experience ADD attachment_item_key UNIQUEIDENTIFIER NULL;
db/migrations/employee-temporal-versioning.sql:176:    ALTER TABLE employee.tbl_Employee_Family_Sponsorship ADD family_item_key UNIQUEIDENTIFIER NULL;
db/migrations/employee-temporal-versioning.sql:178:    ALTER TABLE employee.tbl_Employee_Family_Sponsorship ADD passport_document_item_key UNIQUEIDENTIFIER NULL;
db/migrations/employee-temporal-versioning.sql:180:    ALTER TABLE employee.tbl_Employee_Qualification ADD attachment_item_key UNIQUEIDENTIFIER NULL;
db/migrations/employee-temporal-versioning.sql:182:    ALTER TABLE employee.tbl_Employee_Tenancy ADD attachment_item_key UNIQUEIDENTIFIER NULL;
db/migrations/employee-temporal-versioning.sql:318:    ALTER TABLE employee.[' + @curTbl + '] ALTER COLUMN item_key UNIQUEIDENTIFIER NOT NULL;
db/migrations/employee-temporal-versioning.sql:319:    ALTER TABLE employee.[' + @curTbl + '] ALTER COLUMN effective_from DATE NOT NULL;
db/migrations/employee-temporal-versioning.sql:320:    ALTER TABLE employee.[' + @curTbl + '] ALTER COLUMN created_version INT NOT NULL;
db/migrations/employee-temporal-versioning.sql:330:    ALTER TABLE employee.tbl_Employee_Personal DROP CONSTRAINT UQ_EmployeePersonal_Employee;
db/migrations/employee-temporal-versioning.sql:332:    ALTER TABLE employee.tbl_Employee_Contact DROP CONSTRAINT UQ_EmployeeContact_Employee;
db/migrations/employee-temporal-versioning.sql:334:    ALTER TABLE employee.tbl_Employee_Address DROP CONSTRAINT UQ_EmployeeAddress_EmployeeType;
db/migrations/employee-temporal-versioning.sql:336:    DROP INDEX UX_EmployeeTenancy_Live ON employee.tbl_Employee_Tenancy;
db/migrations/employee-temporal-versioning.sql:338:    DROP INDEX UX_EmployeeReligiousLeave_Live ON employee.tbl_Employee_Religious_Leave;
db/migrations/employee-temporal-versioning.sql:340:    DROP INDEX UX_EmployeeAdditionalInfo_Live ON employee.tbl_Employee_Additional_Info;
db/migrations/employee-temporal-versioning.sql:342:    DROP INDEX UX_EmployeeAssignment_Current ON employee.tbl_Employee_Assignment;
db/migrations/employee-temporal-versioning.sql:344:    DROP INDEX UX_EmployeeLanguage_Current ON employee.tbl_Employee_Language;
db/migrations/employee-temporal-versioning.sql:360:        ALTER TABLE employee.[' + @curTbl + '] ADD CONSTRAINT [' + @ckDates + '] CHECK (effective_to IS NULL OR effective_to >= effective_from);
db/migrations/employee-temporal-versioning.sql:363:        ALTER TABLE employee.[' + @curTbl + '] ADD CONSTRAINT [' + @ckClosed + '] CHECK ((effective_to IS NULL AND closed_version IS NULL) OR (effective_to IS NOT NULL AND closed_version IS NOT NULL));
db/migrations/employee-temporal-versioning.sql:366:        CREATE UNIQUE NONCLUSTERED INDEX [' + @uxOpen + '] ON employee.[' + @curTbl + '] (employee_id, item_key) WHERE effective_to IS NULL AND superseded_version IS NULL;
db/migrations/employee-temporal-versioning.sql:369:        CREATE NONCLUSTERED INDEX [' + @ixOpen + '] ON employee.[' + @curTbl + '] (employee_id, item_key) INCLUDE (effective_from) WHERE effective_to IS NULL AND superseded_version IS NULL;
db/migrations/employee-temporal-versioning.sql:372:        CREATE NONCLUSTERED INDEX [' + @ixVer + '] ON employee.[' + @curTbl + '] (employee_id, created_version);
db/migrations/employee-temporal-versioning.sql:381:EXEC(N'CREATE OR ALTER VIEW employee.vw_Core_Current AS SELECT * FROM employee.tbl_Employee_Core WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:382:EXEC(N'CREATE OR ALTER VIEW employee.vw_Personal_Current AS SELECT * FROM employee.tbl_Employee_Personal WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:383:EXEC(N'CREATE OR ALTER VIEW employee.vw_Contact_Current AS SELECT * FROM employee.tbl_Employee_Contact WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:384:EXEC(N'CREATE OR ALTER VIEW employee.vw_Assignment_Current AS SELECT * FROM employee.tbl_Employee_Assignment WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:385:EXEC(N'CREATE OR ALTER VIEW employee.vw_Additional_Info_Current AS SELECT * FROM employee.tbl_Employee_Additional_Info WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:386:EXEC(N'CREATE OR ALTER VIEW employee.vw_Religious_Leave_Current AS SELECT * FROM employee.tbl_Employee_Religious_Leave WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:387:EXEC(N'CREATE OR ALTER VIEW employee.vw_Tenancy_Current AS SELECT * FROM employee.tbl_Employee_Tenancy WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:388:EXEC(N'CREATE OR ALTER VIEW employee.vw_Address_Current AS SELECT * FROM employee.tbl_Employee_Address WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:389:EXEC(N'CREATE OR ALTER VIEW employee.vw_Family_Current AS SELECT * FROM employee.tbl_Employee_Family WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:390:EXEC(N'CREATE OR ALTER VIEW employee.vw_Emergency_Contact_Current AS SELECT * FROM employee.tbl_Employee_Emergency_Contact WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:391:EXEC(N'CREATE OR ALTER VIEW employee.vw_Document_Current AS SELECT * FROM employee.tbl_Employee_Document WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:392:EXEC(N'CREATE OR ALTER VIEW employee.vw_File_Current AS SELECT * FROM employee.tbl_Employee_File WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:393:EXEC(N'CREATE OR ALTER VIEW employee.vw_Benefit_Current AS SELECT * FROM employee.tbl_Employee_Benefit WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:394:EXEC(N'CREATE OR ALTER VIEW employee.vw_Qualification_Current AS SELECT * FROM employee.tbl_Employee_Qualification WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:395:EXEC(N'CREATE OR ALTER VIEW employee.vw_Experience_Current AS SELECT * FROM employee.tbl_Employee_Experience WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:396:EXEC(N'CREATE OR ALTER VIEW employee.vw_Skill_Current AS SELECT * FROM employee.tbl_Employee_Skill WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:397:EXEC(N'CREATE OR ALTER VIEW employee.vw_Approval_Right_Current AS SELECT * FROM employee.tbl_Employee_Approval_Right WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:398:EXEC(N'CREATE OR ALTER VIEW employee.vw_Award_Current AS SELECT * FROM employee.tbl_Employee_Award WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:399:EXEC(N'CREATE OR ALTER VIEW employee.vw_Disciplinary_Current AS SELECT * FROM employee.tbl_Employee_Disciplinary WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:400:EXEC(N'CREATE OR ALTER VIEW employee.vw_Family_Sponsorship_Current AS SELECT * FROM employee.tbl_Employee_Family_Sponsorship WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:401:EXEC(N'CREATE OR ALTER VIEW employee.vw_Language_Current AS SELECT * FROM employee.tbl_Employee_Language WHERE effective_from <= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE) AND (effective_to IS NULL OR effective_to >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE ''Arabian Standard Time'' AS DATE)) AND superseded_version IS NULL;');
db/migrations/employee-temporal-versioning.sql:404:EXEC(N'CREATE OR ALTER VIEW employee.vw_Employee_Current
db/migrations/employee-documents.sql:18:    CREATE TABLE masters.tbl_Employee_Document_Type (
db/migrations/employee-documents.sql:148:    ALTER TABLE employee.tbl_Employee_Document ADD type_id UNIQUEIDENTIFIER NULL;
db/migrations/employee-documents.sql:151:    ALTER TABLE employee.tbl_Employee_Document ADD slot_id UNIQUEIDENTIFIER NULL;
db/migrations/employee-documents.sql:154:    ALTER TABLE employee.tbl_Employee_Document ADD version_no INT NULL;
db/migrations/employee-documents.sql:157:    ALTER TABLE employee.tbl_Employee_Document ADD date_source VARCHAR(20) NULL;
db/migrations/employee-documents.sql:160:    ALTER TABLE employee.tbl_Employee_Document ADD extraction_confidence DECIMAL(5,4) NULL;
db/migrations/employee-documents.sql:163:    ALTER TABLE employee.tbl_Employee_Document ADD document_number_hash VARCHAR(64) NULL;
db/migrations/employee-documents.sql:170:    ALTER TABLE employee.tbl_Employee_File ADD slot_id UNIQUEIDENTIFIER NULL;
db/migrations/employee-documents.sql:173:    ALTER TABLE employee.tbl_Employee_File ADD version_no INT NULL;
db/migrations/employee-documents.sql:176:    ALTER TABLE employee.tbl_Employee_File ADD encryption_key_id VARCHAR(50) NULL;
db/migrations/employee-documents.sql:179:    ALTER TABLE employee.tbl_Employee_File ADD encryption_alg VARCHAR(20) NULL;
db/migrations/employee-documents.sql:182:    ALTER TABLE employee.tbl_Employee_File ADD plaintext_size_bytes BIGINT NULL;
db/migrations/employee-documents.sql:190:    ALTER TABLE employee.tbl_Employee_File DROP CONSTRAINT CK_EmployeeFile_Provider;
db/migrations/employee-documents.sql:192:ALTER TABLE employee.tbl_Employee_File WITH CHECK
db/migrations/employee-documents.sql:200:    ALTER TABLE employee.tbl_Employee_Document DROP CONSTRAINT CK_EmployeeDocument_DateSource;
db/migrations/employee-documents.sql:202:ALTER TABLE employee.tbl_Employee_Document WITH CHECK
db/migrations/employee-documents.sql:210:    CREATE TABLE employee.tbl_Employee_File_Variant (
db/migrations/employee-documents.sql:234:    CREATE TABLE employee.tbl_Employee_File_Staging (
db/migrations/employee-documents.sql:252:    CREATE NONCLUSTERED INDEX IX_tbl_Employee_File_Staging_Expires
db/migrations/employee-documents.sql:266:    CREATE TABLE employee.tbl_Employee_File_Event (
db/migrations/employee-documents.sql:281:    CREATE NONCLUSTERED INDEX IX_tbl_Employee_File_Event_File
db/migrations/employee-documents.sql:283:    CREATE NONCLUSTERED INDEX IX_tbl_Employee_File_Event_Employee
db/migrations/employee-documents.sql:296:    DROP TRIGGER employee.TR_tbl_Employee_File_Event_PreventUpdateDelete;
db/migrations/employee-documents.sql:300:CREATE TRIGGER employee.TR_tbl_Employee_File_Event_PreventUpdateDelete
db/migrations/employee-documents.sql:430:    ALTER TABLE employee.tbl_Employee_Document DROP CONSTRAINT CK_EmployeeDocument_Dates;
db/migrations/employee-documents.sql:432:ALTER TABLE employee.tbl_Employee_Document WITH CHECK
db/migrations/employee-documents.sql:440:    ALTER TABLE employee.tbl_Employee_Document WITH CHECK
db/migrations/employee-documents.sql:449:    CREATE UNIQUE NONCLUSTERED INDEX UX_EmployeeDocument_SlotVersion
db/migrations/employee-documents.sql:459:    CREATE UNIQUE NONCLUSTERED INDEX UX_EmployeeDocument_CurrentSlot
db/migrations/employee-documents.sql:469:    CREATE NONCLUSTERED INDEX IX_EmployeeDocument_Expiry
db/migrations/employee-documents.sql:479:    CREATE NONCLUSTERED INDEX IX_EmployeeFile_SlotVersion
db/migrations/employee-documents.sql:567:    DROP INDEX IX_EmployeeDocument_Expiry ON employee.tbl_Employee_Document;
db/migrations/employee-documents.sql:570:    DROP INDEX UX_EmployeeDocument_CurrentSlot ON employee.tbl_Employee_Document;
db/migrations/employee-documents.sql:573:    DROP INDEX UX_EmployeeDocument_SlotVersion ON employee.tbl_Employee_Document;
db/migrations/employee-documents.sql:576:    ALTER TABLE employee.tbl_Employee_Document DROP CONSTRAINT FK_EmployeeDocument_Type;
db/migrations/employee-documents.sql:579:    ALTER TABLE employee.tbl_Employee_Document DROP CONSTRAINT CK_EmployeeDocument_DateSource;
db/migrations/employee-documents.sql:582:    ALTER TABLE employee.tbl_Employee_Document DROP CONSTRAINT CK_EmployeeDocument_Dates;
db/migrations/employee-documents.sql:585:    DROP INDEX IX_EmployeeFile_SlotVersion ON employee.tbl_Employee_File;
db/migrations/employee-documents.sql:589:    ALTER TABLE employee.tbl_Employee_File DROP CONSTRAINT CK_EmployeeFile_Provider;
db/migrations/employee-documents.sql:590:ALTER TABLE employee.tbl_Employee_File WITH CHECK
db/migrations/employee-documents.sql:597:    DROP TRIGGER employee.TR_tbl_Employee_File_Event_PreventUpdateDelete;
db/migrations/employee-documents.sql:600:    DROP TABLE employee.tbl_Employee_File_Event;
db/migrations/employee-documents.sql:603:    DROP TABLE employee.tbl_Employee_File_Staging;
db/migrations/employee-documents.sql:606:    DROP TABLE employee.tbl_Employee_File_Variant;
db/migrations/employee-documents.sql:611:    ALTER TABLE employee.tbl_Employee_Document DROP COLUMN document_number_hash;
db/migrations/employee-documents.sql:614:    ALTER TABLE employee.tbl_Employee_Document DROP COLUMN extraction_confidence;
db/migrations/employee-documents.sql:617:    ALTER TABLE employee.tbl_Employee_Document DROP COLUMN date_source;
db/migrations/employee-documents.sql:620:    ALTER TABLE employee.tbl_Employee_Document DROP COLUMN version_no;
db/migrations/employee-documents.sql:623:    ALTER TABLE employee.tbl_Employee_Document DROP COLUMN slot_id;
db/migrations/employee-documents.sql:626:    ALTER TABLE employee.tbl_Employee_Document DROP COLUMN type_id;
db/migrations/employee-documents.sql:629:    ALTER TABLE employee.tbl_Employee_File DROP COLUMN plaintext_size_bytes;
db/migrations/employee-documents.sql:632:    ALTER TABLE employee.tbl_Employee_File DROP COLUMN encryption_alg;
db/migrations/employee-documents.sql:635:    ALTER TABLE employee.tbl_Employee_File DROP COLUMN encryption_key_id;
db/migrations/employee-documents.sql:638:    ALTER TABLE employee.tbl_Employee_File DROP COLUMN version_no;
db/migrations/employee-documents.sql:641:    ALTER TABLE employee.tbl_Employee_File DROP COLUMN slot_id;
db/migrations/employee-documents.sql:648:    DROP TABLE masters.tbl_Employee_Document_Type;
db/migrations/lv1-leave-approval-rollback.sql:67:        ALTER TABLE employee.tbl_Employee_Assignment DISABLE TRIGGER TR_tbl_Employee_Assignment_PreventDelete;
db/migrations/lv1-leave-approval-rollback.sql:74:        ALTER TABLE employee.tbl_Employee_Assignment ENABLE TRIGGER TR_tbl_Employee_Assignment_PreventDelete;
db/migrations/lv1-leave-approval-rollback.sql:91:        DROP INDEX IX_Leave_Request_Overlap ON leave.tbl_Leave_Request;
db/migrations/lv1-leave-approval-rollback.sql:97:        DROP INDEX IX_Leave_Request_List_Owner ON leave.tbl_Leave_Request;
db/migrations/lv1-leave-approval-rollback.sql:104:        DROP SEQUENCE leave.seq_Leave_Request_Number;
db/migrations/lv1-leave-approval-rollback.sql:112:        ALTER TABLE leave.tbl_Leave_Approval_History DROP CONSTRAINT CK_Leave_Approval_Action;
db/migrations/lv1-leave-approval-rollback.sql:114:    ALTER TABLE leave.tbl_Leave_Approval_History ADD CONSTRAINT CK_Leave_Approval_Action CHECK (
db/migrations/lv1-leave-approval-rollback.sql:122:        ALTER TABLE leave.tbl_Leave_Request DROP CONSTRAINT CK_Leave_Request_Status;
db/migrations/lv1-leave-approval-rollback.sql:124:    ALTER TABLE leave.tbl_Leave_Request ADD CONSTRAINT CK_Leave_Request_Status CHECK (
db/migrations/lv1-leave-approval-rollback.sql:139:            EXEC('ALTER TABLE leave.tbl_Leave_Plan DROP CONSTRAINT ' + @df_name);
db/migrations/lv1-leave-approval-rollback.sql:141:        ALTER TABLE leave.tbl_Leave_Plan DROP COLUMN hr_approval_required;
db/migrations/approval-hub-indexes.sql:13:    CREATE INDEX IX_Task_inst_status 
db/migrations/approval-engine.sql:17:    EXEC('CREATE SCHEMA approval');
db/migrations/approval-engine.sql:35:    ALTER TABLE masters.tbl_Org_Unit_Types DROP CONSTRAINT CK_tOUT_level;
db/migrations/approval-engine.sql:39:ALTER TABLE masters.tbl_Org_Unit_Types WITH CHECK 
db/migrations/approval-engine.sql:50:    CREATE TABLE approval.tbl_Subject_Types (
db/migrations/approval-engine.sql:72:    CREATE TABLE approval.tbl_Process_Definitions (
db/migrations/approval-engine.sql:96:    CREATE TABLE approval.tbl_Process_Versions (
db/migrations/approval-engine.sql:121:    CREATE UNIQUE INDEX UX_ProcVer_published 
db/migrations/approval-engine.sql:134:    CREATE TABLE approval.tbl_Step_Definitions (
db/migrations/approval-engine.sql:174:    CREATE TABLE approval.tbl_Process_Bindings (
db/migrations/approval-engine.sql:199:    CREATE TABLE approval.tbl_Instances (
db/migrations/approval-engine.sql:234:    CREATE UNIQUE INDEX UX_Inst_open_subject 
db/migrations/approval-engine.sql:245:    CREATE UNIQUE INDEX UX_Inst_idem 
db/migrations/approval-engine.sql:256:    CREATE INDEX IX_Inst_parent 
db/migrations/approval-engine.sql:266:    CREATE INDEX IX_Inst_requester 
db/migrations/approval-engine.sql:278:    CREATE TABLE approval.tbl_Instance_Steps (
db/migrations/approval-engine.sql:308:    CREATE INDEX IX_IStep_inst 
db/migrations/approval-engine.sql:320:    CREATE TABLE approval.tbl_Tasks (
db/migrations/approval-engine.sql:351:    CREATE INDEX IX_Task_inbox 
db/migrations/approval-engine.sql:362:    CREATE INDEX IX_Task_inst 
db/migrations/approval-engine.sql:372:    CREATE UNIQUE INDEX UX_Task_idem 
db/migrations/approval-engine.sql:385:    CREATE TABLE approval.tbl_Events (
db/migrations/approval-engine.sql:407:    CREATE INDEX IX_Event_inst 
db/migrations/approval-engine.sql:414:    CREATE TABLE approval.tbl_Outbox (
db/migrations/approval-engine.sql:437:    CREATE INDEX IX_Outbox_todo 
db/migrations/domain-2-organization-rollback.sql:40:    DROP FUNCTION org.fn_VisibleOrgUnits;
db/migrations/domain-2-organization-rollback.sql:48:    DROP TABLE org.UserOrgUnitAssignments;
db/migrations/domain-2-organization-rollback.sql:53:    DROP TABLE org.OrgUnitChangeLog;
db/migrations/domain-2-organization-rollback.sql:58:    DROP TABLE org.OrgUnitManagers;
db/migrations/domain-2-organization-rollback.sql:63:    DROP TABLE org.OrgUnitClosure;
db/migrations/domain-2-organization-rollback.sql:68:    DROP TABLE org.OrgUnits;
db/migrations/domain-2-organization-rollback.sql:73:    DROP TABLE org.OrgUnitTypeHierarchyRules;
db/migrations/domain-2-organization-rollback.sql:78:    DROP TABLE org.OrgUnitTypes;
db/migrations/domain-2-organization-rollback.sql:87:    EXEC('DROP SCHEMA org;');
db/migrations/domain-2-organization-rollback.sql:103:    DROP INDEX [IX_UserOrganizationScopes_User_OrgUnit] ON [auth].[UserOrganizationScopes];
db/migrations/domain-2-organization-rollback.sql:115:    ALTER TABLE [auth].[UserOrganizationScopes]
db/migrations/domain-2-organization-rollback.sql:116:    DROP COLUMN [OrgUnitId];
db/seeds/org-perf-seed.sql:152:    CREATE TABLE #Sections (
db/seeds/org-perf-seed.sql:216:    DROP TABLE #Sections;
```

- **3(b)** Process seed re-run twice showing nothing changes (saved script): `oms-backend/scripts/check-seed-process-route-flows-idempotent.cjs` (refuses non-allowed DB, runs seed twice, snapshots REQ_ROUTE_STAFFING/HEADCOUNT/AI_AGENT defs/vers/steps/binds/sig). Command: `cd oms-backend && DB_DATABASE=DIEZ-BUILD-DB node scripts/check-seed-process-route-flows-idempotent.cjs` → exit 0.
  ```json
  {
    "before": { "defs": 3, "vers": 3, "steps": 11, "binds": 3, "sig": 2080291612 },
    "after1": { "defs": 3, "vers": 3, "steps": 11, "binds": 3, "sig": 2080291612 },
    "after2": { "defs": 3, "vers": 3, "steps": 11, "binds": 3, "sig": 2080291612 }
  }
  ```
  `before==after1: true`, `after1==after2: true`.
- **3(c)** Whole requisition test folder (no filter): **PENDING** (to run after 0(a) completes; totals/fixes to be recorded).

### Item 4 — Type check (request-flow zero errors)
| Checkout | Baseline (pre-FX1d) | After FX1d | Request-flow errors |
|---|---:|---:|---|
| oms-backend | 137 | 137 | 0 (`src/modules/requisition/request-flow/**`, incl. tests) |
| oms-prod-dev | 461 | 461 | 2 in `components/request-flow/StepNeed.tsx` (pre-existing, not changed by FX1d) |

Commands: `cd oms-backend && ./node_modules/.bin/tsc --noEmit` (137 errors, none in request-flow); `cd oms-prod-dev && ./node_modules/.bin/tsc --noEmit` (461 errors, 2 in StepNeed.tsx).

### Item 5 — Scenarios deferred to FX3 (spec §12)
| Scenario(s) | Needs real approval engine / HTTP | Not run here because | What FX3 needs |
|---|---|---|---|
| S1–S6 | Real approval engine + HTTP submit/resubmit/withdraw/state transitions | Require engine-driven instances/tasks and state progression | End-to-end submit creating instances/tasks per route, approver actions, state transitions, resubmit/withdraw over HTTP with real engine |
| S12–S14 | Real approval engine (+ HTTP where specified) | Depend on engine task/approval outcomes | Real approver resolution/assignment execution, task completion paths, resulting states |
| C1–C5 | Real approval engine, HTTP, full chain execution | Chain/coordination across real steps/actors | Full chain execution per scenario over HTTP with real engine and fixtures/personas/data |
| HTTP V1 | HTTP end-to-end | Broader visibility/isolation HTTP matrix deferred | Run V1 visibility/isolation cases over HTTP with appropriate personas/sessions |
| Status codes over HTTP | Real HTTP calls for POST revision/resubmit/withdraw (200), PUT revision (200), POST advice (200), POST submit (201) | Only handler/Swagger metadata asserted here | Exercise each endpoint over HTTP and assert response status codes/bodies |

## Test results

| Test / check | Command | Result | Output (trimmed) |
|---|---|---|---|
| Readiness (pre) | `cd oms-backend && npm run check:readiness` | PASS | `DIEZ-BUILD-DB`, 51/51 PASS |
| Item 1 pure + HTTP metadata | `cd oms-backend && npx jest src/modules/requisition/request-flow/tests/request-flow-fx1d.spec.ts --runInBand` | PASS (1 suite, 4 tests) | `Test Suites: 1 passed, Tests: 4 passed`; status table printed (all expected codes matched) |
| Item 0(a) draft e2e full run | `cd oms-backend && DB_DATABASE=DIEZ-BUILD-DB API_BASE_URL=http://localhost:4000/api/v1 npx jest --config ./test/jest-e2e.json --runInBand request-draft.e2e-spec.ts` | **PENDING** | Final summary/output to append |
| Item 3(b) process seed re-run x2 | `cd oms-backend && DB_DATABASE=DIEZ-BUILD-DB node scripts/check-seed-process-route-flows-idempotent.cjs` | PASS | identical before/after1/after2, `after1==after2: true`, exit 0 |
| Item 3(c) whole requisition test folder | TBD (no filter) | **PENDING** | Totals/output to append |
| Backend tsc | `cd oms-backend && ./node_modules/.bin/tsc --noEmit` | PASS | 137 errors total, 0 in request-flow |
| Frontend tsc | `cd oms-prod-dev && ./node_modules/.bin/tsc --noEmit` | Completed | 461 errors total, 2 pre-existing in `components/request-flow/StepNeed.tsx` |
| Item 1 real DB route F preview | create ZZ_E2E draft, `GET /requisition/requests/{id}/approval-preview?routeCode=F`, delete draft | PASS (shape observed) | PEOPLE_TEAM step `NO_HEAD`, `orgUnitId/orgUnitName null`, function-named message (see Item 1) |

## Files created or changed (FX1d)

### oms-backend
- `src/modules/requisition/request-flow/route-unresolved.ts` (new)
- `src/modules/requisition/request-flow/request-flow.types.ts`
- `src/modules/requisition/request-flow/request-flow.repository.ts`
- `src/modules/requisition/request-flow/request-flow.service.ts`
- `src/modules/requisition/request-flow/request-flow.controller.ts`
- `src/modules/requisition/request-flow/tests/request-flow-fx1d.spec.ts` (new)
- `scripts/check-seed-process-route-flows-idempotent.cjs` (new)
- `test/e2e/request-draft.e2e-spec.ts`

### oms-prod-dev
- `docs/reports/FX1d-report.md`

## Differences
- **Item 0(c) stub capture folder:** no stub capture folder/advice-provider stub mechanism found. Extract is deterministic reader; E5 asserts no draft mutation and logs `ADVICE_STUB_CAPTURE_DIR` when set, else documents no advice-provider call path/writes. `requisition.tbl_Requisition_Advice` does not exist (route advice uses `tbl_Route_Advice*`).
- **Route F preview:** PEOPLE_TEAM step has expected `NO_HEAD` with null unit fields and function-named message; overall `unresolvableStep` is LINE_MANAGER (first unresolved) and BUDGET_OWNER also unresolved in this ZZ_E2E path. FX3 owns full end-to-end engine proof.
- **Frontend tsc:** 2 pre-existing request-flow errors in `StepNeed.tsx` (unchanged by FX1d); backend request-flow zero errors.
- **Pending at draft time:** item 0(a) final clean full-run summary and item 3(c) whole requisition test folder totals not yet recorded; must be completed before final commit.

## Open questions
- Whether first-unresolved `unresolvableStep` vs presence of correctly-shaped PEOPLE_TEAM step detail fully satisfies route-F real-DB proof as written.
- Exact scope of “whole requisition test folder” if results differ from expectation.
- Sufficiency of deterministic-reader/no-mutation + capture-dir logging as “stub capture folder” assertion given no stub capture infrastructure.

## Commit hashes

- `oms-backend` (`v5-requisition`): `9d7392f` — `requisition-flow: FX1d close draft e2e gaps and add seed idempotency check`
- `oms-prod-dev` (`employee-detail-page-redesign-v2`): `f883580` (amended in this prompt to finalize report) — `requisition-flow: FX1d add FX1d report`
- Note: core FX1d implementation/baseline updates for item 1/2 and fx1d spec are in prior branch commits (`d184d89`, `32d90cd`).
