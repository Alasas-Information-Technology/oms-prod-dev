/* =====================================================================
   Vendor module, file 01: the vendor master DIEZ runs
   Database : DIEZ-BUILD-DB
   Spec     : VENDOR-MASTER-18-DEC.md
   STATUS   : written on 18 Dec 2026. NOT yet run on SQL Server by the author.
              Run it only after VM0 says "File vendor-master-01 fits: yes".

   WHAT IT DOES
     1. vendor.tbl_Vendors gets who and when (created_at, created_by,
        updated_at, updated_by), the contact person and address, where the
        licence dates come from (licence_source: MANUAL until a trade licence
        document is accepted, then DOCUMENT), when and why accreditation last
        changed, and why a vendor was deactivated.
     2. accreditation_status is limited to PENDING, APPROVED and SUSPENDED
        (decision M2: accreditation is automatic). Any other value found is
        listed and set to PENDING; the first recompute (VMB1) settles each one.
     3. NEW vendor.tbl_Vendor_History: one row per changed field, with who,
        when and why. Append-only (a trigger refuses UPDATE and DELETE).
     4. Permissions VENDOR_VIEW and VENDOR_MANAGE, if missing, with grants:
          VENDOR_VIEW   PROCUREMENT, HR, HR_SPECIALIST, FINANCE, SYSTEM_ADMIN, SUPER_ADMIN
          VENDOR_MANAGE PROCUREMENT, SYSTEM_ADMIN, SUPER_ADMIN
        A missing role is skipped and listed.

   SAFETY
     Preflight with a report. One transaction (XACT_ABORT). Columns added in
     this batch are used only through dynamic SQL. Idempotent. Final check
     before commit. Run the whole file. No GO.

   ERRORS: 56801 a needed table is missing; 56802 final check failed;
     56811 (raised by the new trigger) history rows can't be changed.
   ===================================================================== */

SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @msg NVARCHAR(4000), @n INT;

/* ---------------------------------------------------------------------
   0. Preflight
   --------------------------------------------------------------------- */
IF OBJECT_ID(N'vendor.tbl_Vendors', N'U') IS NULL OR OBJECT_ID(N'auth.tbl_Users', N'U') IS NULL
   OR OBJECT_ID(N'masters.tbl_Permissions', N'U') IS NULL OR OBJECT_ID(N'masters.tbl_Role_Permissions', N'U') IS NULL
    THROW 56801, N'A needed table is missing (vendor.tbl_Vendors, auth.tbl_Users, masters.tbl_Permissions or masters.tbl_Role_Permissions). Nothing was changed.', 1;

-- what is there before the change
SELECT accreditation_status, is_active, COUNT(*) AS vendors
FROM vendor.tbl_Vendors GROUP BY accreditation_status, is_active ORDER BY accreditation_status, is_active;

BEGIN TRAN;

/* ---------------------------------------------------------------------
   1. Columns on the vendor master
   --------------------------------------------------------------------- */
IF COL_LENGTH(N'vendor.tbl_Vendors', N'created_at') IS NULL
    EXEC (N'ALTER TABLE vendor.tbl_Vendors ADD created_at DATETIME2(3) NOT NULL CONSTRAINT DF_tV_created_at DEFAULT (SYSUTCDATETIME())');
IF COL_LENGTH(N'vendor.tbl_Vendors', N'created_by') IS NULL
    EXEC (N'ALTER TABLE vendor.tbl_Vendors ADD created_by UNIQUEIDENTIFIER NULL CONSTRAINT FK_tV_created_by REFERENCES auth.tbl_Users (user_id)');
IF COL_LENGTH(N'vendor.tbl_Vendors', N'updated_at') IS NULL
    EXEC (N'ALTER TABLE vendor.tbl_Vendors ADD updated_at DATETIME2(3) NULL');
IF COL_LENGTH(N'vendor.tbl_Vendors', N'updated_by') IS NULL
    EXEC (N'ALTER TABLE vendor.tbl_Vendors ADD updated_by UNIQUEIDENTIFIER NULL CONSTRAINT FK_tV_updated_by REFERENCES auth.tbl_Users (user_id)');
IF COL_LENGTH(N'vendor.tbl_Vendors', N'contact_person') IS NULL
    EXEC (N'ALTER TABLE vendor.tbl_Vendors ADD contact_person NVARCHAR(150) NULL');
IF COL_LENGTH(N'vendor.tbl_Vendors', N'address') IS NULL
    EXEC (N'ALTER TABLE vendor.tbl_Vendors ADD address NVARCHAR(400) NULL');
