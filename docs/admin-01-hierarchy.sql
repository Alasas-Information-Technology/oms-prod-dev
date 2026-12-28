/* =====================================================================
   admin-01-hierarchy.sql                                 28 Dec 2026
   The admin hierarchy (SUPERADMIN-HIERARCHY-28-DEC.md, parts 2 and 5,
   decisions D1 to D4 of 28 Dec).

   What it does:
     1. masters.tbl_Roles gets role_rank (0 platform owner, 10 super
        administrator, 20 retired system administrator, 100 everyone
        else), holds_all_permissions, updated_at and updated_by.
        masters.tbl_Org_Unit gets is_platform. auth.tbl_Users gets
        is_platform_account.
     2. Role PLATFORM_OWNER ("Platform owner", rank 0, holds every
        permission). SUPER_ADMIN is renamed "Super administrator" (its code
        stays), rank 10. SYSTEM_ADMIN gets rank 20 and is retired
        (is_active = 0) only if nobody holds it; otherwise it stays and its
        holders are listed (they are moved by task SA2, never here).
     3. Six PLATFORM_* permissions. PLATFORM_OWNER is granted every
        permission; SUPER_ADMIN every permission except PLATFORM_*.
     4. The Platform unit (org_code PLATFORM): a top-level unit outside the
        DIEZ tree, same unit type as the DIEZ root, is_platform = 1.
     5. The user suyogsanjeevanpp@gmail.com (must exist): platform account,
        home unit Platform, role PLATFORM_OWNER. Its employee record is made
        by task SA2 through the employee-create service, not here.
     6. Schema platform: tbl_Setting (hidden settings) and tbl_Setting_History
        (append-only), filled by the app's settings registry (SA2).

   Bootstrap note: this file is the only place the first platform owner is
   made, because the app will refuse anyone below rank 0 doing it.

   Rules: preflight; one transaction with XACT_ABORT; idempotent (safe to run
   twice); checks before COMMIT. Run the whole file. No GO.
   Errors: 57601 preflight, 57602 check before COMMIT, 57603 append-only.
   ===================================================================== */
SET NOCOUNT ON;
SET XACT_ABORT ON;

DECLARE @owner_email NVARCHAR(255) = N'suyogsanjeevanpp@gmail.com';
DECLARE @msg NVARCHAR(400), @n INT;

/* P. Preflight */
IF OBJECT_ID(N'masters.tbl_Roles', N'U') IS NULL OR OBJECT_ID(N'masters.tbl_Permissions', N'U') IS NULL
   OR OBJECT_ID(N'masters.tbl_Role_Permissions', N'U') IS NULL OR OBJECT_ID(N'masters.tbl_Org_Unit', N'U') IS NULL
   OR OBJECT_ID(N'auth.tbl_Users', N'U') IS NULL OR OBJECT_ID(N'auth.tbl_User_Roles', N'U') IS NULL
    THROW 57601, N'A needed table is missing. Nothing was changed.', 1;

IF (SELECT COUNT(*) FROM auth.tbl_Users WHERE Email = @owner_email) <> 1
    THROW 57601, N'The platform owner user (suyogsanjeevanpp@gmail.com) must exist exactly once. Nothing was changed.', 1;

IF NOT EXISTS (SELECT 1 FROM masters.tbl_Roles WHERE role_code = N'SUPER_ADMIN')
    THROW 57601, N'Role SUPER_ADMIN is missing. Nothing was changed.', 1;

/* the DIEZ root: the one active top-level unit that is not PLATFORM */
IF (SELECT COUNT(*) FROM masters.tbl_Org_Unit WHERE parent_id IS NULL AND is_active = 1 AND org_code <> 'PLATFORM') <> 1
    THROW 57601, N'Expected exactly one active top-level unit (the DIEZ root) besides PLATFORM. Nothing was changed.', 1;

BEGIN TRAN;

