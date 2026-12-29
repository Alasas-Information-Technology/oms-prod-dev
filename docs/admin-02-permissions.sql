/* =====================================================================
   admin-02-permissions.sql                               28 Dec 2026
   Permissions for the routes SA0 found with none (findings S1 and S7).

   What it adds (underscore spelling, per finding S8):
     BUDGET_MANAGE       create, change and delete fiscal years, budget
                         periods, categories, lines and currencies
                         (reading budget stays BUDGET.VIEW)
     SALARY_VIEW         read salary entries and salary history
     SALARY_MANAGE       create, change and delete salary entries
     LEAVE_SETUP_MANAGE  create, change and delete leave types and the
                         leave setup masters (reading them stays open to
                         signed-in internal users: the leave form needs them)
   Grants:
     BUDGET_MANAGE       FINANCE, SUPER_ADMIN
     SALARY_VIEW         HR, FINANCE, SUPER_ADMIN
     SALARY_MANAGE       HR, SUPER_ADMIN
     LEAVE_SETUP_MANAGE  HR, SUPER_ADMIN
   PLATFORM_OWNER holds every permission (holds_all_permissions), and is
   granted these too, so the grant table stays complete.

   Needs admin-01-hierarchy.sql first. Rules: preflight; one transaction
   with XACT_ABORT; idempotent; checks before COMMIT. Run the whole file.
   No GO. Errors: 57611 preflight, 57612 check before COMMIT.
   ===================================================================== */
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF COL_LENGTH(N'masters.tbl_Roles', N'role_rank') IS NULL
    THROW 57611, N'Run admin-01-hierarchy.sql first. Nothing was changed.', 1;

DECLARE @perm TABLE (code NVARCHAR(150), module NVARCHAR(50), descr NVARCHAR(200));
INSERT INTO @perm VALUES
 (N'BUDGET_MANAGE',      N'BUDGET', N'Create, change and delete fiscal years, budget periods, categories, lines and currencies'),
 (N'SALARY_VIEW',        N'SALARY', N'Read salary entries and salary history'),
 (N'SALARY_MANAGE',      N'SALARY', N'Create, change and delete salary entries'),
 (N'LEAVE_SETUP_MANAGE', N'LEAVE',  N'Create, change and delete leave types and leave setup');

DECLARE @grant TABLE (role_code NVARCHAR(100), code NVARCHAR(150));
INSERT INTO @grant VALUES
 (N'FINANCE', N'BUDGET_MANAGE'), (N'SUPER_ADMIN', N'BUDGET_MANAGE'), (N'PLATFORM_OWNER', N'BUDGET_MANAGE'),
 (N'HR', N'SALARY_VIEW'), (N'FINANCE', N'SALARY_VIEW'), (N'SUPER_ADMIN', N'SALARY_VIEW'), (N'PLATFORM_OWNER', N'SALARY_VIEW'),
 (N'HR', N'SALARY_MANAGE'), (N'SUPER_ADMIN', N'SALARY_MANAGE'), (N'PLATFORM_OWNER', N'SALARY_MANAGE'),
 (N'HR', N'LEAVE_SETUP_MANAGE'), (N'SUPER_ADMIN', N'LEAVE_SETUP_MANAGE'), (N'PLATFORM_OWNER', N'LEAVE_SETUP_MANAGE');

IF EXISTS (SELECT 1 FROM @grant g WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Roles r WHERE r.role_code = g.role_code AND r.is_active = 1))
    THROW 57611, N'A role to grant to is missing or inactive (FINANCE, HR, SUPER_ADMIN, PLATFORM_OWNER). Nothing was changed.', 1;

BEGIN TRAN;

INSERT INTO masters.tbl_Permissions (permission_code, module_name, Description, permission_class)
SELECT p.code, p.module, p.descr, N'GLOBAL'
FROM @perm p
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Permissions x WHERE x.permission_code = p.code);
DECLARE @added INT = @@ROWCOUNT;

INSERT INTO masters.tbl_Role_Permissions (role_id, permission_id)
SELECT r.role_id, x.permission_id
FROM @grant g
JOIN masters.tbl_Roles r ON r.role_code = g.role_code AND r.is_active = 1
JOIN masters.tbl_Permissions x ON x.permission_code = g.code
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Role_Permissions rp WHERE rp.role_id = r.role_id AND rp.permission_id = x.permission_id);
DECLARE @granted INT = @@ROWCOUNT;

/* V. Checks before COMMIT */
DECLARE @msg NVARCHAR(400) = NULL;
IF (SELECT COUNT(*) FROM masters.tbl_Permissions x JOIN @perm p ON p.code = x.permission_code) <> 4
    SET @msg = N'not all four permissions exist (or one is there twice)';
ELSE IF (SELECT COUNT(*) FROM @grant g
         JOIN masters.tbl_Roles r ON r.role_code = g.role_code
         JOIN masters.tbl_Permissions x ON x.permission_code = g.code
         JOIN masters.tbl_Role_Permissions rp ON rp.role_id = r.role_id AND rp.permission_id = x.permission_id) <> 13
    SET @msg = N'not all 13 grants are in place';

IF @msg IS NOT NULL
BEGIN
    SET @msg = N'Check failed before COMMIT: ' + @msg + N'. Nothing was changed.';
    THROW 57612, @msg, 1;
END

COMMIT TRAN;

/* R. Report */
SELECT DB_NAME() AS database_name, @added AS permissions_added, @granted AS grants_added;
SELECT g.code AS permission_code, g.role_code
FROM @grant g ORDER BY g.code, g.role_code;
