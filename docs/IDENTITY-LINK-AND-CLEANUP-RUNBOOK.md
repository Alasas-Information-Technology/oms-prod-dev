# Identity link and demo clean-up: SQL runbook (6 Nov 2026)

Companion to `EMPLOYEE-USER-ORG-INTEGRATION.md`. This runbook holds the SQL for the parts you can see and check yourself: **look** (Part A), **make the administrator a real person and decide what is demo** (Part B), **link employees to users, make the sign-in name the work email and lock the rules into the database** (Part D), **prove it worked** (Part E). The actual deletion (Part C) is done by the script in prompt II2, because it must follow the live foreign keys, and I cannot see your database from here.

**Revised again 6 Nov 2026 (evening), after the II0 audit and your answers 9 to 21.** New: **A10** (three more read-only looks that the audit made necessary: who holds an administrator role, what `item_key` means on the employee assignment, and what hangs on each root). Part C now says what the 49 guard triggers mean for the clean-up and that history logs of removed people are trimmed. Nothing in B0, B1 to B4 or Part D changed. The second administrator (decided 6 Nov) is **not** created by SQL: the first administrator grants the role on the role screen after prompt II5 has provisioned the login.

**Added 7 Nov 2026: B0b.** B0 ran, but the person behind `DEMO-EM9-002` was Omar Farooq and no record for Suyog exists. B0b looks for him, frees the code and links `admin` to him once he is created on the employee screen.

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

### A10. Three more looks the audit made necessary (read-only)

**A10a. Everyone who holds an administrator role.** The audit found five logins with `SYSTEM_ADMIN`. This shows which are real and which look like test accounts. Names stay on your screen and in the private folder.

```sql
SELECT u.Username, u.UserType, u.is_active, u.last_login_at, u.employee_id AS old_reference,
       ou.org_code AS unit_code,
       (SELECT STRING_AGG(r.role_code, N', ')
        FROM auth.tbl_User_Roles ur JOIN masters.tbl_Roles r ON r.role_id = ur.role_id
        WHERE ur.user_id = u.user_id AND ur.IsActive = 1) AS roles
FROM auth.tbl_Users u
LEFT JOIN masters.tbl_Org_Unit ou ON ou.org_unit_id = u.org_unit_id
WHERE EXISTS (SELECT 1 FROM auth.tbl_User_Roles ur JOIN masters.tbl_Roles r ON r.role_id = ur.role_id
              WHERE ur.user_id = u.user_id AND ur.IsActive = 1
                AND r.role_code IN (N'SYSTEM_ADMIN', N'SUPER_ADMIN', N'ADMIN'))
ORDER BY u.last_login_at DESC;
```

**A10b. What `item_key` means on the employee assignment.** The unique index allows one open row per employee and `item_key`, and the audit found 51 employees with two current rows. This shows the keys in use and which employees have two.

```sql
SELECT a.item_key, COUNT(*) AS open_rows, COUNT(DISTINCT a.employee_id) AS employees
FROM employee.tbl_Employee_Assignment a
WHERE a.effective_to IS NULL AND a.superseded_version IS NULL AND a.is_deleted = 0
GROUP BY a.item_key
ORDER BY open_rows DESC;

SELECT a.employee_id,
       STRING_AGG(CAST(a.item_key AS nvarchar(100)), N' + ') WITHIN GROUP (ORDER BY a.item_key) AS keys_in_use,
       COUNT(*) AS current_rows
FROM employee.tbl_Employee_Assignment a
WHERE a.is_current = 1 AND a.is_deleted = 0
GROUP BY a.employee_id
HAVING COUNT(*) > 1
ORDER BY current_rows DESC;
```

**A10c. What hangs on each root.** The audit showed that every requisition and the only budget line are outside the CHAIRMAN tree. This is the same count rolled up per root, so that you decide each root with the numbers in front of you.

```sql
;WITH tree AS (
  SELECT o.org_unit_id, o.org_code AS root_code FROM masters.tbl_Org_Unit o WHERE o.parent_id IS NULL
  UNION ALL
  SELECT c.org_unit_id, t.root_code
  FROM masters.tbl_Org_Unit c JOIN tree t ON c.parent_id = t.org_unit_id)
SELECT r.root_code,
  (SELECT COUNT(*) FROM tree t WHERE t.root_code = r.root_code)                                    AS units,
  (SELECT COUNT(*) FROM employee.tbl_Employee_Assignment a JOIN tree t ON t.org_unit_id = a.org_unit_id
    WHERE t.root_code = r.root_code AND a.is_current = 1 AND a.is_deleted = 0)                     AS current_assignments,
  (SELECT COUNT(*) FROM auth.tbl_Users u JOIN tree t ON t.org_unit_id = u.org_unit_id
    WHERE t.root_code = r.root_code)                                                               AS logins,
  (SELECT COUNT(*) FROM auth.tbl_Users u JOIN tree t ON t.org_unit_id = u.org_unit_id
    WHERE t.root_code = r.root_code AND u.last_login_at >= DATEADD(DAY, -30, SYSUTCDATETIME()))    AS logins_active_30_days,
  (SELECT COUNT(*) FROM requisition.tbl_Requisitions q JOIN tree t ON t.org_unit_id = q.org_unit_id
    WHERE t.root_code = r.root_code)                                                               AS requisitions,
  (SELECT COUNT(*) FROM approval.tbl_Instances i JOIN tree t ON t.org_unit_id = i.org_unit_id
    WHERE t.root_code = r.root_code)                                                               AS approval_instances,
  (SELECT COUNT(*) FROM budget.tbl_Budget_Lines b JOIN tree t ON t.org_unit_id = b.org_unit_id
    WHERE t.root_code = r.root_code)                                                               AS budget_lines
FROM (SELECT DISTINCT root_code FROM tree) r
ORDER BY r.root_code;
```

---

## Part B. Make the administrator a real person, then decide what is demo

### B0. The system administrator becomes a real person (one time, before the worksheet)

Your decision (6 Nov 2026): the administrator login you keep is linked to the employee **Suyog Pazhayapurayil Sanjeevan**, and his employee code `DEMO-EM9-002` is changed to a code that looks like a system administrator's. This block does that. It runs **before** the worksheet for two reasons: the old code contains "demo", so the worksheet would suggest deleting him, and his unit must be inside the live organisation (CHAIRMAN) or the clean-up would remove him along with the demo unit.

Run **D1 first** (two new, empty columns; nothing else changes).

This is a one-time correction made by script because the employee screen does not let anyone change an employee code. The script changes **only** the employee header row (`employee.tbl_Employee` has no update guard) and the login row, and writes one row to `employee.tbl_Employee_Audit_Log` saying what changed. It does **not** touch `employee.tbl_Employee_Assignment`: the audit (II0, A2) found a database guard on that table that refuses any change except closing a row, so a direct unit change would be refused or would break the version history. If his unit is not already inside CHAIRMAN, the script stops before saving anything and tells you to **move him on the employee screen first** (Assignment tab, change the unit), which writes a proper new version. The employee code is not stored anywhere else (checked in the catalog) and the document storage paths use GUIDs, so renaming the code breaks nothing.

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

**B0.2 Apply (dry run first).** Edit the four values at the top. `SYSADMIN-001` is my suggestion for the new code; change it if you prefer another. The unit is not an input any more: the script reads where he sits now (B0.1 shows it). If that unit is outside CHAIRMAN, the script stops with error 50214 and nothing is saved. Move him on the employee screen to a unit under CHAIRMAN (an IT or administration unit if A6 shows one), then run B0.1 and B0.2 again.

