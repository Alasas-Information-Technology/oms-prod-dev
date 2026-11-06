# Identity link and demo clean-up: SQL runbook (6 Nov 2026)

Companion to `EMPLOYEE-USER-ORG-INTEGRATION.md`. This runbook holds the SQL for the parts you can see and check yourself: **look** (Part A), **make the administrator a real person and decide what is demo** (Part B), **link employees to users, make the sign-in name the work email and lock the rules into the database** (Part D), **prove it worked** (Part E). The actual deletion (Part C) is done by the script in prompt II2, because it must follow the live foreign keys, and I cannot see your database from here.

**Revised 6 Nov 2026 after your answers:** the live organisation root is **CHAIRMAN**; the sign-in name is the **work email**; the administrator login is linked to the employee **Suyog Pazhayapurayil Sanjeevan** (his code `DEMO-EM9-002` changes to a system-administrator code); person logins that match no employee are **removed**; collateral rows are **deleted**; outsourced staff use the **internal portal**; this is the **development** database.

Database: Azure SQL `DIEZ-BUILD-DB` on `diez-oms.database.windows.net`. Table and column names come from the structure catalog you attached (133 tables). That catalog **does not list indexes or triggers**, so Part A asks the database for them before anything is changed.

## 0. Rules for running this runbook

1. **Take a copy first.** In the Azure portal open the database, choose **Copy**, and name it `DIEZ-BUILD-DB-before-identity-20261106` (or run the statement below in the `master` database of the same server). Wait until it shows **Online**. This is your undo for everything below.
   ```sql
   -- run in the master database of the server
   CREATE DATABASE [DIEZ-BUILD-DB-before-identity-20261106] AS COPY OF [DIEZ-BUILD-DB];
   ```
   ```sql
   -- check progress (master); wait for state_desc = ONLINE
   SELECT name, state_desc FROM sys.databases WHERE name LIKE N'DIEZ-BUILD-DB%';
   ```
2. **Stop everything that writes** while you run Parts B to D: the backend, Antigravity test runs, scheduled jobs.
3. **Run each block on its own** (select it, run it). Several blocks add a column or a table that the next block uses, and SQL Server needs the first one to finish.
4. **Every block that changes data starts as a dry run** (`@Commit = 0`: it shows what it would do and rolls back). Change to `1` only after you have read the output.
5. Nothing here contains a password, hash or token.

Order: **A** (look) → **D1** (two empty columns) → **B0** (the administrator becomes a real person) → **B1 to B4** (decide) → **C** (clean up, prompt II2) → **D2 to D7** (link, align sign-in names, lock) → **E** (prove).

---

## Part A. Look (read-only, changes nothing)

### A1. Rows per table

```sql
SELECT s.name AS [schema], t.name AS [table], SUM(p.rows) AS row_count
FROM sys.tables t
JOIN sys.schemas s    ON s.schema_id = t.schema_id
JOIN sys.partitions p ON p.object_id = t.object_id AND p.index_id IN (0, 1)
GROUP BY s.name, t.name
ORDER BY s.name, t.name;
```

### A2. What the catalog does not show: triggers, temporal tables, unique indexes

```sql
-- triggers (a disabled or "append-only guard" trigger matters for the clean-up)
SELECT OBJECT_SCHEMA_NAME(tr.parent_id) AS [schema], OBJECT_NAME(tr.parent_id) AS [table],
       tr.name AS trigger_name, tr.is_disabled, tr.is_instead_of_trigger
FROM sys.triggers tr WHERE tr.parent_class = 1
ORDER BY 1, 2, 3;
```

```sql
-- system-versioned (temporal) tables
SELECT s.name AS [schema], t.name AS [table], t.temporal_type_desc
FROM sys.tables t JOIN sys.schemas s ON s.schema_id = t.schema_id
WHERE t.temporal_type <> 0;
```

```sql
-- unique and primary keys on the identity-related tables
SELECT OBJECT_SCHEMA_NAME(i.object_id) + N'.' + OBJECT_NAME(i.object_id) AS table_name,
       i.name AS index_name, i.is_unique, i.has_filter, i.filter_definition,
       STRING_AGG(c.name, N', ') WITHIN GROUP (ORDER BY ic.key_ordinal) AS key_columns
FROM sys.indexes i
JOIN sys.index_columns ic ON ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.is_included_column = 0
JOIN sys.columns c        ON c.object_id = ic.object_id AND c.column_id = ic.column_id
WHERE i.type > 0
  AND i.object_id IN (OBJECT_ID(N'auth.tbl_Users'), OBJECT_ID(N'auth.tbl_User_Roles'),
                      OBJECT_ID(N'auth.tbl_Local_Credentials'), OBJECT_ID(N'auth.tbl_User_Org_Unit_Assignment'),
                      OBJECT_ID(N'employee.tbl_Employee'), OBJECT_ID(N'employee.tbl_Employee_Assignment'),
                      OBJECT_ID(N'masters.tbl_Org_Unit'), OBJECT_ID(N'masters.tbl_Org_Unit_Manager'))
GROUP BY i.object_id, i.name, i.is_unique, i.has_filter, i.filter_definition
ORDER BY table_name, i.name;
```

### A3. Foreign keys that point at users, employees, organisation units and vendors

```sql
SELECT OBJECT_SCHEMA_NAME(fk.parent_object_id) + N'.' + OBJECT_NAME(fk.parent_object_id) AS child_table,
       COL_NAME(fkc.parent_object_id, fkc.parent_column_id) AS child_column,
       OBJECT_SCHEMA_NAME(fk.referenced_object_id) + N'.' + OBJECT_NAME(fk.referenced_object_id) AS parent_table,
       fk.delete_referential_action_desc AS on_delete, fk.is_disabled, fk.is_not_trusted
FROM sys.foreign_keys fk
JOIN sys.foreign_key_columns fkc ON fkc.constraint_object_id = fk.object_id
WHERE fk.referenced_object_id IN (OBJECT_ID(N'auth.tbl_Users'), OBJECT_ID(N'employee.tbl_Employee'),
                                  OBJECT_ID(N'masters.tbl_Org_Unit'), OBJECT_ID(N'vendor.tbl_Vendors'))
ORDER BY parent_table, child_table, child_column;
```

### A4. Which kinds of account exist

```sql
;WITH x AS (
  SELECT u.UserType, u.is_active,
         CASE WHEN u.vendor_id IS NULL THEN 0 ELSE 1 END AS has_vendor,
         CASE WHEN u.employee_id IS NULL OR LTRIM(RTRIM(u.employee_id)) = N'' THEN 0 ELSE 1 END AS has_employee_ref,
         CASE WHEN u.password_hash IS NULL THEN 0 ELSE 1 END AS hash_in_users,
         CASE WHEN EXISTS (SELECT 1 FROM auth.tbl_Local_Credentials lc
                           WHERE lc.user_id = u.user_id AND lc.is_active = 1) THEN 1 ELSE 0 END AS hash_in_credentials
  FROM auth.tbl_Users u)
SELECT UserType, is_active, has_vendor, has_employee_ref, hash_in_users, hash_in_credentials, COUNT(*) AS users
FROM x
GROUP BY UserType, is_active, has_vendor, has_employee_ref, hash_in_users, hash_in_credentials
ORDER BY UserType, is_active DESC;
```

### A5. Every user, with roles and what the employee reference points at

```sql
SELECT u.user_id, u.Username, u.Email, u.UserType, u.is_active,
       u.employee_id AS legacy_employee_ref,
       CASE WHEN u.employee_id IS NULL OR LTRIM(RTRIM(u.employee_id)) = N'' THEN N'no reference'
            WHEN EXISTS (SELECT 1 FROM employee.tbl_Employee e
                         WHERE e.employee_code = LTRIM(RTRIM(u.employee_id))
                            OR e.employee_id = TRY_CAST(LTRIM(RTRIM(u.employee_id)) AS uniqueidentifier))
                 THEN N'matches an employee'
            ELSE N'POINTS AT NOTHING' END AS reference_state,
       u.org_unit_id, u.vendor_id, u.created_at, u.last_login_at,
       (SELECT STRING_AGG(r.role_code, N', ')
        FROM auth.tbl_User_Roles ur JOIN masters.tbl_Roles r ON r.role_id = ur.role_id
        WHERE ur.user_id = u.user_id AND ur.IsActive = 1) AS roles
FROM auth.tbl_Users u
ORDER BY u.created_at;
```

### A6. The organisation tree, with what hangs on each unit

```sql
IF OBJECT_ID(N'tempdb..#tree') IS NOT NULL DROP TABLE #tree;

;WITH tree AS (
  SELECT o.org_unit_id, o.parent_id, o.org_code, o.org_name, o.unit_type_id, o.is_active,
         0 AS depth, CAST(o.org_code AS nvarchar(1000)) AS path
  FROM masters.tbl_Org_Unit o WHERE o.parent_id IS NULL
  UNION ALL
  SELECT c.org_unit_id, c.parent_id, c.org_code, c.org_name, c.unit_type_id, c.is_active,
         t.depth + 1, CAST(t.path + N' > ' + c.org_code AS nvarchar(1000))
  FROM masters.tbl_Org_Unit c JOIN tree t ON c.parent_id = t.org_unit_id
  WHERE t.depth < 10)
SELECT * INTO #tree FROM tree;

SELECT REPLICATE(N'    ', t.depth) + t.org_code AS org_code, t.org_name, ut.org_unit_code AS unit_type, t.is_active,
  (SELECT COUNT(*) FROM employee.tbl_Employee_Assignment a
    WHERE a.org_unit_id = t.org_unit_id AND a.is_current = 1 AND a.is_deleted = 0)      AS employees,
  (SELECT COUNT(*) FROM auth.tbl_Users u WHERE u.org_unit_id = t.org_unit_id)           AS users,
  (SELECT COUNT(*) FROM masters.tbl_Org_Unit_Manager m
    WHERE m.org_unit_id = t.org_unit_id AND m.is_active = 1)                            AS unit_heads,
  (SELECT COUNT(*) FROM requisition.tbl_Requisitions r WHERE r.org_unit_id = t.org_unit_id) AS requisitions,
  (SELECT COUNT(*) FROM budget.tbl_Budget_Lines b WHERE b.org_unit_id = t.org_unit_id)  AS budget_lines
FROM #tree t
JOIN masters.tbl_Org_Unit_Types ut ON ut.unit_type_id = t.unit_type_id
ORDER BY t.path;

-- units that are NOT reachable from a root (a loop or a broken parent link): must be empty
SELECT o.org_code, o.org_name, o.parent_id
FROM masters.tbl_Org_Unit o
WHERE NOT EXISTS (SELECT 1 FROM #tree t WHERE t.org_unit_id = o.org_unit_id);
```

### A7. Every employee (current organisation unit, outsourced flag, matched account)

```sql
SELECT e.employee_code, e.first_name, e.last_name, e.employment_status, e.is_active, e.is_deleted,
       e.archived_on, e.end_of_service_date, e.created_date, e.created_by,
       ou.org_code AS current_org_code, a.is_outsourced, v.code AS vendor_code,
       u.Username AS matched_username, u.is_active AS account_active
FROM employee.tbl_Employee e
OUTER APPLY (SELECT TOP 1 x.org_unit_id, x.is_outsourced, x.vendor_id
             FROM employee.tbl_Employee_Assignment x
             WHERE x.employee_id = e.employee_id AND x.is_current = 1 AND x.is_deleted = 0
             ORDER BY x.effective_from DESC) a
LEFT JOIN masters.tbl_Org_Unit ou ON ou.org_unit_id = a.org_unit_id
LEFT JOIN vendor.tbl_Vendors v    ON v.vendor_id = a.vendor_id
OUTER APPLY (SELECT TOP 1 y.Username, y.is_active FROM auth.tbl_Users y
             WHERE LTRIM(RTRIM(y.employee_id)) = e.employee_code
                OR TRY_CAST(LTRIM(RTRIM(y.employee_id)) AS uniqueidentifier) = e.employee_id) u
ORDER BY e.created_date;
```

### A8. Vendors

```sql
SELECT v.code, v.name, v.accreditation_status, v.is_active, v.coordinator_user_id,
       (SELECT COUNT(*) FROM employee.tbl_Employee_Assignment a
         WHERE a.vendor_id = v.vendor_id AND a.is_current = 1 AND a.is_deleted = 0) AS employees,
       (SELECT COUNT(*) FROM auth.tbl_Users u WHERE u.vendor_id = v.vendor_id)      AS vendor_users,
       (SELECT COUNT(*) FROM sourcing.tbl_Position_Vendors pv WHERE pv.vendor_id = v.vendor_id) AS positions
FROM vendor.tbl_Vendors v
ORDER BY v.code;
```

### A9. The health check: one number per known problem

Every line should be **0** after Part D. Today some will not be; that is the point.

