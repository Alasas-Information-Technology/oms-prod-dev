/* =====================================================================
   Sourcing: CV drafts, for sending several CVs at once with details read
   from the CV (26 Nov 2026)
   Database : DIEZ-BUILD-DB (development)
   Source   : SOURCING-BULK-CV-AND-PREFILL.md section 6

   STATUS: written on 26 Nov 2026. NOT yet run on SQL Server by the author.
   Run it after BC0 says "File sourcing-02 fits: yes".

   WHAT IT DOES
     Part 1 (one transaction)
       new  sourcing.tbl_Cv_Drafts   one row per CV file added by a vendor
     Part 2  check
   Nothing existing is changed. Email and mobile are never stored here
   (rule R33): there are no columns for them.
   Settings keys are added by code (registry merge), not by this file.

   HOW TO RUN
     Take a dated copy first. Run the whole file. Safe to run again.

   UNDO (only if needed)
     DROP TABLE sourcing.tbl_Cv_Drafts;

   ERRORS
     55971  (printed, the rest is skipped) a table or column this file needs
            is missing. Nothing changed.
     55972  the final check failed.
   ===================================================================== */
SET NOCOUNT ON;
SET XACT_ABORT ON;

/* ---------- Part 0: preflight ---------- */
DECLARE @missing NVARCHAR(1200) = N'';
IF OBJECT_ID(N'sourcing.tbl_Invitations', N'U') IS NULL              SET @missing += N' sourcing.tbl_Invitations';
IF OBJECT_ID(N'sourcing.tbl_Sourcing_Cases', N'U') IS NULL           SET @missing += N' sourcing.tbl_Sourcing_Cases';
IF OBJECT_ID(N'sourcing.tbl_Candidates', N'U') IS NULL               SET @missing += N' sourcing.tbl_Candidates';
IF OBJECT_ID(N'sourcing.tbl_Candidate_Files', N'U') IS NULL          SET @missing += N' sourcing.tbl_Candidate_Files';
IF COL_LENGTH(N'sourcing.tbl_Candidate_Files', N'purged_at') IS NULL SET @missing += N' tbl_Candidate_Files.purged_at';
IF COL_LENGTH(N'sourcing.tbl_Candidates', N'candidate_id') IS NULL   SET @missing += N' tbl_Candidates.candidate_id';
IF OBJECT_ID(N'vendor.tbl_Vendors', N'U') IS NULL                    SET @missing += N' vendor.tbl_Vendors';
IF OBJECT_ID(N'auth.tbl_Users', N'U') IS NULL                        SET @missing += N' auth.tbl_Users';
IF @missing <> N''
BEGIN
    DECLARE @m1 NVARCHAR(1400) = N'55971 Cannot run:' + @missing + N'. Nothing was changed.';
    RAISERROR(@m1, 16, 1);
    SET NOEXEC ON;
END;
GO

/* ---------- Part 1: table ---------- */
BEGIN TRANSACTION;