```sql
DECLARE @Commit bit = 0;   -- 0 = show only, 1 = save

-- EDIT these four values
DECLARE @OldCode         nvarchar(50)  = N'DEMO-EM9-002';
DECLARE @NewCode         nvarchar(50)  = N'SYSADMIN-001';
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

SELECT @EmpId  = employee_id FROM employee.tbl_Employee WHERE employee_code = @OldCode;
SELECT @UserId = user_id     FROM auth.tbl_Users        WHERE Username = @AdminUsername;

-- where he sits now (read only; this script never changes the assignment)
SELECT TOP 1 @UnitId = a.org_unit_id
FROM employee.tbl_Employee_Assignment a
WHERE a.employee_id = @EmpId AND a.is_current = 1 AND a.is_deleted = 0 AND a.effective_to IS NULL
ORDER BY a.effective_from DESC;
IF @UnitId IS NULL
  THROW 50213, N'The employee has no current unit. Set his unit on the employee screen (Assignment tab) to a unit under the live root, then run this again.', 1;

;WITH up AS (
  SELECT o.org_unit_id, o.parent_id, o.org_code, 0 AS depth FROM masters.tbl_Org_Unit o WHERE o.org_unit_id = @UnitId
  UNION ALL
  SELECT p.org_unit_id, p.parent_id, p.org_code, up.depth + 1
  FROM masters.tbl_Org_Unit p JOIN up ON p.org_unit_id = up.parent_id WHERE up.depth < 12)
SELECT @InLive = 1 FROM up WHERE org_code = @LiveRootOrgCode;
IF @InLive = 0
  THROW 50214, N'His current unit is outside the live organisation. Move him on the employee screen (Assignment tab) to a unit under the live root, then run this again. Nothing was saved.', 1;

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

**B0.3 After saving.** Run B0.1 again: the employee now has the new code and (as B0.2 insisted) sits inside CHAIRMAN, and the login's `old_reference` equals the new code. His **reporting manager**, if any, may be a demo employee: that is cleared automatically by the clean-up and reported for HR to set again. His **sign-in name** is changed to his work email in step D2d, after the clean-up; until then keep using your current username. Do not forget that `E2E_ADMIN_USER` must be updated to the new sign-in name after D2d.

### B0b. Correction (7 Nov 2026): the person behind `SYSADMIN-001` is Omar Farooq, not Suyog

**Outcome on 7 Nov: you took the shorter route.** You renamed the existing record (code `SYSADMIN-001`, formerly `DEMO-EM9-002`) to Suyog Pazhayapurayil Sanjeevan on the employee screen, so there is no second record to create. If **B0c** below shows the header and the current Core row both say Suyog, **skip B0b.2 to B0b.4** (and B0b.1). They stay here only as the way back if the rename left something wrong, for example a second record for him turns up.

B0 ran, but the employee whose code was `DEMO-EM9-002` turned out to be **Omar Farooq** (a demo-style record), and a search of the employee header found **no record for Suyog Pazhayapurayil Sanjeevan at all**. Your decision of 6 Nov was that the administrator login belongs to Suyog, a real person. This block fixes that in four small steps. Nothing is deleted. Omar's record goes back to its old demo code, so the worksheet sees it as demo and you decide about it there.

**B0b.1 Look for Suyog everywhere (read-only).** Run this first, so that we do not create a second record for someone who already exists under another spelling. Nothing here changes data.

```sql
SELECT N'employee header' AS found_in, e.employee_code AS code_or_login, CONCAT(e.first_name, N' ', e.middle_name, N' ', e.last_name) AS detail
FROM employee.tbl_Employee e
WHERE e.first_name LIKE N'%suyog%' OR e.middle_name LIKE N'%suyog%' OR e.last_name LIKE N'%suyog%'
   OR e.first_name LIKE N'%pazhaya%' OR e.middle_name LIKE N'%pazhaya%' OR e.last_name LIKE N'%pazhaya%'
   OR e.last_name LIKE N'%sanjeev%'
UNION ALL
SELECT N'employee core (current)', e.employee_code, CONCAT(c.first_name, N' ', c.last_name)
FROM employee.tbl_Employee_Core c JOIN employee.tbl_Employee e ON e.employee_id = c.employee_id
WHERE c.effective_to IS NULL
  AND (c.first_name LIKE N'%suyog%' OR c.last_name LIKE N'%suyog%' OR c.last_name LIKE N'%pazhaya%' OR c.last_name LIKE N'%sanjeev%')
UNION ALL
SELECT N'work email', e.employee_code, y.work_email
FROM employee.tbl_Employee_Contact y JOIN employee.tbl_Employee e ON e.employee_id = y.employee_id
WHERE y.work_email LIKE N'%suyog%' OR y.work_email LIKE N'%sanjeev%'
UNION ALL
SELECT N'login', u.Username, u.Email
FROM auth.tbl_Users u
WHERE u.Username LIKE N'%suyog%' OR u.Email LIKE N'%suyog%' OR u.Username LIKE N'%sanjeev%' OR u.Email LIKE N'%sanjeev%';
```

If a row for Suyog appears, **stop and tell me its code**: we link the administrator to that record instead (B0b.4 with that code) and skip B0b.2 and B0b.3. If nothing appears, carry on.

**B0b.2 Give Omar his old code back (dry run first).** This frees `SYSADMIN-001` for Suyog. It changes only the employee header row and writes one audit row, like B0.2. The login `admin` still points at Omar until B0b.4; nobody signs in differently in between.

```sql
SET XACT_ABORT ON;
DECLARE @Commit bit = 0;   -- 0 = show only, 1 = save

DECLARE @CodeNow  nvarchar(50) = N'SYSADMIN-001';    -- Omar Farooq today
DECLARE @CodeBack nvarchar(50) = N'DEMO-EM9-002';    -- his original code
DECLARE @EmpId uniqueidentifier;

IF (SELECT COUNT(*) FROM employee.tbl_Employee WHERE employee_code = @CodeNow) <> 1
  THROW 50220, N'The current code was not found exactly once.', 1;
IF NOT EXISTS (SELECT 1 FROM employee.tbl_Employee WHERE employee_code = @CodeNow AND first_name = N'Omar' AND last_name = N'Farooq')
  THROW 50221, N'The record with this code is not Omar Farooq. Nothing was changed. Stop and tell me what you see.', 1;
IF EXISTS (SELECT 1 FROM employee.tbl_Employee WHERE employee_code = @CodeBack)
  THROW 50222, N'The old code is already in use.', 1;

SELECT @EmpId = employee_id FROM employee.tbl_Employee WHERE employee_code = @CodeNow;

BEGIN TRAN;

UPDATE employee.tbl_Employee
SET employee_code = @CodeBack, modified_by = N'identity-runbook', modified_date = SYSUTCDATETIME()
WHERE employee_id = @EmpId;

INSERT employee.tbl_Employee_Audit_Log (employee_id, target_table, target_record_id, action_code, changed_by, changed_at, change_summary)
VALUES (@EmpId, N'tbl_Employee', @EmpId, 'CODE_CORRECTED', N'identity-runbook', SYSUTCDATETIME(),
        CONCAT(N'Employee code changed back from ', @CodeNow, N' to ', @CodeBack, N': the system administrator is a different person (decision of 7 Nov 2026)'));

SELECT employee_code, first_name, last_name FROM employee.tbl_Employee WHERE employee_id = @EmpId;

IF @Commit = 1 BEGIN COMMIT TRAN; PRINT 'Saved.'; END
ELSE BEGIN ROLLBACK TRAN; PRINT 'Dry run only: nothing was saved. Set @Commit = 1 to save.'; END
```

**B0b.3 Create Suyog on the employee screen.** Employees, New employee. Use the employee number `SYSADMIN-001` (the screen checks that it is free), his real names, his **work email** (it becomes his sign-in name later), and a unit **under CHAIRMAN** (an IT or administration unit if one exists, see A6). Leave "portal access requested" **off** so that the screen does not create a second login for him; the `admin` login is linked to him in the next step. Complete the other required items the screen asks for (reporting manager and so on), then save. If you would rather use another employee number, use it and put it in `@SuyogCode` below.

**B0b.4 Link `admin` to Suyog (dry run first).** The same checks as B0.2: he must be active, have a work email and sit under CHAIRMAN, and no other login may be linked to him.

```sql
SET XACT_ABORT ON;
DECLARE @Commit bit = 0;   -- 0 = show only, 1 = save