```sql
SELECT 'DUPLICATE_USERNAME' AS check_code, COUNT(*) AS n
FROM (SELECT Username FROM auth.tbl_Users GROUP BY Username HAVING COUNT(*) > 1) x
UNION ALL SELECT 'DUPLICATE_EMAIL', COUNT(*)
FROM (SELECT Email FROM auth.tbl_Users GROUP BY Email HAVING COUNT(*) > 1) x
UNION ALL SELECT 'TWO_USERS_SAME_EMPLOYEE_REF', COUNT(*)
FROM (SELECT LTRIM(RTRIM(employee_id)) AS ref FROM auth.tbl_Users
      WHERE employee_id IS NOT NULL AND LTRIM(RTRIM(employee_id)) <> N''
      GROUP BY LTRIM(RTRIM(employee_id)) HAVING COUNT(*) > 1) x
UNION ALL SELECT 'USER_REF_POINTS_AT_NOTHING', COUNT(*)
FROM auth.tbl_Users u
WHERE u.employee_id IS NOT NULL AND LTRIM(RTRIM(u.employee_id)) <> N''
  AND NOT EXISTS (SELECT 1 FROM employee.tbl_Employee e
                  WHERE e.employee_code = LTRIM(RTRIM(u.employee_id))
                     OR e.employee_id = TRY_CAST(LTRIM(RTRIM(u.employee_id)) AS uniqueidentifier))
UNION ALL SELECT 'EMPLOYEE_WITHOUT_ACCOUNT', COUNT(*)
FROM employee.tbl_Employee e
WHERE ISNULL(e.is_deleted, 0) = 0 AND e.archived_on IS NULL
  AND NOT EXISTS (SELECT 1 FROM auth.tbl_Users u
                  WHERE LTRIM(RTRIM(u.employee_id)) = e.employee_code
                     OR TRY_CAST(LTRIM(RTRIM(u.employee_id)) AS uniqueidentifier) = e.employee_id)
UNION ALL SELECT 'EMPLOYEE_WITH_TWO_CURRENT_ASSIGNMENTS', COUNT(*)
FROM (SELECT employee_id FROM employee.tbl_Employee_Assignment
      WHERE is_current = 1 AND is_deleted = 0 GROUP BY employee_id HAVING COUNT(*) > 1) x
UNION ALL SELECT 'CURRENT_ASSIGNMENT_WITHOUT_ORG_UNIT', COUNT(*)
FROM employee.tbl_Employee_Assignment WHERE is_current = 1 AND is_deleted = 0 AND org_unit_id IS NULL
UNION ALL SELECT 'EMPLOYEE_WITHOUT_CURRENT_ASSIGNMENT', COUNT(*)
FROM employee.tbl_Employee e
WHERE ISNULL(e.is_deleted, 0) = 0
  AND NOT EXISTS (SELECT 1 FROM employee.tbl_Employee_Assignment a
                  WHERE a.employee_id = e.employee_id AND a.is_current = 1 AND a.is_deleted = 0)
UNION ALL SELECT 'USER_ROLE_WITHOUT_USER', COUNT(*)
FROM auth.tbl_User_Roles ur WHERE NOT EXISTS (SELECT 1 FROM auth.tbl_Users u WHERE u.user_id = ur.user_id)
UNION ALL SELECT 'USER_ROLE_WITHOUT_ROLE', COUNT(*)
FROM auth.tbl_User_Roles ur WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Roles r WHERE r.role_id = ur.role_id)
UNION ALL SELECT 'USER_ROLE_DUPLICATE_ACTIVE', COUNT(*)
FROM (SELECT user_id, role_id, org_unit_id FROM auth.tbl_User_Roles
      WHERE IsActive = 1 GROUP BY user_id, role_id, org_unit_id HAVING COUNT(*) > 1) x
UNION ALL SELECT 'APPROVAL_TASK_FOR_MISSING_USER', COUNT(*)
FROM approval.tbl_Tasks t WHERE NOT EXISTS (SELECT 1 FROM auth.tbl_Users u WHERE u.user_id = t.assignee_user_id)
UNION ALL SELECT 'OPEN_APPROVAL_TASK_FOR_DISABLED_USER', COUNT(*)
FROM approval.tbl_Tasks t JOIN auth.tbl_Users u ON u.user_id = t.assignee_user_id
WHERE t.status IN ('PENDING', 'QUEUED') AND u.is_active = 0
UNION ALL SELECT 'UNIT_HEAD_USER_HAS_NO_EMPLOYEE_REF', COUNT(*)
FROM masters.tbl_Org_Unit_Manager m JOIN auth.tbl_Users u ON u.user_id = m.user_id
WHERE m.is_active = 1 AND (u.employee_id IS NULL OR LTRIM(RTRIM(u.employee_id)) = N'')
UNION ALL SELECT 'PASSWORD_IN_TWO_PLACES', COUNT(*)
FROM auth.tbl_Users u
WHERE u.password_hash IS NOT NULL
  AND EXISTS (SELECT 1 FROM auth.tbl_Local_Credentials lc WHERE lc.user_id = u.user_id AND lc.is_active = 1)
UNION ALL SELECT 'ACCOUNT_WITHOUT_ANY_PASSWORD', COUNT(*)
FROM auth.tbl_Users u
WHERE u.password_hash IS NULL
  AND NOT EXISTS (SELECT 1 FROM auth.tbl_Local_Credentials lc WHERE lc.user_id = u.user_id AND lc.is_active = 1)
UNION ALL SELECT 'INTERNAL_USER_WITH_VENDOR', COUNT(*)
FROM auth.tbl_Users WHERE UserType = N'INTERNAL' AND vendor_id IS NOT NULL
UNION ALL SELECT 'VENDOR_USER_WITHOUT_VENDOR', COUNT(*)
FROM auth.tbl_Users WHERE UserType = N'VENDOR' AND vendor_id IS NULL
UNION ALL SELECT 'EMPLOYEE_WITHOUT_WORK_EMAIL', COUNT(*)
FROM employee.tbl_Employee e
WHERE ISNULL(e.is_deleted, 0) = 0 AND e.archived_on IS NULL
  AND NOT EXISTS (SELECT 1 FROM employee.tbl_Employee_Contact c
                  WHERE c.employee_id = e.employee_id AND c.effective_to IS NULL AND c.is_deleted = 0
                    AND c.work_email IS NOT NULL AND LTRIM(RTRIM(c.work_email)) <> N'')
UNION ALL SELECT 'DUPLICATE_CURRENT_WORK_EMAIL', COUNT(*)
FROM (SELECT LOWER(LTRIM(RTRIM(work_email))) AS em FROM employee.tbl_Employee_Contact
      WHERE effective_to IS NULL AND is_deleted = 0 AND work_email IS NOT NULL AND LTRIM(RTRIM(work_email)) <> N''
      GROUP BY LOWER(LTRIM(RTRIM(work_email))) HAVING COUNT(*) > 1) x
UNION ALL SELECT 'PERSON_LOGIN_NAME_IS_NOT_EMAIL', COUNT(*)
FROM auth.tbl_Users WHERE UserType = N'INTERNAL' AND LOWER(Username) <> LOWER(Email)
UNION ALL SELECT 'UNIT_WITH_TWO_ACTIVE_HEADS', COUNT(*)
FROM (SELECT org_unit_id FROM masters.tbl_Org_Unit_Manager
      WHERE manager_role_code = 'HEAD' AND is_active = 1 AND effective_to IS NULL
      GROUP BY org_unit_id HAVING COUNT(*) > 1) x
UNION ALL SELECT 'EMPLOYEE_STATUS_DIFFERS_FROM_CORE_COPY', COUNT(*)
FROM employee.tbl_Employee e
JOIN employee.tbl_Employee_Core c ON c.employee_id = e.employee_id AND c.effective_to IS NULL AND ISNULL(c.is_deleted, 0) = 0
WHERE ISNULL(e.employment_status, '') <> ISNULL(c.employment_status, '')
   OR ISNULL(CONVERT(varchar(10), e.end_of_service_date, 23), '') <> ISNULL(CONVERT(varchar(10), c.end_of_service_date, 23), '')
   OR ISNULL(e.is_active, 2) <> ISNULL(c.is_active, 2)
UNION ALL SELECT 'USER_ORG_DIFFERS_FROM_EMPLOYEE_ORG', COUNT(*)
FROM auth.tbl_Users u
JOIN employee.tbl_Employee e ON e.employee_code = LTRIM(RTRIM(u.employee_id))
JOIN employee.tbl_Employee_Assignment a ON a.employee_id = e.employee_id AND a.is_current = 1 AND a.is_deleted = 0
WHERE ISNULL(u.org_unit_id, '00000000-0000-0000-0000-000000000000')
   <> ISNULL(a.org_unit_id, '00000000-0000-0000-0000-000000000000')
ORDER BY check_code;
```

---

## Part B. Make the administrator a real person, then decide what is demo

### B0. The system administrator becomes a real person (one time, before the worksheet)

Your decision (6 Nov 2026): the administrator login you keep is linked to the employee **Suyog Pazhayapurayil Sanjeevan**, and his employee code `DEMO-EM9-002` is changed to a code that looks like a system administrator's. This block does that. It runs **before** the worksheet for two reasons: the old code contains "demo", so the worksheet would suggest deleting him, and his unit must be inside the live organisation (CHAIRMAN) or the clean-up would remove him along with the demo unit.

Run **D1 first** (two new, empty columns; nothing else changes).

This is a one-time correction made by script because the employee screen does not let anyone change an employee code. The version history of the employee is not touched; instead one row is written to `employee.tbl_Employee_Audit_Log` saying what changed. The employee code is not stored anywhere else (checked in the catalog) and the document storage paths use GUIDs, so renaming the code breaks nothing.

**B0.1 Look (read-only).** Exactly one employee row should come back, and you should see the login you use for development in the second list.

```sql
SELECT e.employee_id, e.employee_code, e.first_name, e.middle_name, e.last_name, e.employment_status,
       e.is_active, e.is_deleted, e.archived_on, e.end_of_service_date,
       ou.org_code AS current_unit, ou.org_name AS current_unit_name, c.work_email
FROM employee.tbl_Employee e
OUTER APPLY (SELECT TOP 1 x.org_unit_id FROM employee.tbl_Employee_Assignment x
             WHERE x.employee_id = e.employee_id AND x.is_current = 1 AND x.is_deleted = 0
             ORDER BY x.effective_from DESC) a
LEFT JOIN masters.tbl_Org_Unit ou ON ou.org_unit_id = a.org_unit_id
OUTER APPLY (SELECT TOP 1 y.work_email FROM employee.tbl_Employee_Contact y
             WHERE y.employee_id = e.employee_id AND y.effective_to IS NULL AND y.is_deleted = 0
             ORDER BY y.effective_from DESC) c
WHERE e.employee_code = N'DEMO-EM9-002' OR e.first_name LIKE N'%Suyog%' OR e.last_name LIKE N'%Sanjeevan%';
```

```sql
-- logins that hold an administrator role: yours (the value of E2E_ADMIN_USER) is one of these
SELECT u.Username, u.Email, u.UserType, u.is_active, u.employee_id AS old_reference,
       (SELECT STRING_AGG(r.role_code, N', ')
        FROM auth.tbl_User_Roles ur JOIN masters.tbl_Roles r ON r.role_id = ur.role_id
        WHERE ur.user_id = u.user_id AND ur.IsActive = 1) AS roles
FROM auth.tbl_Users u
WHERE EXISTS (SELECT 1 FROM auth.tbl_User_Roles ur JOIN masters.tbl_Roles r ON r.role_id = ur.role_id
              WHERE ur.user_id = u.user_id AND ur.IsActive = 1
                AND r.role_code IN (N'SYSTEM_ADMIN', N'SUPER_ADMIN', N'ADMIN'))
ORDER BY u.Username;
```

**B0.2 Apply (dry run first).** Edit the five values at the top. `SYSADMIN-001` is my suggestion for the new code; change it if you prefer another. `@AdminUnitCode` is the live unit where he sits: `CHAIRMAN` works, but if the CHAIRMAN tree has an IT or administration unit (see A6), use that.

