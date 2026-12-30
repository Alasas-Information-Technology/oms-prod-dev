/* =====================================================================
   qa-05-e2e-purge-v5.sql                                  30 Dec 2026
   The test-data purge, version 5: qa.usp_E2E_Purge (replaces 01 to 04).
   Only change from version 4: four more roots for the email studio
   (mail-01-studio.sql): mail templates, layouts and senders whose code or
   name starts ZZ_E2E, and broadcasts whose title starts ZZ_E2E. Their
   variants, versions, messages and outbox rows go with them. Run after
   mail-01-studio.sql (on a database without the mail schema the four
   roots are simply skipped).
   Version 4 notes follow.
   Changes from version 3 (after F1's teardown was refused on 22 Dec):
     - Foreign keys over several columns are followed, checked and used
       to order the deletes (new qa.fn_E2E_FkJoin). Version 3 skipped
       them, so it deleted employee.tbl_Employee_Version before
       tbl_Employee_Version_Change and failed with error 547.
     - Intake rows that only refer to a real employee (a test entry
       linked to an existing employee, its import result) no longer
       block: deleting them changes nothing on that employee. Test rows
       elsewhere that point at a real employee or request still block.
   Run after intake-01-tables.sql. Only change from version 2: intake
   rounds named ZZ_E2E... are test data (a seventh root); their vendor
   links, submissions, files and events go with them.

   What changed from file 01 (after the 21 Dec REPORT was Blocked):
     - Tables whose primary key has several columns are handled (the key
       is built by the new qa.fn_E2E_PkExpr). grade.tbl_Grade_Family rows
       of ZZ_ job families can now be removed.
     - Candidate files uploaded by a ZZ_E2E user are test data (a sixth
       root). They hang above the candidate, not below it, so file 01
       never reached them: 133 rows on 21 Dec, all uploaded by test users,
       none with its bytes on disk.
   Everything else, including every safety rule, is as in file 01.

   Why: end-to-end tests create users, units, employees and vendors
   through the real APIs, but the back end can't delete users (405), so
   test data stayed behind (4 ZZ vendors on 18 Dec). Decision 18 Dec:
   one dev-only purge, called by a test-only back-end endpoint (IB4).

   What counts as test data (the "roots"):
     auth.tbl_Users              Username starting ZZ_E2E
     employee.tbl_Employee       employee_code starting ZZ_E2E
     masters.tbl_Org_Unit        org_code starting ZZ_E2E
     vendor.tbl_Vendors          code starting ZZ
     requisition.tbl_Requisitions requisition_no starting ZZ, or raised in a
                                 ZZ_E2E unit (as file kscr-int-03)
     masters.tbl_Job_Family      job_family_id starting ZZ_
     sourcing.tbl_Candidate_Files uploaded by a ZZ_E2E user
     intake.tbl_Round            name starting ZZ_E2E
     mail.tbl_Template           code starting ZZ_E2E
     mail.tbl_Layout             code starting ZZ_E2E
     mail.tbl_Sender             name starting ZZ_E2E
     mail.tbl_Broadcast          title starting ZZ_E2E
   plus every row that hangs off them through a foreign key (their roles,
   sessions, credentials, history, documents, invitations, ...).
   A foreign key into auth.tbl_Users from a column other than user_id
   (created_by, reviewed_by, invited_by, ...) only names who did
   something; it is not followed.

   Safety:
     - Runs only on DIEZ-BUILD-DB (error 56901).
     - REPORT changes nothing. DELETE refuses (56903) if a real row would
       go (a user, employee, unit, vendor, request or family without the
       test marker), if a real row still points at test data, or if a test
       row points at a real request or a real employee.
     - One transaction. Delete-protection triggers on the tables it
       deletes from are switched off inside it and back on before COMMIT;
       on any error everything rolls back, triggers included.
     - Counts only in its output: no names, emails or numbers.

   How to run this file: the whole file, in one go. It uses GO (a
   procedure must start its own batch). It creates or replaces the
   procedure, then runs it once in REPORT mode.
   To delete by hand:  EXEC qa.usp_E2E_Purge @mode = 'DELETE';

   Errors: 56901 wrong database, 56902 wrong mode, 56903 linked to real
   data, 56904 could not remove everything, 56905 a check failed before
   COMMIT, 56906 a root table has no primary key.
   ===================================================================== */
SET NOCOUNT ON;

