# Employee documents and files module: FTP storage, versioned folders, date capture (2 Nov 2026)

Scope: the **Documents** section of employee **create, edit and view**, and the **profile photo / avatar**, with files stored on an FTP-family server in one folder per employee, versioned. Backend (NestJS, SQL Server) and frontend (Next.js). It builds on what already exists: EM5 (files and documents on a local-disk provider with `storage_provider / container / key` columns), HV6 (versioned documents, files never deleted), the create redesign (UX4 to UX6), and the detail page redesign (DV0 to DV10).

Visual reference: the Design canvas **Employee Documents Module** (boards *1 · Documents section* and *2 · Add document, versions, photo*). Same rules as before: stand-in colours and sample data in the boards, theme from `globals.css` in the app.

---

## 0. Summary and the things you need to decide first

1. **Protocol.** Plain FTP sends the password and every file unencrypted. These files are Emirates IDs and passports, and the Cybersecurity Architecture v1.2 requires encryption in transit and at rest. So the storage driver speaks **SFTP (preferred) or FTPS (explicit TLS)**. Plain FTP is allowed only when `NODE_ENV=development` **and** `FTP_ALLOW_PLAINTEXT=true`; the app refuses to start otherwise. **Which does your FTP server offer?** (open item 1)
2. **Encrypted before it leaves the backend.** Each file is encrypted with AES-256-GCM (a fresh key per file, wrapped by a master key) before upload. The FTP server only ever holds ciphertext and meaningless file names, so an FTP administrator cannot read an employee's passport. The cost: nobody can open a file straight from the FTP folder; it is read through the application. (open item 2)
3. **The Cybersecurity v1.2 document names Azure Blob or S3 as the document store.** FTP is a deviation from the approved design and needs the client's security sign-off. The storage sits behind the existing provider interface, so Blob can replace it later without touching callers.
4. **Dates from the document: possible, with limits.** A passport's machine-readable zone gives the **expiry date** (and it is checksum-verified) but **not the issue date**. The issue date is printed text and must be read with OCR. UAE ID cards print both dates on the front. So: expiry is usually reliable, "valid from" is a good-effort suggestion, and **a person always confirms**. The system never guesses a date (for example from "10-year passport").
5. **Mandatory documents change an earlier decision.** The create spec said Documents were not required to create. Now **Emirates ID or National ID** and **Passport**, each with valid-from and expiry dates, are required to create an employee. Existing employees without them are not locked out of other edits; they are flagged.
6. **FTP is not transactional.** The design stages files, moves them into place before the database commit, and treats the database as the source of truth, with a reconcile job for the rare orphan.
7. Prompts **DF0 to DF13** are in section 10, acceptance **F1 to F32** in section 11, open items in section 12.

---

## 1. How it works

```
Browser                         Backend (NestJS)                        FTP server (SFTP/FTPS)
  |  choose / drop file            |                                        |
  |--- POST /employee-files/staging ->  type + size + magic bytes           |
  |                                |  ClamAV scan (fail closed)             |
  |                                |  SHA-256, encrypt (AES-256-GCM)        |
  |                                |--- write _staging/<id>.bin.part ------>|
  |                                |--- rename to .bin -------------------->|
  |<-- stagingId, scan: CLEAN -----|                                        |
  |--- POST .../staging/<id>/analyze -> MRZ + OCR in a worker (20 s cap)    |
  |<-- suggested number / dates, verified flags, warnings, regions          |
  |  review panel: user confirms or edits                                   |
  |--- POST /employees (create)  or  POST /employees/:id/documents ------->|
  |                                |  DB tx: employee + rows (HV ChangeSet) |
  |                                |--- rename _staging/<id>.bin ---------->|
  |                                |      -> employees/<emp>/documents/passport/<slot>/v0001/<file>.bin
  |                                |  commit                                |
  |<-- employee + documents + version                                       |
```

- The browser never talks to FTP. Downloads and previews stream **through the API**, which checks permission and writes an audit row.
- **Create mode** stages files as they are added (so they are scanned and read immediately) and attaches them on create. Drafts keep the staging ids, not file bytes.
- Order is **move, then commit**. If the commit fails after the move, an orphan file remains (harmless, reported by the reconcile job). If the move fails, the transaction rolls back and nothing is saved. A database row therefore never points at a missing file.

---

## 2. Decisions and my defaults (tell me which is wrong)

| ID | Decision | Default |
| :--- | :--- | :--- |
| D1 | Protocol | SFTP, or FTPS if SFTP is not offered. Plain FTP dev-only. SFTP host key pinned (`FTP_HOST_KEY_SHA256`); FTPS certificate verified, never `rejectUnauthorized: false` |
| D2 | Who talks to FTP | Backend only. No FTP URLs or credentials ever reach the browser |
| D3 | Encryption at rest | AES-256-GCM per file, data key wrapped by a master key, `key_id` stored per file for rotation. Files up to 10 MB are handled in memory with a concurrency limit |
| D4 | Folder naming | Immutable ids (employee GUID, type slug, slot GUID), not names that can change |
| D5 | Versions | Every upload is a new immutable `vNNNN` folder in its slot. The current version is decided by the database. Old versions stay and stay downloadable |
| D6 | Deletion | The application never deletes anything in the employee tree. "Remove" ends the record (HV rule). If the server supports it, the service account has **no delete right** outside `_staging/` |
| D7 | Document types | A **registry table**, not a code list. A new type needs no deployment |
| D8 | Mandatory | Emirates ID **or** National ID (one requirement), and Passport. Required **to create**. Both dates required. Expired documents are rejected at create |
| D9 | Existing employees without them | Flagged "Missing", listed in a compliance report, **not blocked** from other edits. Ending a mandatory document without a replacement is refused |
| D10 | Date capture | Local MRZ + OCR, advisory, user confirms. The server records whether each date was extracted, extracted-then-edited, or typed |
| D11 | Cloud OCR | Off. The extractor interface allows Azure Document Intelligence later, but passport images would leave the country; that needs the client's approval |
| D12 | Malware scanning | ClamAV, mandatory, **fail closed** in production (Cybersecurity v1.2: "mandatory server-side malware scanning") |
| D13 | Formats | PDF, PNG, JPG for documents (per type, from the registry), 10 MB. Photos: JPG, PNG, WebP, 5 MB, re-encoded |
| D14 | Identity documents | Sensitive: view and download need `EMPLOYEE_DOCUMENT_VIEW` **and** `EMPLOYEE_SENSITIVE_VIEW`. Numbers are encrypted in the database and masked |
| D15 | Expiry warning windows | Emirates ID / National ID 60 days, Passport 90 days, others 30; notifications at the window, 30, 7 and 0 days |
| D16 | Photo | Square crop, EXIF removed, three sizes (original 2048 px, 256, 64), versioned like documents, served through the API with caching |
| D17 | Staging lifetime | 7 days, owned by the uploading user |
| D18 | Two-sided cards | Front required, back optional. Both are merged into one PDF for the version. Reading uses both sides |
| D19 | Existing local-disk files | Optional migration script (DF13); the provider is recorded per file row, so old and new can coexist |

---

## 3. Folder layout, naming and versioning on the server

```
{FTP_ROOT}/
  employees/{employeeId}/                          created with the employee
    profile-photo/v0001/{fileId}.bin               original (max 2048 px, EXIF removed)
                        {fileId}.256.bin           256 px WebP
                        {fileId}.64.bin            64 px WebP
    documents/{typeSlug}/{slotId}/v0001/{fileId}.bin
    documents/{typeSlug}/{slotId}/v0002/{fileId}.bin
    attachments/{section}/{itemKey}/v0001/{fileId}.bin      family photo, qualification, experience, tenancy
  _staging/{yyyy}/{mm}/{stagingId}.bin             waits for create / commit (7 days)
  _quarantine/{yyyy}/{mm}/{stagingId}.bin          failed the scan (kept for review)
  _health/                                         startup and monitoring probe
```

Rules:

1. **Ids, not names.** `employeeId` is the employee's GUID (lower case); `typeSlug` comes from the registry and **cannot change after first use**; `slotId` is the stable identity of one logical document (for example *this employee's passport*). Nothing in a path comes from user input.
2. **Slot.** One slot per (person, document type) for single-instance types. Types with `allows_multiple` (Other, certificates) get a new slot per document. A **person** is the employee or a family member (`family_item_key`).
3. **Version.** Each upload to a slot is `v0001`, `v0002`, … The number is allocated under a lock and guarded by a unique index. **Gaps are possible** (an abandoned upload) and mean nothing was lost.
4. **File name** inside a version folder is `{fileId}.bin` (GUID). The original name lives only in the database, sanitised for downloads.
5. **Atomic writes.** Write to `{name}.part`, then rename. A reader never sees a half file.
6. **Employee root** is created in the same flow as the employee (create mode) and lazily for older employees. Sub-folders are created on demand (`mkdir -p`).
7. **Never overwritten, never deleted** (D6). A "replacement" is a new version. Rollback (HV7) repoints the database; no file moves.
8. Path length stays within `storage_key NVARCHAR(300)`; a test proves the longest path.

`tbl_Employee_File` already has the columns needed: `storage_provider` (`SFTP`, `FTPS`, `LOCAL`), `storage_container` (the configured root alias), `storage_key` (the relative path above), `content_type`, `file_size_bytes`, `checksum_sha256` (of the **plaintext**).

---

## 4. Document types (registry)

New table `masters.tbl_Employee_Document_Type`. Seeded from the 16 existing types; HR can add more in a settings screen (DF12).

| Column | Meaning |
| :--- | :--- |
| `type_code` | UPPER_SNAKE, unique (`PASSPORT`) |
| `display_name` | "Passport" |
| `category` | IDENTITY, IMMIGRATION, EMPLOYMENT, EDUCATION, HEALTH, HOUSING, OTHER |
| `folder_slug` | `passport`; unique; immutable once a file exists |
| `applies_to` | EMPLOYEE, FAMILY, BOTH |
| `requirement_code`, `requirement_level` | the requirement this type satisfies (`PASSPORT`, `IDENTITY_CARD`) and MANDATORY or OPTIONAL |
| `issue_date_rule`, `expiry_date_rule`, `number_rule` | REQUIRED, OPTIONAL or NONE |
| `allows_multiple` | many documents of this type per person |
| `sides` | 1, or 2 (front required, back optional) |
| `extractor_code` | `MRZ_TD3`, `UAE_EID`, `GENERIC_DATES` or empty |
| `warn_days` | expiry warning window |
| `sensitive`, `encrypt_number` | needs `EMPLOYEE_SENSITIVE_VIEW`; number encrypted and masked |
| `allowed_content_types`, `max_size_mb` | per type, defaults PDF/PNG/JPEG, 10 |
| `sort_order`, `is_system`, `is_active` | `is_system` types cannot be deleted |

Seed (all can be changed later):

| Type | Requirement | Valid from | Expiry | Number | Extractor | Warn | Sensitive | Sides |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Emirates ID (`EMIRATES_ID`) | **IDENTITY_CARD, mandatory** | required | required | required | UAE_EID | 60 | yes | 2 |
| National ID (`NATIONAL_ID`, was "NIN / National ID") | **IDENTITY_CARD, mandatory** | required | required | required | GENERIC_DATES | 60 | yes | 2 |
| Passport (`PASSPORT`) | **PASSPORT, mandatory** | required | required | required | MRZ_TD3 | 90 | yes | 1 |
| Visa (`VISA`) | optional | required | required | required | GENERIC_DATES | 60 | yes | 1 |
| Labour Card (`LABOUR_CARD`) | optional | optional | required | required | GENERIC_DATES | 60 | no | 2 |
| Health Insurance Card | optional | optional | required | required | GENERIC_DATES | 30 | no | 2 |
| Driving License | optional | optional | required | required | GENERIC_DATES | 60 | no | 2 |
| Employee ID (company card) | optional | none | optional | optional | none | 30 | no | 1 |
| Contract, Labour Contract | optional | optional | optional | none | none | 30 | no | 1 |
| Tenancy Contract | optional | optional | optional | none | none | 30 | no | 1 |
| Job Description, Bonus, Benefits, Employee Data Declaration Form | optional | none | none | none | none | 0 | no | 1 |
| Other | optional | optional | optional | optional | GENERIC_DATES | 30 | no | 1, `allows_multiple` |

The existing free-text `document_type` column is kept; the migration adds `type_id`, backfills by exact name, sends anything unmatched to **Other** with the original text preserved, and prints a report (no data loss).

`document_code` (required by the old form) is generated by the system (`PASSPORT-1`) unless the user fills it under "More details".

---

## 5. Mandatory documents: the rules

A pure function `evaluateRequirements(person, currentDocuments, registry, today)` returns one row per requirement:

| Requirement | Satisfied by | State values |
| :--- | :--- | :--- |
| `IDENTITY_CARD` ("Emirates ID or National ID") | a current document of type `EMIRATES_ID` **or** `NATIONAL_ID` | MISSING, INCOMPLETE_DATES, VALID, EXPIRING, EXPIRED |
| `PASSPORT` | a current `PASSPORT` | same |

