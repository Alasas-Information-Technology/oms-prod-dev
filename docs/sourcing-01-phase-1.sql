/* =====================================================================
   Sourcing phase 1: invite vendors and collect CVs (21 Nov 2026)
   Database : DIEZ-BUILD-DB (development)
   Source   : SOURCING-PHASE-1-SPEC.md section 5

   STATUS: written on 21 Nov 2026, revised after SC0 the same day (CV files
   get the encryption columns of the employee file store). NOT yet run on
   SQL Server by the author. SC0 said "File sourcing-01 fits: yes".

   WHAT IT DOES
     Part 1 (one transaction)
       new  sourcing.tbl_Sourcing_Cases           one per requisition line
       new  sourcing.tbl_Invitations              one per case, vendor and batch
       new  sourcing.tbl_Candidate_Files          CV files (storage pointers)
       new  sourcing.tbl_Sourcing_Events          append-only history
       new  sourcing.tbl_Reminders_Sent           one row per reminder sent
       new  sourcing.tbl_Sourcing_Settings        key / value (+ history table)
       new  masters.tbl_Sourcing_Decline_Reasons  4 seeded rows
       changed sourcing.tbl_Candidates            + 15 columns, position_vendor_id
                                                  becomes NULL-able
     Part 2  filtered indexes for duplicate checks; append-only triggers
     Part 3  check
   No table is dropped. Existing candidate rows are not changed.
   Roles, permissions, vendors and people are DATA: the SC1 seed script
   adds them, not this file.

   HOW TO RUN
     Take a dated copy first. Run the whole file (it has GO separators).
     Safe to run again.

   UNDO (only if needed)
     DROP the triggers, then the new tables in reverse order, then the added
     candidate columns (with their constraints), then ALTER
     sourcing.tbl_Candidates.position_vendor_id back to NOT NULL (only if no
     row has it NULL).

   ERRORS
     55951  (printed, the rest is skipped) a table or column this file needs
            is missing, or tbl_Candidates has a CHECK on status. Nothing changed.
     55952  the final check failed.
     55961  append-only: events and settings history cannot be changed.
   ===================================================================== */
SET NOCOUNT ON;
SET XACT_ABORT ON;

/* ---------- Part 0: preflight ---------- */
DECLARE @missing NVARCHAR(1200) = N'';
IF SCHEMA_ID(N'sourcing') IS NULL                                     SET @missing += N' schema sourcing';
IF OBJECT_ID(N'sourcing.tbl_Candidates', N'U') IS NULL                SET @missing += N' sourcing.tbl_Candidates';
IF OBJECT_ID(N'vendor.tbl_Vendors', N'U') IS NULL                     SET @missing += N' vendor.tbl_Vendors';
IF OBJECT_ID(N'requisition.tbl_Requisitions', N'U') IS NULL           SET @missing += N' requisition.tbl_Requisitions';
IF OBJECT_ID(N'requisition.tbl_Requisition_Lines', N'U') IS NULL      SET @missing += N' requisition.tbl_Requisition_Lines';
IF OBJECT_ID(N'auth.tbl_Users', N'U') IS NULL                         SET @missing += N' auth.tbl_Users';
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'position_vendor_id') IS NULL SET @missing += N' tbl_Candidates.position_vendor_id';
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'nationality_code') IS NULL   SET @missing += N' tbl_Candidates.nationality_code';
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'status') IS NULL             SET @missing += N' tbl_Candidates.status';
IF COL_LENGTH(N'requisition.tbl_Requisition_Lines', N'line_id') IS NULL  SET @missing += N' tbl_Requisition_Lines.line_id';
IF COL_LENGTH(N'auth.tbl_Users', N'user_id') IS NULL                     SET @missing += N' auth.tbl_Users.user_id';
IF COL_LENGTH(N'vendor.tbl_Vendors', N'vendor_id') IS NULL               SET @missing += N' vendor.tbl_Vendors.vendor_id';
IF EXISTS (SELECT 1 FROM sys.check_constraints cc
             JOIN sys.columns c ON c.object_id = cc.parent_object_id AND c.column_id = cc.parent_column_id
            WHERE cc.parent_object_id = OBJECT_ID(N'sourcing.tbl_Candidates') AND c.name = N'status')
   SET @missing += N' (a CHECK on tbl_Candidates.status exists: send its definition to the author)';