IF DB_NAME() NOT IN (N'DIEZ-BUILD-DB')
    THROW 56901, N'This file runs only on DIEZ-BUILD-DB. Nothing was changed.', 1;

IF SCHEMA_ID(N'qa') IS NULL
    EXEC (N'CREATE SCHEMA qa AUTHORIZATION dbo');
GO

CREATE OR ALTER FUNCTION qa.fn_E2E_PkExpr (@obj INT, @alias SYSNAME)
RETURNS NVARCHAR(MAX)
AS
BEGIN
    /* The text of a table's primary key as one string, for the purge's
       dynamic SQL: CONVERT(NVARCHAR(400), a.[col]) for one column, or
       CONCAT(CONVERT(..), N'|', CONVERT(..)) for several. NULL if the table
       has no primary key. @alias NULL means no table prefix. */
    DECLARE @n INT, @x NVARCHAR(MAX);
    SELECT @n = COUNT(*),
           @x = STRING_AGG(CAST(N'CONVERT(NVARCHAR(400), '
                    + CASE WHEN @alias IS NULL THEN N'' ELSE @alias + N'.' END
                    + QUOTENAME(c.name) + N')' AS NVARCHAR(MAX)), N', N''|'', ')
                WITHIN GROUP (ORDER BY ic.key_ordinal)
    FROM sys.indexes i
    JOIN sys.index_columns ic ON ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.key_ordinal > 0
    JOIN sys.columns c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
    WHERE i.object_id = @obj AND i.is_primary_key = 1;

    IF @n = 0 RETURN NULL;
    IF @n = 1 RETURN @x;
    RETURN N'CONCAT(' + @x + N')';
END
GO

CREATE OR ALTER FUNCTION qa.fn_E2E_FkJoin (@fk INT, @child SYSNAME, @parent SYSNAME)
RETURNS NVARCHAR(MAX)
AS
BEGIN
    /* The join condition of a foreign key over all its columns:
       c.[a] = p.[x] AND c.[b] = p.[y]. One column or several. */
    RETURN (SELECT STRING_AGG(CAST(@child + N'.' + QUOTENAME(cc.name) + N' = ' + @parent + N'.' + QUOTENAME(pc.name) AS NVARCHAR(MAX)), N' AND ')
                   WITHIN GROUP (ORDER BY fkc.constraint_column_id)
            FROM sys.foreign_key_columns fkc
            JOIN sys.columns cc ON cc.object_id = fkc.parent_object_id AND cc.column_id = fkc.parent_column_id
            JOIN sys.columns pc ON pc.object_id = fkc.referenced_object_id AND pc.column_id = fkc.referenced_column_id
            WHERE fkc.constraint_object_id = @fk);
END
GO

CREATE OR ALTER PROCEDURE qa.usp_E2E_Purge
    @mode VARCHAR(10) = 'REPORT'
