# SC0 Report: Read-Only Audit for Sourcing Phase 1 Spec

**Target Database:** `DIEZ-BUILD-DB` (verified via `SELECT DB_NAME()`)  
**Date:** 21 November 2026  
**Status:** Read-Only Audit Complete. Change no code and no data.

---

## 1. FILE FIT
Metadata inspected via `sys.tables`, `INFORMATION_SCHEMA.COLUMNS`, `sys.indexes`, `sys.check_constraints`, and `sys.triggers` in `DIEZ-BUILD-DB`:

- **`sourcing.tbl_Candidates`**:
  - **Row count:** 0
  - **Columns (13):** `candidate_id` (uniqueidentifier, NOT NULL, DEFAULT `newsequentialid()`), `position_vendor_id` (uniqueidentifier, NOT NULL), `full_name` (nvarchar(200), NOT NULL), `nationality_code` (char(3), NULL), `residence_country_code` (char(3), NULL), `deployment_model_id` (uniqueidentifier, NULL), `family_status` (char(1), NULL), `priority_rank` (tinyint, NULL), `years_experience` (tinyint, NULL), `notice_period_days` (smallint, NULL), `proposed_monthly_salary` (decimal(18,2), NULL), `status` (varchar(15), NOT NULL, DEFAULT `'SUBMITTED'`), `submitted_at` (datetime2, NOT NULL, DEFAULT `sysutcdatetime()`)
  - **Keys & Constraints:**
    - `[PRIMARY KEY] PK_tbl_Candidates` on `(candidate_id)`
    - `[FOREIGN KEY] FK_tC_position_vendor` on `(position_vendor_id)` $\rightarrow$ `sourcing.tbl_Position_Vendors(position_vendor_id)`
    - `[FOREIGN KEY] FK_tC_deployment_model` on `(deployment_model_id)` $\rightarrow$ `vendor.tbl_Deployment_Models(deployment_model_id)`
  - **Check constraints:** None (specifically, no CHECK on `status`)
  - **Indexes:** `PK_tbl_Candidates` (Unique, PK) on `(candidate_id)`, `IX_tCand_pos_vendor` (Non-unique) on `(position_vendor_id)`
  - **Triggers:** None
  - **Rows by status:** 0
  - **Rows with `position_vendor_id` set:** 0 (total rows: 0)

- **`sourcing.tbl_Position_Vendors`**:
  - **Row count:** 0
  - **Columns (6):** `position_vendor_id` (uniqueidentifier, NOT NULL, DEFAULT `newsequentialid()`), `position_id` (uniqueidentifier, NOT NULL), `vendor_id` (uniqueidentifier, NOT NULL), `invited_on` (date, NOT NULL), `submission_deadline` (date, NULL), `status` (varchar(15), NOT NULL, DEFAULT `'INVITED'`)
  - **Keys & Constraints:**
    - `[PRIMARY KEY] PK_tbl_Position_Vendors` on `(position_vendor_id)`
    - `[UNIQUE] UQ_tbl_Position_Vendors` on `(position_id, vendor_id)`
    - `[FOREIGN KEY] FK_tPV_position` on `(position_id)` $\rightarrow$ `requisition.tbl_Requisition_Positions(position_id)`
    - `[FOREIGN KEY] FK_tPV_vendor` on `(vendor_id)` $\rightarrow$ `vendor.tbl_Vendors(vendor_id)`
  - **Check constraints:** None
  - **Indexes:** `PK_tbl_Position_Vendors` (Unique, PK) on `(position_vendor_id)`, `UQ_tbl_Position_Vendors` (Unique) on `(position_id, vendor_id)`
  - **Triggers:** None

