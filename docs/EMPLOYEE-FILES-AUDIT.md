# Employee Files and Documents Audit (DF0)

> **Audit Date:** 3 November 2026  
> **Status:** Discovery Complete (Read-Only)  
> **Target Spec:** `docs/EMPLOYEE-DOCUMENTS-FTP-MODULE.md`  
> **House Rules Checked:** Section 10.2 (Evidence Rules, Parameterised SQL, Controller→Service→Repository, DTOs, Security, Zero Secrets in Code/Logs)  
> **Repositories Audited:** `oms-backend` (NestJS 11 Authoritative API & DB) · `oms-prod-dev` (Next.js 16 Presentation & BFF)  
> **Target Database:** Live Azure SQL Server `DIEZ-BUILD-DB` (employee schema)

---

## 1. Existing Files and Documents Code (EM5, HV6)

### 1.1 Services, Repositories, Controllers, and DTOs
- **EM5 Legacy Local-Disk Implementation:**
  - Controller: `oms-backend/src/modules/employees/documents/employee-document-create.controller.ts:86–125` (`EmployeeDocumentCreateController`, handles `POST /workforce/employees/:id/documents`).
  - Guard: `oms-backend/src/modules/employees/documents/employee-document-create.controller.ts:45–83` (`EmployeeDocumentCreateGuard`, checks `EMPLOYEE_DOCUMENT_MANAGE`).
  - Service: `oms-backend/src/modules/employees/documents/employee-document-create.service.ts:86–522` (`EmployeeDocumentCreateService`).
  - Local Disk Store: `oms-backend/src/modules/employees/documents/employee-private-file-store.service.ts:101–231` (`EmployeePrivateFileStore`).
  - DTO: `oms-backend/src/modules/employees/documents/employee-document-create.dto.ts:4–157` (`EmployeeDocumentCreateDto`, `parseEmployeeDocumentCreate`).
- **HV6 Azure Blob Implementation:**
  - Module: `oms-backend/src/modules/employees/documents/employee-documents.module.ts:20–38` (`EmployeeDocumentsV2Module`).
  - Controller: `oms-backend/src/modules/employees/documents/employee-document.controller.ts:42–166` (`EmployeeDocumentV2Controller`, handles `POST :id/documents`, `DELETE :id/documents/:documentId`, `GET :id/documents/:documentId/download`, `GET :id/files/:fileId/download`, `POST :id/photo`).
  - Service: `oms-backend/src/modules/employees/documents/employee-document.service.ts:234–1240` (`EmployeeDocumentV2Service`).
  - Storage Service: `oms-backend/src/modules/employees/documents/employee-azure-blob-store.service.ts:77–281` (`EmployeeAzureBlobStore`).
  - Spec / Tests: `oms-backend/src/modules/employees/documents/employee-documents.hv6.spec.ts:1–715` (unit test suite with mock storage double).
- **Module Wiring & Activation:**
  - `oms-backend/src/modules/employees/employees.module.ts:224–226, 280–282, 355–361, 388–390, 418–421`: In `EmployeesModule.forOms()`, document support is gated behind `process.env.ENABLE_EMPLOYEE_DOCUMENT_API === 'true'`. When enabled, it wires the legacy `EmployeeDocumentCreateController`, `EmployeeDocumentCreateService`, and `EmployeePrivateFileStore`.
  - `EmployeeDocumentsV2Module` is **NOT** imported in `EmployeesModule` or `AppModule` (`oms-backend/src/app.module.ts:49, 99`). It was authored during HV6 but remains unwired into the primary DI graph.

### 1.2 Storage Provider Interface
- **Status:** **NOT FOUND**.
- Neither `EmployeePrivateFileStore` nor `EmployeeAzureBlobStore` implements a common `FileStorage` interface.
- `EmployeePrivateFileStore` exposes `store()`, `remove()`, and `read()`.
- `EmployeeAzureBlobStore` exposes `upload()`, `download()`, and `exists()`.
- A generic provider interface (`ensureDir`, `putAtomic`, `get`, `exists`, `size`, `list`, `rename`, `healthCheck`, `deleteStaging`) does not exist and must be built in `src/modules/file-storage`.

### 1.3 Multer vs Stream Handling
- **Status:** In-memory buffering via Express/Multer `FileInterceptor`.
- `employee-document-create.controller.ts:94–101`: `@UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024, files: 1 } }))`.
- `employee-document.controller.ts:50–56, 141–147`: `@UseInterceptors(FileInterceptor('file', { limits: { fileSize: EMPLOYEE_FILE_MAX_BYTES } }))`.
- Neither implementation streams files to disk or storage; both load the full file into memory (`file.buffer`).

### 1.4 Size and Magic-Byte Checks
- **Built in `EmployeePrivateFileStore`** (`oms-backend/src/modules/employees/documents/employee-private-file-store.service.ts:42–84, 143–170`):
  - Max bytes: `10 * 1024 * 1024` (10 MB).
  - Magic bytes: `%PDF-` (`0x25, 0x50, 0x44, 0x46, 0x2d`), PNG (`0x89504e470d0a1a0a`), JPEG (`0xff, 0xd8, 0xff`).
  - Strict extension validation against detected type.
- **Built in `EmployeeAzureBlobStore`** (`oms-backend/src/modules/employees/documents/employee-azure-blob-store.service.ts:44–74`):
  - Checks `%PDF-`, PNG, and JPEG magic bytes.
  - Dimension cap, PDF page cap, and image stripping/EXIF removal are **NOT FOUND** (planned in DF3/DF6).

### 1.5 Download Path and Audit
- **Controller Paths:**
  - `GET /workforce/employees/:id/documents/:documentId/download` (`employee-document.controller.ts:95–115`).
  - `GET /workforce/employees/:id/files/:fileId/download` (`employee-document.controller.ts:117–137`).
