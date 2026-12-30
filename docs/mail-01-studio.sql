/* =====================================================================
   mail-01-studio.sql                                     30 Dec 2026
   The email studio (EMAIL-STUDIO-30-DEC.md).

   What it creates, in a new schema "mail":
     tbl_Sender            SMTP and Microsoft 365 (Graph) senders. Never a
                           password or secret: only the NAME of the
                           environment variable that holds it.
     tbl_Sender_Route      which sender each email category uses
     tbl_Asset             images for layouts and templates (the bytes are
                           in file storage, container mail-assets)
     tbl_Layout            shared layouts (header, logo, colours, footer)
     tbl_Layout_Version    their versions, per language (en, ar)
     tbl_Template          every email: system emails and broadcast templates
     tbl_Template_Variant  alternative versions per audience (the DEFAULT
                           variant plus user type, role, vendor group or
                           org unit variants)
     tbl_Template_Version  versions per variant and language: subject, blocks
                           or HTML, plain text; draft, published, archived
     tbl_Message           one row per email sent or skipped (never the body
                           or the values, only the variable names)
     tbl_Outbox            emails waiting to go (values encrypted, row deleted
                           once sent)
     tbl_Broadcast         custom emails sent to a chosen audience
   Published and archived versions can't be changed or deleted (trigger);
   only their status moves (publish, archive, roll back).
   Permissions: PLATFORM_EMAIL_MANAGE (platform owner), EMAIL_TEMPLATE_EDIT
   and EMAIL_LOG_VIEW (also Super administrator).
   One row: the DEFAULT layout (its first version comes from the app).

   Needs admin-01-hierarchy.sql. Then run qa-05-e2e-purge-v5.sql on
   DIEZ-BUILD-DB (the purge learns the mail tables).
   Rules: preflight; one transaction with XACT_ABORT; idempotent; checks
   before COMMIT. Run the whole file. No GO.
   Errors: 57701 preflight, 57702 check before COMMIT, 57703 immutable.
   ===================================================================== */
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF COL_LENGTH(N'masters.tbl_Roles', N'role_rank') IS NULL
    THROW 57701, N'Run admin-01-hierarchy.sql first. Nothing was changed.', 1;
IF NOT EXISTS (SELECT 1 FROM masters.tbl_Roles WHERE role_code = N'PLATFORM_OWNER' AND is_active = 1)
   OR NOT EXISTS (SELECT 1 FROM masters.tbl_Roles WHERE role_code = N'SUPER_ADMIN' AND is_active = 1)
    THROW 57701, N'PLATFORM_OWNER or SUPER_ADMIN is missing. Nothing was changed.', 1;

BEGIN TRAN;

IF SCHEMA_ID(N'mail') IS NULL EXEC (N'CREATE SCHEMA mail AUTHORIZATION dbo');

