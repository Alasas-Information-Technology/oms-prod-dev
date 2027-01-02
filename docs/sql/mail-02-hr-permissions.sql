/* =====================================================================
   mail-02-hr-permissions.sql                             30 Dec 2026
   The email studio for HR (EMAIL-STUDIO-30-DEC.md section 9).

   What it does:
     1. A new permission EMAIL_MANAGE: everything about emails that isn't
        technical. Wording, blocks and pictures; who gets which version;
        on or off (never for security emails); brand and look;
        announcements; the delivery log.
        Still platform owner only (PLATFORM_EMAIL_MANAGE): senders, routes,
        HTML editing, the raw HTML block, the test allowlist and retention.
     2. Grants: EMAIL_MANAGE, EMAIL_TEMPLATE_EDIT and EMAIL_LOG_VIEW to HR;
        EMAIL_MANAGE to SUPER_ADMIN and PLATFORM_OWNER.

   Needs mail-01-studio.sql. Rules: preflight; one transaction with
   XACT_ABORT; idempotent; checks before COMMIT. Run the whole file. No GO.
   Errors: 57711 preflight, 57712 check before COMMIT.
   ===================================================================== */
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF NOT EXISTS (SELECT 1 FROM masters.tbl_Permissions WHERE permission_code = N'EMAIL_TEMPLATE_EDIT')
    THROW 57711, N'Run mail-01-studio.sql first. Nothing was changed.', 1;
IF EXISTS (SELECT 1 FROM (VALUES (N'HR'), (N'SUPER_ADMIN'), (N'PLATFORM_OWNER')) v(code)
           WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Roles r WHERE r.role_code = v.code AND r.is_active = 1))
    THROW 57711, N'Role HR, SUPER_ADMIN or PLATFORM_OWNER is missing or inactive. Nothing was changed.', 1;

DECLARE @grant TABLE (role_code NVARCHAR(100), code NVARCHAR(150));
INSERT INTO @grant VALUES
 (N'HR', N'EMAIL_MANAGE'), (N'HR', N'EMAIL_TEMPLATE_EDIT'), (N'HR', N'EMAIL_LOG_VIEW'),
 (N'SUPER_ADMIN', N'EMAIL_MANAGE'), (N'PLATFORM_OWNER', N'EMAIL_MANAGE');

BEGIN TRAN;

INSERT INTO masters.tbl_Permissions (permission_code, module_name, Description, permission_class)
SELECT N'EMAIL_MANAGE', N'EMAIL', N'Change the wording, look, audiences, on or off and announcements of emails (not senders or HTML)', N'GLOBAL'
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Permissions WHERE permission_code = N'EMAIL_MANAGE');

INSERT INTO masters.tbl_Role_Permissions (role_id, permission_id)
SELECT r.role_id, x.permission_id
FROM @grant g
JOIN masters.tbl_Roles r ON r.role_code = g.role_code AND r.is_active = 1
JOIN masters.tbl_Permissions x ON x.permission_code = g.code
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Role_Permissions rp WHERE rp.role_id = r.role_id AND rp.permission_id = x.permission_id);
DECLARE @granted INT = @@ROWCOUNT;

DECLARE @msg NVARCHAR(400) = NULL;
IF (SELECT COUNT(*) FROM @grant g
    JOIN masters.tbl_Roles r ON r.role_code = g.role_code
    JOIN masters.tbl_Permissions x ON x.permission_code = g.code
    JOIN masters.tbl_Role_Permissions rp ON rp.role_id = r.role_id AND rp.permission_id = x.permission_id) <> 5
    SET @msg = N'not all five grants are in place';
ELSE IF EXISTS (SELECT 1 FROM masters.tbl_Role_Permissions rp JOIN masters.tbl_Roles r ON r.role_id = rp.role_id
                JOIN masters.tbl_Permissions x ON x.permission_id = rp.permission_id
                WHERE x.permission_code = N'PLATFORM_EMAIL_MANAGE' AND r.role_code <> N'PLATFORM_OWNER')
    SET @msg = N'PLATFORM_EMAIL_MANAGE is held by a role other than PLATFORM_OWNER';

IF @msg IS NOT NULL
BEGIN
    SET @msg = N'Check failed before COMMIT: ' + @msg + N'. Nothing was changed.';
    THROW 57712, @msg, 1;
END

COMMIT TRAN;

SELECT DB_NAME() AS database_name, @granted AS grants_added;
SELECT r.role_code, x.permission_code
FROM masters.tbl_Role_Permissions rp
JOIN masters.tbl_Roles r ON r.role_id = rp.role_id
JOIN masters.tbl_Permissions x ON x.permission_id = rp.permission_id
WHERE x.permission_code LIKE N'EMAIL[_]%' OR x.permission_code = N'PLATFORM_EMAIL_MANAGE'
ORDER BY x.permission_code, r.role_code;