DECLARE @SuyogCode       nvarchar(50)  = N'SYSADMIN-001';   -- the employee number you typed on the screen
DECLARE @AdminUsername   nvarchar(150) = N'admin';
DECLARE @LiveRootOrgCode varchar(50)   = 'CHAIRMAN';

DECLARE @EmpId uniqueidentifier, @UserId uniqueidentifier, @UnitId uniqueidentifier;
DECLARE @WorkEmail nvarchar(254), @InLive bit = 0;

IF (SELECT COUNT(*) FROM employee.tbl_Employee WHERE employee_code = @SuyogCode) <> 1
  THROW 50230, N'The employee number was not found exactly once. Create him on the employee screen first (B0b.3).', 1;
IF (SELECT COUNT(*) FROM auth.tbl_Users WHERE Username = @AdminUsername) <> 1
  THROW 50231, N'The administrator login was not found exactly once. Check the username.', 1;
IF NOT EXISTS (SELECT 1 FROM employee.tbl_Employee WHERE employee_code = @SuyogCode AND first_name LIKE N'%Suyog%')
  THROW 50232, N'The employee with this number is not Suyog. Nothing was changed. Stop and tell me what you see.', 1;

SELECT @EmpId  = employee_id FROM employee.tbl_Employee WHERE employee_code = @SuyogCode;
SELECT @UserId = user_id     FROM auth.tbl_Users        WHERE Username = @AdminUsername;

IF NOT EXISTS (SELECT 1 FROM employee.tbl_Employee e
               WHERE e.employee_id = @EmpId AND ISNULL(e.is_deleted, 0) = 0 AND ISNULL(e.is_active, 1) = 1
                 AND e.archived_on IS NULL AND ISNULL(e.employment_status, N'ACTIVE') <> N'INACTIVE'
                 AND (e.end_of_service_date IS NULL
                      OR e.end_of_service_date >= CAST(SYSDATETIMEOFFSET() AT TIME ZONE 'Arabian Standard Time' AS date)))
  THROW 50233, N'This employee is not active. A system administrator must be an active employee.', 1;

SELECT TOP 1 @WorkEmail = y.work_email
FROM employee.tbl_Employee_Contact y
WHERE y.employee_id = @EmpId AND y.effective_to IS NULL AND y.is_deleted = 0
ORDER BY y.effective_from DESC;
IF @WorkEmail IS NULL OR LTRIM(RTRIM(@WorkEmail)) = N''
  THROW 50234, N'This employee has no work email. Add it on the employee screen first: it becomes the sign-in name.', 1;

SELECT TOP 1 @UnitId = a.org_unit_id
FROM employee.tbl_Employee_Assignment a
WHERE a.employee_id = @EmpId AND a.is_current = 1 AND a.is_deleted = 0 AND a.effective_to IS NULL
ORDER BY a.effective_from DESC;
IF @UnitId IS NULL
  THROW 50235, N'The employee has no current unit. Set it on the employee screen (Assignment tab).', 1;

;WITH up AS (
  SELECT o.org_unit_id, o.parent_id, o.org_code, 0 AS depth FROM masters.tbl_Org_Unit o WHERE o.org_unit_id = @UnitId
  UNION ALL
  SELECT p.org_unit_id, p.parent_id, p.org_code, up.depth + 1
  FROM masters.tbl_Org_Unit p JOIN up ON p.org_unit_id = up.parent_id WHERE up.depth < 12)
SELECT @InLive = 1 FROM up WHERE org_code = @LiveRootOrgCode;
IF @InLive = 0
  THROW 50236, N'His unit is outside the live organisation. Move him on the employee screen to a unit under the live root. Nothing was saved.', 1;

IF EXISTS (SELECT 1 FROM auth.tbl_Users WHERE linked_employee_id = @EmpId AND user_id <> @UserId)
  THROW 50237, N'Another login is already linked to this employee.', 1;

BEGIN TRAN;

UPDATE auth.tbl_Users
SET linked_employee_id = @EmpId, employee_id = @SuyogCode, org_unit_id = @UnitId, updated_at = SYSUTCDATETIME()
WHERE user_id = @UserId;

INSERT employee.tbl_Employee_Audit_Log (employee_id, target_table, target_record_id, action_code, changed_by, changed_at, change_summary)
VALUES (@EmpId, N'tbl_Employee', @EmpId, 'LOGIN_LINKED', N'identity-runbook', SYSUTCDATETIME(),
        N'The system administrator login was linked to this employee (decision of 6 Nov 2026, corrected 7 Nov 2026)');

-- what it looks like now (no passwords, no hashes)
SELECT u.Username AS login_username, u.employee_id AS old_reference, e.employee_code, e.first_name, e.last_name,
       @WorkEmail AS work_email, ou.org_code AS unit,
       (SELECT COUNT(*) FROM auth.tbl_Users x WHERE x.linked_employee_id = @EmpId) AS logins_on_this_employee
FROM auth.tbl_Users u
JOIN employee.tbl_Employee e ON e.employee_id = @EmpId
LEFT JOIN masters.tbl_Org_Unit ou ON ou.org_unit_id = @UnitId
WHERE u.user_id = @UserId;

IF @Commit = 1 BEGIN COMMIT TRAN; PRINT 'Saved.'; END
ELSE BEGIN ROLLBACK TRAN; PRINT 'Dry run only: nothing was saved. Set @Commit = 1 to save.'; END
```

If the audit insert is refused (an unexpected check on `action_code`), the dry run shows it and nothing is saved; tell me the message. **After saving**, run B0.1 once more (search for `SYSADMIN-001`): it should show Suyog, active, inside CHAIRMAN, and the `admin` login linked to him. Omar Farooq's record, back on `DEMO-EM9-002`, is decided in the worksheet like any other demo record.

### B0c. Check the renamed administrator record (read-only; do this before anything else)

The line you pasted from the B0.2 run still shows the old name, the old unit and a placeholder work email (`demo.em9.002@example.invalid`), because it was printed before your rename. This query shows the record as it is now. It also compares the header name with the current Core row: the audit found 109 employees where those two disagree, and the employee screen may change only one of them.

```sql
SELECT e.employee_code,
       e.first_name AS header_first, e.middle_name AS header_middle, e.last_name AS header_last,
       c.first_name AS core_first,   c.last_name AS core_last,
       CASE WHEN ISNULL(e.first_name, N'') = ISNULL(c.first_name, N'') AND ISNULL(e.last_name, N'') = ISNULL(c.last_name, N'')
            THEN N'yes' ELSE N'NO: header and Core differ' END AS names_agree,
       ct.work_email,
       CASE WHEN ct.work_email IS NULL THEN N'NO EMAIL'
            WHEN ct.work_email LIKE N'%.invalid' OR ct.work_email LIKE N'%@example.%' THEN N'YES: replace it with his real work email'
            ELSE N'no' END AS email_is_placeholder,
       ou.org_code AS unit, ou.org_name AS unit_name,
       u.Username AS login, u.linked_employee_id, u.employee_id AS old_reference,
       e.employment_status, e.is_active
FROM employee.tbl_Employee e
OUTER APPLY (SELECT TOP 1 k.first_name, k.last_name FROM employee.tbl_Employee_Core k
             WHERE k.employee_id = e.employee_id AND k.effective_to IS NULL AND k.superseded_version IS NULL
             ORDER BY k.effective_from DESC) c