- **Service Implementation:** `employee-document.service.ts:970–1065`.
  - Authorizes actor via `this.authorize()`.
  - Resolves metadata via SQL query on `employee.tbl_Employee_Document` and `employee.tbl_Employee_File`.
  - Checks `EMPLOYEE_HISTORY_VIEW` if document is closed/superseded/deleted (`lines 1045–1058`).
  - Downloads buffer from `EmployeeAzureBlobStore`.
- **Audit Logging:** **NOT FOUND on download**.
  - No audit entry is created in `tbl_Employee_Audit_Log` or anywhere during download.
  - No `tbl_Employee_File_Event` table exists today.

### 1.6 Retention Hook & Expiry Job
- **Retention Hook:**
  - `oms-backend/src/modules/retention/retention.repository.ts:10–50`: Retention job only purges auth security tables (`tbl_Security_Events`, `tbl_Login_History`, `tbl_Logout_History`, `tbl_Failed_Login_Attempts`, `tbl_Login_Sessions`). It has **no hook** into employee documents or files.
- **Expiry Job:**
  - Service: `oms-backend/src/modules/employees/directory/employee-jobs.service.ts:63–99, 214–275`.
  - Controller: `oms-backend/src/modules/employees/directory/employee-jobs.controller.ts:41–55` (`POST /internal/jobs/employee-document-expiry/run`).
  - Cron: `@Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT, { name: 'employee-document-expiry', timeZone: 'Asia/Dubai' })`.
  - Queries `employee.vw_Document_Current` joining `vw_Assignment_Current` and `tbl_Employee`.
  - Checks fixed thresholds `DATEDIFF(...) IN (30, 7, 0)`.
  - Notifications deduplicated deterministically via 52-bit integer `sourceEventId` (`lines 46–60`).
  - **Planned vs Built:** Dynamic per-type `warn_days` (e.g., 60, 90) does **not** exist. Compliance checking for missing mandatory documents does **not** exist.

---

## 2. Live Database Analysis (`DIEZ-BUILD-DB`)

### 2.1 Actual Columns of `employee.tbl_Employee_Document`
Queried directly against `DIEZ-BUILD-DB`:

| Column | Type | Nullable | Default | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `document_id` | `uniqueidentifier` | NO | `(newsequentialid())` | PK |
| `employee_id` | `uniqueidentifier` | NO | NULL | FK to `tbl_Employee` |
| `family_member_id` | `uniqueidentifier` | YES | NULL | FK to `tbl_Employee_Family` |
| `document_type` | `nvarchar(100)` | NO | NULL | Free text |
| `document_code` | `nvarchar(50)` | NO | NULL | Old legacy code |
| `document_number` | `nvarchar(150)` | NO | NULL | Plaintext |
| `document_status` | `varchar(12)` | NO | `('ACTIVE')` | 'ACTIVE' or 'IDLE' |
| `issue_date` | `date` | YES | NULL | UI "Valid from" |
| `expiry_date` | `date` | YES | NULL | Expiry |
| `place_issued` | `nvarchar(150)` | YES | NULL | Issue location |
| `file_id` | `uniqueidentifier` | NO | NULL | FK to `tbl_Employee_File` |
| `is_current` | `bit` | NO | `((1))` | Head indicator |
| `attr1` .. `attr5` | `nvarchar(100)` | YES | NULL | Extensibility |
| `is_active` | `bit` | NO | `((1))` | Active flag |
| `is_deleted` | `bit` | NO | `((0))` | Soft delete |
| `created_by` | `nvarchar(100)` | YES | NULL | Audit |
| `created_date` | `datetime2` | NO | `(sysutcdatetime())` | Timestamp |
| `modified_by` | `nvarchar(100)` | YES | NULL | Audit |
| `modified_date` | `datetime2` | YES | NULL | Timestamp |
| `row_version` | `timestamp` | NO | NULL | Row versioning |
| `item_key` | `uniqueidentifier` | NO | NULL | **HV Column** |
| `effective_from` | `date` | NO | NULL | **HV Column** |
| `effective_to` | `date` | YES | NULL | **HV Column** |
| `created_version` | `int` | NO | NULL | **HV Column** |
| `closed_version` | `int` | YES | NULL | **HV Column** |
| `superseded_version` | `int` | YES | NULL | **HV Column** |
| `family_item_key` | `uniqueidentifier` | YES | NULL | **HV Reference** |
| `file_item_key` | `uniqueidentifier` | YES | NULL | **HV Reference** |

### 2.2 Actual Columns of `employee.tbl_Employee_File`
Queried directly against `DIEZ-BUILD-DB`:

| Column | Type | Nullable | Default | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `file_id` | `uniqueidentifier` | NO | `(newsequentialid())` | PK |
| `employee_id` | `uniqueidentifier` | NO | NULL | FK to `tbl_Employee` |
| `file_category` | `varchar(30)` | NO | NULL | Category |
| `original_filename` | `nvarchar(255)` | NO | NULL | Filename |
| `storage_provider` | `varchar(20)` | NO | NULL | Restricted by CK |
| `storage_container` | `nvarchar(100)` | NO | NULL | Container |
| `storage_key` | `nvarchar(500)` | NO | NULL | Blob / Path key |
| `content_type` | `varchar(100)` | NO | NULL | MIME type |
| `file_size_bytes` | `bigint` | NO | NULL | File size |
| `checksum_sha256` | `varchar(64)` | NO | NULL | Hex checksum |
| `is_active` | `bit` | NO | `((1))` | Active flag |
| `is_deleted` | `bit` | NO | `((0))` | Soft delete |
| `created_by` | `nvarchar(100)` | YES | NULL | Audit |
| `created_date` | `datetime2` | NO | `(sysutcdatetime())` | Timestamp |
| `modified_by` | `nvarchar(100)` | YES | NULL | Audit |
| `modified_date` | `datetime2` | YES | NULL | Timestamp |
| `row_version` | `timestamp` | NO | NULL | Row versioning |
| `item_key` | `uniqueidentifier` | NO | NULL | **HV Column** |
| `effective_from` | `date` | NO | NULL | **HV Column** |
| `effective_to` | `date` | YES | NULL | **HV Column** |
| `created_version` | `int` | NO | NULL | **HV Column** |
| `closed_version` | `int` | YES | NULL | **HV Column** |
| `superseded_version` | `int` | YES | NULL | **HV Column** |