IF @missing <> N''
BEGIN
    DECLARE @m1 NVARCHAR(1400) = N'55951 Cannot run:' + @missing + N'. Nothing was changed.';
    RAISERROR(@m1, 16, 1);
    SET NOEXEC ON;
END;
GO

/* ---------- Part 1: tables and columns ---------- */
BEGIN TRANSACTION;

IF OBJECT_ID(N'sourcing.tbl_Sourcing_Cases', N'U') IS NULL
BEGIN
    CREATE TABLE sourcing.tbl_Sourcing_Cases (
        case_id              UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_SrcCase_Id DEFAULT NEWSEQUENTIALID(),
        requisition_id       UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_SrcCase_Req  REFERENCES requisition.tbl_Requisitions (requisition_id),
        line_id              UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_SrcCase_Line REFERENCES requisition.tbl_Requisition_Lines (line_id),
        owner_user_id        UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_SrcCase_Owner REFERENCES auth.tbl_Users (user_id),
        status               VARCHAR(15)      NOT NULL CONSTRAINT DF_SrcCase_Status DEFAULT 'TO_INVITE'
                             CONSTRAINT CK_SrcCase_Status CHECK (status IN ('TO_INVITE','COLLECTING','CVS_RECEIVED','CLOSED_NO_CVS','CANCELLED')),
        opened_at            DATETIME2(3)     NOT NULL CONSTRAINT DF_SrcCase_Opened DEFAULT SYSUTCDATETIME(),
        first_invited_at     DATETIME2(3)     NULL,
        collection_ended_at  DATETIME2(3)     NULL,
        closed_at            DATETIME2(3)     NULL,
        single_source_reason NVARCHAR(300)    NULL,
        cancel_reason        NVARCHAR(300)    NULL,
        candidate_seq        INT              NOT NULL CONSTRAINT DF_SrcCase_Seq DEFAULT 0,
        row_ver              ROWVERSION,
        CONSTRAINT PK_SrcCase PRIMARY KEY (case_id),
        CONSTRAINT UQ_SrcCase_Line UNIQUE (line_id)
    );
    CREATE INDEX IX_SrcCase_Owner  ON sourcing.tbl_Sourcing_Cases (owner_user_id, status);
    CREATE INDEX IX_SrcCase_Status ON sourcing.tbl_Sourcing_Cases (status, opened_at);
    PRINT N'1a. Created sourcing.tbl_Sourcing_Cases.';
END ELSE PRINT N'1a. tbl_Sourcing_Cases exists.';