- **`sourcing.tbl_Contracts`**:
  - **Row count:** 0
  - **Columns (17):** `contract_id` (uniqueidentifier, NOT NULL, DEFAULT `newsequentialid()`), `contract_no` (varchar(30), NOT NULL), `position_vendor_id` (uniqueidentifier, NOT NULL), `candidate_id` (uniqueidentifier, NOT NULL), `vendor_service_charge_id` (uniqueidentifier, NOT NULL), `start_date` (date, NOT NULL), `end_date` (date, NOT NULL), `charge_basis` (varchar(7), NOT NULL, DEFAULT `'MONTHLY'`), `salary_rate` (decimal(18,2), NOT NULL), `service_charge_rate` (decimal(18,2), NOT NULL), `pension_rate` (decimal(18,2), NOT NULL, DEFAULT 0), `billing_units` (decimal(18,2), NOT NULL), `contract_value` (decimal(18,2), NULL), `status` (varchar(12), NOT NULL, DEFAULT `'ACTIVE'`), `previous_contract_id` (uniqueidentifier, NULL), `terminated_on` (date, NULL), `oracle_po_number` (varchar(30), NULL)
  - **Keys & Constraints:**
    - `[PRIMARY KEY] PK_tbl_Contracts` on `(contract_id)`
    - `[UNIQUE] UQ_tbl_Contracts_no` on `(contract_no)`
    - `[FOREIGN KEY] FK_tCon_candidate` on `(candidate_id)` $\rightarrow$ `sourcing.tbl_Candidates(candidate_id)`
    - `[FOREIGN KEY] FK_tCon_position_vendor` on `(position_vendor_id)` $\rightarrow$ `sourcing.tbl_Position_Vendors(position_vendor_id)`
    - `[FOREIGN KEY] FK_tCon_vsc` on `(vendor_service_charge_id)` $\rightarrow$ `vendor.tbl_Vendor_Service_Charges(vendor_service_charge_id)`
    - `[FOREIGN KEY] FK_tCon_previous_contract` on `(previous_contract_id)` $\rightarrow$ `sourcing.tbl_Contracts(contract_id)`
  - **Check constraints:** None
  - **Indexes:** `PK_tbl_Contracts` (Unique, PK) on `(contract_id)`, `UQ_tbl_Contracts_no` (Unique) on `(contract_no)`, `IX_tCon_pos_vendor` on `(position_vendor_id)`, `IX_tCon_status` on `(status)`
  - **Triggers:** None

- **`vendor.tbl_Vendors`**:
  - **Row count:** 0
  - **Columns (12):** `vendor_id` (uniqueidentifier, NOT NULL, DEFAULT `newsequentialid()`), `code` (varchar(20), NOT NULL), `name` (nvarchar(200), NOT NULL), `trade_license_no` (varchar(50), NULL), `trade_license_expiry` (date, NULL), `trn_number` (varchar(20), NULL), `accreditation_status` (varchar(12), NOT NULL, DEFAULT `'PENDING'`), `contact_email` (varchar(255), NULL), `contact_phone` (varchar(30), NULL), `coordinator_user_id` (uniqueidentifier, NULL), `oracle_supplier_number` (varchar(30), NULL), `is_active` (bit, NOT NULL, DEFAULT 1)
  - **Keys & Constraints:**
    - `[PRIMARY KEY] PK_tbl_Vendors` on `(vendor_id)`
    - `[UNIQUE] UQ_tbl_Vendors_code` on `(code)`
    - `[FOREIGN KEY] FK_tV_coordinator` on `(coordinator_user_id)` $\rightarrow$ `auth.tbl_Users(user_id)`
  - **Check constraints:** None
  - **Indexes:** `PK_tbl_Vendors` (Unique, PK) on `(vendor_id)`, `UQ_tbl_Vendors_code` (Unique) on `(code)`
  - **Triggers:** None