WITH EXECUTE AS OWNER
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    IF DB_NAME() NOT IN (N'DIEZ-BUILD-DB')
        THROW 56901, N'qa.usp_E2E_Purge runs only on DIEZ-BUILD-DB. Nothing was changed.', 1;
    IF @mode IS NULL OR @mode NOT IN ('REPORT', 'DELETE')
        THROW 56902, N'@mode must be REPORT or DELETE. Nothing was changed.', 1;

    DECLARE @sql NVARCHAR(MAX), @n INT, @r INT, @added INT, @removed INT, @pass INT,
            @o INT, @m NVARCHAR(400), @pkc SYSNAME,
            @co INT, @cc SYSNAME, @po INT, @pc SYSNAME, @cpk SYSNAME, @ppk SYSNAME,
            @fkname SYSNAME, @actor BIT, @ondel TINYINT, @multi BIT, @fk INT,
            @tbl NVARCHAR(300), @trg NVARCHAR(300), @trgname SYSNAME, @notref NVARCHAR(MAX),
            @msg NVARCHAR(2000);

    /* -------------------------------------------------------------
       1. What counts as test data
       ------------------------------------------------------------- */
    DECLARE @roots TABLE (obj_id INT PRIMARY KEY, marker NVARCHAR(400) NOT NULL);
    INSERT INTO @roots (obj_id, marker)
    SELECT OBJECT_ID(v.name, N'U'), v.marker
    FROM (VALUES
        (N'auth.tbl_Users',               N'Username LIKE N''ZZ[_]E2E%'''),
        (N'employee.tbl_Employee',        N'employee_code LIKE N''ZZ[_]E2E%'''),
        (N'masters.tbl_Org_Unit',         N'org_code LIKE ''ZZ[_]E2E%'''),
        (N'vendor.tbl_Vendors',           N'code LIKE ''ZZ%'''),
        (N'requisition.tbl_Requisitions', N'(requisition_no LIKE ''ZZ%'' OR org_unit_id IN (SELECT ou.org_unit_id FROM masters.tbl_Org_Unit ou WHERE ou.org_code LIKE ''ZZ[_]E2E%''))'),
        (N'masters.tbl_Job_Family',       N'job_family_id LIKE ''ZZ[_]%'''),
        (N'sourcing.tbl_Candidate_Files', N'uploaded_by_user_id IN (SELECT zu.user_id FROM auth.tbl_Users zu WHERE zu.Username LIKE N''ZZ[_]E2E%'')'),
        (N'intake.tbl_Round',             N'name LIKE N''ZZ[_]E2E%'''),
        (N'mail.tbl_Template',            N'code LIKE ''ZZ[_]E2E%'''),
        (N'mail.tbl_Layout',              N'code LIKE ''ZZ[_]E2E%'''),
        (N'mail.tbl_Sender',              N'name LIKE N''ZZ[_]E2E%'''),
        (N'mail.tbl_Broadcast',           N'title LIKE N''ZZ[_]E2E%''')
    ) v(name, marker)
    WHERE OBJECT_ID(v.name, N'U') IS NOT NULL;

    /* tables with a primary key (one column or several; qa.fn_E2E_PkExpr builds the key) */
    CREATE TABLE #Pk (obj_id INT PRIMARY KEY, pk_col SYSNAME COLLATE DATABASE_DEFAULT NOT NULL);
    INSERT INTO #Pk (obj_id, pk_col)
    SELECT DISTINCT i.object_id, N'pk'
    FROM sys.indexes i
    JOIN sys.tables t ON t.object_id = i.object_id
    WHERE i.is_primary_key = 1;

    IF EXISTS (SELECT 1 FROM @roots r WHERE NOT EXISTS (SELECT 1 FROM #Pk p WHERE p.obj_id = r.obj_id))
        THROW 56906, N'A root table has no primary key. Nothing was changed.', 1;

    /* every enabled foreign key, first column; multi-column keys flagged */
    CREATE TABLE #Fk (
        fk_id      INT PRIMARY KEY,
        fk_name    SYSNAME COLLATE DATABASE_DEFAULT NOT NULL,
        child_obj  INT NOT NULL,
        child_col  SYSNAME COLLATE DATABASE_DEFAULT NOT NULL,
        parent_obj INT NOT NULL,
        parent_col SYSNAME COLLATE DATABASE_DEFAULT NOT NULL,
        on_delete  TINYINT NOT NULL,      -- 0 no action, 1 cascade, 2 set null, 3 set default
        is_actor   BIT NOT NULL,          -- names who did something; not followed
        multi_col  BIT NOT NULL);
    INSERT INTO #Fk
    SELECT fk.object_id, fk.name, fk.parent_object_id, cc.name, fk.referenced_object_id, pc.name,
           fk.delete_referential_action,
           CASE WHEN fk.referenced_object_id = OBJECT_ID(N'auth.tbl_Users')
                 AND REPLACE(cc.name, N'_', N'') <> N'userid' THEN 1 ELSE 0 END,
           CASE WHEN (SELECT COUNT(*) FROM sys.foreign_key_columns x WHERE x.constraint_object_id = fk.object_id) > 1
                THEN 1 ELSE 0 END
    FROM sys.foreign_keys fk
    JOIN sys.foreign_key_columns fkc ON fkc.constraint_object_id = fk.object_id AND fkc.constraint_column_id = 1
    JOIN sys.columns cc ON cc.object_id = fkc.parent_object_id AND cc.column_id = fkc.parent_column_id
    JOIN sys.columns pc ON pc.object_id = fkc.referenced_object_id AND pc.column_id = fkc.referenced_column_id
    WHERE fk.is_disabled = 0;

    /* -------------------------------------------------------------
       2. The rows to remove: roots, then everything hanging off them
       ------------------------------------------------------------- */
    CREATE TABLE #Del (obj_id INT NOT NULL, pk NVARCHAR(400) COLLATE DATABASE_DEFAULT NOT NULL, PRIMARY KEY (obj_id, pk));

    DECLARE c_root CURSOR LOCAL FAST_FORWARD FOR
        SELECT r.obj_id, r.marker, p.pk_col FROM @roots r JOIN #Pk p ON p.obj_id = r.obj_id;
    OPEN c_root;
    FETCH NEXT FROM c_root INTO @o, @m, @pkc;
    WHILE @@FETCH_STATUS = 0
    BEGIN
        SET @sql = CAST(N'' AS NVARCHAR(MAX))
                 + N'INSERT INTO #Del (obj_id, pk) SELECT DISTINCT @o, ' + qa.fn_E2E_PkExpr(@o, NULL) + N' '
                 + N'FROM ' + QUOTENAME(OBJECT_SCHEMA_NAME(@o)) + N'.' + QUOTENAME(OBJECT_NAME(@o))
                 + N' WHERE ' + @m + N';';
        EXEC sp_executesql @sql, N'@o INT', @o = @o;
        FETCH NEXT FROM c_root INTO @o, @m, @pkc;
    END
    CLOSE c_root; DEALLOCATE c_root;

    SET @pass = 0;
    WHILE @pass < 60
    BEGIN
        SET @pass += 1;
        SET @added = 0;

        DECLARE c_walk CURSOR LOCAL FAST_FORWARD FOR
            SELECT f.fk_id, f.child_obj, f.child_col, f.parent_obj, f.parent_col, cp.pk_col, pp.pk_col
            FROM #Fk f
            JOIN #Pk cp ON cp.obj_id = f.child_obj
            JOIN #Pk pp ON pp.obj_id = f.parent_obj
            WHERE f.is_actor = 0 AND f.on_delete IN (0, 1)
              AND EXISTS (SELECT 1 FROM #Del d WHERE d.obj_id = f.parent_obj);
        OPEN c_walk;
        FETCH NEXT FROM c_walk INTO @fk, @co, @cc, @po, @pc, @cpk, @ppk;
        WHILE @@FETCH_STATUS = 0
        BEGIN
            SET @sql = CAST(N'' AS NVARCHAR(MAX))
                     + N'INSERT INTO #Del (obj_id, pk) SELECT DISTINCT @co, ' + qa.fn_E2E_PkExpr(@co, N'c') + N' '
                     + N'FROM ' + QUOTENAME(OBJECT_SCHEMA_NAME(@co)) + N'.' + QUOTENAME(OBJECT_NAME(@co)) + N' c '
                     + N'JOIN ' + QUOTENAME(OBJECT_SCHEMA_NAME(@po)) + N'.' + QUOTENAME(OBJECT_NAME(@po)) + N' p '
                     + N'ON ' + qa.fn_E2E_FkJoin(@fk, N'c', N'p') + N' '
                     + N'JOIN #Del d ON d.obj_id = @po AND d.pk = ' + qa.fn_E2E_PkExpr(@po, N'p') + N' '
                     + N'WHERE NOT EXISTS (SELECT 1 FROM #Del x WHERE x.obj_id = @co AND x.pk = ' + qa.fn_E2E_PkExpr(@co, N'c') + N'); '
                     + N'SET @r = @@ROWCOUNT;';
            EXEC sp_executesql @sql, N'@co INT, @po INT, @r INT OUTPUT', @co = @co, @po = @po, @r = @r OUTPUT;
            SET @added += @r;
            FETCH NEXT FROM c_walk INTO @fk, @co, @cc, @po, @pc, @cpk, @ppk;
        END
        CLOSE c_walk; DEALLOCATE c_walk;

        IF @added = 0 BREAK;
    END

    /* -------------------------------------------------------------
       3. Checks: real rows caught, and real rows pointing at test data
       ------------------------------------------------------------- */
    CREATE TABLE #Real (tbl NVARCHAR(300) COLLATE DATABASE_DEFAULT NOT NULL, real_rows INT NOT NULL);

    DECLARE c_real CURSOR LOCAL FAST_FORWARD FOR
        SELECT r.obj_id, r.marker, p.pk_col FROM @roots r JOIN #Pk p ON p.obj_id = r.obj_id;
    OPEN c_real;
    FETCH NEXT FROM c_real INTO @o, @m, @pkc;
    WHILE @@FETCH_STATUS = 0
    BEGIN
        SET @sql = CAST(N'' AS NVARCHAR(MAX))
                 + N'SELECT @n = COUNT(*) FROM ' + QUOTENAME(OBJECT_SCHEMA_NAME(@o)) + N'.' + QUOTENAME(OBJECT_NAME(@o)) + N' '
                 + N'WHERE EXISTS (SELECT 1 FROM #Del d WHERE d.obj_id = @o AND d.pk = ' + qa.fn_E2E_PkExpr(@o, NULL) + N') '
                 + N'AND NOT ' + @m + N';';
        EXEC sp_executesql @sql, N'@o INT, @n INT OUTPUT', @o = @o, @n = @n OUTPUT;
        IF @n > 0 INSERT INTO #Real (tbl, real_rows) VALUES (OBJECT_SCHEMA_NAME(@o) + N'.' + OBJECT_NAME(@o), @n);
        FETCH NEXT FROM c_real INTO @o, @m, @pkc;
    END
    CLOSE c_real; DEALLOCATE c_real;

    CREATE TABLE #Blk (
        fk_name   SYSNAME COLLATE DATABASE_DEFAULT NOT NULL,
        child_tbl NVARCHAR(300) COLLATE DATABASE_DEFAULT NOT NULL,
        child_col SYSNAME COLLATE DATABASE_DEFAULT NOT NULL,
        parent_tbl NVARCHAR(300) COLLATE DATABASE_DEFAULT NOT NULL,
        rows_found INT NULL,
        blocking  BIT NOT NULL,
        why       NVARCHAR(400) COLLATE DATABASE_DEFAULT NOT NULL);

    DECLARE c_blk CURSOR LOCAL FAST_FORWARD FOR
        SELECT f.fk_id, f.fk_name, f.child_obj, f.child_col, f.parent_obj, f.parent_col, cp.pk_col, pp.pk_col, f.is_actor, f.on_delete, f.multi_col
        FROM #Fk f
        JOIN #Pk pp ON pp.obj_id = f.parent_obj
        LEFT JOIN #Pk cp ON cp.obj_id = f.child_obj
        WHERE EXISTS (SELECT 1 FROM #Del d WHERE d.obj_id = f.parent_obj);
    OPEN c_blk;
    FETCH NEXT FROM c_blk INTO @fk, @fkname, @co, @cc, @po, @pc, @cpk, @ppk, @actor, @ondel, @multi;
    WHILE @@FETCH_STATUS = 0
    BEGIN
        BEGIN
            SET @sql = CAST(N'' AS NVARCHAR(MAX))
                     + N'SELECT @n = COUNT(*) FROM ' + QUOTENAME(OBJECT_SCHEMA_NAME(@co)) + N'.' + QUOTENAME(OBJECT_NAME(@co)) + N' c '
                     + N'JOIN ' + QUOTENAME(OBJECT_SCHEMA_NAME(@po)) + N'.' + QUOTENAME(OBJECT_NAME(@po)) + N' p '
                     + N'ON ' + qa.fn_E2E_FkJoin(@fk, N'c', N'p') + N' '
                     + N'JOIN #Del d ON d.obj_id = @po AND d.pk = ' + qa.fn_E2E_PkExpr(@po, N'p') + N''
                     + CASE WHEN @cpk IS NULL THEN N';'
                            ELSE N' WHERE NOT EXISTS (SELECT 1 FROM #Del x WHERE x.obj_id = @co AND x.pk = ' + qa.fn_E2E_PkExpr(@co, N'c') + N');' END;
            EXEC sp_executesql @sql, N'@co INT, @po INT, @n INT OUTPUT', @co = @co, @po = @po, @n = @n OUTPUT;
            IF @n > 0
                INSERT INTO #Blk VALUES (@fkname, OBJECT_SCHEMA_NAME(@co) + N'.' + OBJECT_NAME(@co), @cc,
                                         OBJECT_SCHEMA_NAME(@po) + N'.' + OBJECT_NAME(@po), @n,
                                         CASE WHEN @ondel IN (1, 2, 3) THEN 0 ELSE 1 END,
                                         CASE WHEN @ondel = 1 THEN N'removed by the database with its parent (ON DELETE CASCADE)'
                                              WHEN @ondel IN (2, 3) THEN N'will be emptied by the database (ON DELETE SET NULL or DEFAULT)'
                                              WHEN @cpk IS NULL THEN N'table has no primary key: rows can''t be listed for removal'
                                              WHEN @actor = 1 THEN N'a real row names a test user (who did it)'
                                              ELSE N'a real row uses test data' END);
        END
        FETCH NEXT FROM c_blk INTO @fk, @fkname, @co, @cc, @po, @pc, @cpk, @ppk, @actor, @ondel, @multi;
    END
    CLOSE c_blk; DEALLOCATE c_blk;

    /* test rows that point at a real request or a real employee: the test touched real work */
    DECLARE c_touch CURSOR LOCAL FAST_FORWARD FOR
        SELECT f.fk_id, f.fk_name, f.child_obj, f.child_col, f.parent_obj, f.parent_col, cp.pk_col, pp.pk_col
        FROM #Fk f
        JOIN #Pk cp ON cp.obj_id = f.child_obj
        JOIN #Pk pp ON pp.obj_id = f.parent_obj
        WHERE f.is_actor = 0
          AND OBJECT_SCHEMA_NAME(f.child_obj) <> N'intake'
          AND f.parent_obj IN (OBJECT_ID(N'requisition.tbl_Requisitions'), OBJECT_ID(N'employee.tbl_Employee'))
          AND EXISTS (SELECT 1 FROM #Del d WHERE d.obj_id = f.child_obj);
    OPEN c_touch;
    FETCH NEXT FROM c_touch INTO @fk, @fkname, @co, @cc, @po, @pc, @cpk, @ppk;
    WHILE @@FETCH_STATUS = 0
    BEGIN
        SET @sql = CAST(N'' AS NVARCHAR(MAX))
                 + N'SELECT @n = COUNT(*) FROM ' + QUOTENAME(OBJECT_SCHEMA_NAME(@co)) + N'.' + QUOTENAME(OBJECT_NAME(@co)) + N' c '
                 + N'JOIN #Del d ON d.obj_id = @co AND d.pk = ' + qa.fn_E2E_PkExpr(@co, N'c') + N' '
                 + N'JOIN ' + QUOTENAME(OBJECT_SCHEMA_NAME(@po)) + N'.' + QUOTENAME(OBJECT_NAME(@po)) + N' p '
                 + N'ON ' + qa.fn_E2E_FkJoin(@fk, N'c', N'p') + N' '
                 + N'WHERE NOT EXISTS (SELECT 1 FROM #Del x WHERE x.obj_id = @po AND x.pk = ' + qa.fn_E2E_PkExpr(@po, N'p') + N');';
        EXEC sp_executesql @sql, N'@co INT, @po INT, @n INT OUTPUT', @co = @co, @po = @po, @n = @n OUTPUT;
        IF @n > 0
            INSERT INTO #Blk VALUES (@fkname, OBJECT_SCHEMA_NAME(@co) + N'.' + OBJECT_NAME(@co), @cc,
                                     OBJECT_SCHEMA_NAME(@po) + N'.' + OBJECT_NAME(@po), @n, 1,
                                     N'a test row points at a real ' + CASE WHEN @po = OBJECT_ID(N'employee.tbl_Employee') THEN N'employee' ELSE N'request' END);
        FETCH NEXT FROM c_touch INTO @fk, @fkname, @co, @cc, @po, @pc, @cpk, @ppk;
    END
    CLOSE c_touch; DEALLOCATE c_touch;

    /* delete-protection triggers on the tables it deletes from */
    DECLARE @trgs TABLE (trg NVARCHAR(300), trg_name SYSNAME, tbl NVARCHAR(300));
    INSERT INTO @trgs (trg, trg_name, tbl)
    SELECT DISTINCT QUOTENAME(OBJECT_SCHEMA_NAME(tr.object_id)) + N'.' + QUOTENAME(tr.name), tr.name,
           QUOTENAME(OBJECT_SCHEMA_NAME(tr.parent_id)) + N'.' + QUOTENAME(OBJECT_NAME(tr.parent_id))
    FROM sys.triggers tr
    JOIN sys.trigger_events te ON te.object_id = tr.object_id AND te.type_desc = N'DELETE'
    WHERE tr.parent_class = 1 AND tr.is_disabled = 0
      AND tr.parent_id IN (SELECT DISTINCT obj_id FROM #Del);

    /* -------------------------------------------------------------
       4. Report (both modes)
       ------------------------------------------------------------- */
    SELECT @mode AS mode,
           (SELECT COUNT(*) FROM #Del) AS rows_found,
           (SELECT COUNT(DISTINCT obj_id) FROM #Del) AS tables,
           (SELECT COUNT(*) FROM #Real) AS tables_with_real_rows_caught,
           (SELECT COUNT(*) FROM #Blk WHERE blocking = 1) AS blocking_links,
           CASE WHEN NOT EXISTS (SELECT 1 FROM #Del) THEN N'No test data found'
                WHEN EXISTS (SELECT 1 FROM #Real) OR EXISTS (SELECT 1 FROM #Blk WHERE blocking = 1)
                     THEN N'Blocked: test data is linked to real data (see the grids)'
                ELSE N'Ready: everything found is test data' END AS status;

    SELECT OBJECT_SCHEMA_NAME(obj_id) + N'.' + OBJECT_NAME(obj_id) AS table_name, COUNT(*) AS rows_to_remove
    FROM #Del GROUP BY obj_id ORDER BY table_name;

    SELECT tbl AS real_rows_caught_in, real_rows FROM #Real ORDER BY tbl;

    SELECT fk_name, child_tbl, child_col, parent_tbl, rows_found, blocking, why
    FROM #Blk ORDER BY blocking DESC, child_tbl, child_col;

    SELECT trg AS trigger_switched_off_during_delete, tbl AS on_table FROM @trgs ORDER BY tbl;

    IF @mode = 'REPORT' OR NOT EXISTS (SELECT 1 FROM #Del)
        RETURN;

    IF EXISTS (SELECT 1 FROM #Real) OR EXISTS (SELECT 1 FROM #Blk WHERE blocking = 1)
        THROW 56903, N'Test data is linked to real data (see the grids). Nothing was changed.', 1;

    /* -------------------------------------------------------------
       5. Delete
       ------------------------------------------------------------- */
    CREATE TABLE #Done (obj_id INT PRIMARY KEY, rows_removed INT NOT NULL);
    CREATE TABLE #Gone (pk NVARCHAR(400) COLLATE DATABASE_DEFAULT NOT NULL);

    BEGIN TRAN;

    DECLARE c_off CURSOR LOCAL FAST_FORWARD FOR SELECT trg_name, tbl FROM @trgs;
    OPEN c_off;
    FETCH NEXT FROM c_off INTO @trgname, @tbl;
    WHILE @@FETCH_STATUS = 0
    BEGIN
        SET @sql = N'ALTER TABLE ' + @tbl + N' DISABLE TRIGGER ' + QUOTENAME(@trgname) + N';';
        EXEC (@sql);
        FETCH NEXT FROM c_off INTO @trgname, @tbl;
    END
    CLOSE c_off; DEALLOCATE c_off;

    SET @pass = 0;
    WHILE EXISTS (SELECT 1 FROM #Del) AND @pass < 200
    BEGIN
        SET @pass += 1;
        SET @removed = 0;

        DECLARE c_del CURSOR LOCAL FAST_FORWARD FOR
            SELECT DISTINCT d.obj_id, p.pk_col FROM #Del d JOIN #Pk p ON p.obj_id = d.obj_id;
        OPEN c_del;
        FETCH NEXT FROM c_del INTO @o, @pkc;
        WHILE @@FETCH_STATUS = 0
        BEGIN
            /* only rows nothing else still points at (children first, trees leaf first) */
            SELECT @notref = ISNULL(STRING_AGG(CAST(
                   N' AND NOT EXISTS (SELECT 1 FROM ' + QUOTENAME(OBJECT_SCHEMA_NAME(f.child_obj)) + N'.' + QUOTENAME(OBJECT_NAME(f.child_obj))
                 + N' r WHERE ' + qa.fn_E2E_FkJoin(f.fk_id, N'r', N't')
                 + CASE WHEN f.child_obj = @o THEN N' AND ' + qa.fn_E2E_PkExpr(@o, N'r') + N' <> ' + qa.fn_E2E_PkExpr(@o, N't') ELSE N'' END
                 + N')' AS NVARCHAR(MAX)), N''), N'')
            FROM #Fk f
            WHERE f.parent_obj = @o AND f.on_delete IN (0, 1);

            TRUNCATE TABLE #Gone;
            SET @sql = CAST(N'' AS NVARCHAR(MAX))
                     + N'DELETE t OUTPUT ' + qa.fn_E2E_PkExpr(@o, N'deleted') + N' INTO #Gone (pk) '
                     + N'FROM ' + QUOTENAME(OBJECT_SCHEMA_NAME(@o)) + N'.' + QUOTENAME(OBJECT_NAME(@o)) + N' t '
                     + N'WHERE EXISTS (SELECT 1 FROM #Del d WHERE d.obj_id = @o AND d.pk = ' + qa.fn_E2E_PkExpr(@o, N't') + N')'
                     + @notref + N'; SET @r = @@ROWCOUNT;';
            EXEC sp_executesql @sql, N'@o INT, @r INT OUTPUT', @o = @o, @r = @r OUTPUT;

            IF @r > 0
            BEGIN
                DELETE d FROM #Del d JOIN #Gone g ON g.pk = d.pk WHERE d.obj_id = @o;
                MERGE #Done AS x USING (SELECT @o AS obj_id, @r AS n) AS s ON x.obj_id = s.obj_id
                WHEN MATCHED THEN UPDATE SET rows_removed = x.rows_removed + s.n
                WHEN NOT MATCHED THEN INSERT (obj_id, rows_removed) VALUES (s.obj_id, s.n);
                SET @removed += @r;
            END
            FETCH NEXT FROM c_del INTO @o, @pkc;
        END
        CLOSE c_del; DEALLOCATE c_del;

        IF @removed = 0 BREAK;
    END

    IF EXISTS (SELECT 1 FROM #Del)
    BEGIN
        SELECT OBJECT_SCHEMA_NAME(obj_id) + N'.' + OBJECT_NAME(obj_id) AS could_not_remove_from, COUNT(*) AS rows_left
        FROM #Del GROUP BY obj_id;
        THROW 56904, N'Some test rows could not be removed (circular links). Everything was rolled back.', 1;
    END

    DECLARE c_on CURSOR LOCAL FAST_FORWARD FOR SELECT trg_name, tbl FROM @trgs;
    OPEN c_on;
    FETCH NEXT FROM c_on INTO @trgname, @tbl;
    WHILE @@FETCH_STATUS = 0
    BEGIN
        SET @sql = N'ALTER TABLE ' + @tbl + N' ENABLE TRIGGER ' + QUOTENAME(@trgname) + N';';
        EXEC (@sql);
        FETCH NEXT FROM c_on INTO @trgname, @tbl;
    END
    CLOSE c_on; DEALLOCATE c_on;

    /* checks before COMMIT: no marked root rows left, every trigger back on */
    SET @msg = NULL;
    DECLARE c_chk CURSOR LOCAL FAST_FORWARD FOR SELECT obj_id, marker FROM @roots;
    OPEN c_chk;
    FETCH NEXT FROM c_chk INTO @o, @m;
    WHILE @@FETCH_STATUS = 0
    BEGIN
        SET @sql = CAST(N'' AS NVARCHAR(MAX)) + N'SELECT @n = COUNT(*) FROM '
                 + QUOTENAME(OBJECT_SCHEMA_NAME(@o)) + N'.' + QUOTENAME(OBJECT_NAME(@o)) + N' WHERE ' + @m + N';';
        EXEC sp_executesql @sql, N'@n INT OUTPUT', @n = @n OUTPUT;
        IF @n > 0 SET @msg = N'test rows are still in ' + OBJECT_SCHEMA_NAME(@o) + N'.' + OBJECT_NAME(@o);
        FETCH NEXT FROM c_chk INTO @o, @m;
    END
    CLOSE c_chk; DEALLOCATE c_chk;

    IF @msg IS NULL AND EXISTS (SELECT 1 FROM @trgs t JOIN sys.triggers s ON s.object_id = OBJECT_ID(t.trg, N'TR') WHERE s.is_disabled = 1)
        SET @msg = N'a protection trigger is still switched off';

    IF @msg IS NOT NULL
    BEGIN
        SET @msg = N'Check failed before COMMIT: ' + @msg + N'. Everything was rolled back.';
        THROW 56905, @msg, 1;
    END

    COMMIT TRAN;

    SELECT OBJECT_SCHEMA_NAME(obj_id) + N'.' + OBJECT_NAME(obj_id) AS table_name, rows_removed
    FROM #Done ORDER BY table_name;
END
GO

/* Run once now, REPORT only: shows the test data in the database today. */
EXEC qa.usp_E2E_Purge @mode = 'REPORT';
