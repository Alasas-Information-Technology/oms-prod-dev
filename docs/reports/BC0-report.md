# BC0 Report — Read-Only Check for Bulk CV & Pre-fill

**Database (`DB_NAME()`):** `DIEZ-BUILD-DB`

## 1. File Fit (`docs/sql/sourcing-02-cv-drafts.sql`)
- `docs/sql/sourcing-02-cv-drafts.sql` was **not found** in `oms-prod-dev/docs/sql/` or `oms-backend/docs/sql/` (or anywhere in the workspace).
- Current `sourcing` schema tables inspected in `DIEZ-BUILD-DB`:
  - `sourcing.tbl_Candidate_Files`: `file_id:uniqueidentifier:NO`, `original_filename:nvarchar(255):NO`, `storage_provider:varchar(20):NO`, `storage_container:nvarchar(100):NO`, `storage_key:nvarchar(300):NO`, `content_type:varchar(100):NO`, `file_size_bytes:bigint:NO`, `checksum_sha256:char(64):NO`, `encryption_key_id:varchar(50):YES`, `encryption_alg:varchar(20):YES`, `plaintext_size_bytes:bigint:YES`, `uploaded_by_user_id:uniqueidentifier:NO`, `uploaded_at:datetime2:NO`, `purged_at:datetime2:YES`.
  - `sourcing.tbl_Candidates` (relevant columns): `candidate_id:uniqueidentifier:NO`, `cv_file_id:uniqueidentifier:YES`, `file_hash:binary(32):YES` (plus `invitation_id:uniqueidentifier:YES`, `case_id:uniqueidentifier:YES`, `candidate_ref:varchar(10):YES`, `email_hash:binary(32):YES`, `mobile_hash:binary(32):YES`, `name_key:nvarchar(200):YES`, `replaced_by_candidate_id:uniqueidentifier:YES`, `status:varchar(15):NO`).
  - `sourcing.tbl_Invitations`: `invitation_id:uniqueidentifier:NO`, `case_id:uniqueidentifier:NO`, `vendor_id:uniqueidentifier:NO`, `batch_no:smallint:NO`, `status:varchar(18):NO`, `invited_at:datetime2:NO`, `invited_by:uniqueidentifier:NO`, `window_days:tinyint:NO`, `deadline_at:datetime2:NO`, `original_deadline_at:datetime2:NO`, `cv_limit:tinyint:NO`, `message:nvarchar(1000):YES`, `responded_at:datetime2:YES`, `responded_by:uniqueidentifier:YES`, `decline_reason_code:varchar(30):YES`, `decline_reason_text:nvarchar(300):YES`, `extended_count:tinyint:NO`, `last_extend_reason:nvarchar(300):YES`, `closed_at:datetime2:YES`, `row_ver:timestamp:NO`.
  - `sourcing.tbl_Sourcing_Cases`: `case_id:uniqueidentifier:NO`, `requisition_id:uniqueidentifier:NO`, `line_id:uniqueidentifier:NO`, `owner_user_id:uniqueidentifier:NO`, `status:varchar(15):NO`, `opened_at:datetime2:NO`, `first_invited_at:datetime2:YES`, `collection_ended_at:datetime2:YES`, `closed_at:datetime2:YES`, `single_source_reason:nvarchar(300):YES`, `cancel_reason:nvarchar(300):YES`, `candidate_seq:int:NO`, `row_ver:timestamp:NO`.
  - `sourcing.tbl_Cv_Drafts`: **NOT_FOUND** (does not exist yet).
- `storage_provider` value written today: `'LOCAL'` (`SELECT storage_provider, COUNT(*) FROM sourcing.tbl_Candidate_Files GROUP BY storage_provider` → `LOCAL: 35`; written via `this.storageConfig.provider.toUpperCase()` at `vendor-portal.service.ts:623`).
- **File sourcing-02 fits:** **no, because `docs/sql/sourcing-02-cv-drafts.sql` does not exist in the repository yet.** (Once provided, `sourcing.tbl_Cv_Drafts` does not yet exist and will not collide.)

## 2. Single Upload Today
- File: `oms-backend/src/modules/sourcing/vendor-portal/vendor-portal.service.ts`
  - **Upload (`uploadCandidate`)**: R22 DTO field validation (`420–489`), R22 file checks (`491–520`), transaction + `UPDLOCK` (`lockCaseAndInvitation` at `531`), window/limit checks (`539–559`), R23 hashes (`562–565`), R24 same-vendor & cross-vendor duplicate checks (`568–598`), R27 `candidate_ref` sequence (`601–602`), envelope encryption + `putAtomic` (`607–616`), `insertCandidateFile` (`619–635`), `insertCandidate` (`638–655+`), R21 auto-accept on first CV & events.
  - **Replace (`replaceCandidate`)**: window & `SUBMITTED` check (`795–815`), R22 DTO validation (`818–841`), R22 file checks (`843–862`), transaction (`864–869`), R23 hashes (`872–875`), R24 duplicate checks excluding `candidateId` (`878–908`), R27 `candidate_ref` (`910–911`), encryption (`915–919`), file/candidate insert & old candidate `REPLACED` update.
