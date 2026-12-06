/* =====================================================================
   Approval configuration and requisition settings (20 Nov 2026)
   Database : DIEZ-BUILD-DB (development)
   Source   : APPROVAL-CONFIG-AND-SETTINGS.md sections 4 and 5

   STATUS: written on 20 Nov 2026; revised 25 Nov after AC0 (the escalate_config
   column is dropped from this file: the engine escalates to the unit above
   only). NOT yet run by the author. AC0 said: File 07 fits: yes.
   RUN IT AFTER the AC0 report says "File 07 fits: yes".

   WHY
     Administrators edit an approval route in a draft, test it, then publish
     it. A draft is a process version with status DRAFT and version_no 0.
     Published versions must never change, because running approvals are
     pinned to them. Requisition settings need "who changed it", a history
     with a reason, and a revision for safe concurrent saves.

   WHAT IT DOES
     Part 1 (one transaction; nothing changes if anything fails)
       approval.tbl_Process_Versions
         + based_on_version_no INT NULL
         + draft_revision      INT NOT NULL DEFAULT 0
         + draft_bindings_json NVARCHAR(MAX) NULL (JSON)
         + change_note         NVARCHAR(300) NULL
         + change_summary_json NVARCHAR(MAX) NULL (JSON)
         + created_by          UNIQUEIDENTIFIER NULL -> auth.tbl_Users
         + modified_by         UNIQUEIDENTIFIER NULL -> auth.tbl_Users
         + modified_at         DATETIME2(3) NULL
         + index UX_ProcVer_one_draft (one DRAFT per process)
       requisition.tbl_Requisition_Settings
         + modified_by         UNIQUEIDENTIFIER NULL -> auth.tbl_Users
         + row_ver             ROWVERSION
       requisition.tbl_Requisition_Settings_History (new, append-only)
     Part 2 (triggers)
       TR_Step_Definitions_Locked   refuses UPDATE or DELETE of a step whose
                                    version is not DRAFT            (55911)
       TR_Process_Versions_Locked   refuses DELETE of a non-DRAFT version,
                                    a change of settings_json or version_no
                                    on a non-DRAFT version, and any status
                                    change except DRAFT->PUBLISHED and
                                    PUBLISHED->RETIRED              (55912)
       TR_Settings_History_Append_Only  refuses UPDATE and DELETE   (55913)
     Part 3: a check that prints every object and stops if one is missing.

   No table is dropped. No existing row is changed.

   HOW TO RUN
     Take a dated copy of the database first. Run the whole file in one go
     (it has GO separators: SSMS, Azure Data Studio or sqlcmd).
     Safe to run again: every step checks first; triggers are CREATE OR ALTER.

   UNDO (only if needed, in this order)
     DROP TRIGGER approval.TR_Step_Definitions_Locked;
     DROP TRIGGER approval.TR_Process_Versions_Locked;
     DROP TRIGGER requisition.TR_Settings_History_Append_Only;
     DROP TABLE requisition.tbl_Requisition_Settings_History;
     then drop the added columns with their default and check constraints.

   ERRORS
     55901  (printed, then the rest of the file is skipped) a table or column this file needs does not exist, or a CHECK on
            version_no would refuse 0. Nothing was changed.
     55902  the final check failed.
   ===================================================================== */
SET NOCOUNT ON;
SET XACT_ABORT ON;