```sql
DECLARE @Commit bit = 0;   -- 0 = show only, 1 = save

-- EDIT these five values
DECLARE @OldCode         nvarchar(50)  = N'DEMO-EM9-002';
DECLARE @NewCode         nvarchar(50)  = N'SYSADMIN-001';
DECLARE @AdminUnitCode   varchar(50)   = 'CHAIRMAN';                 -- a unit inside the live organisation
DECLARE @AdminUsername   nvarchar(150) = N'ADMIN_USERNAME_HERE';     -- the login you use for development
DECLARE @LiveRootOrgCode varchar(50)   = 'CHAIRMAN';

DECLARE @EmpId uniqueidentifier, @UserId uniqueidentifier, @UnitId uniqueidentifier;
DECLARE @WorkEmail nvarchar(254), @InLive bit = 0;

IF (SELECT COUNT(*) FROM employee.tbl_Employee WHERE employee_code = @OldCode) <> 1
  THROW 50210, N'The employee code to change was not found exactly once.', 1;
IF EXISTS (SELECT 1 FROM employee.tbl_Employee WHERE employee_code = @NewCode)
  THROW 50211, N'The new employee code is already in use.', 1;
IF (SELECT COUNT(*) FROM auth.tbl_Users WHERE Username = @AdminUsername) <> 1
  THROW 50212, N'The administrator login was not found exactly once. Check the username.', 1;
IF (SELECT COUNT(*) FROM masters.tbl_Org_Unit WHERE org_code = @AdminUnitCode AND is_active = 1) <> 1
  THROW 50213, N'The unit was not found exactly once, or it is not active.', 1;

SELECT @EmpId  = employee_id FROM employee.tbl_Employee WHERE employee_code = @OldCode;
SELECT @UserId = user_id     FROM auth.tbl_Users        WHERE Username = @AdminUsername;
SELECT @UnitId = org_unit_id FROM masters.tbl_Org_Unit  WHERE org_code = @AdminUnitCode;

;WITH up AS (
  SELECT o.org_unit_id, o.parent_id, o.org_code, 0 AS depth FROM masters.tbl_Org_Unit o WHERE o.org_unit_id = @UnitId
  UNION ALL
  SELECT p.org_unit_id, p.parent_id, p.org_code, up.depth + 1
  FROM masters.tbl_Org_Unit p JOIN up ON p.org_unit_id = up.parent_id WHERE up.depth < 12)
SELECT @InLive = 1 FROM up WHERE org_code = @LiveRootOrgCode;
IF @InLive = 0
  THROW 50214, N'That unit is not inside the live organisation. Choose a unit under the live root.', 1;

IF NOT EXISTS (SELECT 1 FROM employee.tbl_Employee e
               WHERE e.employee_id = @EmpId AND ISNULL(e.is_deleted, 0) = 0 AND ISNULL(e.is_active, 1) = 1
                 AND e.archived_on IS NULL AND ISNULL(e.employment_status, N'ACTIVE') <> N'INACTIVE'
                 AND (e.end_of_service_date IS NULL
                      OR e.end_of_service_date >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE 'Arabian Standard Time' AS date)))
  THROW 50215, N'This employee is not active. A system administrator must be an active employee.', 1;

SELECT TOP 1 @WorkEmail = y.work_email
FROM employee.tbl_Employee_Contact y
WHERE y.employee_id = @EmpId AND y.effective_to IS NULL AND y.is_deleted = 0
ORDER BY y.effective_from DESC;
IF @WorkEmail IS NULL OR LTRIM(RTRIM(@WorkEmail)) = N''
  THROW 50216, N'This employee has no work email. Add it on the employee screen first: it becomes the sign-in name.', 1;

IF EXISTS (SELECT 1 FROM auth.tbl_Users WHERE linked_employee_id = @EmpId AND user_id <> @UserId)
  THROW 50217, N'Another login is already linked to this employee.', 1;

BEGIN TRAN;

UPDATE employee.tbl_Employee
SET employee_code = @NewCode, modified_by = N'identity-runbook', modified_date = SYSUTCDATETIME()
WHERE employee_id = @EmpId;

INSERT employee.tbl_Employee_Audit_Log (employee_id, target_table, target_record_id, action_code, changed_by, changed_at, change_summary)
VALUES (@EmpId, N'tbl_Employee', @EmpId, 'CODE_CORRECTED', N'identity-runbook', SYSUTCDATETIME(),
        CONCAT(N'Employee code changed from ', @OldCode, N' to ', @NewCode, N' (system administrator, decision of 6 Nov 2026)'));

UPDATE employee.tbl_Employee_Assignment
SET org_unit_id = @UnitId, modified_by = N'identity-runbook', modified_date = SYSUTCDATETIME()
WHERE employee_id = @EmpId AND is_current = 1 AND is_deleted = 0
  AND ISNULL(org_unit_id, '00000000-0000-0000-0000-000000000000') <> @UnitId;

UPDATE auth.tbl_Users
SET linked_employee_id = @EmpId, employee_id = @NewCode, org_unit_id = @UnitId, updated_at = SYSUTCDATETIME()
WHERE user_id = @UserId;

-- what it looks like now (no passwords, no hashes)
SELECT e.employee_code, e.first_name, e.last_name, ou.org_code AS unit, @WorkEmail AS work_email,
       u.Username AS login_username, u.employee_id AS old_reference, u.linked_employee_id
FROM employee.tbl_Employee e
JOIN auth.tbl_Users u ON u.user_id = @UserId
OUTER APPLY (SELECT TOP 1 x.org_unit_id FROM employee.tbl_Employee_Assignment x
             WHERE x.employee_id = e.employee_id AND x.is_current = 1 AND x.is_deleted = 0
             ORDER BY x.effective_from DESC) a
LEFT JOIN masters.tbl_Org_Unit ou ON ou.org_unit_id = a.org_unit_id
WHERE e.employee_id = @EmpId;

IF @Commit = 1 BEGIN COMMIT TRAN; PRINT 'Saved.'; END
ELSE BEGIN ROLLBACK TRAN; PRINT 'Dry run only: nothing was saved. Set @Commit = 1 to save.'; END
```

**B0.3 After saving.** Run B0.1 again: the employee now has the new code and sits inside CHAIRMAN, and the login's `old_reference` equals the new code. His **reporting manager**, if any, may be a demo employee: that is cleared automatically by the clean-up and reported for HR to set again. His **sign-in name** is changed to his work email in step D2d, after the clean-up; until then keep using your current username. Do not forget that `E2E_ADMIN_USER` must be updated to the new sign-in name after D2d.

### B1. Create the worksheet

Nothing is deleted by Part B. B1 to B3 build four small tables, fill them with **suggestions**, and show them to you. The clean-up (Part C) deletes only rows where **you** set `decision = 'DELETE'`. A row with no decision stops the clean-up.

```sql
IF SCHEMA_ID(N'zz_cleanup') IS NULL EXEC (N'CREATE SCHEMA zz_cleanup');
GO
-- safe to run twice: a table that already exists (with your decisions in it) is left alone
IF OBJECT_ID(N'zz_cleanup.cls_org_unit', N'U') IS NULL
CREATE TABLE zz_cleanup.cls_org_unit (
  org_unit_id uniqueidentifier NOT NULL PRIMARY KEY,
  org_code    varchar(50)      NOT NULL,
  org_name    nvarchar(200)    NOT NULL,
  path        nvarchar(1000)   NULL,
  suggested   varchar(6)       NOT NULL,
  reason      nvarchar(200)    NULL,
  decision    varchar(6)       NULL,
  CONSTRAINT CK_cls_org_unit_decision CHECK (decision IS NULL OR decision IN ('KEEP', 'DELETE')));
IF OBJECT_ID(N'zz_cleanup.cls_employee', N'U') IS NULL
CREATE TABLE zz_cleanup.cls_employee (
  employee_id   uniqueidentifier NOT NULL PRIMARY KEY,
  employee_code nvarchar(50)     NOT NULL,
  full_name     nvarchar(250)    NULL,
  org_code      varchar(50)      NULL,
  suggested     varchar(6)       NOT NULL,
  reason        nvarchar(200)    NULL,
  decision      varchar(6)       NULL,
  CONSTRAINT CK_cls_employee_decision CHECK (decision IS NULL OR decision IN ('KEEP', 'DELETE')));
IF OBJECT_ID(N'zz_cleanup.cls_user', N'U') IS NULL
CREATE TABLE zz_cleanup.cls_user (
  user_id             uniqueidentifier NOT NULL PRIMARY KEY,
  username            nvarchar(150)    NOT NULL,
  email               nvarchar(255)    NULL,
  user_type           nvarchar(50)     NULL,
  legacy_employee_ref nvarchar(50)     NULL,
  employee_id         uniqueidentifier NULL,      -- the one employee this login belongs to, when it is clear
  match_basis         varchar(40)      NULL,      -- LINKED, OLD_REFERENCE, WORK_EMAIL (or a combination)
  employee_matches    int              NULL,      -- how many different employees the login could belong to
  roles               nvarchar(1000)   NULL,
  suggested           varchar(6)       NOT NULL,
  reason              nvarchar(200)    NULL,
  decision            varchar(6)       NULL,
  CONSTRAINT CK_cls_user_decision CHECK (decision IS NULL OR decision IN ('KEEP', 'DELETE')));
IF OBJECT_ID(N'zz_cleanup.cls_vendor', N'U') IS NULL
CREATE TABLE zz_cleanup.cls_vendor (
  vendor_id uniqueidentifier NOT NULL PRIMARY KEY,
  code      varchar(20)      NOT NULL,
  name      nvarchar(200)    NOT NULL,
  suggested varchar(6)       NOT NULL,
  reason    nvarchar(200)    NULL,
  decision  varchar(6)       NULL,
  CONSTRAINT CK_cls_vendor_decision CHECK (decision IS NULL OR decision IN ('KEEP', 'DELETE')));
```

### B2. Fill the suggestions

Edit only the lines marked **EDIT**. The suggestion rules are deliberately simple and cautious:

- a unit is suggested **KEEP** only if it sits inside the live root (**CHAIRMAN**) **and** neither it nor any parent looks like demo data;
- an employee follows its unit, and is suggested DELETE if its code or name looks like demo data; the administrator's employee is always KEEP;
- a login is matched to an employee three ways: its link, its old `employee_id` reference, or its email equal to the employee's current work email. A person login (`INTERNAL`) that matches **no** employee is suggested **DELETE** (your decision: remove); one that matches **more than one** is suggested KEEP and flagged for you; vendor, system and service logins follow their vendor and the demo patterns only;
- the administrator login is always KEEP;
- a vendor is suggested DELETE only if its code or name looks like demo data.

