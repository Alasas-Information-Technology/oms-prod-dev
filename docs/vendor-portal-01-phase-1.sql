/* =====================================================================
   Vendor portal phase 1: document requirements, company documents,
   user preferences, Arabic decline labels (26 Nov 2026)
   Database : DIEZ-BUILD-DB (development)
   Source   : VENDOR-PORTAL-SPEC.md sections 5 and 6

   STATUS: written on 26 Nov 2026. NOT yet run on SQL Server by the author.
   Run it only after VP0 says "File vendor-portal-01 fits: yes".

   WHAT IT DOES
     Part 1 (one transaction)
       new  masters.tbl_Vendor_Document_Requirement          the HR list
       new  masters.tbl_Vendor_Document_Requirement_History  append-only
       new  vendor.tbl_Vendor_Document                       one row per version
       new  vendor.tbl_Vendor_Document_Event                 append-only
       new  vendor.tbl_Vendor_Document_Reminder              one per document and day
       new  vendor.tbl_Vendor_User_Preference                language, email
       changed masters.tbl_Sourcing_Decline_Reasons          + label_ar
     Part 2  Arabic labels for the 4 seeded decline reasons (only where empty)
     Part 3  triggers: append-only, requirement code and scope immutable
     Part 4  check
   No table is dropped. No existing row is changed except the empty
   label_ar of the 4 decline reasons.
   Roles, permissions, seed requirements, settings keys and dev users are
   DATA: the VP scripts add them, not this file.

   HOW TO RUN
     Take a dated copy first. Run the whole file (it has GO separators).
     Safe to run again.

   UNDO (only if needed)
     DROP the 3 triggers, then vendor.tbl_Vendor_Document_Reminder,
     vendor.tbl_Vendor_Document_Event, vendor.tbl_Vendor_Document,
     masters.tbl_Vendor_Document_Requirement_History,
     masters.tbl_Vendor_Document_Requirement, vendor.tbl_Vendor_User_Preference,
     then ALTER TABLE masters.tbl_Sourcing_Decline_Reasons DROP COLUMN label_ar.

   ERRORS
     55991  (printed, the rest is skipped) a table or column this file needs
            is missing. Nothing changed.
     55992  the final check failed.
     55993  append-only: requirement history and document events cannot be
            changed.
     55994  a requirement's code and scope cannot be changed.
   ===================================================================== */
SET NOCOUNT ON;
SET XACT_ABORT ON;

/* ---------- Part 0: preflight ---------- */
DECLARE @missing NVARCHAR(1200) = N'';
IF SCHEMA_ID(N'vendor')  IS NULL                                        SET @missing += N' schema vendor';
IF SCHEMA_ID(N'masters') IS NULL                                        SET @missing += N' schema masters';
IF OBJECT_ID(N'vendor.tbl_Vendors', N'U') IS NULL                       SET @missing += N' vendor.tbl_Vendors';
IF COL_LENGTH(N'vendor.tbl_Vendors', N'vendor_id') IS NULL              SET @missing += N' vendor.tbl_Vendors.vendor_id';
IF OBJECT_ID(N'auth.tbl_Users', N'U') IS NULL                           SET @missing += N' auth.tbl_Users';
IF COL_LENGTH(N'auth.tbl_Users', N'user_id') IS NULL                    SET @missing += N' auth.tbl_Users.user_id';
IF OBJECT_ID(N'masters.tbl_Employee_Document_Type', N'U') IS NULL       SET @missing += N' masters.tbl_Employee_Document_Type';
IF COL_LENGTH(N'masters.tbl_Employee_Document_Type', N'type_id') IS NULL SET @missing += N' tbl_Employee_Document_Type.type_id';
IF OBJECT_ID(N'masters.tbl_Sourcing_Decline_Reasons', N'U') IS NULL     SET @missing += N' masters.tbl_Sourcing_Decline_Reasons (run sourcing-01 first)';
IF EXISTS (SELECT 1 FROM sys.columns c JOIN sys.types t ON t.user_type_id = c.user_type_id
            WHERE c.object_id = OBJECT_ID(N'masters.tbl_Employee_Document_Type') AND c.name = N'type_id' AND t.name <> N'uniqueidentifier')
   SET @missing += N' (tbl_Employee_Document_Type.type_id is not a uniqueidentifier: send its type to the author)';
