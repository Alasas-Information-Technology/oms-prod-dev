/* =====================================================================
   festival-02-new-year.sql                               25 Dec 2026
   Festival themes: New Year colour, and a stored label colour
   (FESTIVAL-THEMES-25-DEC.md section 3 and FT-10, as changed 25 Dec).

   What it does:
     1. masters.tbl_Festival_Theme gets on_primary_color (#RRGGBB or
        empty): the colour of text on the festival's primary fill when
        the owner has chosen one. Empty means the app works it out.
     2. CHRISTMAS: on_primary_color = #FFFFFF (the owner chose white
        labels on #E95E5E on 25 Dec, knowing it is 3.37:1).
     3. NEW_YEAR: primary_color = #B8862B (antique gold). Its label is
        worked out by the app (#2E220B, 4.8:1).
     Rows an admin has already changed are left alone (only empty values
     are filled). updated_at is set on the rows this file changes.

   Needs festival-01-themes.sql first. Rules: preflight; one transaction
   with XACT_ABORT; idempotent; checks before COMMIT. Run the whole file.
   No GO. Errors: 57511 preflight, 57512 check before COMMIT.
   ===================================================================== */
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF OBJECT_ID(N'masters.tbl_Festival_Theme', N'U') IS NULL
    THROW 57511, N'masters.tbl_Festival_Theme is missing (run festival-01-themes.sql first). Nothing was changed.', 1;
IF COL_LENGTH(N'masters.tbl_Festival_Theme', N'primary_color') IS NULL
    THROW 57511, N'masters.tbl_Festival_Theme has no primary_color (run the current festival-01-themes.sql). Nothing was changed.', 1;

BEGIN TRAN;

IF COL_LENGTH(N'masters.tbl_Festival_Theme', N'on_primary_color') IS NULL
    EXEC (N'ALTER TABLE masters.tbl_Festival_Theme ADD on_primary_color CHAR(7) NULL
            CONSTRAINT CK_FestTheme_OnColor CHECK (on_primary_color LIKE ''#[0-9A-F][0-9A-F][0-9A-F][0-9A-F][0-9A-F][0-9A-F]'')');

EXEC (N'UPDATE masters.tbl_Festival_Theme
          SET on_primary_color = ''#FFFFFF'', updated_at = SYSUTCDATETIME()
        WHERE festival_code = ''CHRISTMAS'' AND on_primary_color IS NULL');

EXEC (N'UPDATE masters.tbl_Festival_Theme
          SET primary_color = ''#B8862B'', updated_at = SYSUTCDATETIME()
        WHERE festival_code = ''NEW_YEAR'' AND primary_color IS NULL');

/* V. Checks before COMMIT */
DECLARE @msg NVARCHAR(400) = NULL, @n INT;
IF COL_LENGTH(N'masters.tbl_Festival_Theme', N'on_primary_color') IS NULL
    SET @msg = N'the label colour column is missing';
ELSE IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = N'CK_FestTheme_OnColor' AND is_not_trusted = 0)
    SET @msg = N'the label colour check is missing or not trusted';
ELSE
BEGIN
    EXEC sp_executesql N'SELECT @n = COUNT(*) FROM masters.tbl_Festival_Theme
                         WHERE (festival_code = ''CHRISTMAS'' AND on_primary_color IS NOT NULL)
                            OR (festival_code = ''NEW_YEAR'' AND primary_color IS NOT NULL)',
                       N'@n INT OUTPUT', @n = @n OUTPUT;
    IF @n <> 2 SET @msg = N'Christmas has no label colour or New Year has no primary colour';
END

IF @msg IS NOT NULL
BEGIN
    SET @msg = N'Check failed before COMMIT: ' + @msg + N'. Nothing was changed.';
    THROW 57512, @msg, 1;
END

COMMIT TRAN;

/* R. Report */
SELECT DB_NAME() AS database_name;
EXEC (N'SELECT priority, festival_code, is_enabled, starts_on, ends_on, primary_color, on_primary_color, updated_at
       FROM masters.tbl_Festival_Theme WHERE festival_code IN (''CHRISTMAS'', ''NEW_YEAR'') ORDER BY priority');