| Moment | Rule |
| :--- | :--- |
| **Create** | Both requirements need a staged or uploaded document with number, valid-from and expiry. Missing: `MANDATORY_DOCUMENT_REQUIRED`. Missing dates: `DOCUMENT_DATES_REQUIRED`. Expiry earlier than today (Asia/Dubai): `DOCUMENT_EXPIRED`. Expiry before valid-from: `DOCUMENT_DATES_INVALID` |
| **Edit** | Ending the only current document of a requirement is refused (`MANDATORY_DOCUMENT_REQUIRED`) unless a replacement is in the same request. Replacing is always allowed, including with an expired one (a record can lapse; it is then flagged EXPIRED) |
| **Existing employee with a gap** | Not blocked from editing other sections. The Documents tab shows an amber banner with the action; the detail page To-do lists it; a compliance report lists all such employees |
| **Completeness** | The Documents section is complete only when both requirements are satisfied (the UX1 progress engine reads the requirement states) |
| **Family members** | Documents are optional (visa, passport of sponsored family) unless a type is changed in the registry |

The "None" option on the Documents section (old create rule) is removed.

---

## 6. Reading dates from the document

### 6.1 What each document can give

| Document | Expiry date | Valid-from (issue) date | Reliability |
| :--- | :--- | :--- | :--- |
| Passport (any country, ICAO TD3) | **MRZ**: 2 lines of 44 characters at the bottom of the data page; **check digits verify** the expiry, birth date and document number | **Not in the MRZ.** Printed "Date of issue" on the data page, read by OCR | Expiry: high. Issue date: depends on image quality; may be empty |
| Emirates ID (card) | Printed "Expiry Date" on the front; **MRZ on the back** (3 lines of 30, TD1) carries it too | Printed "Issuing Date" on the front, read by OCR | Front: good on clear scans. Back MRZ: high |
| National ID of other countries | Printed, or TD1 MRZ if present | Printed | Lower; varies by country |
| Other documents with `GENERIC_DATES` | Labels such as "Expiry", "Valid until", "Date of expiry" (English and Arabic) | "Date of issue", "Issued on", "Valid from" | Suggestion only |

### 6.2 Pipeline

1. **Prepare.** PDF with a text layer: read the text. Otherwise rasterise page 1 (and 2 for two-sided PDFs) at 200 dpi. Images: auto-rotate, grey-scale, contrast, resize.
2. **MRZ first.** Locate and parse the MRZ; accept a field only if its check digit passes (`verified: true`). A failed check digit gives no suggestion for that field plus a warning.
3. **OCR of the visual zone** for labelled dates and the document number, English and Arabic labels, formats `DD/MM/YYYY`, `DD MM YYYY`, `DD MMM YYYY`, `DD.MM.YYYY`. Dates are accepted only next to a recognised label.
4. **Cross-checks (warnings, never blockers):** holder name against the employee, date of birth against the employee, expiry after valid-from, document number already used by another employee (hashed comparison; shows the other employee only if the viewer may see them).
5. **No guessing.** If a date is not found it stays empty with the message "We couldn't find this date. Enter it from the document."
6. **Runs off the request thread** in a bounded worker pool (2 at a time, 20 s limit). A timeout returns what was found so far.
7. **Privacy.** Raw OCR text is discarded and never logged. Only the suggested fields are kept (in the staging row, until it expires).

### 6.3 What the screen does with it

Suggested values appear pre-filled with a tag: **"Read from the machine-readable zone ✓"** (verified), **"Read from the document. Please check"** (OCR), **"Changed by you"**, or no tag (typed). The preview highlights **where on the document** each date was read. The server decides how each date is recorded (`EXTRACTED`, `EXTRACTED_EDITED`, `MANUAL`) by comparing the submitted value with the stored suggestion, so the client cannot claim a source.

### 6.4 Honest limits

OCR on phone photos can be wrong; that is why the review step is mandatory and why the dates are required fields. The accuracy of this pipeline is **measured on your own sample documents** by `scripts/eval-document-extraction.ts` and reported field by field. I do not promise a percentage in advance.

---

## 7. Backend

### 7.1 Modules (follow `NESTJS-STRUCTURE-SIMPLIFICATION.md`; DF0 reports how the employees module is laid out today)

| Module | Holds |
| :--- | :--- |
| `src/modules/file-storage` (shared, knows nothing about employees) | `FileStorage` interface, `sftp.driver`, `ftps.driver`, `local.driver` (existing), connection pool, `crypto` (envelope encryption), `paths` (pure, tested), `scan.client` (ClamAV), `health` |
| `src/modules/employees/files` | staging, ingestion pipeline, file events, reconcile and verify jobs |
| `src/modules/employees/documents` | registry, requirements evaluator, slots and versions, commit, download and preview, expiry status |
| `src/modules/employees/photo` | processing, variants, versions, cache |
| `src/modules/employees/extraction` | extractor interface, MRZ, OCR, PDF preparation, worker pool, `analyze` |

Other modules call these only through exported services. No cross-module table reads.

### 7.2 Data model changes

| Object | Change |
| :--- | :--- |
| `masters.tbl_Employee_Document_Type` | new (section 4) |
| `employee.tbl_Employee_Document` | add `type_id` (FK), `slot_id`, `version_no`, `date_source` (`MANUAL`, `EXTRACTED`, `EXTRACTED_EDITED`), `extraction_confidence`, `document_number_hash` (HMAC, for duplicate detection). `issue_date` is the UI's "Valid from", `expiry_date` is "Expiry date". CHECK `expiry_date >= issue_date`. Unique `(slot_id, version_no)`; filtered unique on `slot_id` where `is_current = 1 AND is_deleted = 0` |
| `employee.tbl_Employee_File` | add `slot_id`, `version_no`, `encryption_key_id`, `encryption_alg`, `plaintext_size_bytes`. `file_category`: `DOCUMENT`, `PROFILE_PHOTO`, `FAMILY_PHOTO`, `ATTACHMENT`. `storage_provider`: `SFTP`, `FTPS`, `LOCAL` |
| `employee.tbl_Employee_File_Variant` | new: `file_id`, `variant_code` (`256`, `64`), `storage_key`, `size`, `checksum_sha256` |
| `employee.tbl_Employee_File_Staging` | new: `staging_id`, `uploaded_by_user_id`, `purpose` (DOCUMENT, PHOTO), `original_filename`, `content_type`, `size_bytes`, `checksum_sha256`, `storage_key`, `scan_status`, `analysis_json` (suggested fields only), `created_at`, `expires_at`, `consumed_at` |
| `employee.tbl_Employee_File_Event` | new, append-only (`BIGINT IDENTITY`): `file_id`, `employee_id`, `action` (UPLOADED, SCANNED, REPLACED, ENDED, VIEWED, DOWNLOADED, SCAN_FAILED, INTEGRITY_FAILED, DATE_EDITED_AFTER_READ), `actor`, `at`, `detail` |
| HV tables | If HV is in place, `tbl_Employee_Document` is a Collection table: use the ChangeSet, `item_key`, `effective_from/to`. A new version of a slot is a new item that ends the previous one the same day (the HV5 document rule). DF0 states which case applies |

Conventions as always: `tbl_` + Capitalized_Words, snake_case columns, GUID keys with `NEWSEQUENTIALID()`, `is_active`, `is_deleted`, `row_version`.

### 7.3 API (base `/workforce`)