OUTER APPLY (SELECT TOP 1 y.work_email FROM employee.tbl_Employee_Contact y
             WHERE y.employee_id = e.employee_id AND y.effective_to IS NULL AND y.is_deleted = 0
             ORDER BY y.effective_from DESC) ct
OUTER APPLY (SELECT TOP 1 x.org_unit_id FROM employee.tbl_Employee_Assignment x
             WHERE x.employee_id = e.employee_id AND x.is_current = 1 AND x.is_deleted = 0
             ORDER BY x.effective_from DESC) a
LEFT JOIN masters.tbl_Org_Unit ou ON ou.org_unit_id = a.org_unit_id
LEFT JOIN auth.tbl_Users u ON u.linked_employee_id = e.employee_id
WHERE e.employee_code = N'SYSADMIN-001';
```

**What you should see:** one row, both names Suyog, `names_agree` = yes, the login `admin` linked, an active employee, a unit under CHAIRMAN (B0.2 would not have saved otherwise).

**What to do about what you see**
- **`names_agree` says the header and Core differ:** run **B0d** below. (7 Nov: this is what your run showed. Core says Suyog, the header still says Omar Farooq, so the employee screen changed only the versioned Core row.)
- **`email_is_placeholder` says YES:** open his record on the employee screen (Contact tab) and enter his **real work email**. This matters: from step D2d the sign-in name of `admin` becomes this email, and the worksheet's demo patterns would otherwise suggest deleting a record with an `example.invalid` address (the link to `admin` protects him, but a placeholder email on the administrator is still wrong).
- **The unit is `DSO_EVENTS`:** it passed the check (it is under CHAIRMAN) but it is an odd home for the system administrator. Move him to an IT or administration unit on the employee screen if you like (Assignment tab); it changes nothing else here.
- **Everything else on his record is still Omar's demo data** (phone, address, birth date, joining date, photo, documents). Fill in the real values on the employee screen when convenient; none of it blocks the clean-up.

### B0d. Copy Suyog's name from Core into the header (dry run first)

The employee header (`employee.tbl_Employee`) keeps a plain copy of the name, title and a few other fields from the current Core row. Your rename on the screen changed the versioned Core row, so the header still says Omar Farooq. This script copies **only the four name fields** (title, first, middle, last) from the current Core row into the header, and writes one audit row. It never touches Core, the assignment, the version history or any other table. Core is the source of truth and is only read.

```sql
SET XACT_ABORT ON;
DECLARE @Commit bit = 0;   -- 0 = show only, 1 = save

DECLARE @Code nvarchar(50) = N'SYSADMIN-001';
DECLARE @EmpId uniqueidentifier;
DECLARE @CoreTitle nvarchar(20), @CoreFirst nvarchar(100), @CoreMiddle nvarchar(100), @CoreLast nvarchar(100);

IF (SELECT COUNT(*) FROM employee.tbl_Employee WHERE employee_code = @Code) <> 1
  THROW 50240, N'The employee code was not found exactly once.', 1;
SELECT @EmpId = employee_id FROM employee.tbl_Employee WHERE employee_code = @Code;

IF (SELECT COUNT(*) FROM employee.tbl_Employee_Core k
    WHERE k.employee_id = @EmpId AND k.effective_to IS NULL AND k.superseded_version IS NULL) <> 1
  THROW 50241, N'There is not exactly one current Core row for this employee. Nothing was changed.', 1;

SELECT @CoreTitle = k.title_code, @CoreFirst = k.first_name, @CoreMiddle = k.middle_name, @CoreLast = k.last_name
FROM employee.tbl_Employee_Core k
WHERE k.employee_id = @EmpId AND k.effective_to IS NULL AND k.superseded_version IS NULL;

IF @CoreFirst NOT LIKE N'%Suyog%'
  THROW 50242, N'The current Core row does not say Suyog. Nothing was changed. Stop and tell me what you see.', 1;

BEGIN TRAN;

UPDATE employee.tbl_Employee
SET title_code = @CoreTitle, first_name = @CoreFirst, middle_name = @CoreMiddle, last_name = @CoreLast,
    modified_by = N'identity-runbook', modified_date = SYSUTCDATETIME()
WHERE employee_id = @EmpId;

INSERT employee.tbl_Employee_Audit_Log (employee_id, target_table, target_record_id, action_code, changed_by, changed_at, change_summary)
VALUES (@EmpId, N'tbl_Employee', @EmpId, 'NAME_SYNCED', N'identity-runbook', SYSUTCDATETIME(),
        N'Header name fields copied from the current Core row: the employee screen had changed only Core (decision of 7 Nov 2026)');

-- header after the change, next to Core
SELECT N'header' AS source, e.title_code, e.first_name, e.middle_name, e.last_name FROM employee.tbl_Employee e WHERE e.employee_id = @EmpId
UNION ALL
SELECT N'core (current)', @CoreTitle, @CoreFirst, @CoreMiddle, @CoreLast;

IF @Commit = 1 BEGIN COMMIT TRAN; PRINT 'Saved.'; END
ELSE BEGIN ROLLBACK TRAN; PRINT 'Dry run only: nothing was saved. Set @Commit = 1 to save.'; END
```

Both rows of the last result must show the same name. If the audit insert is refused (an unexpected check on `action_code`), the dry run shows it and nothing is saved; tell me the message. Then run **B0c** again: `names_agree` must say `yes`. This also removes the old name from every screen or report that reads the header.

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
| Guard triggers | The audit found 49. Every employee child table has an update guard and a delete block; the employee audit log, version and version-change tables block update and delete; the file event table blocks both. To delete demo employees the script switches off exactly those on the tables it deletes from, inside its transaction, prints the list before it applies, and checks that all 49 are enabled again before it commits. It fails, and rolls back, if one is left off |
| History logs | Your decision of 6 Nov: rows of removed ids are trimmed (run with `--trim-history`). Rows of kept people are never touched |
| After | Prints what remains and re-runs the health check (A9) |

Of the 133 tables, the script may delete rows from **74** (people, organisation units, vendors and everything that belongs to them). **50** are never touched: roles, permissions, role-permission links, grades, designations, document types, leave types and plans, work schedules, holiday calendars, fiscal years, budget categories and periods, approval process definitions and versions, settings, org unit types, and the access, visibility and workflow master tables. **9** are history logs that mention people by id (approval events and outbox, employee file events and staging, security events, logout history, three API call logs): your decision of 6 Nov is that the rows that mention removed ids are trimmed (the script does it only with `--trim-history`, and only for removed ids). The spec (section 11) lists every table in each group.

---


**Owner exception, 9 Nov 2026:** `--trim-history --allow-file-event-guard` permits disabling only `employee.TR_tbl_Employee_File_Event_PreventUpdateDelete` on Group B inside the cleanup transaction. It must be re-enabled and verified before commit. All other Group B guards still refuse apply.

## Part D. Link employees to users and lock the rules into the database

Run **D1 early** (before B0: it only adds two empty columns). Run **the rest of Part D after Part C**, in this order: D2 (dry run, then apply), D2b and D2c (checks), D2d (sign-in names, dry run, then apply), fix what D3 reports, then D4 to D6.

### D1. Two new columns (nothing existing changes)

```sql
IF COL_LENGTH(N'auth.tbl_Users', N'linked_employee_id') IS NULL
  ALTER TABLE auth.tbl_Users ADD linked_employee_id uniqueidentifier NULL;
IF COL_LENGTH(N'auth.tbl_Users', N'identity_exception_reason') IS NULL
  ALTER TABLE auth.tbl_Users ADD identity_exception_reason nvarchar(200) NULL;