- **`requisition.tbl_Requisition_Lines`**:
  - **Row count:** 8
  - **Columns (22):** `line_id` (uniqueidentifier, NOT NULL, DEFAULT `newsequentialid()`), `requisition_id` (uniqueidentifier, NOT NULL), `line_no` (smallint, NOT NULL), `deployment_id` (uniqueidentifier, NULL), `resources` (smallint, NULL), `category_id` (uniqueidentifier, NULL), `designation_id` (uniqueidentifier, NULL), `months` (smallint, NULL), `max_salary` (decimal(18,2), NULL), `max_salary_grade_id` (uniqueidentifier, NULL), `line_cost` (decimal(18,2), NULL), `status` (varchar(20), NOT NULL, DEFAULT `'DRAFT'`), `budget_status` (varchar(12), NOT NULL, DEFAULT `'UNALLOCATED'`), `created_date` (datetime2, NOT NULL, DEFAULT `sysutcdatetime()`), `modified_date` (datetime2, NULL), `work_type_code` (varchar(20), NULL), `speed_code` (varchar(20), NULL), `hours_code` (varchar(20), NULL), `situation_code` (varchar(20), NULL), `duration_code` (varchar(20), NULL), `cost_basis_code` (varchar(20), NULL), `job_family_id` (varchar(20), NULL)
  - **Keys & Constraints:**
    - `[PRIMARY KEY] PK_Requisition_Lines` on `(line_id)`
    - `[UNIQUE] UQ_ReqLines_No` on `(requisition_id, line_no)`
    - `[FOREIGN KEY] FK_ReqLines_Requisition` on `(requisition_id)` $\rightarrow$ `requisition.tbl_Requisitions(requisition_id)`
  - **Check constraints:** None
  - **Indexes:** `PK_Requisition_Lines` (Unique, PK) on `(line_id)`, `UQ_ReqLines_No` (Unique) on `(requisition_id, line_no)`, `IX_ReqLines_ReqStatus` on `(requisition_id, status)`
  - **Triggers:** None

- **`requisition.tbl_Requisition_Positions`**:
  - **Row count:** 1
  - **Columns (6):** `position_id` (uniqueidentifier, NOT NULL, DEFAULT `newsequentialid()`), `requisition_id` (uniqueidentifier, NOT NULL), `position_no` (smallint, NOT NULL), `status` (varchar(15), NOT NULL, DEFAULT `'OPEN'`), `filled_on` (date, NULL), `line_id` (uniqueidentifier, NULL)
  - **Keys & Constraints:**
    - `[PRIMARY KEY] PK_tbl_Requisition_Positions` on `(position_id)`
    - `[UNIQUE] UQ_tbl_Requisition_Positions_no` on `(requisition_id, position_no)`
    - `[FOREIGN KEY] FK_Pos_Line` on `(line_id)` $\rightarrow$ `requisition.tbl_Requisition_Lines(line_id)`
    - `[FOREIGN KEY] FK_tRP_requisition` on `(requisition_id)` $\rightarrow$ `requisition.tbl_Requisitions(requisition_id)`
  - **Check constraints:** None
  - **Indexes:** `PK_tbl_Requisition_Positions` (Unique, PK) on `(position_id)`, `UQ_tbl_Requisition_Positions_no` (Unique) on `(requisition_id, position_no)`
  - **Triggers:** None

- **Preflight for `docs/sql/sourcing-01-phase-1.sql` (found at `oms-prod-dev/docs/sourcing-01-phase-1.sql`):**
  - Expected prerequisites: `schema sourcing` (EXISTS), `sourcing.tbl_Candidates` (EXISTS), `vendor.tbl_Vendors` (EXISTS), `requisition.tbl_Requisitions` (EXISTS), `requisition.tbl_Requisition_Lines` (EXISTS), `auth.tbl_Users` (EXISTS), `tbl_Candidates.position_vendor_id` (EXISTS), `tbl_Candidates.nationality_code` (EXISTS), `tbl_Candidates.status` (EXISTS), `tbl_Requisition_Lines.line_id` (EXISTS), `auth.tbl_Users.user_id` (EXISTS), `vendor.tbl_Vendors.vendor_id` (EXISTS).
  - Existing check on `tbl_Candidates.status`: None.
  - Added tables (`tbl_Sourcing_Cases`, `tbl_Invitations`, `tbl_Candidate_Files`, `tbl_Sourcing_Decline_Reasons`, `tbl_Sourcing_Events`, `tbl_Reminders_Sent`, `tbl_Sourcing_Settings`, `tbl_Sourcing_Settings_History`): None exist. Clean to create.
  - Added columns to `tbl_Candidates` (15 columns): None exist. Clean to add.
  - Would anything refuse it? No.
  - **End verdict:** File sourcing-01 fits: yes

