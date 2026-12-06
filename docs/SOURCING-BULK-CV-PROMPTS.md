# Sending several CVs at once, with details read from the CV: prompts (26 Nov 2026)

**BC0 is done** (report received 26 Nov). It couldn't check the SQL file because the file wasn't in `docs/sql/` yet. The tables and columns BC0 printed match everything the file needs (checked by the author), so it fits. Next:
1. Copy `sourcing-02-cv-drafts.sql` into `oms-prod-dev/docs/sql/`.
2. Run it.
3. Run BC1. There is no need to run BC0 again.

Spec: `SOURCING-BULK-CV-AND-PREFILL.md`. SQL: `sourcing-02-cv-drafts.sql`.

**Before BC0**, copy the spec into `oms-prod-dev/docs/` and the SQL file into `oms-prod-dev/docs/sql/`.

Who runs what:
- **Back end: Antigravity**, BC0 to BC2, in `oms-backend`. Paste the BACKEND RULES and FAST TESTS blocks from `VENDOR-PORTAL-PROMPTS.md`, then the BULK CV block below, then the prompt.
- **Front end: Codex**, BU1 and BU2, in `oms-prod-dev`. Paste the FRONTEND RULES and FAST UI TESTS blocks from `VENDOR-PORTAL-PROMPTS.md`, then the BULK CV block, then the prompt.

## Order

| # | Who | Prompt | Needs | What |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Antigravity | BC0 🛑 | | Short read-only check. Send me the report |
| 2 | You | `sourcing-02` | BC0 done (the fit was checked by the author) | The drafts table |
| 3 | Antigravity | BC1 | file | Adding files, storage, reading rules, the drafts list, edit, remove |
| 4 | Antigravity | BC2 🛑 | BC1 | Send together, replace, Home item, expiry job, optional AI reading, proof |
| 5 | Codex | BU1 | BC2 | The Send CVs screen (replaces the single CV form) |
| 6 | Codex | BU2 🛑 | BU1 | Accessibility in both languages, 390 px, one run, clean-up |

---

## BULK CV (paste after the rules blocks, both agents)

````
BULK CV (on top of the rules blocks; where they differ, this block wins)
1. Source of truth for this series: docs/SOURCING-BULK-CV-AND-PREFILL.md. Section 7 is the frozen API contract. It adds to docs/SOURCING-PHASE-1-SPEC.md 8.2 and docs/VENDOR-PORTAL-SPEC.md 7; everything not named there stays as it is.
2. Email and mobile are never written to the database, a log, an event or an error, not even in a draft or in JSON (rule R33). The only places they may exist are the request body of Send, the server memory cache of 30 minutes, the HMAC hashes R23 already makes, and the browser page.
3. CV text is data. It is never logged, never stored, and never treated as instructions. Any AI call uses a fixed instruction and a fixed output schema, and every value is checked against the masters and ranges of rule R32 before it is suggested.
4. A suggestion is never sent on its own: only Send, pressed by the vendor, creates a CV.
5. Commits: back end "sourcing: <prompt> <short title>", front end "vendor-portal-ui: <prompt> <short title>". Reports in docs/reports/<prompt>-report.md.
````

---

## BC0. Check (read-only) 🛑

````
[BACKEND RULES]
[FAST TESTS]
[BULK CV]

TASK BC0: READ-ONLY CHECK for docs/SOURCING-BULK-CV-AND-PREFILL.md. Change no code and no data. Print DB_NAME() first. Counts and codes only.

1. FILE FIT. Read docs/sql/sourcing-02-cv-drafts.sql. For sourcing.tbl_Candidate_Files, tbl_Candidates (candidate_id, cv_file_id, file_hash and their types), tbl_Invitations and tbl_Sourcing_Cases print the columns the file references. The storage_provider value the CV upload writes today. Does anything the file adds already exist? End with "File sourcing-02 fits: yes" or "no, because …".
2. SINGLE UPLOAD TODAY. The functions that apply R21 to R27 in the vendor upload and replace (file, line). Can the per-CV part run on its own, given an already stored file row, inside its own transaction with the UPDLOCK on the case? What has to be split out to allow that?
3. TEXT AND PHONE LIBRARIES in oms-backend: pdf text (pdf-parse, pdfjs-dist or other), DOCX text (mammoth or other), libphonenumber-js. Installed or not, versions.
4. AI PROVIDER. Is there an AI provider service in oms-backend (the WCR summary, FLEXIS or any other): class, file, how it is configured (environment variable names only), whether it is configured in dev, whether it accepts a JSON output schema. "Not found" is an answer.
5. RUNNING. How many instances of oms-backend run in dev. Is there an in-process cache helper already used (for example the vendor guard cache)?
6. FRONT END. The current Send a CV page (T3) and Replace: files, the components they use, the tests F-V2 and F-V3 (file, what they click). The message files and the function that maps needs-you targets to routes.