IF COL_LENGTH(N'vendor.tbl_Vendors', N'licence_source') IS NULL
    EXEC (N'ALTER TABLE vendor.tbl_Vendors ADD licence_source VARCHAR(8) NOT NULL CONSTRAINT DF_tV_licence_source DEFAULT (''MANUAL'')
            CONSTRAINT CK_tV_licence_source CHECK (licence_source IN (''MANUAL'', ''DOCUMENT''))');
IF COL_LENGTH(N'vendor.tbl_Vendors', N'accreditation_changed_at') IS NULL
    EXEC (N'ALTER TABLE vendor.tbl_Vendors ADD accreditation_changed_at DATETIME2(3) NULL');
IF COL_LENGTH(N'vendor.tbl_Vendors', N'accreditation_reason') IS NULL
    EXEC (N'ALTER TABLE vendor.tbl_Vendors ADD accreditation_reason NVARCHAR(400) NULL');
IF COL_LENGTH(N'vendor.tbl_Vendors', N'deactivated_reason') IS NULL
    EXEC (N'ALTER TABLE vendor.tbl_Vendors ADD deactivated_reason NVARCHAR(400) NULL');

/* ---------------------------------------------------------------------
   2. Accreditation values
   --------------------------------------------------------------------- */
SELECT accreditation_status AS value_set_to_pending, COUNT(*) AS vendors
FROM vendor.tbl_Vendors
WHERE accreditation_status NOT IN ('PENDING', 'APPROVED', 'SUSPENDED')
GROUP BY accreditation_status;

UPDATE vendor.tbl_Vendors SET accreditation_status = 'PENDING'
WHERE accreditation_status NOT IN ('PENDING', 'APPROVED', 'SUSPENDED');

IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = N'CK_tV_accreditation' AND parent_object_id = OBJECT_ID(N'vendor.tbl_Vendors'))
    EXEC (N'ALTER TABLE vendor.tbl_Vendors WITH CHECK ADD CONSTRAINT CK_tV_accreditation CHECK (accreditation_status IN (''PENDING'', ''APPROVED'', ''SUSPENDED''))');

/* ---------------------------------------------------------------------
   3. History, append-only
   --------------------------------------------------------------------- */
IF OBJECT_ID(N'vendor.tbl_Vendor_History', N'U') IS NULL
    EXEC (N'CREATE TABLE vendor.tbl_Vendor_History (
        history_id   BIGINT IDENTITY(1, 1) NOT NULL CONSTRAINT PK_Vendor_History PRIMARY KEY,
        vendor_id    UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_Vendor_History_Vendor REFERENCES vendor.tbl_Vendors (vendor_id),
        batch_id     UNIQUEIDENTIFIER NOT NULL,
        field_name   VARCHAR(60) NOT NULL,
        old_value    NVARCHAR(400) NULL,
        new_value    NVARCHAR(400) NULL,
        reason       NVARCHAR(400) NULL,
        changed_by   UNIQUEIDENTIFIER NULL CONSTRAINT FK_Vendor_History_By REFERENCES auth.tbl_Users (user_id),
        changed_at   DATETIME2(3) NOT NULL CONSTRAINT DF_Vendor_History_At DEFAULT (SYSUTCDATETIME())
    )');
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Vendor_History_Vendor' AND object_id = OBJECT_ID(N'vendor.tbl_Vendor_History'))
    EXEC (N'CREATE INDEX IX_Vendor_History_Vendor ON vendor.tbl_Vendor_History (vendor_id, changed_at DESC)');