/* ---------- Part 0: preflight ---------- */
DECLARE @missing NVARCHAR(1000) = N'';
IF OBJECT_ID(N'approval.tbl_Process_Definitions', N'U') IS NULL       SET @missing += N' approval.tbl_Process_Definitions';
IF OBJECT_ID(N'approval.tbl_Process_Versions', N'U') IS NULL          SET @missing += N' approval.tbl_Process_Versions';
IF OBJECT_ID(N'approval.tbl_Step_Definitions', N'U') IS NULL          SET @missing += N' approval.tbl_Step_Definitions';
IF OBJECT_ID(N'approval.tbl_Process_Bindings', N'U') IS NULL          SET @missing += N' approval.tbl_Process_Bindings';
IF OBJECT_ID(N'requisition.tbl_Requisition_Settings', N'U') IS NULL   SET @missing += N' requisition.tbl_Requisition_Settings';
IF OBJECT_ID(N'auth.tbl_Users', N'U') IS NULL                         SET @missing += N' auth.tbl_Users';
IF COL_LENGTH(N'approval.tbl_Process_Versions', N'process_version_id') IS NULL SET @missing += N' tbl_Process_Versions.process_version_id';
IF COL_LENGTH(N'approval.tbl_Process_Versions', N'process_id') IS NULL         SET @missing += N' tbl_Process_Versions.process_id';
IF COL_LENGTH(N'approval.tbl_Process_Versions', N'version_no') IS NULL         SET @missing += N' tbl_Process_Versions.version_no';
IF COL_LENGTH(N'approval.tbl_Process_Versions', N'status') IS NULL             SET @missing += N' tbl_Process_Versions.status';
IF COL_LENGTH(N'approval.tbl_Process_Versions', N'settings_json') IS NULL      SET @missing += N' tbl_Process_Versions.settings_json';
IF COL_LENGTH(N'approval.tbl_Step_Definitions', N'process_version_id') IS NULL SET @missing += N' tbl_Step_Definitions.process_version_id';
IF COL_LENGTH(N'requisition.tbl_Requisition_Settings', N'setting_key') IS NULL SET @missing += N' tbl_Requisition_Settings.setting_key';
IF COL_LENGTH(N'auth.tbl_Users', N'user_id') IS NULL                           SET @missing += N' auth.tbl_Users.user_id';
IF EXISTS (SELECT 1
             FROM sys.check_constraints cc
             JOIN sys.columns c ON c.object_id = cc.parent_object_id AND c.column_id = cc.parent_column_id
            WHERE cc.parent_object_id = OBJECT_ID(N'approval.tbl_Process_Versions')
              AND c.name = N'version_no')
   SET @missing += N' (a CHECK on tbl_Process_Versions.version_no exists: tell the author its definition)';
IF @missing <> N''
BEGIN
    DECLARE @m1 NVARCHAR(1200) = N'55901 Cannot run:' + @missing + N'. Nothing was changed.';
    RAISERROR(@m1, 16, 1);
    SET NOEXEC ON;   -- every later batch is skipped
END;

/* ---------- Part 1: columns and tables ---------- */
BEGIN TRANSACTION;

IF COL_LENGTH(N'approval.tbl_Process_Versions', N'based_on_version_no') IS NULL
BEGIN ALTER TABLE approval.tbl_Process_Versions ADD based_on_version_no INT NULL; PRINT N'1a. Added based_on_version_no.'; END
ELSE PRINT N'1a. based_on_version_no exists.';

IF COL_LENGTH(N'approval.tbl_Process_Versions', N'draft_revision') IS NULL
BEGIN ALTER TABLE approval.tbl_Process_Versions ADD draft_revision INT NOT NULL CONSTRAINT DF_ProcVer_Draft_Revision DEFAULT 0; PRINT N'1b. Added draft_revision.'; END
ELSE PRINT N'1b. draft_revision exists.';

IF COL_LENGTH(N'approval.tbl_Process_Versions', N'draft_bindings_json') IS NULL
BEGIN ALTER TABLE approval.tbl_Process_Versions ADD draft_bindings_json NVARCHAR(MAX) NULL
      CONSTRAINT CK_ProcVer_Draft_Bindings_Json CHECK (draft_bindings_json IS NULL OR ISJSON(draft_bindings_json) = 1);
      PRINT N'1c. Added draft_bindings_json.'; END
ELSE PRINT N'1c. draft_bindings_json exists.';

IF COL_LENGTH(N'approval.tbl_Process_Versions', N'change_note') IS NULL
BEGIN ALTER TABLE approval.tbl_Process_Versions ADD change_note NVARCHAR(300) NULL; PRINT N'1d. Added change_note.'; END
ELSE PRINT N'1d. change_note exists.';

IF COL_LENGTH(N'approval.tbl_Process_Versions', N'change_summary_json') IS NULL
BEGIN ALTER TABLE approval.tbl_Process_Versions ADD change_summary_json NVARCHAR(MAX) NULL
      CONSTRAINT CK_ProcVer_Change_Summary_Json CHECK (change_summary_json IS NULL OR ISJSON(change_summary_json) = 1);
      PRINT N'1e. Added change_summary_json.'; END
ELSE PRINT N'1e. change_summary_json exists.';

IF COL_LENGTH(N'approval.tbl_Process_Versions', N'created_by') IS NULL
BEGIN ALTER TABLE approval.tbl_Process_Versions ADD created_by UNIQUEIDENTIFIER NULL
      CONSTRAINT FK_ProcVer_Created_By REFERENCES auth.tbl_Users (user_id);
      PRINT N'1f. Added created_by.'; END
ELSE PRINT N'1f. created_by exists (not changed).';