---

## 2. VENDORS TODAY
- **Count of `vendor.tbl_Vendors` by `is_active` and `accreditation_status`:** 0 rows (table is currently empty).
- **Count with `trade_license_expiry`:** 0.
- **Count of vendor users (`UserType = 'VENDOR'`) per vendor:** 0.
- **Codes of existing vendors:** None (`[]`).
- **Code reading/writing vendors:**
  - Page: `oms-prod-dev/app/app/vendors/page.tsx:1-6` renders `<VendorsWorkspace />` (`oms-prod-dev/components/oms/vendors/VendorsWorkspace.tsx:1-440`).
  - Store: `oms-prod-dev/components/oms/vendors/vendor-ui-store.ts:20-250` reads and writes to browser `localStorage` (`diez-oms-vendors-ui-v1`) initialized with demo seeds (`FALCON_TECH`, `MERIDIAN`, etc.).
  - Backend API: `oms-backend/src/modules/vendor-users/vendor-users.controller.ts:134` exposes `POST /authorization/vendor-users/vendors/:vendorId/deactivate`. No backend CRUD endpoints exist for `vendor.tbl_Vendors` today.

---

## 3. VENDOR PORTAL TODAY
- **Every `/vendor/*` page in `oms-prod-dev` (file, line count) and data used:**
  - `oms-prod-dev/app/vendor/page.tsx` (8 lines): `<VendorDashboardWorkspace />` $\rightarrow$ Fixtures (`@/src/lib/demo-data`)
  - `oms-prod-dev/app/vendor/requisitions/page.tsx` (8 lines): `<VendorRequisitionsWorkspace />` $\rightarrow$ Fixtures (`listVendorRequisitions`)
  - `oms-prod-dev/app/vendor/requisitions/[id]/page.tsx` (15 lines): `<VendorRequisitionDetailWorkspace />` $\rightarrow$ Fixtures (`getVendorRequisition`)
  - `oms-prod-dev/app/vendor/submissions/page.tsx` (15 lines): `<CandidateSubmissionForm />` $\rightarrow$ Fixtures (`@/src/lib/demo-data`)
  - `oms-prod-dev/app/vendor/submissions/history/page.tsx` (12 lines): `<VendorSubmissionHistoryWorkspace />` $\rightarrow$ Fixtures (`listVendorSubmissions`)
  - `oms-prod-dev/app/vendor/submissions/[id]/interview/page.tsx` (15 lines): `<VendorInterviewResponseWorkspace />` $\rightarrow$ Fixtures (`@/src/lib/demo-data`)
  - `oms-prod-dev/app/vendor/contracts/page.tsx` (8 lines): `<VendorContractsWorkspace />` $\rightarrow$ Fixtures (`getVendorContracts`)
  - `oms-prod-dev/app/vendor/rates/page.tsx` (8 lines): `<VendorRateCardsWorkspace />` $\rightarrow$ Fixtures (`@/src/lib/demo-data`)
  - `oms-prod-dev/app/vendor/profile/page.tsx` (8 lines): `<VendorProfileWorkspace />` $\rightarrow$ Fixtures (`@/src/lib/demo-data`)
  - `oms-prod-dev/app/vendor/onboarding/page.tsx` (8 lines): `<VendorOnboardingIndexWorkspace />` $\rightarrow$ Fixtures (`@/src/lib/demo-data`)
  - `oms-prod-dev/app/vendor/onboarding/[onboardingId]/documents/page.tsx` (29 lines): Onboarding docs workspace $\rightarrow$ Fixtures (`@/src/lib/demo-data`)
  - `oms-prod-dev/app/vendor/documents/page.tsx` (8 lines): `<VendorComplianceDocumentsWorkspace />` $\rightarrow$ Fixtures (`@/src/lib/demo-data`)
  - `oms-prod-dev/app/vendor/support/page.tsx` (8 lines): `<VendorSupportWorkspace />` $\rightarrow$ Static client-side state
  - `oms-prod-dev/app/vendor/layout.tsx` (47 lines): Shell layout (`VendorHeader`, `VendorSidebar`)
  - **Summary:** Zero real backend API calls are connected. All pages run on demo fixtures in `oms-prod-dev/src/lib/demo-data/entities.ts`.