IF OBJECT_ID(N'vendor.TR_Vendor_History_Append_Only', N'TR') IS NULL
    EXEC (N'CREATE TRIGGER vendor.TR_Vendor_History_Append_Only ON vendor.tbl_Vendor_History
            AFTER UPDATE, DELETE AS
            BEGIN
                SET NOCOUNT ON;
                IF EXISTS (SELECT 1 FROM deleted)
                    THROW 56811, N''Vendor history rows can''''t be changed or deleted.'', 1;
            END');

/* ---------------------------------------------------------------------
   4. Permissions and grants
   --------------------------------------------------------------------- */
DECLARE @perm TABLE (code NVARCHAR(150), descr NVARCHAR(200));
INSERT INTO @perm VALUES
 (N'VENDOR_VIEW',   N'See vendors, their details, documents, users and departments'),
 (N'VENDOR_MANAGE', N'Create and edit vendors, upload their documents for them, and manage their portal users');

INSERT INTO masters.tbl_Permissions (permission_code, module_name, Description, permission_class)
SELECT p.code, N'VENDOR', p.descr, N'GLOBAL'
FROM @perm p
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Permissions x WHERE x.permission_code = p.code);

DECLARE @grant TABLE (role_code NVARCHAR(100), code NVARCHAR(150));
INSERT INTO @grant VALUES
 (N'PROCUREMENT', N'VENDOR_VIEW'), (N'HR', N'VENDOR_VIEW'), (N'HR_SPECIALIST', N'VENDOR_VIEW'), (N'FINANCE', N'VENDOR_VIEW'),
 (N'SYSTEM_ADMIN', N'VENDOR_VIEW'), (N'SUPER_ADMIN', N'VENDOR_VIEW'),
 (N'PROCUREMENT', N'VENDOR_MANAGE'), (N'SYSTEM_ADMIN', N'VENDOR_MANAGE'), (N'SUPER_ADMIN', N'VENDOR_MANAGE');

INSERT INTO masters.tbl_Role_Permissions (role_id, permission_id)
SELECT r.role_id, x.permission_id
FROM @grant g
JOIN masters.tbl_Roles r ON r.role_code = g.role_code AND r.is_active = 1
JOIN masters.tbl_Permissions x ON x.permission_code = g.code
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Role_Permissions rp WHERE rp.role_id = r.role_id AND rp.permission_id = x.permission_id);

/* ---------------------------------------------------------------------
   V. Verify before committing
   --------------------------------------------------------------------- */
SET @msg = NULL;
IF COL_LENGTH(N'vendor.tbl_Vendors', N'licence_source') IS NULL OR COL_LENGTH(N'vendor.tbl_Vendors', N'updated_by') IS NULL
   OR COL_LENGTH(N'vendor.tbl_Vendors', N'accreditation_reason') IS NULL
    SET @msg = N'a vendor column is missing';
ELSE IF OBJECT_ID(N'vendor.tbl_Vendor_History', N'U') IS NULL OR OBJECT_ID(N'vendor.TR_Vendor_History_Append_Only', N'TR') IS NULL
    SET @msg = N'the history table or its trigger is missing';
ELSE IF EXISTS (SELECT 1 FROM vendor.tbl_Vendors WHERE accreditation_status NOT IN ('PENDING', 'APPROVED', 'SUSPENDED'))
    SET @msg = N'an accreditation value is still outside PENDING, APPROVED, SUSPENDED';
ELSE IF (SELECT COUNT(*) FROM masters.tbl_Permissions WHERE permission_code IN (N'VENDOR_VIEW', N'VENDOR_MANAGE')) <> 2
    SET @msg = N'VENDOR_VIEW or VENDOR_MANAGE is missing (or there twice)';
IF @msg IS NOT NULL
BEGIN
    SET @msg = N'Final check failed, rolled back, nothing was changed: ' + @msg;
    THROW 56802, @msg, 1;
END;

COMMIT TRAN;

/* ---------------------------------------------------------------------
   R. Report
   --------------------------------------------------------------------- */
SELECT g.role_code, g.code AS permission_code,
       CASE WHEN r.role_id IS NULL THEN N'role missing or inactive: skipped' ELSE N'granted' END AS result
FROM @grant g LEFT JOIN masters.tbl_Roles r ON r.role_code = g.role_code AND r.is_active = 1
ORDER BY g.code, g.role_code;

EXEC (N'SELECT accreditation_status, is_active, licence_source, COUNT(*) AS vendors,
              SUM(CASE WHEN trade_license_expiry IS NULL THEN 1 ELSE 0 END) AS without_licence_date
       FROM vendor.tbl_Vendors GROUP BY accreditation_status, is_active, licence_source
       ORDER BY accreditation_status, is_active');

-- portal users per vendor: vendors with no user, and vendors with no vendor administrator
SELECT COUNT(*) AS active_vendors,
       SUM(CASE WHEN u.users = 0 THEN 1 ELSE 0 END) AS without_any_portal_user,
       SUM(CASE WHEN u.admins = 0 THEN 1 ELSE 0 END) AS without_a_vendor_admin
FROM vendor.tbl_Vendors v
OUTER APPLY (
    SELECT COUNT(DISTINCT us.user_id) AS users,
           COUNT(DISTINCT CASE WHEN r.role_code = N'VENDOR_ADMIN' THEN us.user_id END) AS admins
    FROM auth.tbl_Users us
    LEFT JOIN auth.tbl_User_Roles ur ON ur.user_id = us.user_id AND ur.IsActive = 1
    LEFT JOIN masters.tbl_Roles r ON r.role_id = ur.role_id
    WHERE us.vendor_id = v.vendor_id AND us.is_active = 1) u
WHERE v.is_active = 1;