IF @missing <> N''
BEGIN
    DECLARE @m1 NVARCHAR(1400) = N'55991 Cannot run:' + @missing + N'. Nothing was changed.';
    RAISERROR(@m1, 16, 1);
    SET NOEXEC ON;
END;
GO

/* ---------- Part 1: tables and columns ---------- */
BEGIN TRANSACTION;

IF OBJECT_ID(N'masters.tbl_Vendor_Document_Requirement', N'U') IS NULL
BEGIN
    CREATE TABLE masters.tbl_Vendor_Document_Requirement (
        requirement_id            UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_VDReq_Id DEFAULT NEWSEQUENTIALID(),
        code                      VARCHAR(40)      NOT NULL,
        scope                     VARCHAR(10)      NOT NULL CONSTRAINT CK_VDReq_Scope CHECK (scope IN ('COMPANY','PERSON')),
        name_en                   NVARCHAR(120)    NOT NULL CONSTRAINT CK_VDReq_NameEn CHECK (LEN(LTRIM(RTRIM(name_en))) >= 2),
        name_ar                   NVARCHAR(120)    NULL,
        description_en            NVARCHAR(400)    NULL,
        description_ar            NVARCHAR(400)    NULL,
        employee_document_type_id UNIQUEIDENTIFIER NULL CONSTRAINT FK_VDReq_Type REFERENCES masters.tbl_Employee_Document_Type (type_id),
        applies_onshore           BIT              NULL,
        applies_offshore          BIT              NULL,
        is_mandatory              BIT              NOT NULL CONSTRAINT DF_VDReq_Mand DEFAULT 1,
        expiry_rule               VARCHAR(10)      NULL CONSTRAINT CK_VDReq_Expiry CHECK (expiry_rule IN ('REQUIRED','OPTIONAL','NONE')),
        issue_date_rule           VARCHAR(10)      NULL CONSTRAINT CK_VDReq_Issue  CHECK (issue_date_rule IN ('OPTIONAL','NONE')),
        number_rule               VARCHAR(10)      NULL CONSTRAINT CK_VDReq_Number CHECK (number_rule IN ('OPTIONAL','NONE')),
        allowed_file_types        VARCHAR(40)      NULL,   -- e.g. 'PDF,JPEG,PNG'
        max_size_mb               TINYINT          NULL CONSTRAINT CK_VDReq_Size CHECK (max_size_mb BETWEEN 1 AND 20),
        remind_days_json          NVARCHAR(100)    NOT NULL CONSTRAINT DF_VDReq_Remind DEFAULT N'[]'
                                  CONSTRAINT CK_VDReq_RemindJson CHECK (ISJSON(remind_days_json) = 1),
        hr_check_required         BIT              NOT NULL CONSTRAINT DF_VDReq_Check DEFAULT 1,
        sort_order                SMALLINT         NOT NULL CONSTRAINT DF_VDReq_Sort DEFAULT 100,
        is_active                 BIT              NOT NULL CONSTRAINT DF_VDReq_Active DEFAULT 1,
        created_at                DATETIME2(3)     NOT NULL CONSTRAINT DF_VDReq_Created DEFAULT SYSUTCDATETIME(),
        created_by                UNIQUEIDENTIFIER NULL CONSTRAINT FK_VDReq_CreatedBy  REFERENCES auth.tbl_Users (user_id),
        modified_at               DATETIME2(3)     NULL,
        modified_by               UNIQUEIDENTIFIER NULL CONSTRAINT FK_VDReq_ModifiedBy REFERENCES auth.tbl_Users (user_id),
        row_ver                   ROWVERSION,
        CONSTRAINT PK_VDReq PRIMARY KEY (requirement_id),
        CONSTRAINT UQ_VDReq_Code UNIQUE (code),
        CONSTRAINT CK_VDReq_CodeShape CHECK (LEN(code) >= 2 AND code COLLATE Latin1_General_BIN NOT LIKE '%[^A-Z0-9_]%'),
        CONSTRAINT CK_VDReq_ArabicWhenActive CHECK (is_active = 0 OR LEN(LTRIM(RTRIM(ISNULL(name_ar, N'')))) >= 2),
        /* D2: company rows carry their own file rules; person rows inherit them from the employee document type */
        CONSTRAINT CK_VDReq_ScopeShape CHECK (
            (scope = 'COMPANY'
               AND employee_document_type_id IS NULL AND applies_onshore IS NULL AND applies_offshore IS NULL
               AND expiry_rule IS NOT NULL AND issue_date_rule IS NOT NULL AND number_rule IS NOT NULL
               AND allowed_file_types IS NOT NULL AND max_size_mb IS NOT NULL)
         OR (scope = 'PERSON'
               AND employee_document_type_id IS NOT NULL AND applies_onshore IS NOT NULL AND applies_offshore IS NOT NULL
               AND (applies_onshore = 1 OR applies_offshore = 1)
               AND expiry_rule IS NULL AND issue_date_rule IS NULL AND number_rule IS NULL
               AND allowed_file_types IS NULL AND max_size_mb IS NULL))
    );
    CREATE UNIQUE INDEX UX_VDReq_PersonType ON masters.tbl_Vendor_Document_Requirement (employee_document_type_id)
        WHERE employee_document_type_id IS NOT NULL;
    CREATE INDEX IX_VDReq_Scope ON masters.tbl_Vendor_Document_Requirement (scope, is_active, sort_order);
    PRINT N'1a. Created masters.tbl_Vendor_Document_Requirement.';