- **Vendor login flow & token:**
  - Login endpoint: `POST /api/v1/auth/login` (`oms-backend/src/modules/auth/core/auth-core.controller.ts:40`).
  - Access token minting: `oms-backend/src/modules/auth/core/auth-core.service.ts:332-349` signs `userId`, `username`, `loginSessionId`, `userType`, `email`, `roles`, `permissions`, `scopes`. It does NOT carry `vendorId`.
  - Token validation: `oms-backend/src/modules/auth/strategies/jwt.strategy.ts:45-253` loads live user and returns `CurrentUser` without `vendorId`.
  - `vendor_id` lives on column `auth.tbl_Users.vendor_id`. Sourcing vendor endpoints must resolve `vendor_id` from `auth.tbl_Users WHERE user_id = @userId AND UserType = 'VENDOR'`.
- **Existing vendor permissions & role:**
  - Role held: `VENDOR` (`masters.tbl_Roles`).
  - Permissions assigned to `VENDOR` role: 0 permissions.
  - Sourcing vendor permission (`VENDOR_SOURCING_RESPOND`) does not exist yet.

---

## 4. APPROVAL HOOK
- **File and function:** `oms-backend/src/modules/requisition/adapters/requisition-line.adapter.ts:495`, `async onCompleted(e: CompletedEvent, em: EntityManager): Promise<void>`.
- **What it does today:**
  - Determines status: `APPROVED` $\rightarrow$ `HANDED_OVER`; `REJECTED` $\rightarrow$ `DECLINED`; `WITHDRAWN` $\rightarrow$ `WITHDRAWN`; `EXPIRED`/`CANCELLED` $\rightarrow$ `AUTO_CLOSED` (lines 498-515).
  - Updates line status and `budget_status` in `requisition.tbl_Requisition_Lines` (lines 538-546).
  - Calls `budgetService.lockBudget` on approval; `releaseBudget` on decline/cancel (lines 549-555).
  - Positions: For non-AI routes, checks existing positions count in `requisition.tbl_Requisition_Positions`. If 0, inserts 1..N rows with `status = 'OPEN'` (lines 560-596).
  - Updates header `requisition.tbl_Requisitions` status to `COMPLETED` and sets `handler_user_id` (lines 613-621).
  - Calls `updateHeaderRollup` and `refreshSummary` (lines 640-641).
- **Transaction:** Runs inside the approval engine's atomic database transaction via `em: EntityManager`.
- **How route is read:** Query on `r.chosen_route_code` in `requisition.tbl_Requisitions` joined with lines (line 518). Route codes in `masters.tbl_Contract_Routes`: `AI`, `E` (Expert), `F` (Full Time), `I` (Interim), `L` (Limited Term), `S` (Specific), `X` (Seasonal).
- **Cancel or withdraw path after approval:** Not found. `approval-engine.service.ts:1837` rejects withdrawals once in terminal status (`COMPLETED`). No post-approval cancel/withdraw endpoint exists.

---

## 5. NOTIFICATIONS AND EMAIL
- **In-app notifications:**
  - Service: `NotificationService` (`oms-backend/src/modules/notification/notification.service.ts:79`, `notify()`).
  - Repository: `NotificationRepository` (`oms-backend/src/modules/notification/notification.repository.ts:30-85`).
  - Writes to: `notification.tbl_Notifications`. Supports optional `em?: EntityManager` for in-transaction writes.