```sql
-- EDIT 1: the root of the real DIEZ organisation (your answer: CHAIRMAN)
DECLARE @LiveRootOrgCode varchar(50) = 'CHAIRMAN';

-- EDIT 2: the administrator from B0: the login's username and the employee's NEW code
DECLARE @AdminUsername     nvarchar(150) = N'ADMIN_USERNAME_HERE';
DECLARE @AdminEmployeeCode nvarchar(50)  = N'SYSADMIN-001';

-- EDIT 3: role codes that mean "administrator" in your database (see roles in Part A5)
DECLARE @AdminRoleCodes TABLE (role_code nvarchar(100));
INSERT @AdminRoleCodes VALUES (N'SYSTEM_ADMIN'), (N'SUPER_ADMIN'), (N'ADMIN');

-- Re-running this block rebuilds the suggestions and ERASES any decision you have already made.
-- It refuses to do that unless you set this to 1 on purpose.
DECLARE @Reset bit = 0;

-- EDIT 4: words and prefixes that mark demo or test data. [_] means a real underscore.
DECLARE @DemoPatterns TABLE (p nvarchar(100));
INSERT @DemoPatterns VALUES (N'ZZ[_]E2E%'), (N'SS[_]%'), (N'DV[_]%'), (N'E2E[_]%'), (N'TEST[_]%'),
                            (N'%demo%'), (N'%sample%'), (N'%dummy%');

IF NOT EXISTS (SELECT 1 FROM masters.tbl_Org_Unit WHERE org_code = @LiveRootOrgCode)
  THROW 50201, N'The live root organisation code was not found. Fix EDIT 1.', 1;
IF (SELECT COUNT(*) FROM auth.tbl_Users WHERE Username = @AdminUsername) <> 1
  THROW 50203, N'The administrator login was not found exactly once. Fix EDIT 2.', 1;
IF (SELECT COUNT(*) FROM employee.tbl_Employee WHERE employee_code = @AdminEmployeeCode) <> 1
  THROW 50204, N'The administrator employee code was not found. Run B0 first, then fix EDIT 2.', 1;

IF @Reset = 0 AND (EXISTS (SELECT 1 FROM zz_cleanup.cls_org_unit WHERE decision IS NOT NULL)
                OR EXISTS (SELECT 1 FROM zz_cleanup.cls_employee WHERE decision IS NOT NULL)
                OR EXISTS (SELECT 1 FROM zz_cleanup.cls_user     WHERE decision IS NOT NULL)
                OR EXISTS (SELECT 1 FROM zz_cleanup.cls_vendor   WHERE decision IS NOT NULL))
  THROW 50202, N'Decisions already exist in the worksheet. Set @Reset = 1 only if you want to start over.', 1;

DELETE FROM zz_cleanup.cls_user; DELETE FROM zz_cleanup.cls_employee;
DELETE FROM zz_cleanup.cls_vendor; DELETE FROM zz_cleanup.cls_org_unit;

-- ---- organisation units
IF OBJECT_ID(N'tempdb..#org') IS NOT NULL DROP TABLE #org;
IF OBJECT_ID(N'tempdb..#tree') IS NOT NULL DROP TABLE #tree;

SELECT o.org_unit_id, o.parent_id, o.org_code, o.org_name,
       CAST(CASE WHEN EXISTS (SELECT 1 FROM @DemoPatterns d
                              WHERE o.org_code LIKE d.p OR o.org_name LIKE d.p) THEN 1 ELSE 0 END AS bit) AS own_demo
INTO #org FROM masters.tbl_Org_Unit o;

;WITH tree AS (
  SELECT g.org_unit_id, g.parent_id, g.org_code, g.org_name, 0 AS depth,
         CAST(CASE WHEN g.org_code = @LiveRootOrgCode THEN 1 ELSE 0 END AS bit) AS in_live,
         g.own_demo AS demo, CAST(g.org_code AS nvarchar(1000)) AS path
  FROM #org g WHERE g.parent_id IS NULL
  UNION ALL
  SELECT c.org_unit_id, c.parent_id, c.org_code, c.org_name, t.depth + 1,
         CAST(CASE WHEN t.in_live = 1 OR c.org_code = @LiveRootOrgCode THEN 1 ELSE 0 END AS bit),
         CAST(CASE WHEN t.demo = 1 OR c.own_demo = 1 THEN 1 ELSE 0 END AS bit),
         CAST(t.path + N' > ' + c.org_code AS nvarchar(1000))
  FROM #org c JOIN tree t ON c.parent_id = t.org_unit_id
  WHERE t.depth < 10)
SELECT * INTO #tree FROM tree;

INSERT zz_cleanup.cls_org_unit (org_unit_id, org_code, org_name, path, suggested, reason)
SELECT o.org_unit_id, o.org_code, o.org_name, t.path,
       CASE WHEN t.org_unit_id IS NOT NULL AND t.in_live = 1 AND t.demo = 0 THEN 'KEEP' ELSE 'DELETE' END,
       CASE WHEN t.org_unit_id IS NULL THEN N'not connected to the organisation tree'
            WHEN t.in_live = 0         THEN N'outside the live organisation'
            WHEN t.demo = 1            THEN N'this unit or a parent looks like demo data'
            ELSE N'inside the live organisation' END
FROM masters.tbl_Org_Unit o LEFT JOIN #tree t ON t.org_unit_id = o.org_unit_id;

-- ---- vendors
INSERT zz_cleanup.cls_vendor (vendor_id, code, name, suggested, reason)
SELECT v.vendor_id, v.code, v.name,
       CASE WHEN EXISTS (SELECT 1 FROM @DemoPatterns d WHERE v.code LIKE d.p OR v.name LIKE d.p)
            THEN 'DELETE' ELSE 'KEEP' END,
       CASE WHEN EXISTS (SELECT 1 FROM @DemoPatterns d WHERE v.code LIKE d.p OR v.name LIKE d.p)
            THEN N'code or name looks like demo data' ELSE N'no demo marker' END
FROM vendor.tbl_Vendors v;

-- ---- employees (follow the current organisation unit; the administrator is always kept)
INSERT zz_cleanup.cls_employee (employee_id, employee_code, full_name, org_code, suggested, reason)
SELECT e.employee_id, e.employee_code, LTRIM(RTRIM(CONCAT(e.first_name, N' ', e.last_name))), co.org_code,
       CASE WHEN e.employee_code = @AdminEmployeeCode THEN 'KEEP'
            WHEN dm.hit = 1 OR co.suggested = 'DELETE' THEN 'DELETE' ELSE 'KEEP' END,
       CASE WHEN e.employee_code = @AdminEmployeeCode THEN N'the system administrator (your decision)'
            WHEN dm.hit = 1 THEN N'code or name looks like demo data'
            WHEN co.suggested = 'DELETE' THEN N'works in a unit suggested for deletion'
            WHEN ca.org_unit_id IS NULL THEN N'no organisation unit set: please review'
            ELSE N'works in the live organisation' END
FROM employee.tbl_Employee e
OUTER APPLY (SELECT TOP 1 a.org_unit_id FROM employee.tbl_Employee_Assignment a
             WHERE a.employee_id = e.employee_id AND a.is_current = 1 AND a.is_deleted = 0
             ORDER BY a.effective_from DESC) ca
LEFT JOIN zz_cleanup.cls_org_unit co ON co.org_unit_id = ca.org_unit_id
OUTER APPLY (SELECT CAST(CASE WHEN EXISTS (SELECT 1 FROM @DemoPatterns d
                                           WHERE e.employee_code LIKE d.p OR e.first_name LIKE d.p
                                              OR e.last_name LIKE d.p) THEN 1 ELSE 0 END AS bit) AS hit) dm;

-- ---- which employee does each login belong to? (link, old reference, or work email)
IF OBJECT_ID(N'tempdb..#ue') IS NOT NULL DROP TABLE #ue;
IF OBJECT_ID(N'tempdb..#ue2') IS NOT NULL DROP TABLE #ue2;

SELECT x.user_id, x.employee_id, STRING_AGG(x.basis, N'+') WITHIN GROUP (ORDER BY x.basis) AS basis
INTO #ue
FROM (
  SELECT DISTINCT m.user_id, m.employee_id, m.basis FROM (
    SELECT u.user_id, u.linked_employee_id AS employee_id, 'LINKED' AS basis
    FROM auth.tbl_Users u WHERE u.linked_employee_id IS NOT NULL
    UNION ALL
    SELECT u.user_id, e.employee_id, 'OLD_REFERENCE'
    FROM auth.tbl_Users u JOIN employee.tbl_Employee e ON e.employee_code = LTRIM(RTRIM(u.employee_id))
    WHERE u.employee_id IS NOT NULL AND LTRIM(RTRIM(u.employee_id)) <> N''
    UNION ALL
    SELECT u.user_id, e.employee_id, 'OLD_REFERENCE'
    FROM auth.tbl_Users u JOIN employee.tbl_Employee e
      ON e.employee_id = TRY_CAST(LTRIM(RTRIM(u.employee_id)) AS uniqueidentifier)
    UNION ALL
    SELECT u.user_id, c.employee_id, 'WORK_EMAIL'
    FROM auth.tbl_Users u
    JOIN employee.tbl_Employee_Contact c
      ON LOWER(LTRIM(RTRIM(c.work_email))) = LOWER(LTRIM(RTRIM(u.Email)))
     AND c.effective_to IS NULL AND c.is_deleted = 0
  ) m
) x
GROUP BY x.user_id, x.employee_id;

SELECT y.user_id, y.employee_id, y.basis, COUNT(*) OVER (PARTITION BY y.user_id) AS n
INTO #ue2 FROM #ue y;

-- ---- logins
INSERT zz_cleanup.cls_user (user_id, username, email, user_type, legacy_employee_ref, employee_id, match_basis,
                            employee_matches, roles, suggested, reason)
SELECT u.user_id, u.Username, u.Email, u.UserType, u.employee_id,
       CASE WHEN m.n = 1 THEN m.employee_id END,
       CASE WHEN m.n = 1 THEN m.basis END,
       ISNULL(m.n, 0),
       (SELECT STRING_AGG(r.role_code, N', ')
        FROM auth.tbl_User_Roles ur JOIN masters.tbl_Roles r ON r.role_id = ur.role_id
        WHERE ur.user_id = u.user_id AND ur.IsActive = 1),
       CASE WHEN u.Username = @AdminUsername THEN 'KEEP'
            WHEN pat.hit = 1 THEN 'DELETE'
            WHEN u.UserType = N'INTERNAL' AND ISNULL(m.n, 0) = 0 THEN 'DELETE'
            WHEN u.UserType = N'INTERNAL' AND m.n > 1 THEN 'KEEP'
            WHEN ce.suggested = 'DELETE' OR co.suggested = 'DELETE' OR cv.suggested = 'DELETE' THEN 'DELETE'
            ELSE 'KEEP' END,
       CASE WHEN u.Username = @AdminUsername THEN N'the system administrator (your decision)'
            WHEN pat.hit = 1 THEN N'username, email or name looks like demo data'
            WHEN u.UserType = N'INTERNAL' AND ISNULL(m.n, 0) = 0
                 THEN N'matches no employee record (your decision: remove)'
            WHEN u.UserType = N'INTERNAL' AND m.n > 1
                 THEN N'could belong to more than one employee: needs your decision'
            WHEN ce.suggested = 'DELETE' THEN N'belongs to an employee suggested for deletion'
            WHEN co.suggested = 'DELETE' THEN N'belongs to a unit suggested for deletion'
            WHEN cv.suggested = 'DELETE' THEN N'belongs to a vendor suggested for deletion'
            ELSE N'no demo marker' END
       + CASE WHEN adm.is_admin = 1 AND u.Username <> @AdminUsername
              THEN N' (holds an administrator role: confirm)' ELSE N'' END
FROM auth.tbl_Users u
OUTER APPLY (SELECT TOP 1 x.employee_id, x.basis, x.n FROM #ue2 x
             WHERE x.user_id = u.user_id ORDER BY x.employee_id) m
OUTER APPLY (SELECT CAST(CASE WHEN EXISTS (SELECT 1 FROM @DemoPatterns d
                                           WHERE u.Username LIKE d.p OR u.Email LIKE d.p
                                              OR u.first_name LIKE d.p OR u.last_name LIKE d.p) THEN 1 ELSE 0 END AS bit) AS hit) pat
OUTER APPLY (SELECT CAST(CASE WHEN EXISTS (SELECT 1 FROM auth.tbl_User_Roles ur
                                            JOIN masters.tbl_Roles r ON r.role_id = ur.role_id
                                            JOIN @AdminRoleCodes a ON a.role_code = r.role_code
                                            WHERE ur.user_id = u.user_id AND ur.IsActive = 1) THEN 1 ELSE 0 END AS bit) AS is_admin) adm
LEFT JOIN zz_cleanup.cls_employee ce ON ce.employee_id = m.employee_id AND m.n = 1
LEFT JOIN zz_cleanup.cls_org_unit co ON co.org_unit_id = u.org_unit_id
LEFT JOIN zz_cleanup.cls_vendor   cv ON cv.vendor_id   = u.vendor_id;
```

### B3. Review the suggestions

```sql
SELECT N'org units' AS entity, suggested, COUNT(*) AS n FROM zz_cleanup.cls_org_unit GROUP BY suggested
UNION ALL SELECT N'employees', suggested, COUNT(*) FROM zz_cleanup.cls_employee GROUP BY suggested
UNION ALL SELECT N'users',     suggested, COUNT(*) FROM zz_cleanup.cls_user     GROUP BY suggested
UNION ALL SELECT N'vendors',   suggested, COUNT(*) FROM zz_cleanup.cls_vendor   GROUP BY suggested;
```

Read each list. The lists you must look at line by line are the **DELETE** rows (is it really demo?) and the **KEEP** rows with a reason other than "inside the live organisation" or "no demo marker".

```sql
SELECT path, org_code, org_name, suggested, reason FROM zz_cleanup.cls_org_unit ORDER BY path;
SELECT org_code, employee_code, full_name, suggested, reason FROM zz_cleanup.cls_employee ORDER BY suggested, org_code, employee_code;
SELECT username, email, user_type, roles, match_basis, employee_matches, suggested, reason FROM zz_cleanup.cls_user ORDER BY suggested, username;
SELECT code, name, suggested, reason FROM zz_cleanup.cls_vendor ORDER BY code;
```

Change any row you disagree with. For example, to keep one unit and everything the rules would delete under it, set the unit and then its employees and logins:

```sql
UPDATE zz_cleanup.cls_org_unit SET decision = 'KEEP'   WHERE org_code = 'SOME_UNIT_CODE';
UPDATE zz_cleanup.cls_employee SET decision = 'KEEP'   WHERE employee_code IN (N'E1001', N'E1002');
UPDATE zz_cleanup.cls_user     SET decision = 'DELETE' WHERE username = N'old.demo.user';
```

When the rest is right, accept the suggestions for every row you have not decided yourself:

```sql
UPDATE zz_cleanup.cls_org_unit SET decision = suggested WHERE decision IS NULL;
UPDATE zz_cleanup.cls_employee SET decision = suggested WHERE decision IS NULL;
UPDATE zz_cleanup.cls_user     SET decision = suggested WHERE decision IS NULL;
UPDATE zz_cleanup.cls_vendor   SET decision = suggested WHERE decision IS NULL;
```

### B4. The safety check (must return no row whose problem does not start with WARN)

Run this after every change to the worksheet. The clean-up script runs the same checks and refuses to start while any blocking row exists.

