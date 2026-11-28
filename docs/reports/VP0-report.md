# VP0 — Read-Only Audit Report (`VENDOR-PORTAL-SPEC.md`)

**Database:** `DB_NAME()` = `DIEZ-BUILD-DB`  
**Scope:** Read-only audit of `oms-prod-dev/docs/VENDOR-PORTAL-SPEC.md`, `oms-prod-dev/docs/VENDOR-PORTAL-REDESIGN.md`, `oms-prod-dev/docs/vendor-portal-01-phase-1.sql`, `oms-backend`, `oms-prod-dev`, and `DIEZ-BUILD-DB`. No code or data was modified.

---

## 1. File Fit (`docs/vendor-portal-01-phase-1.sql`)

*Note: file is located at `oms-prod-dev/docs/vendor-portal-01-phase-1.sql`.*

- **`vendor.tbl_Vendors`** (9 rows, 0 triggers):
  - Columns: `vendor_id` (`uniqueidentifier`, NOT NULL), `code` (`varchar(20)`, NOT NULL), `name` (`nvarchar(200)`, NOT NULL), `trade_license_no` (`varchar(50)`, NULL), `trade_license_expiry` (`date`, NULL), `trn_number` (`varchar(20)`, NULL), `accreditation_status` (`varchar(12)`, NOT NULL), `contact_email` (`varchar(255)`, NULL), `contact_phone` (`varchar(30)`, NULL), `coordinator_user_id` (`uniqueidentifier`, NULL), `oracle_supplier_number` (`varchar(30)`, NULL), `is_active` (`bit`, NOT NULL).
  - Keys/Indexes: `PK_tbl_Vendors` (CLUSTERED PK on `vendor_id`), `UQ_tbl_Vendors_code` (NONCLUSTERED UQ on `code`), `FK_tV_coordinator` (`coordinator_user_id -> auth.tbl_Users.user_id`).
- **`auth.tbl_Users`** (41 rows, 1 trigger `TR_Users_Identity_Guard`):
  - Columns: `user_id` (`uniqueidentifier`, NOT NULL), `ad_object_id` (`nvarchar(255)`, NULL), `Username` (`nvarchar(150)`, NOT NULL), `Email` (`nvarchar(255)`, NOT NULL), `UserType` (`nvarchar(50)`, NOT NULL), `is_active` (`bit`, NOT NULL), `last_login_at` (`datetime2(3)`, NULL), `created_at` (`datetime2(3)`, NOT NULL), `created_by` (`uniqueidentifier`, NULL), `updated_at` (`datetime2(3)`, NULL), `updated_by` (`uniqueidentifier`, NULL), `failed_login_count` (`int`, NOT NULL), `locked_until` (`datetime2(3)`, NULL), `first_name` (`nvarchar(150)`, NULL), `last_name` (`nvarchar(150)`, NULL), `mobile_no` (`nvarchar(50)`, NULL), `job_title` (`nvarchar(200)`, NULL), `org_unit_id` (`uniqueidentifier`, NULL), `vendor_id` (`uniqueidentifier`, NULL), `linked_employee_id` (`uniqueidentifier`, NULL), `identity_exception_reason` (`nvarchar(200)`, NULL).
  - Keys/Indexes: `PK_Users` (PK on `user_id`), `UX_Users_Ad_Object` (filtered UQ), `UX_Users_Email`, `UX_Users_Linked_Employee` (filtered UQ), `UX_Users_Username`; FKs `FK_tU_org_unit`, `FK_tU_vendor`, `FK_Users_Linked_Employee`.
- **`masters.tbl_Employee_Document_Type`** (16 rows, 0 triggers):
  - `type_id` is `uniqueidentifier NOT NULL` and is the Primary Key (`PK_tbl_Employee_Document_Type`).
  - Other columns: `type_code`, `display_name`, `category`, `folder_slug`, `applies_to`, `requirement_code`, `requirement_level`, `issue_date_rule`, `expiry_date_rule`, `number_rule`, `allows_multiple`, `sides`, `extractor_code`, `warn_days`, `sensitive`, `encrypt_number`, `allowed_content_types`, `max_size_mb`, `sort_order`, `is_system`, `is_active`, `is_deleted`, `created_by`, `created_date`, `modified_by`, `modified_date`, `row_version`.
  - Keys/Indexes: `PK_tbl_Employee_Document_Type` (`type_id`), `UQ_EmployeeDocumentType_Code` (`type_code`), `UQ_EmployeeDocumentType_Slug` (`folder_slug`).
- **`masters.tbl_Sourcing_Decline_Reasons`** (4 rows, 0 triggers):
  - Columns: `reason_code` (`varchar(30)`, NOT NULL), `reason_name` (`nvarchar(100)`, NOT NULL), `needs_text` (`bit`, NOT NULL), `sort_order` (`tinyint`, NOT NULL), `is_active` (`bit`, NOT NULL).
  - Keys/Indexes: `PK_SrcDecline` (`reason_code`).