### 2.3 Staging and Variant Tables
- `tbl_Employee_File_Staging`: **NOT FOUND**.
- `tbl_Employee_File_Variant`: **NOT FOUND**.
- `tbl_Employee_File_Event`: **NOT FOUND**.
- `masters.tbl_Employee_Document_Type`: **NOT FOUND**.

### 2.4 Live Constraints and Indexes
- **`tbl_Employee_Document`:**
  - `PK_tbl_Employee_Document`: Clustered unique on `document_id`.
  - `IX_EmployeeDocument_Dates`: Nonclustered on `(employee_id, is_active, is_deleted, expiry_date)`.
  - `IX_EmployeeDocument_Family`: Nonclustered on `family_member_id`.
  - `IX_EmployeeDocument_File`: Nonclustered on `file_id`.
  - `IX_tbl_Employee_Document_Open`: Nonclustered filtered on `(employee_id, item_key)` where `effective_to IS NULL AND superseded_version IS NULL`.
  - `IX_tbl_Employee_Document_Version`: Nonclustered on `(employee_id, created_version)`.
  - `UX_EmployeeDocument_CurrentCode`: Nonclustered unique filtered on `(employee_id, document_type, document_code)` where `is_current = 1 AND is_active = 1 AND is_deleted = 0`.
  - `UX_tbl_Employee_Document_OpenItem`: Nonclustered unique filtered on `(employee_id, item_key)` where `effective_to IS NULL AND superseded_version IS NULL`.
  - `CK_EmployeeDocument_Dates`: `([issue_date] IS NULL OR [expiry_date] IS NULL OR [expiry_date]>=[issue_date])`.
  - `CK_EmployeeDocument_Status`: `([document_status]='IDLE' OR [document_status]='ACTIVE')`.
  - `CK_EmployeeDocument_RequiredText`: `(len(ltrim(rtrim([document_type])))>(0) AND len(ltrim(rtrim([document_code])))>(0) AND len(ltrim(rtrim([document_number])))>(0))`.
  - `CK_tbl_Employee_Document_EffectiveDates`: `([effective_to] IS NULL OR [effective_to]>=[effective_from])`.
  - `CK_tbl_Employee_Document_ClosedVersion`: `([effective_to] IS NULL AND [closed_version] IS NULL OR [effective_to] IS NOT NULL AND [closed_version] IS NOT NULL)`.
- **`tbl_Employee_File`:**
  - `PK_tbl_Employee_File`: Clustered unique on `file_id`.
  - `IX_tbl_Employee_File_Open`: Nonclustered filtered on `(employee_id, item_key)` where `effective_to IS NULL AND superseded_version IS NULL`.
  - `IX_tbl_Employee_File_Version`: Nonclustered on `(employee_id, created_version)`.
  - `UQ_EmployeeFile_Storage`: Nonclustered unique on `(storage_provider, storage_container, storage_key)`.
  - `UX_EmployeeFile_Employee_FileId`: Nonclustered unique on `(employee_id, file_id)`.
  - `UX_tbl_Employee_File_OpenItem`: Nonclustered unique filtered on `(employee_id, item_key)` where `effective_to IS NULL AND superseded_version IS NULL`.
  - `CK_EmployeeFile_Category`: `([file_category]='OTHER' OR [file_category]='TENANCY' OR [file_category]='EXPERIENCE' OR [file_category]='QUALIFICATION' OR [file_category]='DOCUMENT' OR [file_category]='FAMILY_PHOTO' OR [file_category]='PROFILE_PHOTO')`.
  - `CK_EmployeeFile_Size`: `([file_size_bytes]>(0))`.
  - `CK_EmployeeFile_Provider`: `([storage_provider]='S3' OR [storage_provider]='AZURE_BLOB')`. *(⚠️ Critical conflict: see Section 9)*.
  - `CK_EmployeeFile_Name`: `(len(ltrim(rtrim([original_filename])))>(0))`.
  - `CK_tbl_Employee_File_EffectiveDates`: `([effective_to] IS NULL OR [effective_to]>=[effective_from])`.
  - `CK_tbl_Employee_File_ClosedVersion`: `([effective_to] IS NULL AND [closed_version] IS NULL OR [effective_to] IS NOT NULL AND [closed_version] IS NOT NULL)`.

### 2.5 Live Row Counts & Distinct Values
- `employee.tbl_Employee`: **72 rows**.
- `employee.tbl_Employee_Document`: **0 rows**.
- `employee.tbl_Employee_File`: **0 rows**.
- Distinct values of `document_type`: **0 distinct values** (table is currently empty).
- Distinct values of `storage_provider`: **0 distinct values** (table is currently empty).

### 2.6 How Family Documents and Photos Reference Files
- **Employee Profile Photo:**
  - `employee.tbl_Employee.profile_photo_file_id` -> FK to `employee.tbl_Employee_File.file_id`.
  - `employee.tbl_Employee_Core.profile_photo_item_key` -> points to `employee.tbl_Employee_File.item_key`.