```sql
SELECT N'UNDECIDED' AS problem, N'org unit' AS entity, org_code AS ref FROM zz_cleanup.cls_org_unit WHERE decision IS NULL
UNION ALL SELECT N'UNDECIDED', N'employee', employee_code FROM zz_cleanup.cls_employee WHERE decision IS NULL
UNION ALL SELECT N'UNDECIDED', N'user',     username      FROM zz_cleanup.cls_user     WHERE decision IS NULL
UNION ALL SELECT N'UNDECIDED', N'vendor',   code          FROM zz_cleanup.cls_vendor   WHERE decision IS NULL
UNION ALL SELECT N'KEPT_UNIT_UNDER_DELETED_PARENT', N'org unit', k.org_code
FROM zz_cleanup.cls_org_unit k
JOIN masters.tbl_Org_Unit o ON o.org_unit_id = k.org_unit_id
JOIN zz_cleanup.cls_org_unit p ON p.org_unit_id = o.parent_id
WHERE k.decision = 'KEEP' AND p.decision = 'DELETE'
UNION ALL SELECT N'KEPT_EMPLOYEE_IN_DELETED_UNIT', N'employee', e.employee_code
FROM zz_cleanup.cls_employee e
JOIN employee.tbl_Employee_Assignment a ON a.employee_id = e.employee_id AND a.is_current = 1 AND a.is_deleted = 0
JOIN zz_cleanup.cls_org_unit o ON o.org_unit_id = a.org_unit_id
WHERE e.decision = 'KEEP' AND o.decision = 'DELETE'
UNION ALL SELECT N'KEPT_USER_OF_DELETED_EMPLOYEE', N'user', u.username
FROM zz_cleanup.cls_user u
JOIN zz_cleanup.cls_employee e ON e.employee_id = u.employee_id
WHERE u.decision = 'KEEP' AND e.decision = 'DELETE'
UNION ALL SELECT N'KEPT_USER_IN_DELETED_UNIT', N'user', cu.username
FROM zz_cleanup.cls_user cu
JOIN auth.tbl_Users u ON u.user_id = cu.user_id
JOIN zz_cleanup.cls_org_unit o ON o.org_unit_id = u.org_unit_id
WHERE cu.decision = 'KEEP' AND o.decision = 'DELETE'
UNION ALL SELECT N'KEPT_USER_OF_DELETED_VENDOR', N'user', cu.username
FROM zz_cleanup.cls_user cu
JOIN auth.tbl_Users u ON u.user_id = cu.user_id
JOIN zz_cleanup.cls_vendor v ON v.vendor_id = u.vendor_id
WHERE cu.decision = 'KEEP' AND v.decision = 'DELETE'
UNION ALL SELECT N'NO_KEPT_ACTIVE_ADMIN', N'user', N'(none)'
WHERE NOT EXISTS (
  SELECT 1 FROM zz_cleanup.cls_user cu
  JOIN auth.tbl_Users u ON u.user_id = cu.user_id AND u.is_active = 1
  JOIN auth.tbl_User_Roles ur ON ur.user_id = u.user_id AND ur.IsActive = 1
  JOIN masters.tbl_Roles r ON r.role_id = ur.role_id AND r.role_code IN (N'SYSTEM_ADMIN', N'SUPER_ADMIN', N'ADMIN')
  WHERE cu.decision = 'KEEP'
    AND (u.password_hash IS NOT NULL
         OR EXISTS (SELECT 1 FROM auth.tbl_Local_Credentials lc WHERE lc.user_id = u.user_id AND lc.is_active = 1)))
UNION ALL SELECT N'WARN_DELETED_USER_OF_KEPT_EMPLOYEE', N'user', u.username
FROM zz_cleanup.cls_user u
JOIN zz_cleanup.cls_employee e ON e.employee_id = u.employee_id
WHERE u.decision = 'DELETE' AND e.decision = 'KEEP'
UNION ALL SELECT N'WARN_LOGIN_COULD_BELONG_TO_MORE_THAN_ONE_EMPLOYEE', N'user', u.username
FROM zz_cleanup.cls_user u WHERE u.decision = 'KEEP' AND u.employee_matches > 1
UNION ALL SELECT N'WARN_KEPT_EMPLOYEE_WITHOUT_WORK_EMAIL', N'employee', e.employee_code
FROM zz_cleanup.cls_employee e
WHERE e.decision = 'KEEP'
  AND NOT EXISTS (SELECT 1 FROM employee.tbl_Employee_Contact c
                  WHERE c.employee_id = e.employee_id AND c.effective_to IS NULL AND c.is_deleted = 0
                    AND c.work_email IS NOT NULL AND LTRIM(RTRIM(c.work_email)) <> N'')
UNION ALL SELECT N'WARN_KEPT_UNIT_HEAD_IS_DELETED_USER', N'org unit', ou.org_code
FROM masters.tbl_Org_Unit_Manager m
JOIN zz_cleanup.cls_org_unit ou ON ou.org_unit_id = m.org_unit_id AND ou.decision = 'KEEP'
JOIN zz_cleanup.cls_user cu ON cu.user_id = m.user_id AND cu.decision = 'DELETE'
WHERE m.is_active = 1
UNION ALL SELECT N'WARN_KEPT_EMPLOYEE_REPORTS_TO_DELETED_EMPLOYEE', N'employee', ke.employee_code
FROM zz_cleanup.cls_employee ke
JOIN employee.tbl_Employee_Assignment a ON a.employee_id = ke.employee_id AND a.is_current = 1 AND a.is_deleted = 0
JOIN zz_cleanup.cls_employee de ON de.employee_id = a.reporting_manager_employee_id AND de.decision = 'DELETE'
WHERE ke.decision = 'KEEP';
```

A `WARN_` row is allowed. What the clean-up does about each:

| Warning | What happens |
| :--- | :--- |
| `WARN_DELETED_USER_OF_KEPT_EMPLOYEE` | The old login is removed; provisioning (prompt II5) creates a fresh one for the employee |
| `WARN_LOGIN_COULD_BELONG_TO_MORE_THAN_ONE_EMPLOYEE` | Nothing is removed; you decide, then run D2 |
| `WARN_KEPT_EMPLOYEE_WITHOUT_WORK_EMAIL` | HR must add the work email before the employee can get a login (it is the sign-in name) |
| `WARN_KEPT_UNIT_HEAD_IS_DELETED_USER` | The head position is removed; a vacancy is reported |
| `WARN_KEPT_EMPLOYEE_REPORTS_TO_DELETED_EMPLOYEE` | The reporting-manager link is cleared; HR picks a new manager |

Everything else must be fixed in the worksheet.

---

## Part C. The clean-up itself (prompt II2)

The script is written by Antigravity from prompt **II2** in the spec, because it has to follow the **live** foreign keys (`sys.foreign_keys`), not the catalog snapshot. What it does, so you can check it:

| Step | Behaviour |
| :--- | :--- |
| Guards | Re-runs B4. Aborts on any blocking row, on an empty keep list, or if more than the limit you set would be removed |
| Plan | Finds every table that depends on a deleted unit, user, employee or vendor, and the rows to remove, **children before parents** |
| Dry run | Prints `table | action | rows` and changes nothing. Default |
| Manifest | Before deleting, saves the primary keys of every removed row in `zz_cleanup.manifest` |
| Collateral report | Lists, per table, any row that belongs to something you are **keeping** but would still be removed because it depends on a removed record through a required link (for example a requisition on a kept unit that was created by a demo user). You have decided those rows are **deleted**; the run still prints the list and stops until someone has read it and repeats the command with `--allow-collateral` |
| Delete | One transaction. Rows that depend on a deleted record through a **required** link are deleted; through an **optional** link (for example a reporting manager) the link is cleared |
| After | Prints what remains and re-runs the health check (A9) |

Of the 133 tables, the script may delete rows from **74** (people, organisation units, vendors and everything that belongs to them). **50** are never touched: roles, permissions, role-permission links, grades, designations, document types, leave types and plans, work schedules, holiday calendars, fiscal years, budget categories and periods, approval process definitions and versions, settings, org unit types, and the access, visibility and workflow master tables. **9** are history logs that mention people by id (approval events and outbox, employee file events and staging, security events, logout history, three API call logs): they are left as they are unless you ask for them to be trimmed. The spec (section 11) lists every table in each group.

---

## Part D. Link employees to users and lock the rules into the database

Run **D1 early** (before B0: it only adds two empty columns). Run **the rest of Part D after Part C**, in this order: D2 (dry run, then apply), D2b and D2c (checks), D2d (sign-in names, dry run, then apply), fix what D3 reports, then D4 to D6.

### D1. Two new columns (nothing existing changes)

```sql
ALTER TABLE auth.tbl_Users ADD linked_employee_id uniqueidentifier NULL;
ALTER TABLE auth.tbl_Users ADD identity_exception_reason nvarchar(200) NULL;
```

`linked_employee_id` is the real link (a proper key, one account per employee). `identity_exception_reason` is how a person-type account without an employee could be allowed in future (for example a break-glass account): it must be written down. Today there are **no** exceptions: the administrator is linked to a real employee (B0). The old `employee_id` text column stays for now so nothing breaks; it is retired in prompt II11.

### D2. Fill the link from what exists (dry run first)

Only a **clean one-to-one match** is filled. A person login (`INTERNAL`) matches an employee in three ways: its old `employee_id` reference equals the employee code or GUID, or its sign-in email equals the employee's current work email. The login and the employee must each match exactly one counterpart. Everything else is listed for you to decide. The administrator is already linked by B0.

```sql
DECLARE @Commit bit = 0;   -- 0 = show only, 1 = save

IF OBJECT_ID(N'tempdb..#pairs') IS NOT NULL DROP TABLE #pairs;
IF OBJECT_ID(N'tempdb..#pairs2') IS NOT NULL DROP TABLE #pairs2;

BEGIN TRAN;

SELECT x.user_id, x.employee_id, STRING_AGG(x.basis, N'+') WITHIN GROUP (ORDER BY x.basis) AS basis
INTO #pairs
FROM (
  SELECT DISTINCT m.user_id, m.employee_id, m.basis FROM (
    SELECT u.user_id, e.employee_id, 'OLD_REFERENCE' AS basis
    FROM auth.tbl_Users u JOIN employee.tbl_Employee e ON e.employee_code = LTRIM(RTRIM(u.employee_id))
    WHERE u.UserType = N'INTERNAL' AND u.employee_id IS NOT NULL AND LTRIM(RTRIM(u.employee_id)) <> N''
    UNION ALL
    SELECT u.user_id, e.employee_id, 'OLD_REFERENCE'
    FROM auth.tbl_Users u JOIN employee.tbl_Employee e
      ON e.employee_id = TRY_CAST(LTRIM(RTRIM(u.employee_id)) AS uniqueidentifier)
    WHERE u.UserType = N'INTERNAL'
    UNION ALL
    SELECT u.user_id, c.employee_id, 'WORK_EMAIL'
    FROM auth.tbl_Users u
    JOIN employee.tbl_Employee_Contact c
      ON LOWER(LTRIM(RTRIM(c.work_email))) = LOWER(LTRIM(RTRIM(u.Email)))
     AND c.effective_to IS NULL AND c.is_deleted = 0
    WHERE u.UserType = N'INTERNAL'
  ) m
) x
GROUP BY x.user_id, x.employee_id;

SELECT p.user_id, p.employee_id, p.basis,
       COUNT(*) OVER (PARTITION BY p.user_id)     AS employees_for_this_user,
       COUNT(*) OVER (PARTITION BY p.employee_id) AS users_for_this_employee
INTO #pairs2
FROM #pairs p;

UPDATE u
SET linked_employee_id = p.employee_id, updated_at = SYSUTCDATETIME()
FROM auth.tbl_Users u
JOIN #pairs2 p ON p.user_id = u.user_id
WHERE p.employees_for_this_user = 1 AND p.users_for_this_employee = 1 AND u.linked_employee_id IS NULL;

-- result 1: summary
SELECT (SELECT COUNT(*) FROM auth.tbl_Users WHERE linked_employee_id IS NOT NULL)             AS accounts_linked_now,
       (SELECT COUNT(*) FROM #pairs2 WHERE employees_for_this_user > 1 OR users_for_this_employee > 1) AS ambiguous_pairs,
       (SELECT COUNT(*) FROM auth.tbl_Users u
         WHERE u.UserType = N'INTERNAL' AND u.linked_employee_id IS NULL)                      AS internal_accounts_still_unlinked,
       (SELECT COUNT(*) FROM employee.tbl_Employee e
         WHERE ISNULL(e.is_deleted, 0) = 0 AND e.archived_on IS NULL
           AND NOT EXISTS (SELECT 1 FROM auth.tbl_Users u WHERE u.linked_employee_id = e.employee_id)) AS employees_without_account;

-- result 2: ambiguous (two accounts for one employee, or one account matching two employees)
SELECT u.Username, e.employee_code, p.basis, p.employees_for_this_user, p.users_for_this_employee
FROM #pairs2 p
JOIN auth.tbl_Users u ON u.user_id = p.user_id
JOIN employee.tbl_Employee e ON e.employee_id = p.employee_id
WHERE p.employees_for_this_user > 1 OR p.users_for_this_employee > 1
ORDER BY e.employee_code, u.Username;

IF @Commit = 1 BEGIN COMMIT TRAN; PRINT 'Saved.'; END
ELSE BEGIN ROLLBACK TRAN; PRINT 'Dry run only: nothing was saved. Set @Commit = 1 to save.'; END
```