- **Pre-existence & Sourcing-01**: None of the 6 new tables, `label_ar` column, or 3 triggers in `vendor-portal-01-phase-1.sql` exist yet. `sourcing-01` has run (`masters.tbl_Sourcing_Decline_Reasons` and 10 `sourcing.*` tables exist). Nothing would refuse the file.

**File vendor-portal-01 fits: yes**

---

## 2. Sourcing State

- **SC1–SC5 status**: All 5 complete in `oms-backend` (`b53bba8` SC1, `ecc629c` SC1 fixes, `b434eee` SC2, `c0a6fad` SC3, `60c68e6` SC4, `af77f8c` SC5) with reports `oms-prod-dev/docs/reports/SC1-report.md` through `SC5-report.md`.
- **Vendor guard**: `VendorGuard` exists in `oms-backend/src/modules/sourcing/vendor-portal/vendor-portal.guard.ts` (L40–115). Uses a 60s TTL in-memory `Map` (`vendorUserCache`, cleared via `clearVendorUserCache`), throws `UnauthorizedException` if no `userId`, `ForbiddenException` (`NOT_A_VENDOR_USER` / `VENDOR_INACTIVE`), and attaches `req.vendorId` and `req.user.vendorId`.
- **Vendor sentences**: Live in `oms-backend/src/modules/sourcing/sourcing.texts.ts` (L1–211). Contains 7 exported functions (~30+ English-only template-literal sentences); no ICU/Arabic support.
- **`countries.ts`**: `oms-backend/src/modules/sourcing/countries.ts` (L1–274), sourced from ISO 3166-1 alpha-3, fields `{ code, name }` (no `nameAr`).
- **Brief template & settings registry**: Key is `vendor_brief_template` (not `brief_template`) in `oms-backend/src/modules/sourcing/settings/sourcing-settings.registry.ts` (L257–267). `SourcingSettingsService.getTypedSettings` (`sourcing-settings.service.ts` L63–86) iterates `SOURCING_SETTINGS_REGISTRY` and overlays `sourcing.tbl_Sourcing_Settings` rows via `parseSettingValue`. Currently only `vendor_brief_template` and `window_default_days` are persisted in DB.

---

## 3. Vendor Master

- **`vendor.tbl_Vendors` mapping to spec 7.3**:
  - `name` → `company.name`, `trade_license_no` → `tradeLicenceNo`, `trade_license_expiry` → `tradeLicenceExpiry`, `trn_number` → `trn`, `contact_phone` → `phone`, `contact_email` → `email`.
  - **Missing**: `address` (no column on `tbl_Vendors`; returns `null`).
  - **Contacts table**: Not found (no vendor contacts table; only `employee.tbl_Employee_Contact` and `employee.tbl_Employee_Emergency_Contact` exist).
- **Counts**: 9 active vendors (`DEV-V01`..`DEV-V09`).
  - `DEV-V01`: 2 users.
  - `DEV-V02`, `DEV-V03`, `DEV-V04`, `DEV-V05`, `DEV-V06`, `DEV-V07`, `DEV-V08`, `DEV-V09` (8 vendors): **1 user each**.

---

## 4. Users and Invites

- **User creation today**:
  - Internal: `UsersController.create` (`POST /authorization/users`) → `UsersService.create` (`oms-backend/src/modules/authorization/users/users.service.ts`) and `IdentityProvisioningService.provision` (`oms-backend/src/modules/identity/identity-provisioning.service.ts`).
  - Vendor: `VendorUsersController` (`POST /authorization/vendor-users`) → `VendorUsersService.create` (`oms-backend/src/modules/vendor-users/vendor-users.service.ts` L68–138). Note: `VendorUsersService.create` does not issue an invitation token or send email.
- **Invitation / set-password flow**: `UserCredentialsController` (`POST /authorization/users/:id/invite`, `POST /authorization/invitations/validate`, `POST /authorization/invitations/accept`) → `UserCredentialsService` (`oms-backend/src/modules/authorization/users/user-credentials.service.ts`) + `UserInvitationsRepository` → `auth.tbl_User_Invitations` (`token_hash` SHA-256 `varbinary(32)`, `Purpose`, `expires_at`, `consumed_at`, `revoked_at`, `issued_to_email`). `UserCredentialsService.inviteUser` logs `INVITATION_SENT` but does not send email itself.
- **Deactivation & sessions**: `IdentityRepository.revoke` (`oms-backend/src/modules/identity/identity.repository.ts` L224–229) revokes `auth.tbl_Login_Sessions` (`is_active=0, revoked_at=SYSUTCDATETIME(), refresh_token_revoked_at=SYSUTCDATETIME()`) and open invitations. Note: `VendorUsersService.deactivate` only sets `tbl_Users.is_active=0` without revoking sessions or clearing `VendorGuard` cache.
- **Last sign-in**: `auth.tbl_Users.last_login_at` (`datetime2(3)`, nullable).
- **`CK_Users_Identity` for vendor users**: `[UserType]=N'VENDOR' AND [vendor_id] IS NOT NULL AND [linked_employee_id] IS NULL`.