/* ---------- senders ---------- */
IF OBJECT_ID(N'mail.tbl_Sender', N'U') IS NULL
    EXEC (N'CREATE TABLE mail.tbl_Sender (
        sender_id         UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_MailSender_Id DEFAULT (NEWSEQUENTIALID()) CONSTRAINT PK_MailSender PRIMARY KEY,
        name              NVARCHAR(100)    NOT NULL CONSTRAINT UQ_MailSender_Name UNIQUE,
        kind              VARCHAR(10)      NOT NULL CONSTRAINT CK_MailSender_Kind CHECK (kind IN (''SMTP'', ''GRAPH'')),
        from_name         NVARCHAR(150)    NOT NULL,
        from_address      NVARCHAR(255)    NOT NULL,
        reply_to          NVARCHAR(255)    NULL,
        smtp_host         VARCHAR(255)     NULL,
        smtp_port         INT              NULL CONSTRAINT CK_MailSender_Port CHECK (smtp_port BETWEEN 1 AND 65535),
        smtp_security     VARCHAR(10)      NULL CONSTRAINT CK_MailSender_Sec CHECK (smtp_security IN (''NONE'', ''STARTTLS'', ''TLS'')),
        smtp_username     NVARCHAR(255)    NULL,
        graph_tenant_id   VARCHAR(64)      NULL,
        graph_client_id   VARCHAR(64)      NULL,
        graph_mailbox     NVARCHAR(255)    NULL,
        secret_env_name   VARCHAR(100)     NOT NULL CONSTRAINT CK_MailSender_Env CHECK (secret_env_name NOT LIKE ''%[^A-Z0-9_]%'' AND LEN(secret_env_name) >= 3),
        is_default        BIT              NOT NULL CONSTRAINT DF_MailSender_Default DEFAULT (0),
        is_active         BIT              NOT NULL CONSTRAINT DF_MailSender_Active DEFAULT (1),
        last_test_at      DATETIME2(3)     NULL,
        last_test_result  VARCHAR(10)      NULL CONSTRAINT CK_MailSender_Test CHECK (last_test_result IN (''OK'', ''FAILED'')),
        last_test_message NVARCHAR(400)    NULL,
        created_at        DATETIME2(3)     NOT NULL CONSTRAINT DF_MailSender_Created DEFAULT (SYSUTCDATETIME()),
        created_by        UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailSender_CreatedBy REFERENCES auth.tbl_Users (user_id),
        updated_at        DATETIME2(3)     NULL,
        updated_by        UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailSender_UpdatedBy REFERENCES auth.tbl_Users (user_id),
        row_ver           ROWVERSION       NOT NULL,
        CONSTRAINT CK_MailSender_Smtp  CHECK (kind <> ''SMTP''  OR (smtp_host IS NOT NULL AND smtp_port IS NOT NULL AND smtp_security IS NOT NULL)),
        CONSTRAINT CK_MailSender_Graph CHECK (kind <> ''GRAPH'' OR (graph_tenant_id IS NOT NULL AND graph_client_id IS NOT NULL AND graph_mailbox IS NOT NULL)))');
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_MailSender_OneDefault')
    EXEC (N'CREATE UNIQUE INDEX UX_MailSender_OneDefault ON mail.tbl_Sender (is_default) WHERE is_default = 1 AND is_active = 1');

IF OBJECT_ID(N'mail.tbl_Sender_Route', N'U') IS NULL
    EXEC (N'CREATE TABLE mail.tbl_Sender_Route (
        category    VARCHAR(30)      NOT NULL CONSTRAINT PK_MailRoute PRIMARY KEY
                    CONSTRAINT CK_MailRoute_Cat CHECK (category NOT LIKE ''%[^A-Z_]%''),
        sender_id   UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_MailRoute_Sender REFERENCES mail.tbl_Sender (sender_id),
        updated_at  DATETIME2(3)     NOT NULL CONSTRAINT DF_MailRoute_At DEFAULT (SYSUTCDATETIME()),
        updated_by  UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailRoute_By REFERENCES auth.tbl_Users (user_id))');

/* ---------- assets ---------- */
IF OBJECT_ID(N'mail.tbl_Asset', N'U') IS NULL
    EXEC (N'CREATE TABLE mail.tbl_Asset (
        asset_id     UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_MailAsset_Id DEFAULT (NEWSEQUENTIALID()) CONSTRAINT PK_MailAsset PRIMARY KEY,
        name         NVARCHAR(150)    NOT NULL,
        content_type VARCHAR(20)      NOT NULL CONSTRAINT CK_MailAsset_Type CHECK (content_type IN (''image/png'', ''image/jpeg'', ''image/gif'')),
        size_bytes   INT              NOT NULL CONSTRAINT CK_MailAsset_Size CHECK (size_bytes BETWEEN 1 AND 1048576),
        width_px     INT              NULL,
        height_px    INT              NULL,
        storage_key  VARCHAR(400)     NOT NULL,
        sha256       CHAR(64)         NOT NULL,
        is_active    BIT              NOT NULL CONSTRAINT DF_MailAsset_Active DEFAULT (1),
        created_at   DATETIME2(3)     NOT NULL CONSTRAINT DF_MailAsset_Created DEFAULT (SYSUTCDATETIME()),
        created_by   UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailAsset_By REFERENCES auth.tbl_Users (user_id),
        updated_at   DATETIME2(3)     NULL,
        updated_by   UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailAsset_UpdatedBy REFERENCES auth.tbl_Users (user_id))');