`employees_without_account` is expected to be above zero here: the accounts for those employees are created by provisioning (prompt II5).

### D2b. Person logins still unlinked (should be none after the clean-up and B0)

Your decision was to **remove** person logins that match no employee. The worksheet marked them DELETE, so after Part C this list should be empty. Anything listed was missed or was kept on purpose: add it to the worksheet as DELETE and run the clean-up again, or link it by hand.

```sql
SELECT u.Username, u.Email, u.UserType, u.is_active, u.employee_id AS old_reference, u.created_at, u.last_login_at
FROM auth.tbl_Users u
WHERE u.UserType = N'INTERNAL' AND u.linked_employee_id IS NULL
ORDER BY u.created_at;
```

To link one by hand, after checking the person (one row at a time):

```sql
UPDATE auth.tbl_Users
SET linked_employee_id = (SELECT employee_id FROM employee.tbl_Employee WHERE employee_code = N'EMPLOYEE_CODE_HERE'),
    updated_at = SYSUTCDATETIME()
WHERE Username = N'USERNAME_HERE' AND linked_employee_id IS NULL;
```

### D2c. Check the administrator

```sql
SELECT u.Username, u.Email, u.is_active, e.employee_code, e.first_name, e.last_name,
       ou.org_code AS unit, u.identity_exception_reason,
       (SELECT STRING_AGG(r.role_code, N', ')
        FROM auth.tbl_User_Roles ur JOIN masters.tbl_Roles r ON r.role_id = ur.role_id
        WHERE ur.user_id = u.user_id AND ur.IsActive = 1) AS roles
FROM auth.tbl_Users u
JOIN employee.tbl_Employee e ON e.employee_id = u.linked_employee_id
LEFT JOIN masters.tbl_Org_Unit ou ON ou.org_unit_id = u.org_unit_id
WHERE e.employee_code = N'SYSADMIN-001';     -- the code you chose in B0
```

One row, a unit inside CHAIRMAN, the administrator role listed, and `identity_exception_reason` empty (he is a real person, not an exception).

### D2d. Make the sign-in name the work email (dry run first)

Your decision: the sign-in name is the **work email**. This step sets `Username` and `Email` of every linked person login to the employee's current work email (lower case). It changes the sign-in name of every such login, ends their sessions so they sign in again, and lists the ones it cannot change. **For the administrator it changes the sign-in name: update `E2E_ADMIN_USER` afterwards.**

```sql
DECLARE @Commit bit = 0;   -- 0 = show only, 1 = save

IF OBJECT_ID(N'tempdb..#align') IS NOT NULL DROP TABLE #align;
BEGIN TRAN;

SELECT u.user_id, u.Username AS old_username, u.Email AS old_email, e.employee_code,
       LOWER(LTRIM(RTRIM(c.work_email))) AS new_email,
       CAST(1 AS bit) AS ok, CAST(NULL AS nvarchar(100)) AS problem
INTO #align
FROM auth.tbl_Users u
JOIN employee.tbl_Employee e ON e.employee_id = u.linked_employee_id
OUTER APPLY (SELECT TOP 1 y.work_email FROM employee.tbl_Employee_Contact y
             WHERE y.employee_id = e.employee_id AND y.effective_to IS NULL AND y.is_deleted = 0
             ORDER BY y.effective_from DESC) c
WHERE u.UserType = N'INTERNAL';

UPDATE #align SET ok = 0, problem = N'no work email'
WHERE new_email IS NULL OR new_email = N'';

UPDATE #align SET ok = 0, problem = N'work email longer than 150 characters'
WHERE ok = 1 AND LEN(new_email) > 150;

UPDATE #align SET ok = 0, problem = N'work email used by more than one employee'
WHERE ok = 1 AND new_email IN (SELECT new_email FROM #align
                               WHERE new_email IS NOT NULL AND new_email <> N''
                               GROUP BY new_email HAVING COUNT(*) > 1);

UPDATE a SET ok = 0, problem = N'work email already belongs to another login'
FROM #align a
WHERE a.ok = 1
  AND EXISTS (SELECT 1 FROM auth.tbl_Users o
              WHERE o.user_id <> a.user_id
                AND (LOWER(o.Username) = a.new_email OR LOWER(o.Email) = a.new_email));

DECLARE @changed TABLE (user_id uniqueidentifier PRIMARY KEY);
DECLARE @now datetime2(3) = SYSUTCDATETIME();

UPDATE u
SET Username = a.new_email, Email = a.new_email, updated_at = @now
OUTPUT inserted.user_id INTO @changed (user_id)
FROM auth.tbl_Users u
JOIN #align a ON a.user_id = u.user_id
WHERE a.ok = 1 AND (LOWER(u.Username) <> a.new_email OR LOWER(u.Email) <> a.new_email);

UPDATE s SET is_active = 0, revoked_at = @now, refresh_token_revoked_at = @now
FROM auth.tbl_Login_Sessions s JOIN @changed c ON c.user_id = s.user_id
WHERE s.is_active = 1;

-- result 1: summary
SELECT (SELECT COUNT(*) FROM @changed)                                   AS sign_in_names_changed,
       (SELECT COUNT(*) FROM #align WHERE ok = 1)                        AS already_or_now_correct,
       (SELECT COUNT(*) FROM #align WHERE ok = 0)                        AS blocked;

-- result 2: what changed (no passwords, no hashes)
SELECT a.employee_code, a.old_username AS was, a.new_email AS now
FROM #align a JOIN @changed c ON c.user_id = a.user_id
ORDER BY a.employee_code;

-- result 3: what could not be changed, and why (HR fixes these on the employee screen)
SELECT a.employee_code, a.old_username, a.problem FROM #align a WHERE a.ok = 0 ORDER BY a.employee_code;

IF @Commit = 1 BEGIN COMMIT TRAN; PRINT 'Saved. Update E2E_ADMIN_USER to the administrator''s new sign-in name.'; END
ELSE BEGIN ROLLBACK TRAN; PRINT 'Dry run only: nothing was saved. Set @Commit = 1 to save.'; END
```

### D3. What blocks the rules (rows to fix before D4)

Each query should return **no rows**. Fix the data, or use the application, then run it again.

```sql
-- 1. accounts that break the identity rule
SELECT Username, UserType, vendor_id, linked_employee_id, identity_exception_reason
FROM auth.tbl_Users
WHERE NOT (
     (UserType = N'INTERNAL' AND vendor_id IS NULL AND (linked_employee_id IS NOT NULL OR identity_exception_reason IS NOT NULL))
  OR (UserType = N'VENDOR'   AND vendor_id IS NOT NULL AND linked_employee_id IS NULL)
  OR (UserType IN (N'SYSTEM', N'SERVICE_ACCOUNT') AND linked_employee_id IS NULL));

-- 2. duplicate usernames and duplicate emails (case-insensitive, as the columns are compared today).
--    Two accounts on one email is a takeover route: a password reset sent to that email reaches both.
SELECT N'Username' AS what, Username AS value, COUNT(*) AS n FROM auth.tbl_Users GROUP BY Username HAVING COUNT(*) > 1
UNION ALL
SELECT N'Email', Email, COUNT(*) FROM auth.tbl_Users GROUP BY Email HAVING COUNT(*) > 1;

-- 3. role rows pointing at a user or role that does not exist
SELECT ur.user_role_id, ur.user_id, ur.role_id FROM auth.tbl_User_Roles ur
WHERE NOT EXISTS (SELECT 1 FROM auth.tbl_Users u WHERE u.user_id = ur.user_id)
   OR NOT EXISTS (SELECT 1 FROM masters.tbl_Roles r WHERE r.role_id = ur.role_id);

-- 4. the same active role given twice
SELECT user_id, role_id, org_unit_id, COUNT(*) AS n FROM auth.tbl_User_Roles
WHERE IsActive = 1 GROUP BY user_id, role_id, org_unit_id HAVING COUNT(*) > 1;

-- 5. employees with two current assignments
SELECT employee_id, COUNT(*) AS n FROM employee.tbl_Employee_Assignment
WHERE is_current = 1 AND is_deleted = 0 GROUP BY employee_id HAVING COUNT(*) > 1;

-- 6. a current assignment with no organisation unit
SELECT a.assignment_id, e.employee_code, a.business_unit_name, a.department_name, a.section_name
FROM employee.tbl_Employee_Assignment a JOIN employee.tbl_Employee e ON e.employee_id = a.employee_id
WHERE a.is_current = 1 AND a.is_deleted = 0 AND a.org_unit_id IS NULL;

-- 7. a unit with two active heads (skip D4f if your organisation really uses co-heads)
SELECT ou.org_code, COUNT(*) AS active_heads
FROM masters.tbl_Org_Unit_Manager m JOIN masters.tbl_Org_Unit ou ON ou.org_unit_id = m.org_unit_id
WHERE m.manager_role_code = 'HEAD' AND m.is_active = 1 AND m.effective_to IS NULL
GROUP BY ou.org_code HAVING COUNT(*) > 1;

-- 8. work email problems: an active employee without one, or one address shared by several employees
SELECT e.employee_code AS ref, N'no work email' AS problem
FROM employee.tbl_Employee e
WHERE ISNULL(e.is_deleted, 0) = 0 AND e.archived_on IS NULL
  AND NOT EXISTS (SELECT 1 FROM employee.tbl_Employee_Contact c
                  WHERE c.employee_id = e.employee_id AND c.effective_to IS NULL AND c.is_deleted = 0
                    AND c.work_email IS NOT NULL AND LTRIM(RTRIM(c.work_email)) <> N'')
UNION ALL
SELECT LOWER(LTRIM(RTRIM(work_email))), N'shared by several employees'
FROM employee.tbl_Employee_Contact
WHERE effective_to IS NULL AND is_deleted = 0 AND work_email IS NOT NULL AND LTRIM(RTRIM(work_email)) <> N''
GROUP BY LOWER(LTRIM(RTRIM(work_email))) HAVING COUNT(*) > 1;

-- 9. person logins whose sign-in name is not their sign-in email (run D2d first)
SELECT Username, Email FROM auth.tbl_Users WHERE UserType = N'INTERNAL' AND LOWER(Username) <> LOWER(Email);
```

For #6: the names are text. Antigravity (prompt II3) matches them to units where the match is exact and unique, and lists the rest for HR to pick.

### D4. Constraints (each in its own run)

```sql
-- 4a. a real link, and one account per employee
ALTER TABLE auth.tbl_Users ADD CONSTRAINT FK_Users_Linked_Employee
  FOREIGN KEY (linked_employee_id) REFERENCES employee.tbl_Employee (employee_id);
CREATE UNIQUE INDEX UX_Users_Linked_Employee ON auth.tbl_Users (linked_employee_id)
  WHERE linked_employee_id IS NOT NULL;
```

```sql
-- 4b. the identity rule. NOCHECK = applies to new and changed rows now; the old rows are validated in the next step.
ALTER TABLE auth.tbl_Users WITH NOCHECK ADD CONSTRAINT CK_Users_Identity CHECK (
     (UserType = N'INTERNAL' AND vendor_id IS NULL AND (linked_employee_id IS NOT NULL OR identity_exception_reason IS NOT NULL))
  OR (UserType = N'VENDOR'   AND vendor_id IS NOT NULL AND linked_employee_id IS NULL)
  OR (UserType IN (N'SYSTEM', N'SERVICE_ACCOUNT') AND linked_employee_id IS NULL));
-- when D3 query 1 returns nothing:
ALTER TABLE auth.tbl_Users WITH CHECK CHECK CONSTRAINT CK_Users_Identity;
```

```sql
-- 4c. unique usernames, unique emails, and unique directory ids when present
--     (run only when D3 query 2 returns nothing; if A2 already showed a unique index on the same column, skip that line)
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_Users_Username' AND object_id = OBJECT_ID(N'auth.tbl_Users'))
  CREATE UNIQUE INDEX UX_Users_Username ON auth.tbl_Users (Username);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_Users_Email' AND object_id = OBJECT_ID(N'auth.tbl_Users'))
  CREATE UNIQUE INDEX UX_Users_Email ON auth.tbl_Users (Email);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_Users_Ad_Object' AND object_id = OBJECT_ID(N'auth.tbl_Users'))
  CREATE UNIQUE INDEX UX_Users_Ad_Object ON auth.tbl_Users (ad_object_id) WHERE ad_object_id IS NOT NULL;
```