---

## 5. Roles and Permissions

- **Roles (`masters.tbl_Roles`)**: `VENDOR` (10 users), `HR` (3), `HR_SPECIALIST` (2), `SUPER_ADMIN` (1), `SYSTEM_ADMIN` (3). **No role coded `ADMIN` exists**; `VENDOR_ADMIN` does not exist.
- **Vendor permissions (`masters.tbl_Permissions`)**: Only `VENDOR.MANAGE`, `VENDOR.VIEW`, `VENDOR_SOURCING_RESPOND`, `VENDORUSER.MANAGE` exist. None of `VENDOR_COMPANY_*`, `VENDOR_USERS_*`, `VENDOR_DOCUMENT_*` exist.
- **SC1 seed pattern**: `oms-backend/scripts/sourcing/dev-seed.ts` (TypeORM DataSource, idempotent upserts, `DIEZ-BUILD-DB` / `ALLOWED_DB_NAMES` guard, paired `dev-restore` cleanup).

---

## 6. Notifications

- **Service & table**: `NotificationService` / `NotificationRepository` (`oms-backend/src/modules/notification/`) using `notification.tbl_Notifications` (12 columns: `notification_id`, `user_id`, `topic`, `title`, `body`, `link`, `subject_type_code`, `subject_id`, `source_event_id`, `is_read`, `created_at`, `read_at`).
- **Storage model**: Stores pre-rendered `title` (`nvarchar(300)`) and `body` (`nvarchar(600)`), **not** a message code + parameters.
- **Vendor users & unread count**: Vendor users can receive notifications (`user_id -> auth.tbl_Users.user_id`; already used by `SourcingDeadlinesJob`). Unread count is read via `NotificationService.getUnreadCount(userId)` (`WHERE user_id = @0 AND is_read = 0`).
- **B-V11 (language-aware read)**: `tbl_Notifications` has no `params_json` column. Reusing `tbl_Notifications` for B-V11 requires either (a) adding a nullable `params_json` column (schema change — requires approval), or (b) resolving/rendering on read from `topic` + `subject_id` (or storing JSON parameters in `body` for vendor topics if schema is frozen).

---

## 7. Files

- **FileStorage & encryption**: `FileStorage` (`oms-backend/src/modules/file-storage/file-storage.interface.ts`), `FileStorageConfig` (`file-storage.config.ts`), `encryptFile`/`decryptFile` (`crypto.ts`, AES-256-GCM envelope with `"DIEZ"` header + wrapped DEK), and `paths.ts`.
- **Sourcing & employee reuse**: Sourcing (`vendor-portal.service.ts` L561–588) injects `FILE_STORAGE_TOKEN` / `FILE_STORAGE_CONFIG_TOKEN`, encrypts with `encryptFile`, uses container `'sourcing-cvs'` and key `'${caseId}/${candidateId}.enc'`. Employee documents (`employee-azure-blob-store.service.ts` L32–76) use container `'employee-documents'`.
- **Magic-byte & encrypted PDF checks**:
  - `EmployeeAzureBlobStore.detectContentType` (`employee-azure-blob-store.service.ts` L32–59) checks PDF (`%PDF-`), PNG (`89504e470d0a1a0a`), JPEG (`0xff 0xd8 0xff`).
  - `validateCvFile` (`sourcing.rules.ts` L108–148) checks PDF `%PDF-` + `/Encrypt\b` regex on `latin1` buffer (no JPEG/PNG check). `vendor-portal` should combine both.

---

## 8. Jobs

- **Scheduler & locking**: `@nestjs/schedule` `@Cron(...)` (e.g., `@Cron('0 0 6 * * *', { name: '...', timeZone: 'Asia/Dubai' })`) paired with `SourcingRepository.acquireAppLock(resource, timeoutMs, em)` (`sourcing.repository.ts` L890–906), which calls `sys.sp_getapplock` (`Exclusive`, `Transaction` lock owner).

---

## 9. Language

- `intl-messageformat`: **Not found** in `oms-backend/package.json`.
- `Accept-Language`: **Not found** anywhere in `oms-backend/src/`.

---

## 10. Front End (`oms-prod-dev`)