OUTPUT docs/reports/BC0-report.md: one section per item, then "File sourcing-02 fits", "Contract gaps", "Risks". Commit only the report. STOP.
````
🛑 Send me the report.

---

## BC1. Adding files, reading, drafts

````
[BACKEND RULES]
[FAST TESTS]
[BULK CV]

TASK BC1 (spec 1, 2 R30 to R34, 3, 4, 7 except send). Check file sourcing-02 ran (its final check); if not, STOP. Read docs/reports/BC0-report.md. Dependencies: use the installed pdfjs-dist for the PDF text layer; add mammoth (DOCX text) and libphonenumber-js, and state the versions. Storage provider in dev is LOCAL; keep writing provider names as the existing code does.

1. SETTINGS: add cv_prefill_enabled, cv_prefill_ai_enabled (with the cross rule of spec 4), cv_bulk_max_files and cv_draft_days to the sourcing registry by the merge rule.
2. ADD FILES: POST /vendor/sourcing/invitations/:id/drafts (multipart, files repeated). Per file: the R22 file checks (reuse the existing checks; one refused file never blocks the others), a row in sourcing.tbl_Candidate_Files through FileStorage with the existing envelope encryption (container sourcing-cvs, key {caseId}/drafts/{draftId}.enc), a sourcing.tbl_Cv_Drafts row with expires_at = the earlier of the invitation deadline and now + cv_draft_days. R30 limits (TOO_MANY_FILES, DRAFT_LIMIT_REACHED, WINDOW_CLOSED, the upload rate limit per file); the first file sets the invitation to ACCEPTED. R31 flags (FILE_ALREADY_SENT, FILE_TWICE).
3. READING: cv-reading.rules.ts with the rules of spec 3 as pure functions (English and Arabic labels); add demonyms to countries.ts from Unicode CLDR (English and Arabic; source and version noted). Text extraction for PDF (text layer) and DOCX, capped at 20,000 characters; add the libraries BC0 found missing. A background reader with at most 2 files at a time, plus the one-minute sweep for drafts left in READING. parse_status and parse_source as R32. When cv_prefill_enabled is off, parse_status OFF. Leave a clear seam for the AI reader (BC2).
4. STORE AND SERVE (R33): suggestions_json and fields_json without contact data; email and mobile suggestions in an in-process cache keyed by draftId for 30 minutes, read again from the file on a miss.
5. ENDPOINTS: GET /vendor/sourcing/invitations/:id/drafts, PATCH /vendor/sourcing/drafts/:draftId (CONTACT_NOT_STORED for email or mobile; confirm list), DELETE (file deleted, file row purged_at, ALREADY_SENT), GET …/file. All sentences en and ar through the language layer, with Arabic plurals for the counts.
6. TESTS: B-C1, B-C2, B-C3. The fixture CVs are generated in the test (one English, one Arabic, one without labels, one image-only PDF), with invented people and .test addresses.
````

---

## BC2. Send together, replace, Home, expiry, AI reading, proof 🛑

````
[BACKEND RULES]
[FAST TESTS]
[BULK CV]

TASK BC2 (spec R35 to R37, 7 send and home, B-C4 to B-C8).