```sql
-- 4d. role rows must point at real users and roles, and no duplicate active role
ALTER TABLE auth.tbl_User_Roles WITH NOCHECK ADD CONSTRAINT FK_User_Roles_User
  FOREIGN KEY (user_id) REFERENCES auth.tbl_Users (user_id);
ALTER TABLE auth.tbl_User_Roles WITH NOCHECK ADD CONSTRAINT FK_User_Roles_Role
  FOREIGN KEY (role_id) REFERENCES masters.tbl_Roles (role_id);
-- when D3 queries 3 and 4 return nothing:
ALTER TABLE auth.tbl_User_Roles WITH CHECK CHECK CONSTRAINT FK_User_Roles_User;
ALTER TABLE auth.tbl_User_Roles WITH CHECK CHECK CONSTRAINT FK_User_Roles_Role;
CREATE UNIQUE INDEX UX_User_Roles_Active ON auth.tbl_User_Roles (user_id, role_id, org_unit_id) WHERE IsActive = 1;
```

```sql
-- 4e. one current assignment per employee; a current assignment must have an organisation unit
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_Employee_Assignment_Current' AND object_id = OBJECT_ID(N'employee.tbl_Employee_Assignment'))
  CREATE UNIQUE INDEX UX_Employee_Assignment_Current ON employee.tbl_Employee_Assignment (employee_id)
  WHERE is_current = 1 AND is_deleted = 0;
ALTER TABLE employee.tbl_Employee_Assignment WITH NOCHECK ADD CONSTRAINT CK_Employee_Assignment_Current_Org
  CHECK (is_current = 0 OR is_deleted = 1 OR org_unit_id IS NOT NULL);
-- when D3 query 6 returns nothing:
ALTER TABLE employee.tbl_Employee_Assignment WITH CHECK CHECK CONSTRAINT CK_Employee_Assignment_Current_Org;
```

```sql
-- 4f. at most one active head per unit
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_Org_Unit_Manager_One_Head' AND object_id = OBJECT_ID(N'masters.tbl_Org_Unit_Manager'))
  CREATE UNIQUE INDEX UX_Org_Unit_Manager_One_Head ON masters.tbl_Org_Unit_Manager (org_unit_id)
  WHERE manager_role_code = 'HEAD' AND is_active = 1 AND effective_to IS NULL;
```

```sql
-- 4g. for a person the sign-in name is the sign-in email (run D2d first; D3 query 9 must be empty)
ALTER TABLE auth.tbl_Users WITH NOCHECK ADD CONSTRAINT CK_Users_Username_Is_Email
  CHECK (UserType <> N'INTERNAL' OR Username = Email);
ALTER TABLE auth.tbl_Users WITH CHECK CHECK CONSTRAINT CK_Users_Username_Is_Email;
```

```sql
-- 4h. one current work email per person (D3 query 8 must show no shared address)
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_Employee_Contact_Work_Email_Current' AND object_id = OBJECT_ID(N'employee.tbl_Employee_Contact'))
  CREATE UNIQUE INDEX UX_Employee_Contact_Work_Email_Current ON employee.tbl_Employee_Contact (work_email)
  WHERE effective_to IS NULL AND is_deleted = 0 AND work_email IS NOT NULL;
```

> **Check after 4e and 4h.** The employee history writer may insert a new "current" row before it closes the old one. Inside one transaction that would now be refused by the unique index. Prompt II3 tests an assignment edit and a contact edit right after these indexes exist and, if needed, changes the order in the code (close the old row first, then insert the new one).

### D5. One definition of "this employee may have access", then three triggers

The definition lives in one view so the triggers, the integrity view and the application cannot disagree. An employee has access when: not deleted, `is_active` is not 0, not archived, status is not INACTIVE, and the end-of-service date (if any) has not passed in Dubai time.

```sql
CREATE OR ALTER VIEW employee.vw_Employee_Effective_Status AS
SELECT e.employee_id, e.employee_code,
       CAST(CASE WHEN ISNULL(e.is_deleted, 0) = 0
                  AND ISNULL(e.is_active, 1) = 1
                  AND e.archived_on IS NULL
                  AND ISNULL(e.employment_status, N'ACTIVE') <> N'INACTIVE'
                  AND (e.end_of_service_date IS NULL
                       OR e.end_of_service_date >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE 'Arabian Standard Time' AS date))
                 THEN 1 ELSE 0 END AS bit) AS is_effective_active
FROM employee.tbl_Employee e;
```

**Trigger 1: an employee who is no longer active loses the login at once** (it can only switch access off, never on):

```sql
CREATE OR ALTER TRIGGER employee.TR_Employee_Disable_Account
ON employee.tbl_Employee
AFTER UPDATE
AS
BEGIN
  SET NOCOUNT ON;
  IF NOT (UPDATE(employment_status) OR UPDATE(is_active) OR UPDATE(is_deleted)
          OR UPDATE(archived_on) OR UPDATE(end_of_service_date)) RETURN;

  DECLARE @now datetime2(3) = SYSUTCDATETIME();
  DECLARE @hit TABLE (user_id uniqueidentifier PRIMARY KEY);

  INSERT @hit (user_id)
  SELECT u.user_id
  FROM inserted i
  JOIN employee.vw_Employee_Effective_Status v ON v.employee_id = i.employee_id AND v.is_effective_active = 0
  JOIN auth.tbl_Users u ON u.linked_employee_id = i.employee_id
  WHERE u.is_active = 1;

  IF NOT EXISTS (SELECT 1 FROM @hit) RETURN;

  UPDATE u SET is_active = 0, updated_at = @now
  FROM auth.tbl_Users u JOIN @hit h ON h.user_id = u.user_id;

  UPDATE s SET is_active = 0, revoked_at = @now, refresh_token_revoked_at = @now
  FROM auth.tbl_Login_Sessions s JOIN @hit h ON h.user_id = s.user_id
  WHERE s.is_active = 1;
END;
```

**Trigger 2: an account cannot be switched on (or created active) for an employee who may not have access:**

```sql
CREATE OR ALTER TRIGGER auth.TR_Users_Identity_Guard
ON auth.tbl_Users
AFTER INSERT, UPDATE
AS
BEGIN
  SET NOCOUNT ON;
  IF NOT (UPDATE(is_active) OR UPDATE(linked_employee_id)) RETURN;

  IF EXISTS (SELECT 1 FROM inserted i
             JOIN employee.vw_Employee_Effective_Status v ON v.employee_id = i.linked_employee_id
             WHERE i.is_active = 1 AND v.is_effective_active = 0)
  BEGIN
    ;THROW 50101, N'This account cannot be enabled: the linked employee does not have access (inactive, archived or past the end-of-service date).', 1;
  END
END;
```

**Trigger 3: the organisation tree cannot loop, and a unit with people cannot be switched off:**

```sql
CREATE OR ALTER TRIGGER masters.TR_Org_Unit_Guard
ON masters.tbl_Org_Unit
AFTER INSERT, UPDATE
AS
BEGIN
  SET NOCOUNT ON;

  IF UPDATE(parent_id)
  BEGIN
    DECLARE @loop int = 0;
    ;WITH up AS (
      SELECT i.org_unit_id AS start_id, o.parent_id AS cur_id, 1 AS depth
      FROM inserted i JOIN masters.tbl_Org_Unit o ON o.org_unit_id = i.org_unit_id
      WHERE o.parent_id IS NOT NULL
      UNION ALL
      SELECT up.start_id, o.parent_id, up.depth + 1
      FROM up JOIN masters.tbl_Org_Unit o ON o.org_unit_id = up.cur_id
      WHERE o.parent_id IS NOT NULL AND up.depth < 12)
    SELECT @loop = 1 FROM up WHERE cur_id = start_id;
    IF @loop = 1
    BEGIN
      ;THROW 50111, N'This move would put an organisation unit inside itself.', 1;
    END
  END

  IF UPDATE(is_active)
  BEGIN
    IF EXISTS (SELECT 1 FROM inserted i JOIN deleted d ON d.org_unit_id = i.org_unit_id
               WHERE d.is_active = 1 AND i.is_active = 0
                 AND (EXISTS (SELECT 1 FROM employee.tbl_Employee_Assignment a
                              JOIN employee.vw_Employee_Effective_Status v
                                ON v.employee_id = a.employee_id AND v.is_effective_active = 1
                              WHERE a.org_unit_id = i.org_unit_id AND a.is_current = 1 AND a.is_deleted = 0)
                      OR EXISTS (SELECT 1 FROM masters.tbl_Org_Unit c
                                 WHERE c.parent_id = i.org_unit_id AND c.is_active = 1)))
    BEGIN
      ;THROW 50112, N'This unit still has active people or active sub-units. Move them first.', 1;
    END
  END
END;
```

### D5b. One-time sweep (the triggers only react to future changes)

Accounts that are active today for an employee who already has no access are not touched by the trigger, because nobody has edited that employee since. Run once, after D5:

```sql
DECLARE @Commit bit = 0;   -- 0 = show only, 1 = save
BEGIN TRAN;
DECLARE @now datetime2(3) = SYSUTCDATETIME();
DECLARE @hit TABLE (user_id uniqueidentifier PRIMARY KEY, username nvarchar(150), employee_code nvarchar(50));

INSERT @hit (user_id, username, employee_code)
SELECT u.user_id, u.Username, e.employee_code
FROM auth.tbl_Users u
JOIN employee.tbl_Employee e ON e.employee_id = u.linked_employee_id
JOIN employee.vw_Employee_Effective_Status v ON v.employee_id = e.employee_id AND v.is_effective_active = 0
WHERE u.is_active = 1;

SELECT * FROM @hit ORDER BY employee_code;   -- these logins will be switched off

UPDATE u SET is_active = 0, updated_at = @now
FROM auth.tbl_Users u JOIN @hit h ON h.user_id = u.user_id;

UPDATE s SET is_active = 0, revoked_at = @now, refresh_token_revoked_at = @now
FROM auth.tbl_Login_Sessions s JOIN @hit h ON h.user_id = s.user_id
WHERE s.is_active = 1;

IF @Commit = 1 BEGIN COMMIT TRAN; PRINT 'Saved.'; END
ELSE BEGIN ROLLBACK TRAN; PRINT 'Dry run only: nothing was saved. Set @Commit = 1 to save.'; END
```

### D6. The health view (the single place that answers "is anything out of line?")