END ELSE PRINT N'1a. tbl_Vendor_Document_Requirement exists.';

IF OBJECT_ID(N'masters.tbl_Vendor_Document_Requirement_History', N'U') IS NULL
BEGIN
    CREATE TABLE masters.tbl_Vendor_Document_Requirement_History (
        history_id      BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_VDReqHist PRIMARY KEY,
        requirement_id  UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_VDReqHist_Req REFERENCES masters.tbl_Vendor_Document_Requirement (requirement_id),
        batch_id        UNIQUEIDENTIFIER NOT NULL,   -- one save = one batch
        field_name      VARCHAR(40)      NOT NULL,   -- 'CREATED' for the first row of a new requirement
        old_value       NVARCHAR(400)    NULL,
        new_value       NVARCHAR(400)    NULL,
        reason          NVARCHAR(300)    NOT NULL CONSTRAINT CK_VDReqHist_Reason CHECK (LEN(LTRIM(RTRIM(reason))) >= 3),
        changed_by      UNIQUEIDENTIFIER NULL CONSTRAINT FK_VDReqHist_By REFERENCES auth.tbl_Users (user_id),
        changed_at      DATETIME2(3)     NOT NULL CONSTRAINT DF_VDReqHist_At DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_VDReqHist_Req ON masters.tbl_Vendor_Document_Requirement_History (requirement_id, changed_at DESC);
    PRINT N'1b. Created masters.tbl_Vendor_Document_Requirement_History.';
END ELSE PRINT N'1b. tbl_Vendor_Document_Requirement_History exists.';

IF OBJECT_ID(N'vendor.tbl_Vendor_Document', N'U') IS NULL
BEGIN
    CREATE TABLE vendor.tbl_Vendor_Document (
        document_id          UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_VDoc_Id DEFAULT NEWSEQUENTIALID(),
        vendor_id            UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_VDoc_Vendor REFERENCES vendor.tbl_Vendors (vendor_id),
        requirement_id       UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_VDoc_Req    REFERENCES masters.tbl_Vendor_Document_Requirement (requirement_id),
        version_no           INT              NOT NULL CONSTRAINT CK_VDoc_Version CHECK (version_no >= 1),
        is_current           BIT              NOT NULL CONSTRAINT DF_VDoc_Current DEFAULT 1,
        document_number      NVARCHAR(60)     NULL,
        issue_date           DATE             NULL,
        expiry_date          DATE             NULL,
        review_state         VARCHAR(15)      NOT NULL CONSTRAINT DF_VDoc_State DEFAULT 'PENDING_REVIEW'
                             CONSTRAINT CK_VDoc_State CHECK (review_state IN ('PENDING_REVIEW','ACCEPTED','REJECTED')),
        reviewed_by          UNIQUEIDENTIFIER NULL CONSTRAINT FK_VDoc_ReviewedBy REFERENCES auth.tbl_Users (user_id),
        reviewed_at          DATETIME2(3)     NULL,
        reject_reason        NVARCHAR(500)    NULL,
        uploaded_by          UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_VDoc_UploadedBy REFERENCES auth.tbl_Users (user_id),
        uploaded_at          DATETIME2(3)     NOT NULL CONSTRAINT DF_VDoc_Uploaded DEFAULT SYSUTCDATETIME(),
        original_filename    NVARCHAR(255)    NOT NULL,
        content_type         VARCHAR(100)     NOT NULL,
        storage_provider     VARCHAR(10)      NOT NULL CONSTRAINT CK_VDoc_Provider CHECK (storage_provider IN ('SFTP','FTPS','LOCAL')),
        storage_container    VARCHAR(60)      NOT NULL,
        storage_key          NVARCHAR(300)    NOT NULL,
        file_size_bytes      BIGINT           NOT NULL,
        plaintext_size_bytes BIGINT           NOT NULL,
        checksum_sha256      CHAR(64)         NOT NULL,   -- hex, of the plaintext
        encryption_key_id    VARCHAR(100)     NULL,
        encryption_alg       VARCHAR(30)      NULL,
        row_ver              ROWVERSION,
        CONSTRAINT PK_VDoc PRIMARY KEY (document_id),
        CONSTRAINT UQ_VDoc_Version UNIQUE (vendor_id, requirement_id, version_no),
        CONSTRAINT CK_VDoc_Dates  CHECK (expiry_date IS NULL OR issue_date IS NULL OR expiry_date >= issue_date),
        CONSTRAINT CK_VDoc_Reject CHECK (review_state <> 'REJECTED' OR LEN(LTRIM(RTRIM(ISNULL(reject_reason, N'')))) >= 3),
        CONSTRAINT CK_VDoc_Reviewed CHECK (review_state = 'PENDING_REVIEW' OR reviewed_at IS NOT NULL)
    );
    CREATE UNIQUE INDEX UX_VDoc_Current ON vendor.tbl_Vendor_Document (vendor_id, requirement_id) WHERE is_current = 1;
    CREATE INDEX IX_VDoc_Review ON vendor.tbl_Vendor_Document (review_state, uploaded_at) WHERE is_current = 1;
    CREATE INDEX IX_VDoc_Expiry ON vendor.tbl_Vendor_Document (expiry_date) WHERE review_state = 'ACCEPTED' AND expiry_date IS NOT NULL;
    PRINT N'1c. Created vendor.tbl_Vendor_Document.';
END ELSE PRINT N'1c. tbl_Vendor_Document exists.';

IF OBJECT_ID(N'vendor.tbl_Vendor_Document_Event', N'U') IS NULL
BEGIN
    CREATE TABLE vendor.tbl_Vendor_Document_Event (
        event_id       BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_VDocEvent PRIMARY KEY,
        document_id    UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_VDocEvent_Doc    REFERENCES vendor.tbl_Vendor_Document (document_id),
        vendor_id      UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_VDocEvent_Vendor REFERENCES vendor.tbl_Vendors (vendor_id),
        action         VARCHAR(20)      NOT NULL CONSTRAINT CK_VDocEvent_Action CHECK (action IN
                       ('UPLOADED','AUTO_ACCEPTED','ACCEPTED','REJECTED','EXPIRY_CORRECTED','VIEWED_BY_HR',
                        'DOWNLOADED','REMINDER_SENT','EXPIRED','EMAIL_SKIPPED')),
        actor_user_id  UNIQUEIDENTIFIER NULL CONSTRAINT FK_VDocEvent_Actor REFERENCES auth.tbl_Users (user_id),
        at             DATETIME2(3)     NOT NULL CONSTRAINT DF_VDocEvent_At DEFAULT SYSUTCDATETIME(),
        detail_json    NVARCHAR(1000)   NULL CONSTRAINT CK_VDocEvent_Json CHECK (detail_json IS NULL OR ISJSON(detail_json) = 1)
    );
    CREATE INDEX IX_VDocEvent_Doc ON vendor.tbl_Vendor_Document_Event (document_id, at);
    PRINT N'1d. Created vendor.tbl_Vendor_Document_Event.';
END ELSE PRINT N'1d. tbl_Vendor_Document_Event exists.';

IF OBJECT_ID(N'vendor.tbl_Vendor_Document_Reminder', N'U') IS NULL
BEGIN
    CREATE TABLE vendor.tbl_Vendor_Document_Reminder (
        document_id  UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_VDocRem_Doc REFERENCES vendor.tbl_Vendor_Document (document_id),
        remind_day   SMALLINT         NOT NULL CONSTRAINT CK_VDocRem_Day CHECK (remind_day BETWEEN 0 AND 365),  -- 0 = the expiry day
        sent_at      DATETIME2(3)     NOT NULL CONSTRAINT DF_VDocRem_At DEFAULT SYSUTCDATETIME(),
        CONSTRAINT PK_VDocRem PRIMARY KEY (document_id, remind_day)
    );
    PRINT N'1e. Created vendor.tbl_Vendor_Document_Reminder.';
END ELSE PRINT N'1e. tbl_Vendor_Document_Reminder exists.';

IF OBJECT_ID(N'vendor.tbl_Vendor_User_Preference', N'U') IS NULL
BEGIN
    CREATE TABLE vendor.tbl_Vendor_User_Preference (
        user_id              UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_VUserPref PRIMARY KEY
                             CONSTRAINT FK_VUserPref_User REFERENCES auth.tbl_Users (user_id),
        language             CHAR(2)          NULL CONSTRAINT CK_VUserPref_Lang CHECK (language IN ('en','ar')),
        email_notifications  BIT              NOT NULL CONSTRAINT DF_VUserPref_Email DEFAULT 1,
        modified_at          DATETIME2(3)     NOT NULL CONSTRAINT DF_VUserPref_At DEFAULT SYSUTCDATETIME(),
        row_ver              ROWVERSION
    );
    PRINT N'1f. Created vendor.tbl_Vendor_User_Preference.';
END ELSE PRINT N'1f. tbl_Vendor_User_Preference exists.';

IF COL_LENGTH(N'masters.tbl_Sourcing_Decline_Reasons', N'label_ar') IS NULL
BEGIN
    ALTER TABLE masters.tbl_Sourcing_Decline_Reasons ADD label_ar NVARCHAR(100) NULL;
    PRINT N'1g. Added tbl_Sourcing_Decline_Reasons.label_ar.';
END ELSE PRINT N'1g. tbl_Sourcing_Decline_Reasons.label_ar exists.';

COMMIT TRANSACTION;
GO

/* ---------- Part 2: Arabic decline labels (only where empty) ---------- */
UPDATE r
   SET r.label_ar = v.ar
  FROM masters.tbl_Sourcing_Decline_Reasons r
  JOIN (VALUES ('NO_SUITABLE_CANDIDATES', N'لا يوجد مرشحون مناسبون'),
               ('RATE_NOT_VIABLE',        N'السعر غير مناسب'),
               ('NO_CAPACITY',            N'لا تتوفر لدينا القدرة حالياً'),
               ('OTHER',                  N'أخرى')) AS v (c, ar)
    ON v.c = r.reason_code
 WHERE r.label_ar IS NULL;
PRINT N'2a. Arabic decline labels: ' + CAST(@@ROWCOUNT AS NVARCHAR(10)) + N' row(s) filled.';
GO

/* ---------- Part 3: triggers ---------- */
CREATE OR ALTER TRIGGER masters.TR_Vendor_Document_Requirement_History_Append_Only
ON masters.tbl_Vendor_Document_Requirement_History AFTER UPDATE, DELETE
AS BEGIN SET NOCOUNT ON; THROW 55993, N'Vendor document requirement history is append-only.', 1; END;
GO
CREATE OR ALTER TRIGGER vendor.TR_Vendor_Document_Event_Append_Only
ON vendor.tbl_Vendor_Document_Event AFTER UPDATE, DELETE
AS BEGIN SET NOCOUNT ON; THROW 55993, N'Vendor document events are append-only.', 1; END;
GO
CREATE OR ALTER TRIGGER masters.TR_Vendor_Document_Requirement_Code_Locked
ON masters.tbl_Vendor_Document_Requirement AFTER UPDATE
AS BEGIN
    SET NOCOUNT ON;
    IF UPDATE(code) OR UPDATE(scope)
       IF EXISTS (SELECT 1 FROM inserted i JOIN deleted d ON d.requirement_id = i.requirement_id
                   WHERE i.code <> d.code OR i.scope <> d.scope)
          THROW 55994, N'A requirement''s code and scope cannot be changed.', 1;
END;
GO

/* ---------- Part 4: check ---------- */
SELECT 'tbl_Vendor_Document_Requirement' AS item, CASE WHEN OBJECT_ID(N'masters.tbl_Vendor_Document_Requirement', N'U') IS NULL THEN NULL ELSE 1 END AS present
UNION ALL SELECT 'tbl_Vendor_Document_Requirement_History', CASE WHEN OBJECT_ID(N'masters.tbl_Vendor_Document_Requirement_History', N'U') IS NULL THEN NULL ELSE 1 END
UNION ALL SELECT 'tbl_Vendor_Document',          CASE WHEN OBJECT_ID(N'vendor.tbl_Vendor_Document', N'U') IS NULL THEN NULL ELSE 1 END
UNION ALL SELECT 'tbl_Vendor_Document_Event',    CASE WHEN OBJECT_ID(N'vendor.tbl_Vendor_Document_Event', N'U') IS NULL THEN NULL ELSE 1 END
UNION ALL SELECT 'tbl_Vendor_Document_Reminder', CASE WHEN OBJECT_ID(N'vendor.tbl_Vendor_Document_Reminder', N'U') IS NULL THEN NULL ELSE 1 END
UNION ALL SELECT 'tbl_Vendor_User_Preference',   CASE WHEN OBJECT_ID(N'vendor.tbl_Vendor_User_Preference', N'U') IS NULL THEN NULL ELSE 1 END
UNION ALL SELECT 'Decline_Reasons.label_ar',     COL_LENGTH(N'masters.tbl_Sourcing_Decline_Reasons', N'label_ar')
UNION ALL SELECT 'Decline reasons without label_ar', (SELECT COUNT(*) FROM masters.tbl_Sourcing_Decline_Reasons WHERE label_ar IS NULL)
UNION ALL SELECT 'TR_Vendor_Document_Event_Append_Only', CASE WHEN OBJECT_ID(N'vendor.TR_Vendor_Document_Event_Append_Only', N'TR') IS NULL THEN NULL ELSE 1 END
UNION ALL SELECT 'TR_Vendor_Document_Requirement_Code_Locked', CASE WHEN OBJECT_ID(N'masters.TR_Vendor_Document_Requirement_Code_Locked', N'TR') IS NULL THEN NULL ELSE 1 END;

IF OBJECT_ID(N'masters.tbl_Vendor_Document_Requirement', N'U') IS NULL
   OR OBJECT_ID(N'vendor.tbl_Vendor_Document', N'U') IS NULL
   OR OBJECT_ID(N'vendor.tbl_Vendor_User_Preference', N'U') IS NULL
   OR COL_LENGTH(N'masters.tbl_Sourcing_Decline_Reasons', N'label_ar') IS NULL
   OR OBJECT_ID(N'vendor.TR_Vendor_Document_Event_Append_Only', N'TR') IS NULL
   OR OBJECT_ID(N'masters.TR_Vendor_Document_Requirement_Code_Locked', N'TR') IS NULL
    THROW 55992, N'File vendor-portal-01 check failed: see the table above.', 1;

PRINT N'File vendor-portal-01 done.';
GO
SET NOEXEC OFF;