```

`linked_employee_id` is the real link (a proper key, one account per employee). `identity_exception_reason` is how a person-type account without an employee could be allowed in future (for example a break-glass account): it must be written down. Today there are **no** exceptions: the administrator is linked to a real employee (B0). The old `employee_id` text column stays for now so nothing breaks; it is retired in prompt II11.

### D2. Fill the link from what exists (dry run first)

Run `scripts/identity/link-existing-users.ts --database <rehearsal>`. It reports old-code/GUID, current work-email and exact case-insensitive first/last-name candidates. Only unique one-to-one pairs are eligible, including already linked employees when checking uniqueness. Suggestions never apply without `link-decisions.csv` (`user,employee code,action`; LINK, EXCEPTION or REMOVE). EXCEPTION additionally requires a nonblank `reason` column and is forbidden for SYSADMIN-001. REMOVE is reported for the reviewed cleanup; this script never hard-deletes a login. Private reports contain unresolved pairs, dangling references and remaining unlinked INTERNAL accounts. Use `--apply --decisions <private-file>` only after reviewing that file. Provisioning (II5) creates missing employee accounts later.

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

Run `scripts/identity/link-existing-users.ts --database <rehearsal> --align-signin`. Default dry run reports changed, already-correct and blocked counts. `work-email-report.csv` contains the private HR blockers. It requires exactly one current, nonsuperseded contact, no placeholder, no shared address among **all** employees and no collision with another login. `--apply --align-signin` requires the owner's separate go; do not run it as part of the schema migration. It sets Username and Email to lower-case work email and revokes sessions in the same transaction. After saving, **update E2E_ADMIN_USER**.

### D3. What blocks the rules (rows to fix before D4)

Each query should return **no rows**. Fix the data, or use the application, then run it again.

```sql
-- 1. accounts that break the identity rule
SELECT Username, UserType, vendor_id, linked_employee_id, identity_exception_reason
FROM auth.tbl_Users
WHERE UserType IS NULL OR NOT (
     (UserType = N'INTERNAL' AND vendor_id IS NULL AND (linked_employee_id IS NOT NULL OR NULLIF(LTRIM(RTRIM(identity_exception_reason)), N'') IS NOT NULL))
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
WHERE is_current = 1 AND is_deleted = 0 AND effective_to IS NULL AND superseded_version IS NULL GROUP BY employee_id HAVING COUNT(*) > 1;

-- 6. a current assignment with no organisation unit
SELECT a.assignment_id, e.employee_code, a.business_unit_name, a.department_name, a.section_name
FROM employee.tbl_Employee_Assignment a JOIN employee.tbl_Employee e ON e.employee_id = a.employee_id
WHERE a.is_current = 1 AND a.is_deleted = 0 AND a.effective_to IS NULL AND a.superseded_version IS NULL AND a.org_unit_id IS NULL;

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
                  WHERE c.employee_id = e.employee_id AND c.effective_to IS NULL AND c.superseded_version IS NULL AND c.is_deleted = 0
                    AND c.work_email IS NOT NULL AND LTRIM(RTRIM(c.work_email)) <> N'')
UNION ALL
SELECT LOWER(LTRIM(RTRIM(work_email))), N'shared by several employees'
FROM employee.tbl_Employee_Contact
WHERE effective_to IS NULL AND superseded_version IS NULL AND is_deleted = 0 AND work_email IS NOT NULL AND LTRIM(RTRIM(work_email)) <> N''
GROUP BY LOWER(LTRIM(RTRIM(work_email))) HAVING COUNT(*) > 1;

