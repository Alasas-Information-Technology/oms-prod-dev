# Identity audit

2026-11-06. Live SQL Server using the backend checkout’s configured runtime credentials. Source references are relative to the frontend repository root. SQL evidence is a point-in-time observation.

## 1. Runbook Part A

Executed the SQL fences in [Part A](IDENTITY-LINK-AND-CLEANUP-RUNBOOK.md#part-a-look-read-only-changes-nothing), lines 29–286, using the MSSQL batch API. A6 uses a connection-local temp table.

### A1 (31–40) — 133 tables

| schema | table | row_count |
| --- | --- | --- |
| approval | tbl_Events | 279 |
| approval | tbl_Instance_Steps | 512 |
| approval | tbl_Instances | 72 |
| approval | tbl_Outbox | 6 |
| approval | tbl_Process_Bindings | 3 |
| approval | tbl_Process_Definitions | 3 |
| approval | tbl_Process_Versions | 4 |
| approval | tbl_Step_Definitions | 18 |
| approval | tbl_Subject_Types | 5 |
| approval | tbl_Tasks | 362 |
| audit | ApiCallLog_Auth | 0 |
| audit | ApiCallLog_Business | 0 |
| audit | ApiCallLog_Org | 0 |
| audit | Devices | 0 |
| audit | Sessions | 0 |
| auth | tbl_Delegation_Permissions | 0 |
| auth | tbl_Delegations | 1 |
| auth | tbl_Failed_Login_Attempts | 113 |
| auth | tbl_Local_Credentials | 39 |
| auth | tbl_Login_History | 1481 |
| auth | tbl_Login_Sessions | 817 |
| auth | tbl_Logout_History | 148 |
| auth | tbl_Org_Unit_Change_Log | 0 |
| auth | tbl_Password_History | 8 |
| auth | tbl_Rate_Limit_Events | 302 |
| auth | tbl_Security_Events | 13129 |
| auth | tbl_Security_Settings | 16 |
| auth | tbl_User_Invitations | 10 |
| auth | tbl_User_Org_Unit_Assignment | 91 |
| auth | tbl_User_Permission_Overrides | 0 |
| auth | tbl_User_Roles | 79 |
| auth | tbl_Users | 68 |
| budget | tbl_Budget_Balance | 0 |
| budget | tbl_Budget_Lines | 1 |
| budget | tbl_Budget_Revision | 0 |
| budget | tbl_Budget_Transactions | 0 |
| employee | tbl_Employee | 139 |
| employee | tbl_Employee_Additional_Info | 0 |
| employee | tbl_Employee_Address | 147 |
| employee | tbl_Employee_Approval_Right | 0 |
| employee | tbl_Employee_Assignment | 151 |
| employee | tbl_Employee_Audit_Log | 477 |
| employee | tbl_Employee_Award | 0 |
| employee | tbl_Employee_Benefit | 0 |
| employee | tbl_Employee_Contact | 80 |
| employee | tbl_Employee_Core | 140 |
| employee | tbl_Employee_Disciplinary | 0 |
| employee | tbl_Employee_Document | 85 |
| employee | tbl_Employee_Emergency_Contact | 1 |
| employee | tbl_Employee_Experience | 1 |
| employee | tbl_Employee_Family | 1 |
| employee | tbl_Employee_Family_Sponsorship | 0 |
| employee | tbl_Employee_File | 120 |
| employee | tbl_Employee_File_Event | 427 |
| employee | tbl_Employee_File_Staging | 201 |
| employee | tbl_Employee_File_Variant | 18 |
| employee | tbl_Employee_Language | 2 |
| employee | tbl_Employee_Personal | 81 |
| employee | tbl_Employee_Qualification | 1 |
| employee | tbl_Employee_Religious_Leave | 0 |
| employee | tbl_Employee_Section_Progress | 1 |
| employee | tbl_Employee_Skill | 1 |
| employee | tbl_Employee_Tenancy | 0 |
| employee | tbl_Employee_Version | 188 |
| employee | tbl_Employee_Version_Change | 547 |
| grade | tbl_Grade_Benifit | 81 |
| leave | tbl_Employee_Leave_Enrollment | 12 |
| leave | tbl_Employee_Work_Schedule | 9 |
| leave | tbl_Holiday_Calendar | 1 |
| leave | tbl_Holiday_Calendar_Day | 3 |
| leave | tbl_Leave_Accrual_Run | 0 |
| leave | tbl_Leave_Approval_History | 0 |
| leave | tbl_Leave_Audit_Log | 0 |
| leave | tbl_Leave_Balance_Ledger | 16 |
| leave | tbl_Leave_Balance_Snapshot | 7 |
| leave | tbl_Leave_Payroll_Integration | 0 |
| leave | tbl_Leave_Plan | 4 |
| leave | tbl_Leave_Plan_Eligibility | 0 |
| leave | tbl_Leave_Request | 2 |
| leave | tbl_Leave_Request_Day | 0 |
| leave | tbl_Work_Schedule | 1 |
| leave | tbl_Work_Schedule_Day | 7 |
| masters | tbl_Banks | 0 |
| masters | tbl_Benefit | 0 |
| masters | tbl_Budget_Categories | 4 |
| masters | tbl_Budget_Period | 3 |
| masters | tbl_Data_Access_Policies | 3 |
| masters | tbl_Data_Access_Rules | 0 |
| masters | tbl_Dependency_Tier | 0 |
| masters | tbl_Deployment_Model | 6 |
| masters | tbl_Designation | 11 |
| masters | tbl_Employee_Document_Type | 16 |
| masters | tbl_Field_Visibility_Rules | 1 |
| masters | tbl_Fiscal_Year | 2 |
| masters | tbl_Grade_Category | 5 |
| masters | tbl_Grades | 28 |
| masters | tbl_Leave_Type | 5 |
| masters | tbl_LeaveTypes | 0 |
| masters | tbl_Org_Unit | 159 |
| masters | tbl_Org_Unit_Manager | 30 |
| masters | tbl_Org_Unit_Types | 11 |
| masters | tbl_Permission_Conditions | 0 |
| masters | tbl_Permissions | 106 |
| masters | tbl_Role_Hierarchy | 0 |
| masters | tbl_Role_Permission_Conditions | 0 |
| masters | tbl_Role_Permissions | 91 |
| masters | tbl_Roles | 12 |
| masters | tbl_User_Types | 4 |
| masters | tbl_Visibility_Policies | 1 |
| masters | tbl_Visibility_Types | 3 |
| masters | tbl_Workflow_Permission_Matrix | 11 |
| masters | tbl_Workflow_States | 19 |
| notification | tbl_Notifications | 1115 |
| onboarding | CandidateAccessTokens | 0 |
| requisition | tbl_Requisition_Amendments | 0 |
| requisition | tbl_Requisition_Approvals | 14 |
| requisition | tbl_Requisition_Budget_Allocations | 0 |
| requisition | tbl_Requisition_Documents | 0 |
| requisition | tbl_Requisition_Line_Grades | 40 |
| requisition | tbl_Requisition_Lines | 71 |
| requisition | tbl_Requisition_Members | 0 |
| requisition | tbl_Requisition_Number_Sequence | 1 |
| requisition | tbl_Requisition_Positions | 14 |
| requisition | tbl_Requisition_Settings | 11 |
| requisition | tbl_Requisitions | 110 |
| sourcing | tbl_Candidates | 0 |
| sourcing | tbl_Contracts | 0 |
| sourcing | tbl_Position_Vendors | 0 |
| vendor | tbl_Deployment_Models | 0 |
| vendor | tbl_Grade_Benefits | 0 |
| vendor | tbl_Job_Grades | 0 |
| vendor | tbl_Vendor_Service_Charges | 0 |
| vendor | tbl_Vendors | 0 |

### A2 (42–74) — 49 triggers

| schema | table | trigger_name | is_disabled | is_instead_of_trigger |
| --- | --- | --- | --- | --- |
| employee | tbl_Employee_Additional_Info | TR_tbl_Employee_Additional_Info_GuardUpdate | false | false |
| employee | tbl_Employee_Additional_Info | TR_tbl_Employee_Additional_Info_PreventDelete | false | true |
| employee | tbl_Employee_Address | TR_tbl_Employee_Address_GuardUpdate | false | false |
| employee | tbl_Employee_Address | TR_tbl_Employee_Address_PreventDelete | false | true |
| employee | tbl_Employee_Approval_Right | TR_tbl_Employee_Approval_Right_GuardUpdate | false | false |
| employee | tbl_Employee_Approval_Right | TR_tbl_Employee_Approval_Right_PreventDelete | false | true |
| employee | tbl_Employee_Assignment | TR_tbl_Employee_Assignment_GuardUpdate | false | false |
| employee | tbl_Employee_Assignment | TR_tbl_Employee_Assignment_PreventDelete | false | true |
| employee | tbl_Employee_Audit_Log | TR_tbl_Employee_Audit_Log_PreventDelete | false | true |
| employee | tbl_Employee_Audit_Log | TR_tbl_Employee_Audit_Log_PreventUpdate | false | true |
| employee | tbl_Employee_Award | TR_tbl_Employee_Award_GuardUpdate | false | false |
| employee | tbl_Employee_Award | TR_tbl_Employee_Award_PreventDelete | false | true |
| employee | tbl_Employee_Benefit | TR_tbl_Employee_Benefit_GuardUpdate | false | false |
| employee | tbl_Employee_Benefit | TR_tbl_Employee_Benefit_PreventDelete | false | true |
| employee | tbl_Employee_Contact | TR_tbl_Employee_Contact_GuardUpdate | false | false |
| employee | tbl_Employee_Contact | TR_tbl_Employee_Contact_PreventDelete | false | true |
| employee | tbl_Employee_Core | TR_tbl_Employee_Core_GuardUpdate | false | false |
| employee | tbl_Employee_Core | TR_tbl_Employee_Core_PreventDelete | false | true |
| employee | tbl_Employee_Disciplinary | TR_tbl_Employee_Disciplinary_GuardUpdate | false | false |
| employee | tbl_Employee_Disciplinary | TR_tbl_Employee_Disciplinary_PreventDelete | false | true |
| employee | tbl_Employee_Document | TR_tbl_Employee_Document_GuardUpdate | false | false |
| employee | tbl_Employee_Document | TR_tbl_Employee_Document_PreventDelete | false | true |
| employee | tbl_Employee_Emergency_Contact | TR_tbl_Employee_Emergency_Contact_GuardUpdate | false | false |
| employee | tbl_Employee_Emergency_Contact | TR_tbl_Employee_Emergency_Contact_PreventDelete | false | true |
| employee | tbl_Employee_Experience | TR_tbl_Employee_Experience_GuardUpdate | false | false |
| employee | tbl_Employee_Experience | TR_tbl_Employee_Experience_PreventDelete | false | true |
| employee | tbl_Employee_Family | TR_tbl_Employee_Family_GuardUpdate | false | false |
| employee | tbl_Employee_Family | TR_tbl_Employee_Family_PreventDelete | false | true |
| employee | tbl_Employee_Family_Sponsorship | TR_tbl_Employee_Family_Sponsorship_GuardUpdate | false | false |
| employee | tbl_Employee_Family_Sponsorship | TR_tbl_Employee_Family_Sponsorship_PreventDelete | false | true |
| employee | tbl_Employee_File | TR_tbl_Employee_File_GuardUpdate | false | false |
| employee | tbl_Employee_File | TR_tbl_Employee_File_PreventDelete | false | true |
| employee | tbl_Employee_File_Event | TR_tbl_Employee_File_Event_PreventUpdateDelete | false | true |
| employee | tbl_Employee_Language | TR_tbl_Employee_Language_GuardUpdate | false | false |
| employee | tbl_Employee_Language | TR_tbl_Employee_Language_PreventDelete | false | true |
| employee | tbl_Employee_Personal | TR_tbl_Employee_Personal_GuardUpdate | false | false |
| employee | tbl_Employee_Personal | TR_tbl_Employee_Personal_PreventDelete | false | true |
| employee | tbl_Employee_Qualification | TR_tbl_Employee_Qualification_GuardUpdate | false | false |
| employee | tbl_Employee_Qualification | TR_tbl_Employee_Qualification_PreventDelete | false | true |
| employee | tbl_Employee_Religious_Leave | TR_tbl_Employee_Religious_Leave_GuardUpdate | false | false |
| employee | tbl_Employee_Religious_Leave | TR_tbl_Employee_Religious_Leave_PreventDelete | false | true |
| employee | tbl_Employee_Skill | TR_tbl_Employee_Skill_GuardUpdate | false | false |
| employee | tbl_Employee_Skill | TR_tbl_Employee_Skill_PreventDelete | false | true |
| employee | tbl_Employee_Tenancy | TR_tbl_Employee_Tenancy_GuardUpdate | false | false |
| employee | tbl_Employee_Tenancy | TR_tbl_Employee_Tenancy_PreventDelete | false | true |
| employee | tbl_Employee_Version | TR_tbl_Employee_Version_PreventDelete | false | true |
| employee | tbl_Employee_Version | TR_tbl_Employee_Version_PreventUpdate | false | true |
| employee | tbl_Employee_Version_Change | TR_tbl_Employee_Version_Change_PreventDelete | false | true |
| employee | tbl_Employee_Version_Change | TR_tbl_Employee_Version_Change_PreventUpdate | false | true |

#### Temporal catalog

0 rows.

#### Unique indexes

| table_name | index_name | is_unique | has_filter | filter_definition | key_columns |
| --- | --- | --- | --- | --- | --- |
| auth.tbl_Local_Credentials | PK_LocalCredentials | true | false | — | credential_id |
| auth.tbl_User_Org_Unit_Assignment | PK_tbl_User_Org_Unit_Assignment | true | false | — | user_org_unit_assignment_id |
| auth.tbl_User_Roles | PK__UserRole__3D978A558ADA2309 | true | false | — | user_role_id |
| auth.tbl_Users | PK_Users | true | false | — | user_id |
| auth.tbl_Users | UX_Users_Email | true | false | — | Email |
| auth.tbl_Users | UX_Users_Username | true | false | — | Username |
| employee.tbl_Employee | PK_tbl_Employee | true | false | — | employee_id |
| employee.tbl_Employee | UQ_tbl_Employee_Code | true | false | — | employee_code |
| employee.tbl_Employee_Assignment | PK_tbl_Employee_Assignment | true | false | — | assignment_id |
| employee.tbl_Employee_Assignment | UX_tbl_Employee_Assignment_OpenItem | true | true | ([effective_to] IS NULL AND [superseded_version] IS NULL) | employee_id, item_key |
| masters.tbl_Org_Unit | PK_tbl_Org_Unit | true | false | — | org_unit_id |
| masters.tbl_Org_Unit | UQ_tbl_Org_Unit_code | true | false | — | org_code |
| masters.tbl_Org_Unit_Manager | PK_tbl_Org_Unit_Manager | true | false | — | org_unit_manager_id |

### A3 (76–88) — 69 incoming foreign key column mappings

| child_table | child_column | parent_table | on_delete | is_disabled | is_not_trusted |
| --- | --- | --- | --- | --- | --- |
| auth.tbl_Delegations | from_user_id | auth.tbl_Users | NO_ACTION | false | false |
| auth.tbl_Delegations | from_user_id | auth.tbl_Users | NO_ACTION | false | false |
| auth.tbl_Delegations | to_user_id | auth.tbl_Users | NO_ACTION | false | false |
| auth.tbl_Delegations | to_user_id | auth.tbl_Users | NO_ACTION | false | false |
| auth.tbl_Failed_Login_Attempts | user_id | auth.tbl_Users | NO_ACTION | false | false |
| auth.tbl_Local_Credentials | user_id | auth.tbl_Users | NO_ACTION | false | false |
| auth.tbl_Login_History | user_id | auth.tbl_Users | NO_ACTION | false | false |
| auth.tbl_Login_Sessions | user_id | auth.tbl_Users | NO_ACTION | false | false |
| auth.tbl_Password_History | user_id | auth.tbl_Users | NO_ACTION | false | false |
| auth.tbl_User_Invitations | user_id | auth.tbl_Users | NO_ACTION | false | false |
| auth.tbl_User_Org_Unit_Assignment | user_id | auth.tbl_Users | NO_ACTION | false | false |
| auth.tbl_User_Permission_Overrides | approved_by | auth.tbl_Users | NO_ACTION | false | false |
| auth.tbl_User_Permission_Overrides | user_id | auth.tbl_Users | NO_ACTION | false | false |
| budget.tbl_Budget_Lines | owner_user_id | auth.tbl_Users | NO_ACTION | false | false |
| budget.tbl_Budget_Revision | approved_by | auth.tbl_Users | NO_ACTION | false | false |
| budget.tbl_Budget_Transactions | approved_by | auth.tbl_Users | NO_ACTION | false | false |
| leave.tbl_Leave_Approval_History | approver_user_id | auth.tbl_Users | NO_ACTION | false | false |
| leave.tbl_Leave_Request | submitted_by_user_id | auth.tbl_Users | NO_ACTION | false | false |
| masters.tbl_Org_Unit_Manager | user_id | auth.tbl_Users | NO_ACTION | false | false |
| requisition.tbl_Requisition_Amendments | decided_by | auth.tbl_Users | NO_ACTION | false | false |
| requisition.tbl_Requisition_Amendments | requested_by | auth.tbl_Users | NO_ACTION | false | false |
| requisition.tbl_Requisition_Approvals | approver_user_id | auth.tbl_Users | NO_ACTION | false | false |
| requisition.tbl_Requisition_Approvals | decided_by_user_id | auth.tbl_Users | NO_ACTION | false | false |
| requisition.tbl_Requisition_Members | user_id | auth.tbl_Users | NO_ACTION | false | false |
| requisition.tbl_Requisitions | requestor_user_id | auth.tbl_Users | NO_ACTION | false | false |
| vendor.tbl_Vendors | coordinator_user_id | auth.tbl_Users | NO_ACTION | false | false |
| employee.tbl_Employee_Additional_Info | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Address | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Approval_Right | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Assignment | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Assignment | reporting_manager_employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Audit_Log | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Award | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Benefit | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Contact | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Core | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Disciplinary | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Document | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Emergency_Contact | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Experience | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Family | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Family_Sponsorship | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_File | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Language | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Personal | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Qualification | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Religious_Leave | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Section_Progress | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Skill | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Tenancy | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| employee.tbl_Employee_Version | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| leave.tbl_Employee_Leave_Enrollment | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| leave.tbl_Employee_Work_Schedule | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| leave.tbl_Leave_Audit_Log | employee_id | employee.tbl_Employee | NO_ACTION | false | false |
| auth.tbl_Org_Unit_Change_Log | org_unit_id | masters.tbl_Org_Unit | NO_ACTION | false | false |
| auth.tbl_User_Org_Unit_Assignment | org_unit_id | masters.tbl_Org_Unit | NO_ACTION | false | false |
| auth.tbl_User_Roles | org_unit_id | masters.tbl_Org_Unit | NO_ACTION | false | false |
| auth.tbl_Users | org_unit_id | masters.tbl_Org_Unit | NO_ACTION | false | false |
| budget.tbl_Budget_Lines | org_unit_id | masters.tbl_Org_Unit | NO_ACTION | false | true |
| employee.tbl_Employee_Assignment | org_unit_id | masters.tbl_Org_Unit | NO_ACTION | false | false |
| leave.tbl_Leave_Plan_Eligibility | org_unit_id | masters.tbl_Org_Unit | NO_ACTION | false | false |
| masters.tbl_Org_Unit | parent_id | masters.tbl_Org_Unit | NO_ACTION | false | false |
| masters.tbl_Org_Unit_Manager | org_unit_id | masters.tbl_Org_Unit | NO_ACTION | false | false |
| requisition.tbl_Requisitions | org_unit_id | masters.tbl_Org_Unit | NO_ACTION | false | false |
| auth.tbl_Users | vendor_id | vendor.tbl_Vendors | NO_ACTION | false | false |
| employee.tbl_Employee_Assignment | vendor_id | vendor.tbl_Vendors | NO_ACTION | false | false |
| leave.tbl_Leave_Plan_Eligibility | vendor_id | vendor.tbl_Vendors | NO_ACTION | false | false |
| sourcing.tbl_Position_Vendors | vendor_id | vendor.tbl_Vendors | NO_ACTION | false | false |
| vendor.tbl_Vendor_Service_Charges | vendor_id | vendor.tbl_Vendors | NO_ACTION | false | false |

### A4 (90–105) — Account mix

| UserType | is_active | has_vendor | has_employee_ref | hash_in_users | hash_in_credentials | users |
| --- | --- | --- | --- | --- | --- | --- |
| INTERNAL | true | 0 | 0 | 0 | 1 | 15 |
| INTERNAL | true | 0 | 0 | 1 | 1 | 13 |
| INTERNAL | true | 0 | 1 | 0 | 0 | 25 |
| INTERNAL | true | 0 | 1 | 0 | 1 | 10 |
| INTERNAL | false | 0 | 1 | 0 | 0 | 2 |
| VENDOR | true | 0 | 0 | 0 | 1 | 1 |
| VENDOR | true | 0 | 1 | 0 | 0 | 2 |

### A5, A7, A8 (107–124, 160–190)

68 users, 139 employees, 0 vendors. Raw results are in evidence/identity/private/A5.json, A7.json and A8.json.

### A6 (126–158) — Organization tree

CHAIRMAN exists as an active root. The database also has active DAFZA, ZZ_E2E_ORG and ZZ_LV_ORG roots and inactive DCC, DIEZ and DSOA roots. The designation of CHAIRMAN as the live root comes from the spec (line 708). Unreachable units under the A6 depth limit: 0. The counts are direct per node. The head count is all active manager rows and the employee count is current assignment rows.

| org_code | unit_type | is_active | employees | users | unit_heads | requisitions | budget_lines |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CHAIRMAN | CHAIR | true | 0 | 0 | 0 | 0 | 0 |
| ↳ EXEC_CHAIRMAN | EXEC_CHAIR | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳ CORP_MARKETING_OFFICE | EXEC_CHAIR | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳ DAFZ | BU_SECTOR | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DAFZ_CUSTOMER_CARE | DEPARTMENT | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DAFZ_CUST_EXCELLENCE | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DAFZ_CUST_LOYALTY | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DAFZ_CUST_SERVICE | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DAFZ_LEASING_LICENSING | DEPARTMENT | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DAFZ_AML_SUPPORT | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DAFZ_CUST_EMP_REL | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DAFZ_GOV_REL | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DAFZ_INSPECTION | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DAFZ_LEASING | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DAFZ_LICENSING | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DAFZ_MARKETING_GROWTH | DEPARTMENT | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DAFZ_BRAND_EVENTS | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DAFZ_BUS_GROWTH | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DAFZ_SALES_ACCOUNTS | DEPARTMENT | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DAFZ_ACCOUNT_ASIA | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DAFZ_ACCOUNT_EUROPE | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DAFZ_BUS_SUPPORT | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DAFZ_LEAD_MGMT | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DAFZ_SHARED_SERVICES | DEPARTMENT | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DAFZ_ACCOUNTING | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DAFZ_AR_COLLECTIONS | SECTION | true | 1 | 2 | 0 | 0 | 0 |
| ↳↳↳↳ DAFZ_DISPUTES | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳ DIGITAL | BU_SECTOR | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DIG_ENTERPRISE | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DIG_FUTURE_TECH | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DIG_GOVERNANCE | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DIG_INFRA_OPS | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DIG_PLANNING | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳ DSO | BU_SECTOR | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DSO_BUS_DEV_ACCT | DEPARTMENT | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DSO_ACCOUNT_COMM | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DSO_ACCOUNT_COMMUNITY | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DSO_BUS_DEV | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DSO_BUS_SUPPORT | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DSO_CLIENT_COMMUNITY | DEPARTMENT | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DSO_CLIENT_REL | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DSO_COMMUNITY_ENG | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DSO_COMMERCIAL | DEPARTMENT | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DSO_AML_SUPPORT | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DSO_GOV_SERVICES | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DSO_INSPECTION | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DSO_LEASING | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DSO_LICENSING | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DSO_MARKETING_EVENTS | DEPARTMENT | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DSO_EVENTS | SECTION | true | 1 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DSO_MARKETING | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DSO_SHARED_SERVICES | DEPARTMENT | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DSO_ACCOUNTING | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DSO_AR_COLLECTIONS | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ DSO_DISPUTES | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳ ENG_SUSTAINABILITY | BU_SECTOR | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ CONSTRUCTION_PROJECTS | DEPARTMENT | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ CONST_CONSTRUCTION | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ CONST_INFRA_ENG | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ CONST_PROJECTS_CONTRACTS | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ PLANNING_DESIGN | DEPARTMENT | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ PLAN_HSE | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ PLAN_INTERIOR | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ PLAN_MEP | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ PLAN_PROJECT_DESIGN | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ PROPERTY_MGMT | DEPARTMENT | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ PROP_FACILITY | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ PROP_SECURITY | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳ FINANCE | BU_SECTOR | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ CORP_FIN_TREASURY | DEPARTMENT | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ FIN_CAPITAL | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ FIN_PLANNING | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ FIN_TREASURY | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ FIN_MGMT | DEPARTMENT | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ FIN_BUDGET_SUPPORT | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ FIN_OPERATIONS | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ FIN_REPORTING | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳ INVEST_PARTNERSHIP | EXEC_CHAIR | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳ PEOPLE_STRATEGY | BU_SECTOR | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ HR | DEPARTMENT | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ HR_REMUNERATION | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ HR_TALENT_ACQ | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ HR_TALENT_DEV | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ PROC_ADMIN | DEPARTMENT | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ PROC_ADMIN_SERVICES | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ PROC_PURCHASING | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ PROC_TENDERS | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ STRATEGY_ORG_TRANS | DEPARTMENT | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ STRAT_BI_ANALYTICS | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ STRAT_GROWTH | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳↳ STRAT_ORG_DESIGN | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| DAFZA | ORGANIZATION | true | 0 | 38 | 1 | 28 | 1 |
| ↳ DAFZA_VP_COMM | VP | true | 0 | 0 | 1 | 0 | 0 |
| ↳ DAFZA_VP_CORP | VP | true | 0 | 0 | 1 | 0 | 0 |
| ↳ DAFZA_VP_FIN_HR | VP | true | 0 | 0 | 1 | 0 | 0 |
| ↳↳ DAFZA_FIN | DEPARTMENTss | true | 0 | 0 | 1 | 0 | 0 |
| ↳↳↳ DAFZA_SEC_PLAN | SECTIONss | true | 0 | 0 | 1 | 0 | 0 |
| ↳↳ DAFZA_HR | DEPARTMENTss | true | 0 | 0 | 1 | 0 | 0 |
| ↳↳↳ DAFZA_SEC_REC | SECTIONss | true | 0 | 0 | 1 | 49 | 0 |
| ↳↳↳ DAFZA_SEC_TAL | SECTIONss | true | 0 | 0 | 0 | 0 | 0 |
| ↳ DAFZA_VP_OPS | VP | true | 0 | 0 | 1 | 0 | 0 |
| ↳↳ DAFZA_OPS | DEPARTMENTss | true | 0 | 0 | 1 | 0 | 0 |
| ↳↳↳ DAFZA_SEC_PROP | SECTIONss | true | 0 | 0 | 1 | 0 | 0 |
| ↳↳ DAFZA_PROC | DEPARTMENTss | true | 0 | 0 | 1 | 0 | 0 |
| ↳↳↳ DAFZA_SEC_CARGO | SECTIONss | true | 0 | 0 | 1 | 0 | 0 |
| ↳ DAFZA_VP_TECH | VP | true | 0 | 0 | 1 | 0 | 0 |
| ↳↳ DAFZA_DATA | DEPARTMENTss | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳ DAFZA_IT_SEC | DEPARTMENTss | true | 0 | 0 | 1 | 0 | 0 |
| ↳↳↳ DAFZA_SEC_SECOPS | SECTIONss | true | 0 | 1 | 1 | 4 | 0 |
| DCC | ORGANIZATION | false | 0 | 0 | 1 | 0 | 0 |
| ↳ DCC_VP_COMM | VP | false | 0 | 0 | 0 | 0 | 0 |
| ↳ DCC_VP_CORP | VP | false | 0 | 0 | 0 | 0 | 0 |
| ↳ DCC_VP_FIN_HR | VP | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳ DCC_FIN | DEPARTMENTss | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DCC_SEC_PLAN | SECTIONss | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳ DCC_HR | DEPARTMENTss | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DCC_SEC_REC | SECTIONss | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DCC_SEC_TAL | SECTIONss | false | 0 | 0 | 0 | 0 | 0 |
| ↳ DCC_VP_OPS | VP | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳ DCC_OPS | DEPARTMENTss | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DCC_SEC_PROP | SECTIONss | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳ DCC_PROC | DEPARTMENTss | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DCC_SEC_CARGO | SECTIONss | false | 0 | 0 | 0 | 0 | 0 |
| ↳ DCC_VP_TECH | VP | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳ DCC_DATA | DEPARTMENTss | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳ DCC_IT_SEC | DEPARTMENTss | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DCC_SEC_SECOPS | SECTIONss | false | 0 | 0 | 0 | 0 | 0 |
| DIEZ | ORGANIZATION | false | 0 | 0 | 0 | 0 | 0 |
| DSOA | ORGANIZATION | false | 0 | 0 | 1 | 0 | 0 |
| ↳ DSOA_VP_COMM | VP | false | 0 | 0 | 0 | 0 | 0 |
| ↳ DSOA_VP_CORP | VP | false | 0 | 0 | 0 | 0 | 0 |
| ↳ DSOA_VP_FIN_HR | VP | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳ DSOA_FIN | DEPARTMENTss | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DSOA_SEC_PLAN | SECTIONss | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳ DSOA_HR | DEPARTMENTss | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DSOA_SEC_REC | SECTIONss | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DSOA_SEC_TAL | SECTIONss | false | 0 | 0 | 0 | 0 | 0 |
| ↳ DSOA_VP_OPS | VP | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳ DSOA_OPS | DEPARTMENTss | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DSOA_SEC_PROP | SECTIONss | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳ DSOA_PROC | DEPARTMENTss | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DSOA_SEC_CARGO | SECTIONss | false | 0 | 0 | 0 | 0 | 0 |
| ↳ DSOA_VP_TECH | VP | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳ DSOA_DATA | DEPARTMENTss | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳ DSOA_IT_SEC | DEPARTMENTss | false | 0 | 0 | 0 | 0 | 0 |
| ↳↳↳ DSOA_SEC_SECOPS | SECTIONss | false | 0 | 0 | 0 | 0 | 0 |
| ZZ_E2E_ORG | CHAIR | true | 0 | 2 | 1 | 0 | 0 |
| ↳ ZZ_E2E_BU | BU_SECTOR | true | 0 | 1 | 1 | 0 | 0 |
| ↳↳ ZZ_E2E_DEPT_IT | DEPARTMENT | true | 0 | 3 | 1 | 1 | 0 |
| ↳↳↳ ZZ_E2E_SEC_DIGI | SECTION | true | 123 | 8 | 1 | 27 | 0 |
| ↳↳↳ ZZ_E2E_SEC_NOHEAD | SECTION | true | 0 | 0 | 0 | 0 | 0 |
| ↳↳ ZZ_E2E_DEPT_OTHER | DEPARTMENT | true | 3 | 1 | 1 | 0 | 0 |
| ↳↳ ZZ_E2E_HR | DEPARTMENT | true | 3 | 1 | 1 | 0 | 0 |
| ↳ ZZ_E2E_BU_DUAL | BU_SECTOR | true | 0 | 1 | 1 | 0 | 0 |
| ↳↳ ZZ_E2E_DEPT_DUAL | DEPARTMENT | true | 0 | 1 | 1 | 1 | 0 |
| ZZ_LV_ORG | ORGANIZATION | true | 12 | 0 | 1 | 0 | 0 |
| ↳ ZZ_LV_DEPT | DEPARTMENT | true | 2 | 0 | 1 | 0 | 0 |
| ↳↳ ZZ_LV_SEC | SECTION | true | 3 | 0 | 1 | 0 | 0 |
| ↳ ZZ_LV_HR | DEPARTMENT | true | 2 | 0 | 1 | 0 | 0 |

### A9 (192–283) — Health counts

| check_code | n |
| --- | --- |
| ACCOUNT_WITHOUT_ANY_PASSWORD | 29 |
| APPROVAL_TASK_FOR_MISSING_USER | 0 |
| CURRENT_ASSIGNMENT_WITHOUT_ORG_UNIT | 1 |
| DUPLICATE_CURRENT_WORK_EMAIL | 1 |
| DUPLICATE_EMAIL | 0 |
| DUPLICATE_USERNAME | 0 |
| EMPLOYEE_STATUS_DIFFERS_FROM_CORE_COPY | 109 |
| EMPLOYEE_WITH_TWO_CURRENT_ASSIGNMENTS | 51 |
| EMPLOYEE_WITHOUT_ACCOUNT | 128 |
| EMPLOYEE_WITHOUT_CURRENT_ASSIGNMENT | 40 |
| EMPLOYEE_WITHOUT_WORK_EMAIL | 60 |
| INTERNAL_USER_WITH_VENDOR | 0 |
| OPEN_APPROVAL_TASK_FOR_DISABLED_USER | 0 |
| PASSWORD_IN_TWO_PLACES | 13 |
| PERSON_LOGIN_NAME_IS_NOT_EMAIL | 65 |
| TWO_USERS_SAME_EMPLOYEE_REF | 6 |
| UNIT_HEAD_USER_HAS_NO_EMPLOYEE_REF | 21 |
| UNIT_WITH_TWO_ACTIVE_HEADS | 0 |
| USER_ORG_DIFFERS_FROM_EMPLOYEE_ORG | 0 |
| USER_REF_POINTS_AT_NOTHING | 31 |
| USER_ROLE_DUPLICATE_ACTIVE | 5 |
| USER_ROLE_WITHOUT_ROLE | 0 |
| USER_ROLE_WITHOUT_USER | 0 |
| VENDOR_USER_WITHOUT_VENDOR | 3 |

## 2. Database login

Configured runtime connection: [configuration.ts](../../oms-backend/src/config/configuration.ts), lines 9–17. Catalog checks returned the following. ALTER on a target table permits disabling its DML triggers. No ALTER or DISABLE statement was issued. The running process environment was not independently verified.

| sysadmin | db_owner | users_alter | employee_alter |
| --- | --- | --- | --- |
| 0 | 1 | 1 | 1 |

| role_code |
| --- |
| public |
| db_owner |
| db_accessadmin |
| db_securityadmin |
| db_ddladmin |
| db_backupoperator |
| db_datareader |
| db_datawriter |

| alterable_tables |
| --- |
| 133 |

Separate migration principal: not found in the configured backend environment. Existing runners use the same DB variable names, e.g. `../oms-backend/scripts/run-hv1-migration.ts:6–15` and `../oms-backend/scripts/run-employee-documents-migration.ts:6–15`. Separate migration role and permissions: NOT PROVEN.

## Supplemental live counts

| code | n |
| --- | --- |
| SHARED_WORK_EMAIL | 1 |
| SIGN_IN_EMAIL_MATCH | 0 |
| ACTIVE_MISSING_WORK_EMAIL | 60 |

| code | n |
| --- | --- |
| EMPTY | 29 |
| GUID | 8 |
| OTHER_TEXT | 31 |

| org_unit_code | n |
| --- | --- |
| — | 1 |
| DEPARTMENT | 10 |
| ORGANIZATION | 12 |
| SECTION | 76 |

| users_hash | active_local | any_local | ad_object_ids |
| --- | --- | --- | --- |
| 13 | 39 | 39 | 8 |

| role_code | users | active_users_with_active_grant |
| --- | --- | --- |
| FINANCE | 2 | 2 |
| HOD | 7 | 7 |
| HR | 7 | 7 |
| HR_SPECIALIST | 1 | 1 |
| LINE_MANAGER | 6 | 6 |
| MAIN_INTERVIEWER | 2 | 2 |
| PANEL_INTERVIEWER | 1 | 1 |
| PROCUREMENT | 3 | 3 |
| REQUESTOR | 17 | 17 |
| SECTION_HEAD | 3 | 3 |
| SYSTEM_ADMIN | 5 | 5 |
| VENDOR | 2 | 2 |

Role counts above are distinct existing users per role. The active column requires an active user and active grant flag, irrespective of grant dates. Unit counts are distinct employees per unit type with a current nondeleted assignment. An employee can occur in multiple types. Missing work email uses D6 effective-active predicates and a current nondeleted contact. Shared email counts distinct normalized addresses shared by distinct employee IDs. Sign-in email match is normalized and independent of the legacy link.

## 3. Users writers

Backend paths below are relative to the repository root.

| Writer | Path and line | Columns |
| --- | --- | --- |
| `create`, called by user administration and employee invitation | `../oms-backend/src/modules/authorization/users/users.repository.ts:559`, `users.service.ts:119` in the same directory | user_id, employee_id, Username, Email, UserType, is_active, failed_login_count, ad_object_id, first_name, last_name, mobile_no, job_title, org_unit_id, vendor_id, created_at, updated_at |
| `update` | `../oms-backend/src/modules/authorization/users/users.repository.ts:606` | employee_id, Username, Email, UserType, first_name, last_name, mobile_no, job_title, org_unit_id, vendor_id, updated_at |
| `activate`, `deactivate`, `softDelete` | `../oms-backend/src/modules/authorization/users/users.repository.ts:647,661,675` | is_active, updated_at |
| `unlock`, `recordFailedLogin`, `resetFailedLoginCount` | `../oms-backend/src/modules/authorization/users/users.repository.ts:693,710,743` | failed_login_count, locked_until, updated_at |
| `recordFailedLogin`, `lockUser`, `resetFailedLogin` | `../oms-backend/src/modules/auth/core/auth-core.repository.ts:87,101,115` | failed_login_count, locked_until, last_login_at, updated_at |
| Vendor create, update, deactivate, bulk deactivate | `../oms-backend/src/modules/vendor-users/vendor-users.repository.ts:122,191,260,274` | See exact SQL inventory in appendix |
| User import | `../oms-backend/src/modules/user-import/user-import.service.ts:462` | See exact SQL inventory in appendix |
| `setLink` and unlink | `../oms-backend/src/modules/employees/directory/employee-user-link.service.ts:193,219,260` | employee_id, updated_at |
| Employee unit sync | `../oms-backend/src/modules/employees/directory/employee-effective-changes.service.ts:235–282` | org_unit_id and audit timestamp |
| Employee archive | `../oms-backend/src/modules/employees/history/change-set.service.ts:1187,1252` | is_active and audit timestamp |
| Seeds, migrations, fixtures and password script | Appendix | See exact SQL inventory |
| Demo persona | `app/api/demo/set-persona/route.ts:14` | No write. Returns 410. |
| Onboarding conversion | Search across both application repositories | User writer not found. Conversion coverage NOT PROVEN. |

## 4. Employee writers and reads

- Creation and edits flow through `../oms-backend/src/modules/employees/mutation/employee-mutation.service.ts:278,989` and `../oms-backend/src/modules/employees/history/change-set.service.ts:49,82,129,330`. The history registry at `../oms-backend/src/modules/employees/history/table-registry.ts:8,163,759` defines the dynamically written Core and Assignment columns. Header creation writes identity/version data. The change-set service also applies archive, rollback and reinstate at lines 693, 980, 1187 and 1342. Header version writes also occur in the photo and document paths listed in the appendix.
- The directory projects current Core names and status and current Assignment unit via `../oms-backend/src/modules/employees/directory/employee-visibility.sql.ts:35–73`. Employee link creation reads current Core names, Assignment unit, and Contact work email alongside header employee code and archive state in `../oms-backend/src/modules/employees/directory/employee-user-link.service.ts:51–79`. Archive is read from the header. A9 reports 109 joined rows disagreeing on status, end of service or active flag under its predicates. Appendix B adds a null-safe name/joining-date count. A9 uses a bit fallback of 2, which SQL Server converts to 1 in `ISNULL(bit, 2)`.
- Employee import and onboarding conversion entry-point coverage is NOT PROVEN.

## 5. Organization copies

- User create/update, import, seeds, scratch repair and effective transfer can write Users.org_unit_id. Link-with-invitation copies the current assignment unit at `../oms-backend/src/modules/employees/directory/employee-user-link.service.ts:164`. User profile and directory visibility read it at `../oms-backend/src/modules/authorization/users/users.repository.ts:26` and `../oms-backend/src/modules/employees/directory/employee-visibility.sql.ts:128`.
- Organization scope writers include `../oms-backend/src/modules/authorization/user-assignments/user-scopes.repository.ts:114,123,177` and `../oms-backend/src/modules/organization/org-units/user-org-unit-assignment.repository.ts:26,39`. Role scopes are written at `../oms-backend/src/modules/authorization/user-assignments/user-roles.repository.ts:166,213,227` and in the import and seed paths below. Directory authorization reads manager, role, user-unit assignment and user-header scope roots at `../oms-backend/src/modules/employees/directory/employee-visibility.sql.ts:82–131`. Effective-change recipient queries also read them at `../oms-backend/src/modules/employees/directory/employee-effective-changes.service.ts:74–118`.
- Assignment accepts orgUnitId through `../oms-backend/src/modules/employees/mutation/employee-mutation.maps.ts:28`. The current assignment is read during transfer sync at `../oms-backend/src/modules/employees/directory/employee-effective-changes.service.ts:235–243`. A9 shows 1 current assignment without a unit. `../oms-tables/employee/tbl_Employee_Assignment.sql:4–6` defines free-text business_unit_name, department_name and section_name. Appendix B gives population counts. Full value mapping remains unverified.

## 6. Login, refresh and session

- Login reads active Local_Credentials only, with bcrypt. Users.password_hash is present for 13 users, active Local_Credentials for 39, and both for 13. Disabled users are filtered at lookup. A future locked_until rejects login. Failures increment the counter and apply settings-driven threshold and duration. Success clears the lock and counter. See `../oms-backend/src/modules/auth/core/auth-core.repository.ts:54–126` and `../oms-backend/src/modules/auth/core/auth-core.service.ts:40–166`.
- Refresh validates refresh token and session state, rotates refresh credentials, then mints a token. No direct employment or locked_until check in `../oms-backend/src/modules/auth/core/auth-core.service.ts:374–535`. The disable lifecycle can revoke sessions. See `../oms-backend/src/modules/authorization/users/user-lifecycle.service.ts:61–125`. An end-of-service date passing is not checked in login or refresh. Request session check details are below.
- MFA challenge is not found in the login or refresh path. Rate-limit inventory and enforced MFA elsewhere are NOT PROVEN.

## 7. Legacy employee link and invitation

- Legacy reference census: 29 empty, 8 GUID-shaped, 0 matching employee code, 31 other text. A9 has 31 references pointing at nothing and 6 duplicate nonempty reference groups. Login includes employee_id in the response at `../oms-backend/src/modules/auth/core/auth-core.service.ts:365`. Employee linking and archive use employee code matching in `../oms-backend/src/modules/employees/directory/employee-user-link.service.ts:193–263` and `../oms-backend/src/modules/employees/history/change-set.service.ts:1252`.
- `createPortalUser` loads scoped employee data and defaults username to the work email’s local part, with a caller-supplied override. It calls user administration with an in-transaction hook. `setLink` validates account type, existing link and unit. Unlink clears the code reference. See `../oms-backend/src/modules/employees/directory/employee-user-link.service.ts:133–263`.
- User creation returns invitation token and expiry, and skips invitation generation when adObjectId is supplied. See `../oms-backend/src/modules/authorization/users/users.service.ts:191–275`. Automatic dev email delivery is NOT PROVEN.
- Lookup uses `TOP 1` on active users where `LOWER(Username)` or `LOWER(Email)` matches the submitted identifier. See `../oms-backend/src/modules/auth/core/auth-core.repository.ts:54–69`. Live normalized matches to work email: 0. Active employees missing work email: 60. Shared work email addresses: 1.

## 8. Roles

- Live role counts are in the supplemental tables. EMPLOYEE is absent. For runbook B2 the populated administrative role is `SYSTEM_ADMIN`. Scope checks recognize `SYSTEM_ADMIN`, `SUPER_ADMIN`, and `SUPERADMIN` in `../oms-backend/src/modules/authorization/users/user-validation.service.ts:561–620`. The last-active-admin lifecycle guard specifically checks `SYSTEM_ADMIN` at lines 275–309. Portal exceptions use a separate rule at `proxy.ts:71–75`.
- Assign/revoke paths: `../oms-backend/src/modules/authorization/user-assignments/user-roles.controller.ts:55` and `../oms-backend/src/modules/authorization/user-assignments/user-roles.service.ts:75–141,196–235,237–267`. Assignment rejects self-assignment and checks role, scope and temporal grant inputs. Direct revoke blocks self-revocation and calls the repository without a last-admin count at lines 196–214.

## 9. Approval engine

- Resolver dispatch: `../oms-backend/src/modules/approval/resolvers/resolver.registry.ts:89`. User, role, manager, org head and function head resolvers are in the same directory (`user.resolver.ts:28`, `role.resolver.ts:29`, `direct-manager.resolver.ts:24`, `org-head.resolver.ts:31`, `org-function-head.resolver.ts:31`). No active head at a located level yields UNRESOLVED. Distinguish that from a level missing structurally.
- Explicit reassignment uses `reassign` at `../oms-backend/src/modules/approval/engine/task.repository.ts:411`, marks the old task REASSIGNED and creates its replacement. Engine event write at `../oms-backend/src/modules/approval/engine/approval-engine.service.ts:933`. Automatic reassignment during disable/removal was not found in user lifecycle. A9 shows 0 missing-user tasks and 0 open disabled-user tasks. Delegate routing and all unavailable-user paths remain NOT PROVEN.

## 10. Plain person references

A3 is the verified set of FKs into the four audited parents. L10’s application writer cross-reference is partial. Approval instance/task/event, notification, audit, session history and file writers require the exhaustive cross-check against the catalog. See supplemental inventory below.

## 11. Next.js proxy

- `proxy.ts:18–36` explicit bypasses. Public/static group: /_next, /favicon.ico, /public, /app/dev (prefixes). Auth bootstrap: exact /api/auth/login, /api/auth/refresh, /api/auth/logout. Caller-controlled bypasses: presence of devBypass query, devBypass cookie or x-user-id header. Route bypasses: /app/approvals, /app/settings, /app/employees, /app/test-detail, /api/approval (prefixes). Source does not document individual reasons for those route exemptions. Matcher at lines 170–172. Expired JWT page navigation has a separate continuation branch at lines 124–135.
- Normal branch verifies JWT and uses its userType claim, defaulting to INTERNAL. Internal prefixes are /api/internal, /app and /api/organization. Vendor prefixes are /api/vendor and /vendor. Exceptions are username code admin or the SUPER_ADMIN/SUPERADMIN claims. See `proxy.ts:12–13,58–105`.
- Catch-all example `app/api/approval/[...path]/route.ts:12–57` encodes path segments and exports GET, POST, PATCH, PUT, DELETE. The common helper `lib/api/backend-proxy.ts:18–100` prefers the session cookie, accepts a Bearer header fallback, and forwards content-type, accept, idempotency-key, x-correlation-id and user-agent. It strips devBypass from the forwarded query and forwards the incoming method. Internal job key headers are absent from this allow-list. Per-forwarder path and method inventory follows below.
- A browser internal session reaches security proxy handlers such as `app/api/internal/security/summary/route.ts:6`. The retention forwarder at `app/api/internal/jobs/retention/route.ts:6` forwards to its backend endpoint. The retention controller requires SECURITY_ADMIN through PermissionGuard and is reachable by a browser with that permission (`../oms-backend/src/modules/retention/retention.controller.ts:18–35`). Security summary requires SECURITY_DASHBOARD_VIEW (`../oms-backend/src/modules/security/dashboard/dashboard.controller.ts:33–54`). The separate employee file job guard accepts key headers in `../oms-backend/src/modules/employees/files/jobs/internal-job.guard.ts:15`. Uniform key-only protection across /api/internal is contradicted by the browser security routes.
- `app/api/demo/set-persona/route.ts:14–24` is a 410 tombstone with no environment enable branch. Normal proxy auth applies unless a general bypass matches.
- Nest CORS at `../oms-backend/src/main.ts:43–83` allows no-Origin clients, allows any origin outside production, and uses configured origins plus onrender.com subdomains in production. Credentials are enabled.

## 12. Organization validations

- Move checks at `../oms-backend/src/modules/organization/org-units/org-unit-validation.service.ts:250–418`: parent is active, no self/descendant cycles, permitted type relationship, unique sibling code, scope over old and new parents, and subtree reference checks. Move orchestration is at `../oms-backend/src/modules/organization/org-units/org-unit-tree.service.ts:31`.
- Deactivate checks active children at `../oms-backend/src/modules/organization/org-units/org-unit-validation.service.ts:421`. Delete checks children, users, registered references and root at lines 441–520. The employee-assignment guard across every operation is NOT PROVEN.
- Distribution by unit type is in supplemental live counts. Manager validation detail is below.

## 13. Test baselines

Frontend run with `env -u BACKEND_BASE_URL ./node_modules/.bin/vitest run` in the frontend checkout:

```text
Test Files  4 failed | 52 passed (56)
     Tests  9 failed | 615 passed (624)
    Errors  8 errors
```

Backend historical snapshot, `../oms-backend/baseline/tests.txt:1–3`:

```text
Test Suites: 13 failed, 2 skipped, 104 passed, 117 of 119 total
Tests:       25 failed, 2 skipped, 1025 passed, 1052 total
Snapshots:   0 total
```

Fresh full backend and e2e baselines are NOT PROVEN. The backend integration setup includes SQL fixture writes (`../oms-backend/test/e2e/e2e-seed.ts:330–396`, `../oms-backend/scripts/setup-test-db.ts:236–245`). Browser workflows can also mutate through APIs (`playwright.config.ts:4–35`). No writable isolated database was authorized for this audit.

## 14. Spec conflicts

- L6’s temporal wording conflicts with the zero SQL Server temporal rows in A2. The code implements application-managed effective dating and history.
- The spec’s introductory assertion that every employee has work email conflicts with 60 missing addresses under D6. D2 is a target. Today employee invitation defaults to the local part, and A9 flags 65 internal usernames unequal to sign-in email.
- L14’s persona switch is already a 410 tombstone. D20 runtime privilege separation and V14 key-only internal API behavior conflict with the current observations.
- Q45’s assertion that no code writes ad_object_id is false. The standard create path writes it. See section 15.
- D1, D6, D7, D8 and D17 describe future behavior. Legacy link defects, missing EMPLOYEE role, separate unit writers and absence of an employment check in the authentication path are current gaps.

## 15. SSO readiness

`../oms-backend/src/modules/auth/core/auth-core.repository.ts:54–83` performs local username-or-email lookup then active local credential lookup. `../oms-backend/src/modules/auth/core/auth-core.service.ts:316–332,518–534` issues userId, username, loginSessionId, userType, email, roles, permissions and scopes with expiry, issuer and audience. No provider or tenant claim is set there. `../oms-backend/src/modules/authorization/users/users.repository.ts:41,99,147,181,357` reads ad_object_id and lines 559–589 write it at creation from data supplied at `../oms-backend/src/modules/authorization/users/users.service.ts:191`. Eight live values are populated. A single legacy field cannot represent multiple independent provider/tenant/subject bindings with the D21 uniqueness semantics. A provider that resolves to the existing account through a separate identity store could reuse token issuance. Multi-provider binding in OMS requires storage for the provider and tenant namespace and immutable subject.

## Appendix A. Literal SQL write sites

The inventory covers matching source, scripts, migrations and test fixtures. Dynamic table writes are tracked separately in section 4. Column lists show explicit SQL fields. Dynamic expressions refer back to the source.

| Table | Operation | Path and line | Columns |
| --- | --- | --- | --- |
| tbl_Users | UPDATE | `../oms-backend/db/migrations/domain-3-user-administration.sql:46` | UserType |
| tbl_Employee_Assignment | UPDATE | `../oms-backend/db/migrations/employee-temporal-versioning.sql:202` | item_key, effective_from, created_version, effective_to, closed_version |
| tbl_Employee_Core | INSERT | `../oms-backend/db/migrations/employee-temporal-versioning.sql:270` | core_id, employee_id, item_key, effective_from, effective_to, created_version, closed_version, superseded_version, title_code, first_name, middle_name, last_name, offer_letter_reference, machine_code, joining_date, end_of_service_date, employment_type, employment_status, organization_id, organization_name, organization_type, organization_country, is_international, profile_photo_item_key, attr1, attr2, attr3, attr4, attr5, is_active, is_deleted, created_by, created_date, modified_by, modified_date |
| tbl_Employee | INSERT | `../oms-backend/db/migrations/lv1-leave-approval-setup.sql:441` | employee_id, employee_code, first_name, last_name, joining_date, employment_status, is_active, is_deleted, created_by, current_version_no |
| tbl_Users | INSERT | `../oms-backend/db/migrations/lv1-leave-approval-setup.sql:460` | user_id, employee_id, Username, Email, UserType, is_active, first_name, last_name, failed_login_count, created_at, created_by |
| tbl_Employee_Assignment | INSERT | `../oms-backend/db/migrations/lv1-leave-approval-setup.sql:492` | assignment_id, employee_id, org_unit_id, reporting_manager_employee_id, reporting_manager_name, ot_eligible, full_time_availability, attendance_required, is_outsourced, accommodation_provided, portal_access_requested, probation_applicable, effective_from, is_current, is_active, is_deleted, created_date, created_by, item_key, created_version |
| tbl_User_Roles | INSERT | `../oms-backend/db/migrations/lv1-leave-approval-setup.sql:516` | user_role_id, user_id, role_id, effective_from, IsActive, assigned_at |
| tbl_Users | UPDATE | `../oms-backend/db/seeds/demo-users.seed.ts:511` | Email, UserType, is_active, IsDeleted, failed_login_count, locked_until, updated_at |
| tbl_Users | INSERT | `../oms-backend/db/seeds/demo-users.seed.ts:527` | user_id, Username, Email, UserType, is_active, IsDeleted, failed_login_count, created_at, updated_at |
| tbl_User_Roles | UPDATE | `../oms-backend/db/seeds/demo-users.seed.ts:641` | effective_from, effective_to, is_active |
| tbl_User_Roles | INSERT | `../oms-backend/db/seeds/demo-users.seed.ts:649` | user_role_id, user_id, role_id, effective_from, effective_to, is_active, assigned_at |
| tbl_Users | UPDATE | `../oms-backend/db/seeds/dev-requisition-data.seed.ts:369` | org_unit_id |
| tbl_User_Org_Unit_Assignment | UPDATE | `../oms-backend/db/seeds/dev-requisition-data.seed.ts:372` | is_active |
| tbl_User_Org_Unit_Assignment | INSERT | `../oms-backend/db/seeds/dev-requisition-data.seed.ts:373` | user_id, org_unit_id, is_primary, effective_from, is_active |
| tbl_Users | UPDATE | `../oms-backend/scratch/fix_user_org_assignments.ts:36` | org_unit_id |
| tbl_User_Org_Unit_Assignment | INSERT | `../oms-backend/scratch/fix_user_org_assignments.ts:54` | user_id, org_unit_id, is_primary, effective_from, is_active |
| tbl_Users | UPDATE | `../oms-backend/scripts/force-update-password.js:84` | failed_login_count, locked_until, is_active, updated_at |
| tbl_Employee_Core | INSERT | `../oms-backend/scripts/run-hv1-migration.ts:374` | core_id, employee_id, item_key, effective_from, effective_to, created_version, closed_version, superseded_version, title_code, first_name, middle_name, last_name, offer_letter_reference, machine_code, joining_date, end_of_service_date, employment_type, employment_status, organization_id, organization_name, organization_type, organization_country, is_international, profile_photo_item_key, attr1, attr2, attr3, attr4, attr5, is_active, is_deleted, created_by, created_date, modified_by, modified_date |
| tbl_Users | INSERT | `../oms-backend/scripts/setup-test-db.ts:236` | user_id, Username, email, UserType, is_active |
| tbl_User_Roles | INSERT | `../oms-backend/scripts/setup-test-db.ts:245` | user_id, role_id, IsActive |
| tbl_Employee | INSERT | `../oms-backend/scripts/setup-test-db.ts:493` | employee_id, employee_code, first_name, last_name, offer_letter_reference, joining_date, employment_type, employment_status, organization_name, is_international, is_active, is_deleted, created_by, created_date |
| tbl_Users | INSERT | `../oms-backend/scripts/setup-test-db.ts:510` | user_id, employee_id, email, is_active |
| tbl_Employee_Assignment | INSERT | `../oms-backend/scripts/setup-test-db.ts:530` | assignment_id, employee_id, department_name, designation_name, work_location, attendance_required, created_date |
| tbl_Employee_Assignment | INSERT | `../oms-backend/scripts/setup-test-db.ts:633` | assignment_id, employee_id, department_name, designation_name, work_location, attendance_required, effective_from, effective_to, is_current, created_date |
| tbl_Employee | INSERT | `../oms-backend/scripts/verify-employee-em4-document-sql.ts:427` | employee_id, employee_code, offer_letter_reference, first_name, last_name, joining_date, employment_type, employment_status, organization_id, organization_name, is_international, is_active, is_deleted, created_by, created_date |
| tbl_Employee_Assignment | INSERT | `../oms-backend/scripts/verify-employee-em4-document-sql.ts:475` | assignment_id, employee_id, org_unit_id, effective_from, is_current, ot_eligible, full_time_availability, attendance_required, is_outsourced, accommodation_provided, portal_access_requested, probation_applicable, is_active, is_deleted, created_by, created_date |
| tbl_Employee | INSERT | `../oms-backend/scripts/verify-employee-em4-real-rollback.ts:310` | employee_id, employee_code, offer_letter_reference, first_name, last_name, joining_date, employment_type, employment_status, organization_id, organization_name, is_international, is_active, is_deleted, created_by, created_date |
| tbl_Employee_Assignment | INSERT | `../oms-backend/scripts/verify-employee-em4-real-rollback.ts:400` | assignment_id, employee_id, org_unit_id, effective_from, is_current, ot_eligible, full_time_availability, attendance_required, is_outsourced, accommodation_provided, portal_access_requested, probation_applicable, is_active, is_deleted, created_by, created_date |
| tbl_Employee | INSERT | `../oms-backend/scripts/verify-temporal-guards.ts:51` | employee_id, employee_code, first_name, last_name, joining_date, employment_type, employment_status, is_active, is_deleted, created_by, current_version_no |
| tbl_Employee_Core | INSERT | `../oms-backend/scripts/verify-temporal-guards.ts:105` | core_id, employee_id, item_key, effective_from, effective_to, created_version, closed_version, superseded_version, first_name, last_name, offer_letter_reference, joining_date, employment_type, organization_name |
| tbl_Users | UPDATE | `../oms-backend/src/modules/auth/core/auth-core.repository.ts:92` | failed_login_count, updated_at |
| tbl_Users | UPDATE | `../oms-backend/src/modules/auth/core/auth-core.repository.ts:106` | locked_until, updated_at |
| tbl_Users | UPDATE | `../oms-backend/src/modules/auth/core/auth-core.repository.ts:120` | failed_login_count, locked_until, last_login_at, updated_at |
| tbl_User_Roles | INSERT | `../oms-backend/src/modules/authorization/user-assignments/user-roles.repository.ts:166` | user_role_id, user_id, role_id, effective_from, effective_to, IsActive, assigned_by, assigned_at, org_unit_id |
| tbl_User_Roles | UPDATE | `../oms-backend/src/modules/authorization/user-assignments/user-roles.repository.ts:213` | effective_to |
| tbl_User_Roles | UPDATE | `../oms-backend/src/modules/authorization/user-assignments/user-roles.repository.ts:227` | IsActive, effective_to |
| tbl_User_Org_Unit_Assignment | UPDATE | `../oms-backend/src/modules/authorization/user-assignments/user-scopes.repository.ts:114` | is_active, effective_to |
| tbl_User_Org_Unit_Assignment | INSERT | `../oms-backend/src/modules/authorization/user-assignments/user-scopes.repository.ts:123` | user_id, org_unit_id, is_primary, effective_from, effective_to, is_active |
| tbl_User_Org_Unit_Assignment | UPDATE | `../oms-backend/src/modules/authorization/user-assignments/user-scopes.repository.ts:177` | is_active, effective_to |
| tbl_Users | INSERT | `../oms-backend/src/modules/authorization/users/users.repository.ts:563` | user_id, employee_id, Username, Email, UserType, is_active, failed_login_count, ad_object_id, first_name, last_name, mobile_no, job_title, org_unit_id, vendor_id, created_at, updated_at |
| tbl_Users | UPDATE | `../oms-backend/src/modules/authorization/users/users.repository.ts:613` | EmployeeID, Username, Email, UserType, FirstName, LastName, MobileNo, JobTitle, OrgUnitID, VendorID, updated_at |
| tbl_Users | UPDATE | `../oms-backend/src/modules/authorization/users/users.repository.ts:650` | is_active, updated_at |
| tbl_Users | UPDATE | `../oms-backend/src/modules/authorization/users/users.repository.ts:664` | is_active, updated_at |
| tbl_Users | UPDATE | `../oms-backend/src/modules/authorization/users/users.repository.ts:682` | is_active, updated_at |
| tbl_Users | UPDATE | `../oms-backend/src/modules/authorization/users/users.repository.ts:696` | failed_login_count, locked_until, updated_at |
| tbl_Users | UPDATE | `../oms-backend/src/modules/authorization/users/users.repository.ts:718` | failed_login_count, locked_until, updated_at |
| tbl_Users | UPDATE | `../oms-backend/src/modules/authorization/users/users.repository.ts:746` | failed_login_count, locked_until, updated_at |
| tbl_Users | UPDATE | `../oms-backend/src/modules/employees/directory/employee-effective-changes.service.ts:269` | org_unit_id, updated_at |
| tbl_Users | UPDATE | `../oms-backend/src/modules/employees/directory/employee-effective-changes.spec.ts:176` | org_unit_id |
| tbl_Users | UPDATE | `../oms-backend/src/modules/employees/directory/employee-user-link.service.ts:219` | employee_id, UpdatedAt |
| tbl_Users | UPDATE | `../oms-backend/src/modules/employees/directory/employee-user-link.service.ts:260` | employee_id, UpdatedAt |
| tbl_Employee | UPDATE | `../oms-backend/src/modules/employees/documents/document-commit.service.ts:696` | current_version_no, modified_by, modified_date |
| tbl_Employee | UPDATE | `../oms-backend/src/modules/employees/documents/document-commit.service.ts:915` | current_version_no, modified_by, modified_date |
| tbl_Employee | UPDATE | `../oms-backend/src/modules/employees/documents/document-commit.service.ts:1041` | current_version_no, modified_by, modified_date |
| tbl_Employee | UPDATE | `../oms-backend/src/modules/employees/documents/employee-document-create.service.ts:432` | modified_by, modified_date |
| tbl_Employee | UPDATE | `../oms-backend/src/modules/employees/documents/employee-document.service.ts:827` | modified_by, modified_date |
| tbl_Employee | INSERT | `../oms-backend/src/modules/employees/documents/employee-documents.df5.integration.spec.ts:130` | employee_id, employee_code, first_name, last_name, joining_date, current_version_no, is_active, is_deleted, created_by, created_date |
| tbl_Employee | INSERT | `../oms-backend/src/modules/employees/files/jobs/employee-files-jobs.df7.integration.spec.ts:112` | employee_id, employee_code, first_name, last_name, joining_date, current_version_no, is_active, is_deleted, created_by, created_date |
| tbl_Employee_Assignment | INSERT | `../oms-backend/src/modules/employees/files/jobs/employee-files-jobs.df7.integration.spec.ts:124` | assignment_id, employee_id, item_key, org_unit_id, is_active, is_deleted, effective_from, is_current, created_version, created_by, created_date |
| tbl_Employee | INSERT | `../oms-backend/src/modules/employees/files/jobs/employee-files-jobs.df7.integration.spec.ts:307` | employee_id, employee_code, first_name, last_name, joining_date, current_version_no, is_active, is_deleted, created_by, created_date |
| tbl_Employee | INSERT | `../oms-backend/src/modules/employees/history/change-set.integration.spec.ts:60` | employee_id, employee_code, current_version_no, created_by, created_date, is_active |
| tbl_Employee | INSERT | `../oms-backend/src/modules/employees/history/change-set.service.ts:129` | employee_id, employee_code, current_version_no, archived_on, archived_version, is_active, is_deleted, created_by, created_date |
| tbl_Users | UPDATE | `../oms-backend/src/modules/employees/history/change-set.service.ts:1252` | is_active, employee_id, UpdatedAt |
| tbl_Employee | INSERT | `../oms-backend/src/modules/employees/history/concurrency-t9-db.spec.ts:56` | employee_id, employee_code, first_name, last_name, offer_letter_reference, joining_date, employment_type, employment_status, is_active, is_deleted, created_by, current_version_no |
| tbl_Employee_Core | INSERT | `../oms-backend/src/modules/employees/history/concurrency-t9-db.spec.ts:66` | core_id, employee_id, item_key, effective_from, created_version, first_name, last_name, offer_letter_reference, joining_date, employment_type, organization_name, is_active, is_deleted, created_by |
| tbl_Employee | INSERT | `../oms-backend/src/modules/employees/history/convention-d1-views-db.spec.ts:55` | employee_id, employee_code, first_name, last_name, offer_letter_reference, joining_date, employment_type, employment_status, is_active, is_deleted, created_by, current_version_no |
| tbl_Employee_Core | INSERT | `../oms-backend/src/modules/employees/history/convention-d1-views-db.spec.ts:65` | core_id, employee_id, item_key, effective_from, created_version, first_name, last_name, offer_letter_reference, joining_date, employment_type, organization_name, is_active, is_deleted, created_by |
| tbl_Employee | INSERT | `../oms-backend/src/modules/employees/history/history-invariants-t15-db.spec.ts:54` | employee_id, employee_code, first_name, last_name, offer_letter_reference, joining_date, employment_type, employment_status, is_active, is_deleted, created_by, current_version_no |
| tbl_Employee_Core | INSERT | `../oms-backend/src/modules/employees/history/history-invariants-t15-db.spec.ts:64` | core_id, employee_id, item_key, effective_from, created_version, first_name, last_name, offer_letter_reference, joining_date, employment_type, organization_name, is_active, is_deleted, created_by |
| tbl_Employee | UPDATE | `../oms-backend/src/modules/employees/history/history.repository.ts:414` | current_version_no, archived_on, archived_version |
| tbl_Employee | INSERT | `../oms-backend/src/modules/employees/history/temporal-guards-db.spec.ts:33` | employee_id, employee_code, first_name, last_name, joining_date, employment_type, employment_status, is_active, is_deleted, created_by, current_version_no |
| tbl_Employee_Core | INSERT | `../oms-backend/src/modules/employees/history/temporal-guards-db.spec.ts:130` | core_id, employee_id, item_key, effective_from, effective_to, created_version, closed_version, superseded_version, first_name, last_name, offer_letter_reference, joining_date, employment_type, organization_name |
| tbl_Employee | UPDATE | `../oms-backend/src/modules/employees/mutation/employee-mutation.service.ts:797` | modified_by, modified_date |
| tbl_Employee | INSERT | `../oms-backend/src/modules/employees/photo/employee-photo.df6.integration.spec.ts:126` | employee_id, employee_code, first_name, last_name, joining_date, current_version_no, is_active, is_deleted, created_by, created_date |
| tbl_Employee_Core | INSERT | `../oms-backend/src/modules/employees/photo/employee-photo.df6.integration.spec.ts:137` | core_id, employee_id, item_key, effective_from, created_version, first_name, last_name, joining_date, offer_letter_reference, employment_type, organization_name, is_active, is_deleted, created_by |
| tbl_Employee | UPDATE | `../oms-backend/src/modules/employees/photo/employee-photo.service.ts:286` | current_version_no, modified_by, modified_date |
| tbl_Employee | UPDATE | `../oms-backend/src/modules/employees/photo/employee-photo.service.ts:395` | current_version_no, modified_by, modified_date |
| tbl_User_Org_Unit_Assignment | UPDATE | `../oms-backend/src/modules/organization/org-units/user-org-unit-assignment.repository.ts:26` | effective_to, is_active |
| tbl_User_Org_Unit_Assignment | INSERT | `../oms-backend/src/modules/organization/org-units/user-org-unit-assignment.repository.ts:39` | user_id, org_unit_id, is_primary, effective_from, is_active |
| tbl_User_Org_Unit_Assignment | UPDATE | `../oms-backend/src/modules/requisition/adapters/tests/requisition-engine.integration.spec.ts:112` | org_unit_id |
| tbl_User_Org_Unit_Assignment | UPDATE | `../oms-backend/src/modules/requisition/adapters/tests/requisition-engine.integration.spec.ts:239` | org_unit_id |
| tbl_Users | INSERT | `../oms-backend/src/modules/user-import/user-import.service.ts:462` | UserID, Username, Email, EmployeeID, UserType, IsActive, IsDeleted, FailedLoginCount, CreatedAt, UpdatedAt |
| tbl_User_Roles | INSERT | `../oms-backend/src/modules/user-import/user-import.service.ts:563` | UserRoleID, UserID, RoleID, EffectiveFrom, IsActive, AssignedBy, AssignedAt |
| tbl_Users | INSERT | `../oms-backend/src/modules/vendor-users/vendor-users.repository.ts:134` | user_id, username, email, user_type, is_active, failed_login_count, vendor_id, first_name, last_name, mobile_no, job_title, created_at, updated_at |
| tbl_Users | UPDATE | `../oms-backend/src/modules/vendor-users/vendor-users.repository.ts:234` | dynamic / see source |
| tbl_Users | UPDATE | `../oms-backend/src/modules/vendor-users/vendor-users.repository.ts:263` | is_active, updated_at |
| tbl_Users | UPDATE | `../oms-backend/src/modules/vendor-users/vendor-users.repository.ts:280` | is_active, updated_at |
| tbl_Users | UPDATE | `../oms-backend/test/e2e/e2e-seed.ts:333` | Username, Email, first_name, job_title, password_hash, org_unit_id, is_active |
| tbl_Users | INSERT | `../oms-backend/test/e2e/e2e-seed.ts:339` | user_id, Username, Email, UserType, is_active, failed_login_count, first_name, job_title, password_hash, org_unit_id |
| tbl_User_Org_Unit_Assignment | UPDATE | `../oms-backend/test/e2e/e2e-seed.ts:369` | org_unit_id, is_primary, is_active |
| tbl_User_Org_Unit_Assignment | INSERT | `../oms-backend/test/e2e/e2e-seed.ts:375` | user_id, org_unit_id, is_primary, effective_from, is_active |
| tbl_User_Roles | UPDATE | `../oms-backend/test/e2e/e2e-seed.ts:390` | role_id, org_unit_id, IsActive |
| tbl_User_Roles | INSERT | `../oms-backend/test/e2e/e2e-seed.ts:396` | user_id, role_id, effective_from, IsActive, org_unit_id |

## Appendix B. Additional live catalog checks

- Live append-only marker in trigger name or definition: TR_tbl_Employee_File_Event_PreventUpdateDelete on employee.tbl_Employee_File_Event. A2 lists the other guards, including temporal delete prevention and update guards.
- Header organization_id populated on 10 of 139 rows. Nonblank organization_name on 10. Current nondeleted assignment text is populated on 11 business unit, 131 department and 125 section out of 151 assignment rows.
- Current Core vs header, null-safe first_name, last_name or joining_date difference: 69 distinct employees.

### Candidate person GUIDs with no FK on the column

SQL Server uniqueidentifier columns with person-related names, excluding primary-key columns. This name-based screen does not certify semantics or cover text, JSON or differently named identifiers. Static writer candidates are references with a literal INSERT to the same table, so individual column attribution can require reading the statement and bindings.

| Table | Column | Candidate writer path and line |
| --- | --- | --- |
| approval.tbl_Events | actor_user_id | `../oms-backend/src/modules/approval/engine/event.repository.ts:48`, `../oms-backend/src/modules/approval/design/tests/settings.integration.spec.ts:731` |
| approval.tbl_Instances | requester_user_id | `../oms-backend/src/modules/approval/engine/instance.repository.ts:101`, `../oms-backend/src/modules/approval/design/tests/settings.integration.spec.ts:718` |
| approval.tbl_Process_Definitions | created_by | `../oms-backend/src/modules/approval/hub/tests/hub.integration.spec.ts:324`, `../oms-backend/src/modules/approval/design/tests/settings.integration.spec.ts:212`, `../oms-backend/src/modules/approval/engine/tests/controllers.integration.spec.ts:290`, `../oms-backend/src/modules/approval/engine/tests/engine.integration.spec.ts:237`, `../oms-backend/src/modules/approval/engine/tests/engine.integration.spec.ts:278`, `../oms-backend/src/modules/approval/engine/tests/engine.integration.spec.ts:302`, `../oms-backend/src/modules/approval/engine/tests/sla-outbox-notification.integration.spec.ts:265`, `../oms-backend/src/modules/approval/engine/tests/sla-outbox-notification.integration.spec.ts:290`, `../oms-backend/src/modules/approval/engine/tests/sla-outbox-notification.integration.spec.ts:315` |
| approval.tbl_Tasks | assignee_org_unit_id | `../oms-backend/src/modules/approval/engine/task.repository.ts:438`, `../oms-backend/src/modules/approval/engine/sla.service.ts:176`, `../oms-backend/src/modules/approval/engine/instance.repository.ts:221` |
| approval.tbl_Tasks | assignee_user_id | `../oms-backend/src/modules/approval/engine/task.repository.ts:438`, `../oms-backend/src/modules/approval/engine/sla.service.ts:176`, `../oms-backend/src/modules/approval/engine/instance.repository.ts:221` |
| approval.tbl_Tasks | decided_by_user_id | `../oms-backend/src/modules/approval/engine/instance.repository.ts:221`, `../oms-backend/src/modules/approval/engine/task.repository.ts:438`, `../oms-backend/src/modules/approval/engine/sla.service.ts:176` |
| audit.ApiCallLog_Auth | TargetUserID | `../oms-backend/src/common/audit/audit.repository.ts:158` |
| audit.ApiCallLog_Auth | user_id | `../oms-backend/src/common/audit/audit.repository.ts:158` |
| audit.ApiCallLog_Business | user_id | Literal insert not found in backend runtime source |
| audit.ApiCallLog_Org | user_id | Literal insert not found in backend runtime source |
| auth.tbl_Logout_History | user_id | `../oms-backend/src/modules/auth/sessions/user-sessions.repository.ts:171`, `../oms-backend/src/modules/auth/core/auth-core.repository.ts:540`, `../oms-backend/src/modules/authorization/users/users.repository.ts:828` |
| auth.tbl_Security_Events | user_id | `../oms-backend/src/modules/security-events/security-events.repository.ts:25` |
| auth.tbl_Security_Settings | updated_by | Literal insert not found in backend runtime source |
| auth.tbl_User_Invitations | issued_by_user_id | `../oms-backend/src/modules/user-import/user-import.service.ts:538`, `../oms-backend/src/modules/authorization/users/user-invitations.repository.ts:26` |
| auth.tbl_User_Roles | user_id | `../oms-backend/src/modules/authorization/user-assignments/user-roles.repository.ts:166`, `../oms-backend/src/modules/user-import/user-import.service.ts:563` |
| auth.tbl_Users | created_by | `../oms-backend/src/modules/vendor-users/vendor-users.repository.ts:134`, `../oms-backend/src/modules/authorization/users/users.repository.ts:563`, `../oms-backend/src/modules/authorization/users/users.service.ts:114`, `../oms-backend/src/modules/user-import/user-import.service.ts:462` |
| auth.tbl_Users | updated_by | `../oms-backend/src/modules/vendor-users/vendor-users.repository.ts:134`, `../oms-backend/src/modules/authorization/users/users.repository.ts:563`, `../oms-backend/src/modules/authorization/users/users.service.ts:114`, `../oms-backend/src/modules/user-import/user-import.service.ts:462` |
| employee.tbl_Employee_File_Event | actor | `../oms-backend/src/modules/employees/files/events/file-event.service.ts:48`, `../oms-backend/src/modules/employees/files/events/file-event.service.spec.ts:26` |
| employee.tbl_Employee_File_Event | employee_id | `../oms-backend/src/modules/employees/files/events/file-event.service.ts:48`, `../oms-backend/src/modules/employees/files/events/file-event.service.spec.ts:26` |
| employee.tbl_Employee_File_Staging | uploaded_by_user_id | `../oms-backend/src/modules/employees/files/staging/staging.service.ts:195`, `../oms-backend/src/modules/employees/files/staging/staging.service.spec.ts:83` |
| masters.tbl_Banks | created_by | Literal insert not found in backend runtime source |
| masters.tbl_Banks | updated_by | Literal insert not found in backend runtime source |
| masters.tbl_LeaveTypes | created_by | Literal insert not found in backend runtime source |
| masters.tbl_LeaveTypes | updated_by | Literal insert not found in backend runtime source |
| notification.tbl_Notifications | user_id | `../oms-backend/src/modules/notification/notification.repository.ts:45` |
| requisition.tbl_Requisition_Approvals | approver_org_unit_id | `../oms-backend/src/modules/requisition/preview/approval.repository.ts:54` |

### Catch-all forwarders

| Path | Path and method evidence |
| --- | --- |
| `app/api/approval/[...path]/route.ts` | Lines 13, 14, 17, 20, 25, 28, 33, 36, 41, 44, 49, 52, 57 |
| `app/api/leave/[...path]/route.ts` | Lines 146, 147, 148, 149 |
| `app/api/notifications/[...path]/route.ts` | Lines 13, 14, 17, 20, 25, 28, 33, 36, 41, 44, 49, 52, 57 |
| `app/api/requisition/[...path]/route.ts` | Lines 13, 14, 17, 20, 25, 28, 33, 36, 41, 44, 49, 52, 57 |
| `app/api/salary-grade/[...path]/route.ts` | Lines 13, 14, 17, 20, 26, 32, 38, 44, 50, 56, 62 |
| `app/api/workforce/document-types/[[...path]]/route.ts` | Lines 42, 89, 93, 97, 101 |
| `app/api/workforce/employee-files/[[...path]]/route.ts` | Lines 42, 98, 102, 106, 110 |
| `app/api/workforce/employees/[[...path]]/route.ts` | Lines 166, 233, 240, 247, 254 |

## Additional code findings

- Request validation in `../oms-backend/src/modules/auth/strategies/jwt.strategy.ts:41–60` validates the claims shape and normalizes role, permission and scope claims. This strategy performs no live employment, lock or user-active check. The separate session-check endpoint or guard for every request was not found in the inspected auth path. Expiry, signature validation and session revocation are distinct controls.
- Login and refresh rate tiers are attached at `../oms-backend/src/modules/auth/core/auth-core.controller.ts:34,49,64`. Defaults are login 10/minute, refresh 30/minute and session management 20/minute in `../oms-backend/src/common/guards/rate-limit.constants.ts:23–37`. The global guard registration is at `../oms-backend/src/app.module.ts:119`. Live overrides and real rejection behavior were not exercised.
- Delegated action is checked at decision time in `../oms-backend/src/modules/approval/engine/approval-engine.service.ts:780–799`. `../oms-backend/src/modules/approval/engine/delegation.repository.ts:38–67` requires active users and an active in-window delegation, and checks the delegate lock. The task remains associated with the original assignee until the reassignment operation.
- Manager assignment calls `validateAssignManager` at `../oms-backend/src/modules/organization/org-managers/org-managers.service.ts:75`. Validation includes primary-head uniqueness, overlapping periods, active INTERNAL user, and whether the unit type allows managers. See `../oms-backend/src/modules/organization/org-units/org-unit-validation.service.ts:561–711`. Effective-active linked employment is not checked there.
- A dev persona setup script consumes the returned invitation token at `scripts/setup-dv10-personas.ts:159`. The employee invitation flow invokes user creation and retains the returned result at `../oms-backend/src/modules/employees/directory/employee-user-link.service.ts:155–190`. Automatic delivery remains unverified.

- Employee creation takes orgUnitId from the create request, validates the organization path and puts the selected GUID into the assignment payload before invoking the change set. See `../oms-backend/src/modules/employees/create/employee-create.service.ts:300,525,1134,1336,1386`.
- Append-only file event guard DDL is at `../oms-backend/db/migrations/employee-documents.sql:300–306`. Retention removes logout history at `../oms-backend/src/modules/retention/retention.repository.ts:30`.
- Reference files named by the house rules were missing from the searched checkouts for the self-service spec and Cybersecurity Architecture v1.2. The database results and code references stand independently of those documents.

## Verify

| Check | Expected | Actual | Pass |
| --- | --- | --- | --- |
| A1–A9 | All batches complete | 9 sections completed | Yes |
| Private evidence ignore | Row-level files ignored | Scoped rule in .gitignore | Yes |
| Database write constraint | Persistent data and schema untouched | SELECT and A6 connection-local temp table | Yes |
| Backend and e2e current baseline | Verified totals | Historical backend snapshot only, e2e NOT PROVEN | No |
| Exhaustive source coverage | All dynamic and literal paths attributed | Literal inventory and selected runtime traces, gaps above | No |

## Questions the spec leaves open

- Who can resolve the 51 duplicate current-assignment groups, the shared work email, and the 31 unmatched legacy references before migration?
- Which login and grant mutations must share the same transactional last-administrator check?
- What key boundary separates browser security APIs from scheduler-only routes that share the /api/internal prefix?
- Which provider and tenant combinations must an account support simultaneously, and who approves linking or replacing an immutable subject?

## Risks

- The configured runtime principal can alter every visible table and bypass database guards by disabling triggers.
- Caller-controlled proxy bypasses defeat the Next.js portal check. Backend checks are the remaining boundary on those paths.
- Multiple independent organization and identity writers can drift. The 109 A9 status-copy disagreements and 51 duplicate current-assignment groups make backfill rules consequential.
- Lockout and a revocable session are independent. Employment dates and account state are absent from the JWT strategy’s live validation.
- Test failures and incomplete source attribution limit conclusions about regressions and alternate entry points.

| need | exists? | path | reuse or build |
| --- | --- | --- | --- |
| Employee/account linking and invitation | Partial | `../oms-backend/src/modules/employees/directory/employee-user-link.service.ts:133` | Reuse scoped flow and build FK, uniqueness and lifecycle |
| Current employment data | Yes | `../oms-backend/src/modules/employees/directory/employee-visibility.sql.ts:35` | Reuse sources and build shared effective-active policy |
| Local credentials and session tokens | Yes | `../oms-backend/src/modules/auth/core/auth-core.repository.ts:73` | Reuse and add live account/employment checks |
| EMPLOYEE role | No | Live role census above | Build and seed |
| Unit validation | Partial | `../oms-backend/src/modules/organization/org-units/org-unit-validation.service.ts:250` | Reuse and add database and employment guards |
| Task reassignment | Yes | `../oms-backend/src/modules/approval/engine/task.repository.ts:411` | Reuse and build unavailable-user handling |
| Multi-provider identity binding | No | `../oms-backend/src/modules/authorization/users/users.repository.ts:559` | Build provider binding and reuse OMS token issuance |
| Restricted runtime database principal | No | `../oms-backend/src/config/configuration.ts:9` | Split runtime and migration grants |


## II1 extra discovery — 7 Nov 2026

Task 0 completed using the configured runtime connection. Row-level evidence is in `docs/evidence/identity/private/A10a.json`, `A10b.json` and `A10c.json`. Administrative-role selection uses active role grants and includes inactive accounts. It found 5 accounts, all active. `E2E_ADMIN_USER` was absent from the process and both application environment files, so the protected-account comparison is NOT PROVEN. The evidence stores an unknown comparison result rather than treating absence as a mismatch. No environment value was printed.

### A10b assignment item keys

The open-row query returned 96 distinct item keys across 96 rows. The current-row query returned 51 employees with more than one current row. Current row multiplicities are 50 employees with 2 rows, 1 employees with 3 rows. Exact keys and employee/key combinations stay in the private A10b evidence.

`../oms-backend/src/modules/employees/create/employee-create.service.ts:514–525` generates a random UUID for the assignment item key. It identifies the logical history item. The writer labels Assignment SINGLE_PER_EMPLOYEE and places the requested orgUnitId and organization path names on that item. `../oms-backend/src/modules/employees/history/change-set.service.ts:355–356` targets `openRows[0]` for SINGLE tables. This does not choose a named primary position. No semantic key meaning “main position” was found in these paths. The 51 duplicate current rows must not be classified as primary versus secondary from their keys.

### A10c per-root counts

| root_code | units | current_assignments | logins | logins_active_30_days | requisitions | approval_instances | budget_lines |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CHAIRMAN | 91 | 2 | 3 | 3 | 0 | 0 | 0 |
| DAFZA | 18 | 0 | 38 | 17 | 81 | 14 | 1 |
| DCC | 18 | 0 | 0 | 0 | 0 | 0 | 0 |
| DIEZ | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| DSOA | 18 | 0 | 0 | 0 | 0 | 0 | 0 |
| ZZ_E2E_ORG | 9 | 129 | 18 | 16 | 29 | 58 | 0 |
| ZZ_LV_ORG | 4 | 19 | 0 | 0 | 0 | 0 | 0 |

All 110 requisitions and the only budget line are outside CHAIRMAN. DAFZA has 81 requisitions and 38 logins in this fresh result. The earlier spec’s count of 39 logins is not reproduced. DAFZA has no demo marker in its code. Its contents require the owner’s worksheet decision.

### Copy gate and stop

Required copy code `DIEZ-BUILD-DB-before-identity-20261107`. Status `BLOCKED_ADMIN_CREDENTIALS_MISSING`. No DB_ADMIN_USERNAME / DB_ADMIN_USER or DB_ADMIN_PASSWORD was present in the available process and application environment files. The runtime principal was not substituted for the required admin login. No master connection was attempted, so existence, state, copy creation and per-table count comparison are NOT PROVEN.

Tasks 2–4 stopped at Task 1 as requested. B0 was not evaluated, zz_cleanup tables and suggestions were not created, the review pack and decision importer were not produced, and no worksheet decisions were set. This report records completed discovery only.

| check | expected | actual | pass |
| --- | --- | --- | --- |
| A10a–c | All read-only queries completed | 3 queries completed | Yes |
| Protected-account comparison | Configured account identified privately | Environment variable missing | No |
| Today’s database copy | ONLINE and row counts compared | Admin credentials unavailable | No |
| Private evidence | Ignored by Git | Scoped ignore rule verified | Yes |
| Stop gate | No worksheet work before verified copy | Tasks 2–4 stopped | Yes |


## II1 worksheet — 7 Nov 2026, completed

Task 0 was reused from saved A10 evidence. Preflight reran only D1 and B0.

| check | result |
| --- | --- |
| DB_DATABASE | yes |
| DB_ENCRYPT | yes |
| DB_HOST | yes |
| DB_PASSWORD | yes |
| DB_PORT | yes |
| DB_USERNAME | yes |
| E2E_ADMIN_USER | yes |
| E2E_ADMIN_PASSWORD | yes |
| D1_LINKED_ROWS | 1 |
| D1_EXCEPTION_ROWS | 0 |
| B0_MATCHED_ACCOUNTS | 1 |
| B0_HEADER_CORE_NAMES_AGREE | yes |
| B0_FIRST_NAME_REQUIRED_MATCH | yes |
| B0_UNIT_UNDER_CHAIRMAN | yes |
| B0_ADMIN_ROLE | yes |
| B0_PLACEHOLDER_EMAIL | no |
| E2E_COMPARISON | same account |
| COPY_NAME | DIEZ-BUILD-DB-before-identity-20261106 |
| COPY_STATE_FROM_OWNER | ONLINE |

row counts not compared (copy made by Azure; state taken from my query)

Private name fields and preflight evidence are in `docs/evidence/identity/private/II1-names.json` and `II1-preflight.json`. The verified title field is title_code in each table. The first preflight metadata probe looked for title and was followed by the title_code check before writes. No connection was made to the undo copy.

### Worksheet counts

| entity | KEEP suggested | DELETE suggested | decisions set |
| --- | --- | --- | --- |
| unit | 91 | 68 | 0 |
| employee | 42 | 97 | 0 |
| user | 1 | 67 | 0 |
| vendor | 0 | 0 | 0 |

B1 and B2 ran in a serializable transaction with a worksheet application lock. The protected account was resolved through the B0 link. Its KEEP suggestion and its linked employee’s KEEP suggestion were enforced without setting decision. The E2E match resolves to the same account. Original protection override DELETE candidates: 0.

The additional demo pattern `ZZ[_]LV%` comes from the known leave fixtures at `../oms-backend/db/migrations/lv1-leave-approval-setup.sql:378`. Other patterns are those in B2. The varchar/nvarchar STRING_AGG mismatch in B2 was handled by casting the basis and role code expressions to nvarchar for the executed worksheet batch. Its failed first transaction rolled back. The proposed assignment membership rule was evaluated in the report only.

### Review counts

| check code | count |
| --- | --- |
| PROTECTED_ACCOUNTS | 1 |
| ADMINISTRATOR_ACCOUNTS | 5 |
| EMPLOYEE_WITHOUT_CURRENT_UNIT | 41 |
| LOGIN_WITHOUT_MATCHED_EMPLOYEE | 59 |
| VENDOR_LOGIN_WITHOUT_VENDOR | 3 |
| DUPLICATE_ACTIVE_ROLE_GRANT_GROUP | 5 |
| MULTI_CURRENT_EMPLOYEES | 51 |
| MULTI_CURRENT_BOTH_INSIDE | 0 |
| MULTI_CURRENT_MIXED | 1 |
| MULTI_CURRENT_BOTH_OUTSIDE | 50 |
| MULTI_CURRENT_TWO_ROWS | 50 |
| MULTI_CURRENT_THREE_ROWS | 1 |
| MULTI_CURRENT_LATEST_DATE_TIE | 48 |
| DAFZA_OLD_SNAPSHOT_LOGINS_CURRENT_HIERARCHY | 39 |
| DAFZA_WORKSHEET_SNAPSHOT_LOGINS | 38 |
| DAFZA_TO_CHAIRMAN_LOGIN_MOVEMENT | 1 |
| DAFZA_REQUISITIONS_SAVED_A10C | 81 |
| ALL_REQUISITIONS_OUTSIDE_CHAIRMAN_SAVED_A10C | 110 |
| ALL_BUDGET_LINES_OUTSIDE_CHAIRMAN_SAVED_A10C | 1 |

The private pack identifies the login behind the snapshot difference. Mapping the old A5 unit GUIDs through the current tree accounts for one movement. Saved A10c lacks row identifiers and cannot independently date that movement.

`docs/evidence/identity/private/worksheet-review.md` contains all suggested lists and reasons, unit trees, each other root’s saved A10c counts, protected accounts, unmatched logins, no-unit employees, vendor defects, duplicate grant groups, and each multiple-assignment employee. The “any current assignment under CHAIRMAN” and “latest effective_from” rules are explicitly proposals pending owner confirmation. Ties remain unresolved.

### B4 counts

| evaluation | check code | count |
| --- | --- | --- |
| actual, decisions unset | UNDECIDED | 366 |
| actual, decisions unset | NO_KEPT_ACTIVE_ADMIN | 1 |
| actual, decisions unset | WARN_ROWS | 0 |
| temp-table suggestion preview | KEPT_EMPLOYEE_IN_DELETED_UNIT | 1 |
| temp-table suggestion preview | WARN_KEPT_EMPLOYEE_WITHOUT_WORK_EMAIL | 40 |
| temp-table suggestion preview | WARN_KEPT_EMPLOYEE_REPORTS_TO_DELETED_EMPLOYEE | 1 |

B4’s proposed-result preview used connection-local temp tables and rolled back. A protected employee has an outside current assignment, so accepting all suggestions unchanged would still block cleanup.

### Decision importer

`../oms-backend/scripts/identity/apply-worksheet-decisions.ts` reads the private CSV and defaults to a transaction rollback. Entity values are unit, employee, user and vendor. It rejects invalid decisions, duplicate input keys, missing or ambiguous codes, and DELETE for protected accounts or their linked employees. Only decision columns are updated. It serializes with the worksheet application lock and executes the current runbook B4 query after processing the file. Row-level B4 output is printed into `docs/evidence/identity/private/worksheet-decision-check.md`; terminal output contains counts and check codes. Exit 2 means B4 still blocks cleanup. Partial owner decision files can be saved with --apply while B4 continues to block cleanup.

`docs/evidence/identity/private/decisions.csv` is a header-only template. No owner decisions were supplied or accepted.

### Importer verification

Private harness `docs/evidence/identity/private/verify-script.cjs` ran the importer through ts-node with normal TypeScript checking. Six final checks passed. The first nonempty trial exposed parameterized-request temp-table scope. The importer now performs protected-account checks in each parameterized statement without a cross-request temp table.

| check | expected exit | actual exit | pass |
| --- | --- | --- | --- |
| protected KEEP dry run | 2, B4 incomplete | 2 | yes |
| invalid decision | 1 | 1 | yes |
| protected DELETE | 1, SQL guard 50303 | 1, SQL guard 50303 | yes |
| duplicate CSV row | 1 | 1 | yes |
| extra CSV column | 1 | 1 | yes |
| empty decisions dry run | 2, B4 incomplete | 2 | yes |

Default command, from the backend checkout:

```sh
./node_modules/.bin/ts-node scripts/identity/apply-worksheet-decisions.ts
```

```text
{"mode":"DRY_RUN","supplied":0,"blockers":367,"warnings":0,"checks":{"UNDECIDED":366,"NO_KEPT_ACTIVE_ADMIN":1}}
Blocking rows and warnings printed to docs/evidence/identity/private/worksheet-decision-check.md
```

Fresh verification after the dry runs found 159 unit rows, 139 employee rows, 68 user rows and 0 vendor rows, with zero nonempty decisions in all four tables. Script validation logs and input fixtures are private. The header-only decisions.csv remains unchanged. No --apply invocation was made.

### Evidence boundary verification

Staged-file scan inspected the report and importer. Exact configured secret-value matches, email literals, GUID literals and tracked private-evidence files all returned 0. The scoped .gitignore rule covers worksheet-review.md and decisions.csv. Unrelated working-tree edits were excluded from the commits.

| check | expected | actual | pass |
| --- | --- | --- | --- |
| environment preflight | required variables set | yes | yes |
| D1 preflight | two columns, one link, no exceptions | verified | yes |
| B0 preflight | one linked administrator, matching name fields, inside CHAIRMAN | verified | yes |
| copy name and state | owner-provided ONLINE copy | DIEZ-BUILD-DB-before-identity-20261106, ONLINE | yes, owner evidence only |
| zz_cleanup tables exist | 4 | 4 | yes |
| no decision set | 0 | 0 | yes |
| apply script dry run runs | B4 evaluated and transaction rolled back | exit 2, 367 blockers | yes |
| no secrets or committed row evidence | 0 matches, 0 private tracked files | 0 | yes |