IF OBJECT_ID(N'sourcing.tbl_Invitations', N'U') IS NULL
BEGIN
    CREATE TABLE sourcing.tbl_Invitations (
        invitation_id        UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_SrcInv_Id DEFAULT NEWSEQUENTIALID(),
        case_id              UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_SrcInv_Case   REFERENCES sourcing.tbl_Sourcing_Cases (case_id),
        vendor_id            UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_SrcInv_Vendor REFERENCES vendor.tbl_Vendors (vendor_id),
        batch_no             SMALLINT         NOT NULL CONSTRAINT CK_SrcInv_Batch CHECK (batch_no >= 1),
        status               VARCHAR(18)      NOT NULL CONSTRAINT DF_SrcInv_Status DEFAULT 'INVITED'
                             CONSTRAINT CK_SrcInv_Status CHECK (status IN ('INVITED','ACCEPTED','DECLINED','CLOSED','EXPIRED','WITHDRAWN_BY_DIEZ')),
        invited_at           DATETIME2(3)     NOT NULL CONSTRAINT DF_SrcInv_Invited DEFAULT SYSUTCDATETIME(),
        invited_by           UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_SrcInv_By REFERENCES auth.tbl_Users (user_id),
        window_days          TINYINT          NOT NULL CONSTRAINT CK_SrcInv_Window CHECK (window_days BETWEEN 1 AND 30),
        deadline_at          DATETIME2(3)     NOT NULL,
        original_deadline_at DATETIME2(3)     NOT NULL,
        cv_limit             TINYINT          NOT NULL CONSTRAINT CK_SrcInv_Limit CHECK (cv_limit BETWEEN 1 AND 50),
        message              NVARCHAR(1000)   NULL,
        responded_at         DATETIME2(3)     NULL,
        responded_by         UNIQUEIDENTIFIER NULL CONSTRAINT FK_SrcInv_RespBy REFERENCES auth.tbl_Users (user_id),
        decline_reason_code  VARCHAR(30)      NULL,
        decline_reason_text  NVARCHAR(300)    NULL,
        extended_count       TINYINT          NOT NULL CONSTRAINT DF_SrcInv_Ext DEFAULT 0,
        last_extend_reason   NVARCHAR(300)    NULL,
        closed_at            DATETIME2(3)     NULL,
        row_ver              ROWVERSION,
        CONSTRAINT PK_SrcInv PRIMARY KEY (invitation_id),
        CONSTRAINT UQ_SrcInv_CaseVendorBatch UNIQUE (case_id, vendor_id, batch_no),
        CONSTRAINT CK_SrcInv_Deadline CHECK (deadline_at > invited_at AND original_deadline_at > invited_at),
        CONSTRAINT CK_SrcInv_Decline CHECK (status <> 'DECLINED' OR decline_reason_code IS NOT NULL)
    );
    CREATE INDEX IX_SrcInv_Vendor   ON sourcing.tbl_Invitations (vendor_id, status, deadline_at);
    CREATE INDEX IX_SrcInv_Deadline ON sourcing.tbl_Invitations (status, deadline_at);
    PRINT N'1b. Created sourcing.tbl_Invitations.';
END ELSE PRINT N'1b. tbl_Invitations exists.';

IF OBJECT_ID(N'sourcing.tbl_Candidate_Files', N'U') IS NULL
BEGIN
    CREATE TABLE sourcing.tbl_Candidate_Files (
        file_id              UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_SrcFile_Id DEFAULT NEWSEQUENTIALID(),
        original_filename    NVARCHAR(255)    NOT NULL CONSTRAINT CK_SrcFile_Name CHECK (LEN(LTRIM(RTRIM(original_filename))) > 0),
        storage_provider     VARCHAR(20)      NOT NULL CONSTRAINT CK_SrcFile_Provider CHECK (storage_provider IN ('LOCAL','FTPS','SFTP','AZURE_BLOB','S3')),
        storage_container    NVARCHAR(100)    NOT NULL,
        storage_key          NVARCHAR(300)    NOT NULL,
        content_type         VARCHAR(100)     NOT NULL,
        file_size_bytes      BIGINT           NOT NULL CONSTRAINT CK_SrcFile_Size CHECK (file_size_bytes > 0),
        checksum_sha256      CHAR(64)         NOT NULL,
        encryption_key_id    VARCHAR(50)      NULL,
        encryption_alg       VARCHAR(20)      NULL,
        plaintext_size_bytes BIGINT           NULL,
        uploaded_by_user_id  UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_SrcFile_By REFERENCES auth.tbl_Users (user_id),
        uploaded_at          DATETIME2(3)     NOT NULL CONSTRAINT DF_SrcFile_At DEFAULT SYSUTCDATETIME(),
        purged_at            DATETIME2(3)     NULL,
        CONSTRAINT PK_SrcFile PRIMARY KEY (file_id),
        CONSTRAINT UQ_SrcFile_Storage UNIQUE (storage_provider, storage_container, storage_key)
    );
    PRINT N'1c. Created sourcing.tbl_Candidate_Files.';