/* 1. Columns */
IF COL_LENGTH(N'masters.tbl_Roles', N'role_rank') IS NULL
    EXEC (N'ALTER TABLE masters.tbl_Roles ADD role_rank SMALLINT NOT NULL CONSTRAINT DF_Roles_Rank DEFAULT (100)
            CONSTRAINT CK_Roles_Rank CHECK (role_rank BETWEEN 0 AND 1000)');
IF COL_LENGTH(N'masters.tbl_Roles', N'holds_all_permissions') IS NULL
    EXEC (N'ALTER TABLE masters.tbl_Roles ADD holds_all_permissions BIT NOT NULL CONSTRAINT DF_Roles_HoldsAll DEFAULT (0)');
IF COL_LENGTH(N'masters.tbl_Roles', N'updated_at') IS NULL
    EXEC (N'ALTER TABLE masters.tbl_Roles ADD updated_at DATETIME2(3) NULL');
IF COL_LENGTH(N'masters.tbl_Roles', N'updated_by') IS NULL
    EXEC (N'ALTER TABLE masters.tbl_Roles ADD updated_by UNIQUEIDENTIFIER NULL CONSTRAINT FK_Roles_UpdatedBy REFERENCES auth.tbl_Users (user_id)');
IF COL_LENGTH(N'masters.tbl_Org_Unit', N'is_platform') IS NULL
    EXEC (N'ALTER TABLE masters.tbl_Org_Unit ADD is_platform BIT NOT NULL CONSTRAINT DF_tOU_is_platform DEFAULT (0)');
IF COL_LENGTH(N'auth.tbl_Users', N'is_platform_account') IS NULL
    EXEC (N'ALTER TABLE auth.tbl_Users ADD is_platform_account BIT NOT NULL CONSTRAINT DF_Users_IsPlatform DEFAULT (0)');

/* only rank 0 may hold every permission */
IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = N'CK_Roles_HoldsAll_Rank0')
    EXEC (N'ALTER TABLE masters.tbl_Roles WITH CHECK ADD CONSTRAINT CK_Roles_HoldsAll_Rank0 CHECK (holds_all_permissions = 0 OR role_rank = 0)');