- **Family Member Documents & Photos:**
  - `employee.tbl_Employee_Family.photo_file_id` -> FK to `employee.tbl_Employee_File.file_id`.
  - `employee.tbl_Employee_Family.photo_item_key` -> points to `employee.tbl_Employee_File.item_key`.
  - `employee.tbl_Employee_Document.family_member_id` -> FK to `employee.tbl_Employee_Family.family_member_id`.
  - `employee.tbl_Employee_Document.family_item_key` -> points to `employee.tbl_Employee_Family.item_key`.
  - `employee.tbl_Employee_Document.file_id` -> FK to `employee.tbl_Employee_File.file_id`.
  - `employee.tbl_Employee_Document.file_item_key` -> points to `employee.tbl_Employee_File.item_key`.
- **Other Attachments:**
  - `employee.tbl_Employee_Tenancy.attachment_file_id` -> FK to `employee.tbl_Employee_File.file_id`.

### 2.7 Whether HV Has Converted These Tables
- **YES.** HV (specifically Phase HV1/HV2 migration `ccf2aa5` and script `run-hv1-migration.ts`) has **already converted both `tbl_Employee_Document` and `tbl_Employee_File`**.
- Both tables have `item_key`, `effective_from`, `effective_to`, `created_version`, `closed_version`, and `superseded_version`.
- Both tables participate in `canonical-profile.ts` and `table-registry.ts` and are included in state hash calculation.

---

## 3. History and Versioning (HV) Status

### 3.1 Status of Phases HV0 to HV12
All 13 HV phases (HV0 through HV12) exist in the codebase:
- **HV0 (Discovery):** Documented in `docs/EMPLOYEE-HISTORY-AND-VERSIONING.md:241`.
- **HV1 (Schema, Guards, Views):** Commit `ccf2aa5` (`run-hv1-migration.ts`, views `vw_Document_Current`, `vw_File_Current`, triggers).
- **HV2 (Temporal Core & ChangeSet):** Commit `45b1d78` (`change-set.service.ts`, `canonical-profile.ts`, `table-registry.ts`).
- **HV3 (History Reads):** Commit `706e596` (`employee-history.controller.ts`, `employee-history.service.ts`).
- **HV4 (Create Path as Version 1):** Commit `3e33edf` (`employee-create.service.ts` initializes version 1).
- **HV5 (Mutation Path):** Commit `95ee6f1` (`employee-mutation.service.ts` version increments).
- **HV6 (Versioned Documents & Files):** Commit `9c859d2` (`employee-document.service.ts`, `employee-documents.hv6.spec.ts`).
- **HV7 (Rollback, Archive, Reinstate):** Commit `e6976c5` (`rollback-planner.ts`, rollback endpoints).
- **HV8 (External Readers & Effective Changes Job):** Commit `aff1fe0` (`employee-effective-changes` daily job).
- **HV9 (Hardening & Invariants):** Commit `b39a8a1` (`history-invariants-t15-db.spec.ts`, `temporal-guards-t8.spec.ts`).
- **HV10 (Frontend History UI):** Commit `2fe1ba3` in `oms-prod-dev` (`EmployeeHistoryTab.tsx`).
- **HV11 (End-to-End Verification):** Commit `8b5f619` (`docs/EMPLOYEE-HISTORY-ACCEPTANCE.md`).
- **HV12 (Docker Test DB Suite):** `oms-backend/scripts/setup-test-db.ts` and `npm run test:db` in `package.json`.

### 3.2 ChangeSet API Signature
Defined in `oms-backend/src/modules/employees/history/change-set.service.ts:49–77` and `history.types.ts:49–81`:

```typescript
async executeChangeSet(
  request: ChangeSetRequest,
  existingRunnerOrManager?: QueryRunner | EntityManager
): Promise<ChangeSetResult>
```

Where `ChangeSetRequest` is:
```typescript
export interface ChangeSetRequest {
  employeeId: string;
  expectedVersion: number;
  effectiveDate?: string; // YYYY-MM-DD (Asia/Dubai, defaults to today)
  changeType?: 'CREATE' | 'UPDATE' | 'ARCHIVE' | 'ROLLBACK' | 'MIGRATION';
  reason?: string;
  actor: string;
  idempotencyKey?: string;
  correlationId?: string;
  operations: ChangeSetOperationItem[];
  rolledBackToVersion?: number;
  employeeCode?: string;
  isActive?: boolean;
}
```

### 3.3 How a Document is Added, Ended, and Rolled Back Today
- **Adding a Document** (`employee-document.service.ts:430–750`):
  1. Validates file magic bytes and checks permissions (`EMPLOYEE_DOCUMENT_MANAGE`).
  2. Uploads file to Azure Blob (`this.storage.upload(...)`).
  3. Inside SQL transaction with UPDLOCK on parent `tbl_Employee`:
     - Checks `expectedVersion` against `tbl_Employee.current_version_no`.
     - Allocates `newVersionNo = parent.current_version_no + 1`.
     - If previous active document of same `(employee_id, document_type, family_member_id)` exists:
       - If `effective_from === today`: supersedes old row (`superseded_version = newVersionNo`).
       - If `effective_from < today`: closes old row (`effective_to = yesterday`, `closed_version = newVersionNo`).
     - Inserts new row into `employee.tbl_Employee_Document` with new `item_key`, `effective_from = effectiveDate`, `created_version = newVersionNo`.
     - Inserts new row into `employee.tbl_Employee_File` with new `item_key`, `created_version = newVersionNo`.
     - Increments parent `tbl_Employee.current_version_no`.
     - Calculates new state hash using `canonicalProfile` and inserts `tbl_Employee_Version` and `tbl_Employee_Version_Change`.
