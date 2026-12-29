/* =====================================================================
   festival-01-themes.sql                                 25 Dec 2026
   Festival themes (FESTIVAL-THEMES-25-DEC.md).

   What it does:
     1. masters.tbl_Festival_Theme: one row per festival, with its dates,
        switches and greeting (English and Arabic). Who and when are kept
        (updated_by, updated_at); changes are also written to the business
        audit log by the app.
     2. Seeds seven festivals. Christmas and New Year are switched ON only
        on DIEZ-BUILD-DB; on any other database every festival starts OFF,
        so running this on production shows nothing until an admin
        switches a festival on.
        Fixed-date festivals repeat every year. Lunar ones (Ramadan, the
        two Eids, Diwali) have no dates: an admin enters them each year.
     3. Permission FESTIVAL_THEME_MANAGE, granted to SUPER_ADMIN.
     A festival may set its own primary colour (primary_color, #RRGGBB).
     Christmas: #E95E5E. The app checks contrast before saving one.

   Rules: preflight; one transaction with XACT_ABORT; idempotent (existing
   rows are never overwritten); checks before COMMIT. Run the whole file.
   No GO. Errors: 57501 preflight, 57502 check before COMMIT.
   ===================================================================== */
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF OBJECT_ID(N'auth.tbl_Users', N'U') IS NULL OR OBJECT_ID(N'masters.tbl_Permissions', N'U') IS NULL
   OR OBJECT_ID(N'masters.tbl_Role_Permissions', N'U') IS NULL OR OBJECT_ID(N'masters.tbl_Roles', N'U') IS NULL
    THROW 57501, N'A needed table is missing. Nothing was changed.', 1;

DECLARE @dev BIT = CASE WHEN DB_NAME() = N'DIEZ-BUILD-DB' THEN 1 ELSE 0 END;

BEGIN TRAN;