IF OBJECT_ID(N'sourcing.tbl_Cv_Drafts', N'U') IS NULL
BEGIN
    CREATE TABLE sourcing.tbl_Cv_Drafts (
        draft_id              UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_CvDraft_Id DEFAULT NEWSEQUENTIALID(),
        invitation_id         UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_CvDraft_Inv    REFERENCES sourcing.tbl_Invitations (invitation_id),
        case_id               UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_CvDraft_Case   REFERENCES sourcing.tbl_Sourcing_Cases (case_id),
        vendor_id             UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_CvDraft_Vendor REFERENCES vendor.tbl_Vendors (vendor_id),
        uploaded_by           UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_CvDraft_By     REFERENCES auth.tbl_Users (user_id),
        file_id               UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_CvDraft_File   REFERENCES sourcing.tbl_Candidate_Files (file_id),
        file_hash             BINARY(32)       NOT NULL,
        status                VARCHAR(10)      NOT NULL CONSTRAINT DF_CvDraft_Status DEFAULT 'DRAFT'
                              CONSTRAINT CK_CvDraft_Status CHECK (status IN ('DRAFT','SENT','DISCARDED','EXPIRED')),
        parse_status          VARCHAR(8)       NOT NULL CONSTRAINT DF_CvDraft_Parse DEFAULT 'READING'
                              CONSTRAINT CK_CvDraft_Parse CHECK (parse_status IN ('READING','READY','NO_TEXT','FAILED','OFF')),
        parse_source          VARCHAR(8)       NULL CONSTRAINT CK_CvDraft_Source CHECK (parse_source IN ('RULES','RULES_AI')),
        parsed_at             DATETIME2(3)     NULL,
        suggestions_json      NVARCHAR(4000)   NULL CONSTRAINT CK_CvDraft_SuggJson CHECK (suggestions_json IS NULL OR ISJSON(suggestions_json) = 1),
        fields_json           NVARCHAR(4000)   NULL CONSTRAINT CK_CvDraft_FieldsJson CHECK (fields_json IS NULL OR ISJSON(fields_json) = 1),
        last_error_json       NVARCHAR(2000)   NULL CONSTRAINT CK_CvDraft_ErrJson CHECK (last_error_json IS NULL OR ISJSON(last_error_json) = 1),
        candidate_id          UNIQUEIDENTIFIER NULL CONSTRAINT FK_CvDraft_Cand    REFERENCES sourcing.tbl_Candidates (candidate_id),
        replaces_candidate_id UNIQUEIDENTIFIER NULL CONSTRAINT FK_CvDraft_Replace REFERENCES sourcing.tbl_Candidates (candidate_id),
        created_at            DATETIME2(3)     NOT NULL CONSTRAINT DF_CvDraft_Created DEFAULT SYSUTCDATETIME(),
        modified_at           DATETIME2(3)     NULL,
        expires_at            DATETIME2(3)     NOT NULL,
        sent_at               DATETIME2(3)     NULL,
        row_ver               ROWVERSION,
        CONSTRAINT PK_CvDraft PRIMARY KEY (draft_id),
        CONSTRAINT CK_CvDraft_Sent CHECK ((status = 'SENT' AND candidate_id IS NOT NULL AND sent_at IS NOT NULL)
                                       OR (status <> 'SENT' AND candidate_id IS NULL))
    );
    CREATE INDEX IX_CvDraft_Invitation ON sourcing.tbl_Cv_Drafts (invitation_id, status, created_at);
    CREATE INDEX IX_CvDraft_Expiry     ON sourcing.tbl_Cv_Drafts (expires_at) WHERE status = 'DRAFT';
    CREATE INDEX IX_CvDraft_Reading    ON sourcing.tbl_Cv_Drafts (created_at) WHERE parse_status = 'READING' AND status = 'DRAFT';
    CREATE INDEX IX_CvDraft_FileHash   ON sourcing.tbl_Cv_Drafts (invitation_id, file_hash) WHERE status = 'DRAFT';
    CREATE UNIQUE INDEX UX_CvDraft_Candidate ON sourcing.tbl_Cv_Drafts (candidate_id) WHERE candidate_id IS NOT NULL;
    PRINT N'1a. Created sourcing.tbl_Cv_Drafts.';
END ELSE PRINT N'1a. tbl_Cv_Drafts exists.';

COMMIT TRANSACTION;
GO

/* ---------- Part 2: check ---------- */
SELECT 'tbl_Cv_Drafts' AS item, CASE WHEN OBJECT_ID(N'sourcing.tbl_Cv_Drafts', N'U') IS NULL THEN NULL ELSE 1 END AS present
UNION ALL SELECT 'UX_CvDraft_Candidate', CASE WHEN EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_CvDraft_Candidate' AND object_id = OBJECT_ID(N'sourcing.tbl_Cv_Drafts')) THEN 1 END;

IF OBJECT_ID(N'sourcing.tbl_Cv_Drafts', N'U') IS NULL
    THROW 55972, N'File sourcing-02 check failed: see the table above.', 1;

PRINT N'File sourcing-02 done.';
GO
SET NOEXEC OFF;