- **Can per-CV run on its own with an already-stored file row inside its own transaction with `UPDLOCK`?** Not directly as written: today `uploadCandidate` and `replaceCandidate` take a `Multer` `file.buffer`, run `validateCvFile`, compute `hashFile(file.buffer)`, encrypt & `putAtomic` to `{caseId}/{candidateId}.enc`, and `insertCandidateFile` inside the same transaction.
- **What must be split out:** Extract a shared per-CV submission helper (taking an already-stored `fileId` + `fileHash` from `tbl_Candidate_Files`, `dto`, `invitationId`/`vendorId`/`userId`, and optional `replacesCandidateId`) that runs inside its own `QueryRunner` transaction with `lockCaseAndInvitation` (`UPDLOCK` on case/invitation), validates DTO + R23 hashes + R24 duplicates + R21/R26/R27 state/sequence, and inserts `tbl_Candidates` pointing `cv_file_id = fileId` without re-encrypting or copying the file.

## 3. Text and Phone Libraries (`oms-backend/package.json`)
- `pdfjs-dist`: **Installed**, `^6.5.438` (`package.json:77`).
- `pdf-parse`: **Not installed**.
- `mammoth` (or other DOCX text extractor): **Not installed**.
- `libphonenumber-js`: **Not installed**.

## 4. AI Provider (`oms-backend`)
- Class: `AdviceProviderClient` in `oms-backend/src/modules/requisition/request-flow/advice/provider-client.ts` (lines `32–298`, FLEXIS).
- Configuration (env var names only): `ADVICE_PROVIDER`, `ADVICE_MODEL`, `ADVICE_BASE_URL`, `ADVICE_API_KEY`.
- Configured in dev (`oms-backend/.env`): **Yes** (all 4 `ADVICE_*` variables are set; `isConfigured()` returns `true` when `NODE_ENV !== 'test'` and `ADVICE_API_KEY` + `ADVICE_PROVIDER` are set).
- Accepts JSON output schema: **Yes**, via `ModelAdviceCallParams.functionSchema` (`provider-client.ts:12–17`, sent as OpenAI tool-calling `tools: [{ type: 'function', function: params.functionSchema }]` + `tool_choice` at lines `210–219`).

## 5. Running Instances & In-Process Cache
- **Running instances in dev:** `1` listening `oms-backend` API process on port `4000` (`node --enable-source-maps .../oms-backend/dist/src/main`, PID `81273`), plus `nest start --watch` (PID `1586`).
- **In-process cache helper:** `vendorUserCache = new Map<string, CachedVendorUser>()` (60-second TTL, cleared via `clearVendorUserCache(userId?)`) in `oms-backend/src/modules/sourcing/vendor-portal/vendor-portal.guard.ts` (lines `20–29`). No shared/generic TTL cache service exists.

## 6. Front End (`oms-prod-dev`)
- **Current T3 / Replace page:** `app/vendor/tenders/[invitationId]/cv/page.tsx` (reads `?replace=<candidateId>` via `useSearchParams()`).
  - Components/imports used: `Button`, `Input`, `Label`, `Skeleton` (`@/components/ui/*`), `ArrowLeft`, `FileText`, `Upload` (`lucide-react`), `getVendorInvitationDetail`, `uploadVendorCandidate`, `replaceVendorCandidate` (`@/lib/sourcing/api`), `useVendorPortal` (`@/lib/vendor-portal/i18n`).
- **Tests `F-V2` & `F-V3` (`e2e/vendor-portal-vu2.spec.ts`):**
  - `F-V2` (lines `40–124`): clicks `Accept` (`button`), `Send a CV` (`link`), sets `#cv-file`, fills `#cv-fullName`, `#cv-nationalityCode`, `#cv-email`, `#cv-mobile`, clicks `Send a CV` (`button`) twice (testing duplicate `form [role='alert']`, then second unique CV), clicks `Withdraw` → `Confirm`.
  - `F-V3` (lines `126–170`): switches to `ar`, sets `#cv-file`, fills invalid email in `#cv-email`, clicks `أرسل سيرة ذاتية`, checks `form [role='alert']` focus, clicks its `a` link, checks `#cv-email` focus and `aria-invalid="true"`.
- **Message files:** `messages/vendor/en.json` and `messages/vendor/ar.json`.
- **Target-to-route mapper:** `targetToRoute(target: VendorTarget)` in `lib/vendor-portal/api.ts` (lines `32–45`).

## File sourcing-02 fits
no, because `docs/sql/sourcing-02-cv-drafts.sql` was not found in the repository.

## Contract gaps
- `docs/sql/sourcing-02-cv-drafts.sql` is missing from `docs/sql/`, blocking database schema migration for `sourcing.tbl_Cv_Drafts`.

## Risks
- `mammoth` and `libphonenumber-js` are not yet installed in `oms-backend`, so DOCX extraction and `libphonenumber-js` mobile parsing (R32 / section 3) require adding those dependencies before implementation.
- Single-upload and replace paths in `vendor-portal.service.ts` must be refactored to share an `insertCandidateFromStoredFile` transactional helper so `POST .../drafts/send` reuses `tbl_Candidate_Files` without copying files or duplicating R21–R27 logic.