END ELSE PRINT N'1c. tbl_Candidate_Files exists.';

IF OBJECT_ID(N'masters.tbl_Sourcing_Decline_Reasons', N'U') IS NULL
BEGIN
    CREATE TABLE masters.tbl_Sourcing_Decline_Reasons (
        reason_code  VARCHAR(30)   NOT NULL CONSTRAINT PK_SrcDecline PRIMARY KEY,
        reason_name  NVARCHAR(100) NOT NULL,
        needs_text   BIT           NOT NULL CONSTRAINT DF_SrcDecline_Text DEFAULT 0,
        sort_order   TINYINT       NOT NULL,
        is_active    BIT           NOT NULL CONSTRAINT DF_SrcDecline_Active DEFAULT 1
    );
    PRINT N'1d. Created masters.tbl_Sourcing_Decline_Reasons.';
END ELSE PRINT N'1d. tbl_Sourcing_Decline_Reasons exists.';

INSERT INTO masters.tbl_Sourcing_Decline_Reasons (reason_code, reason_name, needs_text, sort_order)
SELECT v.c, v.n, v.t, v.s
  FROM (VALUES ('NO_SUITABLE_CANDIDATES', N'No suitable candidates', 0, 1),
               ('RATE_NOT_VIABLE',        N'Rate not viable',        0, 2),
               ('NO_CAPACITY',            N'No capacity at the moment', 0, 3),
               ('OTHER',                  N'Other',                  1, 4)) AS v (c, n, t, s)
 WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Sourcing_Decline_Reasons r WHERE r.reason_code = v.c);

IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'FK_SrcInv_Decline')
    ALTER TABLE sourcing.tbl_Invitations ADD CONSTRAINT FK_SrcInv_Decline
        FOREIGN KEY (decline_reason_code) REFERENCES masters.tbl_Sourcing_Decline_Reasons (reason_code);

/* tbl_Candidates: new columns */
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'invitation_id') IS NULL
    ALTER TABLE sourcing.tbl_Candidates ADD invitation_id UNIQUEIDENTIFIER NULL CONSTRAINT FK_tC_invitation REFERENCES sourcing.tbl_Invitations (invitation_id);
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'case_id') IS NULL
    ALTER TABLE sourcing.tbl_Candidates ADD case_id UNIQUEIDENTIFIER NULL CONSTRAINT FK_tC_case REFERENCES sourcing.tbl_Sourcing_Cases (case_id);
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'candidate_ref') IS NULL
    ALTER TABLE sourcing.tbl_Candidates ADD candidate_ref VARCHAR(10) NULL;
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'cv_file_id') IS NULL
    ALTER TABLE sourcing.tbl_Candidates ADD cv_file_id UNIQUEIDENTIFIER NULL CONSTRAINT FK_tC_cv_file REFERENCES sourcing.tbl_Candidate_Files (file_id);
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'email_hash') IS NULL
    ALTER TABLE sourcing.tbl_Candidates ADD email_hash BINARY(32) NULL;
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'mobile_hash') IS NULL
    ALTER TABLE sourcing.tbl_Candidates ADD mobile_hash BINARY(32) NULL;
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'file_hash') IS NULL
    ALTER TABLE sourcing.tbl_Candidates ADD file_hash BINARY(32) NULL;
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'name_key') IS NULL
    ALTER TABLE sourcing.tbl_Candidates ADD name_key NVARCHAR(200) NULL;
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'earliest_start_date') IS NULL
    ALTER TABLE sourcing.tbl_Candidates ADD earliest_start_date DATE NULL;
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'duplicate_of_candidate_id') IS NULL
    ALTER TABLE sourcing.tbl_Candidates ADD duplicate_of_candidate_id UNIQUEIDENTIFIER NULL CONSTRAINT FK_tC_duplicate_of REFERENCES sourcing.tbl_Candidates (candidate_id);
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'duplicate_basis') IS NULL
    ALTER TABLE sourcing.tbl_Candidates ADD duplicate_basis VARCHAR(16) NULL
        CONSTRAINT CK_tC_duplicate_basis CHECK (duplicate_basis IS NULL OR duplicate_basis IN ('FILE','EMAIL','MOBILE','NAME_NATIONALITY'));
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'withdrawn_at') IS NULL
    ALTER TABLE sourcing.tbl_Candidates ADD withdrawn_at DATETIME2(3) NULL;
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'replaced_by_candidate_id') IS NULL
    ALTER TABLE sourcing.tbl_Candidates ADD replaced_by_candidate_id UNIQUEIDENTIFIER NULL CONSTRAINT FK_tC_replaced_by REFERENCES sourcing.tbl_Candidates (candidate_id);
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'purged_at') IS NULL
    ALTER TABLE sourcing.tbl_Candidates ADD purged_at DATETIME2(3) NULL;
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'submitted_by_user_id') IS NULL
    ALTER TABLE sourcing.tbl_Candidates ADD submitted_by_user_id UNIQUEIDENTIFIER NULL CONSTRAINT FK_tC_submitted_by REFERENCES auth.tbl_Users (user_id);