- **Outbox:**
  - Table: `approval.tbl_Outbox`.
  - Who writes: `ApprovalEngineService` via `outboxRepo.insertOutbox(...)` (`oms-backend/src/modules/approval/engine/approval-engine.service.ts:616-2105`).
  - Who sends: `OutboxDispatcher` (`oms-backend/src/modules/approval/engine/outbox.dispatcher.ts:110`) claims batches with `UPDLOCK, READPAST`.
  - Existing channels: Only `InAppNotificationSubscriber` (`oms-backend/src/modules/approval/subscribers/in-app-notification.subscriber.ts`) exists; it handles topics starting with `approval.` and inserts into `notification.tbl_Notifications`.
  - Mail configuration: No email dispatcher or SMTP integration exists today. Zero mail settings in `.env` or `.env.example` (env variables: none; email is unconfigured).

---

## 6. FILES
- **Class & File:**
  - High-level: `EmployeePrivateFileStore` (`oms-backend/src/modules/employees/documents/employee-private-file-store.service.ts:1-206`).
  - Low-level: `FileStorage` interface (`oms-backend/src/modules/file-storage/file-storage.interface.ts:15-63`) implemented in `FileStorageModule` (`oms-backend/src/modules/file-storage/file-storage.module.ts`).
- **Providers supported:** `'local'`, `'sftp'`, `'ftps'` (`file-storage.config.ts:3`).
- **Environment variables:** `FILES_PROVIDER`, `FILES_MASTER_KEY`, `FILES_KEY_ID`, `LOCAL_STORAGE_ROOT`, `FTP_ROOT`, `FTP_HOST`, `FTP_PORT`, `FTP_USER`, `FTP_PASSWORD`, `FTP_PRIVATE_KEY_PATH`, `FTP_HOST_KEY_SHA256`, `FTP_ALLOW_PLAINTEXT`, `FILES_POOL_SIZE`.
- **How streamed back:** `DocumentDownloadService` (`oms-backend/src/modules/employees/documents/document-download.service.ts:100-188`) decrypts via `decryptFile` (AES-256-GCM envelope encryption) and returns `{ buffer, contentType, filename, size }`. Controller streams via `res.set({ 'Content-Type': ..., 'Content-Disposition': 'attachment' }).send(buffer)`.
- **Virus & content checks:** Magic bytes inspection (`detectType` in `employee-private-file-store.service.ts:33-65` checks `%PDF-`, PNG, JPEG headers; max size 10MB). No external antivirus scanner is installed.
- **Can it store files not tied to an employee:** Low-level `FileStorage` is entity-agnostic. However, `EmployeePrivateFileStore` and `employee.tbl_Files` are strictly coupled to employee records. For sourcing, `sourcing.tbl_Candidate_Files` is created by `sourcing-01-phase-1.sql` to track file storage keys independently.

---

## 7. JOBS
- **Scheduler:** NestJS `@nestjs/schedule` (`@Cron(...)` decorators, e.g. `retention.service.ts:19`, `employee-jobs.service.ts:301`). Alternatively, triggered via HTTP endpoints on internal controllers (`POST /internal/jobs/approval-sla` in `oms-backend/src/modules/approval/engine/jobs.controller.ts:33`).
- **Locking:** Application locks via `sp_getapplock` (`sys.sp_getapplock @Resource = ..., @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = ...`), as seen in `request-flow.repository.ts:504` and `identity.repository.ts:44`.
- **How to add one:** Create a service method decorated with `@Cron('0 */15 * * * *')` (every 15 min), acquiring `sp_getapplock` within the job transaction before scanning deadlines.

---

## 8. SETTINGS
- **Requisition settings:**
  - Registry: `oms-backend/src/modules/requisition/settings/settings.registry.ts:16-236` (`REQUISITION_SETTINGS_REGISTRY`).
  - Repository: `oms-backend/src/modules/requisition/catalog/settings.repository.ts:16-89` (`RequisitionSettingsRepository`).