- **Ending a Document** (`employee-document.service.ts:834–930`):
  1. Checks `expectedVersion` under parent employee lock.
  2. Allocates `newVersionNo = parent.current_version_no + 1`.
  3. If `effective_from === today`: calls `repo.supersedeTemporalRow(...)` setting `superseded_version = newVersionNo`.
  4. If `effective_from < today`: calls `repo.closeTemporalRow(...)` setting `effective_to = yesterday`, `closed_version = newVersionNo`.
  5. Inserts version record and audit entry.
  6. **Files are never touched or deleted on disk/remote.**
- **Rolling Back a Document** (`change-set.service.ts:1030–1168` and `rollback-planner.ts:28–150`):
  1. `planRollback` inspects the state of `tbl_Employee_Document` and `tbl_Employee_File` at `targetVersion`.
  2. Any document row introduced after `targetVersion` is superseded (`superseded_version = newVersionNo`).
  3. Any document row active at `targetVersion` that was closed/ended is restored as a new row (`created_version = newVersionNo`, retaining the original `item_key`).
  4. Database rows are updated in place; **no file moves, deletes, or remote storage operations occur.**

---

## 4. Create Path: DTOs, Service, and Frontend

### 4.1 Backend Create DTO and Service
- **DTOs:**
  - `oms-backend/src/modules/employees/create/create-employee.dto.ts:89–98` (`CreateEmployeeDto` with `EmployeeOverviewDto` and `EmployeeExtrasDto`).
  - `oms-backend/src/modules/employees/create/employee-create.dto.ts:46–72` (`Em4CreateEmployee`).
  - `oms-backend/src/modules/employees/create/employee-create-history.dto.ts:1–381` (`Em4HistorySections`: supports `family`, `qualifications`, `experience`, `skills`).
  - **Neither DTO accepts a `documents` array or a `photo` property.**
- **Service:**
  - `oms-backend/src/modules/employees/create/employee-create.service.ts:1–1431`.
  - Executes employee creation as version 1 via `ChangeSetService`.
  - Validates organization units, dates, and duplicate employee codes.
  - Documents and photo are **completely absent** from the create transaction.

### 4.2 Frontend Create Flow & Two-Step Upload
- **Create Page & Connector:**
  - `oms-prod-dev/components/oms/employees/EmployeeCreateConnector.tsx:8–36`: Mounts `<EmployeeFormShell mode="create">`. On save, calls `buildEmployeeCreatePayload(data)` and posts JSON to `createOmsEmployee(payload)`.
  - `oms-prod-dev/lib/employees/form/create-payload.ts:430–544`: Collects form data into JSON. It contains **no documents payload** and **no photo payload**.
- **Step 4 (Documents Wizard Step):**
  - `oms-prod-dev/components/oms/employees/shell/Step4.tsx:41–45, 81–100, 500–605`.
  - Holds files in local React state: `const [draftFiles, setDraftFiles] = useState(...)`.
  - Drops read text locally (`reader.readAsText(file)`).
  - Footer (lines 586–600) offers "Skip for now" or "Continue to Benefits →".
  - Draft files are held purely in memory and are **never transmitted** to the backend.
  - **Two-step upload (staging -> analyze -> commit) is NOT BUILT.**

### 4.3 Browser Drafts
- **Draft Store Implementation:** `oms-prod-dev/lib/employees/form/draft-store.ts:18–40` (implements browser `sessionStorage` backing with key prefix `diez-oms-employee-draft-v4:`).
- **Disabled in UI:** `oms-prod-dev/components/oms/employees/shell/EmployeeFormShell.tsx:195–204`:
  ```typescript
  // Browser draft storage disabled for live Employee PII.
  const handleSaveDraft = useCallback(async () => {
    setDraftStatus("unsaved");
    setLiveAnnouncement(
      "Browser draft saving is disabled for live Employee data."
    );
  }, []);
  ```
  Draft autosaving is intentionally stubbed out for PII compliance.

---

## 5. Infrastructure

### 5.1 Node Version & Platform
- **Node Version:** `v22.16.0` (`/usr/local/bin/node`).
- **pnpm Version:** `10.12.1` (`/usr/local/bin/pnpm`).
- **Platform:** macOS Darwin 25.0.0 (Apple Silicon `arm64`).

### 5.2 Package Availability, Build Issues & Licenses
Tested via dry-run and dependency resolution on this Darwin `arm64` / Node 22.16 environment:

| Package | Installed? | Installable without native build issues? | Prebuilt Darwin arm64? | License | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `sharp` | No | **Yes** | Yes (`@img/sharp-darwin-arm64`) | Apache-2.0 (libvips: LGPL-3.0+) | Prebuilt binaries resolve cleanly |
| `ssh2-sftp-client` | No | **Yes** | Yes (pure JS over `ssh2`) | Apache-2.0 | Installs without build tools |
| `basic-ftp` | No | **Yes** | Yes (pure JS) | MIT | Zero native dependencies |
| `tesseract.js` | No | **Yes** | Yes (WebAssembly core) | Apache-2.0 | Uses `tesseract.js-core` WASM |
| `mrz` | No | **Yes** | Yes (pure JS) | MIT | Zero native dependencies |
| `pdfjs-dist` | No | **Yes** | Yes | Apache-2.0 | Official Mozilla PDF.js |
| `canvas` / `@napi-rs/canvas` | No | **Yes** | Yes (`@napi-rs/canvas-darwin-arm64`, `canvas` prebuilt v3.2.3) | MIT | `@napi-rs/canvas` is recommended over node-canvas to avoid cairo/pango host linking |
| `pdf-lib` | No | **Yes** | Yes (pure JS) | MIT | Zero native dependencies |
| `piscina` | No | **Yes** | Yes (pure JS worker threads) | MIT | Official worker pool library |