-- 9. person logins whose sign-in name is not their sign-in email (run D2d first)
SELECT Username, Email FROM auth.tbl_Users WHERE UserType = N'INTERNAL' AND LOWER(Username) <> LOWER(Email);
```

For #6: the names are text. Antigravity (prompt II3) matches them to units where the match is exact and unique, and lists the rest for HR to pick.

### D4. Constraints (each in its own run)

An assignment is current only when `is_current=1`, `is_deleted=0`, `effective_to IS NULL` and `superseded_version IS NULL`. Closing history must precede inserting its replacement. Closed legacy rows retaining the current flag are excluded. The executable migration runs these statements atomically, including validation; any error rolls the complete schema change back. D2, D2d and assignment repair remain separate, previewed operations. New objects carry an `IdentityLinkOwned` extended property for safe schema rollback; pre-existing indexes are retained.

```sql
-- 4a. a real link, and one account per employee
IF NOT EXISTS (SELECT 1 FROM sys.objects WHERE parent_object_id = OBJECT_ID(N'auth.tbl_Users') AND name = N'FK_Users_Linked_Employee')
BEGIN
  ALTER TABLE auth.tbl_Users WITH NOCHECK ADD CONSTRAINT FK_Users_Linked_Employee
  FOREIGN KEY (linked_employee_id) REFERENCES employee.tbl_Employee (employee_id);
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'auth', @level1type=N'TABLE', @level1name=N'tbl_Users', @level2type=N'CONSTRAINT', @level2name=N'FK_Users_Linked_Employee';
END;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'auth.tbl_Users') AND name = N'UX_Users_Linked_Employee')
BEGIN
  CREATE UNIQUE INDEX UX_Users_Linked_Employee ON auth.tbl_Users (linked_employee_id)
  WHERE linked_employee_id IS NOT NULL;
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'auth', @level1type=N'TABLE', @level1name=N'tbl_Users', @level2type=N'INDEX', @level2name=N'UX_Users_Linked_Employee';
END;
ALTER TABLE auth.tbl_Users WITH CHECK CHECK CONSTRAINT FK_Users_Linked_Employee;
```

```sql
-- 4b. the identity rule. NOCHECK = applies to new and changed rows now; the old rows are validated in the next step.
IF NOT EXISTS (SELECT 1 FROM sys.objects WHERE parent_object_id = OBJECT_ID(N'auth.tbl_Users') AND name = N'CK_Users_Identity')
BEGIN
  ALTER TABLE auth.tbl_Users WITH NOCHECK ADD CONSTRAINT CK_Users_Identity CHECK (UserType IS NOT NULL AND (
     (UserType = N'INTERNAL' AND vendor_id IS NULL AND (linked_employee_id IS NOT NULL OR NULLIF(LTRIM(RTRIM(identity_exception_reason)), N'') IS NOT NULL))
  OR (UserType = N'VENDOR'   AND vendor_id IS NOT NULL AND linked_employee_id IS NULL)
  OR (UserType IN (N'SYSTEM', N'SERVICE_ACCOUNT') AND linked_employee_id IS NULL)));
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'auth', @level1type=N'TABLE', @level1name=N'tbl_Users', @level2type=N'CONSTRAINT', @level2name=N'CK_Users_Identity';
END;
-- when D3 query 1 returns nothing:
ALTER TABLE auth.tbl_Users WITH CHECK CHECK CONSTRAINT CK_Users_Identity;
```

```sql
-- 4c. unique usernames, unique emails, and unique directory ids when present
--     (run only when D3 query 2 returns nothing; if A2 already showed a unique index on the same column, skip that line)
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_Users_Username' AND object_id = OBJECT_ID(N'auth.tbl_Users'))
BEGIN
  CREATE UNIQUE INDEX UX_Users_Username ON auth.tbl_Users (Username);
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'auth', @level1type=N'TABLE', @level1name=N'tbl_Users', @level2type=N'INDEX', @level2name=N'UX_Users_Username';
END;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_Users_Email' AND object_id = OBJECT_ID(N'auth.tbl_Users'))
BEGIN
  CREATE UNIQUE INDEX UX_Users_Email ON auth.tbl_Users (Email);
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'auth', @level1type=N'TABLE', @level1name=N'tbl_Users', @level2type=N'INDEX', @level2name=N'UX_Users_Email';
END;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_Users_Ad_Object' AND object_id = OBJECT_ID(N'auth.tbl_Users'))
BEGIN
  CREATE UNIQUE INDEX UX_Users_Ad_Object ON auth.tbl_Users (ad_object_id) WHERE ad_object_id IS NOT NULL;
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'auth', @level1type=N'TABLE', @level1name=N'tbl_Users', @level2type=N'INDEX', @level2name=N'UX_Users_Ad_Object';
END;
```

```sql
-- 4d. role rows must point at real users and roles, and no duplicate active role
IF NOT EXISTS (SELECT 1 FROM sys.objects WHERE parent_object_id = OBJECT_ID(N'auth.tbl_User_Roles') AND name = N'FK_User_Roles_User')
BEGIN
  ALTER TABLE auth.tbl_User_Roles WITH NOCHECK ADD CONSTRAINT FK_User_Roles_User
  FOREIGN KEY (user_id) REFERENCES auth.tbl_Users (user_id);
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'auth', @level1type=N'TABLE', @level1name=N'tbl_User_Roles', @level2type=N'CONSTRAINT', @level2name=N'FK_User_Roles_User';
END;
IF NOT EXISTS (SELECT 1 FROM sys.objects WHERE parent_object_id = OBJECT_ID(N'auth.tbl_User_Roles') AND name = N'FK_User_Roles_Role')
BEGIN
  ALTER TABLE auth.tbl_User_Roles WITH NOCHECK ADD CONSTRAINT FK_User_Roles_Role
  FOREIGN KEY (role_id) REFERENCES masters.tbl_Roles (role_id);
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'auth', @level1type=N'TABLE', @level1name=N'tbl_User_Roles', @level2type=N'CONSTRAINT', @level2name=N'FK_User_Roles_Role';
END;
-- when D3 queries 3 and 4 return nothing:
ALTER TABLE auth.tbl_User_Roles WITH CHECK CHECK CONSTRAINT FK_User_Roles_User;
ALTER TABLE auth.tbl_User_Roles WITH CHECK CHECK CONSTRAINT FK_User_Roles_Role;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'auth.tbl_User_Roles') AND name = N'UX_User_Roles_Active')
BEGIN
  CREATE UNIQUE INDEX UX_User_Roles_Active ON auth.tbl_User_Roles (user_id, role_id, org_unit_id) WHERE IsActive = 1;
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'auth', @level1type=N'TABLE', @level1name=N'tbl_User_Roles', @level2type=N'INDEX', @level2name=N'UX_User_Roles_Active';
END;
```

```sql
-- 4e. one current assignment per employee; a current assignment must have an organisation unit
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_Employee_Assignment_Current' AND object_id = OBJECT_ID(N'employee.tbl_Employee_Assignment'))
BEGIN
  CREATE UNIQUE INDEX UX_Employee_Assignment_Current ON employee.tbl_Employee_Assignment (employee_id)
  WHERE is_current = 1 AND is_deleted = 0 AND effective_to IS NULL AND superseded_version IS NULL;
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'employee', @level1type=N'TABLE', @level1name=N'tbl_Employee_Assignment', @level2type=N'INDEX', @level2name=N'UX_Employee_Assignment_Current';
END;
IF NOT EXISTS (SELECT 1 FROM sys.objects WHERE parent_object_id = OBJECT_ID(N'employee.tbl_Employee_Assignment') AND name = N'CK_Employee_Assignment_Current_Org')
BEGIN
  ALTER TABLE employee.tbl_Employee_Assignment WITH NOCHECK ADD CONSTRAINT CK_Employee_Assignment_Current_Org
  CHECK (is_current = 0 OR is_deleted = 1 OR effective_to IS NOT NULL OR superseded_version IS NOT NULL OR org_unit_id IS NOT NULL);
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'employee', @level1type=N'TABLE', @level1name=N'tbl_Employee_Assignment', @level2type=N'CONSTRAINT', @level2name=N'CK_Employee_Assignment_Current_Org';
END;
-- when D3 query 6 returns nothing:
ALTER TABLE employee.tbl_Employee_Assignment WITH CHECK CHECK CONSTRAINT CK_Employee_Assignment_Current_Org;
```

```sql
-- 4f. at most one active head per unit
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_Org_Unit_Manager_One_Head' AND object_id = OBJECT_ID(N'masters.tbl_Org_Unit_Manager'))
BEGIN
  CREATE UNIQUE INDEX UX_Org_Unit_Manager_One_Head ON masters.tbl_Org_Unit_Manager (org_unit_id)
  WHERE manager_role_code = 'HEAD' AND is_active = 1 AND effective_to IS NULL;
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'masters', @level1type=N'TABLE', @level1name=N'tbl_Org_Unit_Manager', @level2type=N'INDEX', @level2name=N'UX_Org_Unit_Manager_One_Head';
END;
```

```sql
-- 4g. for a person the sign-in name is the sign-in email (run D2d first; D3 query 9 must be empty)
IF NOT EXISTS (SELECT 1 FROM sys.objects WHERE parent_object_id = OBJECT_ID(N'auth.tbl_Users') AND name = N'CK_Users_Username_Is_Email')
BEGIN
  ALTER TABLE auth.tbl_Users WITH NOCHECK ADD CONSTRAINT CK_Users_Username_Is_Email
  CHECK (UserType <> N'INTERNAL' OR (Username IS NOT NULL AND Email IS NOT NULL AND Username = Email));
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'auth', @level1type=N'TABLE', @level1name=N'tbl_Users', @level2type=N'CONSTRAINT', @level2name=N'CK_Users_Username_Is_Email';
END;
ALTER TABLE auth.tbl_Users WITH CHECK CHECK CONSTRAINT CK_Users_Username_Is_Email;
```

```sql
-- 4h. one current work email per person (D3 query 8 must show no shared address)
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_Employee_Contact_Work_Email_Current' AND object_id = OBJECT_ID(N'employee.tbl_Employee_Contact'))
BEGIN
  CREATE UNIQUE INDEX UX_Employee_Contact_Work_Email_Current ON employee.tbl_Employee_Contact (work_email)
  WHERE effective_to IS NULL AND superseded_version IS NULL AND is_deleted = 0 AND work_email IS NOT NULL;
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'employee', @level1type=N'TABLE', @level1name=N'tbl_Employee_Contact', @level2type=N'INDEX', @level2name=N'UX_Employee_Contact_Work_Email_Current';
END;
```

> **Check after 4e and 4h.** The employee history writer may insert a new "current" row before it closes the old one. Inside one transaction that would now be refused by the unique index. Prompt II3 tests an assignment edit and a contact edit right after these indexes exist and, if needed, changes the order in the code (close the old row first, then insert the new one).

### D5. One definition of "this employee may have access", then three triggers

The definition lives in one view so the triggers, the integrity view and the application cannot disagree. An employee has access when: not deleted, `is_active` is not 0, not archived, status is not INACTIVE, and the end-of-service date (if any) has not passed in Dubai time.

```sql
IF OBJECT_ID(N'employee.vw_Employee_Effective_Status') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'employee.vw_Employee_Effective_Status') AND minor_id=0 AND name=N'IdentityLinkOwned')
  THROW 50130, N'An existing Part D view or trigger has no migration ownership marker; review it first.', 1;
```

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

```sql
IF NOT EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'employee.vw_Employee_Effective_Status') AND minor_id=0 AND name=N'IdentityLinkOwned')
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'employee', @level1type=N'VIEW', @level1name=N'vw_Employee_Effective_Status';
```

**Trigger 1: an employee who is no longer active loses the login at once** (it can only switch access off, never on):

```sql
IF OBJECT_ID(N'employee.TR_Employee_Disable_Account') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'employee.TR_Employee_Disable_Account') AND minor_id=0 AND name=N'IdentityLinkOwned')
  THROW 50130, N'An existing Part D view or trigger has no migration ownership marker; review it first.', 1;