- **AC1 status:** Confirmed: AC1 has NOT been started. No `approval.tbl_Approval_Settings` table or AC1 files exist.
- **Generic settings helper:** Not found. Settings repositories are module-specific (`requisition.tbl_Requisition_Settings`, `auth.tbl_Security_Settings`). Sourcing settings will follow this pattern using `sourcing.tbl_Sourcing_Settings` and `sourcing.tbl_Sourcing_Settings_History`.

---

## 9. ROLES AND PERMISSIONS
- **Role `PROCUREMENT`:** Exists (`role_id: '68AA9343-481C-4ACD-A153-C5805606802C'`, `role_code: 'PROCUREMENT'`, `role_name: 'Procurement Team'`, `is_active: true` in `masters.tbl_Roles`).
- **`SOURCING_*` permissions:** None exist today (0 rows in `masters.tbl_Permissions`).
- **Role/Permission seeding pattern:** MERGE/INSERT into `masters.tbl_Permissions (permission_id, permission_code, module_name, Description)` and `masters.tbl_Role_Permissions (role_id, permission_id)` as implemented in `setup-test-db.ts:122` and `run-hv1-migration.ts:598`.
- **Controller permission declaration:** `@UseGuards(JwtAuthGuard, PermissionGuard)` with `@RequirePermissions('PERMISSION_CODE')` (e.g. `@RequirePermissions('SOURCING_MANAGE_OWN')`).
- **Persona seed:**
  - File: `oms-backend/scripts/setup-df-personas.ts` and `SEEDED_USERS_CREDENTIALS.md`.
  - Persona codes: 16 canonical demo users (`mariam.almansoori`, `ahmed.alzaabi`, `rashid.alfalasi`, `hessa.alqassimi`, `omar.alhashmi`, `fatima.almarri`, `khalid.alsuwaidi`, `youssef.alblooshi`, `mona.alshamsi`, `aisha.alnuaimi`, `rashid.almansoori`, `salma.alketbi`, `noura.almazrouei`, `yousef.alfalasi`, `ahmed.aldhaheri`, `layla.hassan`).
  - Passwords: Set from environment variable `E2E_PERSONA_PASSWORD` (default fallback `Demo@2026!`).
  - `CK_Users_Identity` on `auth.tbl_Users`: requires `([UserType]='INTERNAL' AND [vendor_id] IS NULL AND ([linked_employee_id] IS NOT NULL OR nullif(ltrim(rtrim([identity_exception_reason])),N'') IS NOT NULL))`. The persona seed satisfies this by linking to employee records or setting `identity_exception_reason = 'Development persona'`.

---

## 10. COUNTRIES
- **Database table:** Not found. There is no dedicated master table for countries or nationalities in `DIEZ-BUILD-DB` (no `masters.tbl_Countries`, no `masters.tbl_Nationalities`).
- **Codes:**
  - In `sourcing.tbl_Candidates`: `nationality_code char(3)`, `residence_country_code char(3)` (ISO 3166-1 alpha-3, e.g. `ARE`, `IND`, `GBR`).
  - In `employee.tbl_Employee_Personal`: stored as plain country text names (`'India'`, `'United Arab Emirates'`).
  - In frontend `CountryBox.tsx`: `DEFAULT_COUNTRIES` uses ISO alpha-2 (`AE`, `SA`, `IN`, `US`).
  - Sourcing module requires an in-code ISO 3166-1 alpha-3 lookup list (`ARE`, `IND`, etc.) to serve Section 8.2 contract.

---