### 5.3 Tesseract.js Language Data (`eng`, `ara`)
- `tesseract.js` fetches language traineddata from `https://tessdata.projectnaptha.com/4.0.0_fast/{lang}.traineddata.gz` at runtime by default.
- For air-gapped / reliable enterprise deployments, `eng.traineddata.gz` and `ara.traineddata.gz` must be bundled in the repository (e.g. under `src/modules/employees/extraction/tessdata/`) and configured with `langPath`.

### 5.4 Docker Availability
- **Docker CLI:** Installed (`Docker version 28.5.1, build e180ab8` at `/usr/local/bin/docker`).
- **Docker App:** Installed (`/Applications/Docker.app`).
- **Docker Daemon Status:** **NOT RUNNING** (`Cannot connect to the Docker daemon at unix:///Users/aait/.docker/run/docker.sock`).
- To run integration tests against containers, Docker Desktop must be launched.

### 5.5 ClamAV Reachability
- **Status:** **NOT REACHABLE**.
- Port 3310 test: Connection refused (`nc -z -v -w 2 127.0.0.1 3310`).
- Local binaries: `clamd` and `clamscan` are **not found** on the host.
- `.env`: No ClamAV host or port is defined.
- Must be provisioned via Docker (`docker-compose.files.yml`) or run with `SCAN_MODE=off` in development mode.

### 5.6 Existing Encryption Helper & Master Key Source
- **Location:** `oms-backend/src/modules/employees/create/employee-create-remaining.repository.ts:22–73`.
- **Function:** `encryptPassport(passportNumber: string): Buffer`.
- **Algorithm:** AES-256-GCM.
- **Key Source:** `process.env.EMPLOYEE_PASSPORT_KEY_BASE64` (must be a valid 32-byte base64 string).
- **Format:** `[1 byte version (1), 12 bytes IV, 16 bytes auth tag, ciphertext]`.
- **Decryption Helper:** **NOT FOUND**. No decryption counterpart exists for passport numbers.

---

## 6. FTP & SFTP Server Connectivity

- **Configuration Audit:**
  - Searched `oms-backend/.env`, `oms-prod-dev/.env`, and all config files across both repositories.
  - **Result:** **NOT FOUND**. Neither `.env` nor any project configuration file names an FTP, FTPS, or SFTP server.
  - Protocol: Unspecified.
  - Host / Port / User: Not configured.
  - Host key or TLS certificate: Not present in repo or environment.
- **Connectivity Test:**
  - **NOT EXECUTABLE.** Because no host, port, or credentials exist in the environment, network connection, folder creation (`mkdir -p`), rename, and delete cannot be tested against a live FTP endpoint.
  - Local SFTP/FTPS containers in `docker-compose.files.yml` will be required for automated testing.

---

## 7. Frontend Architecture & Components

### 7.1 Current Documents State (`documentStore`, `attachmentStore`)
- Located in `oms-prod-dev/components/oms/employees/employee-hrms.ts:99–185`:
  - `documentStore`: In-memory JavaScript `Map<string, SessionDocument[]>` storing uploaded files per employee ID during the active browser session.
  - `attachmentStore`: In-memory JavaScript `Map<string, File>` storing supporting attachments (family photos, qualification certificates, tenancy contracts).
  - Helper functions: `putSessionAttachment`, `getSessionAttachment`, `removeSessionAttachment`, `downloadSessionAttachment`, `getSessionDocuments`, `addSessionDocument`, `removeSessionDocument`, `downloadSessionDocument`.
  - All data is held in browser heap memory and is lost on page refresh or navigation.

### 7.2 Photo Upload Component & Cropper
- `oms-prod-dev/components/oms/employees/shell/Step1.tsx:127–130`: Static dashed placeholder `<div className="w-24 h-24 rounded-full bg-slate-100 border-2 border-dashed ..."><Image ... /><p>Add photo</p></div>`.
- `oms-prod-dev/components/oms/employees/shell/EmployeeStepContent.tsx:371`: `<FileDropZone label="Profile photo" value={profileFile} onChange={setProfileFile} acceptedTypes={["image/jpeg", "image/png"]} ... />`.
- **Cropper / Image Manipulation Library:** **NOT FOUND**. Neither `react-cropper`, `cropperjs`, nor `react-image-crop` is installed.

### 7.3 FileDropZone Component
- `oms-prod-dev/components/oms/employees/form-kit/FileDropZone.tsx:1–318`.
- Supports drag-and-drop, click-to-browse, type filtering (`acceptedTypes`), max size check (`maxSizeMB`, default 10 MB), and error states.
- Displays selected file card with filename, size, remove button, and replace button.
- **Missing from UX3 FileDropZone:** Two-sided card layout (front/back), mobile camera `capture` attribute, reading stage indicators, region overlays, cancelable progress.

### 7.4 UI Primitives (Progress, Toast, Dialog, Sheet)
- **Progress:** `oms-prod-dev/components/ui/progress.tsx:1–28` (Radix UI Progress bar).
- **Toast:** `oms-prod-dev/components/ui/sonner.tsx:1–44` (`Sonner` toast provider) and `oms-prod-dev/components/ui/halo-toast.tsx:1–110`.
- **Dialog:** `oms-prod-dev/components/ui/dialog.tsx:1–135` (Radix UI accessible dialog).
- **Sheet:** `oms-prod-dev/components/ui/sheet.tsx:1–142` (Radix UI slide-over sheet / drawer).
- **Drawer:** `oms-prod-dev/components/ui/drawer.tsx:1–118` (Vaul bottom/side drawer).
- **Avatar:** `oms-prod-dev/components/ui/avatar.tsx:1–52` (Radix UI Avatar with image and initials fallback).