| Route | Permission | Purpose |
| :--- | :--- | :--- |
| `GET /document-types` | `EMPLOYEE_VIEW` | Active types with all flags (pickers and the create screen's requirement check) |
| `POST /document-types`, `PUT /document-types/:id` | `EMPLOYEE_DOCUMENT_TYPE_MANAGE` | Registry admin. `folder_slug` immutable after first use |
| `POST /employee-files/staging` | `EMPLOYEE_DOCUMENT_MANAGE` or `EMPLOYEE_CREATE` or `EMPLOYEE_UPDATE` | Multipart: `file`, `purpose`, optional `typeCode`. Validates, scans, encrypts, stages. Returns `{ stagingId, name, size, contentType, scan: "CLEAN" }` |
| `POST /employee-files/staging/:id/analyze` | same | Returns suggestions (below) |
| `DELETE /employee-files/staging/:id` | owner of the staging row | Discard |
| `GET /employees/:id/documents` | `EMPLOYEE_DOCUMENT_VIEW` | Current documents grouped by person, with expiry state and version count. `?includeHistory=true` adds past versions |
| `GET /employees/:id/documents/requirements` | `EMPLOYEE_DOCUMENT_VIEW` | The requirement states of section 5 |
| `POST /employees/:id/documents` | `EMPLOYEE_DOCUMENT_MANAGE` | Commit: JSON, not multipart (below). Creates a new version of the slot (or a new slot) |
| `PUT /employees/:id/documents/:slotId` | `EMPLOYEE_DOCUMENT_MANAGE` | **Correct the details** (number, dates, place) without a new file |
| `DELETE /employees/:id/documents/:slotId` | `EMPLOYEE_DOCUMENT_MANAGE` | End the document (mandatory guard applies) |
| `GET /employees/:id/documents/:slotId/versions` | `EMPLOYEE_DOCUMENT_VIEW` | Versions: number, date, uploader, validity, size, source of dates |
| `GET /employees/:id/documents/files/:fileId/download` and `/preview` | `EMPLOYEE_DOCUMENT_VIEW` (+ `EMPLOYEE_SENSITIVE_VIEW` for sensitive types) | Streams; audited; `/preview` is inline and sandboxed |
| `PUT /employees/:id/photo`, `DELETE /employees/:id/photo` | `EMPLOYEE_UPDATE` | Set (stagingId + crop) or remove |
| `GET /employees/:id/photo?size=64\|256\|original&v=<fileId>` | `EMPLOYEE_VIEW` (visible employees) | Image with `ETag`, `Cache-Control: private, max-age=31536000, immutable` for versioned URLs |
| `POST /employees` (existing) | `EMPLOYEE_CREATE` | Body gains `documents: [...]` and `photo` |
| `POST /internal/jobs/employee-files-reconcile`, `/employee-files-verify`, `/employee-files-staging-cleanup` | internal key | Operations (7.5) |
| `GET /employee-files/health` | `EMPLOYEE_FILES_ADMIN` | Storage, scanner and worker status |

**Commit body** (create sends the same shape inside `documents[]`):

```
{
  stagingIds: [ "front", "back?" ],             // one or two (two-sided types)
  typeCode: "PASSPORT",
  subject: { kind: "EMPLOYEE" } | { kind: "FAMILY", familyItemKey },
  slotId?: "...",                               // present = new version of this slot
  documentNumber, issueDate, expiryDate, placeIssued?,
  expectedVersion, effectiveDate?, reason?      // HV fields
}
```

**Analyze response:**

```
{
  stagingId,
  readable: true,
  documentTypeSuggestion: { code: "PASSPORT", confidence: 0.97 } | null,
  fields: {
    documentNumber: { value, source: "MRZ" | "OCR" | "PDF_TEXT", verified: boolean, confidence } | null,
    issueDate:      { ... } | null,
    expiryDate:     { ... } | null
  },
  holder: { name?, dateOfBirth?, nationality? },          // for the cross-checks only
  warnings: [ { code, message } ],                        // finished sentences
  regions: [ { field, page, x, y, w, h } ],               // 0..1 fractions of the page, for highlighting
  durationMs
}
```

**Errors** (plain-English messages): `FILE_TYPE_NOT_ALLOWED` 415, `FILE_TOO_LARGE` 413, `FILE_EMPTY` 422, `FILE_INFECTED` 422, `SCAN_UNAVAILABLE` 503, `STORAGE_UNAVAILABLE` 503, `STAGING_NOT_FOUND` 404, `STAGING_EXPIRED` 410, `MANDATORY_DOCUMENT_REQUIRED` 422, `DOCUMENT_DATES_REQUIRED` 422, `DOCUMENT_DATES_INVALID` 422, `DOCUMENT_EXPIRED` 422, `DOCUMENT_TYPE_NOT_APPLICABLE` 422, `VERSION_CONFLICT` 409, `FILE_INTEGRITY_FAILED` 500 (logged, event written).

### 7.4 Permissions

Existing: `EMPLOYEE_DOCUMENT_VIEW`, `EMPLOYEE_DOCUMENT_MANAGE`, `EMPLOYEE_SENSITIVE_VIEW`. New: `EMPLOYEE_DOCUMENT_TYPE_MANAGE` (HR manager, system admin), `EMPLOYEE_FILES_ADMIN` (system admin). Sensitive types need both the document and the sensitive permission to view, download or preview; without them the document appears as a locked row (name and status only, no number, no files).

### 7.5 Jobs and operations

| Job | What it does |
| :--- | :--- |
| Expiry (existing, extended) | Per-type `warn_days`; notifications at the window, 30, 7 and 0 days, one per document per threshold (existing dedupe); also reports **missing mandatory documents** |
| Reconcile | Lists the FTP tree and compares with the database. Reports orphan files, missing files, PENDING leftovers, folders for unknown employees. **Reports only; never deletes** |
| Verify | Downloads, decrypts and re-hashes every file (or a sample with `?sample=`) and reports mismatches. Also `scripts/verify-employee-files.ts` |
| Staging cleanup | Deletes expired staging files and rows (the only delete in the system) |
| Key rotation | New uploads use the newest `key_id`; old files decrypt with the key id they carry. A `scripts/rewrap-employee-files.ts` re-wraps data keys without touching file bytes |

### 7.6 Configuration (validated at boot, never logged)

`FILES_PROVIDER` (`sftp`, `ftps`, `local`), `FTP_HOST`, `FTP_PORT`, `FTP_USER`, `FTP_PASSWORD` or `FTP_PRIVATE_KEY_PATH`, `FTP_ROOT`, `FTP_HOST_KEY_SHA256`, `FTP_ALLOW_PLAINTEXT` (dev only), `FILES_KEY_ID`, `FILES_MASTER_KEY` (base64, 32 bytes; Key Vault later), `CLAMAV_HOST`, `CLAMAV_PORT`, `SCAN_MODE` (`on`, `off` in development only), `STAGING_TTL_HOURS`, `AVATAR_CACHE_MB`, `EXTRACT_TIMEOUT_MS`, `EXTRACT_CONCURRENCY`. `.env.example` updated; `docker-compose.files.yml` adds an SFTP server, an FTPS server and ClamAV for development and tests.

### 7.7 Hardening the FTP account (for whoever runs the server)

A dedicated account, chrooted to the OMS root; read, write, rename, list and mkdir; **no delete** except under `_staging/` if the server can scope it (otherwise a second account for the cleanup job); no shell; password or key rotated on the project's schedule; the server's own disk encryption and backups on (Cybersecurity v1.2: daily backups, 30 to 90 days retention, encrypted). The runbook is DF10's output.

---

## 8. Frontend

One **Documents** component set used by three modes. The create wizard's step 4, the employee edit page and the detail page's Documents tab all render it.

### 8.1 Layout (see boards)

1. **Requirement banner** when something mandatory is missing or expiring: "1 required document is missing. Add Emirates ID or National ID." with the action.
2. **Required documents**: two large cards side by side.
   - **Emirates ID or National ID**: a two-option segmented control (Emirates ID / National ID), then the card.
   - **Passport**.
   - Empty card: a drop target and a **Choose file** button, with "We read the dates from the document for you." Two-sided types show **Front** and **Back (optional)**.
   - Filled card: thumbnail, masked number, **Valid from → Expiry date**, the tag for how the dates were read, an expiry chip (icon plus words, never colour alone), "Version 2", actions **View**, **Replace**, **Versions**.
3. **Other documents**: a list with the person filter (Employee, then each family member), status filter (All, Expiring, Expired), an **Add document** button, and rows: type, number (masked), valid from, expiry, status chip, version, actions (View, Replace, more).
4. Locked rows for sensitive documents the viewer may not open: type and status only.

### 8.2 The add / replace flow (one sheet for every type)

Stage indicator across the top: **Upload → Security check → Reading → Review**.

- Drop or choose (also the mobile camera, `capture`), several sizes of progress with a cancel button. Errors are specific: "This file looks like a program, not a document", "This file is larger than 10 MB", "The security check found a problem with this file".
- **Review** (the heart of it): left, the preview with highlighted regions; right, the form (type, number, valid from, expiry date, place issued under "More details"). Pre-filled fields carry the reading tag. Warnings are shown beside the field they concern ("The name on the document differs slightly from the employee record"). If nothing could be read: "We couldn't read this document. Enter the details from it." and the fields are empty and required.
- **Save document**. In create mode this attaches the staged file to the draft ("Saved with the employee when you create it"); in edit mode it commits a new version.
- Edit mode adds a collapsed **Change details** (effective from, reason) and handles `VERSION_CONFLICT` with the existing HV10 message.

### 8.3 Versions drawer

Right-hand sheet: each version with number, uploaded on, by, valid from → expiry, how the dates were read, size, **View** and **Download**. The current version is marked. Read-only; restoring an older document is a history rollback (HV7), not a button here.

### 8.4 Profile photo

A round **AvatarUploader** with drop, choose or camera, a **crop** with zoom and pan (square, circle mask preview), live previews at 256 and 64 px, a plain explanation ("JPG, PNG or WebP, up to 5 MB. Location data is removed."), **Remove photo**. It appears in the create wizard's Identity card, in the Personal Information tab, and by clicking the avatar in the detail header (editors only). Everywhere else the avatar is an `<img>` using `?size=64|256&v=<fileId>`; no photo shows initials. The cropper is whatever DF0 finds in the repo; a new library is reported first.

### 8.5 Rules for every screen

- Real buttons for every drop target (keyboard users cannot drag). Progress in an `aria-live` region. Dialogs trap focus and restore it.
- States: skeletons at final height, upload error with retry, storage unavailable ("Documents are temporarily unavailable. Try again in a moment."), offline, expired staging ("This file was removed after 7 days. Add it again.").
- No codes, keys, GUIDs or file paths on screen. Dates `4 Aug 2026`, Asia/Dubai. Logical CSS only. Absent, not disabled, when not permitted (sensitive rows locked, as the Disciplinary decision).
- Controls follow the app's sizes with 44 px hit areas.

---

## 9. Impact on earlier specs

| Spec | Change |
| :--- | :--- |
| `EMPLOYEE-CREATE-REDESIGN.md` §4 (Documents row) | Required to create becomes **Emirates ID or National ID, and Passport**, with dates. The "None" option is removed. §5.4: the "To classify" list becomes the flow in 8.2; the create-mode note becomes "Files are checked as you add them and saved when you create the employee"; the Recommended checklist becomes the requirement banner and cards |
| UX1 progress engine | Documents section completeness reads the requirement states; `requiredToCreate` gains the two requirements |
| `EMPLOYEE-BACKEND-BUILD.md` EM5 | Local disk stays as a provider; `POST /documents` multipart is replaced by staging + commit; retention hook is replaced by the rule that nothing in the employee tree is deleted (open item 8) |
| `EMPLOYEE-HISTORY-AND-VERSIONING.md` HV6 | Slot and version columns added; the document replace rule uses `slot_id`; the profile photo is a Core field holding the photo file item key (unchanged) |
| `EMPLOYEE-DETAIL-REDESIGN.md` | Header avatar uses the photo endpoint; To-do items "Emirates ID or National ID" and "Passport" open the add flow; a header chip appears when a mandatory document is inside its warning window; the Documents tab is this component set |

---

## 10. Prompts (for Antigravity)

### 10.1 Order

DF0 first (read-only, send me the report). Then DF1, DF2, DF3, DF4, DF5, DF6, DF7 (backend), then DF8, DF9, DF10, DF11, DF12 (frontend), DF13 (verification). DFM (migration of local files) is optional. DF4 can run in parallel with DF3 after DF2. Frontend prompts can start after DF5 (they need the endpoints). After DF13: DF14 to DF20 in section 13.6 (the review of the first acceptance report and the defects reported on 4 Nov).

### 10.2 House rules for every prompt

1. Read `CLAUDE.md`, this spec, `docs/EMPLOYEE-BACKEND-BUILD.md`, `docs/EMPLOYEE-HISTORY-AND-VERSIONING.md`, `docs/EMPLOYEE-CREATE-REDESIGN.md`, `docs/EMPLOYEE-DETAIL-REDESIGN.md`, `docs/NESTJS-STRUCTURE-SIMPLIFICATION.md`, the Cybersecurity Architecture v1.2 PDF section 9 (Secure File Upload), and the Design reference images in `docs/design/employee-documents/`.
2. Backend: Controller → Service → Repository, raw parameterised SQL through the existing DataSource, class-validator DTOs, one module folder level, other modules only through exported services, no table reads across modules, conventions for table and column names as in section 7.2.
3. Frontend: theme, fonts and control sizes from `globals.css` and existing components (the boards use stand-ins); logical CSS properties only; no mock data in shipped code; no new library without reporting it first and waiting.
4. Never show codes, keys, GUIDs, file paths or the words null/undefined. Dates `4 Aug 2026`, Asia/Dubai. Not permitted means absent (locked row for sensitive documents).
5. **Secrets.** Credentials only in environment variables; never in code, tests, logs, the report or a commit. Never log file contents, OCR text, document numbers or request bodies of this module.
6. **Evidence rules.** Real SQL Server dev database (never production). Real SFTP, FTPS and ClamAV servers from `docker-compose.files.yml` (if Docker is unavailable, stop and tell me; do not substitute mocks for storage or the scanner). Real logins through the login endpoint (the development administrator's credentials are read from the environment variables `E2E_ADMIN_USER` and `E2E_ADMIN_PASSWORD` and are never written into a spec, test, report, log or commit); other personas created through the real user and role API; no token signed in test code. A skipped test counts as FAIL. No illustrative output: paste the real command and its real output. Write NOT PROVEN where something could not be proven.
7. End every prompt with a verify table `check | expected | actual | pass`. One commit per prompt.

### DF0: Discovery (read-only) 🛑

```
CONTEXT
Read docs/EMPLOYEE-DOCUMENTS-FTP-MODULE.md fully, the house rules, and the Design images. Change nothing. Write docs/EMPLOYEE-FILES-AUDIT.md.

TASK — answer each point with file paths and line numbers. "Not found" is acceptable; a guess is not.
1) Existing files and documents code (EM5, HV6): services, repositories, controllers, DTOs, the provider interface, the local-disk provider, multer or stream handling, size and magic-byte checks, the download path and its audit, the retention hook, the expiry job. What is already built and what is only planned.
2) Database: actual columns of employee.tbl_Employee_Document, _File, and any staging or variant tables, live constraints and indexes, row counts, the distinct values of document_type and of storage_provider, how family documents and photos reference files, and whether HV has converted these tables (effective_from/to, item_key, ChangeSet) or not.
3) HV status: which of HV0 to HV12 exist; the ChangeSet API signature; how a document is added, ended and rolled back today.
4) Create path: the create DTO and service, how the create page currently sends documents and the photo (two-step upload?), and the browser drafts.
5) Infrastructure: Node version; which of these are installed or installable without native build problems on this machine: sharp, ssh2-sftp-client, basic-ftp, tesseract.js (and its eng and ara language data), mrz, pdfjs-dist with a canvas backend, pdf-lib, a worker pool. Licences of each. Is Docker available? Is ClamAV reachable anywhere? Is there an existing encryption helper (used for passport numbers) and where does its key come from?
6) FTP: does .env or any config already name an FTP or SFTP server? Report protocol, host, port, whether the host key or TLS certificate is available (do not print passwords). Test connectivity and report which protocol works and whether the account can create folders, rename, and delete.
7) Frontend: the current Documents section (documentStore, attachmentStore), the photo upload component, FileDropZone from UX3, any cropper or image library, progress and toast components, Dialog and Sheet components, how create, edit and view modes share components, how the detail page (DV) Documents tab renders today.
8) Existing documents and photos already stored (counts, sizes, where). Test data available for extraction tests (specimen or generated passports and ID cards); I will supply real test documents if needed.
9) Anything in this spec that conflicts with the code.

FINISH with: questions this spec does not answer, risks, and a table "need | exists? | path | reuse or build".
```
🛑 Send me the audit.

### DF1: Database migration

```
CONTEXT
Read spec sections 3, 4, 7.2, 5 and the DF0 audit. HV status decides how the document table is changed; follow what DF0 found.

TASK 1 — db/migrations/employee-documents.sql, idempotent with a rollback section:
  a) masters.tbl_Employee_Document_Type with the columns of section 4 and the standard columns; seed the types in the seed table (flags exactly as listed).
  b) Alter tbl_Employee_Document and tbl_Employee_File as in 7.2 (nullable first). Add tbl_Employee_File_Variant, tbl_Employee_File_Staging, tbl_Employee_File_Event (append-only: UPDATE and DELETE refused by trigger, like the HV guards).
  c) Backfill type_id by exact match of document_type to display_name or legacy names ("NIN / National ID" to NATIONAL_ID); unmatched rows go to OTHER with the original text kept. Backfill slot_id (one per person and type, the newest current row is the head) and version_no (oldest first). Print counts: matched, unmatched, slots created. Do not change any date or number.
  d) Constraints and indexes: CHECK expiry_date >= issue_date (first SELECT violators and stop with a report instead of failing), unique (slot_id, version_no), filtered unique current-per-slot, FK type_id, indexes for expiry queries.
  e) Seed the permissions EMPLOYEE_DOCUMENT_TYPE_MANAGE and EMPLOYEE_FILES_ADMIN with the grants in 7.4; skip roles that do not exist and tell me.
TASK 2 — Run, roll back, run again on the dev database. Print the resulting structure, the seed rows, and the before and after counts of both tables.
TASK 3 — Tests against the real database: guards (event table UPDATE and DELETE refused), unique and check constraints, backfill idempotent on a second run.
```
✅ `feat(employee-files): migration, registry, permissions`

### DF2: Storage drivers, paths, encryption

```
CONTEXT
Read spec sections 2 (D1 to D6), 3, 7.1, 7.6, 7.7 and the DF0 audit. Create src/modules/file-storage.

TASK 1 — FileStorage interface (async): ensureDir(path), putAtomic(path, buffer) (writes path.part then renames), get(path) -> buffer, exists(path), size(path), list(dir), rename(from, to), healthCheck(). No delete method for the employee tree: add deleteStaging(path) that refuses any path outside _staging/.
TASK 2 — Drivers: SftpDriver (ssh2-sftp-client, host key pinned), FtpsDriver (basic-ftp, explicit TLS, certificate verified), keep the existing LocalDriver behind the same interface. A small connection pool (default 4) with keepalive, timeouts, retry with backoff for idempotent calls only, and a circuit breaker that returns STORAGE_UNAVAILABLE. Plain FTP only when NODE_ENV=development and FTP_ALLOW_PLAINTEXT=true; otherwise the app refuses to start with a clear message.
TASK 3 — paths.ts (pure): builders for photo, document, attachment, staging, quarantine; rejects anything not a GUID, slug or fixed segment; zero-padded versions; maximum length 300; unit tests including traversal attempts, long names, unicode, and the longest real path.
TASK 4 — crypto.ts: AES-256-GCM envelope. Random 12-byte IV and a random data key per file; data key wrapped with the master key (FILES_MASTER_KEY) and the key id (FILES_KEY_ID) written in a small header; auth tag verified on read; unknown key id gives a clear error. Unit tests: round trip, tamper one byte (fails), wrong key (fails), rotation (old key id still decrypts).
TASK 5 — Config: validated at boot (types, required values, the plaintext rule); .env.example updated; docker-compose.files.yml with an SFTP server, an FTPS server and ClamAV. Document how to start them.
TASK 6 — Integration tests against the real SFTP and FTPS containers: put, get, atomic put (kill the connection mid-write; no final file, no partial visible), rename, list, mkdir -p, health, host key mismatch refused, wrong TLS certificate refused, plaintext FTP refused outside development, deleteStaging refuses employee paths.
```
✅ `feat(file-storage): sftp, ftps, paths, encryption`

### DF3: Ingestion: staging, validation, scanning

```
CONTEXT
Read spec sections 1, 2 (D12, D13, D17), 7.3 (staging routes), 7.6 and the DF2 result.

TASK 1 — scan.client: ClamAV INSTREAM over TCP with timeouts. In production mode a scanner failure returns SCAN_UNAVAILABLE (fail closed). SCAN_MODE=off is honoured only when NODE_ENV=development and logs a warning at startup and on every upload.
TASK 2 — POST /workforce/employee-files/staging (multipart): size limit from the registry type (default 10 MB, photos 5 MB) enforced while streaming; magic-byte check against the allowed content types (extension and header ignored); empty file refused; image dimension cap 8000 px; PDF page cap 30; SHA-256 of the plaintext; scan; encrypt; putAtomic to _staging; insert the staging row; return the response in 7.3. Infected files go to _quarantine with a SCAN_FAILED event and the user sees FILE_INFECTED. Original file name is sanitised and kept only in the database.
TASK 3 — DELETE staging; ownership check (only the uploading user); expired rows return STAGING_EXPIRED.
TASK 4 — Staging cleanup job (the only delete): removes expired files and rows; idempotent; logs counts.
TASK 5 — File events written for every action in 7.2.
TASK 6 — Tests against the real servers and ClamAV: the EICAR test string is rejected and ends in quarantine; a renamed .exe is rejected (415); 11 MB rejected (413) without buffering it all; zero bytes; filename "../../x.pdf"; a user cannot reference another user's staging id; expiry and cleanup; scanner stopped gives 503 in production mode and passes in development mode with the warning; no plaintext marker (for example the PDF header) appears in the stored bytes.
```
✅ `feat(employee-files): staging, validation, malware scanning`

### DF4: Reading dates from documents

```
CONTEXT
Read spec section 6 completely and the DF0 audit (installed libraries). Report any library not yet in the repo before adding it and wait.

TASK 1 — src/modules/employees/extraction: Extractor interface; MrzExtractor (TD3 passport, TD1 ID card; check digits for document number, birth date, expiry and composite; century rule: expiry is 20YY, birth date uses a pivot against today); UaeEidExtractor (front labels in English and Arabic, back MRZ); GenericDatesExtractor (labels for expiry and issue in English and Arabic; formats DD/MM/YYYY, DD MM YYYY, DD MMM YYYY, DD.MM.YYYY; a date is accepted only beside a recognised label; ambiguous day-month order is resolved by the document's country format and never guessed).
TASK 2 — Preparation: PDF text layer first, else rasterise page 1 (and 2) at 200 dpi; images auto-rotated, grey-scaled, contrast and size normalised. Regions are returned as fractions of the page.
TASK 3 — Worker pool: 2 at a time, 20 s timeout, partial results on timeout, no event-loop blocking (prove with a test that the API still answers while an analysis runs).
TASK 4 — POST /workforce/employee-files/staging/:id/analyze returning the response in 7.3, written to the staging row as suggested fields only. Cross-checks as warnings: holder name and date of birth against the employee when an employee id is supplied (create mode compares with the draft values sent in the request), expiry after issue, duplicate document number by HMAC (reveal the other employee only when the actor may see them). Raw OCR text is never stored or logged.
TASK 5 — No guessing: a date not found stays empty; a failed check digit returns no suggestion for that field plus a warning. Unit tests for every one of these rules.
TASK 6 — Test data: generated passport and ID images with known MRZ values (several fonts, rotations, blur levels, a PDF with a text layer, a PDF scan) created by a script in the repo, plus any specimen or test documents I supply. Unit tests assert exact values on the generated set.
TASK 7 — scripts/eval-document-extraction.ts: takes a folder of documents with a labels.csv (file, type, number, issue, expiry) and prints per-field accuracy, empty rate and wrong rate, and the p50 and p95 time. Run it on the generated set and report. I will run it on real test documents; do not invent an accuracy figure for real documents.
```
✅ `feat(employee-extraction): mrz, ocr and date reading`

### DF5: Documents: registry, requirements, versions, commit

```
CONTEXT
Read spec sections 2, 3, 4, 5, 7.2 to 7.4 and the DF0 audit (HV status).

TASK 1 — Registry service and routes (GET /document-types; POST and PUT with EMPLOYEE_DOCUMENT_TYPE_MANAGE; folder_slug immutable once a file exists; is_system types cannot be deleted; deactivation hides a type from pickers and keeps existing documents).
TASK 2 — Pure functions with unit tests: evaluateRequirements (section 5, every state and boundary, Asia/Dubai dates), expiryState (VALID, EXPIRING at warn_days inclusive, EXPIRED, NO_EXPIRY), dateSource derivation (submitted values compared with the staging analysis), documentCode generation.
TASK 3 — Commit (POST /employees/:id/documents) with the move-then-commit order of section 1: validate registry rules (type applies to the person, required dates and number, expiry not before issue); allocate the version under a lock; compose two sides into one PDF when two staging ids are sent (pdf-lib, images embedded as they are); move staging to the final path with putAtomic/rename; write the file row, the document row and events through the HV ChangeSet when it exists (otherwise in one transaction); previous current row ends or is_current becomes 0; document number encrypted and hashed per registry flags. On a unique-index collision retry the move to the next version up to 3 times, then VERSION_CONFLICT.
TASK 2b — PUT correct-details (no new file; new HV version only), DELETE end (mandatory guard: refuse unless a replacement is in the same request), versions list.
TASK 4 — Create path: the create DTO accepts documents[] and photo; inside the create transaction validate the mandatory requirements (section 5), create the employee root folder, move every staged file, write rows; if any move fails roll the whole create back and try to move files back.
TASK 5 — Downloads: GET download and preview stream through the API: permission check (sensitive types need EMPLOYEE_SENSITIVE_VIEW too), decrypt, verify the SHA-256 of the plaintext, Content-Disposition attachment with a sanitised name (preview: inline with Content-Security-Policy sandbox, nosniff), Cache-Control private no-store, VIEWED or DOWNLOADED event. A failed integrity check returns FILE_INTEGRITY_FAILED and writes INTEGRITY_FAILED.
TASK 6 — Read side: GET documents (grouped by person, expiry state, version count), GET requirements. Locked-row shape for sensitive documents when the viewer lacks permission.
TASK 7 — Tests against the real database, SFTP and ClamAV: every F-check in section 11 that concerns the backend (F2 to F20), with the evidence rules. Include the concurrency test (two parallel uploads to one slot) and the orphan test (kill the process after the move, before the commit).
```
✅ `feat(employee-documents): registry, requirements, versioned commit, downloads`

### DF6: Profile photo

```
CONTEXT
Read spec 2 (D16), 3, 7.3 (photo routes), 8.4 and the DF5 result.

TASK 1 — Processing: validate by magic bytes, auto-rotate, strip all metadata, apply the crop box (or centre square), produce original (max 2048 px, re-encoded), 256 px and 64 px WebP; refuse images over the dimension cap.
TASK 2 — Storage under profile-photo/vNNNN/ (encrypted like documents), file row (category PROFILE_PHOTO) and variant rows; Core photo reference through the HV ChangeSet (or the existing column); PUT and DELETE (remove ends the reference, files stay); photo in the create DTO.
TASK 3 — GET /employees/:id/photo?size=&v=: visibility follows EMPLOYEE_VIEW scope; ETag and Cache-Control immutable for versioned URLs; 304 support; an in-memory LRU of decrypted derivatives (AVATAR_CACHE_MB) so a list of 16 avatars does not hit the FTP server on the second load. List and detail responses expose photoVersion (the file id) so the URL changes when the photo does.
TASK 4 — Tests: GPS EXIF removed (prove by reading the stored derivative), square crop honoured, 3 versions with old versions retained, as-of version shows the old photo when HV is present, cache hit ratio (count FTP reads on a second list load: 0), a non-image renamed .jpg rejected, an out-of-scope viewer gets 404.
```
✅ `feat(employee-photo): processing, versions, serving`

### DF7: Jobs, operations and runbook

```
CONTEXT
Read spec 7.5, 7.7 and the existing job protection pattern (DF0).

TASK 1 — Expiry job: per-type warn_days; thresholds warn_days, 30, 7, 0; one notification per document per threshold (existing dedupe key); missing mandatory documents listed in the job result and as a report endpoint GET /workforce/employee-documents/compliance (EMPLOYEE_DOCUMENT_MANAGE) with filters.
TASK 2 — Reconcile job (report only) and verify job (full or sample) plus the two scripts; GET /employee-files/health; structured logs with counters (uploads, scan failures, FTP errors, p95 durations) and no sensitive data.
TASK 3 — docs/EMPLOYEE-FILES-OPERATIONS.md: FTP account setup and permissions (7.7), key generation and rotation, backups and restore test, what to do when the scanner or the FTP server is down, how to read a reconcile report, how to run the verify script.
TASK 4 — Tests on the real stack: threshold boundaries and idempotency, reconcile finds a planted orphan and a planted missing file and deletes nothing, verify finds one corrupted byte, health reports each dependency up and down.
```
✅ `feat(employee-files): jobs, reconcile, verify, runbook`

### DF8: Frontend foundation

```
CONTEXT
Read spec sections 8.2, 8.5, the DF0 audit (frontend) and the board images.

TASK 1 — lib/employee-documents: types for the API in 7.3, API client, TanStack Query hooks (useDocumentTypes, useEmployeeDocuments, useRequirements, useVersions), photoUrl(employee, size) helper that adds ?v=.
TASK 2 — Upload state machine (hook): idle, uploading (progress, cancel), scanning, reading, review, saving, saved, error(code). Maps every error code in 7.3 to the plain-English message in section 8. Keeps the staging id and the analysis result. Resilient to re-render and to leaving the page.
TASK 3 — A client requirement evaluator that only applies registry flags to a list of staged or saved documents (no rules of its own), used for the create screen's live "Required to create" state; the server stays authoritative. Add it to the UX1 progress engine so Documents completeness and requiredToCreate include the two requirements; update the engine's unit tests.
TASK 4 — Shared parts: FileDropZone (button first, drag second, camera on mobile, multiple sides), ExpiryChip (icon plus words, all five states), ReadingTag (verified, read, changed, none), DocumentPreview (image, or PDF in a sandboxed viewer with download fallback), RegionOverlay (highlight boxes from fractions).
TASK 5 — Component tests for every state of the machine and the evaluator.
```
✅ `feat(employee-documents-ui): data layer and shared parts`

### DF9: Frontend: Documents section (create, edit, view)

```
CONTEXT
Read spec 8.1 to 8.3, the board images, and the DF8 result. One component set for create step 4, the edit page and the detail page's Documents tab.

TASK 1 — Requirement banner, Required documents cards (identity segmented control, empty and filled states, two-sided drop areas), Other documents list with person and status filters, locked rows.
TASK 2 — AddDocumentSheet: stage indicator, upload, review with preview and highlighted regions, pre-filled fields with ReadingTag, warnings next to their fields, unreadable state with manual entry, Save document. Create mode attaches to the draft state; edit mode commits (expectedVersion, optional Change details with effective date and reason; VERSION_CONFLICT handling from HV10).
TASK 3 — Replace, Correct details, Remove (large confirmation modal; mandatory guard message from the server), Versions drawer, View and Download (new tab or sheet; filename from the server).
TASK 4 — Create wizard: step 4 uses the component set; drafts keep staging ids and show "This file was removed after 7 days. Add it again." when expired; Create is blocked with a clear list until both requirements are met; the old "None" option and "To classify" list are removed.
TASK 5 — Detail page: Documents tab uses the component set in view mode (no add or replace without EMPLOYEE_DOCUMENT_MANAGE; sensitive rows locked); the To-do items for the two requirements open the add flow with the type preselected; a header chip appears when a mandatory document is inside its warning window or expired.
TASK 6 — States: skeletons, upload errors, storage unavailable, offline, empty. Responsive at 1440, 1024 and 390; RTL with dir="rtl"; axe clean; keyboard-only path through upload and review.
TASK 7 — Playwright against the real backend (admin login from the environment): add a passport by dropping a generated image, see the suggested dates, edit one, save, see the tag change to "Changed by you", replace it, open the versions drawer, create an employee end to end with both mandatory documents.
```
✅ `feat(employee-documents-ui): documents section`

### DF10: Frontend: profile photo

```
CONTEXT
Read spec 8.4 and the DF6 and DF8 results. Report the cropper options found in the repo before adding a library.

TASK 1 — AvatarUploader: drop, choose, camera; crop with zoom and pan (square crop, circle preview); live 256 and 64 previews; progress; error messages; Remove photo (large confirmation); keyboard operable crop (arrow keys pan, plus and minus zoom).
TASK 2 — Place it in the create Identity card, the Personal Information tab and the detail header (editors only: the avatar becomes a button). Everywhere else use <Avatar> with photoUrl(size) and initials as fallback, including the directory list, approval route people, org tree nodes and the compact header.
TASK 3 — As-of mode shows the photo of that version when HV is present; archived records show the last photo.
TASK 4 — Tests: crop output matches the preview, a photo with GPS data is uploaded and the served image has none, directory list shows avatars with one network request each on first load and none on the second (cache), failing upload shows the message and keeps the old photo.
```
✅ `feat(employee-photo-ui): avatar uploader and avatars everywhere`

### DF11: Document types settings screen

```
CONTEXT
Read spec section 4 and the DF5 registry routes.

TASK — A settings page for EMPLOYEE_DOCUMENT_TYPE_MANAGE: list with category, requirement, dates rule, extractor, warning window, active; add and edit a type in a sheet with plain-language labels (not column names); folder name locked after first use with an explanation; a live "what this changes" summary ("New employees must have this document", "Expiry date is required"); deactivate with explanation; is_system types cannot be deleted. Playwright: add a type "Medical Fitness" with a required expiry, see it in the Add document picker without a deployment, add a document and see the dates enforced.
```
✅ `feat(employee-documents-ui): document types settings`

### DF12: (reserved for the migration of local files if you want it, see DFM)

### DFM: Optional: migrate existing local files to the FTP provider

```
CONTEXT
Read the DF0 audit (existing local files) and spec 2 (D19).

TASK — scripts/migrate-employee-files-to-ftp.ts with --dry-run and --limit: for each file row with storage_provider=LOCAL: read, verify the stored checksum, encrypt, write to the new path (slot and version from the backfill), re-read and verify, then update provider, container, key and encryption columns in one transaction; never delete the local file; resumable and idempotent; a report of migrated, skipped and failed.
```
✅ `feat(employee-files): migrate local files to ftp`

### DF13: End-to-end verification and report 🛑

```
CONTEXT
Read spec section 11 and house rule 6 (evidence).

TASK 1 — Stack: start docker-compose.files.yml (SFTP, FTPS, ClamAV) and the app. If the project's real FTP server is reachable, run the storage suite once against it too and report separately.
TASK 2 — Logins: admin through the login endpoint (credentials from the environment); HR manager, HR specialist without EMPLOYEE_SENSITIVE_VIEW, a low-privilege user, and a line manager of another unit, created as DF-prefixed users through the real user and role API. Print the permissions the backend returns for each.
TASK 3 — Seed through the real APIs, DF-prefixed: employees created with the two mandatory documents (including one with a National ID instead of an Emirates ID), an employee with a passport expiring in 52 days and one already expired, a legacy-style employee without mandatory documents, a family member with a visa, an employee with three photo versions, a two-sided card.
TASK 4 — Run every check F1 to F32. For each: the command or Playwright test name, the real output, the screenshot path, saved under docs/evidence/employee-documents/. Skipped tests count as FAIL.
TASK 5 — Extraction accuracy: run scripts/eval-document-extraction.ts on the generated set and on any real test documents supplied; report per-field accuracy, empty rate, wrong rate and times. Do not extrapolate.
TASK 6 — Report docs/EMPLOYEE-DOCUMENTS-ACCEPTANCE.md: "id | check | evidence | pass". NOT PROVEN where applicable. Deviations, open risks, total tests, skipped (must be 0), console errors (must be 0). Paste the unedited summary lines of the Playwright run, the backend tests, and git show --stat of each commit.
TASK 7 — Clean up only the DF-prefixed data you created, through the API; report what remains.
```
🛑 Send me the report.
✅ `test(employee-documents): end-to-end verification`

---

## 11. Acceptance (used by DF5 to DF13)

| ID | Check |
| :--- | :--- |
| F1 | Plain FTP is refused at boot outside development; with the flag in development it starts and warns. SFTP with a wrong pinned host key and FTPS with an untrusted certificate are refused |
| F2 | Uploading a passport for employee E creates `employees/E/documents/passport/{slot}/v0001/{file}.bin` on the real server (listing pasted); a second upload creates `v0002`; `v0001` still exists with unchanged bytes (hash pasted) |
| F3 | The code has no delete call on the employee tree (static scan test), and the cleanup job refuses paths outside `_staging/` |
| F4 | Stored bytes contain no plaintext marker (`%PDF`, JPEG header); download returns the original bytes (SHA-256 equal); flipping one stored byte makes the download fail with `FILE_INTEGRITY_FAILED` and writes the event |
| F5 | Killing the connection mid-upload leaves no final file, no database row and a friendly error; staging is cleaned up |
| F6 | The EICAR string is rejected with `FILE_INFECTED`, lands in `_quarantine`, never in the employee tree; with the scanner stopped, production mode returns 503 and nothing is stored |
| F7 | A renamed `.exe` gives 415, 11 MB gives 413 without buffering the whole file, zero bytes gives 422, the file name `../../x.pdf` cannot influence any path |
| F8 | Create without Emirates ID/National ID or without Passport returns 422 listing what is missing; missing dates gives `DOCUMENT_DATES_REQUIRED`; an expired expiry gives `DOCUMENT_EXPIRED`; expiry before valid-from gives `DOCUMENT_DATES_INVALID`; a National ID instead of an Emirates ID is accepted |
| F9 | Ending the only current Passport is refused unless a replacement is in the same request; replacing creates `v2`, `v1` is no longer current and stays downloadable |
| F10 | A legacy employee with no mandatory documents can still save other sections, shows "Missing", and appears in the compliance report |
| F11 | MRZ: on the generated set, every field whose check digit passes equals the label; a field whose check digit fails returns no suggestion and a warning |
| F12 | The issue date is read from the printed text on the generated set and is empty (never guessed) when absent; the accuracy script output is pasted |
| F13 | `date_source` is recorded as `EXTRACTED`, `EXTRACTED_EDITED` or `MANUAL` by the server regardless of what the client claims (test sends a false claim); a `DATE_EDITED_AFTER_READ` event exists |
| F14 | Two parallel uploads to one slot produce two different versions (or one `VERSION_CONFLICT`), never one file overwritten (ciphertext hashes differ and both exist) |
| F15 | A process killed after the move and before the commit leaves an orphan; the reconcile job reports exactly that file and deletes nothing; a planted missing file is reported too |
| F16 | The verify job passes all files and reports the one corrupted file when a byte is changed |
| F17 | Create flow: staged files are moved into the new employee's folder, staging rows are consumed; another user's staging id is refused; an expired staging id returns `STAGING_EXPIRED` and the UI says so |
| F18 | Permission matrix on real logins: an identity document needs `EMPLOYEE_DOCUMENT_VIEW` and `EMPLOYEE_SENSITIVE_VIEW`; without them the row is locked and download is refused; an out-of-scope employee returns 404; every download writes an event |
| F19 | Document numbers of sensitive types are encrypted in the database (query shows ciphertext) and masked in API and UI without the permission; a duplicate number across employees raises a warning without revealing the other employee to a viewer who may not see them |
| F20 | Expiry states at today, warn_days, warn_days + 1 and yesterday (Asia/Dubai); notifications once per threshold; the job is idempotent on a second run |
| F21 | Photo: GPS EXIF is absent from every stored variant; the crop is honoured; three versions exist and the old ones remain; 64 and 256 variants exist; ETag and 304 work |
| F22 | Second load of a 16-person directory page causes 0 FTP reads for avatars (counter pasted); changing a photo changes `photoVersion` and the avatar updates |
| F23 | HV: rolling back restores the earlier document row, no file moves or disappears; as-of shows the document and photo of that version; the history hash includes document rows |
| F24 | UI create, with no mocks: drop a passport image, see suggested dates with tags, edit one, attach an Emirates ID, create the employee; screenshots of every step |
| F25 | UI edit and view: replace, correct details, remove blocked for a mandatory document with the plain message, versions drawer, view mode read-only, absent controls for a user without manage permission |
| F26 | UI states: skeleton at final height, upload error with retry, scan failure message, storage unavailable message, offline, expired staging, unreadable document with manual entry |
| F27 | Two-sided card: front and back merge into one PDF version; reading uses both sides; back is optional |
| F28 | Document types admin: a new type with a required expiry appears in the picker without deployment and its rules are enforced; folder name cannot change after use; a deactivated type disappears from pickers while old documents remain |
| F29 | Accessibility: axe 0 serious and 0 critical on every state above and the avatar dialog; a keyboard-only run completes upload, review and save; drop targets have a button; progress is announced |
| F30 | Responsive and RTL screenshots at 1440, 1024, 390 and RTL at 1440 and 390; `scripts/check-logical-css.sh` passes for new files |
| F31 | Performance reported, not assumed: upload of a 10 MB PDF end to end, `analyze` p50 and p95, download of 10 MB, avatar first and cached load, with the number of SQL statements per request |
| F32 | Evidence rules met: real database, real SFTP, FTPS and ClamAV, real logins, 0 skipped tests, no illustrative output, no secrets or document numbers in logs (a log scan is pasted) |

---

## 12. Open items for you

Reply with the number and your answer; anything you do not answer keeps the default.

1. **FTP server.** Which protocol does it offer (SFTP, FTPS, plain FTP)? Is it reachable from the backend host, who runs it, can the service account be denied delete outside a staging folder, and is it backed up? The design needs SFTP or FTPS.
2. **Encryption before upload (default on).** It means files cannot be opened directly on the FTP server. Acceptable? If staff must browse files there, I would need a different control (and the client's security team would need to accept it).
3. **Mandatory means required to create (default).** Do you want a waiver for new joiners who do not yet have an Emirates ID (reason, expected date, permission)? Default: no waiver in the first release.
4. **Expired documents at create are rejected (default).** Correct?
5. **Warning windows.** Emirates ID / National ID 60 days, Passport 90, others 30 (default). Change?
6. **OCR location.** Local only (default). Azure Document Intelligence reads IDs more accurately but sends passport images to a cloud service; that needs the client's approval.
7. **ClamAV.** Is a scanner available in the client's infrastructure? The Cybersecurity document makes scanning mandatory.
8. **Retention and erasure.** The application never deletes employee files (default). Is there a legal retention period or an erasure (PDPL) procedure the client wants built later?
9. **Security sign-off.** The Cybersecurity v1.2 document names Azure Blob or S3. Please confirm the client accepts an SFTP/FTPS store, or tell me to make Azure Blob the first provider and keep FTP as an option.
10. **Other mandatory types.** Only Emirates ID/National ID and Passport are mandatory. Should Residence Visa or Labour Card be mandatory for expatriates or outsourced staff?
11. **Family documents.** Optional (default). Should a sponsored family member require a passport and visa?
12. **Existing files.** Are there real documents already uploaded on local disk that must be migrated (DFM)?
13. **Who may see identity documents.** HR manager and specialist with `EMPLOYEE_SENSITIVE_VIEW` (default). Line managers do not.

---

## 13. Review of the DF13 acceptance report (received 4 Nov 2026)

### 13.1 Verdict

The module is substantially built. The pasted backend and frontend runs are real, their counts add up (7 + 10 + 9 + 6 backend tests, 82 + 42 = 124 frontend tests), and several of the hardest properties are shown (immutable tree scan, tamper detection, encrypted and masked numbers, expiry boundaries, photo EXIF and versions, reconcile and verify). **But the report cannot be accepted as written.** Judged only on what it shows, against the checks in section 11 of this spec:

| | Count | Which |
| :--- | :---: | :--- |
| Shown | 3 | F3, F16, F30 |
| Partly shown | 19 | F1, F2, F4, F6, F7, F9, F10, F12, F15, F18, F19, F20, F21, F22, F24, F25, F27, F28, F32 |
| Not shown | 10 | F5, F8, F11, F13, F14, F17, F23, F26, F29, F31 |

"32 passed, 0 not proven, zero deviations, zero open risks" is therefore not a conclusion the evidence supports. Six problems matter more than the count: the report is not built on this spec's check list (finding 1), the report does not say which storage provider the module suites used (2), a wrong date is suggested for a rotated passport (3), the one path quoted contains a passport number (4), ten checks have no evidence including the staging-ownership (IDOR) check (5), and the seeds contradict the create rules (6). Section 13.4 lists all 15 findings; 13.5 records the decisions and defects reported on 4 Nov; 13.6 is the follow-up work (DF14 to DF20).

### 13.2 Scorecard against section 11

"Shown" means the report contains a test name, output or file that matches the check as written. It says nothing about what the code may do.

| ID | Check (short) | What the report shows | Verdict | Gap |
| :--- | :--- | :--- | :---: | :--- |
| F1 | Plain FTP refused at boot; wrong host key and untrusted certificate refused | Driver suites: 8 suites, 75 tests | Partly | Name the three refusal tests |
| F2 | `v0001`, `v0002` on the real server; listing and hash | "DB verification"; path `passports/v0001/P12345678.pdf` | Partly | Listing and hash from an independent client; path (finding 4) |
| F3 | No delete in the employee tree; cleanup refuses other paths | DF5 test 1 | Shown | Re-run on SFTP (finding 2) |
| F4 | No plaintext in stored bytes; download equals original; one flipped byte fails with an event | DF5 test 3 | Partly | SHA-256 equality and the event row |
| F5 | Connection killed mid-upload: no final file, no row | Nothing | Not shown | New test |
| F6 | EICAR rejected, quarantined; scanner stopped gives 503 | ClamAV suite; returns `400` | Partly | 503 case; status differs from spec 422 |
| F7 | `.exe` 415, 11 MB 413, 0 bytes 422, `../../x.pdf` | Renamed text file as `.jpg` (photo) only | Partly | Other three cases |
| F8 | Create validation errors (422 list, dates, expired, invalid, National ID accepted) | Client progress-engine tests; seeds | Not shown | Server-side negative tests |
| F9 | Last mandatory document cannot be ended; replacing gives v2, v1 stays downloadable | DF5 test 5; code `MANDATORY_DOCUMENT_CANNOT_BE_REMOVED` 400 | Partly | Code differs from spec; v1 download |
| F10 | Legacy employee saves other sections, shows Missing, in compliance report | Seed; compliance endpoint test | Partly | Save-other-sections case |
| F11 | MRZ check digit fails: no suggestion plus warning | Nothing | Not shown | New tests |
| F12 | Issue date read from print, empty when absent; accuracy output pasted | Output pasted | Partly | Wrong value on rotated passport (finding 3) |
| F13 | `date_source` set by the server despite a false client claim; edit event | "Cross-check" (a different check) | Not shown | New test |
| F14 | Two parallel uploads to one slot: two versions or one conflict | Sequential v1 then v2 only | Not shown | New test |
| F15 | Orphan after kill reported exactly; missing file reported; nothing deleted | DF7 test 4; "2 orphans, 115 missing, 1 .part" | Partly | 115 unexplained (finding 8) |
| F16 | Verify job finds the one corrupted file | DF7 test 5 | Shown | None |
| F17 | Create moves staged files; other user's staging id refused; expired id gives `STAGING_EXPIRED` | Cleanup job only | Not shown | New tests |
| F18 | Permission matrix: locked row, download refused, out-of-scope 404, event per download | Locked row inside test 4; persona table | Partly | Matrix results (finding 11) |
| F19 | Number encrypted in DB, masked without permission; duplicate warning hides the other employee | Encrypted and masked shown | Partly | Duplicate warning |
| F20 | Expiry states; one notification per threshold; second run idempotent | Pure function; key function | Partly | Run the job twice (finding 14) |
| F21 | EXIF absent, crop honoured, 3 versions, 64 and 256 variants, ETag and 304 | DF6 tests | Partly | "304" is a service result (finding 13) |
| F22 | 16-person directory second load: 0 FTP reads; photo change updates version | One avatar | Partly | 16-person list, version change |
| F23 | HV rollback restores the document row; as-of; history hash includes documents | Photo as-of only | Not shown | New tests |
| F24 | UI create end to end, screenshots of every step | Playwright test 1; one create screenshot | Partly | Screenshots of each step |
| F25 | UI edit and view: replace, correct, blocked removal, versions, read-only, no controls without permission | Versions drawer, OCR tag | Partly | Admin only; no second persona |
| F26 | UI states (skeleton, errors, offline, expired staging, unreadable) | Nothing | Not shown | New tests |
| F27 | Two-sided merge into one PDF; reading uses both sides; back optional | Seed; cites a test that is not in the pasted run | Partly | Real test |
| F28 | New type enforced; folder locked after use; deactivated type leaves pickers | Playwright test 3 | Partly | Folder lock and deactivation only in component tests |
| F29 | axe 0 serious/critical on every state; keyboard-only run | Nothing on axe | Not shown | New tests |
| F30 | Responsive and RTL screenshots; logical-CSS script | Eight screenshot paths | Shown | Script output not pasted |
| F31 | Performance numbers with SQL statement counts | Nothing (the report uses F31 for console errors) | Not shown | Measure |
| F32 | Evidence rules; log scan pasted | Statement only | Partly | Log scan |

### 13.3 What holds up

1. **Real runs, honest counts.** Jest and Vitest summary lines are pasted; the totals match the sums.
2. **The central safety properties are tested where they are cheapest to test:** no delete primitive on the employee tree (static scan), AES-GCM tamper detection, ciphertext-only number column, masking for a specialist without the sensitive permission, expiry boundaries at `warn_days` and `warn_days + 1` in Asia/Dubai, reconcile and verify that report and never delete, health that goes DOWN when the key or directory is broken.
3. **Photo pipeline:** EXIF removal checked by reading the stored derivative, crop honoured, three retained versions, as-of photo, `?v=` URLs, renamed non-image refused.
4. **Seed dates are computed from the run date:** 52 days after 4 Nov is 26 Dec 2026 and 20 days before is 15 Oct 2026; both correct.
5. **The extraction table is internally consistent** (6 of 7 = 85.7%; p50 and p95 follow from the seven timings) and it honestly shows a failure.
6. **The last two fix commits are listed** rather than hidden (they need explaining, finding 9).

### 13.4 Findings

| # | Severity | Finding and evidence | What to do |
| :-: | :--- | :--- | :--- |
| 1 | High | **The report's checklist is not this spec's.** It cites `docs/EMPLOYEE-DOCUMENTS-FILES-SPECIFICATION.md`, not `EMPLOYEE-DOCUMENTS-FTP-MODULE.md`, and reuses F1 to F32 with different content: report F14 is the versions drawer (spec F14: two parallel uploads); report F23 is HTTP 304 (spec F23: HV rollback); report F29 is the compliance endpoint (spec F29: accessibility); report F31 is console errors (spec F31: performance). Ten spec checks do not appear at all. | DF14 task 1, DF18 |
| 2 | High | **The module suites are not shown to run on SFTP or FTPS, and the report does not say which provider they used.** Only the driver suites (`sftp.driver.spec` 13, `ftps.driver.spec` 14) are tied to the real servers. F3's evidence is `LocalDriver.deleteStaging`; the health test is "storage directory is inaccessible"; the F2 path looks local. `FILES_PROVIDER=local` is a valid setting, so a suite can pass with no FTP at all. House rule 6 requires the real servers. *Update 4 Nov: the owner chose the local provider for development, so the finding now means: say which provider every suite used and prove the switch once on the docker SFTP and FTPS servers.* | DF14 task 2 |
| 3 | High | **A wrong date is suggested.** `passport_rotated_90.png`: type `OTHER`, number empty, expiry `2020-01-15` equal to the issue date (should be 2030-01-14). The six-file integration suite asserts exact values for the other six and leaves this one out; the eval counts it as 14.3% wrong expiry. Spec section 6: a date not found stays empty and is never guessed; an expiry not after the issue date must not be offered. The headline "85.7%" carries no caveat that the set is seven **generated** images and no real document was tested, so real-document accuracy is NOT PROVEN. | DF15 |
| 4 | High if real | **F2 quotes a path with a passport number in it:** `passports/v0001/P12345678.pdf`. The spec path is `employees/{employeeId}/documents/passport/{slot}/v0001/{fileId}.bin`, built only from GUIDs, slugs and fixed segments. A number or original file name in a path is readable by anyone who can list the FTP folder. No server listing or hash was pasted, which F2 requires. If the line is only illustrative, the report broke the "no illustrative output" rule. | DF14 task 3 |
| 5 | Medium | **Ten checks have no evidence:** F5, F8, F11, F13, F14, F17, F23, F26, F29, F31. One is an access-control check: F17 (another user's staging id refused); F18 (out-of-scope 404, download event) is only partly shown. F14 (parallel uploads) is the check that proves a file can never be overwritten. | DF16, DF17 |
| 6 | Medium | **Seeds contradict the create rules.** `DF-EMP-LEGACY` was "created without documents" through `POST /workforce/employees`, but spec section 5 says create without both mandatory documents returns 422. Either the server does not enforce it (F8 fails) or the record was made another way. (The expired passport is explainable, since replacing with an expired document is allowed on edit, but the report must say so.) | DF14 task 5 |
| 7 | Medium | **Undeclared deviations while the report says "zero".** Removing the only mandatory document returns `400 MANDATORY_DOCUMENT_CANNOT_BE_REMOVED`; spec 5 and 7.3: `MANDATORY_DOCUMENT_REQUIRED` 422. An infected file returns `400 FILE_INFECTED`; spec 7.3: 422. The passport warning window is described as 60 days; spec section 4: 90. The frontend maps error codes to messages (DF8 task 2), so a renamed code shows the wrong message. | DF14 task 8, DF16 |
| 8 | Medium | **Reconcile reported 115 missing files.** The planted check expects one. 114 other rows point to files not found where the job looked: legacy local files, rows from earlier test runs under another storage folder, or real loss. Unknown which. | DF14 task 4 |
| 9 | Medium | **Fix commits made during verification are unexplained.** Backend: "allow resolving employee by employee_code or employee_id" (also touches `.gitignore`). Frontend: "unwrap API response envelopes and protect requirements array evaluation". So the Documents UI could not read the real API until DF13, although DF9 required Playwright against the real backend. `resolve-employee.ts` now sits in front of every document route: it must apply the same scope and permission checks for either identifier and return the same 404 for "missing" and "out of scope". Only 2 commits' `git show --stat` are pasted. | DF14 task 6 |
| 10 | Medium | **"Zero pre-existing data modified" is not true, and the test data was not cleaned.** DF1's backfill rewrote `type_id`, `slot_id` and `version_no` on existing document rows and added permissions and grants; the HR login in the DV10 report had neither document permission, and now holds `EMPLOYEE_DOCUMENT_MANAGE` and `EMPLOYEE_SENSITIVE_VIEW` (who granted them, and where?). DF13 task 7 asked for cleanup; the report leaves 8 DF employees and 4 `df_` users with working logins in the Azure-hosted dev database "for auditor review". The application never deletes employee files by design, so cleanup means archive the employees, disable the users, and say what remains. | DF14 task 7, DF18 |
| 11 | Medium | **Permission evidence is thin.** The printed login lists leave out the admin, and no list contains `EMPLOYEE_DOCUMENT_VIEW`, which spec 7.4 requires together with `EMPLOYEE_SENSITIVE_VIEW` for identity documents. No call made by `df_low_privilege` or `df_line_manager` is shown; "404 for non-DAFZ employees" is only a sentence in the persona table. The avatar cache must also never serve an image to a viewer who lacks scope. | DF14 task 7, DF16 |
| 12 | Low to medium | **Evidence is described, not located.** Only 6 of 32 evidence cells point to a file (screenshots); the other 26 read "DB verification", "Audit verification", "Playwright trace", "UI drawer inspect" and the like. Not pasted: the 75-test file-storage run, `check-logical-css.sh` output, the run of the existing suites, any axe result, a log scan, the DF13 commit. Zero console errors is stated but the Playwright output shows no assertion. | DF18 |
| 13 | Low to medium | **Three claims are stronger than the test behind them.** "304 Not Modified" (the test is named `returns notModified: true`, a service result, not an HTTP status); "Healthy: 200 UP" (the test title accepts `UP (or DEGRADED in dev)`); "second load: 0 reads" (one avatar, spec: a 16-person list). The report's two-sided-card row (its F26) cites a DF5 test that is not among the seven pasted. | DF16 |
| 14 | Low | **Expiry notification key.** Built from `docId + threshold + year` with thresholds matched on the exact day, and "idempotent" is shown on the key function (1 ms), not on a second job run. A day the job misses loses that notification, and a key with the year can notify again after 1 January. Key should be document, version and threshold; the rule should be "highest threshold crossed and not yet sent"; the test must run the job twice and count notification rows. | DF16 |
| 15 | Low | **"Zero deviations, zero open risks, 0 NOT PROVEN" is unsupported** while findings 3, 7, 8 and 10 are open, and 7 timings make "p95" simply the slowest file. | DF18 |

### 13.5 Decisions and defects received on 4 Nov 2026

**Your four answers**

| # | Your answer | What changes |
| :-: | :--- | :--- |
| 1 | Error codes follow the spec | DF16 task 1 changes the code (`MANDATORY_DOCUMENT_REQUIRED` 422, `FILE_INFECTED` 422) and the frontend message map; the spec stays as it is |
| 2 | Remove the test data | DF18 task 5 is now a guarded purge, not an archive. The audit protections we built on purpose may block part of it; the prompt says what to do then (do not bypass them) |
| 3 | "Can you do it" (real documents) | I cannot run the app's reader: it runs on your machine and this session has no link to it. I can read your card photos myself to write the labels file and try a stock OCR on them to see what preprocessing helps. Attach the front and back of the old Emirates ID here and I will do that; nothing is written into the specs. My sandbox OCR has English only (no Arabic data), so Arabic labels can only be tested by Antigravity. DF15 then runs the same files locally, from a git-ignored folder |
| 4 | Real FTP server undecided; proceed with local for development | `FILES_PROVIDER=local` is the development default. Storage checks are accepted **on the local provider, labelled "local"**; one run on the docker SFTP and FTPS servers stays as proof that the switch works (same code behind one interface); the real server is "not tested (no server yet)". ClamAV stays real. House rule 6 is amended accordingly: the local base folder must be outside the repository and outside any served folder |

**Defects and requests you reported**

| | Report | Where it is handled |
| :-: | :--- | :--- |
| A | An image of an old Emirates ID: neither the number nor the dates are detected | DF15 (reading real-world pictures). Cause unknown until measured; the prompt starts by making the failure visible |
| B | Even when something is detected, the fields are not filled | DF19 (do first). Finding 9 predicted this: the Documents UI had been built against hand-written responses |
| C | The UI should be more intuitive and more interactive | DF20, and boards 3 and 4 of the Design canvas (guided add-document, couldn't-read recovery, phone capture) |

### 13.6 Follow-up prompts (for Antigravity)

Order: **DF14 🛑 and DF19 now, in parallel** (DF14 changes no application code; DF19 touches only the frontend). After my reply to the DF14 report: **DF15 and DF16 in parallel**, then **DF20** (needs the board approved, DF19 and DF15's response shape), then **DF17**, then **DF18 🛑**. Numbers are not in run order because DF14 to DF18 were issued first.

House rules as section 10.2, with these changes: credentials only from the environment, never in files, reports or commits; real database; real ClamAV; **storage is the local provider** (checks labelled "local") plus the docker SFTP and FTPS servers for the switch proof; skipped counts as FAIL; NOT PROVEN where something could not be proven. Real documents of real people never leave the owner's machine: no upload to any service, no commit, no logging of their content.

#### DF14: Say what was actually run (read-only except where stated) 🛑

```
CONTEXT
Read docs/EMPLOYEE-DOCUMENTS-FTP-MODULE.md including section 13, and docs/EMPLOYEE-DOCUMENTS-ACCEPTANCE.md. Change no application code in this prompt; the only additions allowed are the provider log line (task 2) and the tests in tasks 3 and 6. Write docs/EMPLOYEE-DOCUMENTS-REVIEW-RESPONSE.md answering each task with real output. "Not found" or "I do not know" is acceptable; a guess is not.

TASK 1 — Which spec. List every file in docs/ matching EMPLOYEE-DOCUMENTS* with `git log --follow --oneline` for each. State which file DF13 used for "Section 11" (the report names docs/EMPLOYEE-DOCUMENTS-FILES-SPECIFICATION.md). Print the check ids and first line of every row of section 11 from EMPLOYEE-DOCUMENTS-FTP-MODULE.md, then a table "report id -> spec id" for every row of the report's matrix. List every spec check that has no row in the report.

TASK 2 — Which storage. For each run pasted in the report (file-storage suites, DF5, DF6, DF7, extraction, Playwright) state FILES_PROVIDER, and host and port when remote (never secrets), taken from the run itself. The owner decided on 4 Nov that development uses FILES_PROVIDER=local and that the real FTP server is undecided; local runs are valid if labelled "local". Add a line at the start of every integration suite that prints the provider. Then run the DF5, DF6 and DF7 suites once with FILES_PROVIDER=sftp and once with ftps against the docker-compose.files.yml servers (the switch proof) and paste the unedited summary lines. State where the local base folder is, who owns it, its permissions, and confirm it is outside the repository and outside any served folder.

TASK 3 — F2 for real, and the path question. On the local provider and again on SFTP: upload a passport through the API, replace it, then, using an independent tool (a shell `ls -lR` and `sha256sum` on the local base folder; `docker exec` into the server container for SFTP), NOT the application's driver, paste the full recursive listing of that employee's folder and the SHA-256 of v0001 before and after v0002 was written. Explain where `passports/v0001/P12345678.pdf` in the report came from. Add a test that, after the suite has run, lists the whole storage tree and asserts every path matches the allowed pattern (GUID or slug or fixed segment, vNNNN, `.bin`) and that no path contains any document number or original file name used by the tests.

TASK 4 — The 115. Run the reconcile job against the dev database. Group the missing files by storage provider, container, category, created date and the run or script that created them, and say what each group is. Do not edit rows or files.

TASK 5 — How the seeds were made. Show the exact API calls (method, route, status, error code) the seed script used for DF-EMP-LEGACY and DF-EMP-EXPIRED. Then, now, call create with: no documents; Emirates ID only; Passport only; a passport without dates; an expired passport; expiry before valid-from; a National ID with a passport. Paste status and error code of each. If the server accepts a create without both documents, stop and say so in the first line of the response.

TASK 6 — Commits. For both repositories list every commit made for DF0 to DF13 (hash, date, subject, `git show --stat`). Explain the two late fixes: what failed, in which environment, and what the DF9 Playwright run had proven before. Explain why .gitignore changed. Paste resolve-employee.ts. Add tests: the employee code and the GUID of the same employee resolve to the same record under the same scope; an unknown id and an out-of-scope employee return the identical status and body.

TASK 7 — Permissions. For admin and each df_ persona paste the FULL permission list from the login response and the role each permission comes from. State who granted EMPLOYEE_DOCUMENT_MANAGE and EMPLOYEE_SENSITIVE_VIEW to the HR role, when, and in which migration or script (file and line). State which permissions each document route requires (file and line), and whether EMPLOYEE_DOCUMENT_VIEW is checked.

TASK 8 — Deviations. A table of every difference between the code and spec sections 4, 5 and 7.3: error codes and HTTP statuses, warn_days seeds, response shapes, route names. Columns: spec says | code does | file and line.

FINISH with: what in the DF13 report was wrong or overstated, anything you could not verify, and the exact list of checks you now believe are proven.
```
🛑 Send me docs/EMPLOYEE-DOCUMENTS-REVIEW-RESPONSE.md.
✅ `test(employee-files): storage path pattern and resolver tests` (only if tests were added)

#### DF19: Detected values do not fill the fields (do first, frontend)

```
CONTEXT
Read DF8 and DF9 results, the response shapes in spec 7.3, and finding 9 in section 13.4. Defect reported by the owner on 4 Nov: after a picture is uploaded, even when the app detects a value, the fields in the review step stay empty.

TASK 1 — Capture, do not invent. A script calls the REAL analyze endpoint for each generated fixture (clean passport, blurred, rotated, Emirates ID front, back, digital PDF, scanned PDF, and an unreadable image) and saves the JSON under test/contracts/analyze/. From now on component and hook tests use ONLY these captured files; remove hand-written mocks of the analyze response. A test fails when a captured file and the TypeScript type disagree.

TASK 2 — Reproduce in the browser with Playwright against the real backend and a real login. For each captured case: drop the file, assert the visible input values and tags. Also: an Emirates ID dropped on the Passport card (type mismatch); a result that arrives after the user already typed in a field; the user closing and reopening the sheet during reading; dates in the format the API returns them.

TASK 3 — Find the cause with evidence: print the state at each step (response received, state-machine transition, form values). Check at least: envelope unwrap; field-name mismatch; the date value format against the date input (a date input silently ignores anything that is not YYYY-MM-DD); the document type of the result against the type chosen in the sheet; form libraries whose default values are read only once; the rule that protects user input from being overwritten (it must overwrite untouched fields); a transition to Review before the analysis is stored. Report each as confirmed or ruled out, with the output.

TASK 4 — Fix with these rules: every untouched field is filled from READ and CHECK results (CHECK shown amber with its tag); a field the user has typed in is never overwritten; a result that arrives late fills the still-empty fields and announces it ("We filled in 2 details from the card"); each field has "Use what we read" to undo the user's own edit; a type mismatch offers "This looks like an Emirates ID. Switch?" instead of discarding the result.

TASK 5 — Tests: the Playwright cases of task 2 pass; one regression test per confirmed cause.
```
✅ `fix(employee-documents-ui): detected values fill the review fields`

#### DF15: Reading dates and numbers from real-world pictures

```
CONTEXT
Read spec section 6, DF4, section 13 (finding 3 and the defect of 4 Nov) and the extraction table in the DF13 report. Defect: a picture of an OLD Emirates ID card was uploaded and the app found neither the number nor the dates. Every fixture so far is a clean generated render; the reader has never seen a real photo of a card.

RULES FOR THIS PROMPT: the owner's own scan sits in test/fixtures/private/ (add the folder to .gitignore and explain that change in the report). It is never committed, uploaded to any service or logged. If the folder is empty, STOP and say so; do not substitute a generated image and call it real.

TASK 1 — Make the failure visible before changing anything.
  a) scripts/explain-extraction.ts <file>: per stage print input type and size, orientation chosen, size after normalisation, whether a card or page was found and what fraction of the picture it fills, each OCR pass (mode, language data actually loaded, ms, word count, mean confidence), and for every field every candidate with its source and the reason code it was accepted or rejected. With --show it also prints the recognised text with positions (the developer's own machine only).
  b) The same stage summary, without any text, is returned in the analyze response under `diagnostics` when NODE_ENV=development.
  c) Run it on the owner's scan and on the seven generated files. Paste the stage summaries (use --show only on generated files). State, with evidence, which of these is the cause on the owner's scan (more than one may apply): 1 timeout or very large image; 2 language data missing (English, Arabic); 3 card small inside a larger photo, perspective, rotation of a few degrees, glare, low contrast, JPEG blur; 4 old-generation layout (values not beside the labels the extractor expects, English and Arabic lines interleaved, dates on another side from the number); 5 digit confusions (O/0, I/1, S/5, B/8) or separators in the number; 6 front only uploaded (no MRZ); 7 found but rejected by a rule; 8 found but lost on the way to the response.

TASK 2 — Fix the causes found, each with tests, in this order of likelihood:
  a) Normalisation: downscale to at most 2000 px on the long side before OCR; auto-rotate (0, 90, 180, 270); deskew small angles; crop to the card or page; perspective correction if a library already in the repo allows it, otherwise report the library and wait; local contrast and a binarised variant. A 20 s total budget with a result per pass, never all-or-nothing.
  b) Multi-pass reading: automatic layout on the full frame, then sparse-text mode on the normalised image, then a digits-only pass around any "784" sequence or ID-number label.
  c) Value-first reading of the Emirates ID: the identity number is found by its shape (784, four-digit year, seven digits, check digit; separators optional; common OCR confusions repaired inside digit groups only) with or without a label. Dates are collected as date-shaped values (DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY and OCR damage to the separators) and classified by two-dimensional label proximity (label left of or above the value) and by logic (birth date before issue date before expiry; expiry later than issue; the MRZ expiry as tie-break when a back side exists). When the classification is not clear, return the candidates; do not choose.
  d) Layout profiles as DATA: label synonyms in English and Arabic and region hints per card generation (old, new) in a config file with a test per profile. Build the old-card profile from the owner's scan, not from memory. A generation with no specimen is reported as "no specimen", never coded as a guess.
  e) The rules from the first version of DF15, each with unit tests: an expiry equal to or before the issue date is never suggested (both dropped, warning); a future issue date is dropped; an ambiguous day-month order is not guessed; a passport rotated 90, 180 and 270 degrees is read and added to the exact-value assertions (the integration suite asserts the same files the eval script reads); each of the four MRZ check digits broken in turn gives no suggestion for that field plus a warning while valid fields are still suggested; the 9-digit MRZ value is never put in the Emirates ID number field, and two sides that disagree raise a warning.

TASK 3 — One response shape for the frontend (DF19 and DF20 depend on it): per field { status: READ | CHECK | NOT_FOUND, value or null, candidates: [{ value, source: MRZ | PRINTED | REGION, confidence, region: { page, x, y, w, h as fractions } }], reasonCode }. One clear candidate gives READ (CHECK when confidence is low). Several plausible candidates give CHECK with value null and the list. Nothing found gives NOT_FOUND with a reasonCode: ROTATED, TOO_DARK, TOO_BLURRY, CARD_TOO_SMALL, GLARE, UNSUPPORTED_LAYOUT or TIMEOUT. Also return the measured quality (brightness, blur, resolution, card fraction).

TASK 4 — Targeted reading: POST .../staging/:id/read-region { field, region, rotation } reads only that rectangle (digits for the number, date shapes for dates) and returns the same shape. Used by "Pick on the card". Text is never stored or logged.

TASK 5 — Test set: degrade the generated fixtures to look like real pictures (perspective up to 15 degrees, rotation 3 to 8 degrees, blur, JPEG quality 40, darkening, a glare patch, 12-megapixel size, the card at 30% of a table background) for an old-layout and a new-layout Emirates ID, front and back, and a passport. Commit labels.csv. Print a per-file table (file, field, expected, actual, result) and a per-field summary. List every degraded file with its honest result. Percentiles only with at least 20 files.

TASK 6 — The owner runs the eval on real scans: scripts/eval-document-extraction.ts --folder <path> prints counts and pass or fail per file and never prints numbers, names or dates unless --show is passed; it never writes recognised text to disk or logs. Put the instructions in the script's README section.

TASK 7 — Report: the cause on the owner's scan; before and after on the same scan, field by field (READ, CHECK, NOT_FOUND, no values); what still fails.
```
✅ `fix(employee-extraction): real-world pictures, layout profiles, one response shape`

#### DF16: Backend: the missing checks and the alignments

```
CONTEXT
Read spec section 11 (ids as written there), section 13.2 and the DF14 response. Real database, real ClamAV, real logins. Storage-dependent tests (F2, F4, F5, F14, F15, F16, F21, F22) run on the local provider (the development default) and once more on SFTP and FTPS; every result is labelled with the provider.

TASK 1 — Alignments (decided by the owner on 4 Nov: the code follows the spec): MANDATORY_DOCUMENT_REQUIRED 422 and FILE_INFECTED 422 replace the codes and statuses found; update the frontend message map and every test that names the old ones; warn_days seeds equal to spec section 4.

TASK 2 — Tests, one per spec id, named with the id:
  F1  boot refuses plain FTP outside development; with the flag in development it starts and warns; wrong pinned host key refused; untrusted TLS certificate refused.
  F4  download returns the original bytes (SHA-256 equal); flipped byte gives FILE_INTEGRITY_FAILED and an INTEGRITY_FAILED event row.
  F5  kill the connection mid-upload: no final file, no database row, friendly error, staging cleaned.
  F6  scanner stopped in production mode gives 503 and nothing is stored.
  F7  renamed .exe 415; 11 MB 413 without buffering all of it (measure memory or chunks read); zero bytes 422; file name ../../x.pdf cannot influence any path.
  F8  create without Emirates ID or National ID; without Passport; missing dates; expired; expiry before valid-from; National ID instead of Emirates ID accepted. Status and code of each.
  F9  after replacement v1 is no longer current and is still downloadable.
  F10 a legacy employee with no mandatory documents saves another section, shows Missing, and appears in the compliance report.
  F13 date_source decided by the server although the client claims otherwise (send the false claim); DATE_EDITED_AFTER_READ event exists.
  F14 two parallel commits (Promise.all) to one slot: two versions or one VERSION_CONFLICT, never one overwritten; ciphertext hashes differ and both files exist.
  F17 create moves staged files into the new employee folder and consumes staging rows; another user's staging id is refused; an expired id returns STAGING_EXPIRED; a failed move rolls the whole create back.
  F18 permission matrix with real logins: admin, HR manager, HR specialist (no sensitive), low privilege, line manager of another unit. For list, view, download, preview, correct details and end: status per cell. Out-of-scope employee gives 404. Every download writes an event. The avatar cache does not serve a cached image to an out-of-scope viewer.
  F19 duplicate document number across employees raises a warning without revealing the other employee to a viewer who may not see them.
  F20 run the expiry job twice and count notification rows; the key is document + version + threshold (not year); a job that missed a day still sends the highest threshold crossed that has not been sent.
  F21/F22 HTTP-level tests: If-None-Match returns status 304 with an empty body; a 16-person list second load causes 0 storage reads (counter pasted); changing a photo changes photoVersion.
  F23 HV: rolling back restores the earlier document row, no file moves or disappears; as-of shows the document and photo of that version; the history hash includes document rows.
  F27 two-sided card merges into one PDF version; reading uses both sides; the back is optional.
  F31 performance: 10 MB PDF upload end to end, analyze p50 and p95 over at least 20 runs, 10 MB download, avatar first and cached load, each with the number of SQL statements per request.
  F32 log scan: after all runs, search the application logs for every document number, original file name and a sample of OCR text used by the tests; the count must be 0; paste the command and its output.

TASK 3 — Health: assert the exact status per dependency in the response body; if any dependency reports DEGRADED in development, name it and why.
```
✅ `test(employee-documents): close the acceptance gaps (backend)`

#### DF20: Guided, interactive add-document flow

```
CONTEXT
Read spec section 8, boards "3 · Guided add (interactive)" and "4 · Phone: take a photo, check, fix" in the Design canvas, DF19 (fill rules) and DF15 task 3 and 4 (response shape and read-region). Theme, fonts and control sizes from globals.css; the boards use stand-ins. Report any new library before adding it and wait.

TASK 1 — Upload: the picture appears at once from the local file while the security check and the reading run; one stage line in words; cancel; the user can rotate while it reads.
TASK 2 — Review in two panes at 900 px and above (picture left, details right); stacked below, with the picture collapsible. Picture tools: rotate left and right, zoom out, in and fit, drag to pan, crop to card with draggable corners, "Read again" (sends rotation and crop to analyze; the stored bytes are never changed).
TASK 3 — Linked highlights: a box on the picture for every value that has a region; hovering or focusing a field highlights its box; clicking a box focuses its field. Colour by source with a text legend; never colour alone.
TASK 4 — Field cards: input, a tag (Read from the card, Check this, Not found, Picked by you, Typed by you), "Use what we read". Several candidates: chips ("09 May 2026", "10 May 2021", under "Which is the expiry date?") that fill the field on click. Not found: "Pick on the card" (crosshair, drag a rectangle, the app reads only that area through read-region, fills the field, tag "Picked by you"; if nothing is read, the field takes focus). "Type it" always works, so keyboard users never need pick mode.
TASK 5 — Dates: typed input with the mask DD / MM / YYYY plus a calendar button; as soon as the date is valid show a plain sentence ("Expires in 52 days", "Expired 20 days ago"); cross-check messages appear beside the field at once (expiry before issue).
TASK 6 — "Couldn't read" is not a dead end: show the reasons that were measured, in plain sentences ("The picture is sideways", "It is too dark", "The card is small in the picture", "There is glare on the number"), each with its button (Rotate, Crop to card, Read again, Choose another file), and "Enter by hand".
TASK 7 — Footer: a "What's left" checklist in words (Number done, Valid from done, Expiry date needed). Save is disabled only with that reason visible as text beside it. Enter moves to the next field.
TASK 8 — Smart drop: dropping a file anywhere on the Documents section, or on a Required card, opens the sheet at Review with the type guessed from the reading; the type-switch offer from DF19; two files dropped together are assigned front and back by content.
TASK 9 — Phone: camera capture with a card-shaped guide and live hints computed on the device where the browser allows (dark, blurry, small); "Use photo" and "Retake".
TASK 10 — Motion and accessibility: short transitions, none under prefers-reduced-motion; aria-live announcements for reading progress and filled fields; focus goes to the first field needing attention when reading finishes, and back to the trigger on close; axe 0 serious and 0 critical; targets at least 44 px; logical CSS only.
TASK 11 — Playwright against the real backend with DF-prefixed personas: scenarios good, partly read, couldn't read (degraded fixture); rotate then read again; pick on the card; candidate chips; "Use what we read"; keyboard-only; 390 and 1440; RTL; screenshots saved under docs/evidence/employee-documents/.
```
✅ `feat(employee-documents-ui): guided, interactive add-document flow`

#### DF17: Frontend: the missing checks (run after DF20)

```
CONTEXT
Read spec section 8, section 11 F24 to F30, and DF9 to DF11 and DF20. Playwright against the real backend and real logins (admin from the environment; HR manager, HR specialist, low privilege and out-of-scope line manager created as DF-prefixed users through the API).

TASK 1 — F24: create an employee end to end with no mocks: drop a passport image, see suggested dates with tags, edit one, attach an Emirates ID, create. A screenshot at every step (saved under docs/evidence/employee-documents/).
TASK 2 — F25: with the HR manager: replace, correct details, try to remove the only passport (the plain message), versions drawer, view mode read-only. With a user without EMPLOYEE_DOCUMENT_MANAGE: no add, replace or remove controls anywhere; locked rows for sensitive documents without EMPLOYEE_SENSITIVE_VIEW.
TASK 3 — F26: one test per state with screenshots: skeleton at final height, upload error with retry, scan failure message, storage unavailable (stop the storage), offline (network off), expired staging (the draft message), unreadable document with manual entry.
TASK 4 — F27: two-sided card in the UI: front only is accepted; front and back are both read; one PDF version results.
TASK 5 — F28: folder name locked after use with its explanation; a deactivated type leaves the picker while its old documents remain.
TASK 6 — F29: axe on every state above and the avatar dialog (0 serious, 0 critical, report pasted); a keyboard-only run through upload, review and save; progress announced.
TASK 7 — F30: run scripts/check-logical-css.sh and paste its output. F31: add a console-error and failed-request assertion to every test (not a statement in the report).
```
✅ `test(employee-documents-ui): close the acceptance gaps (frontend)`

#### DF18: Re-issue the acceptance report and remove the test data 🛑

```
CONTEXT
Read spec section 11 as written in docs/EMPLOYEE-DOCUMENTS-FTP-MODULE.md, section 13 and the DF14 response. The old report is replaced, not edited.

TASK 1 — Rewrite docs/EMPLOYEE-DOCUMENTS-ACCEPTANCE.md. Rows use the spec ids and the spec's own wording. Columns: id | check | command or test name | provider used (local, sftp, ftps) | evidence file | what it shows | pass. Every evidence cell is a path to a file under docs/evidence/employee-documents/ (command output saved as text, screenshots, listings). A row without an evidence file is NOT PROVEN. Never write "Audit verification" or similar.
TASK 2 — Header: counts from the runs (total tests, skipped must be 0, console errors must be 0 with the assertion cited), the provider each suite ran on, the lines "real FTP server: not tested (no server yet)" and "extraction accuracy on real documents: NOT PROVEN until the owner has run the eval locally".
TASK 3 — Paste unedited: summary lines of every suite (including the file-storage run and the existing suites that must still pass), axe output, the log scan, check-logical-css.sh, `git log --oneline` and `git show --stat` of every commit since DF0 in both repositories.
TASK 4 — Deviations and open risks: list them honestly (DF14 task 8, the 115 files, anything else). "None" is allowed only if the tables above are empty.
TASK 5 — Remove the test data (owner's decision, 4 Nov). The application has no delete for employees or files, by design, so write one development-only script, scripts/purge-df-test-data.ts:
  - It refuses to run unless NODE_ENV=development, the database name equals the one in the development configuration, and --confirm is passed. Default is a dry run that prints counts per table and per storage folder.
  - It selects only by the DF- code prefix on employees and the df_ prefix on users, plus the rows that reference them. It prints codes only, no personal data.
  - Order: sessions and role links of the df_ users, the users, then document, file, variant and photo rows of the DF employees, then the employee rows, then their storage folders on the local provider (and on the SFTP test server if it was used). All database work in one transaction.
  - It must NOT disable, drop or bypass any trigger, constraint or guard, and no bypass is added to the application or the schema. History, event, audit and change-set tables refuse deletes; if they block removal of employee rows, ROLL BACK, remove nothing, and report which tables block and how many rows. I will then decide between (a) leaving them as archived employees and disabled users with clearly test-only names, or (b) a separately approved procedure.
  - Before and after counts of every table for non-DF data, pasted, to show nothing else changed. Also state what DF1 changed in existing rows (counts).
  - After a successful purge, record exactly what was removed.
```
🛑 Send me the report.
✅ `test(employee-documents): re-issued acceptance report and test-data purge`

### 13.7 What I need from you

1. **The old Emirates ID.** Attach the front and back here (or tell me not to). I will read the values myself to write the labels file, try a stock OCR to see what helps (English only here), and add the findings to DF15. The same files go in `test/fixtures/private/` on your machine for Antigravity.
2. **Boards 3 and 4 in the Design canvas** (guided add-document, phone capture). Say what to change before DF20 is run; it is the largest frontend prompt.
3. **If the purge is blocked** by the audit protections (likely for any employee that has history rows), DF18 stops and reports. My default would be (a): keep them archived, users disabled, names clearly test-only. Tell me if that is acceptable now so DF18 need not stop.
4. **The real FTP server.** Nothing to do until it exists. When it does, one run of the storage checks against it is added to DF18.

Related: the self-service portal prompts (SS0 onward) do not depend on this work except SS12 part A (self documents and photo), which should wait for DF14, DF16 and DF19 because it reuses this pipeline.