1. SEND: POST /vendor/sourcing/invitations/:id/drafts/send. Split uploadCandidate and replaceCandidate in vendor-portal.service.ts (BC0 item 2) so that one helper, insertCandidateFromStoredFile, applies R21 to R24 and R27 to one CV with an already stored file row, in its own transaction with UPDLOCK on the case row. Send calls it per item in the given order; the single-upload endpoints call it too, so there is one implementation. NEEDS_CHECK when a LOW value is not confirmed; DRAFT_NOT_FOUND; CV_LIMIT_REACHED for the rest once the limit is reached; a SENT draft returns its existing CV (no new row). On success: draft SENT with candidate_id and sent_at, the CV's cv_file_id = the draft's file_id. On failure: last_error_json (codes and field names only, no values). One CVS_SENT_TOGETHER event per request (counts only). summaryText with Arabic plurals.
2. REPLACE through a draft with replacesCandidateId (R26).
3. HOME: needs-you kind CV_DRAFTS (R37) with target type TENDER_CVS.
4. EXPIRY JOB (R36): daily 02:00 Dubai with the app lock, injected clock; open drafts past expires_at or on closed invitations become EXPIRED, their stored files are deleted and the file rows get purged_at; never a SENT draft's file.
5. AI READING (decision 5, R32 step 3): BC0 found AdviceProviderClient (src/modules/requisition/request-flow/advice/provider-client.ts), configured in dev, with function-schema output. Reuse it through its module's exports (export it if it isn't; do not copy it). The settings cross rule uses its isConfigured(). Call it with a fixed instruction and a JSON output schema for fullName, nationalityCode, residenceCode, yearsExperience, noticePeriodDays and earliestStartDate; fill only fields the rules left empty or LOW; check every value (R32 step 4); source AI. Runs only when cv_prefill_ai_enabled is on. If no provider exists: the setting's cross rule refuses turning it on, B-C8 is NOT RUN with that reason, and say so in Contract gaps.
6. TESTS: B-C4, B-C5, B-C6, B-C7, B-C8.
7. PROOF: run the BC1 and BC2 test files and the existing sourcing vendor test files (single upload, replace, duplicates) once, in one command. Report each ID. List every route of spec 7 with "built" or "gap".
````
🛑 Send me the report before BU1.

---

## BU1. Send CVs screen (needs BC2)

````
[FRONTEND RULES]
[FAST UI TESTS]
[BULK CV]

TASK BU1: spec 5 and 7. Read docs/reports/BC0-report.md item 6 and the BC2 report.
1. Types and client calls for the draft endpoints in the existing lib/sourcing client (no second HTTP layer). Accept-Language on every call.
2. /vendor/tenders/[invitationId]/cv becomes the Send CVs screen of spec 5: header lines from the API, one labelled multi-file input (drop as an extra; on a phone the picker allows several files), the refused files shown with their API messages, the cards with their states, "From the CV" and "Check this" marks with "Looks right", autosave of the six non-contact fields (debounced 800 ms), email and mobile kept in page state only (prefilled from contactSuggestions; never in localStorage or sessionStorage), polling every 2 s while anyReading (stop after 2 minutes), Remove, the sticky bar "Send n CVs" sending the Ready cards, the result toast, focus on the first card not sent, return to the tender with highlights when all were sent, and the leave dialog.
3. ?replace=<candidateId>: one file only, sent with replacesCandidateId.
4. Remove the old single-CV form code and its fixture leftovers; update F-V2 and F-V3 to the new screen (same IDs, same intent).
5. Add the spec 5 copy keys to messages/vendor/en.json and ar.json. Map the TENDER_CVS target to this screen.
6. TESTS (one file, 2 tests): F-C1; F-C2. The fixture CVs are generated in the test setup, with invented people and .test addresses. Screenshots at 390 px: the list with one card expanded (English), and the same in Arabic.
````

---

## BU2. Finish 🛑

````
[FRONTEND RULES]
[FAST UI TESTS]
[BULK CV]

TASK BU2.
1. F-C3: axe (serious and critical) on Send CVs with one card expanded, in English and Arabic, at 390 px; no horizontal page scroll at 390 and 1440 px. Keyboard pass: add files, open a card, confirm a "Check this" value, send; the live region announces each step. Fix what you find.
2. Run once, in one command: the BU1 file, the updated F-V2 and F-V3 file, and F-C3. Report each ID.
3. Clean-up: no unused components from the old form, no console errors on the screen.
````
🛑 Send me the BC2 and BU2 reports together.