PRINT N'1e. tbl_Candidates columns present.';

/* position_vendor_id becomes NULL-able: a CV is tied to a position only at award (phase 2) */
IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID(N'sourcing.tbl_Candidates') AND name = N'position_vendor_id' AND is_nullable = 0)
BEGIN
    ALTER TABLE sourcing.tbl_Candidates ALTER COLUMN position_vendor_id UNIQUEIDENTIFIER NULL;
    PRINT N'1f. tbl_Candidates.position_vendor_id is now NULL-able.';
END ELSE PRINT N'1f. position_vendor_id already NULL-able.';

IF OBJECT_ID(N'sourcing.tbl_Sourcing_Events', N'U') IS NULL
BEGIN
    CREATE TABLE sourcing.tbl_Sourcing_Events (
        event_id       BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_SrcEvent PRIMARY KEY,
        case_id        UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_SrcEvent_Case REFERENCES sourcing.tbl_Sourcing_Cases (case_id),
        invitation_id  UNIQUEIDENTIFIER NULL CONSTRAINT FK_SrcEvent_Inv REFERENCES sourcing.tbl_Invitations (invitation_id),
        candidate_id   UNIQUEIDENTIFIER NULL CONSTRAINT FK_SrcEvent_Cand REFERENCES sourcing.tbl_Candidates (candidate_id),
        event_code     VARCHAR(40)  NOT NULL,
        actor_type     VARCHAR(12)  NOT NULL CONSTRAINT CK_SrcEvent_Actor CHECK (actor_type IN ('USER','VENDOR_USER','SYSTEM')),
        actor_user_id  UNIQUEIDENTIFIER NULL CONSTRAINT FK_SrcEvent_User REFERENCES auth.tbl_Users (user_id),
        detail_json    NVARCHAR(2000) NULL CONSTRAINT CK_SrcEvent_Json CHECK (detail_json IS NULL OR ISJSON(detail_json) = 1),
        at_utc         DATETIME2(3) NOT NULL CONSTRAINT DF_SrcEvent_At DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_SrcEvent_Case ON sourcing.tbl_Sourcing_Events (case_id, at_utc DESC);
    PRINT N'1g. Created sourcing.tbl_Sourcing_Events.';
END ELSE PRINT N'1g. tbl_Sourcing_Events exists.';

IF OBJECT_ID(N'sourcing.tbl_Reminders_Sent', N'U') IS NULL
BEGIN
    CREATE TABLE sourcing.tbl_Reminders_Sent (
        invitation_id UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_SrcRem_Inv REFERENCES sourcing.tbl_Invitations (invitation_id),
        hours_before  SMALLINT         NOT NULL CONSTRAINT CK_SrcRem_Hours CHECK (hours_before BETWEEN 1 AND 168),
        sent_at       DATETIME2(3)     NOT NULL CONSTRAINT DF_SrcRem_At DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_SrcRem PRIMARY KEY (invitation_id, hours_before)
    );
    PRINT N'1h. Created sourcing.tbl_Reminders_Sent.';
END ELSE PRINT N'1h. tbl_Reminders_Sent exists.';

IF OBJECT_ID(N'sourcing.tbl_Sourcing_Settings', N'U') IS NULL
BEGIN
    CREATE TABLE sourcing.tbl_Sourcing_Settings (
        setting_key    VARCHAR(50)      NOT NULL CONSTRAINT PK_SrcSettings PRIMARY KEY,
        setting_value  NVARCHAR(4000)   NULL,
        modified_at    DATETIME2(3)     NOT NULL CONSTRAINT DF_SrcSettings_At DEFAULT SYSUTCDATETIME(),
        modified_by    UNIQUEIDENTIFIER NULL CONSTRAINT FK_SrcSettings_By REFERENCES auth.tbl_Users (user_id),
        row_ver        ROWVERSION
    );
    PRINT N'1i. Created sourcing.tbl_Sourcing_Settings.';
END ELSE PRINT N'1i. tbl_Sourcing_Settings exists.';

IF OBJECT_ID(N'sourcing.tbl_Sourcing_Settings_History', N'U') IS NULL
BEGIN
    CREATE TABLE sourcing.tbl_Sourcing_Settings_History (
        history_id   BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_SrcSettingsHist PRIMARY KEY,
        batch_id     UNIQUEIDENTIFIER NOT NULL,
        setting_key  VARCHAR(50)      NOT NULL,
        old_value    NVARCHAR(4000)   NULL,
        new_value    NVARCHAR(4000)   NULL,
        reason       NVARCHAR(300)    NOT NULL CONSTRAINT CK_SrcSettingsHist_Reason CHECK (LEN(LTRIM(RTRIM(reason))) >= 3),
        changed_by   UNIQUEIDENTIFIER NULL CONSTRAINT FK_SrcSettingsHist_By REFERENCES auth.tbl_Users (user_id),
        changed_at   DATETIME2(3)     NOT NULL CONSTRAINT DF_SrcSettingsHist_At DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_SrcSettingsHist_Key ON sourcing.tbl_Sourcing_Settings_History (setting_key, changed_at DESC);
    PRINT N'1j. Created sourcing.tbl_Sourcing_Settings_History.';
END ELSE PRINT N'1j. tbl_Sourcing_Settings_History exists.';

COMMIT TRANSACTION;
GO

/* ---------- Part 2: indexes on new columns, triggers ---------- */
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_tC_case_email' AND object_id = OBJECT_ID(N'sourcing.tbl_Candidates'))
    CREATE INDEX IX_tC_case_email  ON sourcing.tbl_Candidates (case_id, email_hash)  WHERE status = 'SUBMITTED' AND email_hash IS NOT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_tC_case_mobile' AND object_id = OBJECT_ID(N'sourcing.tbl_Candidates'))
    CREATE INDEX IX_tC_case_mobile ON sourcing.tbl_Candidates (case_id, mobile_hash) WHERE status = 'SUBMITTED' AND mobile_hash IS NOT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_tC_case_file' AND object_id = OBJECT_ID(N'sourcing.tbl_Candidates'))
    CREATE INDEX IX_tC_case_file   ON sourcing.tbl_Candidates (case_id, file_hash)   WHERE status = 'SUBMITTED' AND file_hash IS NOT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_tC_case_name' AND object_id = OBJECT_ID(N'sourcing.tbl_Candidates'))
    CREATE INDEX IX_tC_case_name   ON sourcing.tbl_Candidates (case_id, name_key, nationality_code) WHERE status = 'SUBMITTED' AND name_key IS NOT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_tC_invitation' AND object_id = OBJECT_ID(N'sourcing.tbl_Candidates'))
    CREATE INDEX IX_tC_invitation  ON sourcing.tbl_Candidates (invitation_id, status);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_tC_case_ref' AND object_id = OBJECT_ID(N'sourcing.tbl_Candidates'))
    CREATE UNIQUE INDEX UX_tC_case_ref ON sourcing.tbl_Candidates (case_id, candidate_ref) WHERE case_id IS NOT NULL AND candidate_ref IS NOT NULL;
PRINT N'2a. Candidate indexes present.';
GO

CREATE OR ALTER TRIGGER sourcing.TR_Sourcing_Events_Append_Only
ON sourcing.tbl_Sourcing_Events AFTER UPDATE, DELETE
AS BEGIN SET NOCOUNT ON; THROW 55961, N'Sourcing events are append-only.', 1; END;
GO
CREATE OR ALTER TRIGGER sourcing.TR_Sourcing_Settings_History_Append_Only
ON sourcing.tbl_Sourcing_Settings_History AFTER UPDATE, DELETE
AS BEGIN SET NOCOUNT ON; THROW 55961, N'Sourcing settings history is append-only.', 1; END;
GO

/* ---------- Part 3: check ---------- */
SELECT 'tbl_Sourcing_Cases' AS item, CASE WHEN OBJECT_ID(N'sourcing.tbl_Sourcing_Cases', N'U') IS NULL THEN NULL ELSE 1 END AS present
UNION ALL SELECT 'tbl_Invitations',              CASE WHEN OBJECT_ID(N'sourcing.tbl_Invitations', N'U') IS NULL THEN NULL ELSE 1 END
UNION ALL SELECT 'tbl_Candidate_Files',          CASE WHEN OBJECT_ID(N'sourcing.tbl_Candidate_Files', N'U') IS NULL THEN NULL ELSE 1 END
UNION ALL SELECT 'tbl_Sourcing_Events',          CASE WHEN OBJECT_ID(N'sourcing.tbl_Sourcing_Events', N'U') IS NULL THEN NULL ELSE 1 END
UNION ALL SELECT 'tbl_Reminders_Sent',           CASE WHEN OBJECT_ID(N'sourcing.tbl_Reminders_Sent', N'U') IS NULL THEN NULL ELSE 1 END
UNION ALL SELECT 'tbl_Sourcing_Settings',        CASE WHEN OBJECT_ID(N'sourcing.tbl_Sourcing_Settings', N'U') IS NULL THEN NULL ELSE 1 END
UNION ALL SELECT 'tbl_Sourcing_Settings_History',CASE WHEN OBJECT_ID(N'sourcing.tbl_Sourcing_Settings_History', N'U') IS NULL THEN NULL ELSE 1 END
UNION ALL SELECT 'tbl_Sourcing_Decline_Reasons rows', (SELECT COUNT(*) FROM masters.tbl_Sourcing_Decline_Reasons)
UNION ALL SELECT 'Candidates.invitation_id',     COL_LENGTH(N'sourcing.tbl_Candidates', N'invitation_id')
UNION ALL SELECT 'Candidates.email_hash',        COL_LENGTH(N'sourcing.tbl_Candidates', N'email_hash')
UNION ALL SELECT 'Candidates.position_vendor_id nullable', (SELECT CAST(is_nullable AS INT) FROM sys.columns WHERE object_id = OBJECT_ID(N'sourcing.tbl_Candidates') AND name = N'position_vendor_id')
UNION ALL SELECT 'TR_Sourcing_Events_Append_Only', CASE WHEN OBJECT_ID(N'sourcing.TR_Sourcing_Events_Append_Only', N'TR') IS NULL THEN NULL ELSE 1 END;

IF OBJECT_ID(N'sourcing.tbl_Invitations', N'U') IS NULL
   OR COL_LENGTH(N'sourcing.tbl_Candidates', N'email_hash') IS NULL
   OR OBJECT_ID(N'sourcing.TR_Sourcing_Events_Append_Only', N'TR') IS NULL
    THROW 55952, N'File sourcing-01 check failed: see the table above.', 1;

PRINT N'File sourcing-01 done.';
GO
SET NOEXEC OFF;