/* ---------- layouts ---------- */
IF OBJECT_ID(N'mail.tbl_Layout', N'U') IS NULL
    EXEC (N'CREATE TABLE mail.tbl_Layout (
        layout_id   UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_MailLayout_Id DEFAULT (NEWSEQUENTIALID()) CONSTRAINT PK_MailLayout PRIMARY KEY,
        code        VARCHAR(50)      NOT NULL CONSTRAINT UQ_MailLayout_Code UNIQUE
                    CONSTRAINT CK_MailLayout_Code CHECK (code NOT LIKE ''%[^A-Z0-9_]%''),
        name        NVARCHAR(150)    NOT NULL,
        is_default  BIT              NOT NULL CONSTRAINT DF_MailLayout_Default DEFAULT (0),
        is_active   BIT              NOT NULL CONSTRAINT DF_MailLayout_Active DEFAULT (1),
        created_at  DATETIME2(3)     NOT NULL CONSTRAINT DF_MailLayout_Created DEFAULT (SYSUTCDATETIME()),
        created_by  UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailLayout_CreatedBy REFERENCES auth.tbl_Users (user_id),
        updated_at  DATETIME2(3)     NULL,
        updated_by  UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailLayout_UpdatedBy REFERENCES auth.tbl_Users (user_id),
        row_ver     ROWVERSION       NOT NULL)');
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_MailLayout_OneDefault')
    EXEC (N'CREATE UNIQUE INDEX UX_MailLayout_OneDefault ON mail.tbl_Layout (is_default) WHERE is_default = 1');