## 11. FRONT END
- **Navigation config:** `oms-prod-dev/lib/navigation/internal-nav.ts:1-805`. `getFilteredNavGroups` evaluates `requiredPermission`, `requiredRole`, or `isPermitted(ctx)`. Rendered by `oms-prod-dev/components/ui/layouts/InternalSidebar.tsx:1-459`.
- **Existing components:**
  - Dialog: `components/ui/dialog.tsx`
  - Toast: `components/ui/sonner.tsx`, `components/ui/halo-toast.tsx`
  - Table: `components/ui/table.tsx`
  - Tabs: `components/ui/tabs.tsx`, `components/ui/halo-tabs.tsx`
  - File drop/upload: `components/oms/employees/form-kit/FileDropZone.tsx`
  - Chips / Badges: `components/ui/badge.tsx`, `components/oms/employees/form-kit/ChipGroup.tsx`
- **API client file:** `oms-prod-dev/lib/api/axios.ts` (Axios client with cookie / auth interceptors) and `oms-prod-dev/lib/api/backend-proxy.ts` (Next.js BFF route handler forwarding to `BACKEND_BASE_URL`).
- **`globals.css` token names:**
  - Brand: `--primary` (#4AB7B6), `--secondary` (#262C50), `--accent` (#7474C1).
  - Tonal: `--primary-dark`, `--primary-light`, `--primary-tint`, `--secondary-dark`, `--secondary-light`, `--secondary-tint`, `--accent-dark`, `--accent-light`, `--accent-tint`.
  - Neutrals: `--background` (#FAFAF8), `--surface` (#FFFFFF), `--surface-2` (#F3F2EF), `--border` (#DDD9D2), `--text-primary` (#1A1F3D), `--text-secondary` (#5B5F72), `--text-muted` (#595D6B).
  - Semantics: `--success` (#2E7D32), `--warning` (#ED6C02), `--danger` (#C62828), `--info` (#4AB7B6).
  - Sidebar: `--sidebar`, `--sidebar-foreground`, `--sidebar-border`, `--sidebar-accent`, `--sidebar-accent-foreground`, `--sidebar-ring`.
- **Existing `/app/procurement` placeholder page:** `oms-prod-dev/app/app/procurement/page.tsx:1-31` renders `<ModuleUnderDevelopment moduleName="Procurement & Sourcing Portal" ... />`.

---

## File sourcing-01 fits
File sourcing-01 fits: yes

---

## Contract gaps
1. **No countries/nationalities master table in database:** Section 8.2 contract returns `{ code: "ARE", name: "United Arab Emirates" }`, but no `masters.tbl_Countries` exists in `DIEZ-BUILD-DB`. ISO 3166-1 alpha-3 data must be provided as a static in-memory/JSON lookup in the sourcing module or seeded in SC1.
2. **`CurrentUser` / JWT lacks `vendorId`:** Current JWT claims and `CurrentUser` interface contain `userId`, `email`, `userType`, `roles`, `permissions`, `scopes`, but NOT `vendorId`. Section 8.2 requires deriving `vendorId` from the authenticated vendor user; backend sourcing module must resolve `vendor_id` from `auth.tbl_Users` by `userId` for `UserType = 'VENDOR'`.
3. **No post-approval cancel/withdraw API:** Spec R4 defines case cancellation when a requisition is cancelled/withdrawn after approval, but the approval engine currently forbids withdrawals on terminal/completed instances (`approval-engine.service.ts:1837`).
4. **Email dispatcher not implemented:** Spec R13 requires queuing email when `vendor_email_enabled` is true, but no email dispatcher exists; only `EMAIL_SKIPPED_NOT_CONFIGURED` event is handled.

---

## Risks
1. **`position_vendor_id` in `tbl_Candidates`:** Has an existing FK to `sourcing.tbl_Position_Vendors(position_vendor_id)`. Altering it to NULL-able succeeds because there are 0 candidate rows in `DIEZ-BUILD-DB`, but phase 2 logic must ensure candidate award links back to a position vendor.
2. **Pre-existing test suite errors:** `tsc --noEmit` on `oms-backend` reports 178 pre-existing TypeScript errors across 36 test/spec files. All new sourcing module files must maintain 0 new errors.

---

## Safe to proceed after the file: yes or no
Safe to proceed after the file: yes