IF COL_LENGTH(N'approval.tbl_Process_Versions', N'modified_by') IS NULL
BEGIN ALTER TABLE approval.tbl_Process_Versions ADD modified_by UNIQUEIDENTIFIER NULL
      CONSTRAINT FK_ProcVer_Modified_By REFERENCES auth.tbl_Users (user_id);
      PRINT N'1g. Added modified_by.'; END
ELSE PRINT N'1g. modified_by exists.';

IF COL_LENGTH(N'approval.tbl_Process_Versions', N'modified_at') IS NULL
BEGIN ALTER TABLE approval.tbl_Process_Versions ADD modified_at DATETIME2(3) NULL; PRINT N'1h. Added modified_at.'; END
ELSE PRINT N'1h. modified_at exists.';


IF COL_LENGTH(N'requisition.tbl_Requisition_Settings', N'modified_by') IS NULL
BEGIN ALTER TABLE requisition.tbl_Requisition_Settings ADD modified_by UNIQUEIDENTIFIER NULL
      CONSTRAINT FK_Req_Settings_Modified_By REFERENCES auth.tbl_Users (user_id);
      PRINT N'1j. Added tbl_Requisition_Settings.modified_by.'; END
ELSE PRINT N'1j. tbl_Requisition_Settings.modified_by exists.';

IF COL_LENGTH(N'requisition.tbl_Requisition_Settings', N'row_ver') IS NULL
   AND NOT EXISTS (SELECT 1 FROM sys.columns c JOIN sys.types t ON t.user_type_id = c.user_type_id
                    WHERE c.object_id = OBJECT_ID(N'requisition.tbl_Requisition_Settings') AND t.name = N'timestamp')
BEGIN ALTER TABLE requisition.tbl_Requisition_Settings ADD row_ver ROWVERSION; PRINT N'1k. Added tbl_Requisition_Settings.row_ver.'; END
ELSE PRINT N'1k. tbl_Requisition_Settings already has a rowversion column.';