```sql
CREATE OR ALTER VIEW auth.vw_Identity_Integrity AS
-- an active employee with no account
SELECT CAST('EMPLOYEE_WITHOUT_ACCOUNT' AS varchar(40)) AS check_code, CAST('HIGH' AS varchar(6)) AS severity,
       CAST('employee' AS varchar(12)) AS entity_type, e.employee_id AS entity_id, e.employee_code AS entity_ref,
       CAST(NULL AS nvarchar(400)) AS detail
FROM employee.tbl_Employee e
JOIN employee.vw_Employee_Effective_Status v ON v.employee_id = e.employee_id AND v.is_effective_active = 1
WHERE NOT EXISTS (SELECT 1 FROM auth.tbl_Users u WHERE u.linked_employee_id = e.employee_id)
UNION ALL
-- a person-type account with neither an employee nor a written exception
SELECT 'PERSON_ACCOUNT_WITHOUT_EMPLOYEE', 'HIGH', 'user', u.user_id, u.Username, NULL
FROM auth.tbl_Users u
WHERE u.UserType = N'INTERNAL' AND u.linked_employee_id IS NULL AND u.identity_exception_reason IS NULL
UNION ALL
-- a working login for an employee who no longer has access
SELECT 'ACTIVE_ACCOUNT_INACTIVE_EMPLOYEE', 'HIGH', 'user', u.user_id, u.Username, e.employee_code
FROM auth.tbl_Users u
JOIN employee.vw_Employee_Effective_Status v ON v.employee_id = u.linked_employee_id
JOIN employee.tbl_Employee e ON e.employee_id = u.linked_employee_id
WHERE u.is_active = 1 AND v.is_effective_active = 0
UNION ALL
-- the old text reference no longer matches the real link
SELECT 'LEGACY_REFERENCE_MISMATCH', 'MEDIUM', 'user', u.user_id, u.Username, u.employee_id
FROM auth.tbl_Users u JOIN employee.tbl_Employee e ON e.employee_id = u.linked_employee_id
WHERE u.employee_id IS NOT NULL AND LTRIM(RTRIM(u.employee_id)) <> e.employee_code
UNION ALL
-- an employee without a current assignment, or with one that has no organisation unit
SELECT 'EMPLOYEE_WITHOUT_ORG_UNIT', 'HIGH', 'employee', e.employee_id, e.employee_code, NULL
FROM employee.tbl_Employee e
JOIN employee.vw_Employee_Effective_Status v ON v.employee_id = e.employee_id AND v.is_effective_active = 1
WHERE NOT EXISTS (SELECT 1 FROM employee.tbl_Employee_Assignment a
                  WHERE a.employee_id = e.employee_id AND a.is_current = 1 AND a.is_deleted = 0 AND a.org_unit_id IS NOT NULL)
UNION ALL
-- the account's unit differs from where the employee actually works
SELECT 'ACCOUNT_ORG_DIFFERS_FROM_EMPLOYEE_ORG', 'MEDIUM', 'user', u.user_id, u.Username, e.employee_code
FROM auth.tbl_Users u
JOIN employee.tbl_Employee e ON e.employee_id = u.linked_employee_id
JOIN employee.tbl_Employee_Assignment a ON a.employee_id = e.employee_id AND a.is_current = 1 AND a.is_deleted = 0
WHERE ISNULL(u.org_unit_id, '00000000-0000-0000-0000-000000000000')
   <> ISNULL(a.org_unit_id, '00000000-0000-0000-0000-000000000000')
UNION ALL
-- no active primary unit assignment equal to the employee's unit
SELECT 'ACCOUNT_PRIMARY_UNIT_MISSING', 'MEDIUM', 'user', u.user_id, u.Username, e.employee_code
FROM auth.tbl_Users u
JOIN employee.tbl_Employee e ON e.employee_id = u.linked_employee_id
JOIN employee.tbl_Employee_Assignment a ON a.employee_id = e.employee_id AND a.is_current = 1 AND a.is_deleted = 0
WHERE a.org_unit_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM auth.tbl_User_Org_Unit_Assignment x
                  WHERE x.user_id = u.user_id AND x.is_primary = 1 AND x.is_active = 1
                    AND x.effective_to IS NULL AND x.org_unit_id = a.org_unit_id)
UNION ALL
-- role rows that point at nothing
SELECT 'ROLE_ROW_WITHOUT_USER_OR_ROLE', 'HIGH', 'user_role', ur.user_role_id, CAST(ur.user_id AS nvarchar(200)), NULL
FROM auth.tbl_User_Roles ur
WHERE NOT EXISTS (SELECT 1 FROM auth.tbl_Users u WHERE u.user_id = ur.user_id)
   OR NOT EXISTS (SELECT 1 FROM masters.tbl_Roles r WHERE r.role_id = ur.role_id)
UNION ALL
-- work waiting for someone who cannot do it
SELECT 'OPEN_TASK_FOR_UNAVAILABLE_USER', 'HIGH', 'approval_task', t.task_id, CAST(t.assignee_user_id AS nvarchar(200)), t.status
FROM approval.tbl_Tasks t
LEFT JOIN auth.tbl_Users u ON u.user_id = t.assignee_user_id
WHERE t.status IN ('PENDING', 'QUEUED') AND (u.user_id IS NULL OR u.is_active = 0)
UNION ALL
-- a unit head who is not an active employee
SELECT 'UNIT_HEAD_NOT_ACTIVE_EMPLOYEE', 'HIGH', 'org_unit', m.org_unit_id, ou.org_code, u.Username
FROM masters.tbl_Org_Unit_Manager m
JOIN masters.tbl_Org_Unit ou ON ou.org_unit_id = m.org_unit_id
JOIN auth.tbl_Users u ON u.user_id = m.user_id
LEFT JOIN employee.vw_Employee_Effective_Status v ON v.employee_id = u.linked_employee_id
WHERE m.is_active = 1 AND (v.employee_id IS NULL OR v.is_effective_active = 0)
UNION ALL
-- a reporting manager who no longer has access
SELECT 'REPORTING_MANAGER_NOT_ACTIVE', 'MEDIUM', 'employee', e.employee_id, e.employee_code, mg.employee_code
FROM employee.tbl_Employee e
JOIN employee.tbl_Employee_Assignment a ON a.employee_id = e.employee_id AND a.is_current = 1 AND a.is_deleted = 0
JOIN employee.tbl_Employee mg ON mg.employee_id = a.reporting_manager_employee_id
JOIN employee.vw_Employee_Effective_Status vm ON vm.employee_id = mg.employee_id
WHERE vm.is_effective_active = 0
UNION ALL
-- a password stored in two places
SELECT 'PASSWORD_IN_TWO_PLACES', 'MEDIUM', 'user', u.user_id, u.Username, NULL
FROM auth.tbl_Users u
WHERE u.password_hash IS NOT NULL
  AND EXISTS (SELECT 1 FROM auth.tbl_Local_Credentials lc WHERE lc.user_id = u.user_id AND lc.is_active = 1)
UNION ALL
-- an active employee without a work email (it is the sign-in name)
SELECT 'EMPLOYEE_WITHOUT_WORK_EMAIL', 'HIGH', 'employee', e.employee_id, e.employee_code, NULL
FROM employee.tbl_Employee e
JOIN employee.vw_Employee_Effective_Status v ON v.employee_id = e.employee_id AND v.is_effective_active = 1
WHERE NOT EXISTS (SELECT 1 FROM employee.tbl_Employee_Contact c
                  WHERE c.employee_id = e.employee_id AND c.effective_to IS NULL AND c.is_deleted = 0
                    AND c.work_email IS NOT NULL AND LTRIM(RTRIM(c.work_email)) <> N'')
UNION ALL
-- a person login whose sign-in name is not its sign-in email
SELECT 'USERNAME_IS_NOT_SIGN_IN_EMAIL', 'HIGH', 'user', u.user_id, u.Username, u.Email
FROM auth.tbl_Users u WHERE u.UserType = N'INTERNAL' AND LOWER(u.Username) <> LOWER(u.Email)
UNION ALL
-- the work email changed on the employee but the sign-in email has not been updated yet (a verified change is pending, or it was missed)
SELECT 'SIGN_IN_EMAIL_DIFFERS_FROM_WORK_EMAIL', 'MEDIUM', 'user', u.user_id, u.Username, c.work_email
FROM auth.tbl_Users u
JOIN employee.tbl_Employee_Contact c ON c.employee_id = u.linked_employee_id AND c.effective_to IS NULL AND c.is_deleted = 0
WHERE c.work_email IS NOT NULL AND LOWER(LTRIM(RTRIM(c.work_email))) <> LOWER(u.Email)
UNION ALL
-- the status copy kept on the temporal Core row disagrees with the employee header
SELECT 'EMPLOYEE_STATUS_DIFFERS_FROM_CORE_COPY', 'MEDIUM', 'employee', e.employee_id, e.employee_code, NULL
FROM employee.tbl_Employee e
JOIN employee.tbl_Employee_Core c ON c.employee_id = e.employee_id AND c.effective_to IS NULL AND ISNULL(c.is_deleted, 0) = 0
WHERE ISNULL(e.employment_status, '') <> ISNULL(c.employment_status, '')
   OR ISNULL(CONVERT(varchar(10), e.end_of_service_date, 23), '') <> ISNULL(CONVERT(varchar(10), c.end_of_service_date, 23), '')
   OR ISNULL(e.is_active, 2) <> ISNULL(c.is_active, 2)
UNION ALL
-- a unit with two active heads
SELECT 'UNIT_WITH_TWO_ACTIVE_HEADS', 'MEDIUM', 'org_unit', m.org_unit_id, ou.org_code, NULL
FROM masters.tbl_Org_Unit_Manager m JOIN masters.tbl_Org_Unit ou ON ou.org_unit_id = m.org_unit_id
WHERE m.manager_role_code = 'HEAD' AND m.is_active = 1 AND m.effective_to IS NULL
GROUP BY m.org_unit_id, ou.org_code HAVING COUNT(*) > 1
UNION ALL
-- a delegation that still runs although one of the two people can no longer act
SELECT 'DELEGATION_WITH_UNAVAILABLE_USER', 'MEDIUM', 'delegation', dg.delegation_id, CAST(dg.from_user_id AS nvarchar(200)), CAST(dg.to_user_id AS nvarchar(200))
FROM auth.tbl_Delegations dg
WHERE dg.IsActive = 1 AND (dg.end_date IS NULL OR dg.end_date >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE 'Arabian Standard Time' AS date))
  AND EXISTS (SELECT 1 FROM auth.tbl_Users x
              WHERE x.user_id IN (dg.from_user_id, dg.to_user_id) AND x.is_active = 0)
UNION ALL
-- vendor staff and employees mixed up
SELECT 'ACCOUNT_TYPE_RULE_BROKEN', 'HIGH', 'user', u.user_id, u.Username, u.UserType
FROM auth.tbl_Users u
WHERE (u.UserType = N'VENDOR' AND (u.vendor_id IS NULL OR u.linked_employee_id IS NOT NULL))
   OR (u.UserType = N'INTERNAL' AND u.vendor_id IS NOT NULL);
```

When the self-service role `EMPLOYEE` exists (self-service prompt SS1), the application adds three more checks to this view: a linked active account without the role, the role on an unlinked account, and `NO_ACTIVE_ADMINISTRATOR` (no active administrator login that belongs to an active employee; it needs the administrator role codes that the discovery audit finds).

### D7. Undo for Part D (only if you must)

```sql
DROP TRIGGER IF EXISTS employee.TR_Employee_Disable_Account;
DROP TRIGGER IF EXISTS auth.TR_Users_Identity_Guard;
DROP TRIGGER IF EXISTS masters.TR_Org_Unit_Guard;
DROP VIEW IF EXISTS auth.vw_Identity_Integrity;
DROP VIEW IF EXISTS employee.vw_Employee_Effective_Status;
ALTER TABLE employee.tbl_Employee_Assignment DROP CONSTRAINT IF EXISTS CK_Employee_Assignment_Current_Org;
DROP INDEX IF EXISTS UX_Employee_Assignment_Current ON employee.tbl_Employee_Assignment;
DROP INDEX IF EXISTS UX_User_Roles_Active ON auth.tbl_User_Roles;
ALTER TABLE auth.tbl_User_Roles DROP CONSTRAINT IF EXISTS FK_User_Roles_Role;
ALTER TABLE auth.tbl_User_Roles DROP CONSTRAINT IF EXISTS FK_User_Roles_User;
ALTER TABLE auth.tbl_Users DROP CONSTRAINT IF EXISTS CK_Users_Username_Is_Email;
DROP INDEX IF EXISTS UX_Employee_Contact_Work_Email_Current ON employee.tbl_Employee_Contact;
DROP INDEX IF EXISTS UX_Org_Unit_Manager_One_Head ON masters.tbl_Org_Unit_Manager;
DROP INDEX IF EXISTS UX_Users_Ad_Object ON auth.tbl_Users;
DROP INDEX IF EXISTS UX_Users_Email ON auth.tbl_Users;
DROP INDEX IF EXISTS UX_Users_Username ON auth.tbl_Users;
ALTER TABLE auth.tbl_Users DROP CONSTRAINT IF EXISTS CK_Users_Identity;
DROP INDEX IF EXISTS UX_Users_Linked_Employee ON auth.tbl_Users;
ALTER TABLE auth.tbl_Users DROP CONSTRAINT IF EXISTS FK_Users_Linked_Employee;
-- the two columns can stay (harmless); to remove them:
-- ALTER TABLE auth.tbl_Users DROP COLUMN identity_exception_reason, linked_employee_id;
```

---

## Part E. Prove it

### E1. The health view

```sql
SELECT check_code, severity, COUNT(*) AS n
FROM auth.vw_Identity_Integrity
GROUP BY check_code, severity
ORDER BY CASE severity WHEN 'HIGH' THEN 1 WHEN 'MEDIUM' THEN 2 ELSE 3 END, check_code;
```

After the clean-up (Part C) and provisioning (prompt II5), **no HIGH row should remain**. `EMPLOYEE_WITHOUT_ACCOUNT` is expected to be high until provisioning has run; the others should be zero as soon as D2 to D6 are done.

### E2. The rules really refuse (run in a test copy, never on live data)

```sql
-- each of these must FAIL with the message shown
BEGIN TRAN;
  -- (a) switch on an account whose employee is archived
  UPDATE employee.tbl_Employee SET archived_on = CAST(SYSUTCDATETIME() AS date) WHERE employee_code = N'EMPLOYEE_CODE_HERE';
  UPDATE auth.tbl_Users SET is_active = 1 WHERE linked_employee_id = (SELECT employee_id FROM employee.tbl_Employee WHERE employee_code = N'EMPLOYEE_CODE_HERE');
  -- expected: error 50101
ROLLBACK;
```

```sql
BEGIN TRAN;
  -- (b) two accounts for one employee: expected: unique index violation on UX_Users_Linked_Employee
  UPDATE auth.tbl_Users SET linked_employee_id = (SELECT linked_employee_id FROM auth.tbl_Users WHERE Username = N'USER_A')
  WHERE Username = N'USER_B';
ROLLBACK;
```

```sql
BEGIN TRAN;
  -- (c) a loop in the organisation tree: expected: error 50111
  UPDATE masters.tbl_Org_Unit SET parent_id = (SELECT org_unit_id FROM masters.tbl_Org_Unit WHERE org_code = N'CHILD_CODE')
  WHERE org_code = N'PARENT_CODE';
ROLLBACK;
```