```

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
  ;

  IF NOT EXISTS (SELECT 1 FROM @hit) RETURN;

  UPDATE u SET is_active = 0, updated_at = @now
  FROM auth.tbl_Users u JOIN @hit h ON h.user_id = u.user_id;

  UPDATE s SET is_active = 0, revoked_at = @now, refresh_token_revoked_at = @now
  FROM auth.tbl_Login_Sessions s JOIN @hit h ON h.user_id = s.user_id
  WHERE s.is_active = 1;
END;
```

```sql
IF NOT EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'employee.TR_Employee_Disable_Account') AND minor_id=0 AND name=N'IdentityLinkOwned')
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'employee', @level1type=N'TABLE', @level1name=N'tbl_Employee', @level2type=N'TRIGGER', @level2name=N'TR_Employee_Disable_Account';
```

**Trigger 2: an account cannot be switched on (or created active) for an employee who may not have access:**

**Writer compatibility (verified 9 Nov 2026):** enabling this INSERT/UPDATE trigger makes SQL Server reject DML `OUTPUT` without `INTO` for those actions. `UsersRepository.create` and `recordFailedLogin` now capture their output into table variables and SELECT the same result shape. Real API creation and the failed-login counter were tested with the trigger enabled. Legacy vendor/import writers require separate integration review; this migration does not claim those workflows are complete.

```sql
IF OBJECT_ID(N'auth.TR_Users_Identity_Guard') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'auth.TR_Users_Identity_Guard') AND minor_id=0 AND name=N'IdentityLinkOwned')
  THROW 50130, N'An existing Part D view or trigger has no migration ownership marker; review it first.', 1;
```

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

```sql
IF NOT EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'auth.TR_Users_Identity_Guard') AND minor_id=0 AND name=N'IdentityLinkOwned')
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'auth', @level1type=N'TABLE', @level1name=N'tbl_Users', @level2type=N'TRIGGER', @level2name=N'TR_Users_Identity_Guard';
```

**Trigger 3: the organisation tree cannot loop, and a unit with people cannot be switched off:**

```sql
IF OBJECT_ID(N'masters.TR_Org_Unit_Guard') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'masters.TR_Org_Unit_Guard') AND minor_id=0 AND name=N'IdentityLinkOwned')
  THROW 50130, N'An existing Part D view or trigger has no migration ownership marker; review it first.', 1;
```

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
      SELECT i.org_unit_id AS start_id, i.parent_id AS cur_id,
             CAST(N'/' + CONVERT(nvarchar(36), i.org_unit_id) + N'/' AS nvarchar(max)) AS visited,
             CAST(0 AS bit) AS repeated
      FROM inserted i WHERE i.parent_id IS NOT NULL
      UNION ALL
      SELECT up.start_id, o.parent_id,
             up.visited + CONVERT(nvarchar(36), up.cur_id) + N'/',
             CAST(CASE WHEN CHARINDEX(N'/' + CONVERT(nvarchar(36), up.cur_id) + N'/', up.visited) > 0
                       THEN 1 ELSE 0 END AS bit)
      FROM up JOIN masters.tbl_Org_Unit o ON o.org_unit_id = up.cur_id
      WHERE up.cur_id IS NOT NULL AND up.repeated = 0)
    SELECT @loop = 1 FROM up WHERE repeated = 1 OR cur_id = start_id
    OPTION (MAXRECURSION 32767);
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
                              WHERE a.org_unit_id = i.org_unit_id AND a.is_current = 1 AND a.is_deleted = 0 AND a.effective_to IS NULL AND a.superseded_version IS NULL)
                      OR EXISTS (SELECT 1 FROM masters.tbl_Org_Unit c
                                 WHERE c.parent_id = i.org_unit_id AND c.is_active = 1)))
    BEGIN
      ;THROW 50112, N'This unit still has active people or active sub-units. Move them first.', 1;
    END
  END
END;
```

```sql
IF NOT EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'masters.TR_Org_Unit_Guard') AND minor_id=0 AND name=N'IdentityLinkOwned')
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'masters', @level1type=N'TABLE', @level1name=N'tbl_Org_Unit', @level2type=N'TRIGGER', @level2name=N'TR_Org_Unit_Guard';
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
WHERE u.is_active = 1 OR EXISTS (SELECT 1 FROM auth.tbl_Login_Sessions s WHERE s.user_id = u.user_id AND s.is_active = 1);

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
IF OBJECT_ID(N'auth.vw_Identity_Integrity') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'auth.vw_Identity_Integrity') AND minor_id=0 AND name=N'IdentityLinkOwned')
  THROW 50130, N'An existing Part D view or trigger has no migration ownership marker; review it first.', 1;
```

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
WHERE u.UserType = N'INTERNAL' AND u.linked_employee_id IS NULL AND NULLIF(LTRIM(RTRIM(u.identity_exception_reason)), N'') IS NULL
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
                  WHERE a.employee_id = e.employee_id AND a.is_current = 1 AND a.is_deleted = 0 AND a.effective_to IS NULL AND a.superseded_version IS NULL AND a.org_unit_id IS NOT NULL)
UNION ALL
-- the account's unit differs from where the employee actually works
SELECT 'ACCOUNT_ORG_DIFFERS_FROM_EMPLOYEE_ORG', 'MEDIUM', 'user', u.user_id, u.Username, e.employee_code
FROM auth.tbl_Users u
JOIN employee.tbl_Employee e ON e.employee_id = u.linked_employee_id
JOIN employee.tbl_Employee_Assignment a ON a.employee_id = e.employee_id AND a.is_current = 1 AND a.is_deleted = 0 AND a.effective_to IS NULL AND a.superseded_version IS NULL
WHERE ISNULL(u.org_unit_id, '00000000-0000-0000-0000-000000000000')
   <> ISNULL(a.org_unit_id, '00000000-0000-0000-0000-000000000000')
UNION ALL
-- no active primary unit assignment equal to the employee's unit
SELECT 'ACCOUNT_PRIMARY_UNIT_MISSING', 'MEDIUM', 'user', u.user_id, u.Username, e.employee_code
FROM auth.tbl_Users u
JOIN employee.tbl_Employee e ON e.employee_id = u.linked_employee_id
JOIN employee.tbl_Employee_Assignment a ON a.employee_id = e.employee_id AND a.is_current = 1 AND a.is_deleted = 0 AND a.effective_to IS NULL AND a.superseded_version IS NULL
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
JOIN employee.tbl_Employee_Assignment a ON a.employee_id = e.employee_id AND a.is_current = 1 AND a.is_deleted = 0 AND a.effective_to IS NULL AND a.superseded_version IS NULL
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
                  WHERE c.employee_id = e.employee_id AND c.effective_to IS NULL AND c.superseded_version IS NULL AND c.is_deleted = 0
                    AND c.work_email IS NOT NULL AND LTRIM(RTRIM(c.work_email)) <> N'')
UNION ALL
-- a person login whose sign-in name is not its sign-in email
SELECT 'USERNAME_IS_NOT_SIGN_IN_EMAIL', 'HIGH', 'user', u.user_id, u.Username, u.Email
FROM auth.tbl_Users u WHERE u.UserType = N'INTERNAL' AND LOWER(u.Username) <> LOWER(u.Email)
UNION ALL
-- the work email changed on the employee but the sign-in email has not been updated yet (a verified change is pending, or it was missed)
SELECT 'SIGN_IN_EMAIL_DIFFERS_FROM_WORK_EMAIL', 'MEDIUM', 'user', u.user_id, u.Username, c.work_email
FROM auth.tbl_Users u
JOIN employee.tbl_Employee_Contact c ON c.employee_id = u.linked_employee_id AND c.effective_to IS NULL AND c.superseded_version IS NULL AND c.is_deleted = 0
WHERE c.work_email IS NOT NULL AND LOWER(LTRIM(RTRIM(c.work_email))) <> LOWER(u.Email)
UNION ALL
-- the status copy kept on the temporal Core row disagrees with the employee header
SELECT 'EMPLOYEE_STATUS_DIFFERS_FROM_CORE_COPY', 'MEDIUM', 'employee', e.employee_id, e.employee_code, NULL
FROM employee.tbl_Employee e
JOIN employee.tbl_Employee_Core c ON c.employee_id = e.employee_id AND c.effective_to IS NULL AND c.superseded_version IS NULL AND ISNULL(c.is_deleted, 0) = 0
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

```sql
IF NOT EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'auth.vw_Identity_Integrity') AND minor_id=0 AND name=N'IdentityLinkOwned')
  EXEC sys.sp_addextendedproperty @name=N'IdentityLinkOwned', @value=N'identity-link', @level0type=N'SCHEMA', @level0name=N'auth', @level1type=N'VIEW', @level1name=N'vw_Identity_Integrity';