### 7.5 How Create, Edit, and View Modes Share Components
- **Create Mode:**
  - Route: `/app/employees/create` -> `EmployeeCreateConnector.tsx` -> `EmployeeFormShell.tsx`.
  - Step 4 mounts `Step4.tsx`, which implements a completely separate, unshared documents layout with local React state.
- **Edit Mode:**
  - In `EmployeeProfile.tsx`, editing sections opens `CardDialog` or navigates to sub-routes.
  - In `EmployeeDetailShell.tsx`, editing triggers inline actions or drawers.
- **View Mode (Detail Page Documents Tab):**
  - Route: `/app/employees/[employeeId]` -> `EmployeeDetailShell.tsx:212` -> `RecordTabContent.tsx:771–795`.
  - Renders a plain `<SectionCard id="documents" title="Identity & Employee Documents">` containing a generic `<CollectionTable>` with four text columns (`documentType`, `documentNumber`, `status`, `filename`).
  - **Shared Component Set:** **NOT FOUND**. The three modes currently share zero document components.

---

## 8. Stored Documents, Photos, and Test Data

### 8.1 Existing Documents and Photos Stored
- **Database Row Count:**
  - `employee.tbl_Employee_Document`: **0 rows**.
  - `employee.tbl_Employee_File`: **0 rows**.
  - Total employees in `employee.tbl_Employee`: **72 rows**.
- **Physical Disk Storage:**
  - Files stored on disk: **0**.
  - `EMPLOYEE_STORAGE_ROOT`: Unconfigured.
  - `public/`: Contains only static logos and illustrations. No user documents or photos.

### 8.2 Test Data Available for Extraction Tests
- **Specimens / Sample Passports / Emirates IDs:** **NOT FOUND**.
- No PDF or image specimens of UAE Emirates IDs or ICAO TD3 passports exist in the repository or test folders.
- Synthetic generation script (`scripts/eval-document-extraction.ts` and test fixture generator) is planned in DF4 and will be created. Real test documents must be supplied by the user as stated in Prompt EF0.

---

## 9. Conflicts Between Specification and Codebase

| Conflict Area | Specification Requirement (`EMPLOYEE-DOCUMENTS-FTP-MODULE.md`) | Existing Codebase State | Resolution Strategy |
| :--- | :--- | :--- | :--- |
| **Storage Provider CHECK Constraint** | Spec requires `storage_provider` values `'SFTP'`, `'FTPS'`, `'LOCAL'`. | Live database has constraint `CK_EmployeeFile_Provider` enforcing `([storage_provider]='S3' OR [storage_provider]='AZURE_BLOB')`. | Migration DF1 must alter/replace `CK_EmployeeFile_Provider` to allow `'SFTP'`, `'FTPS'`, `'LOCAL'`. |
| **Document Code Constraint** | Spec specifies `document_code` is generated by system (`PASSPORT-1`) or optional under details. | Live database has `document_code NVARCHAR(50) NOT NULL` and `CK_EmployeeDocument_RequiredText` requiring non-empty string. | Service must auto-generate `document_code` (`${typeCode}-${slotSeq}`) before insert. |
| **Filtered Unique Index on Documents** | Spec defines unique on `(slot_id, version_no)` and filtered unique on `slot_id` where `is_current = 1 AND is_deleted = 0`. | Live DB has `UX_EmployeeDocument_CurrentCode` on `(employee_id, document_type, document_code)`. | Migration DF1 must add `slot_id`, `version_no`, and new filtered index while handling existing unique index. |
| **Mandatory Documents on Create** | Spec mandates Emirates ID / National ID AND Passport on create (required to create, dates required, expired rejected). | Existing `EmployeeCreateConnector.tsx` and `create-payload.ts` send no documents. Step 4 has "Skip for now". | Overhaul `create-payload.ts`, `Step4.tsx`, and `EmployeeCreateService` to require staged document IDs. |
| **Direct Upload vs Two-Step Staging** | Spec mandates staging via `POST /employee-files/staging` followed by transactional commit via `POST /employees/:id/documents` with `stagingIds`. | Existing `employee-document.controller.ts:48–77` takes direct `multipart/form-data` file upload and commits in one shot. | Implement staging routes in DF3, update commit route in DF5 to accept JSON `stagingIds`. |
| **Decryption Capability** | Spec requires API download and verification to decrypt ciphertext using AES-256-GCM. | Repository only has `encryptPassport` (`employee-create-remaining.repository.ts:22–73`); no decryption helper exists. | Build bidirectional crypto module in `src/modules/file-storage/crypto.ts` with test suite. |
| **DI Module Unwired** | Spec builds upon HV6 documents module. | `EmployeeDocumentsV2Module` is completely unwired from `AppModule` and `EmployeesModule`. | Register `EmployeeDocumentsModule` and new `FileStorageModule` cleanly in `app.module.ts`. |

---

## 10. Questions Not Answered by the Spec

1. **FTP / SFTP Server Details:** Where is the real FTP or SFTP server located? What is its host, port, username, authentication method (password or SSH private key), and host key fingerprint?
2. **Missing Documents on Existing 72 Employees:** Because `tbl_Employee_Document` currently has 0 rows for all 72 existing employees, all 72 employees will immediately enter the `MISSING` state. Should the daily expiry job immediately notify administrators about all 72 employees, or should notifications be throttled?
3. **ClamAV Hosting in CI/Dev:** Since Docker daemon is currently stopped and ClamAV is not installed locally on macOS, should development default to `SCAN_MODE=off` with a startup warning until Docker Desktop is started?
4. **Cropper Selection:** Spec asks to report cropper options before adding a library. Should we use lightweight `@napi-rs/canvas` / pure Canvas for backend resizing, and `react-image-crop` (MIT, lightweight, headless, no native dependencies) for the frontend?
5. **Two-Sided Document Merge Layout:** When merging front and back of an Emirates ID card into one PDF via `pdf-lib`, should they be placed on page 1 and page 2, or stacked on a single A4 page?