IF OBJECT_ID(N'requisition.tbl_Requisition_Settings_History', N'U') IS NULL
BEGIN
    CREATE TABLE requisition.tbl_Requisition_Settings_History (
        history_id   BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Req_Settings_History PRIMARY KEY,
        batch_id     UNIQUEIDENTIFIER NOT NULL,
        setting_key  VARCHAR(50)      NOT NULL,
        old_value    NVARCHAR(200)    NULL,
        new_value    NVARCHAR(200)    NULL,
        reason       NVARCHAR(300)    NOT NULL CONSTRAINT CK_Req_Settings_History_Reason CHECK (LEN(LTRIM(RTRIM(reason))) >= 3),
        changed_by   UNIQUEIDENTIFIER NULL CONSTRAINT FK_Req_Settings_History_By REFERENCES auth.tbl_Users (user_id),
        changed_at   DATETIME2(3)     NOT NULL CONSTRAINT DF_Req_Settings_History_At DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_Req_Settings_History_Key   ON requisition.tbl_Requisition_Settings_History (setting_key, changed_at DESC);
    CREATE INDEX IX_Req_Settings_History_Batch ON requisition.tbl_Requisition_Settings_History (batch_id);
    PRINT N'1l. Created requisition.tbl_Requisition_Settings_History.';
END
ELSE PRINT N'1l. tbl_Requisition_Settings_History exists.';

COMMIT TRANSACTION;
GO

/* one DRAFT per process (version_no 0 already guarantees it; this is the second guard) */
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_ProcVer_one_draft' AND object_id = OBJECT_ID(N'approval.tbl_Process_Versions'))
BEGIN
    CREATE UNIQUE INDEX UX_ProcVer_one_draft ON approval.tbl_Process_Versions (process_id) WHERE status = 'DRAFT';
    PRINT N'1m. Created UX_ProcVer_one_draft.';
END
ELSE PRINT N'1m. UX_ProcVer_one_draft exists.';
GO

/* ---------- Part 2: triggers ---------- */
CREATE OR ALTER TRIGGER approval.TR_Step_Definitions_Locked
ON approval.tbl_Step_Definitions
AFTER UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    IF EXISTS (SELECT 1
                 FROM deleted d
                 JOIN approval.tbl_Process_Versions v ON v.process_version_id = d.process_version_id
                WHERE v.status <> 'DRAFT')
        THROW 55911, N'A step of a published or retired version cannot be changed or removed. Edit a draft instead.', 1;
END;
GO

CREATE OR ALTER TRIGGER approval.TR_Process_Versions_Locked
ON approval.tbl_Process_Versions
AFTER UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    /* deleting: only drafts */
    IF NOT EXISTS (SELECT 1 FROM inserted)
    BEGIN
        IF EXISTS (SELECT 1 FROM deleted WHERE status <> 'DRAFT')
            THROW 55912, N'A published or retired version cannot be deleted.', 1;
        RETURN;
    END;
    /* updating */
    IF EXISTS (SELECT 1
                 FROM deleted d
                 JOIN inserted i ON i.process_version_id = d.process_version_id
                WHERE d.status <> 'DRAFT'
                  AND (   i.version_no <> d.version_no
                       OR ISNULL(i.settings_json, N'') <> ISNULL(d.settings_json, N'')))
        THROW 55912, N'The settings and number of a published or retired version cannot change.', 1;
    IF EXISTS (SELECT 1
                 FROM deleted d
                 JOIN inserted i ON i.process_version_id = d.process_version_id
                WHERE i.status <> d.status
                  AND NOT (   (d.status = 'DRAFT'     AND i.status = 'PUBLISHED')
                           OR (d.status = 'PUBLISHED' AND i.status = 'RETIRED')))
        THROW 55912, N'A version can only go from DRAFT to PUBLISHED, or from PUBLISHED to RETIRED.', 1;
END;
GO

CREATE OR ALTER TRIGGER requisition.TR_Settings_History_Append_Only
ON requisition.tbl_Requisition_Settings_History
AFTER UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;
    THROW 55913, N'Settings history is append-only.', 1;
END;
GO

/* ---------- Part 3: check ---------- */
SELECT 'ProcVer.based_on_version_no' AS item, COL_LENGTH(N'approval.tbl_Process_Versions', N'based_on_version_no') AS present
UNION ALL SELECT 'ProcVer.draft_revision',      COL_LENGTH(N'approval.tbl_Process_Versions', N'draft_revision')
UNION ALL SELECT 'ProcVer.draft_bindings_json', COL_LENGTH(N'approval.tbl_Process_Versions', N'draft_bindings_json')
UNION ALL SELECT 'ProcVer.change_note',         COL_LENGTH(N'approval.tbl_Process_Versions', N'change_note')
UNION ALL SELECT 'ProcVer.change_summary_json', COL_LENGTH(N'approval.tbl_Process_Versions', N'change_summary_json')
UNION ALL SELECT 'ProcVer.created_by',          COL_LENGTH(N'approval.tbl_Process_Versions', N'created_by')
UNION ALL SELECT 'ProcVer.modified_by',         COL_LENGTH(N'approval.tbl_Process_Versions', N'modified_by')
UNION ALL SELECT 'ProcVer.modified_at',         COL_LENGTH(N'approval.tbl_Process_Versions', N'modified_at')
UNION ALL SELECT 'Settings.modified_by',        COL_LENGTH(N'requisition.tbl_Requisition_Settings', N'modified_by')
UNION ALL SELECT 'Settings_History table',      CASE WHEN OBJECT_ID(N'requisition.tbl_Requisition_Settings_History', N'U') IS NULL THEN NULL ELSE 1 END
UNION ALL SELECT 'UX_ProcVer_one_draft',        (SELECT 1 FROM sys.indexes WHERE name = N'UX_ProcVer_one_draft')
UNION ALL SELECT 'TR_Step_Definitions_Locked',  CASE WHEN OBJECT_ID(N'approval.TR_Step_Definitions_Locked', N'TR') IS NULL THEN NULL ELSE 1 END
UNION ALL SELECT 'TR_Process_Versions_Locked',  CASE WHEN OBJECT_ID(N'approval.TR_Process_Versions_Locked', N'TR') IS NULL THEN NULL ELSE 1 END
UNION ALL SELECT 'TR_Settings_History_Append_Only', CASE WHEN OBJECT_ID(N'requisition.TR_Settings_History_Append_Only', N'TR') IS NULL THEN NULL ELSE 1 END;

IF COL_LENGTH(N'approval.tbl_Process_Versions', N'draft_revision') IS NULL
   OR COL_LENGTH(N'approval.tbl_Process_Versions', N'draft_bindings_json') IS NULL
   OR OBJECT_ID(N'requisition.tbl_Requisition_Settings_History', N'U') IS NULL
   OR OBJECT_ID(N'approval.TR_Step_Definitions_Locked', N'TR') IS NULL
   OR OBJECT_ID(N'approval.TR_Process_Versions_Locked', N'TR') IS NULL
    THROW 55902, N'File 07 check failed: see the table above.', 1;

PRINT N'File 07 done.';
GO
SET NOEXEC OFF;