```

When the self-service role `EMPLOYEE` exists (self-service prompt SS1), the application adds three more checks to this view: a linked active account without the role, the role on an unlinked account, and `NO_ACTIVE_ADMINISTRATOR` (no active administrator login that belongs to an active employee; it needs the administrator role codes that the discovery audit finds).

### D7. Undo for Part D (only if you must)

This reverses the Part D schema objects, not confirmed data changes. The two D1 columns and B0's existing link stay. It never restores sessions or changes credentials. Use the database copy to undo data changes. Only objects marked `IdentityLinkOwned` by this migration are removed. Existing username/email indexes are reused and preserved. An unowned view or trigger with the same name blocks the migration instead of being overwritten.

```sql
IF EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'employee.TR_Employee_Disable_Account') AND minor_id=0 AND name=N'IdentityLinkOwned')
  DROP TRIGGER IF EXISTS employee.TR_Employee_Disable_Account;
IF EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'auth.TR_Users_Identity_Guard') AND minor_id=0 AND name=N'IdentityLinkOwned')
  DROP TRIGGER IF EXISTS auth.TR_Users_Identity_Guard;
IF EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'masters.TR_Org_Unit_Guard') AND minor_id=0 AND name=N'IdentityLinkOwned')
  DROP TRIGGER IF EXISTS masters.TR_Org_Unit_Guard;
IF EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'auth.vw_Identity_Integrity') AND minor_id=0 AND name=N'IdentityLinkOwned')
  DROP VIEW IF EXISTS auth.vw_Identity_Integrity;
IF EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'employee.vw_Employee_Effective_Status') AND minor_id=0 AND name=N'IdentityLinkOwned')
  DROP VIEW IF EXISTS employee.vw_Employee_Effective_Status;
IF EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'employee.CK_Employee_Assignment_Current_Org') AND minor_id=0 AND name=N'IdentityLinkOwned')
  ALTER TABLE employee.tbl_Employee_Assignment DROP CONSTRAINT IF EXISTS CK_Employee_Assignment_Current_Org;
IF EXISTS (SELECT 1 FROM sys.extended_properties ep JOIN sys.indexes i ON ep.class=7 AND ep.major_id=i.object_id AND ep.minor_id=i.index_id WHERE i.object_id=OBJECT_ID(N'employee.tbl_Employee_Assignment') AND i.name=N'UX_Employee_Assignment_Current' AND ep.name=N'IdentityLinkOwned')
  DROP INDEX IF EXISTS UX_Employee_Assignment_Current ON employee.tbl_Employee_Assignment;
IF EXISTS (SELECT 1 FROM sys.extended_properties ep JOIN sys.indexes i ON ep.class=7 AND ep.major_id=i.object_id AND ep.minor_id=i.index_id WHERE i.object_id=OBJECT_ID(N'auth.tbl_User_Roles') AND i.name=N'UX_User_Roles_Active' AND ep.name=N'IdentityLinkOwned')
  DROP INDEX IF EXISTS UX_User_Roles_Active ON auth.tbl_User_Roles;
IF EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'auth.FK_User_Roles_Role') AND minor_id=0 AND name=N'IdentityLinkOwned')
  ALTER TABLE auth.tbl_User_Roles DROP CONSTRAINT IF EXISTS FK_User_Roles_Role;
IF EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'auth.FK_User_Roles_User') AND minor_id=0 AND name=N'IdentityLinkOwned')
  ALTER TABLE auth.tbl_User_Roles DROP CONSTRAINT IF EXISTS FK_User_Roles_User;
IF EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'auth.CK_Users_Username_Is_Email') AND minor_id=0 AND name=N'IdentityLinkOwned')
  ALTER TABLE auth.tbl_Users DROP CONSTRAINT IF EXISTS CK_Users_Username_Is_Email;
IF EXISTS (SELECT 1 FROM sys.extended_properties ep JOIN sys.indexes i ON ep.class=7 AND ep.major_id=i.object_id AND ep.minor_id=i.index_id WHERE i.object_id=OBJECT_ID(N'employee.tbl_Employee_Contact') AND i.name=N'UX_Employee_Contact_Work_Email_Current' AND ep.name=N'IdentityLinkOwned')
  DROP INDEX IF EXISTS UX_Employee_Contact_Work_Email_Current ON employee.tbl_Employee_Contact;
IF EXISTS (SELECT 1 FROM sys.extended_properties ep JOIN sys.indexes i ON ep.class=7 AND ep.major_id=i.object_id AND ep.minor_id=i.index_id WHERE i.object_id=OBJECT_ID(N'masters.tbl_Org_Unit_Manager') AND i.name=N'UX_Org_Unit_Manager_One_Head' AND ep.name=N'IdentityLinkOwned')
  DROP INDEX IF EXISTS UX_Org_Unit_Manager_One_Head ON masters.tbl_Org_Unit_Manager;
IF EXISTS (SELECT 1 FROM sys.extended_properties ep JOIN sys.indexes i ON ep.class=7 AND ep.major_id=i.object_id AND ep.minor_id=i.index_id WHERE i.object_id=OBJECT_ID(N'auth.tbl_Users') AND i.name=N'UX_Users_Ad_Object' AND ep.name=N'IdentityLinkOwned')
  DROP INDEX IF EXISTS UX_Users_Ad_Object ON auth.tbl_Users;
IF EXISTS (SELECT 1 FROM sys.extended_properties ep JOIN sys.indexes i ON ep.class=7 AND ep.major_id=i.object_id AND ep.minor_id=i.index_id WHERE i.object_id=OBJECT_ID(N'auth.tbl_Users') AND i.name=N'UX_Users_Email' AND ep.name=N'IdentityLinkOwned')
  DROP INDEX IF EXISTS UX_Users_Email ON auth.tbl_Users;
IF EXISTS (SELECT 1 FROM sys.extended_properties ep JOIN sys.indexes i ON ep.class=7 AND ep.major_id=i.object_id AND ep.minor_id=i.index_id WHERE i.object_id=OBJECT_ID(N'auth.tbl_Users') AND i.name=N'UX_Users_Username' AND ep.name=N'IdentityLinkOwned')
  DROP INDEX IF EXISTS UX_Users_Username ON auth.tbl_Users;
IF EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'auth.CK_Users_Identity') AND minor_id=0 AND name=N'IdentityLinkOwned')
  ALTER TABLE auth.tbl_Users DROP CONSTRAINT IF EXISTS CK_Users_Identity;
IF EXISTS (SELECT 1 FROM sys.extended_properties ep JOIN sys.indexes i ON ep.class=7 AND ep.major_id=i.object_id AND ep.minor_id=i.index_id WHERE i.object_id=OBJECT_ID(N'auth.tbl_Users') AND i.name=N'UX_Users_Linked_Employee' AND ep.name=N'IdentityLinkOwned')
  DROP INDEX IF EXISTS UX_Users_Linked_Employee ON auth.tbl_Users;
IF EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID(N'auth.FK_Users_Linked_Employee') AND minor_id=0 AND name=N'IdentityLinkOwned')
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