---

## 11. Implementation Risks

1. **FTP Transactional Limitations:** FTP/SFTP does not support distributed two-phase commits. If the database transaction fails after a file rename, an orphan file remains on the server. The reconcile job (DF7) must be robust.
2. **Apple Silicon Native Compilation:** While `sharp`, `canvas`, and `piscina` offer prebuilt binaries, using `@napi-rs/canvas` is significantly safer than `node-canvas` on macOS arm64 to avoid dynamic linking issues with system libraries (`cairo`, `pango`).
3. **OCR Latency & CPU Overhead:** Running Tesseract OCR and PDF rasterization inside the main Node process can block the event loop. Running extraction in a bounded worker pool (`piscina`, concurrency 2, 20s timeout) is mandatory.
4. **Data Loss During Constraint Alterations:** Modifying constraints on `tbl_Employee_File` and `tbl_Employee_Document` must be strictly non-destructive.

---

## 12. Component & Architecture Inventory: "Need | Exists? | Path | Reuse or Build"

| Need | Exists? | Path | Reuse or Build |
| :--- | :--- | :--- | :--- |
| **FileStorage Interface** | No | Planned `src/modules/file-storage/file-storage.interface.ts` | **Build** (new clean interface) |
| **SFTP Driver** | No | Planned `src/modules/file-storage/sftp.driver.ts` | **Build** (`ssh2-sftp-client`, pinned host key) |
| **FTPS Driver** | No | Planned `src/modules/file-storage/ftps.driver.ts` | **Build** (`basic-ftp`, TLS verified) |
| **Local Disk Driver** | Partial | `oms-backend/src/modules/employees/documents/employee-private-file-store.service.ts` | **Reuse & Refactor** (adapt into `FileStorage` interface) |
| **Path Builder (`paths.ts`)** | No | Planned `src/modules/file-storage/paths.ts` | **Build** (pure, tested, bounds-checked) |
| **Envelope Encryption (`crypto.ts`)** | Partial | `oms-backend/src/modules/employees/create/employee-create-remaining.repository.ts:22–73` | **Build** (existing only has `encryptPassport`, build full AES-256-GCM envelope) |
| **ClamAV Client** | No | Planned `src/modules/file-storage/scan.client.ts` | **Build** (TCP INSTREAM client) |
| **Document Type Registry Table** | No | Planned `masters.tbl_Employee_Document_Type` | **Build** (Migration DF1) |
| **Staging & Variant Tables** | No | Planned `tbl_Employee_File_Staging`, `tbl_Employee_File_Variant`, `_Event` | **Build** (Migration DF1) |
| **Staging Routes (`POST/DELETE`)**| No | Planned `src/modules/employees/files/employee-files-staging.controller.ts` | **Build** (DF3) |
| **MRZ Extractor** | No | Planned `src/modules/employees/extraction/mrz.extractor.ts` | **Build** (`mrz` library, TD1 & TD3) |
| **OCR Extractor** | No | Planned `src/modules/employees/extraction/ocr.extractor.ts` | **Build** (`tesseract.js`, local traineddata) |
| **Extraction Worker Pool** | No | Planned `src/modules/employees/extraction/extraction.pool.ts` | **Build** (`piscina` pool, 2 concurrency, 20s cap) |
| **Requirements Evaluator** | No | Planned `src/modules/employees/documents/requirements.evaluator.ts` | **Build** (pure function, shared logic) |
| **Versioned Document Commit** | Partial | `oms-backend/src/modules/employees/documents/employee-document.service.ts:430–750` | **Reuse & Refactor** (adapt to staging move-then-commit) |
| **Expiry & Compliance Job** | Partial | `oms-backend/src/modules/employees/directory/employee-jobs.service.ts:63–99` | **Reuse & Extend** (add dynamic `warn_days` & missing mandatory check) |
| **Reconcile & Verify Jobs** | No | Planned `src/modules/employees/files/jobs/` | **Build** (DF7) |
| **FileDropZone UI** | Partial | `oms-prod-dev/components/oms/employees/form-kit/FileDropZone.tsx` | **Reuse & Extend** (add 2-sided drop, progress, camera) |
| **Expiry Chip Component** | No | Planned `oms-prod-dev/components/oms/employees/documents/ExpiryChip.tsx` | **Build** (DF8) |
| **Reading Tag Component** | No | Planned `oms-prod-dev/components/oms/employees/documents/ReadingTag.tsx` | **Build** (DF8) |
| **Document Preview & Region Overlay**| No | Planned `oms-prod-dev/components/oms/employees/documents/DocumentPreview.tsx` | **Build** (DF8) |
| **Add / Replace Document Sheet** | No | Planned `oms-prod-dev/components/oms/employees/documents/AddDocumentSheet.tsx` | **Build** (DF9) |
| **Versions Drawer** | No | Planned `oms-prod-dev/components/oms/employees/documents/VersionsDrawer.tsx` | **Build** (DF9) |
| **Avatar Uploader & Cropper** | No | Planned `oms-prod-dev/components/oms/employees/photo/AvatarUploader.tsx` | **Build** (DF10, using `react-image-crop`) |
| **Document Types Settings UI** | No | Planned `oms-prod-dev/app/app/settings/document-types/page.tsx` | **Build** (DF11) |
| **Draft Store** | Partial | `oms-prod-dev/lib/employees/form/draft-store.ts` | **Reuse & Connect** (store staging IDs instead of file bytes) |
| **UI Primitives (Dialog, Sheet, Progress, Toast)** | Yes | `oms-prod-dev/components/ui/` (`dialog.tsx`, `sheet.tsx`, `progress.tsx`, `sonner.tsx`) | **Reuse 100%** |