- **Layout**: `oms-prod-dev/app/vendor/layout.tsx` wraps `VendorHeader` (`components/ui/layouts/VendorHeader.tsx`), `VendorSidebar` (`components/ui/layouts/VendorSidebar.tsx`), and `SidebarInset`.
- **Pages & data sources**:
  - API-backed: `/vendor/requisitions`, `/vendor/requisitions/[id]`, `/vendor/submissions` (+ `/history`, `/submissions/history` via `@/lib/sourcing/api`), and `/vendor/onboarding/[onboardingId]/documents` (`@/src/lib/vendor-documents/api`).
  - Demo/fixture-backed (`@/src/lib/demo-data`): `/vendor`, `/vendor/contracts`, `/vendor/documents`, `/vendor/onboarding`, `/vendor/profile`, `/vendor/rates`, `/vendor/submissions/[id]/interview`, `/vendor/support`.
- **i18n & RTL**: No i18n library (`next-intl` not installed). `dir="rtl" lang="ar"` is only used locally on Arabic text nodes in `components/organization/*` and `employee-detail.module.css`; no global `<html lang dir>` switching.
- **DIEZ logos**: `oms-prod-dev/public/logos/` (`DIEZ_Logo_color.svg`, `DIEZ_Logo_white.svg`, `Logo_DIEZ_xl.svg`, `logo.jpg`, `logo.png`). `AppLogo.tsx` uses `/logos/Logo_DIEZ_xl.svg`. No Arabic logo file found.
- **Fonts**: Loaded via `next/font/google` in `oms-prod-dev/app/layout.tsx` (`Urbanist` `--font-display`, `Google_Sans_Flex` `--font-ui`). `IBM Plex Sans Arabic` is not loaded.
- **Tokens (`oms-prod-dev/app/globals.css`)**: `--primary: #4AB7B6`, `--secondary: #262C50`, `--background: #f4f4f4`, `--surface: #FFFFFF`, `--border: #DDD9D2`, `--text-primary: #1A1F3D`, `--text-secondary: #5B5F72`, `--text-muted: #595D6B`. **`--field-border` does not exist.**
- **UI components (`oms-prod-dev/components/ui/`)**: Bottom sheet (`drawer.tsx`, `sheet.tsx`), Dialog (`dialog.tsx`, `alert-dialog.tsx`), Toast (`sonner.tsx`, `halo-toast.tsx`), Segmented control (`toggle-group.tsx`, `tabs.tsx`, `halo-tabs.tsx`), File input (`input.tsx`; no dedicated dropzone primitive), Chips (`badge.tsx`).
- **API client**: `oms-prod-dev/lib/api/axios.ts` (`baseURL: "/api"`, `withCredentials: true`, dev persona headers from `localStorage.diez_active_persona`; does not set `Accept-Language`).
- **Redirects & middleware**: `oms-prod-dev/next.config.ts` (`redirects()`) and `oms-prod-dev/proxy.ts` (JWT verification & `/app` vs `/vendor` portal routing).

---

## 11. Conflicts & Gaps

1. **Setting key mismatch**: Spec section 2/9 calls it `brief_template` / `brief_template_ar`; `sourcing-settings.registry.ts` uses `vendor_brief_template`.
2. **Role code `ADMIN` vs `SUPER_ADMIN` / `SYSTEM_ADMIN`**: Spec section 1 grants `VENDOR_DOCUMENT_*` to `ADMIN`, but `masters.tbl_Roles` only has `SUPER_ADMIN` and `SYSTEM_ADMIN`.
3. **Seed type `HEALTH_INSURANCE` vs `HEALTH_INSURANCE_CARD`**: `masters.tbl_Employee_Document_Type` has `type_code = 'HEALTH_INSURANCE_CARD'`, not `'HEALTH_INSURANCE'`.
4. **Notification B-V11**: `notification.tbl_Notifications` stores pre-rendered text without `params_json`. Needs either an approved schema column or topic/subject-based rendering.
5. **Missing dependencies/tokens**: `intl-messageformat` is not installed in `oms-backend`; `--field-border` and `IBM Plex Sans Arabic` are not yet in `oms-prod-dev`.

---

## Summary

- **File vendor-portal-01 fits:** yes
- **Contract gaps:** None that block Phase 1, provided `address` and `contacts` return `null`/`[]` per spec 7.3, `ADMIN` maps to `SUPER_ADMIN`/`SYSTEM_ADMIN`, and `vendor_brief_template` / `HEALTH_INSURANCE_CARD` are handled in VP1/VP2.
- **Risks:** (1) 8 of 9 DEV vendors have only 1 user (VP1 must add a `.test` member); (2) `notification.tbl_Notifications` lacks a `params_json` column for B-V11; (3) `VendorUsersService.deactivate` does not revoke `tbl_Login_Sessions` or clear `VendorGuard` cache.
- **Safe to proceed after the file:** yes