/* 2. Roles */
EXEC (N'IF NOT EXISTS (SELECT 1 FROM masters.tbl_Roles WHERE role_code = N''PLATFORM_OWNER'')
        INSERT INTO masters.tbl_Roles (role_code, role_name, Description, is_system_role, is_active, max_permission_class, role_rank, holds_all_permissions)
        VALUES (N''PLATFORM_OWNER'', N''Platform owner'', N''Builds and runs the platform: every permission, every unit, the hidden platform pages. Not visible to the organisation.'', 1, 1, N''GLOBAL'', 0, 1)');

EXEC (N'UPDATE masters.tbl_Roles
          SET role_name = N''Super administrator'', role_rank = 10, updated_at = SYSUTCDATETIME(),
              Description = N''Runs the whole organisation: every business page and setting, across the DIEZ organisation. Cannot see the platform.''
        WHERE role_code = N''SUPER_ADMIN'' AND (role_rank <> 10 OR role_name <> N''Super administrator'')');

EXEC (N'UPDATE masters.tbl_Roles SET role_rank = 20, updated_at = SYSUTCDATETIME()
        WHERE role_code = N''SYSTEM_ADMIN'' AND role_rank <> 20');

/* retire SYSTEM_ADMIN only when nobody holds it */
EXEC (N'UPDATE r SET is_active = 0, updated_at = SYSUTCDATETIME()
        FROM masters.tbl_Roles r
        WHERE r.role_code = N''SYSTEM_ADMIN'' AND r.is_active = 1
          AND NOT EXISTS (SELECT 1 FROM auth.tbl_User_Roles ur WHERE ur.role_id = r.role_id AND ur.IsActive = 1
                          AND (ur.effective_to IS NULL OR ur.effective_to > SYSUTCDATETIME()))');

/* 3. Permissions */
DECLARE @perm TABLE (code NVARCHAR(150), descr NVARCHAR(200));
INSERT INTO @perm VALUES
 (N'PLATFORM_DASHBOARD_VIEW',   N'See the platform dashboard'),
 (N'PLATFORM_SETTINGS_MANAGE',  N'Change hidden platform settings and feature switches'),
 (N'PLATFORM_JOBS_RUN',         N'See and run the scheduled jobs'),
 (N'PLATFORM_DIAGNOSTICS_VIEW', N'See health, queues, errors and integrity, and explain permissions'),
 (N'PLATFORM_ACCOUNTS_MANAGE',  N'Manage platform accounts and the super administrator accounts'),
 (N'PLATFORM_CATALOG_MANAGE',   N'Manage the permission catalogue, role ranks and the menu registry');

INSERT INTO masters.tbl_Permissions (permission_code, module_name, Description, permission_class)
SELECT p.code, N'PLATFORM', p.descr, N'GLOBAL'
FROM @perm p
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Permissions x WHERE x.permission_code = p.code);

DECLARE @granted_owner INT, @granted_super INT;
EXEC sp_executesql N'
    INSERT INTO masters.tbl_Role_Permissions (role_id, permission_id)
    SELECT r.role_id, p.permission_id
    FROM masters.tbl_Roles r CROSS JOIN masters.tbl_Permissions p
    WHERE r.role_code = N''PLATFORM_OWNER''
      AND NOT EXISTS (SELECT 1 FROM masters.tbl_Role_Permissions rp WHERE rp.role_id = r.role_id AND rp.permission_id = p.permission_id);
    SET @o = @@ROWCOUNT;
    INSERT INTO masters.tbl_Role_Permissions (role_id, permission_id)
    SELECT r.role_id, p.permission_id
    FROM masters.tbl_Roles r CROSS JOIN masters.tbl_Permissions p
    WHERE r.role_code = N''SUPER_ADMIN'' AND p.permission_code NOT LIKE N''PLATFORM[_]%''
      AND NOT EXISTS (SELECT 1 FROM masters.tbl_Role_Permissions rp WHERE rp.role_id = r.role_id AND rp.permission_id = p.permission_id);
    SET @s = @@ROWCOUNT;',
  N'@o INT OUTPUT, @s INT OUTPUT', @o = @granted_owner OUTPUT, @s = @granted_super OUTPUT;

/* never: a role below rank 0 holding a PLATFORM_* permission */
EXEC (N'DELETE rp FROM masters.tbl_Role_Permissions rp
        JOIN masters.tbl_Roles r ON r.role_id = rp.role_id
        JOIN masters.tbl_Permissions p ON p.permission_id = rp.permission_id
        WHERE p.permission_code LIKE N''PLATFORM[_]%'' AND r.role_rank > 0');

/* 4. The Platform unit */
EXEC (N'IF NOT EXISTS (SELECT 1 FROM masters.tbl_Org_Unit WHERE org_code = ''PLATFORM'')
        INSERT INTO masters.tbl_Org_Unit (parent_id, unit_type_id, org_code, org_name, is_active, is_platform)
        SELECT NULL, root.unit_type_id, ''PLATFORM'', N''Platform'', 1, 1
        FROM masters.tbl_Org_Unit root
        WHERE root.parent_id IS NULL AND root.is_active = 1 AND root.org_code <> ''PLATFORM''');
EXEC (N'UPDATE masters.tbl_Org_Unit SET is_platform = 1 WHERE org_code = ''PLATFORM'' AND is_platform = 0');

/* 5. The platform owner account */
EXEC sp_executesql N'
    UPDATE u SET is_platform_account = 1,
                 org_unit_id = (SELECT org_unit_id FROM masters.tbl_Org_Unit WHERE org_code = ''PLATFORM''),
                 updated_at = SYSUTCDATETIME()
    FROM auth.tbl_Users u
    WHERE u.Email = @e AND (u.is_platform_account = 0 OR u.org_unit_id IS NULL
          OR u.org_unit_id <> (SELECT org_unit_id FROM masters.tbl_Org_Unit WHERE org_code = ''PLATFORM''));
    INSERT INTO auth.tbl_User_Roles (user_id, role_id, effective_from, IsActive, assigned_by, org_unit_id, granted_by)
    SELECT u.user_id, r.role_id, SYSUTCDATETIME(), 1, NULL, NULL, ''MANUAL''
    FROM auth.tbl_Users u CROSS JOIN masters.tbl_Roles r
    WHERE u.Email = @e AND r.role_code = N''PLATFORM_OWNER''
      AND NOT EXISTS (SELECT 1 FROM auth.tbl_User_Roles ur WHERE ur.user_id = u.user_id AND ur.role_id = r.role_id AND ur.IsActive = 1
                      AND (ur.effective_to IS NULL OR ur.effective_to > SYSUTCDATETIME()));',
  N'@e NVARCHAR(255)', @e = @owner_email;

/* 6. Hidden settings */
IF SCHEMA_ID(N'platform') IS NULL
    EXEC (N'CREATE SCHEMA platform AUTHORIZATION dbo');

IF OBJECT_ID(N'platform.tbl_Setting', N'U') IS NULL
    EXEC (N'CREATE TABLE platform.tbl_Setting (
        setting_key   VARCHAR(80)      NOT NULL CONSTRAINT PK_PlatSetting PRIMARY KEY
                      CONSTRAINT CK_PlatSetting_Key CHECK (setting_key NOT LIKE ''%[^a-z0-9_.]%''),
        value_text    NVARCHAR(2000)   NULL,
        value_type    VARCHAR(10)      NOT NULL CONSTRAINT CK_PlatSetting_Type CHECK (value_type IN (''BOOL'', ''INT'', ''TEXT'', ''DECIMAL'')),
        created_at    DATETIME2(3)     NOT NULL CONSTRAINT DF_PlatSetting_Created DEFAULT (SYSUTCDATETIME()),
        updated_at    DATETIME2(3)     NULL,
        updated_by    UNIQUEIDENTIFIER NULL CONSTRAINT FK_PlatSetting_UpdatedBy REFERENCES auth.tbl_Users (user_id),
        row_ver       ROWVERSION       NOT NULL)');

IF OBJECT_ID(N'platform.tbl_Setting_History', N'U') IS NULL
    EXEC (N'CREATE TABLE platform.tbl_Setting_History (
        history_id    BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_PlatSettingHist PRIMARY KEY,
        setting_key   VARCHAR(80)      NOT NULL,
        old_value     NVARCHAR(2000)   NULL,
        new_value     NVARCHAR(2000)   NULL,
        reason        NVARCHAR(300)    NOT NULL CONSTRAINT CK_PlatSettingHist_Reason CHECK (LEN(LTRIM(RTRIM(reason))) >= 3),
        batch_id      UNIQUEIDENTIFIER NOT NULL,
        changed_at    DATETIME2(3)     NOT NULL CONSTRAINT DF_PlatSettingHist_At DEFAULT (SYSUTCDATETIME()),
        changed_by    UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_PlatSettingHist_By REFERENCES auth.tbl_Users (user_id))');

IF OBJECT_ID(N'platform.TR_Setting_History_Append_Only', N'TR') IS NULL
    EXEC (N'CREATE TRIGGER platform.TR_Setting_History_Append_Only ON platform.tbl_Setting_History AFTER UPDATE, DELETE AS
            BEGIN
                SET NOCOUNT ON;
                IF EXISTS (SELECT 1 FROM deleted)
                    THROW 57603, N''Platform setting history is append-only.'', 1;
            END');

/* V. Checks before COMMIT */
SET @msg = NULL;
EXEC sp_executesql N'SELECT @n = COUNT(*) FROM masters.tbl_Roles WHERE role_code = N''PLATFORM_OWNER'' AND role_rank = 0 AND holds_all_permissions = 1 AND is_active = 1',
                   N'@n INT OUTPUT', @n = @n OUTPUT;
IF @n <> 1 SET @msg = N'PLATFORM_OWNER is missing or not rank 0';

IF @msg IS NULL
BEGIN
    EXEC sp_executesql N'SELECT @n = COUNT(*) FROM masters.tbl_Roles WHERE role_code = N''SUPER_ADMIN'' AND role_rank = 10',
                       N'@n INT OUTPUT', @n = @n OUTPUT;
    IF @n <> 1 SET @msg = N'SUPER_ADMIN is not rank 10';
END
IF @msg IS NULL AND (SELECT COUNT(*) FROM masters.tbl_Permissions WHERE permission_code LIKE N'PLATFORM[_]%') <> 6
    SET @msg = N'there are not exactly six PLATFORM_ permissions';
IF @msg IS NULL
BEGIN
    EXEC sp_executesql N'SELECT @n = COUNT(*) FROM masters.tbl_Role_Permissions rp JOIN masters.tbl_Roles r ON r.role_id = rp.role_id
                         JOIN masters.tbl_Permissions p ON p.permission_id = rp.permission_id
                         WHERE p.permission_code LIKE N''PLATFORM[_]%'' AND r.role_rank > 0',
                       N'@n INT OUTPUT', @n = @n OUTPUT;
    IF @n <> 0 SET @msg = N'a role below rank 0 holds a PLATFORM_ permission';
END
IF @msg IS NULL
BEGIN
    EXEC sp_executesql N'SELECT @n = COUNT(*) FROM masters.tbl_Permissions p WHERE NOT EXISTS
                         (SELECT 1 FROM masters.tbl_Role_Permissions rp JOIN masters.tbl_Roles r ON r.role_id = rp.role_id
                          WHERE r.role_code = N''PLATFORM_OWNER'' AND rp.permission_id = p.permission_id)',
                       N'@n INT OUTPUT', @n = @n OUTPUT;
    IF @n <> 0 SET @msg = N'PLATFORM_OWNER does not hold every permission';
END
IF @msg IS NULL
BEGIN
    EXEC sp_executesql N'SELECT @n = COUNT(*) FROM masters.tbl_Org_Unit WHERE org_code = ''PLATFORM'' AND is_platform = 1 AND parent_id IS NULL',
                       N'@n INT OUTPUT', @n = @n OUTPUT;
    IF @n <> 1 SET @msg = N'the Platform unit is missing or not top-level';
END
IF @msg IS NULL
BEGIN
    EXEC sp_executesql N'SELECT @n = COUNT(*) FROM auth.tbl_Users u
                         JOIN auth.tbl_User_Roles ur ON ur.user_id = u.user_id AND ur.IsActive = 1
                         JOIN masters.tbl_Roles r ON r.role_id = ur.role_id AND r.role_code = N''PLATFORM_OWNER''
                         WHERE u.Email = @e AND u.is_platform_account = 1',
                       N'@e NVARCHAR(255), @n INT OUTPUT', @e = @owner_email, @n = @n OUTPUT;
    IF @n < 1 SET @msg = N'the platform owner account is not set up';
END
IF @msg IS NULL AND OBJECT_ID(N'platform.tbl_Setting', N'U') IS NULL
    SET @msg = N'platform.tbl_Setting is missing';

IF @msg IS NOT NULL
BEGIN
    SET @msg = N'Check failed before COMMIT: ' + @msg + N'. Nothing was changed.';
    THROW 57602, @msg, 1;
END

COMMIT TRAN;

/* R. Report (no personal data: people as display names) */
SELECT DB_NAME() AS database_name, @granted_owner AS grants_added_platform_owner, @granted_super AS grants_added_super_admin;

EXEC (N'SELECT r.role_rank, r.role_code, r.role_name, r.is_active, r.holds_all_permissions,
              (SELECT COUNT(*) FROM masters.tbl_Role_Permissions rp WHERE rp.role_id = r.role_id) AS permissions,
              (SELECT COUNT(DISTINCT ur.user_id) FROM auth.tbl_User_Roles ur WHERE ur.role_id = r.role_id AND ur.IsActive = 1
                 AND (ur.effective_to IS NULL OR ur.effective_to > SYSUTCDATETIME())) AS active_holders
       FROM masters.tbl_Roles r
       WHERE r.role_rank < 100 OR r.role_code IN (N''ADMIN'', N''SYSTEM_ADMIN'', N''SUPER_ADMIN'')
       ORDER BY r.role_rank, r.role_code');

/* holders of SYSTEM_ADMIN, to be moved by SA2 (empty when it was retired) */
EXEC (N'SELECT LTRIM(RTRIM(CONCAT(u.first_name, N'' '', u.last_name))) AS display_name, u.UserType, ur.org_unit_id
       FROM auth.tbl_User_Roles ur
       JOIN masters.tbl_Roles r ON r.role_id = ur.role_id AND r.role_code = N''SYSTEM_ADMIN''
       JOIN auth.tbl_Users u ON u.user_id = ur.user_id
       WHERE ur.IsActive = 1 AND (ur.effective_to IS NULL OR ur.effective_to > SYSUTCDATETIME())');

EXEC (N'SELECT org_code, org_name, is_platform, parent_id FROM masters.tbl_Org_Unit WHERE parent_id IS NULL ORDER BY is_platform, org_code');