/* 1. Table */
IF OBJECT_ID(N'masters.tbl_Festival_Theme', N'U') IS NULL
    EXEC (N'CREATE TABLE masters.tbl_Festival_Theme (
        festival_code   VARCHAR(30)      NOT NULL CONSTRAINT PK_FestTheme PRIMARY KEY
                        CONSTRAINT CK_FestTheme_Code CHECK (festival_code NOT LIKE ''%[^A-Z_]%''),
        display_name    NVARCHAR(80)     NOT NULL,
        greeting_en     NVARCHAR(120)    NOT NULL,
        greeting_ar     NVARCHAR(120)    NULL,
        is_enabled      BIT              NOT NULL CONSTRAINT DF_FestTheme_Enabled DEFAULT (0),
        starts_on       DATE             NULL,
        ends_on         DATE             NULL,
        repeats_yearly  BIT              NOT NULL CONSTRAINT DF_FestTheme_Repeats DEFAULT (0),
        show_on_login   BIT              NOT NULL CONSTRAINT DF_FestTheme_Login DEFAULT (1),
        show_on_vendor  BIT              NOT NULL CONSTRAINT DF_FestTheme_Vendor DEFAULT (0),
        motion_allowed  BIT              NOT NULL CONSTRAINT DF_FestTheme_Motion DEFAULT (1),
        priority        SMALLINT         NOT NULL CONSTRAINT DF_FestTheme_Priority DEFAULT (100),
        primary_color   CHAR(7)          NULL CONSTRAINT CK_FestTheme_Color CHECK (primary_color LIKE ''#[0-9A-F][0-9A-F][0-9A-F][0-9A-F][0-9A-F][0-9A-F]''),
        created_at      DATETIME2(3)     NOT NULL CONSTRAINT DF_FestTheme_Created DEFAULT (SYSUTCDATETIME()),
        updated_at      DATETIME2(3)     NULL,
        updated_by      UNIQUEIDENTIFIER NULL CONSTRAINT FK_FestTheme_UpdatedBy REFERENCES auth.tbl_Users (user_id),
        row_ver         ROWVERSION       NOT NULL,
        CONSTRAINT CK_FestTheme_Dates CHECK ((starts_on IS NULL AND ends_on IS NULL)
                     OR (starts_on IS NOT NULL AND ends_on IS NOT NULL AND ends_on >= starts_on AND DATEDIFF(DAY, starts_on, ends_on) <= 60)),
        CONSTRAINT CK_FestTheme_EnabledNeedsDates CHECK (is_enabled = 0 OR starts_on IS NOT NULL))');

IF COL_LENGTH(N'masters.tbl_Festival_Theme', N'primary_color') IS NULL
    EXEC (N'ALTER TABLE masters.tbl_Festival_Theme ADD primary_color CHAR(7) NULL
            CONSTRAINT CK_FestTheme_Color CHECK (primary_color LIKE ''#[0-9A-F][0-9A-F][0-9A-F][0-9A-F][0-9A-F][0-9A-F]'')');

/* 2. Seed (insert only; never overwrite what an admin has set) */
IF OBJECT_ID(N'tempdb..#seed') IS NOT NULL DROP TABLE #seed;
CREATE TABLE #seed (code VARCHAR(30), name NVARCHAR(80), en NVARCHAR(120), ar NVARCHAR(120), enabled BIT,
                    s DATE NULL, e DATE NULL, rep BIT, vendor BIT, motion BIT, prio SMALLINT, color CHAR(7) NULL);
INSERT INTO #seed VALUES
 ('CHRISTMAS',     N'Christmas',                  N'Season''s greetings',  N'تهانينا بموسم الأعياد', @dev, '2026-12-18', '2026-12-30', 1, 0, 1, 50, '#E95E5E'),
 ('NEW_YEAR',      N'New Year',                   N'Happy New Year',        N'سنة جديدة سعيدة',        @dev, '2026-12-31', '2027-01-03', 1, 0, 1, 40, NULL),
 ('EID_AL_ETIHAD', N'Eid Al Etihad (UAE National Day)', N'Happy Eid Al Etihad', N'عيد اتحاد سعيد',      0,    '2027-12-01', '2027-12-03', 1, 1, 1, 10, NULL),
 ('RAMADAN',       N'Ramadan',                    N'Ramadan Kareem',        N'رمضان كريم',             0,    NULL, NULL, 0, 1, 0, 30, NULL),
 ('EID_AL_FITR',   N'Eid al-Fitr',                N'Eid Mubarak',           N'عيد مبارك',              0,    NULL, NULL, 0, 1, 1, 20, NULL),
 ('EID_AL_ADHA',   N'Eid al-Adha',                N'Eid Mubarak',           N'عيد مبارك',              0,    NULL, NULL, 0, 1, 1, 20, NULL),
 ('DIWALI',        N'Diwali',                     N'Happy Diwali',          N'ديوالي سعيد',            0,    NULL, NULL, 0, 0, 1, 60, NULL);

EXEC (N'INSERT INTO masters.tbl_Festival_Theme
          (festival_code, display_name, greeting_en, greeting_ar, is_enabled, starts_on, ends_on, repeats_yearly, show_on_vendor, motion_allowed, priority, primary_color)
        SELECT code, name, en, ar, enabled, s, e, rep, vendor, motion, prio, color FROM #seed x
        WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Festival_Theme t WHERE t.festival_code = x.code)');

/* 3. Permission */
INSERT INTO masters.tbl_Permissions (permission_code, module_name, Description, permission_class)
SELECT N'FESTIVAL_THEME_MANAGE', N'ADMIN', N'Switch festival themes on or off and set their dates', N'GLOBAL'
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Permissions WHERE permission_code = N'FESTIVAL_THEME_MANAGE');

INSERT INTO masters.tbl_Role_Permissions (role_id, permission_id)
SELECT r.role_id, p.permission_id
FROM masters.tbl_Roles r
JOIN masters.tbl_Permissions p ON p.permission_code = N'FESTIVAL_THEME_MANAGE'
WHERE r.role_code = N'SUPER_ADMIN' AND r.is_active = 1
  AND NOT EXISTS (SELECT 1 FROM masters.tbl_Role_Permissions rp WHERE rp.role_id = r.role_id AND rp.permission_id = p.permission_id);

/* V. Checks before COMMIT */
DECLARE @msg NVARCHAR(400) = NULL, @n INT;
EXEC sp_executesql N'SELECT @n = COUNT(*) FROM masters.tbl_Festival_Theme WHERE festival_code IN
                     (''CHRISTMAS'',''NEW_YEAR'',''EID_AL_ETIHAD'',''RAMADAN'',''EID_AL_FITR'',''EID_AL_ADHA'',''DIWALI'')',
                   N'@n INT OUTPUT', @n = @n OUTPUT;
IF @n <> 7 SET @msg = N'not all seven festivals are there';
ELSE IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = N'CK_FestTheme_Dates' AND is_not_trusted = 0)
    SET @msg = N'the date check is missing or not trusted';
ELSE IF COL_LENGTH(N'masters.tbl_Festival_Theme', N'primary_color') IS NULL
    SET @msg = N'the primary colour column is missing';
ELSE IF (SELECT COUNT(*) FROM masters.tbl_Permissions WHERE permission_code = N'FESTIVAL_THEME_MANAGE') <> 1
    SET @msg = N'FESTIVAL_THEME_MANAGE is missing (or there twice)';

IF @msg IS NOT NULL
BEGIN
    SET @msg = N'Check failed before COMMIT: ' + @msg + N'. Nothing was changed.';
    THROW 57502, @msg, 1;
END

COMMIT TRAN;
DROP TABLE #seed;

/* R. Report */
SELECT DB_NAME() AS database_name;
EXEC (N'SELECT priority, festival_code, display_name, is_enabled, starts_on, ends_on, repeats_yearly,
              show_on_login, show_on_vendor, motion_allowed, primary_color, greeting_en
       FROM masters.tbl_Festival_Theme ORDER BY priority, festival_code');
