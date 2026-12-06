# BC1 Report — CV Drafts & Rule-Based Reading

- **Backend commit (`oms-backend`, `v5-requisition`):** `2e5245c` (`sourcing: BC1 cv drafts and rule-based reading`)
- **Database:** `DIEZ-BUILD-DB` (`sourcing.tbl_Cv_Drafts` & `UX_CvDraft_Candidate` verified present prior to work)

## Dependencies & Standards
- `pdfjs-dist`: `^6.5.438` (existing; loaded via `module.createRequire` for ESM compatibility in Jest/Node 22)
- `mammoth`: `^1.13.0` (added)
- `libphonenumber-js`: `^1.13.17` (added)
- **Country & Demonym Matching:** Unicode CLDR v47.0 conventions (English & Arabic demonyms in `src/modules/sourcing/countries.ts`)

## Implemented Scope (Spec 1, 2 R30–R34, 3, 4, 7 except send)
1. **Settings (`sourcing-settings.registry.ts`, `sourcing-settings.service.ts`):** Added `cv_prefill_enabled`, `cv_prefill_ai_enabled` (cross-rule `CROSS_RULE`: `"Set up the AI provider first."` when AI provider is unconfigured), `cv_bulk_max_files`, and `cv_draft_days` under group `CVS`.
2. **Draft Endpoints (`vendor-portal.controller.ts`, `cv-drafts.service.ts`, `cv-drafts.repository.ts`):**
   - `POST /vendor/sourcing/invitations/:invitationId/drafts` (multipart `files`, R22 per-file validation, envelope AES-256-GCM encryption to `{caseId}/drafts/{draftId}.enc` in `sourcing-cvs`, `LOCAL` provider, R30 limits `TOO_MANY_FILES` / `DRAFT_LIMIT_REACHED` / `WINDOW_CLOSED`, R21 `INVITED` → `ACCEPTED`).
   - `GET /vendor/sourcing/invitations/:invitationId/drafts` (R31 flags `FILE_ALREADY_SENT`, `FILE_TWICE`, 30-min in-memory contact cache with encrypted-file re-read on miss).
   - `PATCH /vendor/sourcing/drafts/:draftId` (rejects `email`/`mobile` with `422 CONTACT_NOT_STORED` per R33; validates country codes, experience, notice period, start date).
   - `DELETE /vendor/sourcing/drafts/:draftId` (marks `DISCARDED`, sets `purged_at`, removes local encrypted file).
   - `GET /vendor/sourcing/drafts/:draftId/file` (decrypts and streams own draft file).
3. **Rule-Based Reading (`cv-text-extractor.ts`, `cv-reading.rules.ts`):**
   - Text extraction capped at 20,000 chars; preserves PDF line breaks; image-only PDFs marked `NO_TEXT`.
   - Extracts name, nationality, residence, years of experience, notice period, email, and mobile; background queue (max 2 concurrent) + 60s sweep; optional `CV_AI_READER_TOKEN` seam for BC2.

## Test Results (`npx jest src/modules/sourcing/tests/cv-drafts-bc1.spec.ts`)
- `B-C1`: **PASS** — Valid PDF/DOCX accepted & encrypted at rest; encrypted PDF refused with `ENCRYPTED`; excess draft refused with `DRAFT_LIMIT_REACHED`; invitation transitioned `INVITED` → `ACCEPTED`.
- `B-C2`: **PASS** — Rule-based reading verified on English, Arabic DOCX, no-labels, and image-only PDF (`hasText = false`) fixtures.
- `B-C3`: **PASS** — Verified `suggestions_json`, `fields_json`, `last_error_json`, and captured logger output contain no email, mobile, or leaked contact data; `GET` returns `contactSuggestions`; `PATCH` with `email` returns `422 CONTACT_NOT_STORED`.