IF OBJECT_ID(N'mail.tbl_Layout_Version', N'U') IS NULL
    EXEC (N'CREATE TABLE mail.tbl_Layout_Version (
        layout_version_id UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_MailLayoutVer_Id DEFAULT (NEWSEQUENTIALID()) CONSTRAINT PK_MailLayoutVer PRIMARY KEY,
        layout_id     UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_MailLayoutVer_Layout REFERENCES mail.tbl_Layout (layout_id),
        language      CHAR(2)          NOT NULL CONSTRAINT CK_MailLayoutVer_Lang CHECK (language IN (''en'', ''ar'')),
        version_no    INT              NOT NULL CONSTRAINT CK_MailLayoutVer_No CHECK (version_no >= 1),
        html          NVARCHAR(MAX)    NOT NULL,
        text_body     NVARCHAR(MAX)    NOT NULL,
        branding_json NVARCHAR(MAX)    NOT NULL CONSTRAINT CK_MailLayoutVer_Json CHECK (ISJSON(branding_json) = 1),
        status        VARCHAR(10)      NOT NULL CONSTRAINT DF_MailLayoutVer_Status DEFAULT (''DRAFT'')
                      CONSTRAINT CK_MailLayoutVer_Status CHECK (status IN (''DRAFT'', ''PUBLISHED'', ''ARCHIVED'')),
        change_note   NVARCHAR(300)    NULL,
        created_at    DATETIME2(3)     NOT NULL CONSTRAINT DF_MailLayoutVer_Created DEFAULT (SYSUTCDATETIME()),
        created_by    UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailLayoutVer_CreatedBy REFERENCES auth.tbl_Users (user_id),
        updated_at    DATETIME2(3)     NULL,
        updated_by    UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailLayoutVer_UpdatedBy REFERENCES auth.tbl_Users (user_id),
        published_at  DATETIME2(3)     NULL,
        published_by  UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailLayoutVer_PublishedBy REFERENCES auth.tbl_Users (user_id),
        CONSTRAINT UQ_MailLayoutVer UNIQUE (layout_id, language, version_no),
        CONSTRAINT CK_MailLayoutVer_Note CHECK (status = ''DRAFT'' OR LEN(LTRIM(RTRIM(ISNULL(change_note, N'''')))) >= 3))');
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_MailLayoutVer_OnePublished')
    EXEC (N'CREATE UNIQUE INDEX UX_MailLayoutVer_OnePublished ON mail.tbl_Layout_Version (layout_id, language) WHERE status = ''PUBLISHED''');

/* ---------- templates ---------- */
IF OBJECT_ID(N'mail.tbl_Template', N'U') IS NULL
    EXEC (N'CREATE TABLE mail.tbl_Template (
        template_id  UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_MailTpl_Id DEFAULT (NEWSEQUENTIALID()) CONSTRAINT PK_MailTpl PRIMARY KEY,
        code         VARCHAR(60)      NOT NULL CONSTRAINT UQ_MailTpl_Code UNIQUE
                     CONSTRAINT CK_MailTpl_Code CHECK (code NOT LIKE ''%[^A-Z0-9_]%''),
        name         NVARCHAR(150)    NOT NULL,
        description  NVARCHAR(400)    NULL,
        category     VARCHAR(30)      NOT NULL CONSTRAINT CK_MailTpl_Cat CHECK (category NOT LIKE ''%[^A-Z_]%''),
        kind         VARCHAR(10)      NOT NULL CONSTRAINT CK_MailTpl_Kind CHECK (kind IN (''SYSTEM'', ''BROADCAST'')),
        is_security  BIT              NOT NULL CONSTRAINT DF_MailTpl_Security DEFAULT (0),
        is_enabled   BIT              NOT NULL CONSTRAINT DF_MailTpl_Enabled DEFAULT (1),
        layout_id    UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailTpl_Layout REFERENCES mail.tbl_Layout (layout_id),
        is_active    BIT              NOT NULL CONSTRAINT DF_MailTpl_Active DEFAULT (1),
        created_at   DATETIME2(3)     NOT NULL CONSTRAINT DF_MailTpl_Created DEFAULT (SYSUTCDATETIME()),
        created_by   UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailTpl_CreatedBy REFERENCES auth.tbl_Users (user_id),
        updated_at   DATETIME2(3)     NULL,
        updated_by   UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailTpl_UpdatedBy REFERENCES auth.tbl_Users (user_id),
        row_ver      ROWVERSION       NOT NULL,
        CONSTRAINT CK_MailTpl_SecurityOn CHECK (is_security = 0 OR (is_enabled = 1 AND kind = ''SYSTEM'')))');

IF OBJECT_ID(N'mail.tbl_Template_Variant', N'U') IS NULL
    EXEC (N'CREATE TABLE mail.tbl_Template_Variant (
        variant_id     UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_MailVar_Id DEFAULT (NEWSEQUENTIALID()) CONSTRAINT PK_MailVar PRIMARY KEY,
        template_id    UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_MailVar_Tpl REFERENCES mail.tbl_Template (template_id),
        name           NVARCHAR(100)    NOT NULL,
        audience_kind  VARCHAR(15)      NOT NULL CONSTRAINT CK_MailVar_Kind CHECK (audience_kind IN (''DEFAULT'', ''USER_TYPE'', ''ROLE'', ''VENDOR_GROUP'', ''ORG_UNIT'')),
        audience_value NVARCHAR(100)    NULL,
        priority       SMALLINT         NOT NULL CONSTRAINT DF_MailVar_Prio DEFAULT (100),
        is_active      BIT              NOT NULL CONSTRAINT DF_MailVar_Active DEFAULT (1),
        created_at     DATETIME2(3)     NOT NULL CONSTRAINT DF_MailVar_Created DEFAULT (SYSUTCDATETIME()),
        created_by     UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailVar_CreatedBy REFERENCES auth.tbl_Users (user_id),
        updated_at     DATETIME2(3)     NULL,
        updated_by     UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailVar_UpdatedBy REFERENCES auth.tbl_Users (user_id),
        row_ver        ROWVERSION       NOT NULL,
        CONSTRAINT CK_MailVar_Value CHECK ((audience_kind = ''DEFAULT'' AND audience_value IS NULL) OR (audience_kind <> ''DEFAULT'' AND audience_value IS NOT NULL)))');
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_MailVar_OneDefault')
    EXEC (N'CREATE UNIQUE INDEX UX_MailVar_OneDefault ON mail.tbl_Template_Variant (template_id) WHERE audience_kind = ''DEFAULT''');
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_MailVar_Audience')
    EXEC (N'CREATE UNIQUE INDEX UX_MailVar_Audience ON mail.tbl_Template_Variant (template_id, audience_kind, audience_value) WHERE audience_kind <> ''DEFAULT'' AND is_active = 1');

IF OBJECT_ID(N'mail.tbl_Template_Version', N'U') IS NULL
    EXEC (N'CREATE TABLE mail.tbl_Template_Version (
        version_id    UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_MailVer_Id DEFAULT (NEWSEQUENTIALID()) CONSTRAINT PK_MailVer PRIMARY KEY,
        variant_id    UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_MailVer_Var REFERENCES mail.tbl_Template_Variant (variant_id),
        language      CHAR(2)          NOT NULL CONSTRAINT CK_MailVer_Lang CHECK (language IN (''en'', ''ar'')),
        version_no    INT              NOT NULL CONSTRAINT CK_MailVer_No CHECK (version_no >= 1),
        editor_mode   VARCHAR(6)       NOT NULL CONSTRAINT CK_MailVer_Mode CHECK (editor_mode IN (''BLOCKS'', ''HTML'')),
        subject       NVARCHAR(300)    NOT NULL,
        blocks_json   NVARCHAR(MAX)    NULL CONSTRAINT CK_MailVer_Json CHECK (blocks_json IS NULL OR ISJSON(blocks_json) = 1),
        html          NVARCHAR(MAX)    NOT NULL,
        text_body     NVARCHAR(MAX)    NOT NULL,
        status        VARCHAR(10)      NOT NULL CONSTRAINT DF_MailVer_Status DEFAULT (''DRAFT'')
                      CONSTRAINT CK_MailVer_Status CHECK (status IN (''DRAFT'', ''PUBLISHED'', ''ARCHIVED'')),
        change_note   NVARCHAR(300)    NULL,
        based_on_version_id UNIQUEIDENTIFIER NULL,
        created_at    DATETIME2(3)     NOT NULL CONSTRAINT DF_MailVer_Created DEFAULT (SYSUTCDATETIME()),
        created_by    UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailVer_CreatedBy REFERENCES auth.tbl_Users (user_id),
        updated_at    DATETIME2(3)     NULL,
        updated_by    UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailVer_UpdatedBy REFERENCES auth.tbl_Users (user_id),
        published_at  DATETIME2(3)     NULL,
        published_by  UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailVer_PublishedBy REFERENCES auth.tbl_Users (user_id),
        CONSTRAINT UQ_MailVer UNIQUE (variant_id, language, version_no),
        CONSTRAINT CK_MailVer_Blocks CHECK (editor_mode <> ''BLOCKS'' OR blocks_json IS NOT NULL),
        CONSTRAINT CK_MailVer_Note CHECK (status = ''DRAFT'' OR LEN(LTRIM(RTRIM(ISNULL(change_note, N'''')))) >= 3))');
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_MailVer_OnePublished')
    EXEC (N'CREATE UNIQUE INDEX UX_MailVer_OnePublished ON mail.tbl_Template_Version (variant_id, language) WHERE status = ''PUBLISHED''');

/* published and archived versions are frozen: only their status may change */
IF OBJECT_ID(N'mail.TR_MailVer_Frozen', N'TR') IS NULL
    EXEC (N'CREATE TRIGGER mail.TR_MailVer_Frozen ON mail.tbl_Template_Version AFTER UPDATE, DELETE AS
    BEGIN
        SET NOCOUNT ON;
        IF NOT EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted WHERE status <> ''DRAFT'')
            THROW 57703, N''A published or archived email version can''''t be deleted.'', 1;
        IF EXISTS (SELECT 1 FROM inserted i JOIN deleted d ON d.version_id = i.version_id
                   WHERE d.status <> ''DRAFT''
                     AND (i.subject <> d.subject OR i.html <> d.html OR i.text_body <> d.text_body
                          OR ISNULL(i.blocks_json, N'''') <> ISNULL(d.blocks_json, N'''') OR i.editor_mode <> d.editor_mode
                          OR i.language <> d.language OR i.version_no <> d.version_no OR i.variant_id <> d.variant_id
                          OR i.status = ''DRAFT''))
            THROW 57703, N''A published or archived email version can''''t be changed; make a new version.'', 1;
    END');

IF OBJECT_ID(N'mail.TR_MailLayoutVer_Frozen', N'TR') IS NULL
    EXEC (N'CREATE TRIGGER mail.TR_MailLayoutVer_Frozen ON mail.tbl_Layout_Version AFTER UPDATE, DELETE AS
    BEGIN
        SET NOCOUNT ON;
        IF NOT EXISTS (SELECT 1 FROM inserted) AND EXISTS (SELECT 1 FROM deleted WHERE status <> ''DRAFT'')
            THROW 57703, N''A published or archived layout version can''''t be deleted.'', 1;
        IF EXISTS (SELECT 1 FROM inserted i JOIN deleted d ON d.layout_version_id = i.layout_version_id
                   WHERE d.status <> ''DRAFT''
                     AND (i.html <> d.html OR i.text_body <> d.text_body OR i.branding_json <> d.branding_json
                          OR i.language <> d.language OR i.version_no <> d.version_no OR i.layout_id <> d.layout_id
                          OR i.status = ''DRAFT''))
            THROW 57703, N''A published or archived layout version can''''t be changed; make a new version.'', 1;
    END');

/* ---------- broadcasts ---------- */
IF OBJECT_ID(N'mail.tbl_Broadcast', N'U') IS NULL
    EXEC (N'CREATE TABLE mail.tbl_Broadcast (
        broadcast_id        UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_MailBc_Id DEFAULT (NEWSEQUENTIALID()) CONSTRAINT PK_MailBc PRIMARY KEY,
        title               NVARCHAR(150)    NOT NULL,
        template_id         UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_MailBc_Tpl REFERENCES mail.tbl_Template (template_id),
        audience_json       NVARCHAR(MAX)    NOT NULL CONSTRAINT CK_MailBc_Json CHECK (ISJSON(audience_json) = 1),
        recipient_count     INT              NULL,
        status              VARCHAR(10)      NOT NULL CONSTRAINT DF_MailBc_Status DEFAULT (''DRAFT'')
                            CONSTRAINT CK_MailBc_Status CHECK (status IN (''DRAFT'', ''SCHEDULED'', ''SENDING'', ''SENT'', ''CANCELLED'')),
        scheduled_for       DATETIME2(3)     NULL,
        throttle_per_minute INT              NOT NULL CONSTRAINT DF_MailBc_Throttle DEFAULT (60)
                            CONSTRAINT CK_MailBc_Throttle CHECK (throttle_per_minute BETWEEN 1 AND 600),
        started_at          DATETIME2(3)     NULL,
        finished_at         DATETIME2(3)     NULL,
        created_at          DATETIME2(3)     NOT NULL CONSTRAINT DF_MailBc_Created DEFAULT (SYSUTCDATETIME()),
        created_by          UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailBc_CreatedBy REFERENCES auth.tbl_Users (user_id),
        updated_at          DATETIME2(3)     NULL,
        updated_by          UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailBc_UpdatedBy REFERENCES auth.tbl_Users (user_id),
        row_ver             ROWVERSION       NOT NULL,
        CONSTRAINT CK_MailBc_Scheduled CHECK (status <> ''SCHEDULED'' OR scheduled_for IS NOT NULL))');

/* ---------- messages and outbox ---------- */
IF OBJECT_ID(N'mail.tbl_Message', N'U') IS NULL
    EXEC (N'CREATE TABLE mail.tbl_Message (
        message_id          UNIQUEIDENTIFIER NOT NULL CONSTRAINT DF_MailMsg_Id DEFAULT (NEWSEQUENTIALID()) CONSTRAINT PK_MailMsg PRIMARY KEY,
        template_id         UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_MailMsg_Tpl REFERENCES mail.tbl_Template (template_id),
        variant_id          UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailMsg_Var REFERENCES mail.tbl_Template_Variant (variant_id),
        version_id          UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailMsg_Ver REFERENCES mail.tbl_Template_Version (version_id),
        used_code_default   BIT              NOT NULL CONSTRAINT DF_MailMsg_CodeDefault DEFAULT (0),
        language            CHAR(2)          NOT NULL CONSTRAINT CK_MailMsg_Lang CHECK (language IN (''en'', ''ar'')),
        category            VARCHAR(30)      NOT NULL,
        recipient_user_id   UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailMsg_Recipient REFERENCES auth.tbl_Users (user_id),
        recipient_masked    NVARCHAR(100)    NOT NULL,
        recipient_hash      CHAR(64)         NOT NULL,
        sender_id           UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailMsg_Sender REFERENCES mail.tbl_Sender (sender_id),
        broadcast_id        UNIQUEIDENTIFIER NULL CONSTRAINT FK_MailMsg_Bc REFERENCES mail.tbl_Broadcast (broadcast_id),
        status              VARCHAR(20)      NOT NULL CONSTRAINT CK_MailMsg_Status CHECK (status IN
                            (''QUEUED'', ''SENT'', ''FAILED'', ''SKIPPED_DISABLED'', ''SKIPPED_NOT_ALLOWED'', ''SKIPPED_NO_SENDER'', ''CANCELLED'')),
        provider_message_id NVARCHAR(200)    NULL,
        error_text          NVARCHAR(400)    NULL,
        attempts            INT              NOT NULL CONSTRAINT DF_MailMsg_Attempts DEFAULT (0),
        variable_names      NVARCHAR(1000)   NULL,
        context_type        VARCHAR(40)      NULL,
        context_id          NVARCHAR(64)     NULL,
        queued_at           DATETIME2(3)     NOT NULL CONSTRAINT DF_MailMsg_Queued DEFAULT (SYSUTCDATETIME()),
        sent_at             DATETIME2(3)     NULL,
        updated_at          DATETIME2(3)     NULL)');
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_MailMsg_Status')
    EXEC (N'CREATE INDEX IX_MailMsg_Status ON mail.tbl_Message (status, queued_at)');
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_MailMsg_Recipient')
    EXEC (N'CREATE INDEX IX_MailMsg_Recipient ON mail.tbl_Message (recipient_hash, queued_at)');
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_MailMsg_Broadcast')
    EXEC (N'CREATE INDEX IX_MailMsg_Broadcast ON mail.tbl_Message (broadcast_id) WHERE broadcast_id IS NOT NULL');

IF OBJECT_ID(N'mail.tbl_Outbox', N'U') IS NULL
    EXEC (N'CREATE TABLE mail.tbl_Outbox (
        outbox_id    BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_MailOutbox PRIMARY KEY,
        message_id   UNIQUEIDENTIFIER NOT NULL CONSTRAINT FK_MailOutbox_Msg REFERENCES mail.tbl_Message (message_id)
                     CONSTRAINT UQ_MailOutbox_Msg UNIQUE,
        payload_enc  VARBINARY(MAX)   NOT NULL,
        key_id       VARCHAR(50)      NOT NULL,
        not_before   DATETIME2(3)     NOT NULL CONSTRAINT DF_MailOutbox_NotBefore DEFAULT (SYSUTCDATETIME()),
        locked_until DATETIME2(3)     NULL,
        created_at   DATETIME2(3)     NOT NULL CONSTRAINT DF_MailOutbox_Created DEFAULT (SYSUTCDATETIME()))');
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_MailOutbox_Due')
    EXEC (N'CREATE INDEX IX_MailOutbox_Due ON mail.tbl_Outbox (not_before) INCLUDE (locked_until)');

/* ---------- the default layout (its versions come from the app) ---------- */
EXEC (N'IF NOT EXISTS (SELECT 1 FROM mail.tbl_Layout WHERE code = ''DEFAULT'')
        INSERT INTO mail.tbl_Layout (code, name, is_default) VALUES (''DEFAULT'', N''Default layout'', 1)');

/* ---------- permissions ---------- */
DECLARE @perm TABLE (code NVARCHAR(150), module NVARCHAR(50), descr NVARCHAR(200));
INSERT INTO @perm VALUES
 (N'PLATFORM_EMAIL_MANAGE', N'PLATFORM', N'Manage email senders, layouts, templates, audience versions and broadcasts'),
 (N'EMAIL_TEMPLATE_EDIT',   N'EMAIL',    N'Edit and publish the wording of email templates'),
 (N'EMAIL_LOG_VIEW',        N'EMAIL',    N'See which emails were sent, to whom (masked) and whether they arrived');

INSERT INTO masters.tbl_Permissions (permission_code, module_name, Description, permission_class)
SELECT p.code, p.module, p.descr, N'GLOBAL'
FROM @perm p
WHERE NOT EXISTS (SELECT 1 FROM masters.tbl_Permissions x WHERE x.permission_code = p.code);

INSERT INTO masters.tbl_Role_Permissions (role_id, permission_id)
SELECT r.role_id, x.permission_id
FROM masters.tbl_Roles r
JOIN masters.tbl_Permissions x ON x.permission_code IN (N'PLATFORM_EMAIL_MANAGE', N'EMAIL_TEMPLATE_EDIT', N'EMAIL_LOG_VIEW')
WHERE r.role_code = N'PLATFORM_OWNER'
  AND NOT EXISTS (SELECT 1 FROM masters.tbl_Role_Permissions rp WHERE rp.role_id = r.role_id AND rp.permission_id = x.permission_id);

INSERT INTO masters.tbl_Role_Permissions (role_id, permission_id)
SELECT r.role_id, x.permission_id
FROM masters.tbl_Roles r
JOIN masters.tbl_Permissions x ON x.permission_code IN (N'EMAIL_TEMPLATE_EDIT', N'EMAIL_LOG_VIEW')
WHERE r.role_code = N'SUPER_ADMIN'
  AND NOT EXISTS (SELECT 1 FROM masters.tbl_Role_Permissions rp WHERE rp.role_id = r.role_id AND rp.permission_id = x.permission_id);

/* V. Checks before COMMIT */
DECLARE @msg NVARCHAR(400) = NULL, @n INT;
SELECT @n = COUNT(*) FROM sys.tables WHERE schema_id = SCHEMA_ID(N'mail')
   AND name IN (N'tbl_Sender', N'tbl_Sender_Route', N'tbl_Asset', N'tbl_Layout', N'tbl_Layout_Version', N'tbl_Template',
                N'tbl_Template_Variant', N'tbl_Template_Version', N'tbl_Broadcast', N'tbl_Message', N'tbl_Outbox');
IF @n <> 11 SET @msg = N'not all 11 mail tables exist';
ELSE IF OBJECT_ID(N'mail.TR_MailVer_Frozen', N'TR') IS NULL OR OBJECT_ID(N'mail.TR_MailLayoutVer_Frozen', N'TR') IS NULL
    SET @msg = N'a version trigger is missing';
ELSE IF (SELECT COUNT(*) FROM masters.tbl_Permissions WHERE permission_code IN (N'PLATFORM_EMAIL_MANAGE', N'EMAIL_TEMPLATE_EDIT', N'EMAIL_LOG_VIEW')) <> 3
    SET @msg = N'not all three permissions exist';
ELSE IF EXISTS (SELECT 1 FROM masters.tbl_Role_Permissions rp JOIN masters.tbl_Roles r ON r.role_id = rp.role_id
                JOIN masters.tbl_Permissions x ON x.permission_id = rp.permission_id
                WHERE x.permission_code = N'PLATFORM_EMAIL_MANAGE' AND r.role_code <> N'PLATFORM_OWNER')
    SET @msg = N'PLATFORM_EMAIL_MANAGE is held by a role other than PLATFORM_OWNER';
ELSE
BEGIN
    EXEC sp_executesql N'SELECT @n = COUNT(*) FROM mail.tbl_Layout WHERE code = ''DEFAULT'' AND is_default = 1',
                       N'@n INT OUTPUT', @n = @n OUTPUT;
    IF @n <> 1 SET @msg = N'the DEFAULT layout is missing';
END

IF @msg IS NOT NULL
BEGIN
    SET @msg = N'Check failed before COMMIT: ' + @msg + N'. Nothing was changed.';
    THROW 57702, @msg, 1;
END

COMMIT TRAN;

/* R. Report */
SELECT DB_NAME() AS database_name;
SELECT t.name AS mail_table FROM sys.tables t WHERE t.schema_id = SCHEMA_ID(N'mail') ORDER BY t.name;
SELECT r.role_code, x.permission_code
FROM masters.tbl_Role_Permissions rp
JOIN masters.tbl_Roles r ON r.role_id = rp.role_id
JOIN masters.tbl_Permissions x ON x.permission_id = rp.permission_id
WHERE x.permission_code IN (N'PLATFORM_EMAIL_MANAGE', N'EMAIL_TEMPLATE_EDIT', N'EMAIL_LOG_VIEW')
ORDER BY x.permission_code, r.role_code;
